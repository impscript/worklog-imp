import { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardList, Info, RotateCcw, Save, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AI_PLANS, normalizePlan, type AiPlanId } from './aiPlans';
import {
  daysInMonth,
  monthKey,
  sameDepartment,
  totalDeptUsage,
  validateMemberUsage,
  type AiDeptUsageMember,
  type AiDeptUsageReport,
  type AiSeat,
} from './aiSeats';
import type { AiMonthlyReport } from '../../pages/AiEnterprisePage';

export interface DeptUsageSaveInput {
  department: string;
  month: string;
  member_usage: AiDeptUsageMember[];
  /** Key deliverables achieved with AI help */
  highlights: string;
  challenges: string;
  turnaround: string;
  errorRate: string;
  existingId?: string;
}

/** Result of pulling the month's AI work out of the Daily Worklog. */
export interface WorklogSyncResult {
  found: Record<string, { days: number; hours: number }>;
  message: string;
  tone: 'success' | 'info' | 'warning';
}

interface AiDeptUsageProps {
  /** Departments the signed-in user may report for. Admins/managers get every department that has a seat. */
  departments: string[];
  defaultDepartment: string;
  seats: AiSeat[];
  reports: AiDeptUsageReport[];
  /** false when the report table could not be read (migration not applied yet) */
  available: boolean;
  loading: boolean;
  now: Date;
  onSave: (input: DeptUsageSaveInput) => Promise<boolean>;
  /** Looks up each person's AI work in the Daily Worklog for the month (read only). */
  onSyncWorklog: (month: string, empIds: string[]) => Promise<WorklogSyncResult>;
  /** Reports filed with the old per-request form: shown read only below the history. */
  legacyReports: AiMonthlyReport[];
  requestTitles: Record<string, string>;
}

interface Row {
  emp_id: string;
  name: string;
  plan: AiPlanId;
  days: string;
  hours: string;
}

function formatDateTime(iso?: string | null) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('th-TH', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return key;
  return new Date(y, m - 1, 1).toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
}

