import { AI_PLANS, normalizePlan, type AiPlanId } from './aiPlans';
import { asArray } from './aiRequestStatus';
import type { AiTeamMember } from './AiTeamMemberPicker';

/**
 * Seats are the accounts the admin actually issues. A request becomes "in use" only once at least one
 * seat exists for it, and the seat's activated_at is the real start date for "how long have I been using it".
 */
export type AiSeatStatus = 'active' | 'suspended' | 'revoked';

export interface AiSeat {
  id: string;
  workspace_id?: string | null;
  request_id: string;
  user_id?: string | null;
  emp_id: string;
  member_name: string;
  email?: string | null;
  department: string;
  plan: AiPlanId;
  status: AiSeatStatus;
  activated_at: string;
  ends_at?: string | null;
  suspended_at?: string | null;
  revoked_at?: string | null;
  status_note?: string | null;
  created_at?: string;
}

export interface AiDeptUsageMember {
  emp_id: string;
  name: string;
  plan?: AiPlanId;
  active_days: number;
  hours_saved: number;
}

export interface AiDeptUsageReport {
  id: string;
  workspace_id?: string | null;
  department: string;
  report_month: string;
  submitted_by?: string | null;
  submitted_by_name?: string | null;
  member_usage: AiDeptUsageMember[];
  /** Key deliverables achieved with AI help (the old FM-002 "Key Deliverables"). */
  highlights?: string | null;
  challenges?: string | null;
  turnaround_time_reduction?: string | null;
  error_rate_reduction?: string | null;
  created_at?: string;
  updated_at?: string;
}

