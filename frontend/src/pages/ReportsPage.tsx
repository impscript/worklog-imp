import { useState, useEffect, useMemo, useCallback, Fragment } from 'react';
import { 
  FileSpreadsheet, Search, Clock, Award, Layers, ChevronDown, ChevronUp,
  TrendingUp, User as UserIcon, Users, Edit3, Eye, Brain, FolderKanban, Table, Download, RotateCcw
} from 'lucide-react';
import EditWorklogModal from '../components/modals/EditWorklogModal';
import { MultiSelectFilter } from '../components/common/MultiSelectFilter';
import ViewWorklogModal from '../components/modals/ViewWorklogModal';
import AppLayout from '../components/layout/AppLayout';
import { cn } from '../lib/utils';
import { lookupTypeColor, typeBadgeStyle, useProjectTypeColors } from '../lib/project-type-colors';
import { useNavigate } from 'react-router-dom';
import { supabase, ensureValidSupabaseSession } from '../lib/supabase';
import { useNotification } from '../context/NotificationContext';
import { useWorkspaceGrants } from '../hooks/useWorkspaceGrants';
import WorkspaceSwitcher from '../components/common/WorkspaceSwitcher';
import { getUserAvatarUrl } from '../lib/project-management';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ReferenceLine
} from 'recharts';

interface WorklogEntry {
  id: string;
  user_id: string;
  workspace_id: string;
  work_date: string;
  holding: string;
  department_operator: string;
  project_type: string;
  project_name: string;
  module?: string | null;
  action_name: string;
  total_hours: number;
  description: string | null;
  created_at: string;
  is_ot: boolean;
  is_implied_ot: boolean;
  bu: string;
  start_time: string;
  end_time: string;
  action_channel?: string | null;
  department?: string;
}

interface UserProfile {
  id: string;
  emp_id: string;
  full_name: string;
  nickname: string | null;
  email: string | null;
  role: string;
  department: string;
  position?: string;
}

type DateFilter = 'this-week' | 'this-month' | 'q1' | 'q2' | 'q3' | 'q4' | 'all-time' | 'custom';
type DateRange = { start: string; end: string };
interface DateBoundaries {
  week: DateRange;
  month: DateRange;
  quarters: DateRange[];
}

// Date range for a preset filter, or null for all-time / custom (handled by the caller).
function getPresetRange(filter: DateFilter, boundaries: DateBoundaries): DateRange | null {
  if (filter === 'this-week') return boundaries.week;
  if (filter === 'this-month') return boundaries.month;
  if (filter === 'q1' || filter === 'q2' || filter === 'q3' || filter === 'q4') {
    return boundaries.quarters[Number(filter.slice(1)) - 1];
  }
  return null;
}

// Several periods can be picked at once; their union is what gets shown. A null bound
// means open-ended (custom range with a blank side). Returns null for "no date limit".
type OpenDateRange = { start: string | null; end: string | null };
function resolveDateRanges(
  filters: DateFilter[],
  boundaries: DateBoundaries,
  customStart: string,
  customEnd: string
): OpenDateRange[] | null {
  if (filters.length === 0 || filters.includes('all-time')) return null;
  const ranges: OpenDateRange[] = [];
  filters.forEach((f) => {
    if (f === 'custom') {
      ranges.push({ start: customStart || null, end: customEnd || null });
    } else {
      const preset = getPresetRange(f, boundaries);
      if (preset) ranges.push(preset);
    }
  });
  return ranges.length > 0 ? ranges : null;
}

