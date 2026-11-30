import { useMemo } from 'react';
import { AlertTriangle, CalendarClock, Check, CircleDashed, Clock, Inbox, KeyRound, PlusCircle, XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AiRequest, AiEvaluation } from '../../pages/AiEnterprisePage';
import { AI_PLANS, normalizePlan } from './aiPlans';
import {
  SEAT_STATUS_META,
  buildTimeline,
  seatAge,
  seatRemaining,
  wholeDaysBetween,
  type AiSeat,
  type TimelineState,
  type TimelineStep,
} from './aiSeats';
import { DECISION_LABEL, asArray, statusMeta } from './aiRequestStatus';

interface AiMyStatusProps {
  /** Only the signed-in user's requests */
  requests: AiRequest[];
  evaluations: AiEvaluation[];
  /** Every seat the user may see; the component keeps the ones that belong to the user or to one of their requests */
  seats: AiSeat[];
  isMySeat: (seat: AiSeat) => boolean;
  loading: boolean;
  /** false when the seat table could not be read (migration not applied yet) */
  seatsAvailable: boolean;
  now: Date;
  onRequest: () => void;
  onOpenUsage: () => void;
}

function formatDate(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

const STEP_STYLE: Record<TimelineState, { dot: string; text: string }> = {
  done: { dot: 'bg-emerald-600 text-white border-emerald-600', text: 'text-theme-text' },
  current: { dot: 'bg-indigo-600 text-white border-indigo-600 ring-4 ring-indigo-500/20', text: 'text-theme-text font-semibold' },
  todo: { dot: 'bg-theme-surface text-theme-text-muted border-theme-border', text: 'text-theme-text-muted' },
  blocked: { dot: 'bg-rose-600 text-white border-rose-600', text: 'text-rose-700 dark:text-rose-300 font-semibold' },
};

function StepIcon({ step }: { step: TimelineStep }) {
  if (step.state === 'done') return <Check size={14} />;
  if (step.state === 'blocked') return <XCircle size={14} />;
  if (step.state === 'current') return <Clock size={14} />;
  return <CircleDashed size={14} />;
}

function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="grid grid-cols-1 sm:grid-cols-4 gap-3 sm:gap-2" aria-label="ความคืบหน้าคำขอ">
      {steps.map((step, i) => {
        const style = STEP_STYLE[step.state];
        return (
          <li key={step.key} className="flex sm:flex-col items-start gap-3 sm:gap-2 relative" aria-current={step.state === 'current' ? 'step' : undefined}>
            <div className="flex sm:w-full items-center">
              <span className={cn('w-7 h-7 rounded-full border inline-flex items-center justify-center shrink-0', style.dot)}>
                <StepIcon step={step} />
              </span>
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    'hidden sm:block h-0.5 flex-1 mx-2 rounded',
                    step.state === 'done' ? 'bg-emerald-500/70' : 'bg-theme-border'
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
            <div className="min-w-0">
              <p className={cn('text-xs', style.text)}>{step.label}</p>
              {step.date && <p className="text-[11px] text-theme-text-muted">{formatDate(step.date)}</p>}
              {step.note && <p className="text-[11px] text-theme-text-muted leading-snug">{step.note}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function SeatCard({ seat, now, onRequest }: { seat: AiSeat; now: Date; onRequest: () => void }) {
  const plan = AI_PLANS[normalizePlan(seat.plan)];
  const age = seatAge(seat, now);
  const remaining = seatRemaining(seat, now);
  const status = SEAT_STATUS_META[seat.status];
  const totalDays = seat.ends_at ? wholeDaysBetween(seat.activated_at, new Date(seat.ends_at)) : 0;
  const progress = totalDays > 0 ? Math.min(100, Math.round((age.days / totalDays) * 100)) : null;
  const live = seat.status === 'active';

  return (
    <article className="rounded-xl border border-theme-border/80 bg-theme-surface p-5 flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', plan.accent === 'violet' ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400')}>
            <KeyRound size={18} />
          </span>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-theme-text truncate">{plan.name}</h4>
            <p className="text-xs text-theme-text-muted truncate">{seat.member_name} · {seat.department}</p>
            {seat.email && <p className="text-[11px] text-theme-text-muted truncate">บัญชี: {seat.email}</p>}
          </div>
        </div>
        <span className={cn('inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-semibold', status.badge)}>{status.label}</span>
      </header>

      <div>
        <p className="text-xs text-theme-text-muted">{live ? 'ใช้มาแล้ว' : seat.status === 'revoked' ? 'ใช้งานรวมก่อนถูกเพิกถอน' : 'ใช้งานรวมก่อนถูกระงับ'}</p>
        <p className="text-2xl font-bold tracking-tight text-theme-text tabular-nums">{age.label}</p>
        <p className="text-xs text-theme-text-muted mt-0.5">เริ่มใช้เมื่อ {formatDate(seat.activated_at)}</p>
      </div>

      {live && remaining.state !== 'none' && (
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-theme-text-muted inline-flex items-center gap-1"><CalendarClock size={13} /> สิทธิ์สิ้นสุด {formatDate(seat.ends_at)}</span>
            <span className={cn('font-semibold tabular-nums', remaining.state === 'expired' ? 'text-rose-600 dark:text-rose-400' : remaining.state === 'expiring' ? 'text-amber-600 dark:text-amber-400' : 'text-theme-text')}>
              {remaining.state === 'expired' ? `หมดอายุแล้ว ${Math.abs(remaining.daysLeft ?? 0)} วัน` : `เหลือ ${remaining.daysLeft} วัน`}
            </span>
          </div>
          {progress !== null && (
            <div className="h-1.5 rounded-full bg-theme-surface-secondary overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="อายุสิทธิ์ที่ใช้ไปแล้ว">
              <div className={cn('h-full rounded-full', remaining.state === 'expired' ? 'bg-rose-500' : remaining.state === 'expiring' ? 'bg-amber-500' : 'bg-indigo-500')} style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
      )}

      {live && (remaining.state === 'expiring' || remaining.state === 'expired') && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle size={14} />
            {remaining.state === 'expired' ? 'สิทธิ์สิ้นสุดแล้ว หากยังต้องการใช้งานให้ยื่นคำขอต่ออายุ' : 'สิทธิ์ใกล้สิ้นสุด หากต้องการใช้งานต่อให้ยื่นคำขอต่ออายุล่วงหน้า'}
          </span>
          <button type="button" onClick={onRequest} className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold cursor-pointer">
            ขอต่ออายุ
          </button>
        </div>
      )}

      {!live && seat.status_note && (
        <p className="text-xs text-theme-text-muted rounded-lg bg-theme-surface-secondary/60 p-3">
          <span className="font-semibold text-theme-text">เหตุผล: </span>{seat.status_note}
        </p>
      )}
    </article>
  );
}

export default function AiMyStatus({
  requests, evaluations, seats, isMySeat, loading, seatsAvailable, now, onRequest, onOpenUsage,
}: AiMyStatusProps) {
  const mySeats = useMemo(
    () =>
      seats
        .filter((s) => isMySeat(s))
        .sort((a, b) => {
          const rank = { active: 0, suspended: 1, revoked: 2 } as const;
          return rank[a.status] - rank[b.status] || new Date(b.activated_at).getTime() - new Date(a.activated_at).getTime();
        }),
    [seats, isMySeat]
  );

  const latestEvaluation = useMemo(() => {
    const map = new Map<string, AiEvaluation>();
    [...evaluations]
      .sort((a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime())
      .forEach((e) => {
        if (!map.has(e.request_id)) map.set(e.request_id, e);
      });
    return map;
  }, [evaluations]);

  const sortedRequests = useMemo(
    () => [...requests].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()),
    [requests]
  );

  const hasActive = mySeats.some((s) => s.status === 'active');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-theme-text">สถานะของฉัน</h2>
          <p className="text-sm text-theme-text-muted mt-0.5">ดูว่าคำขอของคุณอยู่ขั้นตอนไหน และบัญชี Claude ที่ได้รับใช้มานานเท่าไรแล้ว</p>
        </div>
        <button
          type="button"
          onClick={onRequest}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <PlusCircle size={16} /> ขอใช้งาน AI
        </button>
      </div>

      {/* My accounts */}
      <section aria-labelledby="my-seats">
        <h3 id="my-seats" className="text-base font-semibold text-theme-text mb-3">บัญชี Claude ของฉัน</h3>
        {loading ? (
          <div className="rounded-xl border border-theme-border/80 bg-theme-surface p-6 text-sm text-theme-text-muted">กำลังโหลดข้อมูล…</div>
        ) : mySeats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <KeyRound size={22} />
            </div>
            <p className="mt-3 text-sm font-semibold text-theme-text">ยังไม่มีบัญชีที่ออกให้คุณ</p>
            <p className="mt-1 text-xs text-theme-text-muted max-w-md mx-auto">
              {!seatsAvailable
                ? 'ระบบทะเบียนบัญชียังไม่พร้อมใช้งาน (รอผู้ดูแลระบบเปิดใช้งานฐานข้อมูล) จึงยังแสดงวันเริ่มใช้ไม่ได้'
                : sortedRequests.some((r) => r.status === 'approved_sandbox')
                  ? 'คำขอของคุณได้รับอนุมัติแล้ว กำลังรอผู้ดูแลออกบัญชี เมื่อออกแล้วจะแสดงวันเริ่มใช้ที่นี่'
                  : 'เมื่อคำขอได้รับอนุมัติและผู้ดูแลออกบัญชีให้ จะแสดงวันเริ่มใช้และอายุสิทธิ์ที่นี่'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mySeats.map((seat) => (
              <SeatCard key={seat.id} seat={seat} now={now} onRequest={onRequest} />
            ))}
          </div>
        )}
        {hasActive && (
          <p className="mt-3 text-xs text-theme-text-muted">
            อย่าลืมแจ้งผลการใช้งานของแผนกทุกเดือน{' '}
            <button type="button" onClick={onOpenUsage} className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
              ไปที่หน้าผลการใช้งานแผนก
            </button>
          </p>
        )}
      </section>

      {/* My requests with timeline */}
      <section aria-labelledby="my-requests-status">
        <h3 id="my-requests-status" className="text-base font-semibold text-theme-text mb-3">คำขอของฉัน</h3>
        {loading ? (
          <div className="rounded-xl border border-theme-border/80 bg-theme-surface p-6 text-sm text-theme-text-muted">กำลังโหลดข้อมูล…</div>
        ) : sortedRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-10 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Inbox size={22} />
            </div>
            <p className="mt-3 text-sm font-semibold text-theme-text">คุณยังไม่มีคำขอ</p>
            <p className="mt-1 text-xs text-theme-text-muted">เริ่มจากกด "ขอใช้งาน AI" แล้วเลือก Claude Team Standard หรือ Premium</p>
          </div>
        ) : (
          <ul className="space-y-4">
            {sortedRequests.map((r) => {
              const requestSeats = seats.filter((s) => s.request_id === r.id);
              const evaluation = latestEvaluation.get(r.id);
              const steps = buildTimeline(r, evaluation, requestSeats, now);
              const meta = statusMeta(r.status);
              const plan = AI_PLANS[normalizePlan(r.tier)];
              const members = asArray<{ name?: string }>(r.team_members);
              return (
                <li key={r.id} className="rounded-xl border border-theme-border/80 bg-theme-surface p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-theme-text">{r.title}</p>
                      <p className="text-xs text-theme-text-muted mt-0.5">
                        {plan.name} · {r.requested_seats} สิทธิ์ · {r.department} · ยื่นเมื่อ {formatDate(r.created_at)}
                      </p>
                    </div>
                    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold shrink-0', meta.badge)}>
                      <meta.Icon size={13} />
                      {meta.label}
                    </span>
                  </div>

                  <Timeline steps={steps} />

                  {evaluation && (
                    <div className="rounded-lg bg-theme-surface-secondary/50 p-3 text-xs space-y-1">
                      <p className="text-theme-text">
                        <span className="text-theme-text-muted">ผลพิจารณา: </span>
                        <span className="font-semibold">{DECISION_LABEL[evaluation.decision] ?? evaluation.decision}</span>
                        <span className="text-theme-text-muted"> · {formatDate(evaluation.evaluated_at)}</span>
                      </p>
                      {evaluation.evaluation_notes && <p className="text-theme-text-muted whitespace-pre-line">{evaluation.evaluation_notes}</p>}
                    </div>
                  )}

                  <p className="text-xs text-theme-text-muted">
                    ผู้ใช้สิทธิ์: {members.length > 0 ? members.map((m) => m?.name).filter(Boolean).join(', ') : r.requester_name}
                  </p>

                  {requestSeats.length > 0 && (
                    <div className="overflow-x-auto rounded-lg border border-theme-border/60">
                      <table className="w-full text-xs">
                        <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
                          <tr>
                            <th className="text-left font-semibold px-3 py-2">ผู้ใช้</th>
                            <th className="text-left font-semibold px-3 py-2">แพ็กเกจ</th>
                            <th className="text-left font-semibold px-3 py-2 whitespace-nowrap">เริ่มใช้</th>
                            <th className="text-left font-semibold px-3 py-2 whitespace-nowrap">ใช้มาแล้ว</th>
                            <th className="text-left font-semibold px-3 py-2">สถานะ</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-theme-border/50">
                          {requestSeats.map((s) => (
                            <tr key={s.id}>
                              <td className="px-3 py-2 text-theme-text">{s.member_name}</td>
                              <td className="px-3 py-2 text-theme-text">{AI_PLANS[normalizePlan(s.plan)].shortName}</td>
                              <td className="px-3 py-2 text-theme-text-muted whitespace-nowrap">{formatDate(s.activated_at)}</td>
                              <td className="px-3 py-2 text-theme-text tabular-nums whitespace-nowrap">{seatAge(s, now).label}</td>
                              <td className="px-3 py-2">
                                <span className={cn('inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold', SEAT_STATUS_META[s.status].badge)}>{SEAT_STATUS_META[s.status].label}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
