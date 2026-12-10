import { supabase } from './supabase';

export type ProjectStatus = 'planning' | 'in_progress' | 'testing' | 'completed' | 'on_hold' | 'inactive' | 'sunset' | 'retired';
export type ProjectHealth = 'on_track' | 'at_risk' | 'delayed' | 'on_hold' | 'completed' | 'planning' | 'archived';
export type TeamRole = 'lead' | 'developer' | 'qa' | 'uiux' | 'consultant' | 'support' | 'other';

export interface TeamMemberContribution {
  id?: string;
  project_id: string;
  user_id: string;
  user_name: string;
  emp_id?: string | null;
  role_in_project: TeamRole;
  target_contribution_percent: number; // e.g. 40.0
  manual_actual_hours?: number | null; // manual adjust if worklog wasn't logged
  manual_actual_percent?: number | null; // manual adjust override %
  // Computed fields
  logged_worklog_hours?: number;
  actual_contribution_percent?: number;
  notes?: string | null;
}

export interface ProjectMilestone {
  id?: string;
  project_id: string;
  milestone_name: string;
  start_date?: string | null;
  due_date?: string | null;
  status: 'planning' | 'in_progress' | 'completed' | 'blocked';
  progress_percent: number;
  assigned_user_id?: string | null;
  assigned_user_name?: string | null;
  sequence_order: number;
  notes?: string | null;
}

export interface ProjectCostSavings {
  id?: string;
  project_id: string;
  direct_savings_mode?: 'cost_reduction' | 'replacement' | 'new_capability' | null;
  // 1. Direct Cash Savings (Hard Savings)
  direct_savings_annual: number;
  direct_baseline_cost_annual?: number | null;
  direct_target_cost_annual?: number | null;
  direct_savings_notes?: string | null;
  // 2. Indirect Manhour / Productivity Savings
  indirect_manhour_saved_annual: number;
  indirect_hourly_rate: number;
  indirect_savings_annual: number; // computed
  indirect_savings_notes?: string | null;
  // 3. Cost Avoidance (Future Costs Avoided)
  avoidance_savings_annual: number;
  avoidance_savings_notes?: string | null;
  // 4. Support / Maintenance Savings (OpEx Saved)
  support_savings_annual: number;
  support_ticket_baseline_monthly?: number | null;
  support_ticket_target_monthly?: number | null;
  support_cost_per_ticket?: number | null;
  support_hours_per_ticket?: number | null;
  support_hourly_rate?: number | null;
  support_savings_notes?: string | null;
  incremental_run_cost_annual?: number | null;
  // Manual override if custom calculation
  manual_total_savings_override?: number | null;
  // Value Add bonus applied on top of the indirect subtotal (0 = disabled)
  value_add_multiplier?: number | null;
  // Final multiplicative step on the grand total (100 = full amount)
  savings_share_percentage?: number | null;
  // Supplementary "realized this year" figure for partial-year launches; display-only
  months_realized_this_year?: number | null;
  // Reach: how many people / departments benefit from this project's savings
  beneficiary_headcount?: number | null;
  beneficiary_department_count?: number | null;
  // Calculation details & Audit evidence
  baseline_before?: string | null;
  target_after?: string | null;
  calculation_formula?: string | null;
  ref_proof_url?: string | null;
  // Verification sign-off
  verification_status: 'draft' | 'pending' | 'verified' | 'rejected';
  verified_by?: string | null;
  verified_at?: string | null;
}

export interface IndirectSavingsItem {
  id: string;
  project_id: string;
  label: string;
  category?: string | null;
  position_level?: string | null;
  department?: string | null;
  monthly_salary: number;
  headcount: number;
  days_saved_per_month: number;
  working_days_per_month: number;
  notes?: string | null;
  sequence_order: number;
}

export interface DirectMarketRateItem {
  id: string;
  project_id: string;
  position_label: string;
  experience_bracket?: string | null;
  monthly_rate: number;
  headcount: number;
  man_days: number;
  working_days_per_month: number;
  source_note?: string | null;
  sequence_order: number;
}

export interface AvoidanceItem {
  id: string;
  project_id: string;
  mode: 'cost_reduction' | 'replacement';
  label: string;
  baseline_cost_annual: number;
  target_cost_annual: number;
  notes?: string | null;
  sequence_order: number;
}

export interface GanttProject {
  worklog_project_type?: string | null;
  id: string;
  project_name: string;
  is_hidden_from_gantt?: boolean;
  project_slug?: string;
  description?: string | null;
  workspace_id?: string | null;
  parent_project_id?: string | null;
  parent_name?: string | null;
  status: ProjectStatus;
  project_type: string;
  owner_holding?: string | null;
  owner_team?: string | null;
  start_date?: string | null;
  due_date?: string | null;
  planned_start_date?: string | null;
  planned_due_date?: string | null;
  usage_status?: string | null;
  last_usage_note?: string | null;
  progress_percent: number;
  head_lead_user_id?: string | null;
  head_lead_name?: string | null;
  head_lead_emp_id?: string | null;
  project_health: ProjectHealth;
  // Related lists
  team_contributions: TeamMemberContribution[];
  milestones: ProjectMilestone[];
  cost_savings?: ProjectCostSavings | null;
  indirect_savings_items?: IndirectSavingsItem[];
  direct_market_rate_items?: DirectMarketRateItem[];
  avoidance_items?: AvoidanceItem[];
  children?: GanttProject[];
  // Computed metrics
  total_worklog_hours: number;
  total_savings_annual: number;
  /**
   * Set only on a parent that has modules: its savings are the sum of its modules' savings (one line per module),
   * not a figure of its own, so the parent's own savings sheet is read-only.
   */
  module_savings?: ModuleSavingsLine[];
}