export default function ReportsPage() {
  const { showToast } = useNotification();
  const navigate = useNavigate();

  // State
  const [activeTab, setActiveTab] = useState<'personal' | 'overview' | 'individual' | 'manpower' | 'project_summary'>('project_summary');
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('');
  const ownWorkspaceId = useMemo(() => {
    try {
      const raw = localStorage.getItem('worklog_session');
      return raw ? (JSON.parse(raw).activeWorkspaceId as string | undefined) || '' : '';
    } catch {
      return '';
    }
  }, []);
  const projectTypeColors = useProjectTypeColors(selectedWorkspaceId || ownWorkspaceId);
  const [workspacesList, setWorkspacesList] = useState<{ id: string; workspace_name: string; invite_code: string }[]>([]);
  const { grants } = useWorkspaceGrants();
  const [manpowerDimension, setManpowerDimension] = useState<'projectTypes' | 'actions' | 'bus'>('projectTypes');
  const [manpowerDeptFilter, setManpowerDeptFilter] = useState<'ALL' | 'IMP' | 'IT'>('ALL');
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [allEntries, setAllEntries] = useState<WorklogEntry[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Pagination State (for Personal Tab)
  const [currentPage, setCurrentPage] = useState(1);
  const entriesPerPage = 10;

  // Filters State
  const [dateFilters, setDateFilters] = useState<DateFilter[]>(['this-month']);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [typeFilters, setTypeFilters] = useState<string[]>([]);
  // My Work Logs: who to show. null = just the signed-in user (the old default).
  const [personalUserIds, setPersonalUserIds] = useState<string[] | null>(null);
  const [projectSearch, setProjectSearch] = useState('');
  const [workspaceProjectTypes, setWorkspaceProjectTypes] = useState<string[]>([]);

  // Project Summary Tab States
  const [projSummaryUser, setProjSummaryUser] = useState<string>('all');
  const [projSummaryProject, setProjSummaryProject] = useState<string>('all');
  const [projSummaryModule, setProjSummaryModule] = useState<string>('all');
  const [projSummarySearch, setProjSummarySearch] = useState<string>('');
  const [projSummaryViewMode, setProjSummaryViewMode] = useState<'grouped' | 'flat'>('grouped');
  const [projSummaryDayMode, setProjSummaryDayMode] = useState<'mandays' | 'calendardays' | 'both'>('mandays');
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  // Helper: YYYY-MM-DD format
  const formatDateToYMD = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Date boundary calculation
  const dateBoundaries = useMemo<DateBoundaries>(() => {
    // `now` stays untouched: the week calculation below moves `today`, which used to
    // drag the month range into the previous month early in a month.
    const now = new Date();
    const today = new Date(now);

    // This Week (Mon - Sun)
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    // This Month
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Quarters of the current year (Q1 Jan-Mar ... Q4 Oct-Dec)
    const quarters = [0, 1, 2, 3].map((q) => ({
      start: formatDateToYMD(new Date(now.getFullYear(), q * 3, 1)),
      end: formatDateToYMD(new Date(now.getFullYear(), q * 3 + 3, 0)),
    }));

    return {
      week: { start: formatDateToYMD(monday), end: formatDateToYMD(sunday) },
      month: { start: formatDateToYMD(firstDay), end: formatDateToYMD(lastDay) },
      quarters,
    };
  }, []);

  // Edit Worklog Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedLogForEdit, setSelectedLogForEdit] = useState<WorklogEntry | null>(null);

  const handleOpenEditModal = (log: WorklogEntry) => {
    setSelectedLogForEdit(log);
    setIsEditModalOpen(true);
  };

  // View Worklog Modal State
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedLogForView, setSelectedLogForView] = useState<WorklogEntry | null>(null);

  const handleOpenViewModal = (log: WorklogEntry) => {
    setSelectedLogForView(log);
    setIsViewModalOpen(true);
  };

  const loadData = useCallback(async () => {
    const queryParams = new URLSearchParams(window.location.search);
    const token = queryParams.get('share');

    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) {
      if (token) {
        // Bypass redirect for public shared view
        return;
      }
      navigate('/login');
      return;
    }
    const session = JSON.parse(sessionStr);
    setSessionUser(session);

    let targetWorkspaceId = selectedWorkspaceId;
    if (!targetWorkspaceId && session.activeWorkspaceId) {
      targetWorkspaceId = session.activeWorkspaceId;
      setSelectedWorkspaceId(targetWorkspaceId);
    }

    try {
      setIsLoading(true);
      
      // 1. Fetch Users List filtered by active workspace
      let userQuery = supabase.from('users').select('*');
      if (targetWorkspaceId) {
        userQuery = userQuery.eq('active_workspace_id', targetWorkspaceId);
      }
      const { data: usersData, error: usersErr } = await userQuery.order('full_name', { ascending: true });

      if (usersErr) throw usersErr;
      setUsersList(usersData || []);

      // 1b. Fetch workspace project types for Activity Type filter
      if (targetWorkspaceId) {
        const { data: typesData } = await supabase
          .from('tb_master_project_type')
          .select('type_name')
          .eq('workspace_id', targetWorkspaceId)
          .order('type_name');
        if (typesData && typesData.length > 0) {
          setWorkspaceProjectTypes(typesData.map((t: any) => t.type_name));
        } else {
          // Fallback for workspaces without custom types
          setWorkspaceProjectTypes(['Project', 'Upgrade', 'Support MA', 'Support Go-Live', 'Management']);
        }
      }
      if (usersData && usersData.length > 0) {
        // Pre-select current logged in user for Individual Analytics
        setSelectedUser(prev => {
          if (prev && usersData.some((u: any) => u.id === prev)) return prev;
          const matchingUser = usersData.find((u: any) => u.id === session.id);
          return matchingUser ? matchingUser.id : usersData[0].id;
        });
      }

      await ensureValidSupabaseSession();
      // 2. Fetch All Worklogs in the Database within date range using pagination
      let fetchedLogs: any[] = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        let query = supabase
          .from('col_worklog')
          .select('*')
          .order('work_date', { ascending: false })
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (targetWorkspaceId) {
          query = query.eq('workspace_id', targetWorkspaceId);
        }

        // Fetch the envelope of all selected periods; applyFilters then keeps
        // exactly the union client-side.
        const dateRanges = resolveDateRanges(dateFilters, dateBoundaries, customStart, customEnd);
        if (dateRanges) {
          const starts = dateRanges.map((r) => r.start);
          const ends = dateRanges.map((r) => r.end);
          const from = starts.some((s) => s === null) ? null : (starts as string[]).reduce((a, b) => (a < b ? a : b));
          const to = ends.some((e) => e === null) ? null : (ends as string[]).reduce((a, b) => (a > b ? a : b));
          if (from) query = query.gte('work_date', from);
          if (to) query = query.lte('work_date', to);
        }

        const { data: logsData, error: logsErr } = await query;
        if (logsErr) throw logsErr;

        if (!logsData || logsData.length === 0) {
          hasMore = false;
        } else {
          fetchedLogs = [...fetchedLogs, ...logsData];
          if (logsData.length < pageSize) {
            hasMore = false;
          } else {
            page++;
          }
        }
      }
      
      const mappedLogs = fetchedLogs.map((item: any) => ({
        ...item,
        total_hours: parseFloat(item.total_hours)
      }));

      setAllEntries(mappedLogs);

    } catch (err: any) {
      console.error('Error fetching dashboard reports data:', err);
      showToast('Error loading reports data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [navigate, showToast, dateFilters, customStart, customEnd, dateBoundaries, selectedWorkspaceId]);

  // Load list of viewable workspaces (own + granted)
  useEffect(() => {
    if (!sessionUser) return;
    if (sessionUser.role === 'admin') {
      supabase.from('workspaces').select('id, workspace_name, invite_code').order('workspace_name').then(({ data }) => {
        if (data) setWorkspacesList(data);
      });
    } else {
      const ownWs = sessionUser.activeWorkspaceId ? {
        id: sessionUser.activeWorkspaceId,
        workspace_name: sessionUser.workspaceName || 'My Workspace',
        invite_code: sessionUser.workspaceInviteCode || ''
      } : null;

      const grantedWs = (grants || [])
        .filter(g => g.grant_role === 'analyst' || g.grant_role === 'manager')
        .map(g => ({
          id: g.workspace_id,
          workspace_name: g.workspace_name || 'Granted Workspace',
          invite_code: g.invite_code || ''
        }));

      const list = [];
      if (ownWs) list.push(ownWs);
      list.push(...grantedWs);
      
      // Deduplicate by ID
      const uniqueList = list.filter((item, index, self) =>
        index === self.findIndex((t) => t.id === item.id)
      );

      setWorkspacesList(uniqueList);
    }
  }, [sessionUser, grants]);

  // Fetch all required data on component load
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [dateFilters, customStart, customEnd, typeFilters, personalUserIds, projectSearch]);

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const token = queryParams.get('share');
    if (token) {
      navigate(`/hrbp?share=${token}`);
    }
  }, [navigate]);

  const isOwnUserOnly =
    personalUserIds === null ||
    (personalUserIds.length === 1 && sessionUser?.id === personalUserIds[0]);
  const hasActiveFilters =
    projectSearch.trim() !== '' ||
    !(dateFilters.length === 1 && dateFilters[0] === 'this-month') ||
    customStart !== '' ||
    customEnd !== '' ||
    typeFilters.length > 0 ||
    !isOwnUserOnly;

  // Back to the page defaults: this month, every type, just the signed-in user.
  const handleResetFilters = () => {
    setProjectSearch('');
    setDateFilters(['this-month']);
    setCustomStart('');
    setCustomEnd('');
    setTypeFilters([]);
    setPersonalUserIds(null);
  };

  // "All Time" is exclusive: picking it clears the other periods, and picking any other
  // period drops it. An empty selection also means no date limit.
  const handleDateFiltersChange = (values: string[]) => {
    const next = values as DateFilter[];
    if (next.includes('all-time') && !dateFilters.includes('all-time')) {
      setDateFilters(['all-time']);
    } else {
      setDateFilters(next.filter((v) => v !== 'all-time'));
    }
  };

  // General filter logic used across logs / graphs
  const applyFilters = (entriesToFilter: WorklogEntry[]) => {
    return entriesToFilter.filter((e) => {
      // 1. Date filter
      const dateRanges = resolveDateRanges(dateFilters, dateBoundaries, customStart, customEnd);
      if (dateRanges) {
        const inAnyRange = dateRanges.some(
          (r) => (!r.start || e.work_date >= r.start) && (!r.end || e.work_date <= r.end)
        );
        if (!inAnyRange) return false;
      }

      // 2. Project Type filter — exact match against any selected workspace type
      if (typeFilters.length > 0) {
        if (!typeFilters.includes(e.project_type)) return false;
      }

      // 3. Project Name Search
      if (projectSearch.trim()) {
        if (!e.project_name.toLowerCase().includes(projectSearch.toLowerCase())) return false;
      }

      return true;
    });
  };

  // Memoized lists of logs based on filters
  const personalEntries = useMemo(() => {
    if (!sessionUser) return [];
    // Empty selection = everyone; null (untouched) = the signed-in user only.
    const targetIds = personalUserIds ?? [sessionUser.id];
    if (targetIds.length === 0) {
      return allEntries;
    }
    return allEntries.filter(log => targetIds.includes(log.user_id));
  }, [allEntries, sessionUser, personalUserIds]);

  const filteredPersonalEntries = useMemo(() => {
    return applyFilters(personalEntries);
  }, [personalEntries, dateFilters, customStart, customEnd, typeFilters, projectSearch]);

  const filteredAllEntries = useMemo(() => {
    return applyFilters(allEntries);
  }, [allEntries, dateFilters, customStart, customEnd, typeFilters, projectSearch]);

  // User map helper for Project Summary
  const userMap = useMemo(() => {
    const map = new Map<string, UserProfile>();
    usersList.forEach(u => map.set(u.id, u));
    return map;
  }, [usersList]);

  // Project Summary Filtered Entries
  const filteredProjectSummaryEntries = useMemo(() => {
    return allEntries.filter(entry => {
      // 1. User Filter
      if (projSummaryUser !== 'all' && entry.user_id !== projSummaryUser) {
        return false;
      }
      // 2. Project Filter
      if (projSummaryProject !== 'all' && (entry.project_name || '') !== projSummaryProject) {
        return false;
      }
      // 3. Module Filter
      if (projSummaryModule !== 'all') {
        const mod = entry.module || '-';
        if (mod !== projSummaryModule) return false;
      }
      // 4. Free-text Search Filter
      if (projSummarySearch.trim()) {
        const q = projSummarySearch.toLowerCase().trim();
        const userName = (userMap.get(entry.user_id)?.full_name || '').toLowerCase();
        const proj = (entry.project_name || '').toLowerCase();
        const mod = (entry.module || '').toLowerCase();
        const act = (entry.action_name || '').toLowerCase();
        const desc = (entry.description || '').toLowerCase();
        if (!userName.includes(q) && !proj.includes(q) && !mod.includes(q) && !act.includes(q) && !desc.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [allEntries, projSummaryUser, projSummaryProject, projSummaryModule, projSummarySearch, userMap]);

  // Project options for dropdown
  const projSummaryProjectOptions = useMemo(() => {
    const set = new Set<string>();
    allEntries.forEach(e => {
      if (e.project_name) set.add(e.project_name);
    });
    return Array.from(set).sort();
  }, [allEntries]);

  // Module options for dropdown
  const projSummaryModuleOptions = useMemo(() => {
    const set = new Set<string>();
    allEntries.forEach(e => {
      if (projSummaryProject === 'all' || e.project_name === projSummaryProject) {
        set.add(e.module || '-');
      }
    });
    return Array.from(set).sort();
  }, [allEntries, projSummaryProject]);

  // KPI Metrics for Project Summary
  const projSummaryMetrics = useMemo(() => {
    let totalHours = 0;
    const uniqueDates = new Set<string>();
    const uniqueProjects = new Set<string>();
    const uniqueUsers = new Set<string>();

    filteredProjectSummaryEntries.forEach(e => {
      totalHours += (e.total_hours || 0);
      if (e.work_date) uniqueDates.add(e.work_date);
      if (e.project_name) uniqueProjects.add(e.project_name);
      if (e.user_id) uniqueUsers.add(e.user_id);
    });

    const manDays = Number((totalHours / 8.0).toFixed(2));
    const calendarDays = uniqueDates.size;

    return {
      totalHours: Number(totalHours.toFixed(1)),
      manDays,
      calendarDays,
      projectCount: uniqueProjects.size,
      contributorCount: uniqueUsers.size,
    };
  }, [filteredProjectSummaryEntries]);

  // Grouped structure for Tree Accordion View
  const projSummaryGroupedData = useMemo(() => {
    const projectMap = new Map<string, {
      projectName: string;
      holding: string;
      departmentOperator: string;
      projectType: string;
      totalHours: number;
      dates: Set<string>;
      moduleMap: Map<string, {
        moduleName: string;
        totalHours: number;
        dates: Set<string>;
        leafMap: Map<string, {
          userName: string;
          userRole: string;
          actionName: string;
          totalHours: number;
          manDays: number;
          uniqueDatesCount: number;
          holding: string;
          departmentOperator: string;
          projectType: string;
          dates: Set<string>;
        }>;
      }>;
    }>();

    filteredProjectSummaryEntries.forEach(entry => {
      const pName = entry.project_name || 'Unassigned Project';
      const mName = entry.module || '-';
      const userObj = userMap.get(entry.user_id);
      const userName = userObj ? (userObj.nickname ? `${userObj.full_name} (${userObj.nickname})` : userObj.full_name) : 'Unknown User';
      const leafKey = `${entry.action_name}||${entry.user_id}`;

      if (!projectMap.has(pName)) {
        projectMap.set(pName, {
          projectName: pName,
          holding: entry.holding || '-',
          departmentOperator: entry.department_operator || '-',
          projectType: entry.project_type || '-',
          totalHours: 0,
          dates: new Set(),
          moduleMap: new Map()
        });
      }

      const pGroup = projectMap.get(pName)!;
      pGroup.totalHours += (entry.total_hours || 0);
      if (entry.work_date) pGroup.dates.add(entry.work_date);
      if (entry.holding) pGroup.holding = entry.holding;
      if (entry.department_operator) pGroup.departmentOperator = entry.department_operator;
      if (entry.project_type) pGroup.projectType = entry.project_type;

      if (!pGroup.moduleMap.has(mName)) {
        pGroup.moduleMap.set(mName, {
          moduleName: mName,
          totalHours: 0,
          dates: new Set(),
          leafMap: new Map()
        });
      }

      const mGroup = pGroup.moduleMap.get(mName)!;
      mGroup.totalHours += (entry.total_hours || 0);
      if (entry.work_date) mGroup.dates.add(entry.work_date);

      if (!mGroup.leafMap.has(leafKey)) {
        mGroup.leafMap.set(leafKey, {
          userName,
          userRole: userObj?.position || userObj?.role || 'Team Member',
          actionName: entry.action_name || '-',
          totalHours: 0,
          manDays: 0,
          uniqueDatesCount: 0,
          holding: entry.holding || '-',
          departmentOperator: entry.department_operator || '-',
          projectType: entry.project_type || '-',
          dates: new Set()
        });
      }

      const leaf = mGroup.leafMap.get(leafKey)!;
      leaf.totalHours += (entry.total_hours || 0);
      if (entry.work_date) leaf.dates.add(entry.work_date);
    });

    return Array.from(projectMap.values()).map(p => ({
      projectName: p.projectName,
      holding: p.holding,
      departmentOperator: p.departmentOperator,
      projectType: p.projectType,
      totalHours: Number(p.totalHours.toFixed(1)),
      manDays: Number((p.totalHours / 8.0).toFixed(2)),
      uniqueDatesCount: p.dates.size,
      modules: Array.from(p.moduleMap.values()).map(m => ({
        moduleName: m.moduleName,
        totalHours: Number(m.totalHours.toFixed(1)),
        manDays: Number((m.totalHours / 8.0).toFixed(2)),
        uniqueDatesCount: m.dates.size,
        items: Array.from(m.leafMap.values()).map(l => ({
          userName: l.userName,
          userRole: l.userRole,
          actionName: l.actionName,
          totalHours: Number(l.totalHours.toFixed(1)),
          manDays: Number((l.totalHours / 8.0).toFixed(2)),
          uniqueDatesCount: l.dates.size,
          holding: l.holding,
          departmentOperator: l.departmentOperator,
          projectType: l.projectType
        })).sort((a, b) => b.totalHours - a.totalHours)
      })).sort((a, b) => b.totalHours - a.totalHours)
    })).sort((a, b) => b.totalHours - a.totalHours);
  }, [filteredProjectSummaryEntries, userMap]);

  // CSV Export handler for Project Summary
  const exportProjectSummaryToCSV = useCallback(() => {
    if (filteredProjectSummaryEntries.length === 0) {
      showToast('ไม่มีข้อมูลสำหรับ Export', 'warning');
      return;
    }

    const headers = [
      'Holding BU',
      'Role Operator',
      'Project Type',
      'Project Name',
      'Module',
      'Action Name',
      'User (ทีมเราที่ Stamp Log)',
      'Hour total (hrs)',
      'Day total (Man-Days @ 8h)',
      'Calendar Days'
    ];

    const rows: string[][] = [];

    projSummaryGroupedData.forEach(proj => {
      proj.modules.forEach(mod => {
        mod.items.forEach(item => {
          rows.push([
            `"${(item.holding || '').replace(/"/g, '""')}"`,
            `"${(item.departmentOperator || '').replace(/"/g, '""')}"`,
            `"${(item.projectType || '').replace(/"/g, '""')}"`,
            `"${(proj.projectName || '').replace(/"/g, '""')}"`,
            `"${(mod.moduleName || '').replace(/"/g, '""')}"`,
            `"${(item.actionName || '').replace(/"/g, '""')}"`,
            `"${(item.userName || '').replace(/"/g, '""')}"`,
            item.totalHours.toString(),
            item.manDays.toString(),
            item.uniqueDatesCount.toString()
          ]);
        });
      });
    });

    rows.push([]);
    rows.push([
      '"SUMMARY TOTAL"',
      '""',
      '""',
      `"Total Projects: ${projSummaryMetrics.projectCount}"`,
      '""',
      '""',
      `"Total Contributors: ${projSummaryMetrics.contributorCount}"`,
      projSummaryMetrics.totalHours.toString(),
      projSummaryMetrics.manDays.toString(),
      projSummaryMetrics.calendarDays.toString()
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Project_Summary_Report_${formatDateToYMD(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('ส่งออกรายงาน Project Summary สำเร็จ ✅', 'success');
  }, [filteredProjectSummaryEntries, projSummaryGroupedData, projSummaryMetrics, showToast, formatDateToYMD]);

  // Pagination for Personal logs
  const totalPages = Math.ceil(filteredPersonalEntries.length / entriesPerPage);
  const paginatedPersonalEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * entriesPerPage;
    return filteredPersonalEntries.slice(startIndex, startIndex + entriesPerPage);
  }, [filteredPersonalEntries, currentPage]);

  // Aggregate metrics for personal logs
  const personalTotalHours = useMemo(() => filteredPersonalEntries.reduce((sum, e) => sum + e.total_hours, 0), [filteredPersonalEntries]);
  const personalUniqueProjects = useMemo(() => new Set(filteredPersonalEntries.map((e) => e.project_name)).size, [filteredPersonalEntries]);
  const personalAverageHours = useMemo(() => {
    const uniqueDates = new Set(filteredPersonalEntries.map((e) => e.work_date)).size;
    return uniqueDates > 0 ? (personalTotalHours / uniqueDates) : 0;
  }, [filteredPersonalEntries, personalTotalHours]);

  // Export handlers
  const [isExporting, setIsExporting] = useState(false);
  const handleExport = () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      if (filteredPersonalEntries.length === 0) {
        showToast('No entries found to export.', 'error');
        setIsExporting(false);
        return;
      }

      // Construct CSV text
      const csvHeadersList = [
        'Date',
        'Full Name',
        'Nickname',
        'Holding',
        'Operator Department',
        'Project Type',
        'Project Name',
        'Module',
        'Action Name',
        'Total Hours',
        'Start Time',
        'End Time',
        'OT',
        'Implied OT',
        'BU',
        'Customer Department',
        'Action Channel',
        'Description',
        'Created At'
      ];

      const csvRows = [csvHeadersList.join(',')];

      filteredPersonalEntries.forEach((entry) => {
        const user = usersList.find(u => u.id === entry.user_id);
        const nickname = user ? user.nickname || '' : '';
        const fullName = user ? user.full_name || '' : '';

        const rowValues = [
          entry.work_date || '',
          fullName,
          nickname,
          entry.holding || '',
          entry.department_operator || '',
          entry.project_type || '',
          entry.project_name || '',
          entry.module || '',
          entry.action_name || '',
          entry.total_hours !== undefined ? entry.total_hours.toString() : '0',
          entry.start_time || '',
          entry.end_time || '',
          entry.is_ot ? 'TRUE' : 'FALSE',
          entry.is_implied_ot ? 'TRUE' : 'FALSE',
          entry.bu || '',
          entry.department || '',
          entry.action_channel || '',
          entry.description || '',
          entry.created_at ? new Date(entry.created_at).toLocaleString('th-TH') : ''
        ];

        const escapedValues = rowValues.map(val => {
          const strVal = String(val);
          if (strVal.includes(',') || strVal.includes('"') || strVal.includes('\n') || strVal.includes('\r')) {
            return `"${strVal.replace(/"/g, '""')}"`;
          }
          return strVal;
        });

        csvRows.push(escapedValues.join(','));
      });

      const csvContent = '\uFEFF' + csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      let nameSlug = 'all';
      const exportUserIds = personalUserIds ?? (sessionUser ? [sessionUser.id] : []);
      if (exportUserIds.length === 1) {
        const targetUser = usersList.find(u => u.id === exportUserIds[0]);
        if (targetUser) {
          nameSlug = targetUser.nickname || targetUser.full_name.replace(/\s+/g, '_');
        }
      } else if (exportUserIds.length > 1) {
        nameSlug = `${exportUserIds.length}_users`;
      }

      let dateRangeStr = '';
      const exportRanges = resolveDateRanges(dateFilters, dateBoundaries, customStart, customEnd);
      if (!exportRanges) {
        dateRangeStr = 'all_time';
      } else if (exportRanges.length === 1) {
        dateRangeStr = `${exportRanges[0].start || 'start'}_to_${exportRanges[0].end || 'end'}`;
      } else {
        dateRangeStr = 'multi_period';
      }

      link.setAttribute('href', url);
      link.setAttribute('download', `worklog_${nameSlug}_${dateRangeStr}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Spreadsheet exported successfully!', 'success');
    } catch (err: any) {
      console.error('Export error:', err);
      showToast('Failed to export spreadsheet: ' + err.message, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const getTableType = (pt: string) => {
    if (!pt) return 'Other';
    const normalized = pt.toLowerCase();
    if (normalized.includes('support')) return 'Support';
    if (normalized.includes('management') || normalized.includes('admin')) return 'Management';
    if (normalized.includes('project') || normalized.includes('upgrade')) return 'Project';
    return 'Other';
  };

  const typeColors: Record<string, string> = {
    Project: "text-indigo-400 bg-indigo-400/10 border-indigo-400/20",
    Support: "text-emerald-400 bg-emerald-400/10 border-emerald-400/20",
    Management: "text-amber-400 bg-amber-400/10 border-amber-400/20",
    Other: "text-theme-text-secondary bg-slate-400/10 border-slate-400/20"
  };

  const toggleRow = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // --- MANAGEMENT OVERVIEW TAB MEMOS & DATA ---
  const overviewData = useMemo(() => {
    // Left Group: IMP ONLY
    const impEntries = filteredAllEntries.filter(
      e => e.department_operator === 'IMP'
    );
    // Right Group: IT ONLY
    const itEntries = filteredAllEntries.filter(
      e => e.department_operator === 'IT'
    );

    const getGroupMetrics = (entries: WorklogEntry[]) => {
      const totalH = entries.reduce((s, e) => s + e.total_hours, 0);
      const otH = entries.filter(e => e.is_ot || e.is_implied_ot).reduce((s, e) => s + e.total_hours, 0);
      const uniqueUsers = new Set(entries.map(e => e.user_id)).size;
      return { totalHours: totalH, otHours: otH, usersCount: uniqueUsers };
    };

    const getGroupProjects = (entries: WorklogEntry[]) => {
      const projMap: Record<string, number> = {};
      entries.forEach(e => {
        projMap[e.project_name] = (projMap[e.project_name] || 0) + e.total_hours;
      });
      const total = entries.reduce((s, e) => s + e.total_hours, 0) || 1;
      return Object.entries(projMap)
        .map(([name, hours]) => ({
          name: name.length > 25 ? name.substring(0, 25) + '...' : name,
          hours: parseFloat(hours.toFixed(1)),
          percentage: parseFloat(((hours / total) * 100).toFixed(1))
        }))
        .sort((a, b) => b.hours - a.hours)
        .slice(0, 6);
    };

    const impMetrics = getGroupMetrics(impEntries);
    const impProjects = getGroupProjects(impEntries);

    const itMetrics = getGroupMetrics(itEntries);
    const itProjects = getGroupProjects(itEntries);

    // --- IMP Distributions ---
    const impBuMap: Record<string, number> = {};
    impEntries.forEach(e => {
      const bu = (e.bu || 'Unassigned').trim();
      impBuMap[bu] = (impBuMap[bu] || 0) + e.total_hours;
    });
    const impTotalHours = impEntries.reduce((s, e) => s + e.total_hours, 0) || 1;
    const impBuBreakdown = Object.entries(impBuMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: parseFloat(((hours / impTotalHours) * 100).toFixed(1))
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    const impDeptMap: Record<string, number> = {};
    impEntries.forEach(e => {
      let deptName = (e.department || '').trim();
      if (!deptName) {
        const user = usersList.find(u => u.id === e.user_id);
        deptName = (user?.department || 'Unassigned').trim();
      }
      impDeptMap[deptName] = (impDeptMap[deptName] || 0) + e.total_hours;
    });
    const impDeptBreakdown = Object.entries(impDeptMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: parseFloat(((hours / impTotalHours) * 100).toFixed(1))
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    // --- IT Distributions ---
    const itBuMap: Record<string, number> = {};
    itEntries.forEach(e => {
      const bu = (e.bu || 'Unassigned').trim();
      itBuMap[bu] = (itBuMap[bu] || 0) + e.total_hours;
    });
    const itTotalHours = itEntries.reduce((s, e) => s + e.total_hours, 0) || 1;
    const itBuBreakdown = Object.entries(itBuMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: parseFloat(((hours / itTotalHours) * 100).toFixed(1))
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    const itDeptMap: Record<string, number> = {};
    itEntries.forEach(e => {
      let deptName = (e.department || '').trim();
      if (!deptName) {
        const user = usersList.find(u => u.id === e.user_id);
        deptName = (user?.department || 'Unassigned').trim();
      }
      itDeptMap[deptName] = (itDeptMap[deptName] || 0) + e.total_hours;
    });
    const itDeptBreakdown = Object.entries(itDeptMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: parseFloat(((hours / itTotalHours) * 100).toFixed(1))
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    // Helper to format date string to MM-DD
    const formatToMMDD = (dateStr: string) => {
      if (!dateStr) return '';
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts.length >= 3) {
          return `${parts[1]}-${parts[2]}`;
        }
        return dateStr;
      }
      if (dateStr.includes('/')) {
        const parts = dateStr.split('/');
        if (parts.length >= 3) {
          const d = parts[0].padStart(2, '0');
          const m = parts[1].padStart(2, '0');
          return `${m}-${d}`;
        }
      }
      return dateStr;
    };

    // IMP Trend: Grouped by Date, splitting Normal and OT
    const impTrendMap: Record<string, { date: string; Normal: number; OT: number }> = {};
    impEntries.forEach(log => {
      const dateStr = log.work_date;
      if (!impTrendMap[dateStr]) {
        impTrendMap[dateStr] = { date: dateStr, Normal: 0, OT: 0 };
      }
      if (log.is_ot || log.is_implied_ot) {
        impTrendMap[dateStr].OT += log.total_hours;
      } else {
        impTrendMap[dateStr].Normal += log.total_hours;
      }
    });

    const impTrendData = Object.values(impTrendMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({
        date: d.date,
        dateDisplay: formatToMMDD(d.date),
        Normal: parseFloat(d.Normal.toFixed(1)),
        OT: parseFloat(d.OT.toFixed(1))
      }))
      .slice(-20);

    // IT Trend: Grouped by Date, splitting Normal and OT
    const itTrendMap: Record<string, { date: string; Normal: number; OT: number }> = {};
    itEntries.forEach(log => {
      const dateStr = log.work_date;
      if (!itTrendMap[dateStr]) {
        itTrendMap[dateStr] = { date: dateStr, Normal: 0, OT: 0 };
      }
      if (log.is_ot || log.is_implied_ot) {
        itTrendMap[dateStr].OT += log.total_hours;
      } else {
        itTrendMap[dateStr].Normal += log.total_hours;
      }
    });

    const itTrendData = Object.values(itTrendMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({
        date: d.date,
        dateDisplay: formatToMMDD(d.date),
        Normal: parseFloat(d.Normal.toFixed(1)),
        OT: parseFloat(d.OT.toFixed(1))
      }))
      .slice(-20);

    const otUserMap: Record<string, { id: string; name: string; dept: string; otHours: number }> = {};
    filteredAllEntries.forEach(log => {
      if (log.is_ot || log.is_implied_ot) {
        const user = usersList.find(u => u.id === log.user_id);
        const name = user?.full_name || 'Unknown Operator';
        const dept = (user?.department || 'Unassigned').trim();
        if (!otUserMap[log.user_id]) {
          otUserMap[log.user_id] = { id: log.user_id, name, dept, otHours: 0 };
        }
        otUserMap[log.user_id].otHours += log.total_hours;
      }
    });

    const otLeaderboard = Object.values(otUserMap)
      .map(item => ({ ...item, otHours: parseFloat(item.otHours.toFixed(1)) }))
      .sort((a, b) => b.otHours - a.otHours)
      .slice(0, 5);

    return {
      imp: {
        metrics: impMetrics,
        projects: impProjects
      },
      it: {
        metrics: itMetrics,
        projects: itProjects
      },
      impBuBreakdown,
      impDeptBreakdown,
      itBuBreakdown,
      itDeptBreakdown,
      impTrend: impTrendData,
      itTrend: itTrendData,
      otLeaderboard
    };
  }, [filteredAllEntries, usersList]);


  // --- INDIVIDUAL ANALYTICS TAB MEMOS & DATA ---
  const individualData = useMemo(() => {
    if (!selectedUser) return null;
    const user = usersList.find(u => u.id === selectedUser);
    const userLogs = filteredAllEntries.filter(log => log.user_id === selectedUser);
    
    // Date formatting helper
    const formatToMMDD = (dateStr: string) => {
      if (!dateStr) return '';
      if (dateStr.includes('-')) {
        const parts = dateStr.split('-');
        if (parts.length >= 3) {
          return `${parts[1]}-${parts[2]}`;
        }
        return dateStr;
      }
      if (dateStr.includes('/')) {
        const parts = dateStr.split('/');
        if (parts.length >= 3) {
          const d = parts[0].padStart(2, '0');
          const m = parts[1].padStart(2, '0');
          return `${m}-${d}`;
        }
      }
      return dateStr;
    };

    // 1. Group by date and calculate initial Normal / OT hours
    const dailyMap: Record<string, { date: string; dateDisplay: string; Normal: number; OT: number }> = {};
    userLogs.forEach(log => {
      const dateStr = log.work_date;
      if (!dailyMap[dateStr]) {
        dailyMap[dateStr] = { date: dateStr, dateDisplay: formatToMMDD(dateStr), Normal: 0, OT: 0 };
      }
      if (log.is_ot || log.is_implied_ot) {
        dailyMap[dateStr].OT += log.total_hours;
      } else {
        dailyMap[dateStr].Normal += log.total_hours;
      }
    });

    // 2. Adjust: if Normal hours in a day exceed 8 hours, split the excess into OT
    Object.keys(dailyMap).forEach(dateStr => {
      const day = dailyMap[dateStr];
      if (day.Normal > 8) {
        const excess = day.Normal - 8;
        day.Normal = 8;
        day.OT += excess;
      }
    });

    // Extract daily hours data for chart
    const dailyHoursData = Object.values(dailyMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(d => ({
        ...d,
        Normal: parseFloat(d.Normal.toFixed(1)),
        OT: parseFloat(d.OT.toFixed(1))
      }));

    // Calculate adjusted totals from dailyMap
    const totalHours = Object.values(dailyMap).reduce((sum, d) => sum + d.Normal + d.OT, 0);
    const otHours = Object.values(dailyMap).reduce((sum, d) => sum + d.OT, 0);
    const normalHours = Object.values(dailyMap).reduce((sum, d) => sum + d.Normal, 0);

    const otRate = totalHours > 0 ? parseFloat(((otHours / totalHours) * 100).toFixed(1)) : 0;
    const uniqueDatesCount = Object.keys(dailyMap).length;
    const avgHoursPerDay = uniqueDatesCount > 0 ? parseFloat((totalHours / uniqueDatesCount).toFixed(1)) : 0;
    const uniqueProjectsCount = new Set(userLogs.map(e => e.project_name)).size;

    // 2. Work Type Breakdown (Pie Chart)
    const typeBreakdown: Record<string, number> = {};
    userLogs.forEach(log => {
      const type = getTableType(log.project_type);
      typeBreakdown[type] = (typeBreakdown[type] || 0) + log.total_hours;
    });
    const pieData = Object.entries(typeBreakdown).map(([name, value]) => ({
      name,
      value: parseFloat(value.toFixed(1))
    }));

    // 3. Project Effort Breakdown
    const projectEffort: Record<string, number> = {};
    userLogs.forEach(log => {
      projectEffort[log.project_name] = (projectEffort[log.project_name] || 0) + log.total_hours;
    });
    const projectData = Object.entries(projectEffort)
      .map(([name, hours]) => ({ name: name.length > 20 ? name.substring(0, 20) + '...' : name, hours: parseFloat(hours.toFixed(1)) }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 5);

    // 4. Normal vs OT Split Data
    const otSplitData = [
      { name: 'Normal Hours', value: parseFloat(normalHours.toFixed(1)), percentage: totalHours > 0 ? parseFloat(((normalHours / totalHours) * 100).toFixed(1)) : 0 },
      { name: 'Overtime Hours', value: parseFloat(otHours.toFixed(1)), percentage: totalHours > 0 ? parseFloat(((otHours / totalHours) * 100).toFixed(1)) : 0 }
    ];

    // 5. Weekly Trend (8 weeks) vs Team Average
    const weeksList: string[] = [];
    const today = new Date();
    const currentSunday = new Date(today);
    currentSunday.setDate(today.getDate() - today.getDay());
    
    for (let i = 7; i >= 0; i--) {
      const d = new Date(currentSunday);
      d.setDate(currentSunday.getDate() - i * 7);
      weeksList.push(d.toISOString().split('T')[0]);
    }

    const formatDateLabel = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const weeklyTrendData = weeksList.map(weekStr => {
      const weekStartStr = weekStr;
      const weekStart = new Date(weekStr);
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      const weekEndStr = weekEnd.toISOString().split('T')[0];

      const userWeekLogs = userLogs.filter(e => e.work_date >= weekStartStr && e.work_date <= weekEndStr);
      const userWeekHours = userWeekLogs.reduce((sum, e) => sum + e.total_hours, 0);

      const teamWeekLogs = filteredAllEntries.filter(e => e.work_date >= weekStartStr && e.work_date <= weekEndStr);
      const totalWeekHours = teamWeekLogs.reduce((sum, e) => sum + e.total_hours, 0);
      const weekUsers = new Set(teamWeekLogs.map(e => e.user_id)).size || 1;
      const teamAvg = totalWeekHours / weekUsers;

      return {
        label: `${formatDateLabel(weekStartStr)}`,
        User: parseFloat(userWeekHours.toFixed(1)),
        TeamAvg: parseFloat(teamAvg.toFixed(1))
      };
    });

    // 6. Hours by Business Unit (BU)
    const buMap: Record<string, number> = {};
    userLogs.forEach(log => {
      const bu = (log.bu || 'Unassigned').trim();
      buMap[bu] = (buMap[bu] || 0) + log.total_hours;
    });
    const buDistributionData = Object.entries(buMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: totalHours > 0 ? parseFloat(((hours / totalHours) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    // 7. Hours by Customer Dept
    const deptMap: Record<string, number> = {};
    userLogs.forEach(log => {
      const dept = (log.department || 'Unassigned').trim();
      deptMap[dept] = (deptMap[dept] || 0) + log.total_hours;
    });
    const deptDistributionData = Object.entries(deptMap)
      .map(([name, hours]) => ({
        name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: totalHours > 0 ? parseFloat(((hours / totalHours) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    // 8. Top Actions Data
    const actionMap: Record<string, number> = {};
    userLogs.forEach(log => {
      const action = (log.action_name || 'Unspecified Action').trim();
      actionMap[action] = (actionMap[action] || 0) + log.total_hours;
    });
    const topActionsData = Object.entries(actionMap)
      .map(([name, hours]) => ({
        name: name.length > 28 ? name.substring(0, 28) + '...' : name,
        hours: parseFloat(hours.toFixed(1)),
        percentage: totalHours > 0 ? parseFloat(((hours / totalHours) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 8);

    // 9. Monthly Comparison Data (Normal vs OT comparison by month)
    const monthlyMap: Record<string, { month: string; Normal: number; OT: number }> = {};
    Object.values(dailyMap).forEach(day => {
      const monthStr = day.date.substring(0, 7); // YYYY-MM
      if (!monthlyMap[monthStr]) {
        monthlyMap[monthStr] = { month: monthStr, Normal: 0, OT: 0 };
      }
      monthlyMap[monthStr].Normal += day.Normal;
      monthlyMap[monthStr].OT += day.OT;
    });
    const formatMonthLabel = (monthStr: string) => {
      const [year, month] = monthStr.split('-');
      const d = new Date(parseInt(year), parseInt(month) - 1, 1);
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    };
    const monthlyComparisonData = Object.values(monthlyMap)
      .sort((a, b) => a.month.localeCompare(b.month))
      .map(m => {
        const total = m.Normal + m.OT;
        return {
          month: m.month,
          monthLabel: formatMonthLabel(m.month),
          Normal: parseFloat(m.Normal.toFixed(1)),
          OT: parseFloat(m.OT.toFixed(1)),
          NormalPercent: total > 0 ? parseFloat(((m.Normal / total) * 100).toFixed(0)) : 0,
          OTPercent: total > 0 ? parseFloat(((m.OT / total) * 100).toFixed(0)) : 0
        };
      });

    // Gather unique BUs from all logs, sorted by total hours for the Radar Chart
    const buHoursMap: Record<string, number> = {};
    filteredAllEntries.forEach(e => {
      const bu = (e.bu || 'Unassigned').trim();
      buHoursMap[bu] = (buHoursMap[bu] || 0) + e.total_hours;
    });
    const activeBUs = Object.keys(buHoursMap).sort((a, b) => buHoursMap[b] - buHoursMap[a]).slice(0, 6);
    
    const radarData = activeBUs.map(bu => {
      // User's total hours in this BU
      const userBUHours = userLogs.filter(e => (e.bu || 'Unassigned').trim() === bu).reduce((sum, e) => sum + e.total_hours, 0);
      
      // Team average hours in this BU
      const totalBUHours = filteredAllEntries.filter(e => (e.bu || 'Unassigned').trim() === bu).reduce((sum, e) => sum + e.total_hours, 0);
      const totalTeamUsers = new Set(filteredAllEntries.map(e => e.user_id)).size || 1;
      const teamAvg = parseFloat((totalBUHours / totalTeamUsers).toFixed(1));

      return {
        subject: bu,
        User: parseFloat(userBUHours.toFixed(1)),
        TeamAvg: teamAvg
      };
    });

    return {
      user,
      totalHours,
      otHours,
      otRate,
      avgHoursPerDay,
      uniqueProjectsCount,
      totalEntries: userLogs.length,
      pieData,
      projectData,
      radarData,
      otSplitData,
      weeklyTrendData,
      dailyHoursData,
      buDistributionData,
      deptDistributionData,
      topActionsData,
      monthlyComparisonData
    };
  }, [selectedUser, filteredAllEntries, usersList]);

  const manpowerData = useMemo(() => {
    // 1. Department Project Type proportions
    const impEntries = filteredAllEntries.filter(e => e.department_operator === 'IMP');
    const itEntries = filteredAllEntries.filter(e => e.department_operator === 'IT');

    let impProject = 0, impSupport = 0, impManagement = 0, impOther = 0;
    impEntries.forEach(e => {
      const type = getTableType(e.project_type);
      if (type === 'Project') impProject += e.total_hours;
      else if (type === 'Support') impSupport += e.total_hours;
      else if (type === 'Management') impManagement += e.total_hours;
      else impOther += e.total_hours;
    });
    const impTotal = impProject + impSupport + impManagement + impOther || 1;

    let itProject = 0, itSupport = 0, itManagement = 0, itOther = 0;
    itEntries.forEach(e => {
      const type = getTableType(e.project_type);
      if (type === 'Project') itProject += e.total_hours;
      else if (type === 'Support') itSupport += e.total_hours;
      else if (type === 'Management') itManagement += e.total_hours;
      else itOther += e.total_hours;
    });
    const itTotal = itProject + itSupport + itManagement + itOther || 1;

    const deptProportion = [
      {
        department: 'IMP Group',
        Project: parseFloat(impProject.toFixed(1)),
        Support: parseFloat(impSupport.toFixed(1)),
        Management: parseFloat(impManagement.toFixed(1)),
        Other: parseFloat(impOther.toFixed(1)),
        ProjectPercent: parseFloat(((impProject / impTotal) * 100).toFixed(1)),
        SupportPercent: parseFloat(((impSupport / impTotal) * 100).toFixed(1)),
        ManagementPercent: parseFloat(((impManagement / impTotal) * 100).toFixed(1)),
        OtherPercent: parseFloat(((impOther / impTotal) * 100).toFixed(1)),
      },
      {
        department: 'IT Group',
        Project: parseFloat(itProject.toFixed(1)),
        Support: parseFloat(itSupport.toFixed(1)),
        Management: parseFloat(itManagement.toFixed(1)),
        Other: parseFloat(itOther.toFixed(1)),
        ProjectPercent: parseFloat(((itProject / itTotal) * 100).toFixed(1)),
        SupportPercent: parseFloat(((itSupport / itTotal) * 100).toFixed(1)),
        ManagementPercent: parseFloat(((itManagement / itTotal) * 100).toFixed(1)),
        OtherPercent: parseFloat(((itOther / itTotal) * 100).toFixed(1)),
      }
    ];

    // 2. Teammate comparison
    const actionTotalMap: Record<string, number> = {};
    const buTotalMap: Record<string, number> = {};
    
    filteredAllEntries.forEach(log => {
      const action = (log.action_name || 'Unspecified').trim();
      const bu = (log.bu || 'Unassigned').trim();
      actionTotalMap[action] = (actionTotalMap[action] || 0) + log.total_hours;
      buTotalMap[bu] = (buTotalMap[bu] || 0) + log.total_hours;
    });

    const topActions = Object.entries(actionTotalMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(e => e[0]);

    const topBUs = Object.entries(buTotalMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(e => e[0]);

    const usersMap: Record<string, {
      userId: string;
      name: string;
      displayName: string;
      department: string;
      totalHours: number;
      projectTypes: Record<string, number>;
      actions: Record<string, number>;
      bus: Record<string, number>;
    }> = {};

    filteredAllEntries.forEach(log => {
      const userId = log.user_id;
      if (!usersMap[userId]) {
        const user = usersList.find(u => u.id === userId);
        const name = user?.full_name || 'Unknown User';
        const nickname = user?.nickname ? ` (${user.nickname})` : '';
        const dept = log.department_operator || user?.department || 'Unassigned';
        usersMap[userId] = {
          userId,
          name,
          displayName: `${name}${nickname}`,
          department: dept,
          totalHours: 0,
          projectTypes: { Project: 0, Support: 0, Management: 0, Other: 0 },
          actions: {},
          bus: {}
        };
      }

      const userBucket = usersMap[userId];
      userBucket.totalHours += log.total_hours;

      // project types
      const type = getTableType(log.project_type);
      userBucket.projectTypes[type] = (userBucket.projectTypes[type] || 0) + log.total_hours;

      // actions
      const action = (log.action_name || 'Unspecified').trim();
      if (topActions.includes(action)) {
        userBucket.actions[action] = (userBucket.actions[action] || 0) + log.total_hours;
      } else {
        userBucket.actions['Other Actions'] = (userBucket.actions['Other Actions'] || 0) + log.total_hours;
      }

      // BUs
      const bu = (log.bu || 'Unassigned').trim();
      if (topBUs.includes(bu)) {
        userBucket.bus[bu] = (userBucket.bus[bu] || 0) + log.total_hours;
      } else {
        userBucket.bus['Other BUs'] = (userBucket.bus['Other BUs'] || 0) + log.total_hours;
      }
    });

    const teammates = Object.values(usersMap)
      .map(t => {
        const projectTypes: Record<string, number> = {
          Project: parseFloat((t.projectTypes.Project || 0).toFixed(1)),
          Support: parseFloat((t.projectTypes.Support || 0).toFixed(1)),
          Management: parseFloat((t.projectTypes.Management || 0).toFixed(1)),
          Other: parseFloat((t.projectTypes.Other || 0).toFixed(1))
        };

        const actions: Record<string, number> = {};
        topActions.forEach(act => { actions[act] = 0; });
        actions['Other Actions'] = 0;
        Object.entries(t.actions).forEach(([k, v]) => {
          actions[k] = parseFloat(v.toFixed(1));
        });

        const bus: Record<string, number> = {};
        topBUs.forEach(bu => { bus[bu] = 0; });
        bus['Other BUs'] = 0;
        Object.entries(t.bus).forEach(([k, v]) => {
          bus[k] = parseFloat(v.toFixed(1));
        });

        return {
          ...t,
          totalHours: parseFloat(t.totalHours.toFixed(1)),
          projectTypes,
          actions,
          bus
        };
      })
      .sort((a, b) => b.totalHours - a.totalHours);

    return {
      deptProportion,
      topActions,
      topBUs,
      teammates
    };
  }, [filteredAllEntries, usersList]);

  // Color arrays for Pie cells
  const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];
  const GRADIENT_LIST = [
    'from-indigo-500 to-indigo-600 shadow-indigo-500/20',
    'from-emerald-500 to-teal-500 shadow-emerald-500/20',
    'from-amber-500 to-orange-500 shadow-amber-500/20',
    'from-rose-500 to-pink-500 shadow-rose-500/20',
    'from-cyan-500 to-blue-500 shadow-cyan-500/20',
    'from-purple-500 to-fuchsia-500 shadow-purple-500/20',
    'from-teal-500 to-cyan-500 shadow-teal-500/20',
    'from-violet-500 to-indigo-500 shadow-violet-500/20'
  ];

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-extrabold text-theme-text tracking-tight theme-heading-gradient">
              Performance & Work Reports
            </h1>
            <p className="text-sm text-theme-text-secondary mt-1.5 leading-relaxed">
              Explore aggregate organizational statistics, comparative team analytics, and personal logging sheets.
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {workspacesList.length > 1 && (
              <WorkspaceSwitcher
                workspacesList={workspacesList}
                selectedWorkspaceId={selectedWorkspaceId}
                onSelect={setSelectedWorkspaceId}
              />
            )}

            {activeTab === 'personal' && (
              <button 
                onClick={handleExport}
                disabled={isExporting}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 disabled:from-slate-800 disabled:to-slate-900 disabled:text-slate-500 text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md active:scale-95 text-xs uppercase tracking-wider h-[38px]"
              >
                <FileSpreadsheet size={15} />
                <span>{isExporting ? 'Exporting...' : 'Export Spreadsheet'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Zone Selector (Tabs) */}
        <div className="flex flex-wrap bg-theme-surface-tertiary/60 p-1 border border-theme-border/50 rounded-2xl max-w-4xl shadow-inner gap-1 sm:gap-0">
          <button
            onClick={() => setActiveTab('project_summary')}
            className={cn(
              "flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all",
              activeTab === 'project_summary'
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 border border-indigo-400/20"
                : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary/40"
            )}
          >
            <FolderKanban size={15} />
            Project Summary
          </button>

          <button
            onClick={() => setActiveTab('personal')}
            className={cn(
              "flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all",
              activeTab === 'personal'
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 border border-indigo-400/20"
                : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary/40"
            )}
          >
            <FileSpreadsheet size={15} />
            My Work Logs
          </button>
          
          <button
            onClick={() => setActiveTab('overview')}
            className={cn(
              "flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all",
              activeTab === 'overview'
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 border border-indigo-400/20"
                : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary/40"
            )}
          >
            <Users size={15} />
            Management Overview
          </button>
          
          <button
            onClick={() => setActiveTab('individual')}
            className={cn(
              "flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all",
              activeTab === 'individual'
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 border border-indigo-400/20"
                : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary/40"
            )}
          >
            <UserIcon size={15} />
            Individual Analytics
          </button>

          <button
            onClick={() => setActiveTab('manpower')}
            className={cn(
              "flex-1 min-w-[120px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all",
              activeTab === 'manpower'
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 border border-indigo-400/20"
                : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary/40"
            )}
          >
            <Layers size={15} />
            Manpower Planning
          </button>
        </div>

        {/* Shared Filters Toolbar */}
        <div className="relative z-20 bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-6 shadow-xl grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {/* Project Name Search (Disabled on Overview) */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-2">Project Name</label>
            <div className="relative">
              <input 
                type="text" 
                value={projectSearch}
                onChange={(e) => setProjectSearch(e.target.value)}
                placeholder="Search projects..."
                className="w-full bg-theme-surface-secondary border border-theme-border rounded-xl py-2.5 pl-10 pr-4 text-theme-text placeholder:text-theme-text-muted focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all text-xs font-semibold"
              />
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-theme-text-muted pointer-events-none" />
            </div>
          </div>

          {/* Date range filter (multi-select: pick several periods, e.g. Q1 + Q3) */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-2">Date Range</label>
            <MultiSelectFilter
              className="w-full"
              label="Date Range"
              defaultAllLabel="All Time"
              alwaysShowSearch
              options={[
                { value: 'this-week', label: 'This Week' },
                { value: 'this-month', label: 'This Month' },
                { value: 'q1', label: `Q1 ${new Date().getFullYear()} (Jan – Mar)` },
                { value: 'q2', label: `Q2 ${new Date().getFullYear()} (Apr – Jun)` },
                { value: 'q3', label: `Q3 ${new Date().getFullYear()} (Jul – Sep)` },
                { value: 'q4', label: `Q4 ${new Date().getFullYear()} (Oct – Dec)` },
                { value: 'all-time', label: 'All Time' },
                { value: 'custom', label: 'Custom Range' },
              ]}
              selectedValues={dateFilters}
              onChange={handleDateFiltersChange}
            />
          </div>

          {/* Type filter */}
          <div className="flex flex-col">
            <label className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-2">Activity Type</label>
            <MultiSelectFilter
              className="w-full"
              label="Activity Type"
              defaultAllLabel="All Types"
              alwaysShowSearch
              options={workspaceProjectTypes.map((typeName) => ({ value: typeName, label: typeName }))}
              selectedValues={typeFilters}
              onChange={setTypeFilters}
            />
          </div>

          {/* User Filter */}
          {activeTab === 'personal' && (
            <div className="flex flex-col">
              <label className="text-xs font-bold text-indigo-400/80 uppercase tracking-widest mb-2 flex items-center gap-1">
                ผู้ใช้งาน / Target User
              </label>
              <MultiSelectFilter
                className="w-full"
                label="Target User"
                defaultAllLabel="ทั้งหมด / Everyone"
                alwaysShowSearch
                options={usersList.map((u) => ({
                  value: u.id,
                  label: `${u.full_name}${u.nickname ? ` (${u.nickname})` : ''}`,
                }))}
                selectedValues={personalUserIds ?? (sessionUser ? [sessionUser.id] : [])}
                onChange={setPersonalUserIds}
              />
            </div>
          )}

          {/* Custom Date inputs */}
          {dateFilters.includes('custom') ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-1">Start</label>
                <input 
                  type="date" 
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="bg-theme-surface-secondary border border-theme-border rounded-lg py-1.5 px-2 text-[10px] text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
              </div>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-theme-text-secondary uppercase tracking-wider mb-1">End</label>
                <input 
                  type="date" 
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="bg-theme-surface-secondary border border-theme-border rounded-lg py-1.5 px-2 text-[10px] text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                />
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-end">
              <span className="text-[10px] text-theme-text-muted font-bold font-mono pb-2 text-center md:text-left">
                Found {activeTab === 'personal' ? filteredPersonalEntries.length : filteredAllEntries.length} entries matching criteria
              </span>
            </div>
          )}

          {/* Reset filters */}
          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-4 text-xs font-bold transition-all',
                hasActiveFilters
                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 cursor-pointer'
                  : 'border-theme-border bg-theme-surface-secondary text-theme-text-muted opacity-60 cursor-not-allowed'
              )}
            >
              <RotateCcw size={13} />
              Reset Filters
            </button>
          </div>
        </div>


        {/* ======================================================== */}
        {/* TAB 0: PROJECT SUMMARY REPORT (MANAGEMENT VIEW) */}
        {/* ======================================================== */}
        {activeTab === 'project_summary' && (
          <div className="space-y-6">
            {/* Header & Controls Toolbar */}
            <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                  <FolderKanban size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-theme-text flex items-center gap-2">
                    Project Summary Report
                  </h2>
                  <p className="text-xs text-theme-text-secondary">
                    รายงานสรุปภาพรวมโครงการ ชั่วโมงทำงาน และ Man-Days ตามมิติต่างๆ
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-3">
                {/* View Mode Toggle: Grouped vs Flat */}
                <div className="flex bg-theme-surface-secondary/80 p-1 rounded-xl border border-theme-border/50 text-xs font-semibold">
                  <button
                    onClick={() => setProjSummaryViewMode('grouped')}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all",
                      projSummaryViewMode === 'grouped'
                        ? "bg-indigo-500 text-white shadow-sm font-bold"
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                  >
                    <Layers size={14} />
                    Grouped Tree
                  </button>
                  <button
                    onClick={() => setProjSummaryViewMode('flat')}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all",
                      projSummaryViewMode === 'flat'
                        ? "bg-indigo-500 text-white shadow-sm font-bold"
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                  >
                    <Table size={14} />
                    Flat Table
                  </button>
                </div>

                {/* Day Mode Toggle */}
                <div className="flex bg-theme-surface-secondary/80 p-1 rounded-xl border border-theme-border/50 text-xs font-semibold">
                  <button
                    onClick={() => setProjSummaryDayMode('mandays')}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg transition-all",
                      projSummaryDayMode === 'mandays'
                        ? "bg-indigo-500/20 text-indigo-400 font-bold border border-indigo-500/30"
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                    title="Man-Days = Hours / 8.0"
                  >
                    Man-Days (8h)
                  </button>
                  <button
                    onClick={() => setProjSummaryDayMode('calendardays')}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg transition-all",
                      projSummaryDayMode === 'calendardays'
                        ? "bg-indigo-500/20 text-indigo-400 font-bold border border-indigo-500/30"
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                    title="Unique Calendar Days"
                  >
                    Calendar Days
                  </button>
                  <button
                    onClick={() => setProjSummaryDayMode('both')}
                    className={cn(
                      "px-2.5 py-1.5 rounded-lg transition-all",
                      projSummaryDayMode === 'both'
                        ? "bg-indigo-500/20 text-indigo-400 font-bold border border-indigo-500/30"
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                  >
                    Both
                  </button>
                </div>

                {/* Export CSV Button */}
                <button
                  onClick={exportProjectSummaryToCSV}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Download size={15} />
                  Export Excel / CSV
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* User Filter */}
              <div>
                <label className="text-[10px] font-bold text-theme-text-secondary uppercase tracking-wider block mb-1.5">
                  User (ทีมเราที่ Stamp Log)
                </label>
                <select
                  value={projSummaryUser}
                  onChange={(e) => setProjSummaryUser(e.target.value)}
                  className="w-full bg-theme-surface-secondary border border-theme-border/50 rounded-xl px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">👥 All Users ({usersList.length})</option>
                  {usersList.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} {u.nickname ? `(${u.nickname})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Project Filter */}
              <div>
                <label className="text-[10px] font-bold text-theme-text-secondary uppercase tracking-wider block mb-1.5">
                  Project
                </label>
                <select
                  value={projSummaryProject}
                  onChange={(e) => {
                    setProjSummaryProject(e.target.value);
                    setProjSummaryModule('all');
                  }}
                  className="w-full bg-theme-surface-secondary border border-theme-border/50 rounded-xl px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">📁 All Projects ({projSummaryProjectOptions.length})</option>
                  {projSummaryProjectOptions.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Module Filter */}
              <div>
                <label className="text-[10px] font-bold text-theme-text-secondary uppercase tracking-wider block mb-1.5">
                  Module
                </label>
                <select
                  value={projSummaryModule}
                  onChange={(e) => setProjSummaryModule(e.target.value)}
                  className="w-full bg-theme-surface-secondary border border-theme-border/50 rounded-xl px-3 py-2 text-xs text-theme-text focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">📦 All Modules ({projSummaryModuleOptions.length})</option>
                  {projSummaryModuleOptions.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Search Box */}
              <div>
                <label className="text-[10px] font-bold text-theme-text-secondary uppercase tracking-wider block mb-1.5">
                  Search
                </label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-secondary" />
                  <input
                    type="text"
                    value={projSummarySearch}
                    onChange={(e) => setProjSummarySearch(e.target.value)}
                    placeholder="Search project, module, user, action..."
                    className="w-full bg-theme-surface-secondary border border-theme-border/50 rounded-xl pl-9 pr-3 py-2 text-xs text-theme-text focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* KPI Cards (4 Cards) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <ReportKpi
                title="Hour Total (hrs)"
                value={`${projSummaryMetrics.totalHours.toLocaleString()} hrs`}
                icon={<Clock className="text-indigo-400" size={20} />}
              />
              <ReportKpi
                title="Day Total (Man-Days @ 8h)"
                value={`${projSummaryMetrics.manDays.toLocaleString()} Days`}
                icon={<Award className="text-emerald-400" size={20} />}
              />
              <ReportKpi
                title="Active Projects"
                value={`${projSummaryMetrics.projectCount} Projects`}
                icon={<FolderKanban className="text-amber-400" size={20} />}
              />
              <ReportKpi
                title="Active Contributors"
                value={`${projSummaryMetrics.contributorCount} Staff`}
                icon={<Users className="text-sky-400" size={20} />}
              />
            </div>

            {/* Main Content Area */}
            {projSummaryGroupedData.length === 0 ? (
              <div className="bg-theme-surface-tertiary/80 border border-theme-border/50 rounded-2xl p-12 text-center">
                <FileSpreadsheet className="mx-auto text-theme-text-secondary mb-3 opacity-40" size={48} />
                <p className="text-theme-text-secondary text-sm font-medium">ไม่พบข้อมูลตามเงื่อนไขที่เลือก</p>
                <p className="text-xs text-theme-text-secondary/70 mt-1">ลองปรับเปลี่ยนตัวกรองวันที่, Project หรือ User เพื่อค้นหาข้อมูลใหม่</p>
              </div>
            ) : projSummaryViewMode === 'grouped' ? (
              /* Grouped Tree Accordion View */
              <div className="space-y-4">
                {projSummaryGroupedData.map((project) => {
                  const isProjectExpanded = expandedProjects[project.projectName] !== false; // default expanded

                  return (
                    <div
                      key={project.projectName}
                      className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl overflow-hidden shadow-lg transition-all"
                    >
                      {/* Project Header Bar */}
                      <div
                        onClick={() => setExpandedProjects(prev => ({ ...prev, [project.projectName]: !isProjectExpanded }))}
                        className="p-4 bg-theme-surface-secondary/60 hover:bg-theme-surface-secondary border-b border-theme-border/40 flex items-center justify-between cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-3">
                          <button className="text-theme-text-secondary hover:text-theme-text p-1">
                            {isProjectExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </button>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-theme-text text-base">
                                📁 {project.projectName}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold">
                                {project.projectType}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-500/10 text-slate-400 border border-slate-500/20 text-[10px] font-medium">
                                {project.holding} • {project.departmentOperator}
                              </span>
                            </div>
                            <span className="text-xs text-theme-text-secondary">
                              {project.modules.length} Modules • {project.modules.reduce((acc, m) => acc + m.items.length, 0)} Activity Records
                            </span>
                          </div>
                        </div>

                        {/* Project Level Totals */}
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-theme-text-secondary block">Hours Total</span>
                            <span className="text-base font-extrabold text-indigo-400 font-mono">{project.totalHours.toLocaleString()} hrs</span>
                          </div>
                          {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                            <div className="text-right">
                              <span className="text-[10px] uppercase font-bold text-theme-text-secondary block">Man-Days (8h)</span>
                              <span className="text-base font-extrabold text-emerald-400 font-mono">{project.manDays.toLocaleString()} Days</span>
                            </div>
                          )}
                          {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                            <div className="text-right">
                              <span className="text-[10px] uppercase font-bold text-theme-text-secondary block">Calendar Days</span>
                              <span className="text-base font-extrabold text-amber-400 font-mono">{project.uniqueDatesCount} Days</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Project Modules Content */}
                      {isProjectExpanded && (
                        <div className="p-4 space-y-3 bg-theme-surface-tertiary/40">
                          {project.modules.map(mod => {
                            const modKey = `${project.projectName}||${mod.moduleName}`;
                            const isModExpanded = expandedModules[modKey] !== false; // default expanded

                            return (
                              <div
                                key={modKey}
                                className="bg-theme-surface-secondary/40 border border-theme-border/30 rounded-xl overflow-hidden"
                              >
                                {/* Module Header */}
                                <div
                                  onClick={() => setExpandedModules(prev => ({ ...prev, [modKey]: !isModExpanded }))}
                                  className="px-4 py-2.5 bg-theme-surface-secondary/70 hover:bg-theme-surface-secondary flex items-center justify-between cursor-pointer select-none text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <button className="text-theme-text-secondary">
                                      {isModExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                    </button>
                                    <span className="font-bold text-theme-text">
                                      📦 Module: <span className="text-indigo-400">{mod.moduleName}</span>
                                    </span>
                                    <span className="text-[10px] text-theme-text-secondary">
                                      ({mod.items.length} records)
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-4 text-xs font-mono font-bold">
                                    <span className="text-indigo-300">{mod.totalHours} hrs</span>
                                    {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                                      <span className="text-emerald-400">{mod.manDays} Days</span>
                                    )}
                                    {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                                      <span className="text-amber-400">{mod.uniqueDatesCount} Cal-Days</span>
                                    )}
                                  </div>
                                </div>

                                {/* Leaf Items Table */}
                                {isModExpanded && (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                      <thead>
                                        <tr className="bg-theme-surface-tertiary/80 text-theme-text-secondary font-bold text-[11px] uppercase border-b border-theme-border/30">
                                          <th className="px-4 py-2">Holding BU</th>
                                          <th className="px-4 py-2">Role Operator</th>
                                          <th className="px-4 py-2">Project Type</th>
                                          <th className="px-4 py-2">Action Name</th>
                                          <th className="px-4 py-2">User (ทีมเราที่ Stamp Log)</th>
                                          <th className="px-4 py-2 text-right">Hour Total</th>
                                          {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                                            <th className="px-4 py-2 text-right">Man-Days (8h)</th>
                                          )}
                                          {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                                            <th className="px-4 py-2 text-right">Calendar Days</th>
                                          )}
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-theme-border/20">
                                        {mod.items.map((item, idx) => (
                                          <tr key={idx} className="hover:bg-theme-surface-secondary/40 transition-colors">
                                            <td className="px-4 py-2 text-theme-text-secondary">{item.holding}</td>
                                            <td className="px-4 py-2 text-theme-text-secondary">{item.departmentOperator}</td>
                                            <td className="px-4 py-2 text-theme-text-secondary">{item.projectType}</td>
                                            <td className="px-4 py-2 font-medium text-theme-text">{item.actionName}</td>
                                            <td className="px-4 py-2 font-semibold text-indigo-400">{item.userName}</td>
                                            <td className="px-4 py-2 text-right font-mono font-bold text-theme-text">{item.totalHours} hrs</td>
                                            {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                                              <td className="px-4 py-2 text-right font-mono font-bold text-emerald-400">{item.manDays} Days</td>
                                            )}
                                            {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                                              <td className="px-4 py-2 text-right font-mono text-amber-400">{item.uniqueDatesCount} Days</td>
                                            )}
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Flat Table View (Exact Management Image Match) */
              <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-theme-surface-secondary border-b border-theme-border/50 text-theme-text font-bold text-xs uppercase tracking-wider">
                        <th className="px-4 py-3">Holding BU</th>
                        <th className="px-4 py-3">Role Operator</th>
                        <th className="px-4 py-3">Project Type</th>
                        <th className="px-4 py-3">Project Name</th>
                        <th className="px-4 py-3">Module</th>
                        <th className="px-4 py-3">Action Name</th>
                        <th className="px-4 py-3">User (ทีมเราที่ Stamp Log)</th>
                        <th className="px-4 py-3 text-right">Hour Total (hrs)</th>
                        {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                          <th className="px-4 py-3 text-right">Day Total (Man-Days)</th>
                        )}
                        {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                          <th className="px-4 py-3 text-right">Calendar Days</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-theme-border/30 font-medium">
                      {projSummaryGroupedData.flatMap(proj =>
                        proj.modules.flatMap(mod =>
                          mod.items.map((item, idx) => (
                            <tr key={`${proj.projectName}-${mod.moduleName}-${item.userName}-${idx}`} className="hover:bg-theme-surface-secondary/50 transition-colors">
                              <td className="px-4 py-2.5 text-theme-text-secondary">{item.holding}</td>
                              <td className="px-4 py-2.5 text-theme-text-secondary">{item.departmentOperator}</td>
                              <td className="px-4 py-2.5 text-theme-text-secondary">{item.projectType}</td>
                              <td className="px-4 py-2.5 font-bold text-theme-text">{proj.projectName}</td>
                              <td className="px-4 py-2.5 font-medium text-indigo-400">{mod.moduleName}</td>
                              <td className="px-4 py-2.5 text-theme-text">{item.actionName}</td>
                              <td className="px-4 py-2.5 font-semibold text-emerald-400">{item.userName}</td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold text-theme-text">{item.totalHours} hrs</td>
                              {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-400">{item.manDays} Days</td>
                              )}
                              {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                                <td className="px-4 py-2.5 text-right font-mono text-amber-400">{item.uniqueDatesCount} Days</td>
                              )}
                            </tr>
                          ))
                        )
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-theme-surface-secondary border-t-2 border-theme-border/60 font-bold text-xs text-theme-text">
                        <td colSpan={7} className="px-4 py-3 uppercase tracking-wider text-indigo-400">
                          Summary Total ({projSummaryGroupedData.length} Projects, {projSummaryMetrics.contributorCount} Users)
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-indigo-400 text-sm">{projSummaryMetrics.totalHours.toLocaleString()} hrs</td>
                        {(projSummaryDayMode === 'mandays' || projSummaryDayMode === 'both') && (
                          <td className="px-4 py-3 text-right font-mono text-emerald-400 text-sm">{projSummaryMetrics.manDays.toLocaleString()} Days</td>
                        )}
                        {(projSummaryDayMode === 'calendardays' || projSummaryDayMode === 'both') && (
                          <td className="px-4 py-3 text-right font-mono text-amber-400 text-sm">{projSummaryMetrics.calendarDays.toLocaleString()} Days</td>
                        )}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 1: PERSONAL WORK LOGS */}
        {/* ======================================================== */}
        {activeTab === 'personal' && (
          <div className="space-y-8">
            {/* Aggregate Metrics Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              <ReportKpi title="Total Logged Hours" value={`${personalTotalHours.toFixed(1)}h`} icon={<Clock className="text-indigo-400" />} />
              <ReportKpi title="Average Hours/Day" value={`${personalAverageHours.toFixed(1)}h`} icon={<Award className="text-emerald-400" />} />
              <ReportKpi title="Active Project Count" value={String(personalUniqueProjects)} icon={<Layers className="text-amber-400" />} />
              <ReportKpi title="Total Records Count" value={String(filteredPersonalEntries.length)} icon={<FileSpreadsheet className="text-rose-400" />} />
            </div>

            {/* Logs Table Card */}
            <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl shadow-xl overflow-hidden">
              {isLoading ? (
                <div className="p-12 text-center animate-pulse flex flex-col gap-4">
                  <div className="h-6 w-full bg-theme-surface-tertiary dark:bg-slate-800 rounded"></div>
                  <div className="h-6 w-full bg-theme-surface-tertiary dark:bg-slate-800 rounded"></div>
                  <div className="h-6 w-full bg-theme-surface-tertiary dark:bg-slate-800 rounded"></div>
                </div>
              ) : filteredPersonalEntries.length === 0 ? (
                <div className="p-12 text-center flex flex-col items-center justify-center space-y-4">
                  <div className="w-16 h-16 rounded-full bg-theme-surface-tertiary dark:bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-500 shadow-inner">
                    <Search size={24} />
                  </div>
                  <h3 className="text-theme-text font-bold tracking-tight">No entries discovered</h3>
                  <p className="text-xs text-theme-text-secondary max-w-xs leading-relaxed">
                    Try clearing search inputs or setting a broader date range boundary.
                  </p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="text-[11px] text-theme-text-secondary bg-theme-surface-secondary/50 uppercase tracking-widest border-b border-theme-border/50">
                        <tr>
                          <th className="px-4 py-2.5 font-bold">Date</th>
                          <th className="px-4 py-2.5 font-bold">ชื่อเล่น</th>
                          <th className="px-4 py-2.5 font-bold">Holding</th>
                          <th className="px-4 py-2.5 font-bold">Project Name</th>
                          <th className="px-4 py-2.5 font-bold">Action</th>
                          <th className="px-4 py-2.5 font-bold text-center">Hours</th>
                          <th className="px-4 py-2.5 font-bold">Type</th>
                          <th className="px-4 py-2.5 font-bold text-right">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-700/50">
                        {paginatedPersonalEntries.map((e) => {
                          const isExpanded = expandedId === e.id;
                          const cat = getTableType(e.project_type);
                          const user = usersList.find(u => u.id === e.user_id);
                          const nickname = user?.nickname || user?.full_name?.split(' ')[0] || '—';

                          return (
                            <Fragment key={e.id}>
                              <tr 
                                onClick={() => handleOpenViewModal(e)}
                                className={cn(
                                  "hover:bg-slate-700/30 cursor-pointer transition-colors duration-150 font-medium bg-theme-surface-tertiary/10 border-b border-theme-border/40",
                                  isExpanded && "bg-theme-surface-tertiary dark:bg-slate-800/40"
                                )}
                              >
                                <td className="px-4 py-2 font-mono text-indigo-300">
                                  <div className="font-bold">{e.work_date}</div>
                                  {e.start_time && e.end_time && (
                                    <div className="text-[10px] text-slate-500 font-medium mt-0.5 uppercase tracking-wider">
                                      {e.start_time.slice(0, 5)} → {e.end_time.slice(0, 5)}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-2 font-bold text-teal-400 dark:text-teal-300">
                                  {nickname}
                                </td>
                                <td className="px-4 py-2 text-theme-text-secondary">{e.holding}</td>
                                <td className="px-4 py-2 font-bold text-theme-text max-w-[180px] truncate">{e.project_name}</td>
                                <td className="px-4 py-2 text-theme-text-secondary max-w-[180px] truncate">{e.action_name}</td>
                                <td className="px-4 py-2 font-bold font-mono text-indigo-200 text-center">
                                  {e.total_hours.toFixed(1)}h
                                  {(e.is_ot || e.is_implied_ot) && (
                                    <span className="ml-1 px-1 py-0.5 text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold rounded">OT</span>
                                  )}
                                </td>
                                <td className="px-4 py-2">
                                  {/* Real project type from the worklog (Project, Upgrade, Support MA, Support Go-Live...).
                                      The colour still follows the Project/Support/Management bucket used by the charts. */}
                                  <span
                                    className={cn("px-2 py-0.5 text-[9px] font-bold rounded-lg border whitespace-nowrap", !lookupTypeColor(projectTypeColors, e.project_type) && typeColors[cat])}
                                    style={typeBadgeStyle(lookupTypeColor(projectTypeColors, e.project_type))}
                                  >
                                    {e.project_type || '-'}
                                  </span>
                                </td>
                                <td 
                                  className="px-4 py-2 text-right"
                                  onClick={(evt) => {
                                    evt.stopPropagation();
                                    toggleRow(e.id);
                                  }}
                                >
                                  <button className="text-theme-text-secondary hover:text-theme-text p-1 rounded transition-colors">
                                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                  </button>
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr className="bg-theme-surface-secondary/40" onClick={(evt) => evt.stopPropagation()}>
                                  <td colSpan={8} className="px-6 py-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                      <div className="grid grid-cols-2 gap-4 text-xs">
                                        <div>
                                          <span className="text-slate-500 block uppercase font-bold text-[11px] tracking-wider mb-0.5">Holding BU</span>
                                          <span className="text-theme-text font-semibold font-mono">{e.holding}</span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block uppercase font-bold text-[11px] tracking-wider mb-0.5">Role Operator</span>
                                          <span className="text-theme-text font-semibold">{e.department_operator}</span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block uppercase font-bold text-[11px] tracking-wider mb-0.5">Project Type</span>
                                          <span className="text-theme-text font-semibold">{e.project_type}</span>
                                        </div>
                                        <div>
                                          <span className="text-slate-500 block uppercase font-bold text-[11px] tracking-wider mb-0.5">Created At</span>
                                          <span className="text-theme-text font-semibold font-mono">{new Date(e.created_at).toLocaleString()}</span>
                                        </div>
                                      </div>
                                      <div>
                                        <span className="text-xs text-slate-500 uppercase font-bold font-mono block mb-1">Work Description</span>
                                        <p className="text-xs text-theme-text-secondary bg-theme-surface-tertiary/60 p-4 rounded-xl border border-theme-border/50 leading-relaxed italic">
                                          {e.description ? `"${e.description}"` : 'No custom description provided.'}
                                        </p>
                                        <div className="mt-3 flex justify-end gap-2">
                                          <button
                                            onClick={(evt) => {
                                              evt.stopPropagation();
                                              handleOpenViewModal(e);
                                            }}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#334155]/80 border border-slate-600/50 hover:bg-slate-700 text-theme-text font-bold text-xs rounded-xl transition-all"
                                          >
                                            <Eye size={12} />
                                            <span>เปิดใบงาน (Open)</span>
                                          </button>
                                          {/* Only show Edit button for the log owner */}
                                          {sessionUser && e.user_id === sessionUser.id && (
                                            <button
                                              onClick={(evt) => {
                                                evt.stopPropagation();
                                                handleOpenEditModal(e);
                                              }}
                                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 text-indigo-400 font-bold text-xs rounded-xl transition-all"
                                            >
                                              <Edit3 size={12} />
                                              <span>แก้ไขใบงาน (Edit)</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  
                  {/* Pagination Bar */}
                  {totalPages > 1 && (
                    <div className="px-6 py-4 bg-theme-surface-secondary/40 border-t border-theme-border/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                      <span className="text-xs text-theme-text-secondary font-medium font-mono">
                        Showing {((currentPage - 1) * entriesPerPage) + 1} - {Math.min(currentPage * entriesPerPage, filteredPersonalEntries.length)} of {filteredPersonalEntries.length} entries
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          className="px-3 py-1.5 bg-theme-surface-tertiary border border-theme-border/50 hover:border-theme-border-strong disabled:opacity-40 disabled:cursor-not-allowed text-xs text-theme-text-secondary font-bold rounded-lg transition-all"
                        >
                          Previous
                        </button>
                        {Array.from({ length: totalPages }).map((_, i) => {
                          const page = i + 1;
                          if (totalPages > 6 && Math.abs(page - currentPage) > 1 && page !== 1 && page !== totalPages) {
                            if (page === 2 && currentPage > 3) return <span key={page} className="text-theme-text-muted text-xs px-1 select-none font-mono">...</span>;
                            if (page === totalPages - 1 && currentPage < totalPages - 2) return <span key={page} className="text-theme-text-muted text-xs px-1 select-none font-mono">...</span>;
                            return null;
                          }
                          return (
                            <button
                              key={page}
                              onClick={() => setCurrentPage(page)}
                              className={cn(
                                "w-8 h-8 flex items-center justify-center text-xs font-bold rounded-lg transition-all font-mono border",
                                currentPage === page
                                  ? "bg-indigo-500 text-white border-transparent shadow-md shadow-indigo-500/10"
                                  : "bg-transparent text-theme-text-secondary border-transparent hover:text-theme-text hover:bg-theme-surface-tertiary"
                              )}
                            >
                              {page}
                            </button>
                          );
                        })}
                        <button
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          className="px-3 py-1.5 bg-theme-surface-tertiary border border-theme-border/50 hover:border-theme-border-strong disabled:opacity-40 disabled:cursor-not-allowed text-xs text-theme-text-secondary font-bold rounded-lg transition-all"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}


        {/* ======================================================== */}
        {/* TAB 2: MANAGEMENT OVERVIEW (IMP VS IT COMPARISON) */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (() => {
          const impStyle = { border: 'border-blue-500/20', hover: 'hover:border-blue-500/30', bgGlow: 'bg-blue-500/5', hoverBg: 'group-hover:bg-blue-500/10', dot: 'bg-blue-500', badgeText: 'text-blue-400', badgeBg: 'bg-blue-500/10', badgeBorder: 'border-blue-500/20', barBg: 'bg-blue-500', stroke: '#3b82f6' };
          const itStyle = { border: 'border-emerald-500/20', hover: 'hover:border-emerald-500/30', bgGlow: 'bg-emerald-500/5', hoverBg: 'group-hover:bg-emerald-500/10', dot: 'bg-emerald-500', badgeText: 'text-emerald-400', badgeBg: 'bg-emerald-500/10', badgeBorder: 'border-emerald-500/20', barBg: 'bg-emerald-500', stroke: '#10b981' };

          return (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              {/* Dual Stacked Bar Charts for Daily Hours Trend - MOVED TO TOP */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Hours Trend IMP */}
                <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-indigo-500/10 hover:border-indigo-500/20 rounded-3xl p-6 shadow-xl transition-all h-full">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2.5">
                      <TrendingUp className="text-indigo-400" size={18} />
                      <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">📈 Hours Trend (IMP)</h3>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    {overviewData.impTrend.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No trend data available for IMP.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overviewData.impTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <XAxis dataKey="dateDisplay" stroke="#64748b" fontSize={10} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} 
                            labelClassName="text-theme-text-secondary font-bold font-mono text-[10px]"
                          />
                          <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                          <Bar name="Normal" dataKey="Normal" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} />
                          <Bar name="OT" dataKey="OT" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Hours Trend IT */}
                <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-violet-500/10 hover:border-violet-500/20 rounded-3xl p-6 shadow-xl transition-all h-full">
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-2.5">
                      <TrendingUp className="text-emerald-400" size={18} />
                      <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">📈 Hours Trend (IT)</h3>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    {overviewData.itTrend.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No trend data available for IT.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={overviewData.itTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <XAxis dataKey="dateDisplay" stroke="#64748b" fontSize={10} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} 
                            labelClassName="text-theme-text-secondary font-bold font-mono text-[10px]"
                          />
                          <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold' }} />
                          <Bar name="Normal" dataKey="Normal" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                          <Bar name="OT" dataKey="OT" stackId="a" fill="#d97706" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>

              {/* Comparative Operator Groups Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* IMP Group summary */}
                <div className={`bg-theme-surface-tertiary/80 backdrop-blur-xl border ${impStyle.border} ${impStyle.hover} rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full flex flex-col`}>
                  <div className={`absolute top-0 right-0 w-32 h-32 ${impStyle.bgGlow} rounded-full blur-3xl pointer-events-none ${impStyle.hoverBg} transition-colors`}></div>
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <span className={`w-3.5 h-3.5 rounded-full ${impStyle.dot} animate-pulse`}></span>
                      <h2 className="text-xl font-black text-theme-text tracking-tight uppercase">IMP Group (IMP)</h2>
                    </div>
                    <span className={`text-[10px] font-bold ${impStyle.badgeBg} border ${impStyle.badgeBorder} ${impStyle.badgeText} px-3 py-1 rounded-full uppercase tracking-wider font-mono shrink-0`}>
                      {overviewData.imp.metrics.usersCount} Active {overviewData.imp.metrics.usersCount === 1 ? 'User' : 'Users'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-theme-text-secondary font-bold uppercase tracking-wider block mb-1">Total Effort Hours</span>
                      <span className="text-3xl font-black text-theme-text tracking-tight font-mono">{overviewData.imp.metrics.totalHours.toFixed(1)}h</span>
                    </div>
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block mb-1">Overtime Logged</span>
                      <span className="text-3xl font-black text-amber-400 tracking-tight font-mono">{overviewData.imp.metrics.otHours.toFixed(1)}h</span>
                    </div>
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider block mb-1">Avg / คน</span>
                      <span className="text-3xl font-black text-blue-400 tracking-tight font-mono">
                        {(overviewData.imp.metrics.usersCount > 0 
                          ? (overviewData.imp.metrics.totalHours / overviewData.imp.metrics.usersCount) 
                          : 0
                        ).toFixed(1)}h
                      </span>
                    </div>
                  </div>

                  {/* Top Projects */}
                  <div className="mt-6 space-y-3 flex-1">
                    <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest">🏆 Top IMP Projects</h3>
                    {overviewData.imp.projects.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block">No records logged in IMP group.</span>
                    ) : (
                      <div className="space-y-3">
                        {overviewData.imp.projects.map((p, pIdx) => (
                          <div key={pIdx} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text-secondary font-bold truncate max-w-[200px]">{p.name}</span>
                              <span className={`${impStyle.badgeText} font-bold font-mono`}>{p.hours.toFixed(1)}h ({p.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`${impStyle.barBg} h-full rounded-full`} 
                                style={{ width: `${p.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* IT Group summary */}
                <div className={`bg-theme-surface-tertiary/80 backdrop-blur-xl border ${itStyle.border} ${itStyle.hover} rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full flex flex-col`}>
                  <div className={`absolute top-0 right-0 w-32 h-32 ${itStyle.bgGlow} rounded-full blur-3xl pointer-events-none ${itStyle.hoverBg} transition-colors`}></div>
                  <div className="flex justify-between items-center mb-6">
                    <div className="flex items-center gap-3">
                      <span className={`w-3.5 h-3.5 rounded-full ${itStyle.dot} animate-pulse`}></span>
                      <h2 className="text-xl font-black text-theme-text tracking-tight uppercase">IT Group (IT)</h2>
                    </div>
                    <span className={`text-[10px] font-bold ${itStyle.badgeBg} border ${itStyle.badgeBorder} ${itStyle.badgeText} px-3 py-1 rounded-full uppercase tracking-wider font-mono shrink-0`}>
                      {overviewData.it.metrics.usersCount} Active {overviewData.it.metrics.usersCount === 1 ? 'User' : 'Users'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-theme-text-secondary font-bold uppercase tracking-wider block mb-1">Total Effort Hours</span>
                      <span className="text-3xl font-black text-theme-text tracking-tight font-mono">{overviewData.it.metrics.totalHours.toFixed(1)}h</span>
                    </div>
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider block mb-1">Overtime Logged</span>
                      <span className="text-3xl font-black text-amber-400 tracking-tight font-mono">{overviewData.it.metrics.otHours.toFixed(1)}h</span>
                    </div>
                    <div className="bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl p-4 shadow-inner">
                      <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block mb-1">Avg / คน</span>
                      <span className="text-3xl font-black text-emerald-400 tracking-tight font-mono">
                        {(overviewData.it.metrics.usersCount > 0 
                          ? (overviewData.it.metrics.totalHours / overviewData.it.metrics.usersCount) 
                          : 0
                        ).toFixed(1)}h
                      </span>
                    </div>
                  </div>

                  {/* Top Projects */}
                  <div className="mt-6 space-y-3 flex-1">
                    <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest">🏆 Top IT Projects</h3>
                    {overviewData.it.projects.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block">No records logged in IT group.</span>
                    ) : (
                      <div className="space-y-3">
                        {overviewData.it.projects.map((p, pIdx) => (
                          <div key={pIdx} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text-secondary font-bold truncate max-w-[200px]">{p.name}</span>
                              <span className={`${itStyle.badgeText} font-bold font-mono`}>{p.hours.toFixed(1)}h ({p.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className={`${itStyle.barBg} h-full rounded-full`} 
                                style={{ width: `${p.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* BU Distribution Comparative Row */}
              <div className="space-y-6">
                <div className="flex items-center gap-2.5 px-2">
                  <div className="w-2.5 h-6 bg-indigo-500 rounded-full shadow-[0_0_12px_rgba(99,102,241,0.5)]"></div>
                  <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">🏢 Business Unit (BU) Distribution</h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* BU Distribution IMP */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-indigo-500/10 hover:border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full">
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-6">🏢 Business Unit (BU) Distribution IMP</h3>
                    {overviewData.impBuBreakdown.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block py-4 text-center">No Business Unit records found.</span>
                    ) : (
                      <div className="space-y-3.5">
                        {overviewData.impBuBreakdown.map((item) => (
                          <div key={item.name} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text font-bold truncate max-w-[200px]">{item.name}</span>
                              <span className="text-indigo-400 font-bold font-mono">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-indigo-500 h-full rounded-full" 
                                style={{ width: `${item.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* BU Distribution IT */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-violet-500/10 hover:border-violet-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full">
                    <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest mb-6">🏢 Business Unit (BU) Distribution IT</h3>
                    {overviewData.itBuBreakdown.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block py-4 text-center">No Business Unit records found.</span>
                    ) : (
                      <div className="space-y-3.5">
                        {overviewData.itBuBreakdown.map((item) => (
                          <div key={item.name} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text font-bold truncate max-w-[200px]">{item.name}</span>
                              <span className="text-violet-400 font-bold font-mono">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-violet-500 h-full rounded-full" 
                                style={{ width: `${item.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Department Operator Distribution Comparative Row */}
              <div className="space-y-6">
                <div className="flex items-center gap-2.5 px-2">
                  <div className="w-2.5 h-6 bg-violet-500 rounded-full shadow-[0_0_12px_rgba(139,92,246,0.5)]"></div>
                  <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">🛠️ Department Operator Support</h3>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Department Operator Distribution IMP */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-indigo-500/10 hover:border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full">
                    <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-6">🛠️ Department Operator Distribution IMP</h3>
                    {overviewData.impDeptBreakdown.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block py-4 text-center">No Department records found.</span>
                    ) : (
                      <div className="space-y-3.5">
                        {overviewData.impDeptBreakdown.map((item) => (
                          <div key={item.name} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text font-bold truncate max-w-[200px]">{item.name}</span>
                              <span className="text-indigo-400 font-bold font-mono">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-indigo-500 h-full rounded-full" 
                                style={{ width: `${item.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Department Operator Distribution IT */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-violet-500/10 hover:border-violet-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group transition-all h-full">
                    <h3 className="text-xs font-bold text-violet-400 uppercase tracking-widest mb-6">🛠️ Department Operator Distribution IT</h3>
                    {overviewData.itDeptBreakdown.length === 0 ? (
                      <span className="text-xs text-slate-500 italic block py-4 text-center">No Department records found.</span>
                    ) : (
                      <div className="space-y-3.5">
                        {overviewData.itDeptBreakdown.map((item) => (
                          <div key={item.name} className="flex flex-col gap-1.5">
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-theme-text font-bold truncate max-w-[200px]">{item.name}</span>
                              <span className="text-violet-400 font-bold font-mono">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                            </div>
                            <div className="w-full bg-theme-surface-secondary h-1.5 rounded-full overflow-hidden">
                              <div 
                                className="bg-violet-500 h-full rounded-full" 
                                style={{ width: `${item.percentage}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Overtime ranking leaderboard */}
              <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl max-w-2xl mx-auto">
                <div className="flex items-center gap-2.5 mb-6">
                  <Clock className="text-amber-400" size={18} />
                  <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">⏰ Top Overtime (OT) Operators</h3>
                </div>
                <div className="space-y-4">
                  {overviewData.otLeaderboard.length === 0 ? (
                    <span className="text-xs text-slate-500 italic block text-center py-4">No overtime hours logged in selected range.</span>
                  ) : (
                    overviewData.otLeaderboard.map((item, idx) => (
                      <div key={item.id} className="flex items-center justify-between p-3 bg-theme-surface-secondary/50 border border-theme-border/40 rounded-2xl">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-8 h-8 rounded-xl font-bold flex items-center justify-center text-xs font-mono border shadow-md",
                            idx === 0 ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-amber-500/5" :
                            idx === 1 ? "bg-slate-400/10 border-slate-400/30 text-theme-text-secondary" :
                            "bg-theme-surface-tertiary dark:bg-slate-800 border-slate-700 text-theme-text-secondary"
                          )}>
                            #{idx + 1}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-theme-text block">{item.name}</span>
                            <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">{item.dept} Department</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-black text-amber-400">{item.otHours.toFixed(1)}h OT</span>
                          <div className="w-16 bg-theme-surface-secondary h-2 rounded-full overflow-hidden">
                            <div 
                              className="bg-amber-400 h-full rounded-full"
                              style={{ width: `${Math.min((item.otHours / (overviewData.otLeaderboard[0]?.otHours || 1)) * 100, 100)}%` }}
                            ></div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          );
        })()}


        {/* ======================================================== */}
        {/* TAB 3: INDIVIDUAL PERFORMANCE ANALYTICS */}
        {/* ======================================================== */}
        {activeTab === 'individual' && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
            {/* Employee selector bar */}
            <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <UserIcon size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider">Select Teammate Profile</h3>
                  <p className="text-[10px] text-theme-text-secondary mt-0.5">Explore individual metrics, radar work grids, and BUs allocations.</p>
                </div>
              </div>
              
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="bg-theme-surface-secondary border border-slate-700 rounded-xl py-2.5 px-6 text-xs text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer font-bold w-full sm:w-64 shadow-md"
              >
                {usersList.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.full_name} ({user.nickname || user.emp_id})
                  </option>
                ))}
              </select>
            </div>

                        {/* Sub-tab selection bar */}
            <div className="flex border-b border-theme-border/50 mt-6 mb-8">
              <button
                className="px-6 py-3 text-xs font-bold border-b-2 border-indigo-500 text-indigo-400 bg-indigo-500/5 transition-all duration-200 flex items-center gap-2 cursor-default"
              >
                <TrendingUp size={16} />
                <span>Performance Metrics & Charts</span>
              </button>
              <button
                onClick={() => navigate('/hrbp')}
                className="px-6 py-3 text-xs font-bold border-b-2 border-transparent text-theme-text-secondary hover:text-indigo-400 hover:bg-theme-surface-tertiary dark:hover:bg-slate-800/20 transition-all duration-200 flex items-center gap-2"
              >
                <Brain size={16} className="text-indigo-400 animate-pulse" />
                <span className="flex items-center gap-1.5">
                  AI Diagnostics (NEW)
                  <span className="px-1.5 py-0.5 text-[8px] bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-full font-black uppercase tracking-wider">Try Now</span>
                </span>
              </button>
            </div>

            {/* Individual Profile & KPIs Grid */}
            {individualData && (
              <>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Left Column Profile Card */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between items-center text-center relative overflow-hidden group">
                    <div className="absolute top-[-10%] right-[-10%] w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>
                     <div className="w-20 h-20 rounded-full bg-theme-surface-tertiary dark:bg-slate-800 border-2 border-indigo-500/30 overflow-hidden ring-4 ring-indigo-500/10 shadow-lg flex items-center justify-center shrink-0 mb-4">
                      <img 
                        src={getUserAvatarUrl(individualData.user?.full_name, individualData.user?.emp_id, 240)}
                        alt="Teammate avatar" 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(individualData.user?.full_name || 'Guest')}&background=6366f1&color=fff&size=128&bold=true`;
                        }}
                      />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-theme-text tracking-tight">{individualData.user?.full_name}</h2>
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-mono mt-1 block">Emp ID: {individualData.user?.emp_id}</span>
                      <span className="mt-3 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold rounded-full text-[9px] uppercase tracking-wider inline-block">
                        {individualData.user?.department || 'IMP'} Department
                      </span>
                    </div>

                    <div className="w-full border-t border-theme-border/50 my-6 pt-6 grid grid-cols-2 gap-4 text-left">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest block">User Role</span>
                        <span className="text-xs font-bold text-theme-text-secondary uppercase tracking-wider">{individualData.user?.role || 'User'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest block">Email Address</span>
                        <span className="text-xs font-bold text-theme-text-secondary truncate block max-w-[120px] font-mono">{individualData.user?.email || 'N/A'}</span>
                      </div>
                      <div className="col-span-2 border-t border-theme-border/60 pt-3 mt-1">
                        <span className="text-[9px] text-slate-500 uppercase font-black tracking-widest block">Job Position</span>
                        <span className="text-xs font-bold text-indigo-300 truncate block">{individualData.user?.position || 'General Staff'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right Column KPIs Grid */}
                  <div className="lg:col-span-2 grid grid-cols-2 gap-6">
                    <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-lg flex items-center gap-4 transition-transform hover:-translate-y-0.5 duration-200">
                      <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl shrink-0"><Clock size={20} /></div>
                      <div>
                        <span className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest block mb-0.5">Total Hours Logged</span>
                        <span className="text-2xl font-black text-theme-text font-mono tracking-tight">{individualData.totalHours.toFixed(1)}h</span>
                      </div>
                    </div>

                    <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-lg flex items-center gap-4 transition-transform hover:-translate-y-0.5 duration-200">
                      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl shrink-0"><Award size={20} /></div>
                      <div>
                        <span className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest block mb-0.5">Average Hours/Day</span>
                        <span className="text-2xl font-black text-theme-text font-mono tracking-tight">{individualData.avgHoursPerDay}h</span>
                      </div>
                    </div>

                    <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-lg flex items-center gap-4 transition-transform hover:-translate-y-0.5 duration-200">
                      <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl shrink-0"><Clock size={20} /></div>
                      <div>
                        <span className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest block mb-0.5">Overtime Rate</span>
                        <span className="text-2xl font-black text-amber-400 font-mono tracking-tight">{individualData.otRate}%</span>
                      </div>
                    </div>

                    <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-lg flex items-center gap-4 transition-transform hover:-translate-y-0.5 duration-200">
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl shrink-0"><Layers size={20} /></div>
                      <div>
                        <span className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest block mb-0.5">Projects Contributed</span>
                        <span className="text-2xl font-black text-theme-text font-mono tracking-tight">{individualData.uniqueProjectsCount}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1. Daily Hours Trend with 8-Hour Baseline */}
                <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest">📅 Daily Logged Hours</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Daily effort showing Normal vs. Overtime hours with a red 8-hour workday standard baseline.</p>
                    </div>
                    <div className="flex items-center gap-4 text-[10px] font-bold">
                      <div className="flex items-center gap-1.5 text-theme-text-secondary">
                        <div className="w-2.5 h-2.5 rounded-sm bg-[#6366f1]"></div>
                        <span>Normal Hours</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-theme-text-secondary">
                        <div className="w-2.5 h-2.5 rounded-sm bg-[#f59e0b]"></div>
                        <span>Overtime</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-rose-400">
                        <div className="w-5 h-0.5 border-t-2 border-dashed border-rose-500"></div>
                        <span>8h Baseline</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    {individualData.dailyHoursData.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No logging records found.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={individualData.dailyHoursData} margin={{ top: 15, right: 10, left: -25, bottom: 0 }}>
                          <XAxis dataKey="dateDisplay" stroke="#64748b" fontSize={9} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="h" />
                          <Tooltip 
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                            formatter={(value: any, name: any) => [`${value}h`, name]}
                          />
                          <ReferenceLine y={8} stroke="#f43f5e" strokeWidth={2} strokeDasharray="5 5" />
                          <Bar name="Normal Hours" dataKey="Normal" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} />
                          <Bar name="Overtime" dataKey="OT" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* 2. Monthly Comparison & Weekly Trend Side-by-Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Monthly Comparison */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl">
                    <div className="mb-6">
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest font-bold">🗓️ Monthly Comparison</h3>
                      <p className="text-[10px] text-slate-500 mt-1 font-bold">Comparison of total logged hours (Normal vs OT) across active months.</p>
                    </div>
                    <div className="h-72 w-full">
                      {individualData.monthlyComparisonData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No monthly data logged.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={individualData.monthlyComparisonData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                            <XAxis dataKey="monthLabel" stroke="#64748b" fontSize={9} tickLine={false} />
                            <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="h" />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                              formatter={(value: any, name: any) => [`${value}h`, name]}
                            />
                            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                            <Bar name="Normal Hours" dataKey="Normal" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} />
                            <Bar name="Overtime" dataKey="OT" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>

                  {/* Weekly Trend vs Team Average */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl">
                    <div className="mb-6">
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest">📈 Weekly Trend vs Team Average</h3>
                      <p className="text-[10px] text-slate-500 mt-1">Comparing user weekly hours to the team average over the last 8 weeks.</p>
                    </div>
                    <div className="h-72 w-full">
                      {individualData.weeklyTrendData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No weekly trend data available.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={individualData.weeklyTrendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                            <defs>
                              <linearGradient id="color-user-weekly" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                              </linearGradient>
                              <linearGradient id="color-team-weekly" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="label" stroke="#64748b" fontSize={9} tickLine={false} />
                            <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="h" />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} 
                              labelClassName="text-theme-text-secondary font-bold text-[10px]"
                            />
                            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                            
                            <Area 
                              name="This User (Hours)"
                              type="monotone" 
                              dataKey="User" 
                              stroke="#6366f1" 
                              strokeWidth={2.5} 
                              fillOpacity={1} 
                              fill="url(#color-user-weekly)" 
                            />
                            <Area 
                              name="Team Average (Hours)"
                              type="monotone" 
                              dataKey="TeamAvg" 
                              stroke="#10b981" 
                              strokeWidth={2.5} 
                              fillOpacity={1} 
                              fill="url(#color-team-weekly)" 
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Hours by BU & Hours by Customer Dept */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Hours by BU */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">🏢 Hours by Business Unit (BU)</h3>
                      <div className="space-y-4">
                        {individualData.buDistributionData.length === 0 ? (
                          <div className="text-xs text-slate-500 italic py-6 text-center">No BU allocation logged.</div>
                        ) : (
                          individualData.buDistributionData.map((item, idx) => (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-bold text-theme-text-secondary">
                                <span className="truncate max-w-[240px]">{item.name}</span>
                                <span className="font-mono text-theme-text-secondary">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                              </div>
                              <div className="w-full bg-theme-surface-secondary h-2.5 rounded-full overflow-hidden border border-theme-border">
                                <div 
                                  className={cn(
                                    "bg-gradient-to-r h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(99,102,241,0.2)]",
                                    GRADIENT_LIST[idx % GRADIENT_LIST.length]
                                  )}
                                  style={{ width: `${item.percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Hours by Customer Dept */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">🏬 Hours by Customer Department</h3>
                      <div className="space-y-4">
                        {individualData.deptDistributionData.length === 0 ? (
                          <div className="text-xs text-slate-500 italic py-6 text-center">No customer department hours logged.</div>
                        ) : (
                          individualData.deptDistributionData.map((item, idx) => (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-bold text-theme-text-secondary">
                                <span className="truncate max-w-[240px]">{item.name}</span>
                                <span className="font-mono text-theme-text-secondary">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                              </div>
                              <div className="w-full bg-theme-surface-secondary h-2.5 rounded-full overflow-hidden border border-theme-border">
                                <div 
                                  className={cn(
                                    "bg-gradient-to-r h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(99,102,241,0.2)]",
                                    GRADIENT_LIST[idx % GRADIENT_LIST.length]
                                  )}
                                  style={{ width: `${item.percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Top Actions & Top Projects Side-by-Side */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Top Actions list */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">⚡ Top Actions by Effort</h3>
                      <div className="space-y-4">
                        {individualData.topActionsData.length === 0 ? (
                          <div className="text-xs text-slate-500 italic py-6 text-center">No action details logged.</div>
                        ) : (
                          individualData.topActionsData.map((item, idx) => (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-bold text-theme-text-secondary">
                                <span className="truncate max-w-[240px]">{item.name}</span>
                                <span className="font-mono text-theme-text-secondary">{item.hours.toFixed(1)}h ({item.percentage}%)</span>
                              </div>
                              <div className="w-full bg-theme-surface-secondary h-2.5 rounded-full overflow-hidden border border-theme-border">
                                <div 
                                  className={cn(
                                    "bg-gradient-to-r h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(99,102,241,0.2)]",
                                    GRADIENT_LIST[idx % GRADIENT_LIST.length]
                                  )}
                                  style={{ width: `${item.percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Top 5 Projects by Contributed Hours */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">🏆 Top 5 Projects by Contributed Hours</h3>
                      <div className="h-72 w-full">
                        {individualData.projectData.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No project data logged.</div>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={individualData.projectData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                              <XAxis dataKey="name" stroke="#64748b" fontSize={9} tickLine={false} />
                              <YAxis stroke="#64748b" fontSize={9} tickLine={false} unit="h" />
                              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                              <Bar name="Hours Contributed" dataKey="hours" radius={[8, 8, 0, 0]}>
                                {individualData.projectData.map((_, index) => (
                                  <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. Donut, Work Type & Radar Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Normal vs Overtime Split Donut Chart */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">📊 Normal vs. OT Split</h3>
                      <div className="h-56 w-full flex items-center justify-center relative">
                        {individualData.otSplitData[0].value === 0 && individualData.otSplitData[1].value === 0 ? (
                          <div className="text-xs text-slate-500 italic">No hours logged.</div>
                        ) : (
                          <>
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={individualData.otSplitData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={55}
                                  outerRadius={75}
                                  paddingAngle={4}
                                  dataKey="value"
                                >
                                  <Cell fill="#6366f1" />
                                  <Cell fill="#f59e0b" />
                                </Pie>
                                <Tooltip 
                                   contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                                   formatter={(value: any, name: any, props: any) => [
                                     `${value}h (${props.payload.percentage}%)`,
                                     name
                                   ]}
                                 />
                              </PieChart>
                            </ResponsiveContainer>
                            {/* Centered Total Hours Info */}
                            <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                              <span className="text-[9px] uppercase font-bold text-slate-500 tracking-wider">Total</span>
                              <span className="text-xl font-black text-theme-text font-mono">{individualData.totalHours.toFixed(1)}h</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {/* Visual Custom Legend below */}
                    <div className="flex justify-around items-center border-t border-theme-border/30 pt-4 mt-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-lg bg-[#6366f1] shadow-md shadow-indigo-500/20"></div>
                        <div className="flex flex-col">
                          <span className="text-[9px] text-theme-text-secondary font-bold">Normal</span>
                          <span className="text-[10px] font-bold text-theme-text font-mono">{individualData.otSplitData[0].value}h ({individualData.otSplitData[0].percentage}%)</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-lg bg-[#f59e0b] shadow-md shadow-amber-500/20"></div>
                        <div className="flex flex-col">
                          <span className="text-[9px] text-theme-text-secondary font-bold">OT</span>
                          <span className="text-[10px] font-bold text-amber-400 font-mono">{individualData.otSplitData[1].value}h ({individualData.otSplitData[1].percentage}%)</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Work Type Pie Chart */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">🎯 Work Type Ratio</h3>
                      <div className="h-56 w-full flex items-center justify-center">
                        {individualData.pieData.length === 0 ? (
                          <div className="text-xs text-slate-500 italic">No logging records.</div>
                        ) : (
                          <div className="relative w-full h-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={individualData.pieData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={50}
                                  outerRadius={70}
                                  paddingAngle={5}
                                  dataKey="value"
                                >
                                  {individualData.pieData.map((_, index) => (
                                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                  ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Radar Chart (Teammate vs Team Avg in BUs) */}
                  <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold text-theme-text-secondary uppercase tracking-widest mb-6">🕸️ BU Allocation Map</h3>
                      <div className="h-56 w-full">
                        {individualData.radarData.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No allocation data.</div>
                        ) : (
                          <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="60%" data={individualData.radarData}>
                              <PolarGrid stroke="#334155" />
                              <PolarAngleAxis dataKey="subject" stroke="#64748b" fontSize={8} />
                              <PolarRadiusAxis stroke="#334155" fontSize={7} />
                              <Radar name="This User" dataKey="User" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                              <Radar name="Team Avg" dataKey="TeamAvg" stroke="#10b981" fill="#10b981" fillOpacity={0.1} />
                              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                              <Legend wrapperStyle={{ fontSize: '8px', fontWeight: 'bold' }} />
                            </RadarChart>
                          </ResponsiveContainer>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: MANPOWER PLANNING & CAPACITY ANALYTICS */}
        {/* ======================================================== */}
        {activeTab === 'manpower' && (() => {
          // Filter teammates based on department selection
          const filteredTeammates = manpowerData.teammates.filter(t => {
            if (manpowerDeptFilter === 'ALL') return true;
            return t.department === manpowerDeptFilter;
          });

          // Dynamic height for the individual workload chart to prevent squeezed names
          const workloadChartHeight = Math.max(filteredTeammates.length * 35, 300);

          // Get active columns/keys for the dynamic teammate comparison chart
          let dimensionKeys: string[] = [];
          if (manpowerDimension === 'projectTypes') {
            dimensionKeys = ['Project', 'Support', 'Management', 'Other'];
          } else if (manpowerDimension === 'actions') {
            dimensionKeys = [...manpowerData.topActions, 'Other Actions'];
          } else if (manpowerDimension === 'bus') {
            dimensionKeys = [...manpowerData.topBUs, 'Other BUs'];
          }

          // A dynamic palette for Recharts stacked bars
          const palette = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#3b82f6', '#8b5cf6', '#a855f7', '#64748b'];

          return (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
              
              {/* Header Explanation Card */}
              <div className="bg-gradient-to-r from-slate-900 to-indigo-950/80 backdrop-blur-xl border border-indigo-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden group">
                <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div className="space-y-1.5">
                    <span className="px-3 py-1 bg-indigo-500/15 border border-indigo-400/20 text-indigo-300 font-bold rounded-full text-[9px] uppercase tracking-wider inline-block">
                      Manpower Capacity & Resource Allocation
                    </span>
                    <h2 className="text-xl font-black text-theme-text tracking-tight uppercase">📊 Resource Allocation Analysis (กำลังพลและประเภทงาน)</h2>
                    <p className="text-xs text-theme-text-secondary max-w-2xl leading-relaxed">
                      ใช้เปรียบเทียบสัดส่วนประเภทของภาระงานรายบุคคลและรายแผนก เพื่อวิเคราะห์ประสิทธิภาพ คาดการณ์ความต้องการบุคลากร (Headcount Decisions) และกระจายงานได้อย่างเหมาะสม
                    </p>
                  </div>
                </div>
              </div>

              {/* SECTION 1: Project Type Proportions (Department & Individual) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* 1.1 Department Project Type Ratio */}
                <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-indigo-500/10 hover:border-indigo-500/20 rounded-3xl p-6 shadow-xl lg:col-span-4 transition-all h-full flex flex-col justify-between">
                  <div>
                    <div className="mb-6">
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">🏢 Department Project Type Ratio</h3>
                      <p className="text-[10px] text-slate-500 font-bold">สัดส่วนประเภทงานเปรียบเทียบระหว่าง IMP และ IT</p>
                    </div>
                    <div className="h-64 w-full">
                      {manpowerData.deptProportion.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-xs text-slate-500 italic">No project data available.</div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={manpowerData.deptProportion} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                            <XAxis dataKey="department" stroke="#64748b" fontSize={10} tickLine={false} />
                            <YAxis stroke="#64748b" fontSize={10} tickLine={false} unit="h" />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} 
                              labelClassName="text-theme-text-secondary font-bold text-xs"
                              formatter={(value: any, name: any, props: any) => {
                                const percent = props.payload[`${name}Percent`] || 0;
                                return [`${value}h (${percent}%)`, name];
                              }}
                            />
                            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} />
                            <Bar name="Project" dataKey="Project" stackId="a" fill="#6366f1" />
                            <Bar name="Support" dataKey="Support" stackId="a" fill="#10b981" />
                            <Bar name="Management" dataKey="Management" stackId="a" fill="#f59e0b" />
                            <Bar name="Other" dataKey="Other" stackId="a" fill="#64748b" />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </div>
                </div>

                {/* 1.2 Individual Project Type Proportion */}
                <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-indigo-500/10 hover:border-indigo-500/20 rounded-3xl p-6 shadow-xl lg:col-span-8 transition-all h-full">
                  <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h3 className="text-xs font-bold text-indigo-400 uppercase tracking-widest mb-1">👥 Teammate Project Type Proportion</h3>
                      <p className="text-[10px] text-slate-500 font-bold">สัดส่วนชั่วโมงทำงานจริงแบ่งตามประเภทงานของแต่ละบุคคล (เรียงจากเวลารวมมากที่สุด)</p>
                    </div>
                  </div>
                  
                  <div 
                    className="w-full overflow-y-auto pr-2" 
                    style={{ maxHeight: '270px' }}
                  >
                    {manpowerData.teammates.length === 0 ? (
                      <div className="h-48 flex items-center justify-center text-xs text-slate-500 italic">No teammate logs found.</div>
                    ) : (
                      <div className="h-[250px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart 
                            data={manpowerData.teammates} 
                            layout="vertical"
                            margin={{ top: 5, right: 10, left: 15, bottom: 5 }}
                          >
                            <XAxis type="number" stroke="#64748b" fontSize={9} tickLine={false} unit="h" />
                            <YAxis 
                              type="category" 
                              dataKey="name" 
                              stroke="#64748b" 
                              fontSize={9} 
                              tickLine={false} 
                              width={90}
                            />
                            <Tooltip 
                              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} 
                              labelClassName="text-theme-text-secondary font-bold text-xs"
                              formatter={(value: any, name: any) => [`${value}h`, name]}
                            />
                            <Legend verticalAlign="top" height={30} iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold' }} />
                            <Bar name="Project" dataKey="projectTypes.Project" stackId="a" fill="#6366f1" />
                            <Bar name="Support" dataKey="projectTypes.Support" stackId="a" fill="#10b981" />
                            <Bar name="Management" dataKey="projectTypes.Management" stackId="a" fill="#f59e0b" />
                            <Bar name="Other" dataKey="projectTypes.Other" stackId="a" fill="#64748b" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* SECTION 2: Teammate Workload Comparison Chart with Filters */}
              <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-3xl p-6 shadow-xl transition-all">
                
                {/* Section Header & Interactive Toolbar */}
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8 border-b border-theme-border/40 pb-6">
                  <div>
                    <h3 className="text-sm font-bold text-theme-text uppercase tracking-wider mb-1 flex items-center gap-2">
                      <Users size={18} className="text-indigo-400" />
                      Teammate Workload Comparison
                    </h3>
                    <p className="text-[10px] text-slate-500 font-bold">เปรียบเทียบภาระงานรายบุคคลของทั้ง 2 แผนกในแต่ละมิติ (Project Types, Actions, BU) เพื่อประเมินสัดส่วนงาน</p>
                  </div>
                  
                  {/* Interactive Controls */}
                  <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
                    {/* Dimension Selector */}
                    <div className="flex flex-col min-w-[160px] flex-1 sm:flex-initial">
                      <label className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest mb-1.5">Dimension / มิติตัวแปร</label>
                      <select
                        value={manpowerDimension}
                        onChange={(e: any) => setManpowerDimension(e.target.value)}
                        className="bg-theme-surface-secondary border border-theme-border rounded-xl py-2 px-3 text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer text-xs font-bold"
                      >
                        <option value="projectTypes">Project Types (ประเภทงาน)</option>
                        <option value="actions">Actions (กิจกรรม/การปฏิบัติงาน)</option>
                        <option value="bus">Business Units (BU ที่ดูแล)</option>
                      </select>
                    </div>

                    {/* Department Operator Filter */}
                    <div className="flex flex-col min-w-[140px] flex-1 sm:flex-initial">
                      <label className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-widest mb-1.5">Department / แผนกผู้ทำ</label>
                      <select
                        value={manpowerDeptFilter}
                        onChange={(e: any) => setManpowerDeptFilter(e.target.value)}
                        className="bg-theme-surface-secondary border border-theme-border rounded-xl py-2 px-3 text-theme-text focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer text-xs font-bold"
                      >
                        <option value="ALL">All Departments (ทุกแผนก)</option>
                        <option value="IMP">IMP Group Only</option>
                        <option value="IT">IT Group Only</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Stacked Workload Chart */}
                <div className="w-full">
                  {filteredTeammates.length === 0 ? (
                    <div className="h-64 flex items-center justify-center text-xs text-slate-500 italic">No teammate matches found. Try relaxing filters.</div>
                  ) : (
                    <div 
                      className="w-full overflow-x-auto"
                      style={{ height: `${workloadChartHeight}px` }}
                    >
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={filteredTeammates}
                          layout="vertical"
                          margin={{ top: 10, right: 30, left: 20, bottom: 10 }}
                        >
                          <XAxis type="number" stroke="#64748b" fontSize={10} tickLine={false} unit="h" />
                          <YAxis 
                            type="category" 
                            dataKey="displayName" 
                            stroke="#64748b" 
                            fontSize={10} 
                            tickLine={false}
                            width={140}
                          />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                            labelClassName="text-theme-text-secondary font-bold font-sans text-xs"
                            formatter={(value: any, name: any) => [`${value}h`, name]}
                          />
                          <Legend 
                            verticalAlign="top" 
                            height={40} 
                            iconType="circle" 
                            wrapperStyle={{ fontSize: '10px', fontWeight: 'bold' }} 
                          />
                          
                          {dimensionKeys.map((key, idx) => {
                            const dataKey = 
                              manpowerDimension === 'projectTypes' ? `projectTypes.${key}` :
                              manpowerDimension === 'actions' ? `actions.${key}` :
                              `bus.${key}`;
                            return (
                              <Bar 
                                key={key} 
                                name={key} 
                                dataKey={dataKey} 
                                stackId="a" 
                                fill={palette[idx % palette.length]} 
                              />
                            );
                          })}
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

              </div>

            </div>
          );
        })()}

      </div>

      {/* Edit Worklog Modal */}
      <EditWorklogModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedLogForEdit(null);
        }}
        log={selectedLogForEdit}
        onSaveSuccess={loadData}
      />

      {/* View Worklog Modal */}
      <ViewWorklogModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setSelectedLogForView(null);
        }}
        log={selectedLogForView}
        onDeleteSuccess={loadData}
      />
    </AppLayout>
  );
}

function ReportKpi({ title, value, icon }: { title: string, value: string, icon: React.ReactNode }) {
  return (
    <div className="bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-5 shadow-lg flex items-center gap-4 transition-transform hover:-translate-y-0.5 duration-200">
      <div className="p-3 rounded-xl bg-theme-surface-secondary/50 border border-theme-border/50 shrink-0">
        {icon}
      </div>
      <div>
        <span className="text-[9px] font-bold text-theme-text-secondary uppercase tracking-wider block mb-0.5">{title}</span>
        <span className="text-2xl font-extrabold text-theme-text tracking-tight font-mono">{value}</span>
      </div>
    </div>
  );
}
