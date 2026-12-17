import { useState, useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Plus, ClipboardList, Clock, Eye, RefreshCw, CalendarCheck, SlidersHorizontal } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { supabase, ensureValidSupabaseSession } from '../lib/supabase';
import EditWorklogModal from '../components/modals/EditWorklogModal';
import ViewWorklogModal from '../components/modals/ViewWorklogModal';
import RecoverGCalModal from '../components/modals/RecoverGCalModal';
import { googleCalendar, syncWorklogToGCal } from '../lib/google-calendar';
import { resolveTypeColor, typeBadgeStyle, useProjectTypeColors } from '../lib/project-type-colors';
import { useNotification } from '../context/NotificationContext';
import { useTranslation } from 'react-i18next';
import { useWorkspaceGrants } from '../hooks/useWorkspaceGrants';
import { occurrencesInRange, formatYMD as formatRecurrenceYMD, type RecurrenceFields } from '../lib/routine-recurrence';
import { completeRoutineOccurrence } from '../lib/routine-calendar-sync';
import WorkspaceSwitcher from '../components/common/WorkspaceSwitcher';
import ModalPortal from '../components/modals/ModalPortal';
import {
  DEFAULT_WORK_END_TIME,
  DEFAULT_WORK_START_TIME,
  getNextDefaultTimeRange,
  parseTimeToMinutes
} from '../lib/worklog-time';

interface WorklogEntry {
  id: string;
  user_id: string;
  work_date: string;
  total_hours: number;
  project_name: string;
  action_name: string;
  description: string | null;
  is_ot?: boolean;
  is_implied_ot?: boolean;
  action_channel?: string | null;
  gcal_event_id?: string | null;
  start_time?: string;
  end_time?: string;
  holding?: string;
  department_operator?: string;
  project_type?: string;
  bu?: string;
  department?: string;
  module?: string | null;
}

const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

// Helper: Format date to YYYY-MM-DD
const formatDateToYMD = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// The parts of a Google Calendar event the clean-sync matching reads.
interface GCalEventRef {
  id: string;
  description?: string;
  extendedProperties?: { private?: Record<string, string> };
}