export interface ModuleSavingsLine {
  id: string;
  project_name: string;
  amount: number;
}

export interface ProjectGanttOverviewPayload {
  start_date?: string | null;
  due_date?: string | null;
  planned_start_date?: string | null;
  planned_due_date?: string | null;
  usage_status?: string | null;
  last_usage_note?: string | null;
  progress_percent?: number;
  status?: ProjectStatus;
  head_lead_user_id?: string | null;
  head_lead_name?: string | null;
  owner_team?: string | null;
  owner_holding?: string | null;
  worklog_project_type?: string | null;
  project_health?: ProjectHealth;
}

/**
 * Employee photo from the HRMS photocard endpoint (public, no login). The old WMS face endpoint
 * answers 401 without a session, so every avatar fell back to initials. `size` is the image edge in px.
 */
export function getEmployeePhotoUrl(empId?: string | null, size = 120): string | null {
  const id = (empId || '').trim();
  if (!id || id === 'N/A') return null;
  return `https://api-idms.advanceagro.net/hrms/employee/${encodeURIComponent(id)}/photocard/?size=${size}`;
}

/**
 * Resolves the employee photo URL, falling back to a UI-Avatars initials image when there is no employee id.
 */
export function getUserAvatarUrl(name?: string | null, empId?: string | null, size = 120): string {
  const photo = getEmployeePhotoUrl(empId, size);
  if (photo) return photo;
  const cleanName = (name || 'User')
    .replace(/^(นาย|นางสาว|นาง|คุณ|ดร\.|dr\.|mr\.|ms\.|mrs\.)\s*/i, '')
    .trim();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=6366f1&color=fff&bold=true`;
}

export function getUiAvatarFallbackUrl(name?: string | null, bg = '6366f1'): string {
  const cleanName = (name || 'User')
    .replace(/^(นาย|นางสาว|นาง|คุณ|ดร\.|dr\.|mr\.|ms\.|mrs\.)\s*/i, '')
    .trim();
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(cleanName)}&background=${bg}&color=fff&bold=true`;
}

/**
 * Builds a hierarchical parent > child tree from a flat list of Gantt projects
 */

export const PROJECT_TYPE_META: Record<
  string,
  { label: string; icon: string; badge: string; category: 'project' | 'support' | 'management' | 'other' }
> = {
  Project: {
    label: 'Project',
    icon: '🚀',
    badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
    category: 'project',
  },
  Upgrade: {
    label: 'Upgrade',
    icon: '⚡',
    badge: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    category: 'project',
  },
  'Support MA': {
    label: 'Support MA',
    icon: '🛠️',
    badge: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
    category: 'support',
  },
  'Support Go-Live': {
    label: 'Support Go-Live',
    icon: '🚀',
    badge: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
    category: 'support',
  },
  Management: {
    label: 'Management',
    icon: '📋',
    badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
    category: 'management',
  },
  'Add On (Plus)': {
    label: 'Add On (Plus)',
    icon: '➕',
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    category: 'other',
  },
};

// "Add On (Plus)" work is unplanned by nature (ad-hoc scope added mid-flight),
// so it never gets a Plan bar on the roadmap or a Plan date pair in the drawer.
export function isAddOnPlusType(type?: string | null): boolean {
  return (type || '').trim().toLowerCase() === 'add on (plus)';
}

export function getProjectTypeMeta(type?: string | null) {
  if (!type) {
    return {
      label: 'Project',
      icon: '🚀',
      badge: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
      category: 'project' as const,
    };
  }
  if (PROJECT_TYPE_META[type]) return PROJECT_TYPE_META[type];
  const lower = type.toLowerCase();
  if (lower.includes('support') || lower.includes('ma') || lower.includes('routine')) {
    return {
      label: type,
      icon: '🛠️',
      badge: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
      category: 'support' as const,
    };
  }
  if (lower.includes('manage')) {
    return {
      label: type,
      icon: '📋',
      badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30',
      category: 'management' as const,
    };
  }
  return {
    label: type,
    icon: '🚀',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    category: 'project' as const,
  };
}

