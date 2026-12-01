import { useMemo, useState } from 'react';
import { Ban, ChevronDown, Info, KeyRound, PauseCircle, PlayCircle, Search, ShieldAlert, UserCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AiRequest } from '../../pages/AiEnterprisePage';
import type { AiTeamMember } from './AiTeamMemberPicker';
import {
  AI_BAHT_PER_USD,
  AI_PLANS,
  AI_PLAN_IDS,
  TEAM_MIN_SEATS,
  formatUsd,
  normalizePlan,
  type AiPlanId,
} from './aiPlans';
import {
  SEAT_STATUS_META,
  awaitingAccountRequests,
  findGhostSeats,
  memberKey,
  seatAge,
  seatRemaining,
  summarizeSeatCost,
  type AiDeptUsageReport,
  type AiSeat,
  type AiSeatStatus,
} from './aiSeats';
import { asArray } from './aiRequestStatus';

export interface IssueSeatsInput {
  request: AiRequest;
  members: AiTeamMember[];
  plan: AiPlanId;
  /** yyyy-mm-dd */
  startDate: string;
  termMonths: number;
}

interface AiAdminAccountsProps {
  requests: AiRequest[];
  seats: AiSeat[];
  reports: AiDeptUsageReport[];
  now: Date;
  /** false when the seat table could not be read (migration not applied yet) */
  seatsAvailable: boolean;
  onIssue: (input: IssueSeatsInput) => Promise<boolean>;
  onChangeStatus: (seat: AiSeat, status: AiSeatStatus, note: string) => Promise<boolean>;
  onChangePlan: (seat: AiSeat, plan: AiPlanId) => Promise<boolean>;
}

type View = 'queue' | 'registry' | 'idle';

function formatDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

function todayInputValue(now: Date) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function StatCard({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-theme-border/80 bg-theme-surface p-4">
      <p className="text-xs text-theme-text-muted">{label}</p>
      <p className={cn('text-2xl font-bold tracking-tight tabular-nums mt-1', tone || 'text-theme-text')}>{value}</p>
      {hint && <p className="text-[11px] text-theme-text-muted mt-0.5">{hint}</p>}
    </div>
  );
}

/** Reason box shown under a row before suspending or revoking a seat. */
function ReasonPanel({
  kind, busy, onConfirm, onCancel,
}: { kind: 'suspended' | 'revoked'; busy: boolean; onConfirm: (note: string) => void; onCancel: () => void }) {
  const [note, setNote] = useState('');
  const label = kind === 'revoked' ? 'เพิกถอนสิทธิ์' : 'ระงับสิทธิ์';
  return (
    <div className="flex flex-wrap items-end gap-3 p-3 rounded-lg border border-theme-border bg-theme-surface">
      <div className="flex-1 min-w-[16rem]">
        <label className="block text-[11px] font-medium text-theme-text-muted mb-1">เหตุผลที่{label} (ผู้ใช้จะเห็นข้อความนี้)</label>
        <input
          type="text"
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={kind === 'revoked' ? 'เช่น ย้ายแผนก, ไม่ได้ใช้งานต่อเนื่อง' : 'เช่น ไม่มีการใช้งาน 2 เดือนติด'}
          className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface-secondary border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
        />
      </div>
      <button
        type="button"
        disabled={busy || note.trim().length === 0}
        onClick={() => onConfirm(note.trim())}
        className={cn(
          'px-3.5 py-2 rounded-lg text-xs font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
          kind === 'revoked' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-amber-600 hover:bg-amber-500'
        )}
      >
        ยืนยัน{label}
      </button>
      <button type="button" onClick={onCancel} className="px-3.5 py-2 rounded-lg border border-theme-border text-xs font-semibold text-theme-text hover:bg-theme-surface-secondary cursor-pointer">
        ยกเลิก
      </button>
    </div>
  );
}

