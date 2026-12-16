import { useState, useMemo, useEffect, useCallback, Fragment } from 'react';
import { X, Clock, Sparkles, RefreshCw, CheckCircle2, Search, Layers, ChevronDown, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { googleCalendar, syncWorklogToGCal, parseStructuredEventBlock, type StructuredEventBlock } from '../../lib/google-calendar';
import { useNotification } from '../../context/NotificationContext';
import { cn } from '../../lib/utils';
import ModalPortal from './ModalPortal';
import { ConfirmDialogModal } from './ConfirmDialogModal';

interface ProjectStructure {
  id?: string;
  project_name: string;
  holding?: string;
  department_operator?: string;
  project_type?: string;
  module?: string | null;
  bu?: string;
  department?: string;
}

interface UserRole {
  id?: string;
  holding?: string;
  department_operator?: string;
  name?: string;
  user_id?: string;
}

interface MasterAction {
  id?: string;
  action_name: string;
  action_category?: string;
}

interface SessionUser {
  id: string;
  emp_id?: string;
  active_workspace_id?: string;
  activeWorkspaceId?: string;
  full_name?: string;
}

export interface RecoverableEvent {
  id: string;
  gcalEventId: string;
  summary: string;
  rawDescription: string;
  cleanDescription: string;
  workDate: string;      // YYYY-MM-DD
  startTime: string;     // HH:MM
  endTime: string;       // HH:MM
  duration: number;      // Hours
  isAllDay: boolean;
  isOT: boolean;
  
  // Existing state in DB
  alreadyInDB: boolean;
  existingWorklogId?: string;
  /** The stored worklog's current values, used to offer an update when the calendar block has changed. */
  existingSnapshot?: ExistingSnapshot;

  /** The employee-typed Key: Value block in the description, exactly as written (null when there is none). */
  block: StructuredEventBlock | null;

  // Detected pattern from event
  hasPattern: boolean;
  detectedProjectName?: string;
  detectedProjectType?: string;
  detectedModule?: string | null;
  detectedHolding?: string;
  detectedRoleOperator?: string;
  detectedBu?: string;
  detectedDept?: string;
  detectedActionName?: string;
  detectedDescription?: string;
}

/** Worklog columns a calendar block can change. */
interface ExistingSnapshot {
  holding: string;
  department_operator: string;
  project_type: string;
  project_name: string;
  module: string;
  bu: string;
  department: string;
  action_name: string;
  description: string;
}

interface RecoverGCalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRecoverySuccess: () => void;
  sessionUser: SessionUser | null;
  targetMonth: Date;
  workspaceId?: string;
}

// ── Per-row (1:1) mapping ────────────────────────────────────────────────────
// Every Google Calendar row carries its own classification instead of sharing one global target.
interface RowMapping {
  holding: string;
  roleOperator: string;
  projectType: string;
  projectKey: string; // `${project_name}|${holding}|${department_operator}`
  module: string;
  bu: string;
  department: string;
  actionName: string;
}

const EMPTY_MAPPING: RowMapping = {
  holding: '', roleOperator: '', projectType: '', projectKey: '',
  module: '', bu: '', department: '', actionName: ''
};

// Cascade order: changing a field clears every field after it.
const CASCADE_ORDER: (keyof RowMapping)[] = ['holding', 'roleOperator', 'projectType', 'projectKey', 'module', 'bu', 'department'];

const norm = (s?: string | null) => (s || '').trim().toLowerCase();

function pickOption(value: string, options: string[]): string {
  const hit = options.find(o => norm(o) === norm(value));
  if (hit) return hit;
  return options.length === 1 ? options[0] : '';
}

function holdingOptions(projs: ProjectStructure[]): string[] {
  return Array.from(new Set(projs.map(p => p.holding).filter(Boolean))).sort() as string[];
}

function roleOptions(roles: UserRole[], holding: string): string[] {
  if (!holding) return [];
  return Array.from(new Set(
    roles
      .filter(ur => {
        const h = norm(ur.holding);
        return h === 'all' || h === 'all holding' || h === norm(holding);
      })
      .map(ur => ur.department_operator)
      .filter(Boolean)
  )).sort() as string[];
}

function typeOptions(projs: ProjectStructure[], holding: string, role: string): string[] {
  if (!holding || !role) return [];
  return Array.from(new Set(
    projs
      .filter(p => norm(p.holding) === norm(holding) && norm(p.department_operator) === norm(role))
      .map(p => p.project_type)
      .filter(Boolean)
  )).sort() as string[];
}