export function buildGanttTree(projects: GanttProject[]): GanttProject[] {
  const map = new Map<string, GanttProject>();
  const roots: GanttProject[] = [];

  projects.forEach((p) => {
    map.set(p.id, { ...p, children: [] });
  });

  projects.forEach((p) => {
    const node = map.get(p.id)!;
    if (p.parent_project_id && map.has(p.parent_project_id)) {
      const parent = map.get(p.parent_project_id)!;
      if (!parent.children) parent.children = [];
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, { label: string; color: string; bg: string; dot: string }> = {
  planning: {
    label: 'Planning',
    color: 'text-blue-700 dark:text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  in_progress: {
    label: 'In Progress',
    color: 'text-amber-700 dark:text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  testing: {
    label: 'Testing / UAT',
    color: 'text-purple-700 dark:text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300',
    dot: 'bg-purple-500',
  },
  completed: {
    label: 'Completed',
    color: 'text-emerald-700 dark:text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  on_hold: {
    label: 'On Hold',
    color: 'text-slate-600 dark:text-slate-400',
    bg: 'bg-slate-500/10 border-slate-500/30 text-slate-700 dark:text-slate-300',
    dot: 'bg-slate-400',
  },
  inactive: {
    label: 'Inactive',
    color: 'text-stone-600 dark:text-stone-400',
    bg: 'bg-stone-500/10 border-stone-500/30 text-stone-700 dark:text-stone-300',
    dot: 'bg-stone-400',
  },
  sunset: {
    label: 'Sunset',
    color: 'text-zinc-600 dark:text-zinc-400',
    bg: 'bg-zinc-500/10 border-zinc-500/30 text-zinc-700 dark:text-zinc-300',
    dot: 'bg-zinc-400',
  },
  retired: {
    label: 'Retired',
    color: 'text-neutral-600 dark:text-neutral-400',
    bg: 'bg-neutral-500/10 border-neutral-500/30 text-neutral-700 dark:text-neutral-300',
    dot: 'bg-neutral-400',
  },
};

export const PROJECT_HEALTH_LABELS: Record<ProjectHealth, { label: string; badge: string; icon: string }> = {
  on_track: {
    label: 'On Track',
    badge: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    icon: '🟢',
  },
  at_risk: {
    label: 'At Risk',
    badge: 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300',
    icon: '🟡',
  },
  delayed: {
    label: 'Delayed',
    badge: 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300',
    icon: '🔴',
  },
  on_hold: {
    label: 'On Hold',
    badge: 'bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300',
    icon: '⏸️',
  },
  completed: {
    label: 'Completed',
    badge: 'bg-blue-500/15 border-blue-500/30 text-blue-700 dark:text-blue-300',
    icon: '✅',
  },
  planning: {
    label: 'Planning',
    badge: 'bg-purple-500/15 border-purple-500/30 text-purple-700 dark:text-purple-300',
    icon: '🗓️',
  },
  archived: {
    label: 'Archived',
    badge: 'bg-stone-500/15 border-stone-500/30 text-stone-700 dark:text-stone-300',
    icon: '📦',
  },
};

// Whether a shipped project is actually still being used — separate from
// `status` (which tracks schedule phase), set manually by whoever checks in
// with the real users, defaulting to "unverified" until someone does.
export const USAGE_STATUS_META: Record<string, { label: string; shortLabel: string; badge: string; icon: string }> = {
  active: {
    label: 'Active (ใช้งานอยู่)',
    shortLabel: 'Active',
    badge: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    icon: '🟢',
  },
  inactive: {
    label: 'Inactive (เลิกใช้แล้ว)',
    shortLabel: 'Inactive',
    badge: 'bg-slate-500/15 border-slate-500/30 text-slate-700 dark:text-slate-300',
    icon: '⚪',
  },
  unverified: {
    label: 'Unverified (ยังไม่ได้ตรวจสอบ)',
    shortLabel: 'Unverified',
    badge: 'bg-amber-500/15 border-amber-500/30 text-amber-700 dark:text-amber-300',
    icon: '❓',
  },
};

export const TEAM_ROLE_LABELS: Record<TeamRole, string> = {
  lead: '👑 Head / Project Lead',
  developer: '💻 Developer / Engineer',
  qa: '🧪 QA / Tester',
  uiux: '🎨 UI/UX Designer',
  consultant: '💡 Solution Consultant',
  support: '🛠️ Support / Operations',
  other: '📁 Contributor',
};

/**
 * Calculates Project Health based on Status, Due Date, and Progress
 */
export function calculateProjectHealth(
  startDateStr?: string | null,
  dueDateStr?: string | null,
  progressPercent: number = 0,
  status: ProjectStatus = 'in_progress'
): ProjectHealth {
  // 1. Specific lifecycle statuses override pace
  if (status === 'on_hold') return 'on_hold';
  if (status === 'completed') return 'completed';
  if (status === 'sunset' || status === 'retired' || status === 'inactive') return 'archived';
  if (status === 'planning') return 'planning';

  // 2. Active execution schedule health check
  if (!dueDateStr) return 'on_track';

  const now = new Date();
  const dueDate = new Date(dueDateStr);
  const nowTime = now.getTime();
  const dueDateTime = dueDate.getTime();

  // If already past due date and not 100% complete
  if (nowTime > dueDateTime && progressPercent < 100) {
    return 'delayed';
  }

  // Calculate elapsed progress vs timeline ratio
  if (startDateStr) {
    const startDate = new Date(startDateStr);
    const totalDuration = dueDateTime - startDate.getTime();
    const elapsed = nowTime - startDate.getTime();
    if (totalDuration > 0 && elapsed > 0) {
      const elapsedRatio = elapsed / totalDuration;
      // If elapsed time is more than 75% but progress is under 50%
      if (elapsedRatio >= 0.75 && progressPercent < 50) {
        return 'at_risk';
      }
    }
  }

  // If due within 14 days and progress is under 70%
  const daysRemaining = (dueDateTime - nowTime) / (1000 * 60 * 60 * 24);
  if (daysRemaining <= 14 && progressPercent < 70) {
    return 'at_risk';
  }

  return 'on_track';
}

/**
 * The dates that decide which year a project belongs to: the PLAN dates, falling back to the actual dates only
 * where no plan was set (Add On (Plus) projects have no plan). Actual dates move as work happens, so a project
 * planned to run from late this year into next year (work now, performance claimed next year) stays in both years.
 */
function getPlacementDates(project: GanttProject): { start: string | null; due: string | null } {
  return {
    start: project.planned_start_date || project.start_date || null,
    due: project.planned_due_date || project.due_date || null,
  };
}

/**
 * Checks if a project's PLANNED timeline overlaps with a given calendar year.
 */
export function isProjectInYear(project: GanttProject, year: number | 'all'): boolean {
  if (year === 'all') return true;

  const yearStart = new Date(year, 0, 1, 0, 0, 0).getTime();
  const yearEnd = new Date(year, 11, 31, 23, 59, 59).getTime();
  const dates = getPlacementDates(project);

  let pStart = yearStart;
  if (dates.start) {
    const parsed = new Date(dates.start).getTime();
    if (!isNaN(parsed)) pStart = parsed;
  }

  let pDue = yearEnd;
  if (dates.due) {
    const parsed = new Date(dates.due).getTime();
    if (!isNaN(parsed)) pDue = parsed;
  } else {
    // If no due date, project defaults to 30 days after start_date
    pDue = pStart + 30 * 86400000;
  }

  // Intersect condition: [pStart, pDue] overlaps with [yearStart, yearEnd]
  return pStart <= yearEnd && pDue >= yearStart;
}

/**
 * Extracts all unique years from projects plus surrounding window (current year ± 2)
 */
export function getAvailableProjectYears(projects: GanttProject[]): number[] {
  const currentYear = new Date().getFullYear();
  const yearSet = new Set<number>([
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
    currentYear + 2,
  ]);

  projects.forEach((p) => {
    const dates = getPlacementDates(p);
    for (const value of [dates.start, dates.due]) {
      if (!value) continue;
      const y = new Date(value).getFullYear();
      if (!isNaN(y) && y >= 2000 && y <= 2100) yearSet.add(y);
    }
  });

  return Array.from(yearSet).sort((a, b) => b - a); // Descending (e.g. 2028, 2027, 2026, 2025, 2024)
}

/**
 * Computes Gross Annual Savings from 4-Dimension Cost Savings
 */
export function calculateGrossSavings(savings?: Partial<ProjectCostSavings> | null): number {
  if (!savings) return 0;
  if (savings.manual_total_savings_override !== undefined && savings.manual_total_savings_override !== null) {
    return Number(savings.manual_total_savings_override);
  }

  const baselineCost = Number(savings.direct_baseline_cost_annual) || 0;
  const targetCost = Number(savings.direct_target_cost_annual) || 0;
  const hasDirectCalculator = baselineCost > 0 || targetCost > 0;
  const direct = hasDirectCalculator
    ? Math.max(0, baselineCost - targetCost)
    : Number(savings.direct_savings_annual) || 0;
  const indirectHours = Number(savings.indirect_manhour_saved_annual) || 0;
  const rate = Number(savings.indirect_hourly_rate ?? 350);
  const indirect = Number(savings.indirect_savings_annual) || (indirectHours * rate);
  const avoidance = Number(savings.avoidance_savings_annual) || 0;
  const supportBaseline = Number(savings.support_ticket_baseline_monthly) || 0;
  const supportTarget = Number(savings.support_ticket_target_monthly) || 0;
  const supportCostPerTicket = Number(savings.support_cost_per_ticket) || 0;
  const supportHoursPerTicket = Number(savings.support_hours_per_ticket) || 0;
  const supportHourlyRate = Number(savings.support_hourly_rate ?? 350);
  const supportCostUnit = supportCostPerTicket + (supportHoursPerTicket * supportHourlyRate);
  const hasSupportCalculator = supportBaseline > 0 || supportTarget > 0 || supportCostUnit > 0;
  const support = hasSupportCalculator
    ? Math.max(0, supportBaseline - supportTarget) * 12 * supportCostUnit
    : Number(savings.support_savings_annual) || 0;

  const coreSum = direct + indirect + avoidance + support;
  const valueAddBonus = indirect * (Number(savings.value_add_multiplier) || 0);
  const sharePct = savings.savings_share_percentage ?? 100;
  return (coreSum + valueAddBonus) * (sharePct / 100);
}

/**
 * Computes Net Annual Benefit after incremental run cost.
 */
// Headline savings figures are shown rounded to the nearest thousand baht so they
// read as round numbers; the exact amount stays available where it is labelled "actual".
export function roundSavingsForDisplay(amount: number): number {
  return Math.round(amount / 1000) * 1000;
}

export function calculateTotalSavings(savings?: Partial<ProjectCostSavings> | null): number {
  if (!savings) return 0;
  return calculateGrossSavings(savings) - (Number(savings.incremental_run_cost_annual) || 0);
}

/**
 * Helper to get currently active workspace ID from session
 */
export function getActiveWorkspaceId(): string | null {
  try {
    const sessionStr = localStorage.getItem('worklog_session');
    const session = sessionStr ? JSON.parse(sessionStr) : null;
    return session?.activeWorkspaceId || null;
  } catch {
    return null;
  }
}

// PostgREST receives `.in(column, values)` as part of the request URL, and the proxy in front of it rejects
// URLs longer than roughly 8 KB with "400 Bad Request". Thai text is expensive there (every Thai character
// becomes 9 characters once percent-encoded), so a long project list must be fetched in several smaller
// requests, and each request is paged because PostgREST caps a response at 1,000 rows.
// Measured on ~300 projects: smaller chunks run side by side, but below ~2,000 the extra requests cost more than they save.
const IN_FILTER_URL_BUDGET = 2000; // encoded characters per .in() filter, counted exactly, far under the ~8 KB URL limit
const IN_FILTER_PAGE_SIZE = 1000;

function chunkByEncodedLength(values: string[], budget = IN_FILTER_URL_BUDGET): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  let used = 0;
  for (const value of values) {
    const cost = encodeURIComponent(value).length + 9; // two quotes (%22) and a comma (%2C) are percent-encoded too
    if (current.length > 0 && used + cost > budget) {
      chunks.push(current);
      current = [];
      used = 0;
    }
    current.push(value);
    used += cost;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/**
 * Runs an `.in()` query over `values` in URL-sized chunks and pages through every result.
 * `run` must order its query by a unique key (the callers end with `.order('id')`) so paging is stable.
 */
async function fetchInChunks<T>(
  values: string[],
  run: (chunk: string[], from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  limit: RequestLimiter = (fn) => Promise.resolve(fn())
): Promise<T[]> {
  // Chunks are independent, so they run side by side (bounded by the shared limiter); the pages inside one
  // chunk stay sequential because the next page is only needed when the current one came back full.
  const perChunk = await Promise.all(
    chunkByEncodedLength(Array.from(new Set(values))).map(async (chunk) => {
      const rows: T[] = [];
      for (let from = 0; ; from += IN_FILTER_PAGE_SIZE) {
        const { data, error } = await limit(() => run(chunk, from, from + IN_FILTER_PAGE_SIZE - 1));
        if (error) throw error;
        const page = data ?? [];
        rows.push(...page);
        if (page.length < IN_FILTER_PAGE_SIZE) break;
      }
      return rows;
    })
  );
  // Promise.all keeps chunk order, and every project lives in exactly one chunk, so per-project ordering is unchanged
  return perChunk.flat();
}

type RequestLimiter = <R>(fn: () => PromiseLike<R>) => Promise<R>;

/** Caps how many requests are in flight at once so a big project list does not open dozens of connections. */
function createRequestLimiter(max: number): RequestLimiter {
  let active = 0;
  const waiting: Array<() => void> = [];
  return <R>(fn: () => PromiseLike<R>) =>
    new Promise<R>((resolve, reject) => {
      const start = () => {
        active++;
        Promise.resolve(fn()).then(resolve, reject).finally(() => {
          active--;
          waiting.shift()?.();
        });
      };
      if (active < max) start();
      else waiting.push(start);
    });
}

function groupByProject<T extends { project_id?: string | null }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const key = row.project_id;
    if (!key) continue;
    const list = map.get(key);
    if (list) list.push(row);
    else map.set(key, [row]);
  }
  return map;
}

interface StructureTypeRow {
  project_id?: string | null;
  module_id?: string | null;
  project_type?: string | null;
  is_active?: boolean | null;
}

/**
 * Master Data (tb_map_project_structure) is where a project or module gets its real type (Project, Upgrade,
 * Support...). The registry rows the Gantt reads only carry that type when someone set it by hand
 * (`worklog_project_type`), and the Master Data sync never fills it in, so every module showed as "Project".
 * Returns, per registry id, the type its Master Data rows give it: a module uses the rows that point at it, a
 * top-level project uses its own module-less rows (else all of its rows). Active rows win over inactive ones and
 * the most common type wins a tie-break between rows.
 */
function deriveTypesFromStructure(
  rows: StructureTypeRow[],
  registry: { id: string; parent_project_id?: string | null }[]
): Map<string, string> {
  type Tally = { active: Map<string, number>; inactive: Map<string, number> };
  const newTally = (): Tally => ({ active: new Map(), inactive: new Map() });
  const bump = (map: Map<string, Tally>, key: string, type: string, isActive: boolean) => {
    let tally = map.get(key);
    if (!tally) {
      tally = newTally();
      map.set(key, tally);
    }
    const bucket = isActive ? tally.active : tally.inactive;
    bucket.set(type, (bucket.get(type) ?? 0) + 1);
  };

  const byModule = new Map<string, Tally>();
  const byProjectOnly = new Map<string, Tally>();
  const byProjectAny = new Map<string, Tally>();
  for (const row of rows) {
    const type = (row.project_type || '').trim();
    if (!type) continue;
    const isActive = row.is_active !== false;
    if (row.module_id) bump(byModule, row.module_id, type, isActive);
    if (row.project_id) {
      bump(byProjectAny, row.project_id, type, isActive);
      if (!row.module_id) bump(byProjectOnly, row.project_id, type, isActive);
    }
  }

  const pick = (tally?: Tally): string | null => {
    if (!tally) return null;
    const bucket = tally.active.size > 0 ? tally.active : tally.inactive;
    let best: string | null = null;
    let bestCount = 0;
    for (const [type, count] of bucket) {
      if (count > bestCount || (count === bestCount && best !== null && type.localeCompare(best) < 0)) {
        best = type;
        bestCount = count;
      }
    }
    return best;
  };

  const result = new Map<string, string>();
  for (const p of registry) {
    const type = p.parent_project_id ? pick(byModule.get(p.id)) : pick(byProjectOnly.get(p.id)) ?? pick(byProjectAny.get(p.id));
    if (type) result.set(p.id, type);
  }
  return result;
}

/**
 * Registry ids that Master Data has switched off. Turning "Active" off on a Project Structure row does not always reach
 * the registry's `status` (only a rename or a brand-new row does), so a project could stay on the roadmap after it was
 * deactivated. A module is off when every Master Data row that points at it is inactive; a top-level project is off when
 * every row under it (its own and its modules') is inactive. Rows with no Master Data entry at all are left alone: they
 * were created by hand in the registry and nothing says they are inactive.
 */
function deriveInactiveFromStructure(
  rows: StructureTypeRow[],
  registry: { id: string; parent_project_id?: string | null }[]
): Set<string> {
  const activeRows = new Set<string>();
  const anyRows = new Set<string>();
  const note = (id: string | null | undefined, isActive: boolean) => {
    if (!id) return;
    anyRows.add(id);
    if (isActive) activeRows.add(id);
  };
  for (const row of rows) {
    const isActive = row.is_active !== false;
    note(row.module_id, isActive);
    note(row.project_id, isActive);
  }

  const inactive = new Set<string>();
  for (const p of registry) {
    if (anyRows.has(p.id) && !activeRows.has(p.id)) inactive.add(p.id);
  }
  return inactive;
}

/**
 * Fetch all projects for Gantt Roadmap view with team members, milestones, and cost savings
 */
export async function fetchGanttProjects(workspaceId?: string | null): Promise<GanttProject[]> {
  try {
    const activeWsId = workspaceId !== undefined ? workspaceId : getActiveWorkspaceId();

    const limit = createRequestLimiter(16);

    // 1. Projects (scoped by workspace) and the users map (employee photos) do not depend on each other
    // Deactivated projects (Master Data "Active" off => status 'inactive') do not belong on the roadmap. They used to
    // be shown as "In Progress" because the status normalisation below has no case for them.
    let query = supabase
      .from('tb_project_registry')
      .select('*, parent:parent_project_id(project_name)')
      .or('status.is.null,status.neq.inactive')
      .order('created_at', { ascending: false });
    if (activeWsId) {
      query = query.eq('workspace_id', activeWsId);
    }
    const [projectsRes, usersRes] = await Promise.all([
      query,
      supabase.from('users').select('id, emp_id, full_name, nickname'),
    ]);
    const { data: rawProjects, error: projErr } = projectsRes;
    if (projErr) throw projErr;

    if (!rawProjects || rawProjects.length === 0) return [];

    const projectIds = rawProjects.map((p) => p.id);
    // Project names are Thai, so this is the filter that overflowed the URL limit; it is also the one that
    // can match thousands of rows, so every chunk is paged (otherwise hours were silently cut at 1,000 rows).
    const projectNames = rawProjects.map((p) => p.project_name);

    const { data: usersData, error: usersErr } = usersRes;
    if (usersErr) throw usersErr;

    const userMapById = new Map<string, { emp_id?: string; full_name?: string }>();
    const userMapByName = new Map<string, string>(); // lowercase name -> emp_id

    (usersData || []).forEach((u) => {
      if (u.id) {
        userMapById.set(u.id, { emp_id: u.emp_id || undefined, full_name: u.full_name || undefined });
      }
      if (u.full_name && u.emp_id) {
        userMapByName.set(u.full_name.toLowerCase().trim(), u.emp_id);
      }
      if (u.nickname && u.emp_id) {
        userMapByName.set(u.nickname.toLowerCase().trim(), u.emp_id);
      }
    });

    // 2. Everything that hangs off the projects, fetched together instead of one table after another
    const [teamData, milestonesData, savingsData, indirectItemsData, marketRateItemsData, avoidanceItemsData, worklogs, structureTypeRows] =
      await Promise.all([
        // Team contributions
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase.from('tb_project_team_contribution').select('*').in('project_id', ids).order('id', { ascending: true }).range(from, to), limit),
        // Milestones
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase
            .from('tb_project_milestones')
            .select('*')
            .in('project_id', ids)
            .order('sequence_order', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to), limit),
        // Cost savings
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase.from('tb_project_cost_savings').select('*').in('project_id', ids).order('id', { ascending: true }).range(from, to), limit),
        // Indirect savings line items
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase
            .from('tb_project_indirect_savings_items')
            .select('*')
            .in('project_id', ids)
            .order('sequence_order', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to), limit),
        // Direct savings market-rate reference items
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase
            .from('tb_project_direct_market_rate_items')
            .select('*')
            .in('project_id', ids)
            .order('sequence_order', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to), limit),
        // Cost avoidance line items
        fetchInChunks(projectIds, (ids, from, to) =>
          supabase
            .from('tb_project_avoidance_items')
            .select('*')
            .in('project_id', ids)
            .order('sequence_order', { ascending: true })
            .order('id', { ascending: true })
            .range(from, to), limit),
        // Actual worklog hours by project name and user
        fetchInChunks(projectNames, (names, from, to) =>
          supabase
            .from('col_worklog')
            .select('project_name, user_id, total_hours')
            .in('project_name', names)
            .order('id', { ascending: true })
            .range(from, to), limit),
        // Real project / module types from Master Data (the registry only has them when set by hand)
        fetchInChunks<StructureTypeRow>(projectIds, (ids, from, to) =>
          supabase
            .from('tb_map_project_structure')
            .select('project_id, module_id, project_type, is_active')
            .in('project_id', ids)
            .order('id', { ascending: true })
            .range(from, to), limit).catch((err: unknown) => {
          // Types are a display nicety: if this lookup fails the roadmap still loads, with registry types only.
          console.warn('[Gantt] Could not load Master Data project types:', err);
          return [] as StructureTypeRow[];
        }),
      ]);
    const structureTypeById = deriveTypesFromStructure(structureTypeRows, rawProjects);
    const structureInactiveIds = deriveInactiveFromStructure(structureTypeRows, rawProjects);

    // Index the rows by project once, instead of filtering every table again for every project
    const teamByProject = groupByProject(teamData);
    const milestonesByProject = groupByProject(milestonesData);
    const savingsByProject = new Map<string, (typeof savingsData)[number]>();
    for (const s of savingsData) {
      if (s.project_id && !savingsByProject.has(s.project_id)) savingsByProject.set(s.project_id, s);
    }
    const indirectByProject = groupByProject(indirectItemsData);
    const marketRateByProject = groupByProject(marketRateItemsData);
    const avoidanceByProject = groupByProject(avoidanceItemsData);

    // Build worklog aggregation map: projectName -> { totalHours, userHours: { [userIdOrName]: hours } }
    const worklogSummary = new Map<string, { totalHours: number; userHours: Map<string, number> }>();
    interface RawWorklogEntry {
      project_name?: string | null;
      user_id?: string | null;
      total_hours?: string | number | null;
    }
    ((worklogs || []) as RawWorklogEntry[]).forEach((w) => {
      const pName = w.project_name || '';
      if (!worklogSummary.has(pName)) {
        worklogSummary.set(pName, { totalHours: 0, userHours: new Map<string, number>() });
      }
      const pSummary = worklogSummary.get(pName)!;
      const hours = typeof w.total_hours === 'number' ? w.total_hours : parseFloat(String(w.total_hours || 0)) || 0;
      pSummary.totalHours += hours;

      const userKey = (w.user_id || 'unknown').toLowerCase();
      pSummary.userHours.set(userKey, (pSummary.userHours.get(userKey) || 0) + hours);
    });

    // 7. Assemble Full Gantt Projects
    const projects: GanttProject[] = rawProjects.filter((p) => !structureInactiveIds.has(p.id)).map((p) => {
      const pTeam = teamByProject.get(p.id) ?? [];
      const pMilestones = milestonesByProject.get(p.id) ?? [];
      const pSavings = savingsByProject.get(p.id);
      const pIndirectItems = indirectByProject.get(p.id) ?? [];
      const pMarketRateItems = marketRateByProject.get(p.id) ?? [];
      const pAvoidanceItems = avoidanceByProject.get(p.id) ?? [];

      const pWorklog = worklogSummary.get(p.project_name);
      const totalWorklogHours = pWorklog ? pWorklog.totalHours : 0;

      // Map team members with actual hours and % (auto-synced or manual adjust)
      const teamContributions: TeamMemberContribution[] = pTeam.map((tm) => {
        let loggedHours = 0;
        if (pWorklog) {
          const userKey = (tm.user_id || tm.user_name || '').toLowerCase();
          loggedHours = pWorklog.userHours.get(userKey) || 0;
        }

        // Use manual override if specified, otherwise use logged worklog hours
        const effectiveHours = tm.manual_actual_hours !== undefined && tm.manual_actual_hours !== null
          ? tm.manual_actual_hours
          : loggedHours;

        let computedActualPercent = 0;
        if (tm.manual_actual_percent !== undefined && tm.manual_actual_percent !== null) {
          computedActualPercent = tm.manual_actual_percent;
        } else if (totalWorklogHours > 0) {
          computedActualPercent = parseFloat(((effectiveHours / totalWorklogHours) * 100).toFixed(1));
        }

        const memberEmpId =
          (tm.user_id ? userMapById.get(tm.user_id)?.emp_id : null) ||
          (tm.user_name ? userMapByName.get(tm.user_name.toLowerCase().trim()) : null) ||
          null;

        return {
          id: tm.id,
          project_id: tm.project_id,
          user_id: tm.user_id,
          user_name: tm.user_name || 'ทีมงาน',
          emp_id: memberEmpId,
          role_in_project: tm.role_in_project || 'developer',
          target_contribution_percent: parseFloat(tm.target_contribution_percent || 0),
          manual_actual_hours: tm.manual_actual_hours,
          manual_actual_percent: tm.manual_actual_percent,
          logged_worklog_hours: loggedHours,
          actual_contribution_percent: computedActualPercent,
          notes: tm.notes,
        };
      });

      // Normalise status
      let status: ProjectStatus = 'in_progress';
      if (['planning', 'in_progress', 'testing', 'completed', 'on_hold'].includes(p.status)) {
        status = p.status as ProjectStatus;
      } else if (p.status === 'active' || p.status === 'development') {
        status = 'in_progress';
      } else if (p.status === 'sunset' || p.status === 'retired') {
        status = 'completed';
      }

      // Default start/due dates if missing for clean visualization
      const startDate = p.start_date || p.created_at?.slice(0, 10) || new Date().toISOString().slice(0, 10);
      const dueDate = p.due_date || p.go_live_date || null;
      const progressPercent = parseFloat(p.progress_percent || (status === 'completed' ? 100 : 0));

      const projectHealth = calculateProjectHealth(startDate, dueDate, progressPercent, status);
      const totalSavingsAnnual = calculateTotalSavings(pSavings);

      const leadEmpId =
        (p.head_lead_user_id ? userMapById.get(p.head_lead_user_id)?.emp_id : null) ||
        (p.head_lead_name ? userMapByName.get(p.head_lead_name.toLowerCase().trim()) : null) ||
        null;

      return {
        id: p.id,
        project_name: p.project_name,
        is_hidden_from_gantt: p.is_hidden_from_gantt || false,
        project_slug: p.project_slug,
        description: p.description,
        workspace_id: p.workspace_id,
        parent_project_id: p.parent_project_id || null,
        parent_name: (p.parent && typeof p.parent === 'object' ? p.parent.project_name : null) || null,
        status,
        project_type: p.project_type || 'web_app',
        // A type set by hand in the registry wins; otherwise the type Master Data gives this project or module.
        worklog_project_type: p.worklog_project_type || structureTypeById.get(p.id) || null,
        owner_holding: p.owner_holding,
        owner_team: p.owner_team,
        start_date: startDate,
        due_date: dueDate,
        planned_start_date: p.planned_start_date || null,
        planned_due_date: p.planned_due_date || null,
        usage_status: p.usage_status || 'unverified',
        last_usage_note: p.last_usage_note || null,
        progress_percent: progressPercent,
        head_lead_user_id: p.head_lead_user_id,
        head_lead_name: p.head_lead_name,
        head_lead_emp_id: leadEmpId,
        project_health: projectHealth,
        team_contributions: teamContributions,
        milestones: pMilestones,
        cost_savings: pSavings || null,
        indirect_savings_items: pIndirectItems,
        direct_market_rate_items: pMarketRateItems,
        avoidance_items: pAvoidanceItems,
        total_worklog_hours: totalWorklogHours,
        total_savings_annual: totalSavingsAnnual,
      };
    });

    return applyModuleSavingsRollup(projects);
  } catch (err) {
    console.error('Error fetching Gantt projects:', err);
    throw err;
  }
}