function lastMonths(now: Date, count: number): string[] {
  return Array.from({ length: count }, (_, i) => monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
}

/** One row per person: their seats in this department (a person may hold seats from several requests). */
function buildRows(seats: AiSeat[], department: string, existing: AiDeptUsageReport | undefined): Row[] {
  const byEmp = new Map<string, Row>();
  seats
    .filter((s) => sameDepartment(s.department, department) && s.status !== 'revoked')
    .forEach((s) => {
      const prev = byEmp.get(s.emp_id);
      // If someone holds both seat types, the Premium seat is the one worth showing.
      const plan = normalizePlan(s.plan);
      if (!prev || (plan === 'team_premium' && prev.plan !== 'team_premium')) {
        byEmp.set(s.emp_id, { emp_id: s.emp_id, name: s.member_name, plan, days: '', hours: '' });
      }
    });

  (existing?.member_usage || []).forEach((m) => {
    const row = byEmp.get(m.emp_id);
    const days = String(Number(m.active_days) || 0);
    const hours = String(Number(m.hours_saved) || 0);
    if (row) {
      row.days = days;
      row.hours = hours;
    } else {
      // Reported earlier but no longer holds a live seat: keep their numbers so a re-save does not drop them.
      byEmp.set(m.emp_id, { emp_id: m.emp_id, name: m.name, plan: normalizePlan(m.plan), days, hours });
    }
  });
  return Array.from(byEmp.values()).sort((a, b) => a.name.localeCompare(b.name, 'th'));
}

interface UsageFormProps {
  department: string;
  month: string;
  rows: Row[];
  existing?: AiDeptUsageReport;
  onSave: AiDeptUsageProps['onSave'];
  onSyncWorklog: AiDeptUsageProps['onSyncWorklog'];
}

function UsageForm({ department, month, rows: initialRows, existing, onSave, onSyncWorklog }: UsageFormProps) {
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [highlights, setHighlights] = useState(existing?.highlights || '');
  const [challenges, setChallenges] = useState(existing?.challenges || '');
  const [turnaround, setTurnaround] = useState(existing?.turnaround_time_reduction || '');
  const [errorRate, setErrorRate] = useState(existing?.error_rate_reduction || '');
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncNote, setSyncNote] = useState<WorklogSyncResult | null>(null);

  const members: AiDeptUsageMember[] = rows.map((r) => ({
    emp_id: r.emp_id,
    name: r.name,
    plan: r.plan,
    active_days: r.days.trim() === '' ? 0 : Number(r.days),
    hours_saved: r.hours.trim() === '' ? 0 : Number(r.hours),
  }));
  const totals = totalDeptUsage(members.filter((m) => Number.isFinite(m.active_days) && Number.isFinite(m.hours_saved)));
  const maxDays = daysInMonth(month);

  const setRow = (empId: string, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.emp_id === empId ? { ...r, ...patch } : r)));

  const sync = async () => {
    setSyncing(true);
    setSyncNote(null);
    try {
      const result = await onSyncWorklog(month, rows.map((r) => r.emp_id));
      setSyncNote(result);
      const ids = Object.keys(result.found);
      if (ids.length > 0) {
        setRows((prev) =>
          prev.map((r) => {
            const hit = result.found[r.emp_id];
            return hit ? { ...r, days: String(hit.days), hours: String(hit.hours) } : r;
          })
        );
      }
    } finally {
      setSyncing(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problems = validateMemberUsage(members, month);
    if (rows.length === 0) problems.push('ไม่มีผู้ใช้สิทธิ์ในแผนกนี้ให้รายงาน');
    if (!highlights.trim()) problems.push('กรุณาระบุชิ้นงานสำคัญที่สำเร็จโดยมี AI ช่วย');
    setErrors(problems);
    if (problems.length > 0) return;
    setSaving(true);
    try {
      await onSave({
        department,
        month,
        member_usage: members,
        highlights: highlights.trim(),
        challenges: challenges.trim(),
        turnaround: turnaround.trim(),
        errorRate: errorRate.trim(),
        existingId: existing?.id,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-4">
        <div>
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">ดึงตัวเลขจากบันทึกงาน (Daily Worklog)</p>
          <p className="text-[11px] text-theme-text-muted mt-0.5 leading-relaxed">
            ระบบนับวันที่แต่ละคนบันทึกงาน AI ในเดือนนี้ให้ แล้วคำนวณชั่วโมงที่ประหยัดโดยประมาณ ตรวจและแก้ไขตัวเลขได้ก่อนส่ง
          </p>
        </div>
        <button
          type="button"
          onClick={() => void sync()}
          disabled={syncing || rows.length === 0}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
        >
          <RotateCcw size={14} className={syncing ? 'animate-spin' : undefined} />
          {syncing ? 'กำลังดึงข้อมูล…' : 'ดึงข้อมูลจาก Worklog'}
        </button>
      </div>
      {syncNote && (
        <p
          role="status"
          className={cn(
            'text-xs rounded-lg border px-3 py-2 -mt-2',
            syncNote.tone === 'success' && 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
            syncNote.tone === 'info' && 'border-theme-border bg-theme-surface-secondary text-theme-text-muted',
            syncNote.tone === 'warning' && 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
          )}
        >
          {syncNote.message}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-theme-border/80 bg-theme-surface">
        <table className="w-full text-xs">
          <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
            <tr>
              <th className="text-left font-semibold px-3 py-2.5">ผู้ใช้สิทธิ์</th>
              <th className="text-left font-semibold px-3 py-2.5">แพ็กเกจ</th>
              <th className="text-left font-semibold px-3 py-2.5 w-36">วันที่ใช้งานจริง (วัน)</th>
              <th className="text-left font-semibold px-3 py-2.5 w-40">ประหยัดเวลาได้ (ชม.)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-theme-border/50">
            {rows.map((r) => (
              <tr key={r.emp_id}>
                <td className="px-3 py-2">
                  <span className="block font-medium text-theme-text">{r.name}</span>
                  <span className="block text-[11px] text-theme-text-muted">{r.emp_id}</span>
                </td>
                <td className="px-3 py-2 text-theme-text">{AI_PLANS[r.plan].shortName}</td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={maxDays}
                    step={1}
                    value={r.days}
                    onChange={(e) => setRow(r.emp_id, { days: e.target.value })}
                    aria-label={`วันที่ใช้งานจริงของ ${r.name}`}
                    placeholder="0"
                    className="w-full text-xs py-1.5 px-2.5 rounded-lg bg-theme-surface-secondary border border-theme-border text-theme-text font-mono focus:outline-none focus:border-indigo-500"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step={0.5}
                    value={r.hours}
                    onChange={(e) => setRow(r.emp_id, { hours: e.target.value })}
                    aria-label={`ชั่วโมงที่ประหยัดของ ${r.name}`}
                    placeholder="0"
                    className="w-full text-xs py-1.5 px-2.5 rounded-lg bg-theme-surface-secondary border border-theme-border text-theme-text font-mono focus:outline-none focus:border-indigo-500"
                  />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-theme-surface-secondary/40 text-theme-text">
            <tr>
              <td className="px-3 py-2 font-semibold" colSpan={2}>
                รวมทั้งแผนก · ใช้งานจริง {totals.reportingMembers}/{rows.length} คน
              </td>
              <td className="px-3 py-2 font-mono font-semibold tabular-nums">{totals.activeDays} วัน</td>
              <td className="px-3 py-2 font-mono font-semibold tabular-nums">{totals.hoursSaved} ชม.</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-[11px] text-theme-text-muted -mt-2">
        วันที่ใช้งานจริง = จำนวนวันในเดือนนี้ที่ใช้ Claude ช่วยงาน (ไม่เกิน {maxDays} วัน) ใส่ 0 หากไม่ได้ใช้เลย
      </p>

      <div className="space-y-4">
        <div>
          <label htmlFor="usage-highlights" className="block text-xs font-medium text-theme-text mb-1">
            ชิ้นงานสำคัญที่สำเร็จโดยมี AI ช่วย (Key Deliverables) *
          </label>
          <textarea
            id="usage-highlights"
            rows={3}
            value={highlights}
            onChange={(e) => setHighlights(e.target.value)}
            placeholder="ระบุสิ่งที่ส่งมอบได้จริง เช่น ตรวจสัญญาคู่ค้าได้ 24 ฉบับ, สร้าง Agent สรุปข่าวสารอัตโนมัติ"
            className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="usage-turnaround" className="block text-xs font-medium text-theme-text-muted mb-1">ความเร็วในการส่งมอบงาน (ไม่บังคับ)</label>
            <input
              id="usage-turnaround"
              type="text"
              value={turnaround}
              onChange={(e) => setTurnaround(e.target.value)}
              placeholder="เช่น เดิมใช้เวลา 3 วัน ลดเหลือ 4 ชั่วโมง"
              className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label htmlFor="usage-errorrate" className="block text-xs font-medium text-theme-text-muted mb-1">การลดข้อผิดพลาด (ไม่บังคับ)</label>
            <input
              id="usage-errorrate"
              type="text"
              value={errorRate}
              onChange={(e) => setErrorRate(e.target.value)}
              placeholder="เช่น ลดการแก้งานซ้ำลง 80%"
              className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
        <div>
          <label htmlFor="usage-challenges" className="block text-xs font-medium text-theme-text-muted mb-1">ปัญหา / ข้อจำกัดที่พบ (ไม่บังคับ)</label>
          <textarea
            id="usage-challenges"
            rows={2}
            value={challenges}
            onChange={(e) => setChallenges(e.target.value)}
            placeholder="เช่น โควตาหมดก่อนสิ้นเดือน ต้องการเพิ่มสิทธิ์ หรืองานประเภทไหนที่ AI ยังช่วยไม่ได้"
            className="w-full text-xs py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {errors.length > 0 && (
        <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-rose-700 dark:text-rose-300">
          <p className="font-semibold mb-1">ยังบันทึกไม่ได้ ต้องแก้ {errors.length} รายการ</p>
          <ul className="list-disc list-inside space-y-0.5">
            {errors.map((err) => (
              <li key={err}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <Save size={16} />
          {saving ? 'กำลังบันทึก…' : existing ? 'อัปเดตรายงานเดือนนี้' : 'ส่งรายงาน'}
        </button>
      </div>
    </form>
  );
}

export default function AiDeptUsage({
  departments, defaultDepartment, seats, reports, available, loading, now, onSave, onSyncWorklog, legacyReports, requestTitles,
}: AiDeptUsageProps) {
  const [pickedDept, setPickedDept] = useState('');
  const [month, setMonth] = useState(() => monthKey(now));

  const department = departments.includes(pickedDept)
    ? pickedDept
    : departments.find((d) => sameDepartment(d, defaultDepartment)) || departments[0] || '';
  const months = useMemo(() => lastMonths(now, 6), [now]);

  const deptReports = useMemo(
    () => reports.filter((r) => sameDepartment(r.department, department)).sort((a, b) => b.report_month.localeCompare(a.report_month)),
    [reports, department]
  );
  const existing = deptReports.find((r) => r.report_month === month);
  const rows = useMemo(() => buildRows(seats, department, existing), [seats, department, existing]);
  const currentMonthDone = deptReports.some((r) => r.report_month === monthKey(now));

  if (loading) {
    return <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><div className="rounded-xl border border-theme-border/80 bg-theme-surface p-6 text-sm text-theme-text-muted">กำลังโหลดข้อมูล…</div></div>;
  }

  if (departments.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center animate-fade-in">
        <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
          <ShieldAlert size={22} />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-theme-text">ยังไม่มีสิทธิ์รายงานผลการใช้งาน</h2>
        <p className="mt-1 text-sm text-theme-text-muted">
          หน้านี้สำหรับผู้ที่ได้รับบัญชี Claude แล้ว หรือหัวหน้าแผนก เมื่อได้รับบัญชีจะรายงานผลของแผนกได้ที่นี่
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-fade-in">
      <div>
        <h2 className="text-xl font-bold text-theme-text">ผลการใช้งาน AI ของแผนก</h2>
        <p className="text-sm text-theme-text-muted mt-0.5">
          นี่คือที่ส่งรายงานผลการใช้งานที่เดียว แผนกส่งเดือนละครั้ง (ภายในวันที่ 25) ผู้ใช้ Claude ในแผนกหรือหัวหน้าแผนกอัปเดตได้ทุกคน ข้อมูลนี้ใช้ตรวจว่าสิทธิ์ถูกใช้งานจริง สรุปผลบนหน้า "ผลลัพธ์ & สถิติ" และตัดสินใจต่ออายุ
        </p>
      </div>

      {!available && (
        <div role="status" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
          <Info size={15} className="shrink-0 mt-0.5" />
          <span>ระบบเก็บรายงานยังไม่พร้อมใช้งานในฐานข้อมูล (รอรัน migration 20261201100000) รายงานที่ส่งตอนนี้จะแสดงเฉพาะในหน้านี้ชั่วคราว</span>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-theme-border/80 bg-theme-surface p-4">
        <div className="min-w-[14rem] flex-1">
          <label htmlFor="usage-dept" className="block text-xs font-medium text-theme-text-muted mb-1">แผนก</label>
          {departments.length > 1 ? (
            <select
              id="usage-dept"
              value={department}
              onChange={(e) => setPickedDept(e.target.value)}
              className="w-full text-sm py-2 px-3 rounded-lg bg-theme-surface-secondary border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          ) : (
            <p id="usage-dept" className="text-sm font-semibold text-theme-text py-2">{department}</p>
          )}
        </div>
        <div>
          <label htmlFor="usage-month" className="block text-xs font-medium text-theme-text-muted mb-1">รอบเดือน</label>
          <select
            id="usage-month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="text-sm py-2 px-3 rounded-lg bg-theme-surface-secondary border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500"
          >
            {months.map((m) => (
              <option key={m} value={m}>{monthLabel(m)}{reports.some((r) => sameDepartment(r.department, department) && r.report_month === m) ? ' ✓' : ''}</option>
            ))}
          </select>
        </div>
        <div className={cn('inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold', currentMonthDone ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300')}>
          {currentMonthDone ? <CheckCircle2 size={14} /> : <ClipboardList size={14} />}
          {currentMonthDone ? 'เดือนนี้ส่งรายงานแล้ว' : 'เดือนนี้ยังไม่ส่งรายงาน'}
        </div>
      </div>

      {existing && (
        <p className="text-xs text-theme-text-muted" role="status">
          มีรายงานของ {monthLabel(month)} แล้ว ส่งโดย {existing.submitted_by_name || 'ไม่ระบุ'} เมื่อ {formatDateTime(existing.updated_at || existing.created_at)} แก้ไขแล้วกดอัปเดตได้
        </p>
      )}

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-10 text-center">
          <p className="text-sm font-semibold text-theme-text">แผนกนี้ยังไม่มีบัญชี Claude ที่ออกให้</p>
          <p className="mt-1 text-xs text-theme-text-muted">เมื่อผู้ดูแลออกบัญชีให้สมาชิกในแผนกแล้ว รายชื่อจะปรากฏที่นี่ให้รายงานได้</p>
        </div>
      ) : (
        <UsageForm
          key={`${department}|${month}|${existing?.id ?? 'new'}|${existing?.updated_at ?? ''}|${rows.map((r) => r.emp_id).join(',')}`}
          department={department}
          month={month}
          rows={rows}
          existing={existing}
          onSave={onSave}
          onSyncWorklog={onSyncWorklog}
        />
      )}

      {/* History */}
      <section aria-labelledby="usage-history">
        <h3 id="usage-history" className="text-base font-semibold text-theme-text mb-3">รายงานที่ส่งแล้ว</h3>
        {deptReports.length === 0 ? (
          <p className="text-xs text-theme-text-muted">ยังไม่มีรายงานของแผนกนี้</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-theme-border/80 bg-theme-surface">
            <table className="w-full text-xs">
              <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
                <tr>
                  <th className="text-left font-semibold px-3 py-2.5">เดือน</th>
                  <th className="text-right font-semibold px-3 py-2.5">ใช้งานจริง</th>
                  <th className="text-right font-semibold px-3 py-2.5">วันรวม</th>
                  <th className="text-right font-semibold px-3 py-2.5">ประหยัด (ชม.)</th>
                  <th className="text-left font-semibold px-3 py-2.5">ชิ้นงานสำคัญ</th>
                  <th className="text-left font-semibold px-3 py-2.5">ส่งโดย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-theme-border/50">
                {deptReports.map((r) => {
                  const t = totalDeptUsage(r.member_usage || []);
                  return (
                    <tr key={r.id} className="hover:bg-theme-surface-secondary/40">
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => setMonth(r.report_month)} className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
                          {monthLabel(r.report_month)}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{t.reportingMembers}/{(r.member_usage || []).length} คน</td>
                      <td className="px-3 py-2 text-right tabular-nums">{t.activeDays}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{t.hoursSaved}</td>
                      <td className="px-3 py-2 text-theme-text max-w-xs truncate" title={r.highlights || undefined}>{r.highlights || '—'}</td>
                      <td className="px-3 py-2 text-theme-text-muted">{r.submitted_by_name || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {legacyReports.length > 0 && (
        <details className="rounded-xl border border-theme-border/80 bg-theme-surface group">
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-semibold text-theme-text flex items-center justify-between">
            <span>รายงานรายโครงการแบบเดิม ({legacyReports.length} ฉบับ)</span>
            <span className="text-[11px] font-normal text-theme-text-muted">ดูย้อนหลังอย่างเดียว ส่งรายงานใหม่ที่ฟอร์มด้านบน</span>
          </summary>
          <div className="overflow-x-auto border-t border-theme-border/60">
            <table className="w-full text-xs">
              <thead className="bg-theme-surface-secondary/60 text-theme-text-muted">
                <tr>
                  <th className="text-left font-semibold px-3 py-2.5">เดือน</th>
                  <th className="text-left font-semibold px-3 py-2.5">โครงการ</th>
                  <th className="text-right font-semibold px-3 py-2.5">วันใช้งาน</th>
                  <th className="text-right font-semibold px-3 py-2.5">ประหยัด (ชม./สัปดาห์)</th>
                  <th className="text-left font-semibold px-3 py-2.5">ชิ้นงานที่ส่งมอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-theme-border/50">
                {[...legacyReports]
                  .sort((a, b) => b.report_month.localeCompare(a.report_month))
                  .map((r) => (
                    <tr key={r.id}>
                      <td className="px-3 py-2 whitespace-nowrap">{monthLabel(r.report_month)}</td>
                      <td className="px-3 py-2">{requestTitles[r.request_id] || 'โครงการ AI'}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.active_days}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{r.actual_hours_saved_per_week}</td>
                      <td className="px-3 py-2 max-w-sm truncate" title={r.key_deliverables}>{r.key_deliverables}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