export const SEAT_STATUS_META: Record<AiSeatStatus, { label: string; badge: string }> = {
  active: { label: 'ใช้งานอยู่', badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' },
  suspended: { label: 'ระงับชั่วคราว', badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30' },
  revoked: { label: 'เพิกถอนแล้ว', badge: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30' },
};

const DAY_MS = 86_400_000;

function toTime(value: string | null | undefined): number | null {
  if (!value) return null;
  const t = new Date(value).getTime();
  return Number.isNaN(t) ? null : t;
}

/** Whole days from `from` to `to` (never negative). */
export function wholeDaysBetween(from: string | null | undefined, to: Date): number {
  const start = toTime(from);
  if (start === null) return 0;
  return Math.max(0, Math.floor((to.getTime() - start) / DAY_MS));
}

/** "45 วัน" under two months, otherwise "3 เดือน 12 วัน" (months counted as 30 days, which is how the contract is described). */
export function formatDuration(days: number): string {
  const d = Math.max(0, Math.floor(days));
  if (d < 1) return 'ไม่ถึง 1 วัน';
  if (d < 60) return `${d} วัน`;
  const months = Math.floor(d / 30);
  const rest = d % 30;
  return rest === 0 ? `${months} เดือน` : `${months} เดือน ${rest} วัน`;
}

export interface SeatAge {
  /** Days the seat has been (or was) in use. For a suspended/revoked seat this stops at the date it stopped. */
  days: number;
  label: string;
}

export function seatAge(seat: AiSeat, now: Date): SeatAge {
  const stoppedAt = seat.status === 'revoked' ? seat.revoked_at : seat.status === 'suspended' ? seat.suspended_at : null;
  const end = stoppedAt ? new Date(stoppedAt) : now;
  const days = wholeDaysBetween(seat.activated_at, Number.isNaN(end.getTime()) ? now : end);
  return { days, label: formatDuration(days) };
}

export interface SeatRemaining {
  /** Negative when the term has already ended. null when no end date is recorded. */
  daysLeft: number | null;
  state: 'none' | 'ok' | 'expiring' | 'expired';
}

/** A term with 14 days or fewer left is flagged so the user can ask for a renewal in time. */
export const EXPIRING_SOON_DAYS = 14;

export function seatRemaining(seat: AiSeat, now: Date): SeatRemaining {
  const end = toTime(seat.ends_at);
  if (end === null) return { daysLeft: null, state: 'none' };
  const daysLeft = Math.ceil((end - now.getTime()) / DAY_MS);
  if (daysLeft < 0) return { daysLeft, state: 'expired' };
  if (daysLeft <= EXPIRING_SOON_DAYS) return { daysLeft, state: 'expiring' };
  return { daysLeft, state: 'ok' };
}

/** Last day of a seat's term: activation date plus the months the request asked for. */
export function seatEndDate(activatedAt: string, contractMonths: number): string {
  const d = new Date(activatedAt);
  const day = d.getDate();
  // Move to the 1st first so Jan 31 + 1 month lands on the last day of February instead of rolling into March
  d.setDate(1);
  d.setMonth(d.getMonth() + Math.max(1, Math.floor(contractMonths) || 1));
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d.toISOString();
}

// ---------------------------------------------------------------------------------------------
// Request timeline (request → review → account issued → in use / suspended / revoked)
// ---------------------------------------------------------------------------------------------

export type TimelineState = 'done' | 'current' | 'todo' | 'blocked';

export interface TimelineStep {
  key: 'submitted' | 'reviewed' | 'provisioned' | 'in_use';
  label: string;
  state: TimelineState;
  /** ISO date the step happened, when known */
  date?: string | null;
  note?: string;
}

interface TimelineRequest {
  status: string;
  created_at: string;
}

interface TimelineEvaluation {
  decision: string;
  evaluated_at: string;
}

export function buildTimeline(request: TimelineRequest, evaluation: TimelineEvaluation | undefined, seats: AiSeat[], now: Date): TimelineStep[] {
  const approved = request.status === 'approved_sandbox' || request.status === 'completed' || seats.length > 0;
  const steps: TimelineStep[] = [{ key: 'submitted', label: 'ยื่นคำขอ', state: 'done', date: request.created_at }];

  // Review
  if (approved) {
    steps.push({ key: 'reviewed', label: 'อนุมัติแล้ว', state: 'done', date: evaluation?.evaluated_at ?? null });
  } else if (request.status === 'waiting_list') {
    steps.push({ key: 'reviewed', label: 'อยู่ในคิวรอ', state: 'current', date: evaluation?.evaluated_at ?? null, note: 'ผ่านการพิจารณาแล้ว รอสิทธิ์ว่าง' });
  } else if (request.status === 'rejected') {
    steps.push({ key: 'reviewed', label: 'ส่งกลับปรับปรุง', state: 'blocked', date: evaluation?.evaluated_at ?? null, note: 'ดูเหตุผลจากผู้พิจารณาแล้วยื่นคำขอใหม่ได้' });
  } else {
    steps.push({ key: 'reviewed', label: 'รอพิจารณา', state: 'current', note: 'ผู้ดูแลกำลังตรวจคำขอ' });
  }

  // Account issued
  const activations = seats.map((s) => toTime(s.activated_at)).filter((t): t is number => t !== null);
  if (seats.length > 0) {
    const first = activations.length > 0 ? new Date(Math.min(...activations)).toISOString() : null;
    steps.push({ key: 'provisioned', label: 'ออกบัญชีแล้ว', state: 'done', date: first, note: `${seats.length} ที่นั่ง` });
  } else if (approved) {
    steps.push({ key: 'provisioned', label: 'รอออกบัญชี', state: 'current', note: 'ผู้ดูแลกำลังออกบัญชีให้ คุณจะได้รับอีเมลเชิญจาก Claude' });
  } else {
    steps.push({ key: 'provisioned', label: 'ออกบัญชี', state: 'todo' });
  }

  // In use / suspended / revoked
  if (seats.length === 0) {
    steps.push({ key: 'in_use', label: 'เริ่มใช้งาน', state: 'todo' });
  } else {
    const active = seats.filter((s) => s.status === 'active');
    const suspended = seats.filter((s) => s.status === 'suspended');
    if (active.length > 0) {
      const oldest = active.reduce((a, b) => (new Date(a.activated_at).getTime() <= new Date(b.activated_at).getTime() ? a : b));
      steps.push({ key: 'in_use', label: 'ใช้งานอยู่', state: 'current', date: oldest.activated_at, note: `ใช้มาแล้ว ${seatAge(oldest, now).label}` });
    } else if (suspended.length > 0) {
      steps.push({ key: 'in_use', label: 'ระงับสิทธิ์', state: 'blocked', date: suspended[0].suspended_at ?? null, note: suspended[0].status_note || undefined });
    } else {
      const revoked = seats[0];
      steps.push({ key: 'in_use', label: 'เพิกถอนสิทธิ์', state: 'blocked', date: revoked.revoked_at ?? null, note: revoked.status_note || undefined });
    }
  }
  return steps;
}

// ---------------------------------------------------------------------------------------------
// Admin helpers: cost summary and ghost seats
// ---------------------------------------------------------------------------------------------

/** Same key the team picker uses, so a person is recognised across requests and seats. */
export const memberKey = (m: AiTeamMember) => m.emp_id || m.email || m.name;

export interface AwaitingRequest<T> {
  request: T;
  /** People on the request who have no live (non-revoked) seat yet */
  waiting: AiTeamMember[];
  /** Number of live seats already issued for the request */
  issued: number;
  /** emp_ids that already hold a live seat */
  taken: Set<string>;
}

/**
 * Approved requests that still have people who never received an account, oldest first.
 * Someone whose account was revoked is not waiting: the admin withdrew it on purpose, so they stay out of the queue
 * until the admin chooses "issue again" on that seat in the registry.
 */
export function awaitingAccountRequests<
  T extends { id: string; status: string; created_at: string; requester_name: string; department: string; team_members?: unknown }
>(requests: T[], seats: AiSeat[]): AwaitingRequest<T>[] {
  return requests
    .filter((r) => r.status === 'approved_sandbox')
    .map((request) => {
      const mine = seats.filter((s) => s.request_id === request.id);
      const live = mine.filter((s) => s.status !== 'revoked');
      // every seat ever issued for this request counts as handled, revoked ones included
      const taken = new Set(mine.map((s) => s.emp_id));
      const listed = asArray<AiTeamMember>(request.team_members);
      const people: AiTeamMember[] =
        listed.length > 0 ? listed : [{ emp_id: '', name: request.requester_name, department: request.department, is_lead: true }];
      const waiting = people.filter((m) => !taken.has(memberKey(m)));
      return { request, waiting, issued: live.length, taken };
    })
    .filter((q) => q.waiting.length > 0)
    .sort((a, b) => new Date(a.request.created_at).getTime() - new Date(b.request.created_at).getTime());
}

/**
 * People of one request whose account was revoked and who have no live account since. Keyed like the roster does:
 * employee code, or the name when the seat has no code. Someone issued again (a live seat exists) is not released.
 */
export function releasedMembers(seatsOfRequest: AiSeat[]): string[] {
  const key = (s: AiSeat) => s.emp_id || s.member_name;
  const live = new Set(seatsOfRequest.filter((s) => s.status !== 'revoked').map(key));
  return Array.from(new Set(seatsOfRequest.filter((s) => s.status === 'revoked' && !live.has(key(s))).map(key)));
}

/** One issued (not revoked) Claude account as the roster shows it. */
export interface RosterSeat {
  id: string;
  member: AiTeamMember;
  department: string;
  requestTitle?: string;
  requestId?: string;
  aiTool?: string;
  /** Active days / hours saved from the department report (last month first, this month if that is all there is). */
  activeDays?: number;
  hoursSaved?: number;
  reportMonth?: string;
}

/**
 * The roster counts accounts that were really issued: active and suspended seats, oldest first. A revoked account
 * gives its slot back. Numbers come from the person's row in the department report.
 */
export function buildRosterSeats(
  seats: AiSeat[],
  requests: Array<{ id: string; title: string; team_members?: unknown }>,
  reports: AiDeptUsageReport[],
  now: Date,
  toolName: (plan: string) => string
): RosterSeat[] {
  const byId = new Map(requests.map((r) => [r.id, r]));
  const cur = monthKey(now);
  const prev = previousMonthKey(now);
  return seats
    .filter((s) => s.status !== 'revoked')
    .slice()
    .sort((a, b) => new Date(a.activated_at).getTime() - new Date(b.activated_at).getTime())
    .map((s) => {
      const req = byId.get(s.request_id);
      const listed = asArray<AiTeamMember>(req?.team_members).find((m) => m.emp_id === s.emp_id);
      const rowIn = (month: string) =>
        reports
          .find((r) => sameDepartment(r.department, s.department) && r.report_month === month)
          ?.member_usage?.find((m) => m.emp_id === s.emp_id);
      const month = rowIn(prev) ? prev : rowIn(cur) ? cur : undefined;
      const row = month ? rowIn(month) : undefined;
      return {
        id: s.id,
        member: { ...(listed ?? {}), emp_id: s.emp_id, name: s.member_name, department: s.department, email: s.email ?? undefined, is_lead: listed?.is_lead },
        department: s.department,
        requestTitle: req?.title,
        requestId: s.request_id,
        aiTool: toolName(s.plan),
        activeDays: row ? Number(row.active_days) || 0 : undefined,
        hoursSaved: row ? Number(row.hours_saved) || 0 : undefined,
        reportMonth: month,
      };
    });
}

export interface SeatCostSummary {
  standard: number;
  premium: number;
  total: number;
  suspended: number;
  monthlyAnnualBillingUsd: number;
  monthlyMonthlyBillingUsd: number;
}

/** Only active seats are counted as running cost; suspended seats are listed separately so the admin remembers to release them in Claude. */
export function summarizeSeatCost(seats: AiSeat[]): SeatCostSummary {
  const active = seats.filter((s) => s.status === 'active');
  const standard = active.filter((s) => normalizePlan(s.plan) === 'team_standard').length;
  const premium = active.filter((s) => normalizePlan(s.plan) === 'team_premium').length;
  return {
    standard,
    premium,
    total: standard + premium,
    suspended: seats.filter((s) => s.status === 'suspended').length,
    monthlyAnnualBillingUsd: standard * AI_PLANS.team_standard.priceAnnualUsd + premium * AI_PLANS.team_premium.priceAnnualUsd,
    monthlyMonthlyBillingUsd: standard * AI_PLANS.team_standard.priceMonthlyUsd + premium * AI_PLANS.team_premium.priceMonthlyUsd,
  };
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function previousMonthKey(date: Date): string {
  return monthKey(new Date(date.getFullYear(), date.getMonth() - 1, 1));
}

export function sameDepartment(a: string | null | undefined, b: string | null | undefined): boolean {
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase() && !!(a || '').trim();
}

/** A new seat gets a grace period before it can be called idle. */
export const GHOST_GRACE_DAYS = 30;

export interface GhostSeat {
  seat: AiSeat;
  reason: 'no_report' | 'no_activity';
}

/**
 * An active seat older than the grace period is "idle" when its department's reports for this month and last
 * month show no active day for the holder. If the department sent no report at all the reason is `no_report`
 * (we do not know), otherwise `no_activity` (reported, but zero days).
 */
export function findGhostSeats(seats: AiSeat[], reports: AiDeptUsageReport[], now: Date): GhostSeat[] {
  const months = new Set([monthKey(now), previousMonthKey(now)]);
  const result: GhostSeat[] = [];
  for (const seat of seats) {
    if (seat.status !== 'active') continue;
    if (wholeDaysBetween(seat.activated_at, now) < GHOST_GRACE_DAYS) continue;
    const deptReports = reports.filter((r) => months.has(r.report_month) && sameDepartment(r.department, seat.department));
    if (deptReports.length === 0) {
      result.push({ seat, reason: 'no_report' });
      continue;
    }
    const used = deptReports.some((r) =>
      (r.member_usage || []).some((m) => m.emp_id === seat.emp_id && Number(m.active_days) > 0)
    );
    if (!used) result.push({ seat, reason: 'no_activity' });
  }
  return result;
}

export interface DeptUsageTotals {
  activeDays: number;
  hoursSaved: number;
  reportingMembers: number;
}

export function totalDeptUsage(members: AiDeptUsageMember[]): DeptUsageTotals {
  return {
    activeDays: members.reduce((sum, m) => sum + (Number(m.active_days) || 0), 0),
    hoursSaved: Math.round(members.reduce((sum, m) => sum + (Number(m.hours_saved) || 0), 0) * 10) / 10,
    reportingMembers: members.filter((m) => Number(m.active_days) > 0).length,
  };
}

/** Largest number of days a person can have been active in a month. */
export function daysInMonth(key: string): number {
  const [y, m] = key.split('-').map(Number);
  if (!y || !m) return 31;
  return new Date(y, m, 0).getDate();
}

export function validateMemberUsage(members: AiDeptUsageMember[], month: string): string[] {
  const errors: string[] = [];
  const max = daysInMonth(month);
  members.forEach((m) => {
    const days = Number(m.active_days);
    const hours = Number(m.hours_saved);
    if (!Number.isFinite(days) || days < 0 || !Number.isInteger(days)) errors.push(`${m.name}: จำนวนวันที่ใช้ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป`);
    else if (days > max) errors.push(`${m.name}: เดือนนี้มีเพียง ${max} วัน`);
    if (!Number.isFinite(hours) || hours < 0) errors.push(`${m.name}: ชั่วโมงที่ประหยัดต้องไม่ติดลบ`);
    else if (hours > 0 && days === 0) errors.push(`${m.name}: ระบุชั่วโมงที่ประหยัดแต่จำนวนวันที่ใช้เป็น 0`);
  });
  return errors;
}

// ---- Numbers for the dashboard, taken from the department reports -----------------------------------------

export const WEEKS_PER_MONTH = 4.2;

/** The most recent report of every department (one row per department). */
export function latestReportPerDepartment(reports: AiDeptUsageReport[]): AiDeptUsageReport[] {
  const latest = new Map<string, AiDeptUsageReport>();
  for (const r of reports) {
    const key = (r.department || '').trim().toLowerCase();
    const prev = latest.get(key);
    if (!prev || r.report_month > prev.report_month) latest.set(key, r);
  }
  return Array.from(latest.values());
}

/** Hours saved in a month, summed over the latest report of each department. */
export function monthlyHoursSaved(reports: AiDeptUsageReport[]): number {
  const total = latestReportPerDepartment(reports).reduce((sum, r) => sum + totalDeptUsage(r.member_usage || []).hoursSaved, 0);
  return Math.round(total * 10) / 10;
}

/** Same figure as hours per week (the dashboard shows both). */
export function weeklyHoursSaved(reports: AiDeptUsageReport[]): number {
  return Math.round((monthlyHoursSaved(reports) / WEEKS_PER_MONTH) * 10) / 10;
}

/** One person's numbers from the most recent report that lists them, or null when never reported. */
export function memberLatestUsage(reports: AiDeptUsageReport[], empId: string): { month: string; days: number; hours: number } | null {
  if (!empId) return null;
  let best: { month: string; days: number; hours: number } | null = null;
  for (const r of reports) {
    const m = (r.member_usage || []).find((x) => x.emp_id === empId);
    if (!m) continue;
    if (!best || r.report_month > best.month) best = { month: r.report_month, days: Number(m.active_days) || 0, hours: Number(m.hours_saved) || 0 };
  }
  return best;
}

export interface RequestMonthUsage {
  month: string;
  activeDays: number;
  hoursSaved: number;
}

/** What the people named on a request reported, month by month, taken from their department's reports. */
export function requestUsageByMonth(empIds: string[], department: string, reports: AiDeptUsageReport[]): RequestMonthUsage[] {
  const ids = new Set(empIds.filter(Boolean));
  return reports
    .filter((r) => sameDepartment(r.department, department))
    .map((r) => {
      const rows = (r.member_usage || []).filter((m) => ids.has(m.emp_id));
      return {
        month: r.report_month,
        activeDays: rows.reduce((max, m) => Math.max(max, Number(m.active_days) || 0), 0),
        hoursSaved: Math.round(rows.reduce((sum, m) => sum + (Number(m.hours_saved) || 0), 0) * 10) / 10,
      };
    })
    .filter((x) => x.activeDays > 0 || x.hoursSaved > 0)
    .sort((a, b) => b.month.localeCompare(a.month));
}

/**
 * An approved request counts as idle when it is past the grace period and none of its people shows an active day
 * in this month's or last month's report of their department (no report at all counts as idle too).
 */
export function requestIsIdle(
  empIds: string[],
  department: string,
  approvedAt: string | null | undefined,
  reports: AiDeptUsageReport[],
  now: Date
): boolean {
  if (approvedAt && wholeDaysBetween(approvedAt, now) < GHOST_GRACE_DAYS) return false;
  const months = new Set([monthKey(now), previousMonthKey(now)]);
  const ids = new Set(empIds.filter(Boolean));
  return !reports.some(
    (r) =>
      months.has(r.report_month) &&
      sameDepartment(r.department, department) &&
      (r.member_usage || []).some((m) => ids.has(m.emp_id) && Number(m.active_days) > 0)
  );
}