/**
 * A parent project that has modules has no savings figure of its own: its savings are the sum of its modules'.
 * Returns the list with each such parent's `total_savings_annual` replaced by that sum (plus a per-module breakdown
 * in `module_savings`). Idempotent, so it can be re-applied after a single project is edited in place.
 */
export function applyModuleSavingsRollup(projects: GanttProject[]): GanttProject[] {
  const byId = new Map(projects.map((p) => [p.id, p]));
  const childrenOf = new Map<string, GanttProject[]>();
  for (const p of projects) {
    const parentId = p.parent_project_id;
    if (!parentId || parentId === p.id || !byId.has(parentId)) continue;
    const list = childrenOf.get(parentId);
    if (list) list.push(p);
    else childrenOf.set(parentId, [p]);
  }

  const resolved = new Map<string, { total: number; lines: ModuleSavingsLine[] }>();
  const visiting = new Set<string>();
  const resolve = (p: GanttProject): number => {
    const kids = childrenOf.get(p.id);
    if (!kids) return p.total_savings_annual;
    const cached = resolved.get(p.id);
    if (cached) return cached.total;
    if (visiting.has(p.id)) return p.total_savings_annual; // guard against a parent cycle in bad data
    visiting.add(p.id);
    const lines = kids.map((k) => ({ id: k.id, project_name: k.project_name, amount: resolve(k) }));
    visiting.delete(p.id);
    const total = lines.reduce((sum, line) => sum + line.amount, 0);
    resolved.set(p.id, { total, lines });
    return total;
  };

  return projects.map((p) => {
    if (!childrenOf.has(p.id)) return p.module_savings ? { ...p, module_savings: undefined } : p;
    resolve(p);
    const { total, lines } = resolved.get(p.id) ?? { total: p.total_savings_annual, lines: [] };
    return { ...p, total_savings_annual: total, module_savings: lines };
  });
}