function projectOptions(projs: ProjectStructure[], holding: string, role: string, type: string): { label: string; value: string }[] {
  if (!holding || !role || !type) return [];
  const seen = new Set<string>();
  const out: { label: string; value: string }[] = [];
  for (const p of projs) {
    if (p.project_type !== type || norm(p.holding) !== norm(holding) || norm(p.department_operator) !== norm(role)) continue;
    const key = `${p.project_name}|${p.holding}|${p.department_operator}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ label: p.project_name, value: key });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label));
}

function moduleOptions(projs: ProjectStructure[], key: string, type: string): string[] {
  if (!key) return [];
  const [pName, pHolding, pRole] = key.split('|');
  return Array.from(new Set(
    projs
      .filter(p => p.project_type === type && p.project_name === pName && p.holding === pHolding && p.department_operator === pRole)
      .map(p => p.module)
      .filter(Boolean)
  )).sort() as string[];
}

function buDeptOptions(projs: ProjectStructure[], key: string, type: string, module: string): { bus: string[]; depts: string[] } {
  if (!key) return { bus: [], depts: [] };
  const [pName, pHolding, pRole] = key.split('|');
  const rows = projs.filter(p =>
    p.project_type === type &&
    p.project_name === pName &&
    p.holding === pHolding &&
    p.department_operator === pRole &&
    (!module || p.module === module)
  );
  return {
    bus: Array.from(new Set(rows.map(p => p.bu).filter(Boolean))).sort() as string[],
    depts: Array.from(new Set(rows.map(p => p.department).filter(Boolean))).sort() as string[]
  };
}

function actionOptions(actions: MasterAction[], type: string): string[] {
  if (actions.length === 0) return [];
  const all = Array.from(new Set(actions.map(a => a.action_name).filter(Boolean))).sort();
  if (!type) return all;
  const t = norm(type);
  let filtered = actions.filter(a => norm(a.action_category) === t);
  if (filtered.length === 0) {
    filtered = actions.filter(a => {
      const c = norm(a.action_category);
      return c !== '' && (t.includes(c) || c.includes(t));
    });
  }
  if (filtered.length === 0) return all;
  return Array.from(new Set(filtered.map(a => a.action_name).filter(Boolean))).sort();
}

/** Keeps every valid value, auto-fills single-choice fields, clears values that no longer fit. */
function normalizeMapping(m: RowMapping, projs: ProjectStructure[], roles: UserRole[], actions: MasterAction[]): RowMapping {
  const holding = pickOption(m.holding, holdingOptions(projs));
  const roleOperator = pickOption(m.roleOperator, roleOptions(roles, holding));
  const projectType = pickOption(m.projectType, typeOptions(projs, holding, roleOperator));
  const projOpts = projectOptions(projs, holding, roleOperator, projectType).map(o => o.value);
  const projectKey = pickOption(m.projectKey, projOpts);
  const mod = pickOption(m.module, moduleOptions(projs, projectKey, projectType));
  const { bus, depts } = buDeptOptions(projs, projectKey, projectType, mod);
  const bu = pickOption(m.bu, bus);
  const department = pickOption(m.department, depts);
  const acts = actionOptions(actions, projectType);
  const actionName = m.actionName && acts.includes(m.actionName) ? m.actionName : '';
  return { holding, roleOperator, projectType, projectKey, module: mod, bu, department, actionName };
}

/** Names of the required fields still empty for a row (empty array = ready to import). */
function missingFields(m: RowMapping, projs: ProjectStructure[]): string[] {
  const out: string[] = [];
  if (!m.holding) out.push('Holding');
  if (!m.roleOperator) out.push('Role Operator');
  if (!m.projectType) out.push('Project Type');
  if (!m.projectKey) out.push('Project Name');
  if (m.projectKey) {
    if (moduleOptions(projs, m.projectKey, m.projectType).length > 0 && !m.module) out.push('Module');
    const { bus, depts } = buDeptOptions(projs, m.projectKey, m.projectType, m.module);
    if (bus.length > 0 && !m.bu) out.push('BU');
    if (depts.length > 0 && !m.department) out.push('Department');
  }
  if (!m.actionName) out.push('Action');
  return out;
}

// ── Calendar Key: Value block → Master Data ─────────────────────────────────
// Values typed in the calendar are matched exactly, ignoring only case, spaces and dashes. A value that does not match
// is never replaced by a guess: the field stays empty and the row is flagged so the person picks it by hand.
const looseKey = (s?: string | null) => (s || '').toLowerCase().replace(/[\s\-–—_]+/g, '');

function matchLoose(value: string, options: string[]): string {
  const key = looseKey(value);
  return options.find(o => looseKey(o) === key) ?? '';
}

/** A value written in the calendar must match an option; a field left out is filled only when there is a single choice. */
function matchOrAuto(value: string, options: string[]): string {
  if (value) return matchLoose(value, options);
  return options.length === 1 ? options[0] : '';
}

function resolveBlockMapping(block: StructuredEventBlock, projs: ProjectStructure[], roles: UserRole[], actions: MasterAction[]): RowMapping {
  const holding = matchOrAuto(block.holding, holdingOptions(projs));
  const roleOperator = matchOrAuto(block.departmentOperator, roleOptions(roles, holding));
  let projectType = matchOrAuto(block.projectType, typeOptions(projs, holding, roleOperator));

  let projectKey = '';
  if (holding && roleOperator) {
    if (block.projectName) {
      const wanted = looseKey(block.projectName);
      let hit = projectOptions(projs, holding, roleOperator, projectType).find(o => looseKey(o.label) === wanted);
      if (!hit && !block.projectType) {
        // No type written in the calendar: look for the project under each of the person's types.
        for (const t of typeOptions(projs, holding, roleOperator)) {
          hit = projectOptions(projs, holding, roleOperator, t).find(o => looseKey(o.label) === wanted);
          if (hit) { projectType = t; break; }
        }
      }
      projectKey = hit?.value ?? '';
    } else {
      const only = projectOptions(projs, holding, roleOperator, projectType);
      projectKey = only.length === 1 ? only[0].value : '';
    }
  }

  const module = matchOrAuto(block.module, moduleOptions(projs, projectKey, projectType));
  const { bus, depts } = buDeptOptions(projs, projectKey, projectType, module);
  const bu = matchOrAuto(block.bu, bus);
  const department = matchOrAuto(block.department, depts);
  const actionName = matchOrAuto(block.action, actionOptions(actions, projectType));
  return { holding, roleOperator, projectType, projectKey, module, bu, department, actionName };
}

/** Fields the calendar filled in but that did not land on the same value in the row (empty, or moved to another type). */
function blockMismatches(block: StructuredEventBlock, m: RowMapping): { field: keyof RowMapping; label: string; wanted: string }[] {
  const checks: { field: keyof RowMapping; label: string; wanted: string; got: string }[] = [
    { field: 'holding', label: 'Holding', wanted: block.holding, got: m.holding },
    { field: 'roleOperator', label: 'Department Operator', wanted: block.departmentOperator, got: m.roleOperator },
    { field: 'projectType', label: 'Project Type', wanted: block.projectType, got: m.projectType },
    { field: 'projectKey', label: 'Project Name', wanted: block.projectName, got: m.projectKey.split('|')[0] },
    { field: 'module', label: 'Module', wanted: block.module, got: m.module },
    { field: 'bu', label: 'BU', wanted: block.bu, got: m.bu },
    { field: 'department', label: 'Department', wanted: block.department, got: m.department },
    { field: 'actionName', label: 'Action', wanted: block.action, got: m.actionName }
  ];
  return checks
    .filter(c => c.wanted && looseKey(c.wanted) !== looseKey(c.got))
    .map(({ field, label, wanted }) => ({ field, label, wanted }));
}

interface UpdateChange {
  column: keyof ExistingSnapshot;
  label: string;
  from: string;
  to: string;
}

interface UpdateProposal {
  worklogId: string;
  changes: UpdateChange[];
}

/**
 * For a worklog that was already imported: what the calendar block now says that the stored worklog does not.
 * Only values the calendar actually wrote and that match Master Data are proposed, and an empty note never wipes one.
 */
function buildUpdateProposal(ev: RecoverableEvent, projs: ProjectStructure[], roles: UserRole[], actions: MasterAction[]): UpdateProposal | null {
  if (!ev.block || !ev.existingWorklogId || !ev.existingSnapshot) return null;
  const m = resolveBlockMapping(ev.block, projs, roles, actions);
  const snap = ev.existingSnapshot;
  const b = ev.block;
  const candidates: { column: keyof ExistingSnapshot; label: string; written: string; resolved: string }[] = [
    { column: 'holding', label: 'Holding', written: b.holding, resolved: m.holding },
    { column: 'department_operator', label: 'Department Operator', written: b.departmentOperator, resolved: m.roleOperator },
    { column: 'project_type', label: 'Project Type', written: b.projectType, resolved: m.projectType },
    { column: 'project_name', label: 'Project Name', written: b.projectName, resolved: m.projectKey.split('|')[0] },
    { column: 'module', label: 'Module', written: b.module, resolved: m.module },
    { column: 'bu', label: 'BU', written: b.bu, resolved: m.bu },
    { column: 'department', label: 'Department', written: b.department, resolved: m.department },
    { column: 'action_name', label: 'Action', written: b.action, resolved: m.actionName }
  ];

  const changes: UpdateChange[] = [];
  for (const c of candidates) {
    if (!c.written || !c.resolved) continue;
    if (looseKey(snap[c.column]) === looseKey(c.resolved)) continue;
    changes.push({ column: c.column, label: c.label, from: snap[c.column], to: c.resolved });
  }

  const note = (ev.detectedDescription || '').trim();
  if (note && note !== snap.description.trim()) {
    changes.push({ column: 'description', label: 'รายละเอียดงาน', from: snap.description, to: note });
  }
  return changes.length > 0 ? { worklogId: ev.existingWorklogId, changes } : null;
}

function buildDefaultMapping(ev: RecoverableEvent, projs: ProjectStructure[], roles: UserRole[], actions: MasterAction[]): RowMapping {
  if (ev.block) return resolveBlockMapping(ev.block, projs, roles, actions);
  if (!ev.hasPattern) return normalizeMapping(EMPTY_MAPPING, projs, roles, actions);

  const seed: RowMapping = {
    holding: ev.detectedHolding || '',
    roleOperator: ev.detectedRoleOperator || '',
    projectType: ev.detectedProjectType || '',
    projectKey: '',
    module: ev.detectedModule || '',
    bu: ev.detectedBu || '',
    department: ev.detectedDept || '',
    actionName: ev.detectedActionName || ''
  };
  let m = normalizeMapping(seed, projs, roles, actions);

  // Resolve the detected project name to a concrete structure row (preferring the detected type).
  if (ev.detectedProjectName && m.holding && m.roleOperator) {
    const wanted = norm(ev.detectedProjectName);
    let hit = projectOptions(projs, m.holding, m.roleOperator, m.projectType).find(o => norm(o.label) === wanted);
    let type = m.projectType;
    if (!hit) {
      for (const t of typeOptions(projs, m.holding, m.roleOperator)) {
        hit = projectOptions(projs, m.holding, m.roleOperator, t).find(o => norm(o.label) === wanted);
        if (hit) { type = t; break; }
      }
    }
    if (hit) {
      m = normalizeMapping({ ...seed, holding: m.holding, roleOperator: m.roleOperator, projectType: type, projectKey: hit.value }, projs, roles, actions);
    }
  }
  return m;
}

/** Largest range pulled in one go; keeps each batch small enough to review and import. */
const MAX_RANGE_DAYS = 62;

const MONTH_NAMES = [
  'มกราคม (January)', 'กุมภาพันธ์ (February)', 'มีนาคม (March)', 'เมษายน (April)',
  'พฤษภาคม (May)', 'มิถุนายน (June)', 'กรกฎาคม (July)', 'สิงหาคม (August)',
  'กันยายน (September)', 'ตุลาคม (October)', 'พฤศจิกายน (November)', 'ธันวาคม (December)'
];

export default function RecoverGCalModal({
  isOpen,
  onClose,
  onRecoverySuccess,
  sessionUser,
  targetMonth,
  workspaceId
}: RecoverGCalModalProps) {
  const { showToast } = useNotification();

  // ── Month Range Calculations ─────────────────────────────────────────────
  const year = targetMonth.getFullYear();
  const month = targetMonth.getMonth();
  const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const monthLabel = `${MONTH_NAMES[month]} ${year}`;

  // ── Date range to pull (so a big calendar can be recovered a little at a time) ──
  const [rangeStart, setRangeStart] = useState(monthStart);
  const [rangeEnd, setRangeEnd] = useState(monthEnd);
  const [scannedRange, setScannedRange] = useState<{ start: string; end: string } | null>(null);
  const weekChunks = useMemo(() => {
    const ym = monthStart.slice(0, 8);
    const d = (n: number) => `${ym}${String(n).padStart(2, '0')}`;
    return [
      { label: `1–7`, start: d(1), end: d(Math.min(7, lastDay)) },
      { label: `8–14`, start: d(8), end: d(Math.min(14, lastDay)) },
      { label: `15–21`, start: d(15), end: d(Math.min(21, lastDay)) },
      { label: `22–${lastDay}`, start: d(22), end: d(lastDay) }
    ];
  }, [monthStart, lastDay]);

  // ── Master Data States ───────────────────────────────────────────────────
  const [allowedProjects, setAllowedProjects] = useState<ProjectStructure[]>([]);
  const [mapUserRole, setMapUserRole] = useState<UserRole[]>([]);
  const [masterActions, setMasterActions] = useState<MasterAction[]>([]);
  const [isLoadingMaster, setIsLoadingMaster] = useState(false);

  // ── GCal Events & Recovery States ────────────────────────────────────────
  const [isLoadingEvents, setIsLoadingEvents] = useState(false);
  const [events, setEvents] = useState<RecoverableEvent[]>([]);
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'missing' | 'existing'>('missing');
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickFill, setShowQuickFill] = useState(true);
  const [rowOverrides, setRowOverrides] = useState<Record<string, RowMapping>>({});
  const [isImporting, setIsImporting] = useState(false);
  const [pendingUpdate, setPendingUpdate] = useState<{ event: RecoverableEvent; proposal: UpdateProposal } | null>(null);
  const [appliedUpdateIds, setAppliedUpdateIds] = useState<string[]>([]);
  const [importProgress, setImportProgress] = useState<{ current: number; total: number; phase: 'import' | 'sync' } | null>(null);

  // ── Target Mapping Dropdown States ───────────────────────────────────────
  const [selectedHolding, setSelectedHolding] = useState('');
  const [selectedRoleOperator, setSelectedRoleOperator] = useState('');
  const [projectType, setProjectType] = useState('');
  const [selectedProjectKey, setSelectedProjectKey] = useState('');
  const [module, setModule] = useState('');
  const [actionName, setActionName] = useState('');
  const [bu, setBu] = useState('');
  const [department, setDepartment] = useState('');

  // ── Cascading State Updaters ─────────────────────────────────────────────
  const applyCascades = useCallback((
    newHolding: string,
    newRoleOp: string,
    newType: string,
    newProjKey: string,
    projsList: ProjectStructure[],
    rolesList: UserRole[]
  ) => {
    // 1. Resolve Holding
    let resolvedHolding = newHolding;
    const holdings = Array.from(new Set(projsList.map(p => p.holding).filter(Boolean))) as string[];
    if (!resolvedHolding && holdings.length > 0) {
      resolvedHolding = holdings[0];
    }
    setSelectedHolding(resolvedHolding);

    // 2. Resolve Role Operator
    let resolvedRoleOp = newRoleOp;
    const operators = Array.from(new Set(
      rolesList
        .filter(ur => {
          const holdingWild = (ur.holding || '').trim().toLowerCase() === 'all' || (ur.holding || '').trim().toLowerCase() === 'all holding';
          return holdingWild || (ur.holding || '').trim().toLowerCase() === resolvedHolding.trim().toLowerCase();
        })
        .map(ur => ur.department_operator)
        .filter(Boolean)
    )) as string[];
    if (!operators.includes(resolvedRoleOp)) {
      resolvedRoleOp = operators[0] || '';
    }
    setSelectedRoleOperator(resolvedRoleOp);

    // 3. Resolve Project Type
    let resolvedType = newType;
    const types = Array.from(new Set(
      projsList
        .filter(p =>
          (p.holding || '').trim().toLowerCase() === resolvedHolding.trim().toLowerCase() &&
          (p.department_operator || '').trim().toLowerCase() === resolvedRoleOp.trim().toLowerCase()
        )
        .map(p => p.project_type)
        .filter(Boolean)
    )) as string[];
    if (!types.includes(resolvedType)) {
      resolvedType = types[0] || '';
    }
    setProjectType(resolvedType);

    // 4. Resolve Project Key
    let resolvedKey = newProjKey;
    const typeProjs = projsList.filter(p =>
      p.project_type === resolvedType &&
      (p.holding || '').trim().toLowerCase() === resolvedHolding.trim().toLowerCase() &&
      (p.department_operator || '').trim().toLowerCase() === resolvedRoleOp.trim().toLowerCase()
    );
    const availableKeys = Array.from(new Set(typeProjs.map(p => `${p.project_name}|${p.holding}|${p.department_operator}`)));
    if (!availableKeys.includes(resolvedKey)) {
      resolvedKey = availableKeys[0] || '';
    }
    setSelectedProjectKey(resolvedKey);

    // 5. Resolve Module & BU/Dept
    if (resolvedKey) {
      const [pName, pHolding, pRole] = resolvedKey.split('|');
      const filteredForMod = projsList.filter(p =>
        p.project_type === resolvedType &&
        p.project_name === pName &&
        p.holding === pHolding &&
        p.department_operator === pRole
      );
      const modOptions = Array.from(new Set(filteredForMod.map(p => p.module).filter(Boolean))) as string[];
      const resolvedMod = modOptions[0] || '';
      setModule(resolvedMod);

      const buOptions = Array.from(new Set(filteredForMod.map(p => p.bu).filter(Boolean))) as string[];
      const deptOptions = Array.from(new Set(filteredForMod.map(p => p.department).filter(Boolean))) as string[];
      setBu(buOptions[0] || '');
      setDepartment(deptOptions[0] || '');
    } else {
      setModule('');
      setBu('');
      setDepartment('');
    }
  }, []);

  const handleHoldingChange = (h: string) => {
    applyCascades(h, '', '', '', allowedProjects, mapUserRole);
  };

  const handleRoleOperatorChange = (op: string) => {
    applyCascades(selectedHolding, op, '', '', allowedProjects, mapUserRole);
  };

  const handleProjectTypeChange = (t: string) => {
    applyCascades(selectedHolding, selectedRoleOperator, t, '', allowedProjects, mapUserRole);
  };

  const handleProjectKeyChange = (key: string) => {
    applyCascades(selectedHolding, selectedRoleOperator, projectType, key, allowedProjects, mapUserRole);
  };

  const handleModuleChange = (modVal: string) => {
    setModule(modVal);
    if (!selectedProjectKey) return;
    const [pName, pHolding, pRole] = selectedProjectKey.split('|');
    const filtered = allowedProjects.filter(p =>
      p.project_name === pName &&
      p.holding === pHolding &&
      p.department_operator === pRole &&
      (!modVal || p.module === modVal)
    );
    const bus = Array.from(new Set(filtered.map(p => p.bu).filter(Boolean))) as string[];
    const depts = Array.from(new Set(filtered.map(p => p.department).filter(Boolean))) as string[];
    if (bus.length === 1) setBu(bus[0]);
    if (depts.length === 1) setDepartment(depts[0]);
  };

  // ── Load Master Data (Roles, Projects, Actions) ──────────────────────────
  const loadMasterData = useCallback(async () => {
    if (!sessionUser?.id) return;
    setIsLoadingMaster(true);
    try {
      const activeWs = workspaceId || sessionUser.activeWorkspaceId || sessionUser.active_workspace_id;
      let useGlobal = true;

      if (activeWs && activeWs !== 'N/A') {
        const { data: wsData } = await supabase
          .from('workspaces')
          .select('use_global_master')
          .eq('id', activeWs)
          .maybeSingle();
        if (wsData) useGlobal = wsData.use_global_master;
      }

      // Query User Role
      let userQuery = supabase
        .from('tb_map_user_role')
        .select('*')
        .eq('user_id', sessionUser.id)
        .eq('is_active', true);
      if (activeWs && activeWs !== 'N/A') {
        userQuery = useGlobal
          ? (userQuery.or(`workspace_id.eq.${activeWs},workspace_id.is.null`) as unknown as typeof userQuery)
          : (userQuery.eq('workspace_id', activeWs) as unknown as typeof userQuery);
      }

      // Query Projects
      let projQuery = supabase
        .from('tb_map_project_structure')
        .select('*')
        .eq('is_active', true);
      if (activeWs && activeWs !== 'N/A') {
        projQuery = useGlobal
          ? (projQuery.or(`workspace_id.eq.${activeWs},workspace_id.is.null`) as unknown as typeof projQuery)
          : (projQuery.eq('workspace_id', activeWs) as unknown as typeof projQuery);
      }

      // Query Actions
      let actQuery = supabase
        .from('tb_master_action')
        .select('*')
        .eq('is_active', true);
      if (activeWs && activeWs !== 'N/A') {
        actQuery = useGlobal
          ? (actQuery.or(`workspace_id.eq.${activeWs},workspace_id.is.null`) as unknown as typeof actQuery)
          : (actQuery.eq('workspace_id', activeWs) as unknown as typeof actQuery);
      }

      const [resUser, resProj, resAct] = await Promise.all([userQuery, projQuery, actQuery]);

      let userRoles: UserRole[] = resUser.data || [];
      if (userRoles.length === 0 && sessionUser.emp_id) {
        const { data: empFallback } = await supabase
          .from('tb_map_user_role')
          .select('*')
          .eq('name', sessionUser.emp_id)
          .eq('is_active', true);
        if (empFallback && empFallback.length > 0) userRoles = empFallback;
      }
      setMapUserRole(userRoles);

      let projs: ProjectStructure[] = resProj.data || [];
      if (projs.length === 0) {
        const { data: regProjs } = await supabase
          .from('tb_project_registry')
          .select('*')
          .not('status', 'in', '("inactive","retired")');
        if (regProjs) projs = regProjs;
      }

      let activeAllowed: ProjectStructure[] = projs;
      if (userRoles.length > 0) {
        const filtered = projs.filter((p) =>
          userRoles.some((ur) => {
            const holdingWild = (ur.holding || '').trim().toLowerCase() === 'all' || (ur.holding || '').trim().toLowerCase() === 'all holding';
            const deptWild = (ur.department_operator || '').trim().toLowerCase() === 'all';
            const holdingMatch = holdingWild || (ur.holding || '').trim().toLowerCase() === (p.holding || '').trim().toLowerCase();
            const deptMatch = deptWild || (ur.department_operator || '').trim().toLowerCase() === (p.department_operator || '').trim().toLowerCase();
            return holdingMatch && deptMatch;
          })
        );
        activeAllowed = filtered.length > 0 ? filtered : projs;
      }
      setAllowedProjects(activeAllowed);

      const actionList: MasterAction[] = resAct.data || [];
      setMasterActions(actionList);

      // Initialize dropdown cascade defaults
      applyCascades('', '', '', '', activeAllowed, userRoles);
      if (actionList.length > 0) {
        setActionName(actionList[0].action_name);
      }
    } catch (err) {
      console.error('[RecoverGCalModal] Error loading master data:', err);
    } finally {
      setIsLoadingMaster(false);
    }
  }, [sessionUser, workspaceId, applyCascades]);

  // ── Fetch & Parse GCal Events for the chosen date range ──────────────────
  const fetchGCalEvents = useCallback(async (rangeFrom: string, rangeTo: string) => {
    if (!sessionUser?.id) return;
    if (!rangeFrom || !rangeTo) {
      showToast('กรุณาเลือกวันที่เริ่มต้นและวันที่สิ้นสุด', 'warning');
      return;
    }
    if (rangeFrom > rangeTo) {
      showToast('วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด', 'warning');
      return;
    }
    const spanDays = Math.round((new Date(`${rangeTo}T00:00:00`).getTime() - new Date(`${rangeFrom}T00:00:00`).getTime()) / 86400000) + 1;
    if (spanDays > MAX_RANGE_DAYS) {
      showToast(`เลือกช่วงวันที่ได้ไม่เกิน ${MAX_RANGE_DAYS} วันต่อครั้ง (ตอนนี้ ${spanDays} วัน)`, 'warning');
      return;
    }
    setIsLoadingEvents(true);
    setEvents([]);
    setSelectedEventIds([]);
    setRowOverrides({});

    try {
      const { data: user } = await supabase
        .from('users')
        .select('gcal_calendar_id')
        .eq('id', sessionUser.id)
        .maybeSingle();

      const calendarId = user?.gcal_calendar_id || 'primary';

      // 1. Fetch raw Google Calendar events
      const rawEvents = await googleCalendar.listEventsForRange(
        sessionUser.id,
        calendarId,
        rangeFrom,
        rangeTo
      );

      // 2. Fetch existing col_worklog records for this user & month range
      // Not filtered by workspace: a worklog already synced from this event must never be offered again,
      // whichever workspace it was saved into.
      const { data: existingLogs } = await supabase
        .from('col_worklog')
        .select('id, gcal_event_id, work_date, start_time, end_time, project_name, action_name, holding, department_operator, project_type, module, bu, department, description')
        .eq('user_id', sessionUser.id)
        .gte('work_date', rangeFrom)
        .lte('work_date', rangeTo);
      const existingGcalIdMap = new Map<string, string>();
      const existingLogIdSet = new Set<string>();
      const existingDateSigSet = new Set<string>();
      const existingSnapshots = new Map<string, ExistingSnapshot>();

      (existingLogs || []).forEach(log => {
        existingLogIdSet.add(log.id);
        existingSnapshots.set(log.id, {
          holding: log.holding || '',
          department_operator: log.department_operator || '',
          project_type: log.project_type || '',
          project_name: log.project_name || '',
          module: log.module || '',
          bu: log.bu || '',
          department: log.department || '',
          action_name: log.action_name || '',
          description: log.description || ''
        });
        if (log.gcal_event_id) {
          existingGcalIdMap.set(log.gcal_event_id, log.id);
        }
        if (log.work_date && log.start_time) {
          const normTime = log.start_time.slice(0, 5);
          existingDateSigSet.add(`${log.work_date}|${normTime}`);
        }
      });

      // 3. Process events & detect patterns
      const parsedList: RecoverableEvent[] = [];

      for (const evt of rawEvents) {
        // To-do reminders created by the routine task feature are not worklogs; never offer them for recovery.
        if (evt.extendedProperties?.private?.worklog_routine_task_id) continue;
        const summary = (evt.summary || 'Google Calendar Event').trim();
        const rawDesc = evt.description || '';
        const cleanDesc = googleCalendar.convertHtmlToPlainText(rawDesc);

        const startDateTime = evt.start?.dateTime || evt.start?.date;
        if (!startDateTime) continue;

        const isAllDay = !evt.start?.dateTime;
        let startDate: Date;
        let endDate: Date;

        if (isAllDay) {
          const parts = evt.start.date.split('-');
          startDate = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
          if (evt.end?.date) {
            const endParts = evt.end.date.split('-');
            endDate = new Date(parseInt(endParts[0], 10), parseInt(endParts[1], 10) - 1, parseInt(endParts[2], 10));
          } else {
            endDate = new Date(startDate.getTime() + 86400000);
          }
        } else {
          startDate = new Date(evt.start.dateTime);
          endDate = evt.end?.dateTime ? new Date(evt.end.dateTime) : new Date(startDate.getTime() + 3600000);
        }

        const parsedWorklog = googleCalendar.parseEventDescriptionToWorklog(evt, sessionUser.id);
        // Match by GCal event id, or by the worklog id stamped in the event (covers events re-created on GCal).
        const stampedId: string | undefined = parsedWorklog?.id;
        const existsById = existingGcalIdMap.has(evt.id) || Boolean(stampedId && existingLogIdSet.has(stampedId));
        const existingWorklogId = existingGcalIdMap.get(evt.id) ?? (stampedId && existingLogIdSet.has(stampedId) ? stampedId : undefined);
        const hasPattern = Boolean(parsedWorklog);
        const block = parseStructuredEventBlock(cleanDesc);
        const existingSnapshot = existingWorklogId ? existingSnapshots.get(existingWorklogId) : undefined;

        if (isAllDay) {
          const diffDays = Math.max(1, Math.min(31, Math.round((endDate.getTime() - startDate.getTime()) / 86400000)));

          for (let dayOffset = 0; dayOffset < diffDays; dayOffset++) {
            const dayDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + dayOffset);
            const yStr = dayDate.getFullYear();
            const mStr = String(dayDate.getMonth() + 1).padStart(2, '0');
            const dStr = String(dayDate.getDate()).padStart(2, '0');
            const dateStr = `${yStr}-${mStr}-${dStr}`;

            const itemSummary = diffDays > 1 ? `${summary} (Day ${dayOffset + 1}/${diffDays})` : summary;
            const subKey = `${evt.id}_day_${dayOffset}`;
            const alreadyInDB = existsById || existingDateSigSet.has(`${dateStr}|08:00`);

            parsedList.push({
              id: subKey,
              gcalEventId: evt.id,
              summary: itemSummary,
              rawDescription: rawDesc,
              cleanDescription: cleanDesc,
              workDate: dateStr,
              startTime: '08:00',
              endTime: '17:00',
              duration: 8.0,
              isAllDay: true,
              isOT: parsedWorklog?.is_ot || false,
              alreadyInDB,
              existingWorklogId,
              existingSnapshot,
              block,
              hasPattern,
              detectedProjectName: parsedWorklog?.project_name,
              detectedProjectType: parsedWorklog?.project_type,
              detectedModule: parsedWorklog?.module,
              detectedHolding: parsedWorklog?.holding,
              detectedRoleOperator: parsedWorklog?.department_operator,
              detectedBu: parsedWorklog?.bu,
              detectedDept: parsedWorklog?.department,
              detectedActionName: parsedWorklog?.action_name,
              detectedDescription: parsedWorklog?.description
            });
          }
        } else {
          let diffMs = endDate.getTime() - startDate.getTime();
          if (diffMs <= 0) diffMs = 3600000;
          const rawDuration = Math.round((diffMs / 3600000) * 100) / 100;
          const duration = Math.min(24.0, Math.max(0.25, isNaN(rawDuration) ? 1.0 : rawDuration));

          const yStr = startDate.getFullYear();
          const mStr = String(startDate.getMonth() + 1).padStart(2, '0');
          const dStr = String(startDate.getDate()).padStart(2, '0');
          const dateStr = `${yStr}-${mStr}-${dStr}`;

          const startH = String(startDate.getHours()).padStart(2, '0');
          const startM = String(startDate.getMinutes()).padStart(2, '0');
          const startTime = `${startH}:${startM}`;

          const endH = String(endDate.getHours()).padStart(2, '0');
          const endM = String(endDate.getMinutes()).padStart(2, '0');
          const endTime = `${endH}:${endM}`;

          const alreadyInDB = existsById || existingDateSigSet.has(`${dateStr}|${startTime}`);

          parsedList.push({
            id: evt.id,
            gcalEventId: evt.id,
            summary,
            rawDescription: rawDesc,
            cleanDescription: cleanDesc,
            workDate: dateStr,
            startTime,
            endTime,
            duration,
            isAllDay: false,
            isOT: parsedWorklog?.is_ot || false,
            alreadyInDB,
            existingWorklogId,
            existingSnapshot,
            block,
            hasPattern,
            detectedProjectName: parsedWorklog?.project_name,
            detectedProjectType: parsedWorklog?.project_type,
            detectedModule: parsedWorklog?.module,
            detectedHolding: parsedWorklog?.holding,
            detectedRoleOperator: parsedWorklog?.department_operator,
            detectedBu: parsedWorklog?.bu,
            detectedDept: parsedWorklog?.department,
            detectedActionName: parsedWorklog?.action_name,
            detectedDescription: parsedWorklog?.description
          });
        }
      }

      // Events that straddle the edge of the range (multi-day or overnight) only contribute the days inside it.
      const inRange = parsedList.filter(e => e.workDate >= rangeFrom && e.workDate <= rangeTo);
      inRange.sort((a, b) => {
        if (a.workDate !== b.workDate) return a.workDate.localeCompare(b.workDate);
        return a.startTime.localeCompare(b.startTime);
      });

      setEvents(inRange);
      setScannedRange({ start: rangeFrom, end: rangeTo });

      const missingIds = inRange.filter(e => !e.alreadyInDB).map(e => e.id);
      setSelectedEventIds(missingIds);
      setFilterTab('missing');
    } catch (err: unknown) {
      console.error('[RecoverGCalModal] Error fetching events:', err);
      const msg = err instanceof Error ? err.message : String(err);
      showToast('ไม่สามารถดึงข้อมูลจาก Google Calendar: ' + msg, 'error');
    } finally {
      setIsLoadingEvents(false);
    }
  }, [sessionUser, showToast]);

  // Opening the modal loads the master data only. Nothing is pulled from Google until a date range is chosen.
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      loadMasterData();
      setRangeStart(monthStart);
      setRangeEnd(monthEnd);
      setScannedRange(null);
      setEvents([]);
      setSelectedEventIds([]);
      setRowOverrides({});
    }, 0);
    return () => clearTimeout(timer);
  }, [isOpen, loadMasterData, monthStart, monthEnd]);

  // ── Derived Options for Render ───────────────────────────────────────────
  const availableHoldings = useMemo(() => {
    return Array.from(new Set(allowedProjects.map(p => p.holding).filter(Boolean))).sort() as string[];
  }, [allowedProjects]);

  const availableRoleOperators = useMemo(() => {
    if (!selectedHolding) return [];
    return Array.from(new Set(
      mapUserRole
        .filter(ur => {
          const holdingWild = (ur.holding || '').trim().toLowerCase() === 'all' || (ur.holding || '').trim().toLowerCase() === 'all holding';
          return holdingWild || (ur.holding || '').trim().toLowerCase() === selectedHolding.trim().toLowerCase();
        })
        .map(ur => ur.department_operator)
        .filter(Boolean)
    )).sort() as string[];
  }, [mapUserRole, selectedHolding]);

  const availableProjectTypes = useMemo(() => {
    if (!selectedHolding || !selectedRoleOperator) return [];
    const filtered = allowedProjects.filter(p =>
      (p.holding || '').trim().toLowerCase() === selectedHolding.trim().toLowerCase() &&
      (p.department_operator || '').trim().toLowerCase() === selectedRoleOperator.trim().toLowerCase()
    );
    return Array.from(new Set(filtered.map(p => p.project_type))).sort() as string[];
  }, [allowedProjects, selectedHolding, selectedRoleOperator]);

  const availableProjects = useMemo(() => {
    if (!projectType || !selectedHolding || !selectedRoleOperator) return [];
    const typeProjs = allowedProjects.filter(p =>
      p.project_type === projectType &&
      (p.holding || '').trim().toLowerCase() === selectedHolding.trim().toLowerCase() &&
      (p.department_operator || '').trim().toLowerCase() === selectedRoleOperator.trim().toLowerCase()
    );
    const seen = new Set<string>();
    const options: { label: string; value: string }[] = [];

    for (const p of typeProjs) {
      const key = `${p.project_name}|${p.holding}|${p.department_operator}`;
      if (!seen.has(key)) {
        seen.add(key);
        options.push({ label: p.project_name, value: key });
      }
    }
    return options.sort((a, b) => a.label.localeCompare(b.label));
  }, [projectType, allowedProjects, selectedHolding, selectedRoleOperator]);

  const availableModules = useMemo(() => {
    if (!selectedProjectKey) return [];
    const [pName, pHolding, pRole] = selectedProjectKey.split('|');
    return Array.from(new Set(
      allowedProjects
        .filter(p =>
          p.project_type === projectType &&
          p.project_name === pName &&
          p.holding === pHolding &&
          p.department_operator === pRole
        )
        .map(p => p.module)
        .filter(Boolean)
    )).sort() as string[];
  }, [selectedProjectKey, projectType, allowedProjects]);

  const noModuleMode = selectedProjectKey && availableModules.length === 0;

  const { availableBUs, availableDepts } = useMemo(() => {
    if (!selectedProjectKey) return { availableBUs: [], availableDepts: [] };
    const [pName, pHolding, pRole] = selectedProjectKey.split('|');
    const filtered = allowedProjects.filter(p =>
      p.project_name === pName &&
      p.holding === pHolding &&
      p.department_operator === pRole
    );
    return {
      availableBUs: Array.from(new Set(filtered.map(p => p.bu).filter(Boolean))).sort() as string[],
      availableDepts: Array.from(new Set(filtered.map(p => p.department).filter(Boolean))).sort() as string[]
    };
  }, [selectedProjectKey, allowedProjects]);

  const { availableBUsForModule, availableDeptsForModule } = useMemo(() => {
    if (!selectedProjectKey || !module) return { availableBUsForModule: [], availableDeptsForModule: [] };
    const [pName, pHolding, pRole] = selectedProjectKey.split('|');
    const filtered = allowedProjects.filter(p =>
      p.project_name === pName &&
      p.holding === pHolding &&
      p.department_operator === pRole &&
      p.module === module
    );
    return {
      availableBUsForModule: Array.from(new Set(filtered.map(p => p.bu).filter(Boolean))).sort() as string[],
      availableDeptsForModule: Array.from(new Set(filtered.map(p => p.department).filter(Boolean))).sort() as string[]
    };
  }, [selectedProjectKey, module, allowedProjects]);

  const availableActions = useMemo(() => {
    if (!masterActions || masterActions.length === 0) return [];
    if (!projectType) return Array.from(new Set(masterActions.map(a => a.action_name).filter(Boolean))).sort();

    const normProjType = projectType.trim().toLowerCase();
    let filtered = masterActions.filter(a =>
      a.action_category && a.action_category.trim().toLowerCase() === normProjType
    );

    if (filtered.length === 0) {
      filtered = masterActions.filter(a => {
        if (!a.action_category) return false;
        const normCat = a.action_category.trim().toLowerCase();
        return normProjType.includes(normCat) || normCat.includes(normProjType);
      });
    }

    if (filtered.length === 0) {
      filtered = masterActions;
    }

    return Array.from(new Set(filtered.map(a => a.action_name).filter(Boolean))).sort();
  }, [projectType, masterActions]);

  // ── Filtered Events for Table ─────────────────────────────────────────────
  const filteredEvents = useMemo(() => {
    return events.filter(evt => {
      if (filterTab === 'missing' && evt.alreadyInDB) return false;
      if (filterTab === 'existing' && !evt.alreadyInDB) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = evt.summary.toLowerCase().includes(q);
        const matchDesc = evt.cleanDescription.toLowerCase().includes(q);
        const matchDate = evt.workDate.includes(q);
        if (!matchTitle && !matchDesc && !matchDate) return false;
      }

      return true;
    });
  }, [events, filterTab, searchQuery]);

  const toggleEventSelect = (id: string) => {
    if (events.find(e => e.id === id)?.alreadyInDB) return;
    setSelectedEventIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const ids = filteredEvents.filter(e => !e.alreadyInDB).map(e => e.id);
    setSelectedEventIds(prev => Array.from(new Set([...prev, ...ids])));
  };

  const deselectAllFiltered = () => {
    const idSet = new Set(filteredEvents.map(e => e.id));
    setSelectedEventIds(prev => prev.filter(id => !idSet.has(id)));
  };

  const totalSelectedHours = useMemo(() => {
    const idSet = new Set(selectedEventIds);
    return events
      .filter(e => idSet.has(e.id))
      .reduce((sum, e) => sum + e.duration, 0);
  }, [events, selectedEventIds]);

  // ── Per-row mapping state ─────────────────────────────────────────────────
  const defaultMappings = useMemo(() => {
    const out: Record<string, RowMapping> = {};
    if (allowedProjects.length === 0) return out;
    for (const ev of events) {
      if (!ev.alreadyInDB) out[ev.id] = buildDefaultMapping(ev, allowedProjects, mapUserRole, masterActions);
    }
    return out;
  }, [events, allowedProjects, mapUserRole, masterActions]);

  // Already-imported events whose calendar block now says something different from the stored worklog.
  const updateProposals = useMemo(() => {
    const out: Record<string, UpdateProposal> = {};
    if (allowedProjects.length === 0) return out;
    for (const ev of events) {
      if (!ev.alreadyInDB || appliedUpdateIds.includes(ev.id)) continue;
      const proposal = buildUpdateProposal(ev, allowedProjects, mapUserRole, masterActions);
      if (proposal) out[ev.id] = proposal;
    }
    return out;
  }, [events, allowedProjects, mapUserRole, masterActions, appliedUpdateIds]);

  const getMapping = useCallback(
    (id: string): RowMapping => rowOverrides[id] ?? defaultMappings[id] ?? EMPTY_MAPPING,
    [rowOverrides, defaultMappings]
  );

  const setRowField = (id: string, field: keyof RowMapping, value: string) => {
    const next: RowMapping = { ...getMapping(id), [field]: value };
    const idx = CASCADE_ORDER.indexOf(field);
    if (idx >= 0) {
      for (const f of CASCADE_ORDER.slice(idx + 1)) next[f] = '';
    }
    setRowOverrides(prev => ({ ...prev, [id]: normalizeMapping(next, allowedProjects, mapUserRole, masterActions) }));
  };

  // Copy the shared dropdowns in Section 1 onto every selected row that is not in the DB yet.
  const applyTemplateToSelected = () => {
    const template: RowMapping = {
      holding: selectedHolding,
      roleOperator: selectedRoleOperator,
      projectType,
      projectKey: selectedProjectKey,
      module,
      bu,
      department,
      actionName
    };
    const normalized = normalizeMapping(template, allowedProjects, mapUserRole, masterActions);
    const targets = events.filter(e => selectedEventIds.includes(e.id) && !e.alreadyInDB);
    if (targets.length === 0) {
      showToast('กรุณาเลือกรายการที่ยังไม่มีในระบบอย่างน้อย 1 รายการ', 'warning');
      return;
    }
    setRowOverrides(prev => {
      const next = { ...prev };
      for (const ev of targets) next[ev.id] = normalized;
      return next;
    });
    showToast(`ใช้ค่านี้กับ ${targets.length} แถวที่เลือกแล้ว`, 'success');
  };

  // After a save, write the worklog back to the Google Calendar event it came from so both sides hold the same data
  // (title and description are rewritten in the app's own format). Needs "Google Calendar sync" turned on in the profile.
  const syncWorklogsBackToCalendar = async (
    worklogIds: string[],
    onProgress?: (done: number) => void
  ): Promise<{ synced: number; failed: number; syncOff: boolean }> => {
    if (worklogIds.length === 0 || !sessionUser?.id) return { synced: 0, failed: 0, syncOff: false };
    if (!(await googleCalendar.isSyncEnabled(sessionUser.id))) return { synced: 0, failed: 0, syncOff: true };
    let synced = 0;
    let failed = 0;
    // One at a time: keeps well under the Calendar API rate limit and lets a failure not stop the rest.
    for (const id of worklogIds) {
      const ok = await syncWorklogToGCal(id, 'update');
      if (ok) synced += 1;
      else failed += 1;
      onProgress?.(synced + failed);
    }
    return { synced, failed, syncOff: false };
  };

  const reportCalendarSync = (r: { synced: number; failed: number; syncOff: boolean }, skippedAllDay = 0) => {
    if (r.syncOff) {
      showToast('บันทึกแล้ว แต่ยังไม่ได้อัปเดตกลับไปที่ Google Calendar เพราะยังไม่ได้เปิดการซิงก์ในโปรไฟล์', 'warning');
      return;
    }
    if (r.failed > 0) {
      showToast(`อัปเดตกลับไปที่ Google Calendar ${r.synced} รายการ, ไม่สำเร็จ ${r.failed} รายการ (ใบงานบันทึกในระบบแล้ว)`, 'warning');
    } else if (r.synced > 0) {
      showToast(`อัปเดตกลับไปที่ Google Calendar แล้ว ${r.synced} รายการ`, 'success');
    }
    if (skippedAllDay > 0) {
      showToast(`ไม่ได้อัปเดต ${skippedAllDay} รายการที่เป็น event ทั้งวันกลับไปที่ปฏิทิน`, 'info');
    }
  };

  // Overwrites a stored worklog with the calendar values, only after the person confirmed it in the dialog.
  const applyWorklogUpdate = async () => {
    if (!pendingUpdate) return;
    const { event, proposal } = pendingUpdate;
    const patch: Record<string, string | null> = {};
    for (const c of proposal.changes) patch[c.column] = c.column === 'module' && !c.to ? null : c.to;
    const { error } = await supabase.from('col_worklog').update(patch).eq('id', proposal.worklogId);
    if (error) {
      showToast('อัปเดตใบงานไม่สำเร็จ: ' + error.message, 'error');
      return;
    }
    setAppliedUpdateIds(prev => [...prev, event.id]);
    showToast('อัปเดตใบงานจากปฏิทินเรียบร้อยแล้ว', 'success');
    if (event.isAllDay) reportCalendarSync({ synced: 0, failed: 0, syncOff: false }, 1);
    else reportCalendarSync(await syncWorklogsBackToCalendar([proposal.worklogId]));
    onRecoverySuccess();
  };

  // ── Handle Recovery Import ────────────────────────────────────────────────
  const handleExecuteRecovery = async () => {
    if (!sessionUser?.id) return;
    const selectedList = events.filter(e => selectedEventIds.includes(e.id));
    if (selectedList.length === 0) {
      showToast('กรุณาเลือกกิจกรรมอย่างน้อย 1 รายการเพื่อกู้คืน', 'warning');
      return;
    }

    const newItems = selectedList.filter(e => !e.alreadyInDB);
    const existingItems = selectedList.filter(e => e.alreadyInDB);

    // If all selected items already exist in DB, do not re-insert duplicates
    if (newItems.length === 0) {
      showToast(`รายการที่เลือกทั้ง ${existingItems.length} รายการมีอยู่ในระบบเรียบร้อยแล้ว`, 'info');
      onRecoverySuccess();
      onClose();
      return;
    }

    // 1:1 mapping: every new row must be fully classified on its own.
    const incomplete = newItems.filter(e => missingFields(getMapping(e.id), allowedProjects).length > 0);
    if (incomplete.length > 0) {
      const first = incomplete[0];
      const lacking = missingFields(getMapping(first.id), allowedProjects).join(', ');
      showToast(
        `ยังเลือกข้อมูลไม่ครบ ${incomplete.length} แถว (เช่น ${first.workDate} ${first.startTime} "${first.summary}" ขาด: ${lacking})`,
        'error'
      );
      return;
    }

    setIsImporting(true);
    setImportProgress({ current: 0, total: newItems.length, phase: 'import' });

    try {
      const activeWs = workspaceId || sessionUser.activeWorkspaceId || sessionUser.active_workspace_id;

      const inserts = newItems.map(ev => {
        const map = getMapping(ev.id);
        const useDetected = ev.hasPattern;

        const finalHolding = map.holding;
        const finalRoleOperator = map.roleOperator;
        const finalProjectType = map.projectType;
        const [finalProjectName] = map.projectKey.split('|');
        const finalModule = map.module || null;
        const finalBu = map.bu || '';
        const finalDept = map.department || '';
        const finalActionName = map.actionName;

        const finalDescription = (useDetected && ev.detectedDescription !== undefined)
          ? ev.detectedDescription
          : (ev.cleanDescription
            ? `[GCal Recovery] ${ev.summary}\n\n${ev.cleanDescription}`
            : `[GCal Recovery] ${ev.summary}`);

        const rawDuration = Number(ev.duration);
        const safeTotalHours = (!isNaN(rawDuration) && rawDuration > 0)
          ? Math.min(24.0, Math.max(0.25, Math.round(rawDuration * 100) / 100))
          : 8.0;

        return {
          user_id: sessionUser.id,
          work_date: ev.workDate,
          start_time: ev.startTime.length === 5 ? ev.startTime + ':00' : ev.startTime,
          end_time: ev.endTime.length === 5 ? ev.endTime + ':00' : ev.endTime,
          break_time: ev.isAllDay,
          total_hours: safeTotalHours,
          holding: finalHolding,
          department_operator: finalRoleOperator,
          project_type: finalProjectType,
          project_name: finalProjectName,
          module: finalModule,
          bu: finalBu,
          department: finalDept,
          action_name: finalActionName,
          description: finalDescription,
          channel: 'Google Calendar Recovery',
          is_ot: ev.isOT,
          gcal_event_id: ev.gcalEventId,
          workspace_id: activeWs && activeWs !== 'N/A' ? activeWs : undefined
        };
      });

      const BATCH_SIZE = 50;
      let totalSuccess = 0;
      const insertedIds: string[] = [];
      let allDaySkipped = 0;

      for (let i = 0; i < inserts.length; i += BATCH_SIZE) {
        const chunk = inserts.slice(i, i + BATCH_SIZE);
        const { data: saved, error } = await supabase.from('col_worklog').insert(chunk).select('id, break_time');
        if (error) {
          throw new Error(`Batch ${Math.floor(i / BATCH_SIZE) + 1} ล้มเหลว (${error.message})`);
        }
        // break_time carries the all-day flag. An all-day event can feed several worklogs and has no time slot,
        // so it is left as written on the calendar instead of being rewritten as a timed event.
        for (const row of saved ?? []) {
          if (row.break_time) allDaySkipped += 1;
          else insertedIds.push(row.id);
        }
        totalSuccess += chunk.length;
        setImportProgress({ current: totalSuccess, total: inserts.length, phase: 'import' });
      }

      // Write the saved worklogs back to the calendar events they came from.
      setImportProgress({ current: 0, total: insertedIds.length, phase: 'sync' });
      const syncResult = await syncWorklogsBackToCalendar(
        insertedIds,
        done => setImportProgress({ current: done, total: insertedIds.length, phase: 'sync' })
      );

      const skippedNote = existingItems.length > 0 ? ` (ข้าม ${existingItems.length} รายการที่มีอยู่ในระบบแล้ว)` : '';
      showToast(`กู้คืนใบงานสำเร็จจำนวน ${totalSuccess} รายการเข้าสู่ระบบเรียบร้อยแล้ว!${skippedNote}`, 'success');
      reportCalendarSync(syncResult, allDaySkipped);
      onRecoverySuccess();
      onClose();
    } catch (err: unknown) {
      console.error('[RecoverGCalModal] Import error:', err);
      const msg = err instanceof Error ? err.message : String(err);
      showToast('เกิดข้อผิดพลาดในการกู้คืนข้อมูล: ' + msg, 'error');
    } finally {
      setIsImporting(false);
      setImportProgress(null);
    }
  };

  if (!isOpen) return null;

  const missingCount = events.filter(e => !e.alreadyInDB).length;
  const existingCount = events.filter(e => e.alreadyInDB).length;

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
        <div className="w-full max-w-5xl bg-theme-surface-modal border border-theme-border rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        
        {/* ── Modal Header ──────────────────────────────────────────────── */}
        <div className="p-5 sm:p-6 border-b border-theme-border flex justify-between items-center bg-theme-surface-secondary dark:bg-theme-surface-secondary/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center justify-center shrink-0 shadow-sm">
              <Sparkles size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-theme-text flex items-center gap-2">
                <span>กู้คืนใบงานจาก Google Calendar</span>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 uppercase tracking-wide">
                  Smart Month Sync
                </span>
              </h2>
              <p className="text-xs text-theme-text-secondary mt-0.5">
                {scannedRange
                  ? <>ช่วง <span className="font-bold text-theme-text">{scannedRange.start} ถึง {scannedRange.end}</span> • สแกนพบ {events.length} รายการ ({missingCount} ยังไม่เคยนำเข้า)</>
                  : <>ประจำเดือน <span className="font-bold text-theme-text">{monthLabel}</span> • เลือกช่วงวันที่ที่ต้องการดึงก่อน</>}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isImporting}
            className="p-2 text-theme-text-muted hover:text-theme-text hover:bg-slate-500/10 rounded-xl transition-all cursor-pointer disabled:opacity-30"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Modal Body (Scrollable) ───────────────────────────────────── */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 custom-scrollbar">

          {/* Date range to pull */}
          <div className="space-y-3">
            <h3 className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
              ช่วงวันที่ที่ต้องการดึงจาก Google Calendar
            </h3>
            <div className="bg-theme-surface-secondary dark:bg-theme-surface-secondary/30 border border-theme-border rounded-xl p-3 space-y-2.5 shadow-sm">
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">ตั้งแต่วันที่</label>
                  <input
                    type="date"
                    value={rangeStart}
                    max={rangeEnd || undefined}
                    onChange={e => setRangeStart(e.target.value)}
                    disabled={isLoadingEvents || isImporting}
                    className="px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">ถึงวันที่</label>
                  <input
                    type="date"
                    value={rangeEnd}
                    min={rangeStart || undefined}
                    onChange={e => setRangeEnd(e.target.value)}
                    disabled={isLoadingEvents || isImporting}
                    className="px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => fetchGCalEvents(rangeStart, rangeEnd)}
                  disabled={isLoadingEvents || isImporting || !rangeStart || !rangeEnd}
                  className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-black rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  <RefreshCw size={13} className={isLoadingEvents ? 'animate-spin' : ''} />
                  <span>{scannedRange ? 'ดึงข้อมูลใหม่' : 'ดึงข้อมูล'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-theme-text-muted mr-1">เลือกเร็ว ({monthLabel}):</span>
                {weekChunks.map(c => (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => { setRangeStart(c.start); setRangeEnd(c.end); fetchGCalEvents(c.start, c.end); }}
                    disabled={isLoadingEvents || isImporting}
                    className={cn(
                      "px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none",
                      rangeStart === c.start && rangeEnd === c.end
                        ? "bg-indigo-600 border-indigo-600 text-white"
                        : "border-theme-border text-theme-text-secondary hover:text-theme-text hover:bg-slate-500/10"
                    )}
                  >
                    วันที่ {c.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setRangeStart(monthStart); setRangeEnd(monthEnd); }}
                  disabled={isLoadingEvents || isImporting}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-theme-border text-theme-text-secondary hover:text-theme-text hover:bg-slate-500/10 transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  ทั้งเดือน
                </button>
              </div>
              <p className="text-[11px] text-theme-text-muted">
                ดึงทีละช่วงแล้วกู้คืนให้เสร็จ จากนั้นเปิดหน้านี้ใหม่เพื่อเลือกช่วงถัดไป (สูงสุด {MAX_RANGE_DAYS} วันต่อครั้ง) รายการที่นำเข้าแล้วจะแสดงว่า "มีในระบบแล้ว" และไม่ถูกนำเข้าซ้ำ
              </p>
            </div>
          </div>

          {/* Section 1: Destination Project Classification */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowQuickFill(v => !v)}
                aria-expanded={showQuickFill}
                className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider flex items-center gap-1.5 cursor-pointer text-left"
              >
                <ChevronDown size={14} className={cn('transition-transform shrink-0', !showQuickFill && '-rotate-90')} />
                <Layers size={14} className="shrink-0" />
                <span>1. ตัวช่วยกรอกเร็ว (ไม่บังคับ) — แต่ละแถวเลือกค่าของตัวเองได้ในตาราง</span>
              </button>
              {showQuickFill && (
                <button
                  type="button"
                  onClick={applyTemplateToSelected}
                  disabled={isLoadingMaster || selectedEventIds.length === 0}
                  className="px-3 py-1 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                >
                  ใช้ค่านี้กับแถวที่เลือก
                </button>
              )}
            </div>

            {showQuickFill && (

            <div className="bg-theme-surface-secondary dark:bg-theme-surface-secondary/30 border border-theme-border rounded-xl p-3 grid grid-cols-2 lg:grid-cols-3 gap-2 shadow-sm">
              {/* Row 1: Holding & Role Operator */}
              <div className="contents">
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">HOLDING</label>
                  <select
                    value={selectedHolding}
                    onChange={e => handleHoldingChange(e.target.value)}
                    disabled={isLoadingMaster}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">— เลือก Holding —</option>
                    {availableHoldings.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">ROLE OPERATOR</label>
                  <select
                    value={selectedRoleOperator}
                    onChange={e => handleRoleOperatorChange(e.target.value)}
                    disabled={!selectedHolding || isLoadingMaster}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  >
                    <option value="">— เลือก Role Operator —</option>
                    {availableRoleOperators.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              </div>

              {/* Row 2: Project Type & Project Name */}
              <div className="contents">
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">PROJECT TYPE</label>
                  <select
                    value={projectType}
                    onChange={e => handleProjectTypeChange(e.target.value)}
                    disabled={!selectedRoleOperator}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  >
                    <option value="">— เลือก Project Type —</option>
                    {availableProjectTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">PROJECT NAME</label>
                  <select
                    value={selectedProjectKey}
                    onChange={e => handleProjectKeyChange(e.target.value)}
                    disabled={!projectType}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  >
                    <option value="">— เลือก Project Name —</option>
                    {availableProjects.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Row 3: Module & Action Name */}
              <div className="contents">
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">MODULE / PHASE</label>
                  <select
                    value={module}
                    onChange={e => handleModuleChange(e.target.value)}
                    disabled={!selectedProjectKey || availableModules.length === 0}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  >
                    <option value="">{availableModules.length === 0 && selectedProjectKey ? 'ไม่มี Module (Auto-skip)' : '— เลือก Module —'}</option>
                    {availableModules.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">ACTION / กิจกรรม</label>
                  <select
                    value={actionName}
                    onChange={e => setActionName(e.target.value)}
                    disabled={!projectType}
                    className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                  >
                    <option value="">— เลือกกิจกรรม —</option>
                    {availableActions.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
              </div>

              {/* Row 4: BU & Department (Conditional) */}
              {selectedProjectKey && (noModuleMode || (module && (availableBUsForModule.length > 1 || availableDeptsForModule.length > 1))) && (
                <div className="col-span-full grid grid-cols-2 gap-2 border-t border-theme-border/60 pt-2">
                  <div>
                    <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">BUSINESS UNIT (BU)</label>
                    <select
                      value={bu}
                      onChange={e => { setBu(e.target.value); setDepartment(''); }}
                      className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500"
                    >
                      <option value="">— เลือก BU —</option>
                      {(noModuleMode ? availableBUs : availableBUsForModule).map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">TARGET DEPARTMENT</label>
                    <select
                      value={department}
                      onChange={e => setDepartment(e.target.value)}
                      disabled={!bu}
                      className="w-full px-2.5 py-1 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40"
                    >
                      <option value="">— เลือก Department —</option>
                      {(noModuleMode ? availableDepts : availableDeptsForModule).map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
              )}
            </div>
            )}
          </div>

          {/* Section 2: Scanned GCal Events Table & Filter */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
                  2. รายการนัดหมายที่ตรวจพบบนปฏิทิน ({selectedEventIds.length} จาก {events.length} รายการที่เลือก)
                </h3>
                <p className="text-[11px] text-theme-text-secondary mt-0.5">
                  แต่ละแถวเลือก Type / Project / Module / Action ของตัวเองได้ (แถวที่ระบบตรวจพบ Pattern จะเติมให้อัตโนมัติ)
                </p>
              </div>

              {/* Total Hours Badge */}
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 rounded-xl text-xs font-mono font-bold">
                  รวม {totalSelectedHours.toFixed(1)} ชั่วโมง
                </span>
                <button
                  type="button"
                  onClick={() => fetchGCalEvents(scannedRange?.start ?? rangeStart, scannedRange?.end ?? rangeEnd)}
                  disabled={isLoadingEvents || (!scannedRange && (!rangeStart || !rangeEnd))}
                  className="p-1.5 rounded-xl border border-theme-border text-theme-text-secondary hover:text-theme-text hover:bg-slate-500/10 transition-all cursor-pointer"
                  title="สแกนใหม่อีกครั้ง"
                >
                  <RefreshCw size={14} className={isLoadingEvents ? 'animate-spin' : ''} />
                </button>
              </div>
            </div>

            {/* Controls Bar: Filter Tabs & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
              {/* Filter Tabs */}
              <div className="flex items-center gap-1.5 p-1 bg-theme-surface-secondary border border-theme-border rounded-xl">
                <button
                  type="button"
                  onClick={() => setFilterTab('missing')}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    filterTab === 'missing'
                      ? "bg-emerald-500 text-white shadow-sm"
                      : "text-theme-text-secondary hover:text-theme-text"
                  )}
                >
                  ยังไม่มีในระบบ ({missingCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('all')}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    filterTab === 'all'
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-theme-text-secondary hover:text-theme-text"
                  )}
                >
                  ทั้งหมด ({events.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterTab('existing')}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    filterTab === 'existing'
                      ? "bg-amber-500 text-white shadow-sm"
                      : "text-theme-text-secondary hover:text-theme-text"
                  )}
                >
                  มีในระบบแล้ว ({existingCount})
                </button>
              </div>

              {/* Search & Bulk Select */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:w-48">
                  <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-theme-text-muted" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="ค้นหาชื่อหรือวันที่..."
                    className="w-full pl-7 pr-2.5 py-1.5 text-xs rounded-xl border border-theme-border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-xl border border-theme-border hover:bg-slate-500/10 text-theme-text-secondary hover:text-theme-text transition-all cursor-pointer"
                >
                  เลือกทั้งหมด
                </button>
                <button
                  type="button"
                  onClick={deselectAllFiltered}
                  className="px-2.5 py-1.5 text-[11px] font-bold rounded-xl border border-theme-border hover:bg-slate-500/10 text-theme-text-secondary hover:text-theme-text transition-all cursor-pointer"
                >
                  ยกเลิก
                </button>
              </div>
            </div>

            {/* Table Container */}
            <div className="border border-theme-border rounded-2xl overflow-hidden max-h-[520px] overflow-y-auto custom-scrollbar bg-theme-surface-secondary/40 shadow-inner">
              {isLoadingEvents ? (
                <div className="p-12 text-center flex flex-col items-center justify-center gap-2.5 text-theme-text-secondary">
                  <RefreshCw size={24} className="animate-spin text-emerald-500" />
                  <span className="text-xs font-semibold">กำลังสแกนปฏิทิน Google Calendar ช่วง {rangeStart} ถึง {rangeEnd}...</span>
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="p-12 text-center text-theme-text-muted italic text-xs">
                  {!scannedRange
                    ? 'เลือกช่วงวันที่ด้านบน แล้วกด "ดึงข้อมูล" เพื่อสแกนปฏิทิน'
                    : events.length === 0
                      ? `ไม่พบรายการนัดหมายบนปฏิทิน Google Calendar ในช่วง ${scannedRange.start} ถึง ${scannedRange.end}`
                      : 'ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา'}
                </div>
              ) : (
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="bg-theme-surface-secondary text-theme-text-secondary uppercase tracking-wider font-bold border-b border-theme-border sticky top-0 z-10">
                      <th className="py-2.5 px-3 w-10 text-center">
                        <input
                          type="checkbox"
                          checked={filteredEvents.some(e => !e.alreadyInDB) && filteredEvents.filter(e => !e.alreadyInDB).every(e => selectedEventIds.includes(e.id))}
                          onChange={e => {
                            if (e.target.checked) {
                              selectAllFiltered();
                            } else {
                              deselectAllFiltered();
                            }
                          }}
                          className="rounded border-slate-500 text-indigo-600 focus:ring-indigo-500"
                        />
                      </th>
                      <th className="py-2.5 px-3 w-28">วันที่ / Date</th>
                      <th className="py-2.5 px-3 w-28">เวลา / Time</th>
                      <th className="py-2.5 px-3">นัดหมายใน GCal</th>
                      <th className="py-2.5 px-3 w-28 text-center">สถานะ</th>
                      <th className="py-2.5 px-3 w-16 text-center">ชม.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-theme-border/50">
                    {filteredEvents.map(ev => {
                      const isChecked = selectedEventIds.includes(ev.id);
                      const rowMap = getMapping(ev.id);
                      const rowMissing = ev.alreadyInDB ? [] : missingFields(rowMap, allowedProjects);
                      const rowModules = moduleOptions(allowedProjects, rowMap.projectKey, rowMap.projectType);
                      const rowBuDept = buDeptOptions(allowedProjects, rowMap.projectKey, rowMap.projectType, rowMap.module);
                      const rowFields: { field: keyof RowMapping; label: string; options: { label: string; value: string }[]; hidden?: boolean; disabled?: boolean }[] = [
                        { field: 'holding', label: 'Holding', options: availableHoldings.map(v => ({ label: v, value: v })) },
                        { field: 'roleOperator', label: 'Role Operator', options: roleOptions(mapUserRole, rowMap.holding).map(v => ({ label: v, value: v })) },
                        { field: 'projectType', label: 'Project Type', options: typeOptions(allowedProjects, rowMap.holding, rowMap.roleOperator).map(v => ({ label: v, value: v })) },
                        { field: 'projectKey', label: 'Project Name', options: projectOptions(allowedProjects, rowMap.holding, rowMap.roleOperator, rowMap.projectType) },
                        { field: 'module', label: 'Module / Phase', options: rowModules.map(v => ({ label: v, value: v })), hidden: !rowMap.projectKey || rowModules.length === 0 },
                        { field: 'actionName', label: 'Action', options: actionOptions(masterActions, rowMap.projectType).map(v => ({ label: v, value: v })) },
                        { field: 'bu', label: 'BU', options: rowBuDept.bus.map(v => ({ label: v, value: v })), hidden: rowBuDept.bus.length <= 1 },
                        { field: 'department', label: 'Department', options: rowBuDept.depts.map(v => ({ label: v, value: v })), hidden: rowBuDept.depts.length <= 1 }
                      ];

                      return (
                        <Fragment key={ev.id}>
                        <tr
                          className={cn(
                            "hover:bg-indigo-500/5 transition-all cursor-pointer",
                            isChecked ? "bg-indigo-500/10 dark:bg-indigo-500/10" : "",
                            ev.alreadyInDB ? "opacity-75" : ""
                          )}
                          onClick={() => toggleEventSelect(ev.id)}
                        >
                          <td className="py-2.5 px-3 text-center" onClick={e => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={ev.alreadyInDB}
                              onChange={() => toggleEventSelect(ev.id)}
                              className="rounded border-slate-500 text-indigo-600 focus:ring-indigo-500"
                            />
                          </td>
                          <td className="py-2.5 px-3 font-mono font-semibold text-theme-text whitespace-nowrap">
                            {ev.workDate}
                          </td>
                          <td className="py-2.5 px-3 text-theme-text-secondary font-mono whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <Clock size={11} className="text-theme-text-muted shrink-0" />
                              <span>{ev.startTime} - {ev.endTime}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 max-w-[260px]">
                            <span className="font-bold text-theme-text block truncate" title={ev.summary}>
                              {ev.summary}
                            </span>
                            {ev.cleanDescription && (
                              <span className="text-[10px] text-theme-text-muted truncate block max-w-[260px]" title={ev.cleanDescription}>
                                {ev.cleanDescription}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {ev.alreadyInDB ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                                <CheckCircle2 size={10} />
                                <span>มีในระบบแล้ว</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                                <Sparkles size={10} />
                                <span>พร้อมกู้คืน</span>
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                            {ev.duration}
                          </td>
                        </tr>
                        {ev.alreadyInDB && updateProposals[ev.id] && (
                          <tr className="border-b border-theme-border/50 bg-amber-500/5">
                            <td />
                            <td colSpan={5} className="px-3 pb-3 pt-0">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <p className="text-[11px] font-semibold text-amber-500">
                                  ข้อมูลในปฏิทินต่างจากใบงานที่บันทึกไว้: {updateProposals[ev.id].changes.map(c => c.label).join(', ')}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setPendingUpdate({ event: ev, proposal: updateProposals[ev.id] })}
                                  className="px-3 py-1 text-[11px] font-bold rounded-lg border border-amber-500/40 text-amber-500 hover:bg-amber-500/10 transition-all cursor-pointer"
                                >
                                  ดูรายละเอียดและอัปเดต
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                        {!ev.alreadyInDB && (
                          <tr
                            className={cn(
                              "border-b border-theme-border/50",
                              isChecked ? "bg-indigo-500/10" : "bg-theme-surface-secondary/30"
                            )}
                          >
                            <td />
                            <td colSpan={5} className="px-3 pb-3 pt-0">
                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                                {rowFields.filter(f => !f.hidden).map(f => {
                                  const value = rowMap[f.field];
                                  const hasValue = f.options.some(o => o.value === value);
                                  const empty = !value;
                                  return (
                                    <div key={f.field}>
                                      <label className="block text-[9px] font-bold text-theme-text-secondary uppercase tracking-wider mb-0.5">
                                        {f.label}
                                      </label>
                                      <select
                                        value={hasValue ? value : ''}
                                        onChange={e => setRowField(ev.id, f.field, e.target.value)}
                                        disabled={isLoadingMaster || f.options.length === 0}
                                        className={cn(
                                          "w-full px-2 py-1 text-[11px] rounded-lg border bg-theme-surface-secondary text-theme-text focus:outline-none focus:border-indigo-500 disabled:opacity-40",
                                          empty ? "border-rose-500/60" : "border-theme-border"
                                        )}
                                      >
                                        <option value="">— เลือก —</option>
                                        {f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                                      </select>
                                    </div>
                                  );
                                })}
                              </div>
                              {ev.block && (() => {
                                const gaps = blockMismatches(ev.block, rowMap);
                                if (gaps.length === 0) return null;
                                return (
                                  <p className="mt-1 flex items-start gap-1 text-[10px] font-semibold text-amber-500">
                                    <AlertTriangle size={11} className="mt-px shrink-0" />
                                    <span>
                                      ในปฏิทินระบุ {gaps.map(g => `${g.label} "${g.wanted}"`).join(', ')} แต่ไม่พบใน Master Data หรือสิทธิ์ของคุณ — กรุณาเลือกเอง
                                    </span>
                                  </p>
                                );
                              })()}
                              {rowMissing.length > 0 && (
                                <p className="mt-1 text-[10px] font-semibold text-rose-500">
                                  ยังไม่ครบ: {rowMissing.join(', ')}
                                </p>
                              )}
                            </td>
                          </tr>
                        )}
                        </Fragment>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

        </div>

        {/* ── Modal Footer ──────────────────────────────────────────────── */}
        <div className="p-4 sm:p-5 border-t border-theme-border bg-theme-surface-secondary dark:bg-theme-surface-secondary/50 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-theme-text-secondary text-center sm:text-left">
            {importProgress ? (
              <span className="flex items-center gap-2 font-bold text-indigo-500">
                <RefreshCw size={13} className="animate-spin" />
                {importProgress.phase === 'sync' ? 'กำลังอัปเดตกลับไปที่ Google Calendar' : 'กำลังนำเข้า'} {importProgress.current} จาก {importProgress.total} รายการ...
              </span>
            ) : (
              <span>
                เลือก <strong className="text-theme-text">{selectedEventIds.length}</strong> รายการ 
                (รวม <strong className="text-indigo-500">{totalSelectedHours.toFixed(1)}</strong> ชม.)
                {selectedEventIds.some(id => events.find(e => e.id === id)?.alreadyInDB) && (
                  <span className="text-amber-500 ml-1.5 font-semibold text-[11px]">
                    (มีบางรายการที่ซ้ำในระบบ)
                  </span>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              disabled={isImporting}
              className="flex-1 sm:flex-initial px-4 py-2 border border-theme-border text-xs font-bold text-theme-text-secondary hover:text-theme-text hover:bg-slate-500/10 rounded-xl transition-all cursor-pointer disabled:opacity-40"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleExecuteRecovery}
              disabled={isImporting || selectedEventIds.length === 0 || isLoadingEvents}
              className={cn(
                "flex-1 sm:flex-initial flex items-center justify-center gap-1.5 px-5 py-2 text-white text-xs font-black rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none",
                selectedEventIds.length > 0 && selectedEventIds.every(id => events.find(e => e.id === id)?.alreadyInDB)
                  ? "bg-slate-600 hover:bg-slate-700 shadow-slate-600/20"
                  : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-emerald-500/20"
              )}
            >
              {isImporting ? (
                <>
                  <RefreshCw size={13} className="animate-spin" />
                  <span>กำลังกู้คืนข้อมูล...</span>
                </>
              ) : selectedEventIds.length > 0 && selectedEventIds.every(id => events.find(e => e.id === id)?.alreadyInDB) ? (
                <>
                  <CheckCircle2 size={13} />
                  <span>มีในระบบแล้ว ({selectedEventIds.length})</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>กู้คืน {selectedEventIds.filter(id => !events.find(e => e.id === id)?.alreadyInDB).length || selectedEventIds.length} รายการเข้าสู่ระบบ</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>
    </div>
    {pendingUpdate && (
      <div className="relative z-[110]">
      <ConfirmDialogModal
        isOpen
        variant="warning"
        title="อัปเดตใบงานจากปฏิทิน"
        message={`ใบงานวันที่ ${pendingUpdate.event.workDate} ${pendingUpdate.event.startTime} จะถูกแก้ไขตามข้อมูลในปฏิทิน`}
        description={pendingUpdate.proposal.changes
          .map(c => `${c.label}: ${c.from || '(ว่าง)'} → ${c.to.length > 80 ? c.to.slice(0, 80) + '…' : c.to}`)
          .join('\n')}
        confirmText="อัปเดตใบงาน"
        onClose={() => setPendingUpdate(null)}
        onConfirm={applyWorklogUpdate}
      />
      </div>
    )}
    </ModalPortal>
  );
}