function IssuePanel({
  request, takenKeys, now, onIssue, onClose,
}: { request: AiRequest; takenKeys: Set<string>; now: Date; onIssue: AiAdminAccountsProps['onIssue']; onClose: () => void }) {
  const candidates = useMemo(() => {
    const listed = asArray<AiTeamMember>(request.team_members);
    const base: AiTeamMember[] = listed.length > 0
      ? listed
      : [{ emp_id: '', name: request.requester_name, department: request.department, email: request.email || '', is_lead: true }];
    return base.filter((m) => !takenKeys.has(memberKey(m)));
  }, [request, takenKeys]);

  const [picked, setPicked] = useState<Set<string>>(() => new Set(candidates.map(memberKey)));
  const [plan, setPlan] = useState<AiPlanId>(normalizePlan(request.tier));
  const [startDate, setStartDate] = useState(todayInputValue(now));
  const [termMonths, setTermMonths] = useState(request.contract_months && request.contract_months > 0 ? request.contract_months : 3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (key: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const submit = async () => {
    const chosen = candidates.filter((m) => picked.has(memberKey(m)));
    if (chosen.length === 0) return setError('เลือกผู้ใช้อย่างน้อย 1 คน');
    if (chosen.some((m) => !m.emp_id)) return setError('ผู้ใช้บางคนไม่มีรหัสพนักงาน ออกบัญชีไม่ได้ ให้ผู้ขอแก้คำขอก่อน');
    if (!startDate || Number.isNaN(new Date(startDate).getTime())) return setError('ระบุวันที่เริ่มใช้');
    const start = new Date(`${startDate}T00:00:00`);
    if (start.getTime() > now.getTime() + 31 * 86_400_000) return setError('วันที่เริ่มใช้ไกลเกินไป (เกิน 31 วันจากวันนี้)');
    setError('');
    setBusy(true);
    try {
      const ok = await onIssue({ request, members: chosen, plan, startDate, termMonths });
      if (ok) onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-4">
      {candidates.length === 0 ? (
        <p className="text-xs text-theme-text-muted">ทุกคนในคำขอนี้ได้รับบัญชีแล้ว</p>
      ) : (
        <>
          <fieldset>
            <legend className="text-xs font-semibold text-theme-text mb-2">เลือกผู้ที่จะออกบัญชีให้ ({picked.size}/{candidates.length})</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {candidates.map((m) => {
                const key = memberKey(m);
                return (
                  <label key={key} className="flex items-center gap-2 p-2 rounded-lg border border-theme-border bg-theme-surface text-xs cursor-pointer">
                    <input type="checkbox" checked={picked.has(key)} onChange={() => toggle(key)} className="accent-indigo-600" />
                    <span className="min-w-0">
                      <span className="block font-medium text-theme-text truncate">{m.name}{m.is_lead ? ' (ผู้ขอหลัก)' : ''}</span>
                      <span className="block text-[11px] text-theme-text-muted truncate">{m.emp_id || 'ไม่มีรหัสพนักงาน'} · {m.department}</span>
                      <span className={cn('block text-[11px] truncate', m.claude_email ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-600 dark:text-amber-400')}>
                        {m.claude_email || 'ผู้ขอยังไม่ระบุ Gmail'}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-theme-text-muted mb-1">แพ็กเกจ</label>
              <select value={plan} onChange={(e) => setPlan(e.target.value as AiPlanId)} className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500">
                {AI_PLAN_IDS.map((id) => (
                  <option key={id} value={id}>{AI_PLANS[id].name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-theme-text-muted mb-1">วันที่เริ่มใช้</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-theme-text-muted mb-1">อายุสิทธิ์</label>
              <select value={termMonths} onChange={(e) => setTermMonths(Number(e.target.value))} className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500">
                {[1, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>{m} เดือน</option>
                ))}
                {![1, 3, 6, 12].includes(termMonths) && <option value={termMonths}>{termMonths} เดือน</option>}
              </select>
            </div>
          </div>

          <p className="text-[11px] text-theme-text-muted flex items-start gap-1.5">
            <Info size={13} className="shrink-0 mt-0.5" />
            ระบบนี้บันทึกทะเบียนเท่านั้น ไม่ได้สร้างบัญชีใน Claude ให้อัตโนมัติ ต้องเชิญผู้ใช้เข้า Team ใน Claude Admin ก่อนหรือหลังกดบันทึกนี้
          </p>
        </>
      )}

      {error && <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-3.5 py-2 rounded-lg border border-theme-border text-xs font-semibold text-theme-text hover:bg-theme-surface-secondary cursor-pointer">
          ปิด
        </button>
        {candidates.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void submit()}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold cursor-pointer"
          >
            {busy ? 'กำลังบันทึก…' : 'บันทึกการออกบัญชี'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AiAdminAccounts({
  requests, seats, reports, now, seatsAvailable, onIssue, onChangeStatus, onChangePlan,
}: AiAdminAccountsProps) {
  const [view, setView] = useState<View>('queue');
  const [openIssueId, setOpenIssueId] = useState<string | null>(null);
  const [reasonFor, setReasonFor] = useState<{ seatId: string; kind: 'suspended' | 'revoked' } | null>(null);
  // seat (revoked) the admin chose to issue again
  const [reissueFor, setReissueFor] = useState<string | null>(null);
  const [busySeat, setBusySeat] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | AiSeatStatus>('all');
  const [planFilter, setPlanFilter] = useState<'all' | AiPlanId>('all');
  const [search, setSearch] = useState('');

  const cost = useMemo(() => summarizeSeatCost(seats), [seats]);
  const ghosts = useMemo(() => findGhostSeats(seats, reports, now), [seats, reports, now]);

  // Approved requests that still have people without a live seat
  const queue = useMemo(() => awaitingAccountRequests(requests, seats), [requests, seats]);

  const registry = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...seats]
      .filter((s) => statusFilter === 'all' || s.status === statusFilter)
      .filter((s) => planFilter === 'all' || normalizePlan(s.plan) === planFilter)
      .filter((s) => !q || s.member_name.toLowerCase().includes(q) || s.emp_id.toLowerCase().includes(q) || s.department.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.activated_at).getTime() - new Date(a.activated_at).getTime());
  }, [seats, statusFilter, planFilter, search]);

  const changeStatus = async (seat: AiSeat, status: AiSeatStatus, note: string) => {
    setBusySeat(seat.id);
    try {
      const ok = await onChangeStatus(seat, status, note);
      if (ok) setReasonFor(null);
    } finally {
      setBusySeat(null);
    }
  };

  const changePlan = async (seat: AiSeat, plan: AiPlanId) => {
    setBusySeat(seat.id);
    try {
      await onChangePlan(seat, plan);
    } finally {
      setBusySeat(null);
    }
  };

  const viewButtons: Array<{ id: View; label: string; count?: number }> = [
    { id: 'queue', label: 'คิวออกบัญชี', count: queue.length },
    { id: 'registry', label: 'ทะเบียนบัญชี', count: seats.length },
    { id: 'idle', label: 'สิทธิ์ที่ไม่ถูกใช้', count: ghosts.length },
  ];

  const renderSeatActions = (seat: AiSeat) => {
    const busy = busySeat === seat.id;
    const btn = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-theme-border bg-theme-surface hover:bg-theme-surface-secondary text-[11px] font-semibold text-theme-text cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap';
    return (
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {seat.status === 'active' && (
          <button type="button" disabled={busy} className={btn} onClick={() => setReasonFor({ seatId: seat.id, kind: 'suspended' })}>
            <PauseCircle size={12} /> ระงับ
          </button>
        )}
        {seat.status === 'suspended' && (
          <button type="button" disabled={busy} className={btn} onClick={() => void changeStatus(seat, 'active', '')}>
            <PlayCircle size={12} /> เปิดใช้อีกครั้ง
          </button>
        )}
        {seat.status !== 'revoked' && (
          <button type="button" disabled={busy} className={cn(btn, 'text-rose-700 dark:text-rose-300')} onClick={() => { setReissueFor(null); setReasonFor({ seatId: seat.id, kind: 'revoked' }); }}>
            <Ban size={12} /> เพิกถอน
          </button>
        )}
        {seat.status === 'revoked' && requests.some((r) => r.id === seat.request_id) && (
          <button type="button" disabled={busy} className={btn} onClick={() => { setReasonFor(null); setReissueFor(reissueFor === seat.id ? null : seat.id); }}>
            <KeyRound size={12} /> ออกบัญชีใหม่
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">ADMIN ONLY</span>
        </div>
        <h2 className="text-xl font-bold text-theme-text mt-1">ทะเบียนบัญชี Claude Team</h2>
        <p className="text-sm text-theme-text-muted mt-0.5">ออกบัญชีให้คำขอที่อนุมัติแล้ว ระงับหรือเพิกถอนสิทธิ์ และติดตามต้นทุนกับสิทธิ์ที่ไม่ถูกใช้</p>
      </div>

      {!seatsAvailable && (
        <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <Info size={15} className="shrink-0 mt-0.5" />
          <span>ตารางทะเบียนบัญชียังไม่พร้อมใช้งานในฐานข้อมูล (ต้องรัน migration 20261201100000 ก่อน) การออกบัญชีตอนนี้จะแสดงเฉพาะในหน้านี้ชั่วคราวและหายเมื่อรีเฟรช</span>
        </div>
      )}

      {/* Cost & seat count */}
      <section aria-label="สรุปต้นทุนและจำนวนที่นั่ง" className="space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Claude Team Standard" value={String(cost.standard)} hint={`${formatUsd(AI_PLANS.team_standard.priceAnnualUsd)}-${AI_PLANS.team_standard.priceMonthlyUsd} ต่อที่นั่ง/เดือน`} />
          <StatCard label="Claude Team Premium" value={String(cost.premium)} hint={`${formatUsd(AI_PLANS.team_premium.priceAnnualUsd)}-${AI_PLANS.team_premium.priceMonthlyUsd} ต่อที่นั่ง/เดือน`} />
          <StatCard
            label="ต้นทุนประมาณการต่อเดือน"
            value={formatUsd(cost.monthlyAnnualBillingUsd)}
            hint={`≈ ${(cost.monthlyAnnualBillingUsd * AI_BAHT_PER_USD).toLocaleString('th-TH')} บาท (วางบิลรายปี) · ${formatUsd(cost.monthlyMonthlyBillingUsd)} ถ้าวางบิลรายเดือน`}
          />
          <StatCard
            label="ที่นั่งที่ใช้งานอยู่"
            value={String(cost.total)}
            hint={cost.suspended > 0 ? `ระงับอยู่ ${cost.suspended} ที่นั่ง (ต้องปล่อยคืนใน Claude Admin เพื่อลดค่าใช้จ่าย)` : undefined}
            tone={cost.total > 0 && cost.total < TEAM_MIN_SEATS ? 'text-amber-600 dark:text-amber-400' : undefined}
          />
        </div>
        {cost.total > 0 && cost.total < TEAM_MIN_SEATS && (
          <p className="text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
            <ShieldAlert size={14} /> แพ็กเกจ Team ต้องมีอย่างน้อย {TEAM_MIN_SEATS} ที่นั่ง ตอนนี้มี {cost.total} ที่นั่งที่ใช้งานอยู่
          </p>
        )}
        <p className="text-[11px] text-theme-text-muted">ราคาอ้างอิงจากหน้าราคา Team ของ Anthropic (ไม่รวมภาษี อาจเปลี่ยนแปลงได้) คิดเฉพาะที่นั่งสถานะใช้งานอยู่ อัตราแลกเปลี่ยนประมาณ {AI_BAHT_PER_USD} บาท/ดอลลาร์</p>
      </section>

      <div className="inline-flex rounded-lg border border-theme-border overflow-hidden text-xs font-semibold" role="tablist" aria-label="มุมมองทะเบียนบัญชี">
        {viewButtons.map((b) => (
          <button
            key={b.id}
            type="button"
            role="tab"
            aria-selected={view === b.id}
            onClick={() => setView(b.id)}
            className={cn('px-4 py-2 cursor-pointer transition-colors inline-flex items-center gap-2', view === b.id ? 'bg-indigo-600 text-white' : 'bg-theme-surface text-theme-text-muted hover:text-theme-text')}
          >
            {b.label}
            {b.count !== undefined && <span className={cn('tabular-nums', view === b.id ? 'text-white/80' : 'text-theme-text-muted')}>{b.count}</span>}
          </button>
        ))}
      </div>

      {/* Queue: approved requests waiting for accounts */}
      {view === 'queue' && (
        <section aria-label="คิวออกบัญชี" className="space-y-3">
          {queue.length === 0 ? (
            <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-10 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><UserCheck size={22} /></div>
              <p className="mt-3 text-sm font-semibold text-theme-text">ไม่มีคำขอที่รอออกบัญชี</p>
              <p className="mt-1 text-xs text-theme-text-muted">คำขอที่อนุมัติแล้วและยังไม่ได้ออกบัญชีให้ครบทุกคนจะมาอยู่ที่นี่</p>
            </div>
          ) : (
            queue.map(({ request: r, waiting, issued, taken }) => {
              const open = openIssueId === r.id;
              return (
                <article key={r.id} className="rounded-xl border border-theme-border/80 bg-theme-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-theme-text">{r.title}</p>
                      <p className="text-xs text-theme-text-muted mt-0.5">
                        {r.requester_name} · {r.department} · {AI_PLANS[normalizePlan(r.tier)].name} · รอออกบัญชี {waiting.length} คน{issued > 0 ? ` (ออกแล้ว ${issued})` : ''} · ยื่นเมื่อ {formatDate(r.created_at)}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenIssueId(open ? null : r.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      <KeyRound size={13} /> ออกบัญชี <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
                    </button>
                  </div>
                  {open && <IssuePanel request={r} takenKeys={taken} now={now} onIssue={onIssue} onClose={() => setOpenIssueId(null)} />}
                </article>
              );
            })
          )}
        </section>
      )}

      {/* Registry */}
      {view === 'registry' && (
        <section aria-label="ทะเบียนบัญชี" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="กรองตามสถานะ" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | AiSeatStatus)} className="text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500">
              <option value="all">ทุกสถานะ</option>
              {(Object.keys(SEAT_STATUS_META) as AiSeatStatus[]).map((s) => (
                <option key={s} value={s}>{SEAT_STATUS_META[s].label}</option>
              ))}
            </select>
            <select aria-label="กรองตามแพ็กเกจ" value={planFilter} onChange={(e) => setPlanFilter(e.target.value as 'all' | AiPlanId)} className="text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500">
              <option value="all">ทุกแพ็กเกจ</option>
              {AI_PLAN_IDS.map((id) => (
                <option key={id} value={id}>{AI_PLANS[id].name}</option>
              ))}
            </select>
            <div className="relative ml-auto w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ค้นหาชื่อ รหัส หรือแผนก" aria-label="ค้นหาบัญชี" className="w-full text-xs py-2 pl-8 pr-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500" />
            </div>
          </div>

          {registry.length === 0 ? (
            <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-10 text-center text-sm text-theme-text-muted">
              {seats.length === 0 ? 'ยังไม่มีบัญชีที่ออกในทะเบียน' : 'ไม่พบบัญชีตามตัวกรอง'}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-theme-border/80 bg-theme-surface">
              <table className="w-full text-xs">
                <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2.5">ผู้ใช้</th>
                    <th className="text-left font-semibold px-3 py-2.5">แผนก</th>
                    <th className="text-left font-semibold px-3 py-2.5">แพ็กเกจ</th>
                    <th className="text-left font-semibold px-3 py-2.5 whitespace-nowrap">เริ่มใช้</th>
                    <th className="text-left font-semibold px-3 py-2.5 whitespace-nowrap">ใช้มาแล้ว</th>
                    <th className="text-left font-semibold px-3 py-2.5 whitespace-nowrap">สิ้นสุด</th>
                    <th className="text-left font-semibold px-3 py-2.5">สถานะ</th>
                    <th className="px-3 py-2.5 w-52" aria-label="การจัดการ" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/50">
                  {registry.map((s) => {
                    const remaining = seatRemaining(s, now);
                    const reasonOpen = reasonFor?.seatId === s.id;
                    return (
                      <FragmentRow
                        key={s.id}
                        open={reasonOpen || reissueFor === s.id}
                        colSpan={8}
                        summary={
                          <>
                            <td className="px-3 py-2.5 align-top">
                              <span className="block font-medium text-theme-text">{s.member_name}</span>
                              <span className="block text-[11px] text-theme-text-muted">{s.emp_id}</span>
                              {s.email && <span className="block text-[11px] text-theme-text-muted">{s.email}</span>}
                            </td>
                            <td className="px-3 py-2.5 align-top text-theme-text">{s.department}</td>
                            <td className="px-3 py-2.5 align-top">
                              <select
                                aria-label={`แพ็กเกจของ ${s.member_name}`}
                                value={normalizePlan(s.plan)}
                                disabled={s.status === 'revoked' || busySeat === s.id}
                                onChange={(e) => void changePlan(s, e.target.value as AiPlanId)}
                                className="text-xs py-1 px-2 rounded-md bg-theme-surface border border-theme-border text-theme-text disabled:opacity-60"
                              >
                                {AI_PLAN_IDS.map((id) => (
                                  <option key={id} value={id}>{AI_PLANS[id].shortName}</option>
                                ))}
                              </select>
                            </td>
                            <td className="px-3 py-2.5 align-top text-theme-text-muted whitespace-nowrap">{formatDate(s.activated_at)}</td>
                            <td className="px-3 py-2.5 align-top text-theme-text tabular-nums whitespace-nowrap">{seatAge(s, now).label}</td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <span className="block text-theme-text-muted">{formatDate(s.ends_at)}</span>
                              {s.status === 'active' && remaining.state === 'expired' && <span className="block text-[11px] font-semibold text-rose-600 dark:text-rose-400">หมดอายุแล้ว</span>}
                              {s.status === 'active' && remaining.state === 'expiring' && <span className="block text-[11px] font-semibold text-amber-600 dark:text-amber-400">เหลือ {remaining.daysLeft} วัน</span>}
                            </td>
                            <td className="px-3 py-2.5 align-top">
                              <span className={cn('inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap', SEAT_STATUS_META[s.status].badge)}>{SEAT_STATUS_META[s.status].label}</span>
                              {s.status_note && <span className="block text-[11px] text-theme-text-muted mt-1 max-w-[12rem]">{s.status_note}</span>}
                            </td>
                            <td className="px-3 py-2.5 align-top">{renderSeatActions(s)}</td>
                          </>
                        }
                        detail={
                          reissueFor === s.id ? (
                            (() => {
                              const req = requests.find((r) => r.id === s.request_id);
                              if (!req) return null;
                              // only this person is offered: everyone else on the request counts as handled
                              const everyone = asArray<AiTeamMember>(req.team_members).map(memberKey);
                              const handled = new Set(everyone.filter((k) => k !== s.emp_id));
                              return <IssuePanel request={req} takenKeys={handled} now={now} onIssue={onIssue} onClose={() => setReissueFor(null)} />;
                            })()
                          ) : (
                            reasonFor && (
                              <ReasonPanel
                                kind={reasonFor.kind}
                                busy={busySeat === s.id}
                                onConfirm={(note) => void changeStatus(s, reasonFor.kind, note)}
                                onCancel={() => setReasonFor(null)}
                              />
                            )
                          )
                        }
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Idle seats */}
      {view === 'idle' && (
        <section aria-label="สิทธิ์ที่ไม่ถูกใช้" className="space-y-3">
          <p className="text-xs text-theme-text-muted">
            แสดงที่นั่งสถานะใช้งานอยู่ที่ออกมานานกว่า 30 วัน และรายงานของแผนกในเดือนนี้/เดือนที่แล้วไม่มีวันใช้งานของผู้ถือสิทธิ์ (หรือแผนกยังไม่ส่งรายงานเลย)
          </p>
          {ghosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-10 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center"><UserCheck size={22} /></div>
              <p className="mt-3 text-sm font-semibold text-theme-text">ไม่พบสิทธิ์ที่ไม่ถูกใช้</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-theme-border/80 bg-theme-surface">
              <table className="w-full text-xs">
                <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
                  <tr>
                    <th className="text-left font-semibold px-3 py-2.5">ผู้ใช้</th>
                    <th className="text-left font-semibold px-3 py-2.5">แผนก</th>
                    <th className="text-left font-semibold px-3 py-2.5">แพ็กเกจ</th>
                    <th className="text-left font-semibold px-3 py-2.5 whitespace-nowrap">ใช้มาแล้ว</th>
                    <th className="text-left font-semibold px-3 py-2.5">สาเหตุที่ถูกจัดว่าไม่ใช้</th>
                    <th className="px-3 py-2.5 w-44" aria-label="การจัดการ" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/50">
                  {ghosts.map(({ seat, reason }) => {
                    const reasonOpen = reasonFor?.seatId === seat.id;
                    return (
                      <FragmentRow
                        key={seat.id}
                        open={reasonOpen}
                        colSpan={6}
                        summary={
                          <>
                            <td className="px-3 py-2.5 align-top">
                              <span className="block font-medium text-theme-text">{seat.member_name}</span>
                              <span className="block text-[11px] text-theme-text-muted">{seat.emp_id}</span>
                              {seat.email && <span className="block text-[11px] text-theme-text-muted">{seat.email}</span>}
                            </td>
                            <td className="px-3 py-2.5 align-top text-theme-text">{seat.department}</td>
                            <td className="px-3 py-2.5 align-top text-theme-text">{AI_PLANS[normalizePlan(seat.plan)].shortName}</td>
                            <td className="px-3 py-2.5 align-top text-theme-text tabular-nums whitespace-nowrap">{seatAge(seat, now).label}</td>
                            <td className="px-3 py-2.5 align-top text-theme-text-muted">
                              {reason === 'no_report' ? 'แผนกยังไม่ส่งรายงานผลการใช้งาน (ไม่ทราบว่าใช้หรือไม่)' : 'แผนกรายงานแล้วว่าไม่มีวันใช้งาน'}
                            </td>
                            <td className="px-3 py-2.5 align-top">{renderSeatActions(seat)}</td>
                          </>
                        }
                        detail={
                          reasonFor && (
                            <ReasonPanel kind={reasonFor.kind} busy={busySeat === seat.id} onConfirm={(note) => void changeStatus(seat, reasonFor.kind, note)} onCancel={() => setReasonFor(null)} />
                          )
                        }
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/** A table row plus an optional full-width detail row underneath. */
function FragmentRow({ summary, detail, open, colSpan }: { summary: React.ReactNode; detail: React.ReactNode; open: boolean; colSpan: number }) {
  return (
    <>
      <tr className={cn('hover:bg-theme-surface-secondary/40 transition-colors', open && 'bg-theme-surface-secondary/30')}>{summary}</tr>
      {open && (
        <tr className="bg-theme-surface-secondary/30">
          <td colSpan={colSpan} className="px-4 pb-3 pt-1">{detail}</td>
        </tr>
      )}
    </>
  );
}