/**
 * The savings a project adds when totals are summed over a list of projects. A parent with modules adds nothing
 * itself (its figure is already the sum of its modules), so summing parents and modules together never double counts.
 */
export function getCountableSavings(project: GanttProject): number {
  return project.module_savings && project.module_savings.length > 0 ? 0 : project.total_savings_annual || 0;
}

/**
 * Save every editable Gantt drawer section in one database transaction.
 */
export async function saveProjectGanttDetails(
  projectId: string,
  overview: ProjectGanttOverviewPayload,
  teamList: TeamMemberContribution[],
  milestones: ProjectMilestone[],
  savings: Partial<ProjectCostSavings>,
  indirectItems: IndirectSavingsItem[] = [],
  directMarketRateItems: DirectMarketRateItem[] = [],
  avoidanceItems: AvoidanceItem[] = []
) {
  if (milestones.some((milestone) => !milestone.id)) {
    throw new Error('A milestone is missing its ID');
  }
  if (indirectItems.some((item) => !item.id)) {
    throw new Error('An indirect savings item is missing its ID');
  }
  if (directMarketRateItems.some((item) => !item.id)) {
    throw new Error('A direct market rate item is missing its ID');
  }
  if (avoidanceItems.some((item) => !item.id)) {
    throw new Error('An avoidance item is missing its ID');
  }

  const teamPayload = teamList.map((member) => ({
    user_id: member.user_id,
    user_name: member.user_name,
    role_in_project: member.role_in_project,
    target_contribution_percent: member.target_contribution_percent,
    manual_actual_hours: member.manual_actual_hours ?? null,
    manual_actual_percent: member.manual_actual_percent ?? null,
    notes: member.notes ?? null,
  }));

  const milestonePayload = milestones.map((milestone, index) => ({
    id: milestone.id,
    milestone_name: milestone.milestone_name,
    start_date: milestone.start_date ?? null,
    due_date: milestone.due_date ?? null,
    status: milestone.status,
    progress_percent: milestone.progress_percent,
    assigned_user_id: milestone.assigned_user_id ?? null,
    assigned_user_name: milestone.assigned_user_name ?? null,
    sequence_order: index + 1,
    notes: milestone.notes ?? null,
  }));

  const indirectItemsPayload = indirectItems.map((item, index) => ({
    id: item.id,
    label: item.label,
    category: item.category ?? null,
    position_level: item.position_level ?? null,
    department: item.department ?? null,
    monthly_salary: item.monthly_salary,
    headcount: item.headcount,
    days_saved_per_month: item.days_saved_per_month,
    working_days_per_month: item.working_days_per_month,
    notes: item.notes ?? null,
    sequence_order: index + 1,
  }));

  const directMarketRateItemsPayload = directMarketRateItems.map((item, index) => ({
    id: item.id,
    position_label: item.position_label,
    experience_bracket: item.experience_bracket ?? null,
    monthly_rate: item.monthly_rate,
    headcount: item.headcount,
    man_days: item.man_days,
    working_days_per_month: item.working_days_per_month,
    source_note: item.source_note ?? null,
    sequence_order: index + 1,
  }));

  const avoidanceItemsPayload = avoidanceItems.map((item, index) => ({
    id: item.id,
    mode: item.mode,
    label: item.label,
    baseline_cost_annual: item.baseline_cost_annual,
    target_cost_annual: item.target_cost_annual,
    notes: item.notes ?? null,
    sequence_order: index + 1,
  }));

  const { error } = await supabase.rpc('save_gantt_project_details', {
    p_project_id: projectId,
    p_overview: overview,
    p_team: teamPayload,
    p_milestones: milestonePayload,
    p_savings: savings,
    p_indirect_items: indirectItemsPayload,
    p_direct_market_rate_items: directMarketRateItemsPayload,
    p_avoidance_items: avoidanceItemsPayload,
  });

  if (error) throw error;
}