// To-do list items the user chose to "save to calendar" — shown as reminders, not worklogs.
interface CalendarReminderTask extends RecurrenceFields {
  id: string;
  created_by: string;
  gcal_event_id: string | null;
  title: string;
  description: string | null;
  start_time: string | null;
  end_time: string | null;
}

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [entries, setEntries] = useState<WorklogEntry[]>([]);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(() => formatDateToYMD(new Date()));

  // Derived selectedDateEntries: automatically updates whenever entries or selectedDateStr changes
  const selectedDateEntries = useMemo(() => {
    if (!selectedDateStr) return [];
    return entries.filter((e) => e.work_date === selectedDateStr);
  }, [entries, selectedDateStr]);
  const [isLoading, setIsLoading] = useState(true);
  const [reminderTasks, setReminderTasks] = useState<CalendarReminderTask[]>([]);
  // "<taskId>|<YYYY-MM-DD>" of reminders whose work has already been logged: they are no longer shown
  const [doneReminders, setDoneReminders] = useState<Set<string>>(new Set());
  // The reminder the open worklog form was started from; it is cleared only after that worklog is saved
  const reminderBeingLoggedRef = useRef<{ task: CalendarReminderTask; dateStr: string } | null>(null);

  // ── GCal Re-Sync State ───────────────────────────────────────────────────────
  const [isSyncing, setIsSyncing] = useState(false);
  const [cleanSyncRange, setCleanSyncRange] = useState<{ start: string; end: string } | null>(null);
  const [syncProgress, setSyncProgress] = useState<{ current: number; total: number; status: string } | null>(null);
  const [gcalConnected, setGcalConnected] = useState(false);
  const navigate = useNavigate();
  const [editingLog, setEditingLog] = useState<any | null>(null);
  const [viewingLog, setViewingLog] = useState<WorklogEntry | null>(null);
  const [isRecoverModalOpen, setIsRecoverModalOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<string>('');
  const projectTypeColors = useProjectTypeColors(selectedWorkspaceId || sessionUser?.activeWorkspaceId);
  const [workspacesList, setWorkspacesList] = useState<{ id: string; workspace_name: string; invite_code: string }[]>([]);
  const { grants } = useWorkspaceGrants();
  const [usersList, setUsersList] = useState<{id: string; full_name: string; emp_id: string}[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const canCreateWorklog = Boolean(sessionUser && (!selectedUserId || selectedUserId === sessionUser.id));
  const [refreshTrigger, setRefreshTrigger] = 
  useState(0);
  const [holidays, setHolidays] = useState<{ date: string; name: string }[]>([]);

  // ── Week/Multi-Week Specific States & Effects ─────────────────────────────
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'two-weeks'>('month');
  const [showWeekends, setShowWeekends] = useState(true);
  const [showFullDay, setShowFullDay] = useState(false);

  const startHourOffset = showFullDay ? 0 : 7;
  const endHourOffset = showFullDay ? 24 : 19;
  const [currentMinutes, setCurrentMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });
  const { showToast } = useNotification();
  const { t } = useTranslation();
  const [showSidePanel, setShowSidePanel] = useState(true);
  const timelineContainerRef = useRef<HTMLDivElement>(null);
  const hasDraggedRef = useRef(false);
  const [hourHeight, setHourHeight] = useState<number>(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('worklog_calendar_hour_height') : null;
    return saved ? Math.max(50, Math.min(140, Number(saved))) : 80;
  });

  useEffect(() => {
    if (viewMode !== 'week' && viewMode !== 'two-weeks') return;
    const updateTime = () => {
      const now = new Date();
      setCurrentMinutes(now.getHours() * 60 + now.getMinutes());
    };
    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, [viewMode]);

  useEffect(() => {
    if (viewMode === 'week' || viewMode === 'two-weeks') {
      const scrollTarget = Math.max(0, (7.5 * hourHeight));
      setTimeout(() => {
        if (timelineContainerRef.current) {
          timelineContainerRef.current.scrollTop = scrollTarget;
        }
        const containers = document.querySelectorAll('.timeline-container');
        containers.forEach(container => {
          container.scrollTop = scrollTarget;
        });
      }, 50);
    }
  }, [viewMode]);

  // Helper: Find Monday of the week
  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(date.setDate(diff));
  };

  // Week 1 days (Monday to Sunday)
  const week1Days = useMemo(() => {
    const monday = getMonday(currentDate);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(d);
    }
    return days;
  }, [currentDate]);

  // Week 2 days (next Monday to Sunday)
  const week2Days = useMemo(() => {
    const monday = getMonday(currentDate);
    const days = [];
    for (let i = 7; i < 14; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      days.push(d);
    }
    return days;
  }, [currentDate]);

  // Weekend filters based on showWeekends state
  const visibleWeek1Days = useMemo(() => {
    return week1Days.filter(d => showWeekends || (d.getDay() !== 0 && d.getDay() !== 6));
  }, [week1Days, showWeekends]);

  const visibleWeek2Days = useMemo(() => {
    return week2Days.filter(d => showWeekends || (d.getDay() !== 0 && d.getDay() !== 6));
  }, [week2Days, showWeekends]);

  // Format week range string: "Jun 1 – 7, 2026"
  const weekRangeStr = useMemo(() => {
    if (week1Days.length === 0) return '';
    const monday = week1Days[0];
    const sunday = week1Days[6];
    const startMonth = monthNames[monday.getMonth()].slice(0, 3);
    const endMonth = monthNames[sunday.getMonth()].slice(0, 3);
    const startYear = monday.getFullYear();
    const endYear = sunday.getFullYear();
    
    if (startYear !== endYear) {
      return `${startMonth} ${monday.getDate()}, ${startYear} – ${endMonth} ${sunday.getDate()}, ${endYear}`;
    } else if (startMonth !== endMonth) {
      return `${startMonth} ${monday.getDate()} – ${endMonth} ${sunday.getDate()}, ${startYear}`;
    } else {
      return `${startMonth} ${monday.getDate()} – ${sunday.getDate()}, ${startYear}`;
    }
  }, [week1Days]);

  // Format 2-week range string: "Jun 1 – 14, 2026"
  const twoWeeksRangeStr = useMemo(() => {
    if (week1Days.length === 0 || week2Days.length === 0) return '';
    const monday = week1Days[0];
    const sunday = week2Days[6];
    const startMonth = monthNames[monday.getMonth()].slice(0, 3);
    const endMonth = monthNames[sunday.getMonth()].slice(0, 3);
    const startYear = monday.getFullYear();
    const endYear = sunday.getFullYear();
    
    if (startYear !== endYear) {
      return `${startMonth} ${monday.getDate()}, ${startYear} – ${endMonth} ${sunday.getDate()}, ${endYear}`;
    } else if (startMonth !== endMonth) {
      return `${startMonth} ${monday.getDate()} – ${endMonth} ${sunday.getDate()}, ${startYear}`;
    } else {
      return `${startMonth} ${monday.getDate()} – ${sunday.getDate()}, ${startYear}`;
    }
  }, [week1Days, week2Days]);

  const currentTimeTop = ((currentMinutes / 60) - startHourOffset) * hourHeight;

  interface TimedEntryLayout {
    entry: WorklogEntry;
    top: number;
    height: number;
    left: number;
    width: number;
  }

  // Card colours follow the project type colour chosen for the workspace (or its built-in fallback).
  // Overtime keeps a visible cue through a dashed border; its "OT / type" label is unchanged.
  const getCardColorClasses = (entry: WorklogEntry) => {
    const isOT = entry.is_ot || entry.is_implied_ot;
    const typeColor = resolveTypeColor(projectTypeColors, entry.project_type);
    const base = typeBadgeStyle(typeColor) || {};
    return {
      style: { ...base, borderStyle: isOT ? 'dashed' : 'solid' } as CSSProperties,
      badgeStyle: base,
    };
  };

  // Calculate non-overlapping layout for events inside a day
  const getTimedEntriesLayout = (dayEntries: WorklogEntry[], hh: number): TimedEntryLayout[] => {
    const startLimitMin = startHourOffset * 60;
    const endLimitMin = endHourOffset * 60;

    const timed = dayEntries.filter(e => {
      const startMin = parseTimeToMinutes(e.start_time);
      const endMin = parseTimeToMinutes(e.end_time);
      return startMin !== null && endMin !== null && !(startMin === 0 && endMin === 0) && endMin > startMin;
    });

    if (timed.length === 0) return [];

    const items = timed.map(entry => {
      const startMin = parseTimeToMinutes(entry.start_time)!;
      const endMin = parseTimeToMinutes(entry.end_time)!;

      const displayStartMin = Math.max(startLimitMin, Math.min(endLimitMin, startMin));
      const displayEndMin = Math.max(startLimitMin, Math.min(endLimitMin, endMin));
      const rawDurationMin = displayEndMin - displayStartMin;
      const rawHeight = (rawDurationMin / 60) * hh;

      return {
        entry,
        startMin,
        endMin,
        top: ((displayStartMin - startLimitMin) / 60) * hh,
        height: rawDurationMin > 0 ? Math.max(22, rawHeight - 2) : 0,
        user_id: entry.user_id
      };
    }).filter(item => item.height > 0);

    items.sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

    const clusters: (typeof items[number])[][] = [];
    items.forEach(item => {
      let placed = false;
      for (const cluster of clusters) {
        const overlaps = cluster.some(cItem => {
          const timeOverlap = item.startMin < cItem.endMin && cItem.startMin < item.endMin;
          const visualOverlap = item.top < (cItem.top + cItem.height) && cItem.top < (item.top + item.height);
          return timeOverlap || visualOverlap;
        });
        if (overlaps) {
          cluster.push(item);
          placed = true;
          break;
        }
      }
      if (!placed) {
        clusters.push([item]);
      }
    });

    const layouts: TimedEntryLayout[] = [];

    clusters.forEach(cluster => {
      const lanes: { endMin: number; endTop: number }[] = [];
      const itemLanes: number[] = [];

      cluster.forEach((item, index) => {
        let laneIndex = -1;
        for (let l = 0; l < lanes.length; l++) {
          if (item.startMin >= lanes[l].endMin && item.top >= lanes[l].endTop) {
            laneIndex = l;
            lanes[l] = { endMin: item.endMin, endTop: item.top + item.height };
            break;
          }
        }
        if (laneIndex === -1) {
          lanes.push({ endMin: item.endMin, endTop: item.top + item.height });
          laneIndex = lanes.length - 1;
        }
        itemLanes[index] = laneIndex;
      });

      const totalLanes = lanes.length;
      cluster.forEach((item, index) => {
        const lane = itemLanes[index];
        layouts.push({
          entry: item.entry,
          top: item.top,
          height: item.height,
          left: (lane / totalLanes) * 100,
          width: (1 / totalLanes) * 100
        });
      });
    });

    return layouts;
  };

  interface DragState {
    type: 'drag' | 'resize' | 'resize-top';
    entryId: string;
    startWorkDate: string;
    startMin: number;
    endMin: number;
    initialMouseY: number;
    initialMouseX: number;
    currentWorkDate: string;
    currentStartMin: number;
    currentEndMin: number;
  }
  const [dragState, setDragState] = useState<DragState | null>(null);

  const handleDragStart = (e: React.MouseEvent, entry: WorklogEntry) => {
    if (!sessionUser || entry.user_id !== sessionUser.id) return;
    hasDraggedRef.current = false;
    
    // Check if clicking on another button inside the card (e.currentTarget represents the card button itself)
    const closestButton = (e.target as HTMLElement).closest('button');
    if (closestButton && closestButton !== e.currentTarget) return;

    e.preventDefault();

    const startMin = parseTimeToMinutes(entry.start_time) ?? 0;
    const endMin = parseTimeToMinutes(entry.end_time) ?? 0;

    setDragState({
      type: 'drag',
      entryId: entry.id,
      startWorkDate: entry.work_date,
      startMin,
      endMin,
      initialMouseY: e.clientY,
      initialMouseX: e.clientX,
      currentWorkDate: entry.work_date,
      currentStartMin: startMin,
      currentEndMin: endMin
    });
  };

  const handleResizeStart = (e: React.MouseEvent, entry: WorklogEntry) => {
    if (!sessionUser || entry.user_id !== sessionUser.id) return;
    hasDraggedRef.current = false;
    e.preventDefault();
    e.stopPropagation();

    const startMin = parseTimeToMinutes(entry.start_time) ?? 0;
    const endMin = parseTimeToMinutes(entry.end_time) ?? 0;

    setDragState({
      type: 'resize',
      entryId: entry.id,
      startWorkDate: entry.work_date,
      startMin,
      endMin,
      initialMouseY: e.clientY,
      initialMouseX: e.clientX,
      currentWorkDate: entry.work_date,
      currentStartMin: startMin,
      currentEndMin: endMin
    });
  };

  const handleResizeTopStart = (e: React.MouseEvent, entry: WorklogEntry) => {
    if (!sessionUser || entry.user_id !== sessionUser.id) return;
    hasDraggedRef.current = false;
    e.preventDefault();
    e.stopPropagation();

    const startMin = parseTimeToMinutes(entry.start_time) ?? 0;
    const endMin = parseTimeToMinutes(entry.end_time) ?? 0;

    setDragState({
      type: 'resize-top',
      entryId: entry.id,
      startWorkDate: entry.work_date,
      startMin,
      endMin,
      initialMouseY: e.clientY,
      initialMouseX: e.clientX,
      currentWorkDate: entry.work_date,
      currentStartMin: startMin,
      currentEndMin: endMin
    });
  };

  useEffect(() => {
    if (!dragState) return;

    const handleMouseMove = (e: MouseEvent) => {
      const grids = Array.from(document.querySelectorAll('.columns-grid'));
      if (grids.length === 0) return;

      const clientY = e.clientY;
      const clientX = e.clientX;

      let hoveredGrid = grids[0];

      for (let i = 0; i < grids.length; i++) {
        const r = grids[i].getBoundingClientRect();
        if (clientY >= r.top && clientY <= r.bottom) {
          hoveredGrid = grids[i];
          break;
        }
      }

      const rect = hoveredGrid.getBoundingClientRect();
      const deltaY = clientY - dragState.initialMouseY;
      const deltaX = clientX - dragState.initialMouseX;
      if (Math.abs(deltaY) > 5 || Math.abs(deltaX) > 5) {
        hasDraggedRef.current = true;
      }
      const deltaMin = Math.round(((deltaY / hourHeight) * 60) / 15) * 15;

      let targetDays = visibleWeek1Days;
      if (viewMode === 'two-weeks') {
        targetDays = [...visibleWeek1Days, ...visibleWeek2Days];
      }

      if (dragState.type === 'drag') {
        const xInGrid = clientX - rect.left;
        const colWidth = rect.width / targetDays.length;
        const colIndex = Math.max(0, Math.min(targetDays.length - 1, Math.floor(xInGrid / colWidth)));
        const newDateStr = formatDateToYMD(targetDays[colIndex]);
        const duration = dragState.endMin - dragState.startMin;

        if (duration === 0) {
          setDragState(prev => prev ? {
            ...prev,
            currentWorkDate: newDateStr
          } : null);
          return;
        }

        let newStartMin = dragState.startMin + deltaMin;
        let newEndMin = dragState.endMin + deltaMin;

        const startLimit = startHourOffset * 60;
        const endLimit = endHourOffset * 60;

        if (newStartMin < startLimit) {
          newStartMin = startLimit;
          newEndMin = startLimit + duration;
        }
        if (newEndMin > endLimit) {
          newEndMin = endLimit;
          newStartMin = endLimit - duration;
        }

        setDragState(prev => prev ? {
          ...prev,
          currentWorkDate: newDateStr,
          currentStartMin: newStartMin,
          currentEndMin: newEndMin
        } : null);
      } else if (dragState.type === 'resize') {
        let newEndMin = dragState.endMin + deltaMin;
        newEndMin = Math.max(dragState.startMin + 15, Math.min(endHourOffset * 60, newEndMin));

        setDragState(prev => prev ? {
          ...prev,
          currentEndMin: newEndMin
        } : null);
      } else if (dragState.type === 'resize-top') {
        let newStartMin = dragState.startMin + deltaMin;
        newStartMin = Math.max(startHourOffset * 60, Math.min(dragState.endMin - 15, newStartMin));

        setDragState(prev => prev ? {
          ...prev,
          currentStartMin: newStartMin
        } : null);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      const touch = e.touches[0];

      const grids = Array.from(document.querySelectorAll('.columns-grid'));
      if (grids.length === 0) return;

      const clientY = touch.clientY;
      const clientX = touch.clientX;

      let hoveredGrid = grids[0];

      for (let i = 0; i < grids.length; i++) {
        const r = grids[i].getBoundingClientRect();
        if (clientY >= r.top && clientY <= r.bottom) {
          hoveredGrid = grids[i];
          break;
        }
      }

      const rect = hoveredGrid.getBoundingClientRect();
      const deltaY = clientY - dragState.initialMouseY;
      const deltaX = clientX - dragState.initialMouseX;
      if (Math.abs(deltaY) > 5 || Math.abs(deltaX) > 5) {
        hasDraggedRef.current = true;
      }
      const deltaMin = Math.round(((deltaY / hourHeight) * 60) / 15) * 15;

      let targetDays = visibleWeek1Days;
      if (viewMode === 'two-weeks') {
        targetDays = [...visibleWeek1Days, ...visibleWeek2Days];
      }

      if (dragState.type === 'drag') {
        const xInGrid = clientX - rect.left;
        const colWidth = rect.width / targetDays.length;
        const colIndex = Math.max(0, Math.min(targetDays.length - 1, Math.floor(xInGrid / colWidth)));
        const newDateStr = formatDateToYMD(targetDays[colIndex]);
        const duration = dragState.endMin - dragState.startMin;

        if (duration === 0) {
          setDragState(prev => prev ? {
            ...prev,
            currentWorkDate: newDateStr
          } : null);
          return;
        }

        let newStartMin = dragState.startMin + deltaMin;
        let newEndMin = dragState.endMin + deltaMin;

        const startLimit = startHourOffset * 60;
        const endLimit = endHourOffset * 60;

        if (newStartMin < startLimit) {
          newStartMin = startLimit;
          newEndMin = startLimit + duration;
        }
        if (newEndMin > endLimit) {
          newEndMin = endLimit;
          newStartMin = endLimit - duration;
        }

        setDragState(prev => prev ? {
          ...prev,
          currentWorkDate: newDateStr,
          currentStartMin: newStartMin,
          currentEndMin: newEndMin
        } : null);
      } else if (dragState.type === 'resize') {
        let newEndMin = dragState.endMin + deltaMin;
        newEndMin = Math.max(dragState.startMin + 15, Math.min(endHourOffset * 60, newEndMin));

        setDragState(prev => prev ? {
          ...prev,
          currentEndMin: newEndMin
        } : null);
      } else if (dragState.type === 'resize-top') {
        let newStartMin = dragState.startMin + deltaMin;
        newStartMin = Math.max(startHourOffset * 60, Math.min(dragState.endMin - 15, newStartMin));

        setDragState(prev => prev ? {
          ...prev,
          currentStartMin: newStartMin
        } : null);
      }
    };

    const handleMouseUp = async () => {
      const sessionStr = localStorage.getItem('worklog_session');
      const session = sessionStr ? JSON.parse(sessionStr) : null;
      const changed = dragState.currentWorkDate !== dragState.startWorkDate || 
                      dragState.currentStartMin !== dragState.startMin || 
                      dragState.currentEndMin !== dragState.endMin;

      const targetEntryId = dragState.entryId;
      const finalWorkDate = dragState.currentWorkDate;
      const finalStartMin = dragState.currentStartMin;
      const finalEndMin = dragState.currentEndMin;

      setDragState(null);

      if (changed) {
        const duration = dragState.endMin - dragState.startMin;
        const updates: any = {
          work_date: finalWorkDate
        };

        if (duration > 0) {
          const formatMinToTimeStr = (minutes: number) => {
            const h = Math.floor(minutes / 60);
            const m = minutes % 60;
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
          };

          updates.start_time = formatMinToTimeStr(finalStartMin);
          updates.end_time = formatMinToTimeStr(finalEndMin);
          updates.total_hours = (finalEndMin - finalStartMin) / 60;
        }

        try {
          const { error } = await supabase
            .from('col_worklog')
            .update(updates)
            .eq('id', targetEntryId)
            .eq('workspace_id', session?.activeWorkspaceId);

          if (error) {
            showToast('Error updating worklog: ' + error.message, 'error');
          } else {
            showToast('Worklog updated successfully!', 'success');
            syncWorklogToGCal(targetEntryId, 'update').catch(err => {
              console.warn('[GCal Sync] Drag-drop sync failed:', err);
            });
            setRefreshTrigger(prev => prev + 1);
          }
        } catch (err: any) {
          showToast('Error updating worklog: ' + err.message, 'error');
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [dragState, visibleWeek1Days, visibleWeek2Days, viewMode, hourHeight, showFullDay]);

  // Virtual entries for rendering during dynamic drags
  const displayedEntries = useMemo(() => {
    if (!dragState) return entries;
    return entries.map(e => {
      if (e.id === dragState.entryId) {
        const duration = dragState.endMin - dragState.startMin;
        if (duration === 0) {
          return {
            ...e,
            work_date: dragState.currentWorkDate
          };
        }
        const startH = Math.floor(dragState.currentStartMin / 60);
        const startM = dragState.currentStartMin % 60;
        const endH = Math.floor(dragState.currentEndMin / 60);
        const endM = dragState.currentEndMin % 60;
        
        return {
          ...e,
          work_date: dragState.currentWorkDate,
          start_time: `${String(startH).padStart(2, '0')}:${String(startM).padStart(2, '0')}:00`,
          end_time: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}:00`,
          total_hours: (dragState.currentEndMin - dragState.currentStartMin) / 60
        };
      }
      return e;
    });
  }, [entries, dragState]);

  // Reusable Week Grid component for Week View and 2-Week View
  const renderWeekGrid = (daysList: Date[], weekTitle?: string) => {
    return (
      <div className="flex flex-col flex-1 mt-4 first:mt-0">
        {weekTitle && (
          <h3 className="text-[11px] font-black text-indigo-400 mb-3 font-mono uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            {weekTitle}
          </h3>
        )}

        {/* Week View Header Row */}
        <div className="flex border-b border-theme-border/40 pb-2 mb-2 select-none sticky top-0 bg-theme-surface-tertiary dark:bg-slate-900/95 backdrop-blur-md z-40 pt-2">
          <div className="w-14 flex-shrink-0" />
          <div className="grid gap-1 flex-1 text-center" style={{ gridTemplateColumns: `repeat(${daysList.length}, minmax(0, 1fr))` }}>
            {daysList.map((dayDate, idx) => {
              const dStr = formatDateToYMD(dayDate);
              const isToday = formatDateToYMD(new Date()) === dStr;
              const isSelected = selectedDateStr === dStr;
              const dayOfWeek = dayDate.getDay();
              const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
              const holiday = holidays.find((h) => h.date === dStr);
              
              return (
                <div
                  key={idx}
                  onClick={() => handleDayClick(dayDate)}
                  className={cn(
                    "flex flex-col items-center py-1.5 rounded-xl transition-all hover:bg-theme-surface-secondary/60 cursor-pointer border relative group",
                    isSelected 
                      ? "bg-indigo-500/15 border-indigo-500/30 shadow-sm" 
                      : (idx % 2 === 0 
                          ? "bg-theme-surface-secondary/15 dark:bg-slate-900/20 border-transparent" 
                          : "border-transparent")
                  )}
                >
                  <span className={cn(
                    "text-[10px] font-bold tracking-wider uppercase",
                    isWeekend ? "text-rose-400" : "text-theme-text-secondary"
                  )}>
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek]}
                  </span>
                  <span className={cn(
                    "text-sm font-black font-mono w-7 h-7 flex items-center justify-center rounded-full mt-1",
                    isToday 
                      ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20 animate-pulse-slow" 
                      : holiday 
                        ? "text-rose-400 font-extrabold"
                        : "text-theme-text"
                  )}>
                    {dayDate.getDate()}
                  </span>
                  {holiday && (
                    <span className="text-[7px] font-bold text-rose-400 truncate max-w-full px-0.5 mt-0.5 animate-pulse" title={holiday.name}>
                      🎉 HD
                    </span>
                  )}
                  {canCreateWorklog && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCreateNewLog(dStr);
                      }}
                      className="mt-1.5 p-0.5 px-2 rounded-full bg-indigo-500/10 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-500 dark:text-indigo-400 hover:scale-105 active:scale-95 transition-all shadow-sm z-10 cursor-pointer flex items-center gap-0.5 text-[8px] font-extrabold uppercase tracking-wider"
                      title={`สร้างใบงานสำหรับวันที่ ${dStr}`}
                    >
                      <Plus size={8} strokeWidth={3} />
                      <span>Add</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* All-Day / Unspecified Section */}
        <div className="flex border-b border-theme-border/40 pb-2 mb-2 select-none">
          <div className="w-14 flex-shrink-0 flex items-center justify-end pr-2 text-[9px] font-bold text-theme-text-muted uppercase tracking-wider text-right leading-none">
            All Day
          </div>
          <div className="grid gap-1 flex-1" style={{ gridTemplateColumns: `repeat(${daysList.length}, minmax(0, 1fr))` }}>
            {daysList.map((dayDate, idx) => {
              const dStr = formatDateToYMD(dayDate);
              const dayEntries = displayedEntries.filter((e) => e.work_date === dStr);
              const allDayEntries = dayEntries.filter(e => {
                const startMin = parseTimeToMinutes(e.start_time);
                const endMin = parseTimeToMinutes(e.end_time);
                return startMin === null || endMin === null || (startMin === 0 && endMin === 0) || endMin <= startMin;
              });

              return (
                <div 
                  key={idx} 
                  className={cn(
                    "flex flex-col gap-1 p-1 rounded-lg min-h-[44px] justify-start border border-theme-border/5",
                    idx % 2 === 0 
                      ? "bg-theme-surface-secondary/40 dark:bg-slate-900/40" 
                      : "bg-theme-surface-secondary/10 dark:bg-slate-900/10"
                  )}
                >
                  {(remindersByDate[dStr] ?? []).map((r) => (
                    <button
                      key={`reminder-${r.id}`}
                      type="button"
                      onClick={() => canCreateWorklog && handleLogReminder(r, dStr)}
                      title={`${r.title}${r.start_time ? ` (${r.start_time.slice(0, 5)})` : ''}`}
                      className="text-[9px] font-bold px-1.5 py-0.5 rounded text-left truncate border border-dashed border-amber-500/60 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-all"
                    >
                      ⏰ {r.start_time ? `${r.start_time.slice(0, 5)} ` : ''}{r.title}
                    </button>
                  ))}
                  {allDayEntries.map(e => {
                    const isBeingDragged = dragState?.entryId === e.id;
                    const cardColor = getCardColorClasses(e);
                    return (
                      <button
                        key={e.id}
                        onMouseDown={(evt) => handleDragStart(evt, e)}
                        onTouchStart={(evt) => {
                          if (evt.touches.length === 0) return;
                          const touch = evt.touches[0];
                          handleDragStart({
                            clientX: touch.clientX,
                            clientY: touch.clientY,
                            preventDefault: () => evt.preventDefault(),
                            target: evt.target,
                            currentTarget: evt.currentTarget
                          } as any, e);
                        }}
                        onClick={() => {
                          if (hasDraggedRef.current) return;
                          if (sessionUser && e.user_id === sessionUser.id) {
                            setEditingLog(e);
                          } else {
                            setViewingLog(e);
                          }
                          handleDayClick(dayDate);
                        }}
                        style={isBeingDragged ? undefined : cardColor.style}
                        className={cn(
                          "text-[9px] font-bold px-1.5 py-0.5 rounded text-left truncate border shadow-sm",
                          isBeingDragged
                            ? "z-50 shadow-2xl opacity-90 scale-[1.02] border-indigo-500 cursor-grabbing bg-indigo-500 text-white"
                            : "transition-all active:scale-95 cursor-grab"
                        )}
                        title={`${e.project_type || 'Other'} | ${e.project_name}: ${e.action_name}`}
                      >
                        {e.project_name}: {e.action_name}
                      </button>
                    );
                  })}
                  {allDayEntries.length === 0 && (remindersByDate[dStr] ?? []).length === 0 && (
                    <span className="text-[9px] text-theme-text-muted/30 text-center my-auto italic select-none">-</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Scrollable Hourly Grid */}
        <div className="timeline-container flex-1 min-h-[500px] h-[600px] lg:h-[660px] overflow-y-auto custom-scrollbar relative border border-theme-border/30 rounded-xl bg-theme-surface-secondary/10 dark:bg-theme-surface-secondary/5">
          <div className="relative" style={{ height: `${(endHourOffset - startHourOffset) * hourHeight}px` }}>
            {/* Hour Lines & Labels */}
            {Array.from({ length: endHourOffset - startHourOffset }).map((_, idx) => {
              const h = startHourOffset + idx;
              const label = `${String(h).padStart(2, '0')}:00`;
              return (
                <div key={h} className="absolute left-0 right-0 border-t border-theme-border/15" style={{ top: `${idx * hourHeight}px`, height: `${hourHeight}px` }}>
                  <span className="absolute left-0 w-12 text-right pr-2 text-[9px] font-mono text-theme-text-muted/80 -mt-2">
                    {label}
                  </span>
                </div>
              );
            })}

            {/* Columns for active days */}
            <div className="columns-grid ml-14 h-full relative grid select-none" style={{ gridTemplateColumns: `repeat(${daysList.length}, minmax(0, 1fr))` }}>
              {daysList.map((dayDate, idx) => {
                const dStr = formatDateToYMD(dayDate);
                const dayEntries = displayedEntries.filter((e) => e.work_date === dStr);
                const timedLayouts = getTimedEntriesLayout(dayEntries, hourHeight);
                const isTodayColumn = formatDateToYMD(new Date()) === dStr;
                
                return (
                  <div 
                    key={idx} 
                    className={cn(
                      "relative h-full border-r border-theme-border/25 last:border-r-0 hover:bg-theme-surface-secondary/5 transition-colors cursor-pointer",
                      isTodayColumn 
                        ? "bg-indigo-500/5 dark:bg-indigo-500/3" 
                        : (idx % 2 === 0 
                            ? "bg-theme-surface-secondary/20 dark:bg-slate-900/30" 
                            : "bg-transparent")
                    )}
                    onClick={(e) => {
                      if (e.target === e.currentTarget) {
                        handleDayClick(dayDate);
                      }
                    }}
                  >
                    {/* Timed event cards */}
                    {timedLayouts.map(({ entry, top, height, left, width }) => {
                      const isBeingDragged = dragState?.entryId === entry.id;
                      const cardColor = getCardColorClasses(entry);
                      return (
                        <button
                          key={entry.id}
                          onMouseDown={(evt) => handleDragStart(evt, entry)}
                          onTouchStart={(evt) => {
                            if (evt.touches.length === 0) return;
                            const touch = evt.touches[0];
                            handleDragStart({
                              clientX: touch.clientX,
                              clientY: touch.clientY,
                              preventDefault: () => evt.preventDefault(),
                              target: evt.target,
                              currentTarget: evt.currentTarget
                            } as any, entry);
                          }}
                          onClick={() => {
                            if (hasDraggedRef.current) return;
                            if (sessionUser && entry.user_id === sessionUser.id) {
                              setEditingLog(entry);
                            } else {
                              setViewingLog(entry);
                            }
                            handleDayClick(dayDate);
                          }}
                          style={{
                            ...(isBeingDragged ? {} : cardColor.style),
                            top: `${top}px`,
                            height: `${height}px`,
                            left: width < 100 ? `calc(${left}% + 1px)` : `${left}%`,
                            width: width < 100 ? `calc(${width}% - 2px)` : `${width}%`
                          }}
                          className={cn(
                            "absolute rounded-lg p-1.5 border text-left overflow-hidden group flex flex-col justify-between select-none !transition-all hover:scale-[0.98] hover:shadow-lg hover:z-20 active:scale-95 cursor-grab",
                            isBeingDragged 
                              ? "z-50 shadow-2xl opacity-90 scale-[1.02] border-indigo-500 cursor-grabbing bg-indigo-500/20 text-indigo-300 !transition-none"
                              : ""
                          )}
                          title={`${entry.project_type || 'Other'} | ${entry.project_name}\n${entry.action_name}\n${entry.start_time?.slice(0, 5)} - ${entry.end_time?.slice(0, 5)} (${entry.total_hours}h)`}
                        >
                          <div className="leading-none overflow-hidden flex-1 w-full">
                            {/* Project Type Badge */}
                            <span
                              className="text-[7px] font-black uppercase tracking-wider px-1 py-0.2 rounded border w-fit block mb-1 select-none"
                              style={cardColor.badgeStyle}
                            >
                              {(entry.is_ot || entry.is_implied_ot) ? `OT / ${entry.project_type || 'Other'}` : (entry.project_type || 'Other')}
                            </span>
                            {/* Action Name */}
                            <span className="text-[9px] font-bold text-theme-text block truncate mt-0.5 leading-tight">
                              {entry.action_name}
                            </span>
                            {/* Project Name */}
                            <span className="text-[8px] font-extrabold text-theme-text-secondary block truncate mt-0.5 uppercase tracking-tight opacity-90">
                              {entry.project_name}
                            </span>
                            {/* Description Details */}
                            {entry.description && height >= 55 && (
                              <p 
                                className="text-[8px] opacity-75 mt-1.5 leading-normal break-words text-theme-text-muted select-none font-medium"
                                style={{
                                  display: '-webkit-box',
                                  WebkitBoxOrient: 'vertical',
                                  WebkitLineClamp: height >= 95 ? 3 : (height >= 70 ? 2 : 1),
                                  overflow: 'hidden'
                                }}
                              >
                                {entry.description}
                              </p>
                            )}
                          </div>
                          {height >= 28 && (
                            <div className="text-[8px] font-mono opacity-80 mt-auto pt-0.5 flex justify-between items-center w-full border-t border-theme-border/5">
                              <span className="truncate">{entry.start_time?.slice(0, 5)}-{entry.end_time?.slice(0, 5)}</span>
                              <span className="font-bold shrink-0">{entry.total_hours}h</span>
                            </div>
                          )}

                          {/* Resize edge handle (bottom) */}
                          {sessionUser && entry.user_id === sessionUser.id && (
                            <div 
                              className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize z-30 group-hover:bg-indigo-500/30 dark:group-hover:bg-indigo-500/20 transition-colors"
                              onMouseDown={(evt) => handleResizeStart(evt, entry)}
                              onTouchStart={(evt) => {
                                if (evt.touches.length === 0) return;
                                const touch = evt.touches[0];
                                handleResizeStart({
                                  clientX: touch.clientX,
                                  clientY: touch.clientY,
                                  preventDefault: () => evt.preventDefault(),
                                  stopPropagation: () => evt.stopPropagation()
                                } as any, entry);
                              }}
                            />
                          )}

                          {/* Resize edge handle (top) */}
                          {sessionUser && entry.user_id === sessionUser.id && (
                            <div 
                              className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize z-30 group-hover:bg-indigo-500/30 dark:group-hover:bg-indigo-500/20 transition-colors"
                              onMouseDown={(evt) => handleResizeTopStart(evt, entry)}
                              onTouchStart={(evt) => {
                                if (evt.touches.length === 0) return;
                                const touch = evt.touches[0];
                                handleResizeTopStart({
                                  clientX: touch.clientX,
                                  clientY: touch.clientY,
                                  preventDefault: () => evt.preventDefault(),
                                  stopPropagation: () => evt.stopPropagation()
                                } as any, entry);
                              }}
                            />
                          )}
                        </button>
                      );
                    })}

                    {/* Today line indicator */}
                    {isTodayColumn && currentMinutes >= (startHourOffset * 60) && currentMinutes <= (endHourOffset * 60) && (
                      <div 
                        className="absolute left-0 right-0 border-t-2 border-rose-500 z-10 pointer-events-none flex items-center"
                        style={{ top: `${currentTimeTop}px` }}
                      >
                        <div className="w-1.5 h-1.5 rounded-full bg-rose-500 -ml-0.75 shadow-sm" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const [syncAlert, setSyncAlert] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'warning' | 'error' | 'info';
    isConfirm?: boolean;
    onConfirm?: () => void;
  } | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Month boundary strings for filtering
  const monthStart = `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const monthEnd = `${year}-${String(month + 1).padStart(2, '0')}-${String(new Date(year, month + 1, 0).getDate()).padStart(2, '0')}`;

  // ── Sync stats for current month (current user only) ─────────────────────────
  const currentMonthEntries = useMemo(() => {
    const targetId = selectedUserId || sessionUser?.id;
    return entries.filter(
      (e) => e.user_id === targetId && e.work_date >= monthStart && e.work_date <= monthEnd
    );
  }, [entries, selectedUserId, sessionUser, monthStart, monthEnd]);

  const syncedCount = useMemo(() => currentMonthEntries.filter((e) => !!e.gcal_event_id).length, [currentMonthEntries]);
  const unsyncedEntries = useMemo(() => currentMonthEntries.filter((e) => !e.gcal_event_id), [currentMonthEntries]);
  // ─────────────────────────────────────────────────────────────────────────────

  // Load Session on Mount
  useEffect(() => {
    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) {
      navigate('/login');
      return;
    }
    const session = JSON.parse(sessionStr);
    setSessionUser(session);
    if (!selectedUserId) {
      setSelectedUserId(session.id);
    }
  }, [navigate]);

  // Load viewable workspaces (own + granted)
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
        .map(g => ({
          id: g.workspace_id,
          workspace_name: g.workspace_name || 'Granted Workspace',
          invite_code: g.invite_code || ''
        }));

      const list = [];
      if (ownWs) list.push(ownWs);
      list.push(...grantedWs);
      
      const uniqueList = list.filter((item, index, self) =>
        index === self.findIndex((t) => t.id === item.id)
      );

      setWorkspacesList(uniqueList);
    }
  }, [sessionUser, grants]);

  // Load users for the selected workspace
  useEffect(() => {
    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) return;
    const session = JSON.parse(sessionStr);

    let targetWorkspaceId = selectedWorkspaceId;
    if (!targetWorkspaceId && session.activeWorkspaceId) {
      targetWorkspaceId = session.activeWorkspaceId;
      setSelectedWorkspaceId(targetWorkspaceId);
    }

    if (targetWorkspaceId) {
      const wsId = targetWorkspaceId;
      const isSystemAdmin = session.role === 'admin' && (!wsId || wsId === 'N/A');
      
      if (session.role === 'admin' || session.workspaceRole === 'admin') {
        if (isSystemAdmin) {
          supabase.from('users').select('id, full_name, emp_id').order('full_name').then(({ data }) => {
            if (data) setUsersList(data);
          });
        } else {
          supabase
            .from('workspace_users')
            .select('users(id, full_name, emp_id)')
            .eq('workspace_id', wsId)
            .then(({ data }) => {
              if (data) {
                const users = data.map((row: any) => row.users).filter(Boolean);
                setUsersList(users);
              }
            });
        }
      } else {
        supabase
          .from('workspace_users')
          .select('users(id, full_name, emp_id)')
          .eq('workspace_id', wsId)
          .then(({ data }) => {
            if (data) {
              const users = data.map((row: any) => row.users).filter(Boolean);
              setUsersList(users);
            }
          });
      }
    }
  }, [sessionUser, selectedWorkspaceId]);

  // Re-fetch on session refresh only. Navigating to this page (route mount) and a
  // manual browser refresh already trigger a fresh load on their own; re-fetching on
  // every bare window 'focus' event was too aggressive — it fired on any brief
  // alt-tab or window switch while this page just sat open in the background.
  useEffect(() => {
    const handleRefresh = () => {
      setRefreshTrigger((prev) => prev + 1);
    };
    window.addEventListener('worklog_session_refreshed', handleRefresh);
    return () => {
      window.removeEventListener('worklog_session_refreshed', handleRefresh);
    };
  }, []);

  // Reminder occurrences for the visible window (previous, current and next month, like the worklog fetch).
  const visibleYear = currentDate.getFullYear();
  const visibleMonth = currentDate.getMonth();
  const remindersByDate: Record<string, CalendarReminderTask[]> = {};
  if (reminderTasks.length > 0) {
    const from = formatRecurrenceYMD(new Date(visibleYear, visibleMonth - 1, 1));
    const to = formatRecurrenceYMD(new Date(visibleYear, visibleMonth + 2, 0));
    // A reminder is also treated as done when that day already has a worklog that starts with the task's title:
    // "Log this task" copies the title into the description, so this covers work logged before the done-mark existed.
    const loggedTextByDate = new Map<string, string[]>();
    for (const entry of entries) {
      const text = (entry.description || '').trim();
      if (!text) continue;
      const list = loggedTextByDate.get(entry.work_date);
      if (list) list.push(text); else loggedTextByDate.set(entry.work_date, [text]);
    }
    for (const task of reminderTasks) {
      const title = task.title.trim();
      for (const dateStr of occurrencesInRange(task, from, to)) {
        if (doneReminders.has(`${task.id}|${dateStr}`)) continue;
        if (title && loggedTextByDate.get(dateStr)?.some((text) => text.startsWith(title))) continue;
        const list = remindersByDate[dateStr] ?? [];
        list.push(task);
        remindersByDate[dateStr] = list;
      }
    }
  }

  useEffect(() => {
    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) return;
    const session = JSON.parse(sessionStr);
    const workspaceId = selectedWorkspaceId || session.activeWorkspaceId;
    let cancelled = false;
    (async () => {
      // Reminders are personal: only on the user's own calendar.
      if (!workspaceId || workspaceId === 'N/A' || (selectedUserId && selectedUserId !== session.id)) {
        if (!cancelled) setReminderTasks([]);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('tb_routine_task')
          .select('id, created_by, gcal_event_id, title, description, start_time, end_time, frequency_type, recurrence_interval, days_of_week, day_of_month, month_of_year, monthly_mode, week_position, start_date, recurrence_end_type, recurrence_end_date, recurrence_count, created_at')
          .eq('workspace_id', workspaceId)
          .eq('created_by', session.id)
          .eq('is_active', true)
          .eq('save_to_calendar', true);
        if (error) throw error;
        if (!cancelled) setReminderTasks((data || []) as CalendarReminderTask[]);
      } catch (err) {
        console.warn('[Calendar] Failed to load to-do reminders:', err);
        if (!cancelled) setReminderTasks([]);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedUserId, selectedWorkspaceId, refreshTrigger]);

  // Days of the visible window whose reminder was already logged (the To-do list's per-day checkmark),
  // so a logged reminder stays hidden after a reload.
  useEffect(() => {
    if (reminderTasks.length === 0) return;
    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) return;
    const session = JSON.parse(sessionStr);
    const from = formatRecurrenceYMD(new Date(visibleYear, visibleMonth - 1, 1));
    const to = formatRecurrenceYMD(new Date(visibleYear, visibleMonth + 2, 0));
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('tb_routine_task_completion')
        .select('task_id, completed_date')
        .in('task_id', reminderTasks.map((task) => task.id))
        .eq('user_id', session.id)
        .gte('completed_date', from)
        .lte('completed_date', to);
      if (error) {
        console.warn('[Calendar] Failed to load completed reminders:', error);
        return;
      }
      if (!cancelled) {
        setDoneReminders(new Set(((data || []) as { task_id: string; completed_date: string }[]).map((r) => `${r.task_id}|${r.completed_date.slice(0, 10)}`)));
      }
    })();
    return () => { cancelled = true; };
  }, [reminderTasks, visibleYear, visibleMonth]);

  // The worklog for a reminder was saved: mark that day done and take the reminder off Google Calendar too,
  // otherwise the calendar would show the reminder AND the logged work as two separate jobs.
  const completeReminder = async (task: CalendarReminderTask, dateStr: string) => {
    const key = `${task.id}|${dateStr}`;
    setDoneReminders((prev) => new Set(prev).add(key));
    const sessionStr = localStorage.getItem('worklog_session');
    const session = sessionStr ? JSON.parse(sessionStr) : null;
    if (!session?.id) return;

    const { doneError, gcalError } = await completeRoutineOccurrence(task, dateStr, session.id);
    if (doneError) {
      console.warn('[Calendar] Failed to mark reminder as done:', doneError);
      showToast('บันทึกงานแล้ว แต่ยังซ่อนใบงานร่างไม่สำเร็จ: ' + doneError, 'warning');
    }
    if (gcalError) {
      console.warn('[Calendar] Failed to remove the reminder from Google Calendar:', gcalError);
      showToast('บันทึกงานแล้ว แต่ลบใบงานร่างออกจาก Google Calendar ไม่สำเร็จ กรุณาลบเองหากแสดงซ้ำ', 'warning');
    }
  };

  // Open the worklog form for a reminder, in the workspace being viewed (not necessarily the active one),
  // so the user can add Type / Project / Action on the day.
  const handleLogReminder = (task: CalendarReminderTask, dateStr: string) => {
    reminderBeingLoggedRef.current = { task, dateStr };
    const description = task.description ? `${task.title}
${task.description}` : task.title;
    const toTime = (value: string | null) => (value ? (value.length === 5 ? `${value}:00` : value.slice(0, 8)) : undefined);
    handleCreateNewLog(dateStr, {
      description,
      startTime: toTime(task.start_time),
      endTime: task.start_time
        ? (toTime(task.end_time) ?? `${String(Math.min(23, Number(task.start_time.slice(0, 2)) + 1)).padStart(2, '0')}:${task.start_time.slice(3, 5)}:00`)
        : undefined,
    });
  };

  // Main worklog fetching effect
  useEffect(() => {
    const sessionStr = localStorage.getItem('worklog_session');
    if (!sessionStr) return;
    const session = JSON.parse(sessionStr);

    const targetWorkspaceId = selectedWorkspaceId || session.activeWorkspaceId;
    const currentTargetId = selectedUserId || session.id;

    const targetYear = currentDate.getFullYear();
    const targetMonth = currentDate.getMonth();

    // Query 1 month before and 1 month after to cover calendar grid padding and week views
    const fetchStartDate = new Date(targetYear, targetMonth - 1, 1);
    const fetchEndDate = new Date(targetYear, targetMonth + 2, 0);
    const startDateStr = formatDateToYMD(fetchStartDate);
    const endDateStr = formatDateToYMD(fetchEndDate);

    async function fetchMonthEntries() {
      try {
        setIsLoading(true);
        await ensureValidSupabaseSession();

        let query = supabase
          .from('col_worklog')
          .select('*')
          .eq('user_id', currentTargetId)
          .gte('work_date', startDateStr)
          .lte('work_date', endDateStr)
          .order('work_date', { ascending: true });

        if (targetWorkspaceId && targetWorkspaceId !== 'N/A') {
          query = query.eq('workspace_id', targetWorkspaceId);
        }

        const { data, error } = await query;

        if (error) {
          console.error('Error fetching calendar entries:', error);
        } else if (data) {
          const mapped = data.map((item: any) => ({
            ...item,
            total_hours: parseFloat(item.total_hours)
          }));
          setEntries(mapped);
        }
      } catch (err) {
        console.error('Error in fetchMonthEntries:', err);
      } finally {
        setIsLoading(false);
      }
    }

    async function fetchHolidays() {
      try {
        const { data, error } = await supabase
          .from('tb_master_holiday')
          .select('*');
        if (error) {
          console.error('Error fetching holidays:', error);
        } else if (data) {
          setHolidays(data);
        }
      } catch (err) {
        console.error('Error in fetchHolidays:', err);
      }
    }

    if (currentTargetId && targetWorkspaceId) {
      fetchMonthEntries();
      fetchHolidays();
    }
  }, [selectedUserId, selectedWorkspaceId, refreshTrigger, currentDate, sessionUser]);


  // ── Check GCal connection whenever session user is loaded ─────────────────────
  useEffect(() => {
    if (!sessionUser?.id) return;
    googleCalendar.checkSessionReady(sessionUser.id).then(({ ready, syncEnabled }) => {
      setGcalConnected(syncEnabled && ready);
    });
  }, [sessionUser]);

  // ── Google Calendar Connect/OAuth Redirection ──────────────────────────────
  const handleConnectGCal = () => {
    localStorage.setItem('gcal_pending_origin', '/calendar');
    window.location.href = googleCalendar.getAuthUrl();
  };

  // ── Month Re-Sync Handler ─────────────────────────────────────────────────────
  const handleMonthResync = async () => {
    if (isSyncing) return;
    if (!gcalConnected) {
      setSyncAlert({
        isOpen: true,
        title: 'Google Calendar ยังไม่ได้เชื่อมต่อ',
        message: 'Google Calendar ยังไม่ได้เชื่อมต่อ หรือ Session หมดอายุ\nต้องการเชื่อมต่อระบบ Google Calendar ตอนนี้เลยหรือไม่?',
        type: 'warning',
        isConfirm: true,
        onConfirm: () => {
          handleConnectGCal();
        }
      });
      return;
    }

    const toSync = unsyncedEntries;
    if (toSync.length === 0) {
      setSyncAlert({
        isOpen: true,
        title: 'ซิงค์ข้อมูลครบถ้วนแล้ว',
        message: `ใบงานในเดือนนี้ได้รับการซิงค์ไปยัง Google Calendar ครบทั้งหมดแล้ว (${syncedCount}/${currentMonthEntries.length} ใบ)`,
        type: 'success'
      });
      return;
    }

    setIsSyncing(true);
    setSyncProgress({ current: 0, total: toSync.length, status: 'กำลังเริ่ม...' });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < toSync.length; i++) {
      const entry = toSync[i];
      setSyncProgress({
        current: i + 1,
        total: toSync.length,
        status: `${entry.work_date} — ${entry.project_name.length > 30 ? entry.project_name.slice(0, 30) + '...' : entry.project_name}`
      });

      try {
        await syncWorklogToGCal(entry.id, 'insert');
        successCount++;
      } catch (err) {
        console.warn(`[Re-Sync] Failed for entry ${entry.id}:`, err);
        failCount++;
      }

      // Small delay to avoid rate limiting Google Calendar API
      await new Promise((r) => setTimeout(r, 300));
    }

    setIsSyncing(false);
    setSyncProgress(null);

    // Refresh entries to update gcal_event_id fields
    setRefreshTrigger((t) => t + 1);

    setSyncAlert({
      isOpen: true,
      title: failCount > 0 ? 'ซิงค์เสร็จสิ้น (พบข้อผิดพลาดบางส่วน)' : 'ซิงค์ปฏิทินสำเร็จทั้งหมด',
      message: failCount > 0
        ? `ระบบทำการทยอยซิงค์เรียบร้อยแล้ว:\n\n✅ สำเร็จ: ${successCount} ใบ\n❌ ล้มเหลว: ${failCount} ใบ (สามารถตรวจสอบสาเหตุเพิ่มเติมจาก Console ได้)`
        : `ระบบทำการซิงค์ใบงานจำนวนทั้งหมด ${successCount} ใบ ในเดือน ${monthNames[month]} ${year} เข้าสู่ Google Calendar เรียบร้อยแล้ว`,
      type: failCount > 0 ? 'warning' : 'success'
    });
  };

  // ── Clean & Re-Sync (date range) ───────────────────────────────────────────────
  // Opens the range picker, pre-filled with what the calendar is showing right now.
  const openCleanSyncRange = () => {
    if (isSyncing) return;
    if (!gcalConnected) {
      setSyncAlert({
        isOpen: true,
        title: 'Google Calendar ยังไม่ได้เชื่อมต่อ',
        message: 'Google Calendar ยังไม่ได้เชื่อมต่อ หรือ Session หมดอายุ\nต้องการเชื่อมต่อระบบ Google Calendar ตอนนี้เลยหรือไม่?',
        type: 'warning',
        isConfirm: true,
        onConfirm: () => {
          handleConnectGCal();
        }
      });
      return;
    }
    setCleanSyncRange(getViewRange(viewMode === 'month' ? 'month' : viewMode === 'two-weeks' ? 'two-weeks' : 'week'));
  };

  const getViewRange = (kind: 'week' | 'two-weeks' | 'month') => {
    if (kind === 'month') return { start: monthStart, end: monthEnd };
    const first = week1Days[0];
    const last = kind === 'two-weeks' ? week2Days[6] : week1Days[6];
    if (!first || !last) return { start: monthStart, end: monthEnd };
    return { start: formatDateToYMD(first), end: formatDateToYMD(last) };
  };

  // Brings Google Calendar in line with the worklogs in the chosen dates, WITHOUT deleting and re-creating
  // events: an event that is already linked keeps its Google id and is updated in place, so anything that
  // reads Google (AI Sync / recovery) still recognises it and does not import it a second time.
  const runCleanSync = async (rangeStart: string, rangeEnd: string) => {
    if (isSyncing || !sessionUser?.id) return;
    setCleanSyncRange(null);
    setIsSyncing(true);
    setSyncProgress({ current: 0, total: 1, status: 'กำลังตรวจรายการในช่วงวันที่เลือก...' });

    try {
      const userId: string = sessionUser.id;
      const workspaceId = selectedWorkspaceId || sessionUser.activeWorkspaceId;

      let entryQuery = supabase
        .from('col_worklog')
        .select('id, work_date, project_name, gcal_event_id')
        .eq('user_id', userId)
        .gte('work_date', rangeStart)
        .lte('work_date', rangeEnd)
        .order('work_date', { ascending: true });
      if (workspaceId && workspaceId !== 'N/A') entryQuery = entryQuery.eq('workspace_id', workspaceId);
      const { data: entryRows, error: entryError } = await entryQuery;
      if (entryError) throw entryError;
      const dbEntries = (entryRows || []) as { id: string; work_date: string; project_name: string; gcal_event_id: string | null }[];

      if (dbEntries.length === 0) {
        setSyncAlert({
          isOpen: true,
          title: 'ไม่มีใบงานในช่วงวันที่เลือก',
          message: `ไม่พบใบงานระหว่าง ${rangeStart} ถึง ${rangeEnd}`,
          type: 'info'
        });
        return;
      }

      const { data: userRow } = await supabase.from('users').select('gcal_calendar_id').eq('id', userId).maybeSingle();
      const calendarId = userRow?.gcal_calendar_id || 'primary';

      // strict: if Google cannot be read, stop here instead of treating "no events" as true and creating copies.
      const events: GCalEventRef[] = await googleCalendar.listEventsForRange(userId, calendarId, rangeStart, rangeEnd, true);

      const stampOf = (evt: GCalEventRef): string | null => {
        const fromProp = evt.extendedProperties?.private?.worklog_id;
        if (fromProp) return String(fromProp).toLowerCase();
        const m = /🆔\s*ID:\s*([0-9a-fA-F-]{36})/.exec(evt.description || '');
        return m ? m[1].toLowerCase() : null;
      };

      let updatedCount = 0;
      let createdCount = 0;
      let removedDuplicates = 0;
      let failCount = 0;

      for (let i = 0; i < dbEntries.length; i++) {
        const entry = dbEntries[i];
        setSyncProgress({
          current: i + 1,
          total: dbEntries.length,
          status: `🔄 ${i + 1}/${dbEntries.length}: ${entry.work_date} — ${entry.project_name}`
        });

        try {
          const linked = events.filter(
            (evt: GCalEventRef) => evt.id === entry.gcal_event_id || stampOf(evt) === entry.id.toLowerCase()
          );
          const keeper = linked.find((evt: GCalEventRef) => evt.id === entry.gcal_event_id) ?? linked[0];

          // Extra events stamped with this worklog's id are true duplicates: remove only those.
          for (const extra of linked.filter((evt: GCalEventRef) => keeper && evt.id !== keeper.id && stampOf(evt) === entry.id.toLowerCase())) {
            try {
              await googleCalendar.deleteEvent(userId, calendarId, extra.id);
              removedDuplicates++;
            } catch (e) {
              console.warn('[Clean Sync] Failed to delete duplicate event:', extra.id, e);
            }
            await new Promise((r) => setTimeout(r, 150));
          }

          // Re-link to the event that already exists so it is updated, not duplicated.
          if (keeper && keeper.id !== entry.gcal_event_id) {
            const { error: linkError } = await supabase
              .from('col_worklog')
              .update({ gcal_event_id: keeper.id })
              .eq('id', entry.id);
            if (linkError) throw linkError;
          }

          const hasEvent = Boolean(keeper || entry.gcal_event_id);
          const ok = await syncWorklogToGCal(entry.id, hasEvent ? 'update' : 'insert');
          if (!ok) {
            failCount++;
          } else if (hasEvent) {
            updatedCount++;
          } else {
            createdCount++;
          }
        } catch (err) {
          console.warn(`[Clean Sync] Failed for entry ${entry.id}:`, err);
          failCount++;
        }

        await new Promise((r) => setTimeout(r, 300));
      }

      setRefreshTrigger((t) => t + 1);

      setSyncAlert({
        isOpen: true,
        title: failCount > 0 ? 'ซิงค์ใหม่เสร็จสิ้น (มีข้อผิดพลาดบางส่วน)' : 'ซิงค์ใหม่สำเร็จแล้ว',
        message:
          `ช่วงวันที่ ${rangeStart} ถึง ${rangeEnd}\n\n` +
          `🔄 อัปเดต event เดิม: ${updatedCount} ใบ\n` +
          `➕ สร้างใหม่ (ยังไม่มีบน Google): ${createdCount} ใบ\n` +
          `🧹 ลบ event ซ้ำของใบงานเดียวกัน: ${removedDuplicates} รายการ` +
          (failCount > 0 ? `\n❌ ล้มเหลว: ${failCount} ใบ (ดูสาเหตุใน Console)` : ''),
        type: failCount > 0 ? 'warning' : 'success'
      });
    } catch (err) {
      console.error('[Clean Sync] Fatal error during clean sync:', err);
      setSyncAlert({
        isOpen: true,
        title: 'เกิดข้อผิดพลาดในการซิงค์ใหม่',
        message: 'อ่านข้อมูลจาก Google Calendar ไม่สำเร็จ จึงยังไม่ได้เปลี่ยนแปลงอะไร กรุณาลองใหม่อีกครั้ง',
        type: 'error'
      });
    } finally {
      setIsSyncing(false);
      setSyncProgress(null);
    }
  };

  // ── Month Recover Logs Handler ──────────────────────────────────────────────────
  const handleRecoverLogs = () => {
    if (isSyncing) return;
    if (!gcalConnected) {
      setSyncAlert({
        isOpen: true,
        title: 'Google Calendar ยังไม่ได้เชื่อมต่อ',
        message: 'Google Calendar ยังไม่ได้เชื่อมต่อ หรือ Session หมดอายุ\nต้องการเชื่อมต่อระบบ Google Calendar ตอนนี้เลยหรือไม่?',
        type: 'warning',
        isConfirm: true,
        onConfirm: () => {
          handleConnectGCal();
        }
      });
      return;
    }

    setIsRecoverModalOpen(true);
  };
  // ─────────────────────────────────────────────────────────────────────────────

  // Calendar calculations
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday, 1 is Monday, etc.
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Align start of week to Monday (Monday is 0, Sunday is 6)
  const mondayAlignedStart = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

  const prevMonthDays = new Date(year, month, 0).getDate();

  const daysArray = [];

  // Previous month fill days
  for (let i = mondayAlignedStart - 1; i >= 0; i--) {
    daysArray.push({
      day: prevMonthDays - i,
      isCurrentMonth: false,
      date: new Date(year, month - 1, prevMonthDays - i)
    });
  }

  // Current month days
  for (let i = 1; i <= daysInMonth; i++) {
    daysArray.push({
      day: i,
      isCurrentMonth: true,
      date: new Date(year, month, i)
    });
  }

  // Next month fill days (pad to multiple of 7)
  const totalCells = Math.ceil(daysArray.length / 7) * 7;
  const remainingCells = totalCells - daysArray.length;
  for (let i = 1; i <= remainingCells; i++) {
    daysArray.push({
      day: i,
      isCurrentMonth: false,
      date: new Date(year, month + 1, i)
    });
  }

  const prevDate = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() - 7);
      setCurrentDate(d);
    } else if (viewMode === 'two-weeks') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() - 14);
      setCurrentDate(d);
    }
  };

  const nextDate = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else if (viewMode === 'week') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() + 7);
      setCurrentDate(d);
    } else if (viewMode === 'two-weeks') {
      const d = new Date(currentDate);
      d.setDate(currentDate.getDate() + 14);
      setCurrentDate(d);
    }
  };

  const today = () => {
    setCurrentDate(new Date());
    const tStr = formatDateToYMD(new Date());
    setSelectedDateStr(tStr);
  };

  const handleDayClick = (date: Date) => {
    const dStr = formatDateToYMD(date);
    setSelectedDateStr(dStr);
  };

  const handleCreateNewLog = async (
    workDate: string,
    prefill?: { description?: string; startTime?: string; endTime?: string }
  ) => {
    if (!sessionUser) return;

    const workspaceId = selectedWorkspaceId || sessionUser.activeWorkspaceId;
    if (!workspaceId || workspaceId === 'N/A') {
      showToast('กรุณาเลือก Workspace ก่อนสร้างใบงาน', 'error');
      return;
    }

    let defaultTimeRange = {
      startTime: DEFAULT_WORK_START_TIME,
      endTime: DEFAULT_WORK_END_TIME
    };

    try {
      const { data: dailyEntries, error } = await supabase
        .from('col_worklog')
        .select('start_time, end_time')
        .eq('user_id', sessionUser.id)
        .eq('workspace_id', workspaceId)
        .eq('work_date', workDate);

      if (error) throw error;
      defaultTimeRange = getNextDefaultTimeRange(dailyEntries || []);
    } catch (error: unknown) {
      const message = error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String(error.message)
          : 'Unknown error';
      console.error('Failed to determine the next Calendar worklog time:', error);
      showToast(`โหลดเวลาใบงานล่าสุดไม่สำเร็จ ใช้เวลาเริ่มต้น 08:00 แทน: ${message}`, 'warning');
    }

    setEditingLog({
      user_id: sessionUser.id,
      workspace_id: workspaceId,
      work_date: workDate,
      holding: '',
      department_operator: '',
      project_type: '',
      project_name: '',
      action_name: '',
      total_hours: 0,
      description: prefill?.description ?? '',
      is_ot: false,
      is_implied_ot: false,
      bu: '',
      start_time: prefill?.startTime ?? defaultTimeRange.startTime,
      end_time: prefill?.endTime ?? defaultTimeRange.endTime,
      // times that came from a reminder are the user's plan: the form must not replace them with "next free slot"
      prefill_time: Boolean(prefill?.startTime)
    });
  };



  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-theme-text tracking-tight theme-heading-gradient">
              Work Calendar
            </h1>
            <p className="text-xs sm:text-sm text-theme-text-secondary mt-0.5">
              Visualize logged work hours and activities in a calendar dashboard.
            </p>
          </div>

          {/* Context Dropdowns (Workspace & User) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full lg:w-auto">
            {workspacesList.length > 1 && (
              <WorkspaceSwitcher
                workspacesList={workspacesList}
                selectedWorkspaceId={selectedWorkspaceId}
                onSelect={setSelectedWorkspaceId}
              />
            )}

            {usersList.length > 1 && (
              <div className="relative w-full sm:w-48">
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full bg-theme-surface dark:bg-theme-surface-tertiary border border-theme-border/50 rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold text-theme-text-secondary appearance-none focus:outline-none focus:border-indigo-500 cursor-pointer hover:bg-theme-surface-tertiary dark:hover:bg-theme-surface-tertiary transition-colors"
                >
                  {usersList.map((u) => (
                    <option key={u.id} value={u.id}>{u.full_name}</option>
                  ))}
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-theme-text-secondary">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Primary Controls Row: Date Navigator & View Switchers */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-theme-surface-tertiary/60 dark:bg-theme-surface-tertiary/40 border border-theme-border/50 rounded-2xl p-3 shadow-md">
          {/* Month / Week Date Navigator */}
          <div className="flex items-center gap-1.5">
            <div className="flex bg-theme-surface dark:bg-theme-surface-tertiary border border-theme-border/50 rounded-xl overflow-hidden shadow-sm">
              <button onClick={prevDate} className="p-2 text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary transition-colors">
                <ChevronLeft size={16} />
              </button>
              <span className="px-2.5 py-1.5 text-xs sm:text-sm font-bold text-theme-text min-w-[110px] sm:min-w-[140px] text-center font-mono flex items-center justify-center">
                {viewMode === 'month' && `${monthNames[month]} ${year}`}
                {viewMode === 'week' && weekRangeStr}
                {viewMode === 'two-weeks' && twoWeeksRangeStr}
              </span>
              <button onClick={nextDate} className="p-2 text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-tertiary transition-colors">
                <ChevronRight size={16} />
              </button>
            </div>
            <button 
              onClick={today}
              className="px-3 py-2 bg-theme-surface dark:bg-theme-surface-tertiary border border-theme-border/50 rounded-xl text-xs font-bold text-theme-text-secondary hover:text-theme-text transition-all hover:bg-theme-surface-tertiary cursor-pointer shrink-0"
            >
              {t('calendar.today')}
            </button>
          </div>

          {/* View Mode Pills & Details Toggle */}
          <div className="flex items-center gap-2 ml-auto">
            <div className="flex bg-theme-surface dark:bg-theme-surface-tertiary border border-theme-border/50 rounded-xl p-0.5 shadow-sm select-none">
              {(['month', 'week', 'two-weeks'] as const).map((mode) => {
                const label = mode === 'month' ? 'Month' : mode === 'week' ? 'Week' : '2W';
                const isActive = viewMode === mode;
                return (
                  <button
                    key={mode}
                    onClick={() => setViewMode(mode)}
                    className={cn(
                      "px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer",
                      isActive 
                        ? "bg-indigo-500 text-white shadow" 
                        : "text-theme-text-secondary hover:text-theme-text"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowSidePanel(prev => !prev)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all active:scale-95 cursor-pointer shrink-0",
                showSidePanel
                  ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20"
                  : "bg-theme-surface border-theme-border/50 text-theme-text-muted hover:text-theme-text"
              )}
            >
              <ClipboardList size={14} />
              <span className="hidden sm:inline">{showSidePanel ? "Hide Details" : "Show Details"}</span>
              <span className="sm:hidden">{showSidePanel ? "Hide" : "Details"}</span>
            </button>
          </div>
        </div>

        {/* Secondary Action Strip (GCal Sync & View Toggles) */}
        {(selectedUserId === sessionUser?.id || viewMode === 'week' || viewMode === 'two-weeks') && (
          <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1 w-full text-xs">
            {/* Weekend Toggle */}
            {(viewMode === 'week' || viewMode === 'two-weeks') && (
              <button
                onClick={() => setShowWeekends(prev => !prev)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shrink-0 cursor-pointer",
                  showWeekends
                    ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                    : "bg-theme-surface border-theme-border/50 text-theme-text-muted"
                )}
              >
                <span>{showWeekends ? "Hide Sat/Sun" : "Show Sat/Sun"}</span>
              </button>
            )}

            {/* 24 Hours Toggle */}
            {(viewMode === 'week' || viewMode === 'two-weeks') && (
              <button
                onClick={() => setShowFullDay(prev => !prev)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all shrink-0 cursor-pointer",
                  showFullDay
                    ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                    : "bg-theme-surface border-theme-border/50 text-theme-text-muted"
                )}
              >
                <Clock size={13} />
                <span>{showFullDay ? "Show 8:00-18:00" : "Show 24 Hours"}</span>
              </button>
            )}

            {/* Hour Slot Height Control */}
            {(viewMode === 'week' || viewMode === 'two-weeks') && (
              <div className="flex items-center gap-1 bg-theme-surface border border-theme-border/50 rounded-xl p-1 shrink-0 text-xs">
                <span className="text-[10px] font-bold text-theme-text-muted px-1.5 flex items-center gap-1 select-none">
                  <SlidersHorizontal size={12} className="text-indigo-400" />
                  <span>ความสูงช่องเวลา:</span>
                </span>
                {[
                  { label: 'ปกติ 60px', value: 60 },
                  { label: 'โปร่ง 80px', value: 80 },
                  { label: 'ขยาย 100px', value: 100 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => {
                      setHourHeight(opt.value);
                      localStorage.setItem('worklog_calendar_hour_height', String(opt.value));
                    }}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                      hourHeight === opt.value
                        ? "bg-indigo-500 text-white shadow-sm shadow-indigo-500/20"
                        : "text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-secondary/60"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {/* Google Calendar Actions */}
            {selectedUserId === sessionUser?.id && (
              <>
                {!gcalConnected ? (
                  <button
                    onClick={handleConnectGCal}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-xs font-bold bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 shrink-0 cursor-pointer shadow-sm animate-pulse"
                  >
                    <CalendarCheck size={13} className="text-indigo-400 shrink-0" />
                    <span>{t('calendar.gcalConnect')}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <div className={cn(
                      "flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold font-mono shrink-0",
                      syncedCount === currentMonthEntries.length && currentMonthEntries.length > 0
                        ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                        : unsyncedEntries.length > 0
                          ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                          : "bg-theme-surface border-theme-border/50 text-theme-text-muted"
                    )}>
                      <CalendarCheck size={12} />
                      <span>{currentMonthEntries.length === 0 ? 'ไม่มีใบงาน' : `${syncedCount}/${currentMonthEntries.length} synced`}</span>
                    </div>

                    {unsyncedEntries.length > 0 && (
                      <button
                        onClick={handleMonthResync}
                        disabled={isSyncing}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold bg-indigo-500/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/20 shrink-0 cursor-pointer"
                      >
                        <RefreshCw size={11} className={isSyncing ? 'animate-spin' : ''} />
                        <span>Re-sync ({unsyncedEntries.length})</span>
                      </button>
                    )}

                    {entries.length > 0 && (
                      <button
                        onClick={openCleanSyncRange}
                        disabled={isSyncing}
                        title="ส่งใบงานใน Worklog ไปอัปเดตที่ Google Calendar"
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold bg-sky-500/10 border-sky-500/30 text-sky-400 hover:bg-sky-500/20 shrink-0 cursor-pointer"
                      >
                        <svg className={cn("w-3 h-3", isSyncing ? 'animate-spin' : '')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                        </svg>
                        <span className="flex flex-col items-start leading-tight">
                          <span>Resync</span>
                          <span className="text-[9px] font-semibold opacity-75">Worklog → Google</span>
                        </span>
                      </button>
                    )}

                    <button
                      onClick={handleRecoverLogs}
                      disabled={isSyncing}
                      title="ดึงข้อมูลจาก Google Calendar มาที่ Worklog"
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 shrink-0 cursor-pointer"
                    >
                      <svg className={cn("w-3 h-3", isSyncing ? 'animate-spin' : '')} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                      <span className="flex flex-col items-start leading-tight">
                        <span>Resync</span>
                        <span className="text-[9px] font-semibold opacity-75">Google → Worklog</span>
                      </span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Re-Sync Progress Bar — appears below header during sync */}
        {isSyncing && syncProgress && (
          <div className="w-full bg-theme-surface-tertiary border border-indigo-500/20 rounded-2xl p-4 shadow-lg animate-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-indigo-400 flex items-center gap-1.5">
                <RefreshCw size={11} className="animate-spin" />
                {t('calendar.syncGCal', { defaultValue: 'Sync Google Calendar' })}...
              </span>
              <span className="text-[11px] font-mono text-theme-text-secondary">
                {syncProgress.current} / {syncProgress.total}
              </span>
            </div>
            <div className="h-1.5 bg-theme-surface-secondary rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-500"
                style={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
              />
            </div>
            <p className="text-[10px] text-theme-text-muted mt-1.5 truncate font-mono">
              {syncProgress.status}
            </p>
            <p className="text-[10px] text-theme-text-secondary mt-1">
              กำลังส่งใบงานจาก Worklog ไปอัปเดตที่ Google Calendar: ปรับ event เดิมให้ตรงกับใบงาน สร้าง event ที่ยังไม่มี และลบเฉพาะ event ซ้ำ
            </p>
          </div>
        )}

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Calendar Grid Container */}
          <div className={cn(
            "bg-theme-surface-tertiary dark:bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-2.5 sm:p-6 shadow-xl flex flex-col transition-all duration-300",
            showSidePanel ? "lg:col-span-2" : "lg:col-span-3"
          )}>
            
            {/* Weekdays header (Month View Only) */}
            {viewMode === 'month' && (
              <div className="grid grid-cols-7 gap-1 sm:gap-2 mb-3 sm:mb-4 text-center select-none">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => {
                  const isWeekendLabel = day === 'Sat' || day === 'Sun';
                  return (
                    <span 
                      key={day} 
                      className={cn(
                        "text-[10px] sm:text-xs font-bold tracking-wider uppercase py-1 sm:py-2",
                        isWeekendLabel ? "text-rose-400" : "text-theme-text-secondary"
                      )}
                    >
                      {day}
                    </span>
                  );
                })}
              </div>
            )}

            {/* Calendar Body (Month View, Week View, or 2-Week View) */}
            {isLoading ? (
              viewMode === 'month' ? (
                <div className="grid grid-cols-7 gap-1 sm:gap-2 animate-pulse flex-1 min-h-[300px] sm:min-h-[350px]">
                  {Array.from({ length: 35 }).map((_, i) => (
                    <div key={i} className="aspect-square bg-theme-surface-secondary dark:bg-theme-surface-secondary/30 border border-theme-border/50 rounded-xl"></div>
                  ))}
                </div>
              ) : (
                <div className="animate-pulse flex-1 flex flex-col gap-4 min-h-[350px]">
                  <div className="h-10 bg-theme-surface-secondary dark:bg-theme-surface-secondary/20 border border-theme-border/50 rounded-xl w-full"></div>
                  <div className="h-16 bg-theme-surface-secondary dark:bg-theme-surface-secondary/20 border border-theme-border/50 rounded-xl w-full"></div>
                  <div className="flex-1 bg-theme-surface-secondary dark:bg-theme-surface-secondary/20 border border-theme-border/50 rounded-xl w-full"></div>
                </div>
              )
            ) : viewMode === 'month' ? (
              <div className="grid grid-cols-7 gap-1 sm:gap-2 flex-1 min-h-[300px] sm:min-h-[350px]">
                {daysArray.map((cell, index) => {
                  const dStr = formatDateToYMD(cell.date);
                  const dayEntries = entries.filter((e) => e.work_date === dStr);
                  const hoursSum = dayEntries.reduce((sum, e) => sum + e.total_hours, 0);
                  const dayTypes = Array.from(new Set(dayEntries.map((e) => e.project_type).filter((t): t is string => !!t)));
                  const dayReminders = remindersByDate[dStr] ?? [];

                  const isSelected = selectedDateStr === dStr;
                  const isToday = formatDateToYMD(new Date()) === dStr;
                  const hasHours = hoursSum > 0;
                  
                  // Weekend & Holiday detection
                  const dayOfWeek = cell.date.getDay();
                  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // 0 Sunday, 6 Saturday
                  const holiday = holidays.find((h) => h.date === dStr);
                  
                  // Color intensities based on hours sum
                  let progressColor = "bg-indigo-500/20 text-indigo-400 border-indigo-500/30";
                  if (hoursSum >= 8) {
                    progressColor = "bg-indigo-500 text-theme-text shadow-md shadow-indigo-500/10";
                  } else if (hoursSum > 0) {
                    progressColor = "bg-indigo-500/40 text-indigo-600 dark:text-indigo-200 border-indigo-500/50";
                  }

                  return (
                    <button
                      key={index}
                      onClick={() => handleDayClick(cell.date)}
                      className={cn(
                        "aspect-square rounded-lg sm:rounded-xl p-1 sm:p-2.5 flex flex-col justify-between items-stretch border transition-all text-left relative overflow-hidden group",
                        cell.isCurrentMonth 
                          ? cn(
                              "bg-theme-surface-secondary dark:bg-theme-surface-secondary/40 border-theme-border hover:border-theme-border",
                              isWeekend ? "bg-theme-surface-secondary dark:bg-theme-surface-secondary/35 border-theme-border/60" : "",
                              holiday ? "bg-rose-950/20 border-rose-500/25 hover:border-rose-400" : ""
                            ) 
                          : "bg-transparent border-transparent opacity-10 cursor-default pointer-events-none",
                        isSelected 
                          ? "ring-2 ring-indigo-500/80 border-transparent shadow-[0_0_15px_rgba(99,102,241,0.2)] bg-theme-surface-modal/90 scale-95" 
                          : "",
                        isToday && !isSelected ? "border-indigo-500/50" : ""
                      )}
                    >
                      {/* Day Number and Type Badge */}
                      <div className="flex justify-between items-start w-full">
                        <span className={cn(
                          "text-[10px] sm:text-xs font-bold font-mono",
                          isToday ? "text-indigo-400 font-extrabold" : (holiday ? "text-rose-400 font-extrabold" : "text-theme-text-secondary group-hover:text-theme-text transition-colors")
                        )}>
                          {cell.day}
                        </span>
                        {cell.isCurrentMonth && isWeekend && !holiday && (
                          <span className="hidden sm:inline-block text-[8px] px-1 py-0.2 rounded font-bold text-theme-text-secondary bg-theme-surface-tertiary dark:bg-theme-surface-tertiary/40 border border-theme-border/20 font-mono tracking-wide scale-90 origin-top-right">
                            WE
                          </span>
                        )}
                        {cell.isCurrentMonth && holiday && (
                          <span className="text-[8px] px-0.5 sm:px-1 py-0.2 rounded font-bold text-rose-400 bg-rose-500/15 border border-rose-500/25 font-mono tracking-wide scale-90 origin-top-right animate-pulse">
                            🎉 <span className="hidden sm:inline">HD</span>
                          </span>
                        )}
                      </div>

                      {/* Display Logged Hours or Holiday Label */}
                      <div className="mt-auto flex flex-col gap-0.5 sm:gap-1 items-stretch">
                        {cell.isCurrentMonth && holiday && (
                          <span className="hidden sm:block text-[8px] font-semibold text-rose-300 truncate w-full select-none" title={holiday.name}>
                            {holiday.name}
                          </span>
                        )}
                        {cell.isCurrentMonth && dayTypes.length > 0 && (
                          <div className="flex flex-wrap items-center gap-0.5 sm:gap-1" aria-label="Project types worked">
                            {dayTypes.slice(0, 5).map((typeName) => (
                              <span
                                key={typeName}
                                title={typeName}
                                className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0"
                                style={{ backgroundColor: resolveTypeColor(projectTypeColors, typeName) }}
                              />
                            ))}
                            {dayTypes.length > 5 && (
                              <span className="text-[8px] leading-none font-bold text-theme-text-secondary">+{dayTypes.length - 5}</span>
                            )}
                          </div>
                        )}
                        {cell.isCurrentMonth && dayReminders.length > 0 && (
                          <span
                            title={dayReminders.map((r) => r.title).join('\n')}
                            className="text-[9px] sm:text-[10px] font-bold rounded px-1 py-0.5 self-start leading-none bg-amber-500/15 text-amber-500 border border-amber-500/30 select-none"
                          >
                            ⏰ {dayReminders.length}
                          </span>
                        )}
                        {cell.isCurrentMonth && hasHours && (
                          <span className={cn(
                            "text-[9px] sm:text-[10px] font-extrabold font-mono rounded px-1 sm:px-1.5 py-0.5 self-start select-none shadow-sm leading-none",
                            progressColor
                          )}>
                            {hoursSum % 1 === 0 ? `${hoursSum}h` : `${hoursSum.toFixed(1)}h`}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : viewMode === 'week' ? (
              <div className="w-full overflow-x-auto custom-scrollbar">
                <div className="min-w-[700px] lg:min-w-0">
                  {renderWeekGrid(visibleWeek1Days)}
                </div>
              </div>
            ) : (
              <div className="w-full overflow-x-auto custom-scrollbar">
                <div className="min-w-[1200px] lg:min-w-0">
                  {renderWeekGrid([...visibleWeek1Days, ...visibleWeek2Days])}
                </div>
              </div>
            )}
          </div>

          {/* Right Pane: Day Details */}
          {showSidePanel && (
            <div className="bg-theme-surface-tertiary dark:bg-theme-surface-tertiary/80 backdrop-blur-xl border border-theme-border/50 rounded-2xl p-6 shadow-xl flex flex-col max-h-[650px] lg:sticky lg:top-8 animate-in slide-in-from-right duration-300">
              <h2 className="text-lg font-bold text-theme-text mb-4 flex items-center gap-2">
                <ClipboardList size={18} className="text-indigo-400" />
                <span>Details for {selectedDateStr ? new Date(selectedDateStr).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Selected Day'}</span>
              </h2>

              {(remindersByDate[selectedDateStr ?? ''] ?? []).length > 0 && (
                <div className="mb-4 rounded-xl border border-dashed border-amber-500/50 bg-amber-500/5 p-3 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    ⏰ {t('routineTask.calendarReminders')}
                  </p>
                  {(remindersByDate[selectedDateStr ?? ''] ?? []).map((r) => (
                    <div key={r.id} className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-theme-text truncate">{r.title}</p>
                        {r.start_time && (
                          <p className="text-[10px] font-mono text-theme-text-muted">
                            {r.start_time.slice(0, 5)}{r.end_time ? ` - ${r.end_time.slice(0, 5)}` : ''}
                          </p>
                        )}
                      </div>
                      {canCreateWorklog && selectedDateStr && (
                        <button
                          type="button"
                          onClick={() => handleLogReminder(r, selectedDateStr)}
                          className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-500 hover:bg-indigo-600 text-white transition-all"
                        >
                          {t('routineTask.logReminder')}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {isLoading ? (
                <div className="flex-1 flex items-center justify-center animate-pulse py-12">
                  <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : selectedDateEntries.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-12 text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-theme-surface-tertiary dark:bg-theme-surface-tertiary flex items-center justify-center text-theme-text-secondary">
                    <Clock size={20} />
                  </div>
                  <div>
                    <h4 className="text-theme-text-secondary font-medium">No hours logged</h4>
                    <p className="text-xs text-theme-text-secondary mt-1 max-w-[200px] mx-auto">
                      You haven't recorded any tasks for this date.
                    </p>
                  </div>
                  {canCreateWorklog && (
                    <button
                      onClick={() => selectedDateStr && handleCreateNewLog(selectedDateStr)}
                      className="inline-flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-600 text-theme-text text-xs font-semibold px-4 py-2 rounded-xl transition-all shadow-md active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Log Work</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                  {selectedDateEntries.map((e) => {
                    const typeColor = resolveTypeColor(projectTypeColors, e.project_type);
                    return (
                    <div
                      key={e.id}
                      style={{ borderLeftWidth: 4, borderLeftColor: typeColor }}
                      className={cn(
                        "p-4 bg-theme-surface-secondary dark:bg-theme-surface-secondary/50 border rounded-xl flex flex-col justify-between hover:border-theme-border/50 transition-all",
                        e.is_ot || e.is_implied_ot ? "border-amber-500/20 shadow-sm shadow-amber-500/5" : "border-theme-border/30"
                      )}
                    >
                      <div>
                        <div className="flex justify-between items-start gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="text-[10px] font-extrabold px-2 py-0.5 rounded uppercase tracking-wider border"
                              style={typeBadgeStyle(typeColor)}
                            >
                              {e.project_name}
                            </span>
                            {(e.is_ot || e.is_implied_ot) && (
                              <span className="text-[9px] font-extrabold text-amber-500 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 uppercase tracking-tight font-mono">
                                {e.is_ot ? 'OT' : 'Implied OT'}
                              </span>
                            )}
                          </div>
                          <span className="text-sm font-extrabold text-theme-text font-mono flex items-center gap-1">
                            <Clock size={12} className="text-theme-text-secondary" />
                            <span>{e.total_hours.toFixed(1)}h</span>
                          </span>
                        </div>
                        <h4 className="text-sm font-semibold text-theme-text">{e.action_name}</h4>
                        {e.project_type && (
                          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-theme-text-secondary">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: typeColor }} />
                            <span>{e.project_type}</span>
                          </div>
                        )}
                        {e.description && (
                          <p className="text-xs text-theme-text-secondary mt-2 bg-theme-surface-secondary/80 p-2.5 rounded-lg border border-theme-border italic leading-relaxed">
                            "{e.description}"
                          </p>
                        )}
                      </div>
                      <div className="mt-3 pt-3 border-t border-theme-border/85 flex justify-end gap-3.5">
                        <button
                          onClick={() => setViewingLog(e)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-theme-text-secondary hover:text-theme-text transition-colors uppercase tracking-wider cursor-pointer"
                        >
                          <Eye size={12} />
                          <span>{t('calendar.viewWorklog')}</span>
                        </button>
                        {/* Only show Edit button for the log owner */}
                        {sessionUser && (e as any).user_id === sessionUser.id && (
                          <button
                            onClick={() => setEditingLog(e)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-wider cursor-pointer"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            <span>{t('calendar.editWorklog')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                    );
                  })}

                  {canCreateWorklog && (
                    <button
                      onClick={() => selectedDateStr && handleCreateNewLog(selectedDateStr)}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-500/10 border border-indigo-500/30 hover:border-indigo-500/50 text-indigo-400 hover:text-indigo-300 text-xs font-semibold py-3 rounded-xl transition-all active:scale-95"
                    >
                      <Plus size={14} />
                      <span>Add Another Log</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

      </div>

      {editingLog && (
        <EditWorklogModal
          isOpen={!!editingLog}
          log={editingLog}
          onClose={() => {
            reminderBeingLoggedRef.current = null;
            setEditingLog(null);
          }}
          onSaveSuccess={() => {
            const reminder = reminderBeingLoggedRef.current;
            reminderBeingLoggedRef.current = null;
            if (reminder && !editingLog?.id) void completeReminder(reminder.task, reminder.dateStr);
            setEditingLog(null);
            setRefreshTrigger(prev => prev + 1); // Triggers re-fetch of all entries & side panel updates
          }}
        />
      )}

      <ViewWorklogModal
        isOpen={!!viewingLog}
        log={viewingLog}
        onClose={() => setViewingLog(null)}
        onDeleteSuccess={() => {
          setRefreshTrigger(prev => prev + 1);
        }}
      />

      <RecoverGCalModal
        isOpen={isRecoverModalOpen}
        onClose={() => setIsRecoverModalOpen(false)}
        onRecoverySuccess={() => {
          setRefreshTrigger(prev => prev + 1);
        }}
        sessionUser={sessionUser}
        targetMonth={currentDate}
        workspaceId={selectedWorkspaceId || sessionUser?.activeWorkspaceId}
      />

      {/* Clean & Re-Sync: pick the dates to refresh */}
      {cleanSyncRange && (
        <ModalPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-md bg-theme-surface-modal border border-theme-border rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-500 via-blue-500 to-indigo-500" />
              <h3 className="text-base font-black text-theme-text mb-1 tracking-tight">Resync ใหม่ตามช่วงวันที่</h3>
              <p className="text-[11px] text-theme-text-secondary mb-1.5 leading-relaxed">
                ส่งใบงานจาก <span className="font-bold text-theme-text">Worklog → Google Calendar</span> ตามช่วงวันที่ที่เลือก
              </p>
              <ul className="text-[11px] text-theme-text-secondary mb-4 leading-relaxed list-disc pl-4 space-y-0.5">
                <li>อัปเดต event เดิมบน Google Calendar ให้ตรงกับใบงานในระบบ (ไม่ลบแล้วสร้างใหม่)</li>
                <li>สร้าง event ใหม่ให้ใบงานที่ยังไม่มีบน Google Calendar</li>
                <li>ลบเฉพาะ event ที่ซ้ำของใบงานเดียวกัน รายการอื่นใน Google จะไม่ถูกแตะ</li>
              </ul>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {([
                  ['week', 'สัปดาห์นี้'],
                  ['two-weeks', '2 สัปดาห์'],
                  ['month', 'ทั้งเดือน']
                ] as const).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setCleanSyncRange(getViewRange(kind))}
                    className="px-2.5 py-1 rounded-lg border border-theme-border text-[11px] font-bold text-theme-text-secondary hover:bg-theme-surface-secondary cursor-pointer"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 mb-2">
                <label className="block">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-theme-text-secondary mb-1">ตั้งแต่วันที่</span>
                  <input
                    type="date"
                    value={cleanSyncRange.start}
                    max={cleanSyncRange.end}
                    onChange={(e) => setCleanSyncRange((r) => (r ? { ...r, start: e.target.value } : r))}
                    className="w-full theme-field rounded-lg px-3 py-2 text-xs border outline-none focus:border-indigo-500"
                  />
                </label>
                <label className="block">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-theme-text-secondary mb-1">ถึงวันที่</span>
                  <input
                    type="date"
                    value={cleanSyncRange.end}
                    min={cleanSyncRange.start}
                    onChange={(e) => setCleanSyncRange((r) => (r ? { ...r, end: e.target.value } : r))}
                    className="w-full theme-field rounded-lg px-3 py-2 text-xs border outline-none focus:border-indigo-500"
                  />
                </label>
              </div>

              {(() => {
                const { start, end } = cleanSyncRange;
                const days = start && end ? Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1 : 0;
                const error = !start || !end || days < 1 ? 'กรุณาเลือกวันที่ให้ถูกต้อง' : days > 93 ? 'เลือกได้ไม่เกิน 93 วันต่อครั้ง' : null;
                return (
                  <>
                    <p className={cn('text-[11px] mb-4 min-h-[16px]', error ? 'text-rose-400 font-semibold' : 'text-theme-text-muted')}>
                      {error ?? `รวม ${days} วัน`}
                    </p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => setCleanSyncRange(null)}
                        className="flex-1 py-2.5 border border-theme-border hover:bg-theme-surface-secondary text-theme-text-secondary text-xs font-black rounded-xl transition-all active:scale-[0.98] cursor-pointer"
                      >
                        {t('common.cancel')}
                      </button>
                      <button
                        disabled={Boolean(error)}
                        onClick={() => runCleanSync(start, end)}
                        className="flex-1 py-2.5 bg-sky-500 hover:bg-sky-600 text-white text-xs font-black rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-sky-500/10 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                      >
                        Resync
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Premium Notification Modal for Calendar Sync */}
      {syncAlert?.isOpen && (
        <ModalPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="w-full max-w-sm bg-theme-surface-modal border border-theme-border rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200 text-center relative overflow-hidden">
            {/* Design accents */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
            
            {/* Status Icons */}
            <div className="mx-auto mb-4 w-14 h-14 rounded-full flex items-center justify-center border animate-bounce">
              {syncAlert.type === 'success' && (
                <div className="text-emerald-400 bg-emerald-500/10 border-emerald-500/20 p-3 rounded-full">
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                </div>
              )}
              {syncAlert.type === 'warning' && (
                <div className="text-amber-400 bg-amber-500/10 border-amber-500/20 p-3 rounded-full">
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                </div>
              )}
              {syncAlert.type === 'error' && (
                <div className="text-rose-400 bg-rose-500/10 border-rose-500/20 p-3 rounded-full">
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                </div>
              )}
              {syncAlert.type === 'info' && (
                <div className="text-indigo-400 bg-indigo-500/10 border-indigo-500/20 p-3 rounded-full">
                  <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
              )}
            </div>

            <h3 className="text-base font-black text-theme-text mb-2 tracking-tight">
              {syncAlert.title}
            </h3>
            
            <p className="text-xs text-theme-text-secondary mb-6 leading-relaxed whitespace-pre-line font-medium">
              {syncAlert.message}
            </p>

            {syncAlert.isConfirm ? (
              <div className="flex gap-3">
                <button
                  onClick={() => setSyncAlert(null)}
                  className="flex-1 py-2.5 border border-theme-border hover:bg-theme-surface-secondary text-theme-text-secondary text-xs font-black rounded-xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={() => {
                    const cb = syncAlert.onConfirm;
                    setSyncAlert(null);
                    if (cb) cb();
                  }}
                  className="flex-1 py-2.5 bg-rose-500 hover:bg-rose-600 text-white text-xs font-black rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-rose-500/10 cursor-pointer"
                >
                  {t('common.confirm')}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setSyncAlert(null)}
                className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-black rounded-xl transition-all active:scale-[0.98] shadow-lg shadow-indigo-500/10 uppercase tracking-wider cursor-pointer"
              >
                {t('common.acknowledge', { defaultValue: 'รับทราบ' })}
              </button>
            )}
            </div>
          </div>
        </ModalPortal>
      )}
    </AppLayout>
  );
}
