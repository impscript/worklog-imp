import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Calendar, FileText, Trophy, User, PlusCircle, Menu, X, LogOut, Database, Cpu, UploadCloud, ChevronLeft, ChevronRight, ChevronDown, Sun, Moon, FolderTree, FolderKanban, MessageSquare, Sparkles, LayoutGrid, Shield, Search, Check, ChevronsUpDown, ListChecks, Gift, CalendarCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { supabase, ensureValidSupabaseSession } from '../../lib/supabase';
import { syncWorklogToGCal } from '../../lib/google-calendar';
import { useNotification } from '../../context/NotificationContext';
import UpdateAnnouncementModal from '../modals/UpdateAnnouncementModal';
import ModalPortal from '../modals/ModalPortal';
import { getAllowedAdminTabs, getDefaultAdminTab } from '../../lib/admin-tabs';
import { getLatestVersion, SEEN_VERSION_KEY } from '../../lib/changelog';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import LanguageToggle from '../LanguageToggle';
import { getUserAvatarUrl } from '../../lib/project-management';

type SessionUser = { 
  id: string; 
  name: string; 
  nickname?: string;
  role: string; 
  workspaceRole?: 'admin' | 'manager' | 'user'; 
  empId?: string; 
  activeWorkspaceId?: string;
  workspaceInviteCode?: string;
  workspaceName?: string;
  position?: string;
  department?: string;
  companyName?: string;
};

function getSessionUser(): SessionUser | null {
  try {
    const session = localStorage.getItem('worklog_session');
    return session ? JSON.parse(session) : null;
  } catch {
    return null;
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar_collapsed');
    return saved === 'true';
  });
  const [user, setUser] = useState<SessionUser | null>(getSessionUser);
  const navigate = useNavigate();
  const { showToast } = useNotification();

  // "What's new" popup: auto-shows once per browser when the latest version
  // changes, and can be re-opened anytime (showing the full history) via the
  // gift-icon button in the header.
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [showUpdateHistory, setShowUpdateHistory] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_VERSION_KEY) !== getLatestVersion()) {
        setShowUpdateHistory(false);
        setIsUpdateModalOpen(true);
      }
    } catch {
      // localStorage unavailable — skip the popup rather than show it every time
    }
  }, []);

  const handleCloseUpdateModal = () => {
    try {
      localStorage.setItem(SEEN_VERSION_KEY, getLatestVersion());
    } catch {
      // ignore
    }
    setIsUpdateModalOpen(false);
  };

  const handleShowUpdateHistory = () => {
    setShowUpdateHistory(true);
    setIsUpdateModalOpen(true);
  };

  // Projects Submenu Open State
  const isProjectsActive = location.pathname.startsWith('/projects');
  const [isProjectsOpen, setIsProjectsOpen] = useState(() => isProjectsActive);

  useEffect(() => {
    if (isProjectsActive) {
      setIsProjectsOpen(true);
    }
  }, [isProjectsActive]);

  // Onboarding workspace states
  const [inviteCodeInput, setInviteCodeInput] = useState('');
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [newWorkspaceCode, setNewWorkspaceCode] = useState('');
  const [isSubmittingWorkspace, setIsSubmittingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');
  const [onboardingTab, setOnboardingTab] = useState<'join' | 'create'>('join');

  // Auto-populate invite code from URL parameter if present
  useEffect(() => {
    const urlInvite = new URLSearchParams(window.location.search).get('invite');
    if (urlInvite) {
      setInviteCodeInput(urlInvite.trim());
    }
  }, []);

  // Automatic session health check when user re-opens screen or switches back to tab.
  // ensureValidSupabaseSession() already dispatches 'worklog_session_refreshed' itself,
  // but only when the token actually needed refreshing (see lib/supabase.ts). Re-dispatching
  // it here for every successful check — including the common no-op case where the session
  // was already valid — made pages listening for that event (Calendar, Dashboard) reload
  // their data on every bare window focus, even a brief alt-tab with nothing stale.
  useEffect(() => {
    const handleVisibilityCheck = async () => {
      if (document.visibilityState === 'visible') {
        await ensureValidSupabaseSession();
      }
    };

    window.addEventListener('visibilitychange', handleVisibilityCheck);
    window.addEventListener('focus', handleVisibilityCheck);

    handleVisibilityCheck();

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityCheck);
      window.removeEventListener('focus', handleVisibilityCheck);
    };
  }, []);

  const handleJoinWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim() || !user) return;
    setIsSubmittingWorkspace(true);
    setWorkspaceError('');
    try {
      const { data: ws, error: wsErr } = await supabase
        .from('workspaces')
        .select('id, workspace_name')
        .ilike('invite_code', inviteCodeInput.trim())
        .maybeSingle();

      if (wsErr) throw wsErr;
      if (!ws) {
        throw new Error('ไม่พบรหัสเชิญชวนของทีมนี้ / Invite code not found');
      }

      // Update user
      const { error: userErr } = await supabase
        .from('users')
        .update({ active_workspace_id: ws.id })
        .eq('id', user.id);

      if (userErr) throw userErr;

      // Add to workspace_users
      const isManager = /section manager|sec mgr|department manager|dept mgr|head of|director|ผู้จัดการ/i.test(user.position || '');
      const mappedRole = (isManager ? 'admin' : 'user') as 'admin' | 'manager' | 'user';

      const { error: memberErr } = await supabase
        .from('workspace_users')
        .upsert({
          workspace_id: ws.id,
          user_id: user.id,
          role: mappedRole
        }, { onConflict: 'workspace_id,user_id' });

      if (memberErr) throw memberErr;

      // Update session
      const updatedSession = {
        ...user,
        activeWorkspaceId: ws.id,
        workspaceInviteCode: inviteCodeInput.trim().toUpperCase(),
        workspaceRole: mappedRole
      };
      localStorage.setItem('worklog_session', JSON.stringify(updatedSession));
      setUser(updatedSession);
      showToast(`เข้าร่วมกลุ่ม ${ws.workspace_name} สำเร็จ!`, 'success');
      window.location.reload();
    } catch (err: any) {
      setWorkspaceError(err.message || 'Failed to join workspace');
    } finally {
      setIsSubmittingWorkspace(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim() || !newWorkspaceCode.trim() || !user) return;
    setIsSubmittingWorkspace(true);
    setWorkspaceError('');
    try {
      const { data: newWs, error: createErr } = await supabase
        .from('workspaces')
        .insert({
          workspace_name: newWorkspaceName.trim(),
          invite_code: newWorkspaceCode.trim().toUpperCase()
        })
        .select('id')
        .maybeSingle();

      if (createErr) {
        if (createErr.code === '23505') {
          throw new Error('ชื่อทีมหรือรหัสเชิญนี้มีอยู่แล้ว / Workspace name or invite code already exists');
        }
        throw createErr;
      }
      if (!newWs) throw new Error('สร้าง Workspace ไม่สำเร็จ');

      // Update user
      const { error: userErr } = await supabase
        .from('users')
        .update({ active_workspace_id: newWs.id })
        .eq('id', user.id);

      if (userErr) throw userErr;

      // Add as admin
      const { error: memberErr } = await supabase
        .from('workspace_users')
        .insert({
          workspace_id: newWs.id,
          user_id: user.id,
          role: 'admin'
        });

      if (memberErr) throw memberErr;

      const updatedSession = {
        ...user,
        activeWorkspaceId: newWs.id,
        workspaceInviteCode: newWorkspaceCode.trim().toUpperCase(),
        workspaceRole: 'admin' as 'admin' | 'manager' | 'user'
      };
      localStorage.setItem('worklog_session', JSON.stringify(updatedSession));
      setUser(updatedSession);
      showToast(`สร้างและเข้าร่วมกลุ่ม ${newWorkspaceName} สำเร็จ!`, 'success');
      window.location.reload();
    } catch (err: any) {
      setWorkspaceError(err.message || 'Failed to create workspace');
    } finally {
      setIsSubmittingWorkspace(false);
    }
  };

  // Self-healing check: if workspaceInviteCode is missing in active session, fetch it dynamically
  useEffect(() => {
    if (user && user.activeWorkspaceId && !user.workspaceInviteCode) {
      async function fetchInviteCode() {
        try {
          const { data } = await supabase
            .from('workspaces')
            .select('invite_code')
            .eq('id', user!.activeWorkspaceId)
            .maybeSingle();
          if (data?.invite_code) {
            const updatedUser = { ...user!, workspaceInviteCode: data.invite_code };
            setUser(updatedUser);
            localStorage.setItem('worklog_session', JSON.stringify(updatedUser));
          }
        } catch (e) {
          console.error('Failed to fetch workspace invite code on layout load:', e);
        }
      }
      fetchInviteCode();
    }
  }, [user]);

  // Load workspaces list for switcher if Super Admin
  const [workspacesList, setWorkspacesList] = useState<any[]>([]);
  const [isWorkspacePickerOpen, setIsWorkspacePickerOpen] = useState(false);
  const [workspaceSearch, setWorkspaceSearch] = useState('');
  useEffect(() => {
    if (user?.role === 'admin') {
      async function loadWorkspaces() {
        try {
          const { data } = await supabase
            .from('workspaces')
            .select('id, workspace_name, invite_code')
            .order('workspace_name');
          if (data) setWorkspacesList(data);
        } catch (e) {
          console.error('Failed to load workspaces list:', e);
        }
      }
      loadWorkspaces();
    }
  }, [user]);

  const handleSwitchWorkspace = async (workspaceId: string) => {
    if (!user) return;
    try {
      // A global admin remains a Super Admin while viewing any workspace.
      // Selecting a workspace is context, not a loss of global authority.
      const isSuperAdmin = user.role === 'admin';

      // Non-super-admins must be a member of the destination workspace before switching.
      if (workspaceId && !isSuperAdmin) {
        const { data: membership, error: memErr } = await supabase
          .from('workspace_users')
          .select('id')
          .eq('workspace_id', workspaceId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (memErr) throw memErr;
        if (!membership) {
          showToast('คุณไม่มีสิทธิ์เข้าถึง Workspace นี้', 'error');
          return;
        }
      }

      let updatedSession = { ...user };
      if (!workspaceId) {
        // Switch back to Global
        updatedSession.activeWorkspaceId = undefined;
        delete (updatedSession as any).workspaceName;
        delete (updatedSession as any).workspaceInviteCode;
      } else {
        const selected = workspacesList.find(w => w.id === workspaceId);
        updatedSession.activeWorkspaceId = workspaceId;
        (updatedSession as any).workspaceName = selected?.workspace_name || '';
        (updatedSession as any).workspaceInviteCode = selected?.invite_code || '';
      }

      // Audit: record any workspace switch (including super-admin cross-tenant support access)
      await supabase.from('tb_audit_log').insert({
        workspace_id: workspaceId || user.activeWorkspaceId || null,
        actor_id: user.id,
        actor_name: user.name || user.empId || user.id,
        action: 'SUPERADMIN_WORKSPACE_SWITCH',
        target_id: workspaceId || null,
        target_name: workspaceId ? workspacesList.find(w => w.id === workspaceId)?.workspace_name || '' : 'Global',
        metadata: { from: user.activeWorkspaceId || 'Global', to: workspaceId || 'Global', is_super_admin: isSuperAdmin }
      });

      // Update the profile through the authenticated identity mapping.
      const { data: { user: authUser }, error: authUserError } = await supabase.auth.getUser();
      if (authUserError || !authUser) throw authUserError || new Error('ไม่พบ Supabase Auth session');
      const dbVal = workspaceId || null;
      const { error: dbErr } = await supabase
        .from('users')
        .update({ active_workspace_id: dbVal })
        .eq('auth_user_id', authUser.id);

      if (dbErr) throw dbErr;

      localStorage.setItem('worklog_session', JSON.stringify(updatedSession));
      setUser(updatedSession);
      showToast(workspaceId ? `สลับไปฝ่าย ${updatedSession.workspaceName} สำเร็จ` : 'สลับกลับเป็นผู้ดูแลระบบส่วนกลางสำเร็จ', 'success');

      window.location.reload();
    } catch (err: any) {
      showToast('เกิดข้อผิดพลาดในการสลับ Workspace: ' + err.message, 'error');
    }
  };

  const { theme, toggleTheme } = useTheme();

  // Page access gating & redirection
  useEffect(() => {
    if (!user) return;
    const path = window.location.pathname;
    
    const isSuperAdmin = user.role === 'admin';
    const isWorkspaceAdmin = user.workspaceRole === 'admin';
    const isWorkspaceManager = user.workspaceRole === 'manager';

    if (path === '/admin' && !(isSuperAdmin || isWorkspaceAdmin || isWorkspaceManager)) {
      showToast('ไม่มีสิทธิ์เข้าถึงหน้านี้ / Permission Denied', 'error');
      navigate('/');
    }
    if ((path === '/projects' || path === '/projects/gantt' || path === '/projects/roadmap') && !(isSuperAdmin || isWorkspaceAdmin || isWorkspaceManager)) {
      showToast('ไม่มีสิทธิ์เข้าถึงหน้านี้ / Permission Denied', 'error');
      navigate('/');
    }
    if (path === '/team' && !(isSuperAdmin || isWorkspaceAdmin)) {
      showToast('ไม่มีสิทธิ์เข้าถึงหน้านี้ / Permission Denied', 'error');
      navigate('/');
    }
  }, [user, navigate, showToast]);

  // Background runner for pending Google Calendar sync submissions/updates
  useEffect(() => {
    async function processPendingSync() {
      const pendingStr = localStorage.getItem('gcal_pending_sync');
      if (!pendingStr) return;

      try {
        const pending = JSON.parse(pendingStr);
        // Clear immediately to prevent double processing / infinite loops
        localStorage.removeItem('gcal_pending_sync');

        showToast('กำลังกู้คืนข้อมูลและบันทึกใบงานโดยอัตโนมัติ... / Autocompleting worklog save...', 'info');

        if (pending.action === 'insert') {
          const insertedIds: string[] = [];
          for (const row of pending.inserts) {
            const { data, error } = await supabase
              .from('col_worklog')
              .insert(row)
              .select('id')
              .maybeSingle();

            if (error) throw error;
            if (data?.id) insertedIds.push(data.id);
          }

          // Sync to GCal
          for (const id of insertedIds) {
            try {
              await syncWorklogToGCal(id, 'insert');
            } catch (syncErr) {
              console.warn('[GCal] Background sync warning:', syncErr);
            }
          }

          showToast('บันทึกใบงานและซิงค์ลง Google Calendar สำเร็จ! / Worklog saved and synced successfully!', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } 
        else if (pending.action === 'update' && pending.logId) {
          const { error } = await supabase
            .from('col_worklog')
            .update(pending.updatePayload)
            .eq('id', pending.logId)
            .eq('workspace_id', user?.activeWorkspaceId);

          if (error) throw error;

          // Insert any remaining segments
          if (pending.inserts && pending.inserts.length > 0) {
            for (const row of pending.inserts) {
              const { data, error: errorNew } = await supabase
                .from('col_worklog')
                .insert(row)
                .select('id')
                .maybeSingle();
              if (errorNew) throw errorNew;
              if (data?.id) {
                try {
                  await syncWorklogToGCal(data.id, 'insert');
                } catch (syncErr) {
                  console.warn('[GCal] Background sync warning:', syncErr);
                }
              }
            }
          }

          // Sync the updated entry
          try {
            await syncWorklogToGCal(pending.logId, 'update');
          } catch (syncErr) {
            console.warn('[GCal] Background sync warning:', syncErr);
          }

          showToast('อัปเดตใบงานและซิงค์ลง Google Calendar สำเร็จ! / Worklog updated and synced successfully!', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        }
      } catch (err: unknown) {
        console.error('[AppLayout] Failed to process pending sync:', err);
        showToast('เกิดข้อผิดพลาดในการบันทึกและซิงค์ GCal: ' + getErrorMessage(err), 'error');
      }
    }

    processPendingSync();
  }, [showToast]);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  
  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('worklog_session');
    localStorage.removeItem('gcal_pending_sync');
    localStorage.removeItem('gcal_pending_origin');
    navigate('/login');
  };

  const getFormattedDate = () => {
    const now = new Date();
    const day = now.toLocaleDateString('en-US', { weekday: 'short' });    // Mon
    const date = now.getDate();                                            // 20
    const month = now.toLocaleDateString('en-US', { month: 'short' });    // Jul
    const year = now.getFullYear();                                        // 2026
    return `${day}, ${date} ${month} ${year}`; // "Mon, 20 Jul 2026"
  };

  const queryParams = new URLSearchParams(window.location.search);
  const isSharedView = queryParams.has('share');

  return (
    <div className="flex h-screen w-full overflow-hidden bg-theme-bg-page ai-cyber-grid text-theme-text font-sans relative">
      
      {/* Dynamic Background Glowing Blobs */}
      <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-12 right-1/4 w-[350px] h-[350px] bg-violet-600/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && !isSharedView && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      {!isSharedView && (
        <aside 
          className={cn(
            "fixed inset-y-0 left-0 z-30 w-64 bg-theme-surface-secondary/80 dark:bg-theme-bg-page/80 backdrop-blur-xl border-r border-theme-border/80 flex flex-col transform transition-all duration-300 ease-in-out md:relative md:translate-x-0 pt-[env(safe-area-inset-top,0px)] md:pt-0",
            isSidebarOpen ? "translate-x-0" : "-translate-x-full",
            isCollapsed ? "md:w-20" : "md:w-64"
          )}
        >
          <div className={cn(
            "h-16 flex items-center justify-between border-b border-theme-border/60 bg-theme-surface/50 dark:bg-theme-bg-page/20 transition-all duration-300",
            isCollapsed ? "px-4 justify-center" : "px-6"
          )}>
            <div className="flex items-center">
              <img src="/app-logo.png" alt="WL Logo" className="w-8 h-8 rounded-lg shadow-lg border border-indigo-400/20 shrink-0 object-cover" />
              {!isCollapsed && (
                <div className="ml-3 flex flex-col justify-center animate-fade-in">
                  <span className="text-sm font-black tracking-wider bg-gradient-to-r from-slate-800 to-slate-500 dark:from-white dark:to-slate-300 bg-clip-text text-transparent leading-none">
                    Worklog
                  </span>
                  <span className="text-[7.5px] font-semibold text-theme-text-secondary uppercase tracking-widest leading-none mt-0.5 whitespace-nowrap">
                    IMP Worklog System
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1">
              {/* Desktop Collapse Button */}
              <button 
                onClick={toggleCollapse} 
                className="hidden md:flex items-center justify-center p-1.5 rounded-lg border border-theme-border hover:border-indigo-500/50 dark:hover:border-indigo-500/50 bg-theme-surface hover:bg-indigo-50 dark:bg-theme-surface-secondary/50 dark:hover:bg-indigo-500/10 text-theme-text-muted hover:text-indigo-600 dark:text-theme-text-secondary dark:hover:text-indigo-400 transition-all duration-200"
                title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              >
                {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
              </button>

              {/* Close button for mobile */}
              <button onClick={toggleSidebar} className="md:hidden text-theme-text-muted hover:text-theme-text dark:text-theme-text-secondary dark:hover:text-theme-text-invert">
                <X size={20} />
              </button>
            </div>
          </div>
          

          {/* Grouped Navigation */}
          <nav className="flex-1 px-2.5 py-1.5 space-y-0.5 overflow-y-auto mt-1">
            
            {/* Section 1: My Work */}
            {!isCollapsed && (
              <h3 className="px-3 pt-1.5 pb-0.5 text-[9px] font-black uppercase text-indigo-400/80 dark:text-indigo-400/70 tracking-widest font-mono">
                {t('nav.myWork')}
              </h3>
            )}
            <NavItem to="/" icon={<LayoutDashboard size={16} />} label={t('nav.dashboard')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} end />
            <NavItem to="/log" icon={<PlusCircle size={16} />} label={t('nav.logWork')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/calendar" icon={<Calendar size={16} />} label={t('nav.calendar')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/routine-tasks" icon={<ListChecks size={16} />} label={t('nav.routineTask')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/migrate" icon={<UploadCloud size={16} />} label={t('nav.migrate')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />

            {/* Section 2: Collaboration & Projects */}
            {(user?.activeWorkspaceId || user?.role === 'admin' || !isCollapsed) && (
              <div className="border-t border-theme-border/25 my-1.5 pt-1">
                {!isCollapsed && (
                  <h3 className="px-3 pb-0.5 text-[9px] font-black uppercase text-indigo-400/80 dark:text-indigo-400/70 tracking-widest font-mono">
                    {t('nav.collaboration')}
                  </h3>
                )}
              </div>
            )}
            {(user?.role === 'admin' || user?.workspaceRole || user?.activeWorkspaceId) && (
              <NavItem to="/reports" icon={<FileText size={16} />} label={t('nav.reports')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            )}

            {/* Projects Nested Submenu */}
            {(user?.role === 'admin' || user?.workspaceRole === 'admin' || user?.workspaceRole === 'manager') && (
              <NavSubGroup
                icon={<FolderTree size={16} />}
                label={t('nav.projects')}
                isCollapsed={isCollapsed}
                isOpen={isProjectsOpen}
                onToggle={() => {
                  if (isCollapsed) {
                    navigate('/projects');
                    setIsSidebarOpen(false);
                  } else {
                    setIsProjectsOpen(prev => !prev);
                  }
                }}
                isActive={isProjectsActive}
              >
                <SubNavItem
                  to="/projects"
                  icon={<FolderTree size={13} />}
                  label={t('nav.projectTree')}
                  onClick={() => setIsSidebarOpen(false)}
                  end
                />
                <SubNavItem
                  to="/projects/gantt"
                  icon={<FolderKanban size={13} />}
                  label={t('nav.ganttRoadmap')}
                  onClick={() => setIsSidebarOpen(false)}
                  end
                />
              </NavSubGroup>
            )}

            {(user?.role === 'admin' || user?.workspaceRole === 'admin') && (
              <NavItem to="/team" icon={<User size={16} />} label={t('nav.team')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            )}
            {(user?.workspaceRole === 'admin' || user?.workspaceRole === 'manager') && user?.role !== 'admin' && (
              <AdminFlyoutNav variant="item" isCollapsed={isCollapsed} user={user} onNav={() => setIsSidebarOpen(false)} />
            )}
            <NavItem to="/leaderboard" icon={<Trophy size={16} />} label={t('nav.leaderboard')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />

            {/* Section 3: AI Copilot */}
            <div className="border-t border-theme-border/25 my-1.5 pt-1">
              {!isCollapsed && (
                <h3 className="px-3 pb-0.5 text-[9px] font-black uppercase text-indigo-400/80 dark:text-indigo-400/70 tracking-widest font-mono">
                  {t('nav.aiCopilot')}
                </h3>
              )}
            </div>
            <NavItem to="/ai-enterprise" icon={<Sparkles size={16} className="text-amber-500 dark:text-amber-400" />} label={t('nav.aiEnterprise', { defaultValue: 'AI Enterprise Hub' })} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/hrbp" icon={<Cpu size={16} />} label="AI Enhance" isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/appraisal" icon={<CalendarCheck size={16} />} label="AI Half - End Year" isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />
            <NavItem to="/ai-chat" icon={<MessageSquare size={16} />} label={t('nav.aiChat')} isCollapsed={isCollapsed} onClick={() => setIsSidebarOpen(false)} />

            {/* Section 4: ผู้ดูแลระบบใหญ่ (Super Admin) */}
            {user?.role === 'admin' && (
              <SysAdminSection isCollapsed={isCollapsed} user={user} onNav={() => setIsSidebarOpen(false)} />
            )}
          </nav>

          {/* Footer of Sidebar: Profile & Logout */}
          <div className="p-2 border-t border-theme-border/70 bg-theme-surface/50 dark:bg-theme-bg-page/40 flex flex-col gap-1">
            <NavItem 
              to="/profile" 
              icon={<User size={16} />} 
              label={t('nav.profile')} 
              isCollapsed={isCollapsed} 
              onClick={() => setIsSidebarOpen(false)} 
            />
            <button
              onClick={handleLogout}
              className={cn(
                "flex items-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-transparent hover:border-rose-200 dark:hover:border-rose-500/20 transition-all text-xs font-semibold tracking-wide w-full py-2 px-3",
                isCollapsed ? "md:justify-center px-2" : "space-x-2.5"
              )}
              title={isCollapsed ? t('nav.logout') : undefined}
            >
              <LogOut size={16} className="shrink-0" />
              {!isCollapsed ? (
                <span className="whitespace-nowrap animate-fade-in">{t('nav.logout')}</span>
              ) : (
                <span className="whitespace-nowrap animate-fade-in md:hidden">{t('nav.logout')}</span>
              )}
            </button>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gradient-to-b from-theme-surface-secondary via-theme-surface to-theme-surface-secondary dark:from-theme-bg-page dark:via-theme-bg-page/70 dark:to-theme-bg-page relative z-0">
        
        {/* Header */}
        <header className="pt-[env(safe-area-inset-top,0px)] min-h-[calc(4rem+env(safe-area-inset-top,0px))] flex-shrink-0 flex items-center justify-between px-4 md:px-8 border-b border-theme-border/50 bg-theme-surface/80 dark:bg-theme-surface/25 backdrop-blur-md relative z-[1]">
          {/* Mobile menu button & breadcrumbs */}
          {!isSharedView ? (
            <div className="flex items-center gap-3">
              <button 
                onClick={toggleSidebar}
                className="md:hidden p-2 -ml-2 text-theme-text-muted hover:text-theme-text dark:text-theme-text-secondary dark:hover:text-theme-text-invert rounded-xl hover:bg-theme-surface-tertiary dark:hover:bg-theme-surface-tertiary/60 transition-colors shrink-0"
              >
                <Menu size={24} />
              </button>
              <h2 className="hidden md:block text-sm font-black text-theme-text tracking-wide uppercase font-mono">
                Executive Diagnostics Dashboard
              </h2>
            </div>
          ) : (
             <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-500 to-indigo-500 flex items-center justify-center font-bold text-white shadow-lg border border-indigo-400/20 shrink-0">
                <span className="text-xs font-black tracking-tighter">IMP</span>
              </div>
              <span className="text-xs font-black tracking-wider uppercase text-theme-text ml-1 whitespace-nowrap">
                Worklog - PERFORMANCE DIAGNOSTICS
              </span>
            </div>
          )}

          {/* Right aligned user metadata and controls */}
          <div className="flex items-center gap-2 ml-auto min-w-0">
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => { setWorkspaceSearch(''); setIsWorkspacePickerOpen(true); }}
                className="flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1.5 rounded-xl shadow-sm hover:bg-rose-500/20 transition-colors cursor-pointer shrink-0"
                title={user.workspaceName || 'เลือก Workspace'}
              >
                <Shield size={12} className="text-rose-600 dark:text-rose-400 shrink-0" />
                <span className="hidden sm:inline text-[9px] font-black uppercase text-rose-600 dark:text-rose-400 tracking-wider whitespace-nowrap">
                  ADMIN:
                </span>
                <span className="text-[10px] font-extrabold text-rose-700 dark:text-rose-300 max-w-[90px] sm:max-w-[130px] truncate">
                  {user.workspaceName
                    ? user.workspaceName.replace('Improvement & Digital Innovation', 'IMP&IT').replace('Management Operating System', 'MOS')
                    : (user.activeWorkspaceId ? user.workspaceInviteCode || 'WS' : 'Global')}
                </span>
                <ChevronsUpDown size={11} className="shrink-0 text-rose-600 dark:text-rose-400" />
              </button>
            )}

            {/* Role Badge */}
            {!isSharedView && user && (() => {
              const isGlobalAdmin = user.role === 'admin';
              const wsRole = user.workspaceRole;
              let label = '';
              let colorClass = '';
              if (isGlobalAdmin) {
                label = 'Super Admin';
                colorClass = 'text-rose-700 dark:text-rose-400 bg-rose-500/15 border-rose-500/30';
              } else if (wsRole === 'admin') {
                label = 'WS Admin';
                colorClass = 'text-amber-700 dark:text-amber-400 bg-amber-500/15 border-amber-500/30';
              } else if (wsRole === 'manager') {
                label = 'Manager';
                colorClass = 'text-indigo-700 dark:text-indigo-400 bg-indigo-500/15 border-indigo-500/30';
              } else if (wsRole === 'user' || user.activeWorkspaceId) {
                label = 'Member';
                colorClass = 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
              }
              if (!label) return null;
              return (
                <span className={`hidden sm:inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest font-mono px-2 py-1 rounded-md border shrink-0 ${colorClass}`}>
                  <Shield size={9} />
                  {label}
                </span>
              );
            })()}

            <span className="hidden md:inline-block text-[11px] font-semibold text-theme-text-secondary bg-theme-surface-secondary border border-theme-border/80 px-2.5 py-1.5 rounded-lg font-mono tracking-wide whitespace-nowrap shrink-0">
              {getFormattedDate()}
            </span>
            
            {/* What's New Button */}
            {!isSharedView && (
              <button
                onClick={handleShowUpdateHistory}
                className="p-2 rounded-lg border border-theme-border bg-theme-surface-secondary hover:bg-theme-surface-tertiary dark:hover:bg-theme-surface-tertiary text-theme-text-secondary hover:text-theme-text dark:hover:text-theme-text-invert transition-all duration-200 active:scale-95 shrink-0"
                title="มีอะไรใหม่บ้าง"
              >
                <Gift size={16} />
              </button>
            )}

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-theme-border bg-theme-surface-secondary hover:bg-theme-surface-tertiary dark:hover:bg-theme-surface-tertiary text-theme-text-secondary hover:text-theme-text dark:hover:text-theme-text-invert transition-all duration-200 active:scale-95 shrink-0"
              title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            <LanguageToggle />

            {!isSharedView && (
              <div className="flex items-center space-x-3 pl-3 border-l border-theme-border shrink-0">
                <div className="w-8 h-8 rounded-full bg-theme-surface-tertiary flex items-center justify-center overflow-hidden ring-2 ring-indigo-500/20 shadow-lg shadow-indigo-500/5">
                  <img 
                    src={getUserAvatarUrl(user?.name, user?.empId, 120)}
                    alt="Avatar" 
                    className="w-full h-full object-cover" 
                    onError={(e) => {
                      e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'Guest')}&background=818cf8&color=fff`;
                    }}
                  />
                </div>
                <div className="hidden sm:flex flex-col text-left leading-none space-y-0.5">
                  <span className="text-xs font-bold text-theme-text">
                    {user?.name || 'Loading...'}
                  </span>
                  {user?.workspaceInviteCode ? (
                    <span className="text-[9px] text-indigo-500 dark:text-indigo-400 font-mono font-bold tracking-tight" title={`Workspace ID: ${user.activeWorkspaceId}`}>
                      WS: {user.workspaceInviteCode}
                    </span>
                  ) : user?.activeWorkspaceId ? (
                    <span className="text-[9px] text-indigo-500 dark:text-indigo-400 font-mono font-bold tracking-tight" title={`Workspace ID: ${user.activeWorkspaceId}`}>
                      WS: {user.activeWorkspaceId.substring(0, 8)}...
                    </span>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </header>

        {isWorkspacePickerOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => setIsWorkspacePickerOpen(false)}>
            <div className="w-full max-w-lg rounded-2xl border border-theme-border bg-theme-surface-modal p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-black text-theme-text">เลือก Workspace</h2>
                  <p className="text-xs text-theme-text-muted mt-1">เลือกบริบทการทำงานและการบันทึกใบงาน</p>
                </div>
                <button type="button" onClick={() => setIsWorkspacePickerOpen(false)} className="p-2 rounded-lg hover:bg-theme-surface-tertiary text-theme-text-muted"><X size={18} /></button>
              </div>
              <div className="relative mb-3">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted" />
                <input
                  autoFocus
                  value={workspaceSearch}
                  onChange={(e) => setWorkspaceSearch(e.target.value)}
                  placeholder="ค้นหาชื่อ Workspace..."
                  className="w-full rounded-xl border border-theme-border bg-theme-surface-secondary py-2.5 pl-9 pr-3 text-sm text-theme-text outline-none focus:border-indigo-500"
                />
              </div>
              <div className="max-h-[min(55vh,420px)] overflow-y-auto space-y-1">
                <button
                  type="button"
                  onClick={() => { setIsWorkspacePickerOpen(false); handleSwitchWorkspace(''); }}
                  className={cn('w-full flex items-center justify-between rounded-xl px-3 py-3 text-left hover:bg-theme-surface-tertiary', !user?.activeWorkspaceId && 'bg-indigo-500/10')}
                >
                  <span><span className="block text-sm font-bold text-theme-text">Global</span><span className="block text-xs text-theme-text-muted">ยังไม่เลือก Workspace</span></span>
                  {!user?.activeWorkspaceId && <Check size={17} className="text-indigo-400" />}
                </button>
                {workspacesList
                  .filter((ws) => ws.workspace_name.toLowerCase().includes(workspaceSearch.trim().toLowerCase()))
                  .map((ws) => (
                    <button
                      type="button"
                      key={ws.id}
                      onClick={() => { setIsWorkspacePickerOpen(false); handleSwitchWorkspace(ws.id); }}
                      className={cn('w-full flex items-center justify-between rounded-xl px-3 py-3 text-left hover:bg-theme-surface-tertiary', user?.activeWorkspaceId === ws.id && 'bg-indigo-500/10')}
                    >
                      <span><span className="block text-sm font-bold text-theme-text">{ws.workspace_name}</span><span className="block text-[10px] font-mono text-theme-text-muted">{ws.id}</span></span>
                      {user?.activeWorkspaceId === ws.id && <Check size={17} className="text-indigo-400" />}
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-4 md:p-8">
          {user && (!user.activeWorkspaceId || user.activeWorkspaceId === 'N/A') && user.role !== 'admin' && window.location.pathname !== '/profile' ? (
            <div className="max-w-md mx-auto my-12 p-8 ai-glass rounded-3xl border border-indigo-500/20 shadow-2xl space-y-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                  <Sparkles size={24} className="animate-pulse" />
                </div>
                <h2 className="text-xl font-extrabold text-theme-text tracking-tight">
                  จัดตั้งห้องทำงานของคุณ / Workspace Setup
                </h2>
                <p className="text-xs text-theme-text-muted">
                  ตรวจพบประวัติพนักงานของคุณแล้ว แต่ยังไม่มีกลุ่มทำงานสังกัดในระบบ กรุณากรอกรหัสเชิญชวนของทีมคุณ หรือขอจดทะเบียนทีมงานใหม่
                </p>
              </div>

              {workspaceError && (
                <div className="p-3 bg-red-500/5 border border-red-500/15 rounded-xl text-red-400 text-xs font-semibold text-center">
                  {workspaceError}
                </div>
              )}

              {/* Tabs */}
              <div className="flex border-b border-theme-border/60 pb-2">
                <button
                  type="button"
                  onClick={() => setOnboardingTab('join')}
                  className={cn(
                    "flex-1 py-2 text-xs font-extrabold transition-all border-b-2",
                    onboardingTab === 'join' ? "border-indigo-500 text-indigo-500" : "border-transparent text-theme-text-muted"
                  )}
                >
                  เข้าร่วมกลุ่ม (Join Team)
                </button>
                {/* Only managers or super admins can create workspaces */}
                {(user.role === 'admin' || /section manager|sec mgr|department manager|dept mgr|head of|director|ผู้จัดการ/i.test(user.position || '')) && (
                  <button
                    type="button"
                    onClick={() => setOnboardingTab('create')}
                    className={cn(
                      "flex-1 py-2 text-xs font-extrabold transition-all border-b-2",
                      onboardingTab === 'create' ? "border-indigo-500 text-indigo-500" : "border-transparent text-theme-text-muted"
                    )}
                  >
                    สร้างกลุ่มใหม่ (Create Team)
                  </button>
                )}
              </div>

              {/* Fallback: ถ้า user ไม่ใช่ระดับ manager ให้แจ้งติดต่อ Admin */}
              {!(user.role === 'admin' || /section manager|sec mgr|department manager|dept mgr|head of|director|ผู้จัดการ/i.test(user.position || '')) && (
                <div className="mt-1 flex items-start gap-2.5 p-3 rounded-xl bg-amber-500/5 border border-amber-500/15 text-[11px] text-amber-600 dark:text-amber-400 leading-relaxed">
                  <span className="text-base leading-none mt-0.5">💡</span>
                  <span>
                    หากยังไม่มีกลุ่มงานในระบบ กรุณาติดต่อ <strong>Admin HR ที่สังกัด</strong> เพื่อขอรหัสเชิญชวน (Invite Code) หรือให้ Admin สร้างกลุ่มงานให้
                  </span>
                </div>
              )}


              {onboardingTab === 'join' ? (
                <form onSubmit={handleJoinWorkspace} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-theme-text-secondary uppercase tracking-widest">
                      รหัสเชิญชวนเข้ากลุ่ม (Invite Code)
                    </label>
                    <input
                      type="text"
                      value={inviteCodeInput}
                      onChange={(e) => setInviteCodeInput(e.target.value)}
                      placeholder="ตัวอย่าง: IMP-TEAM-99"
                      className="w-full bg-theme-bg-page/60 border border-theme-border rounded-xl py-3 px-4 text-theme-text placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-sm"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmittingWorkspace}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold uppercase tracking-wider text-xs rounded-xl py-3 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 transition-all cursor-pointer"
                  >
                    {isSubmittingWorkspace ? 'กำลังตรวจสอบ...' : 'เข้าร่วม Workspace'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleCreateWorkspace} className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-theme-text-secondary uppercase tracking-widest">
                      ชื่อกลุ่มงาน / แผนก (Workspace Name)
                    </label>
                    <input
                      type="text"
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      placeholder="ตัวอย่าง: Real Estate Marketing"
                      className="w-full bg-theme-bg-page/60 border border-theme-border rounded-xl py-3 px-4 text-theme-text placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-sm"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold text-theme-text-secondary uppercase tracking-widest">
                      รหัสคำเชิญใหม่ (Custom Invite Code)
                    </label>
                    <input
                      type="text"
                      value={newWorkspaceCode}
                      onChange={(e) => setNewWorkspaceCode(e.target.value)}
                      placeholder="ตัวอย่าง: RE-MKT-99"
                      className="w-full bg-theme-bg-page/60 border border-theme-border rounded-xl py-3 px-4 text-theme-text placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-sm"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmittingWorkspace}
                    className="w-full bg-indigo-500 hover:bg-indigo-600 text-white font-extrabold uppercase tracking-wider text-xs rounded-xl py-3 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/10 transition-all cursor-pointer"
                  >
                    {isSubmittingWorkspace ? 'กำลังสร้าง...' : 'สร้างและเชื่อมต่อ Workspace'}
                  </button>
                </form>
              )}

              {/* Detected HRMS Stats Card */}
              <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-800 space-y-2 text-[11px]">
                <p className="font-bold text-slate-400 uppercase tracking-widest">
                  ข้อมูลโปรไฟล์ทางการของคุณ (HRMS Profile)
                </p>
                <div className="grid grid-cols-2 gap-y-1 text-slate-300 font-medium">
                  <div className="text-slate-400">รหัสพนักงาน:</div>
                  <div className="font-mono text-indigo-400">{user.empId || 'N/A'}</div>
                  <div className="text-slate-400">ตำแหน่งงาน:</div>
                  <div className="text-slate-200">{user.position || 'N/A'}</div>
                  <div className="text-slate-400">หน่วยงาน (BU):</div>
                  <div className="text-slate-200">{user.department || 'N/A'}</div>
                </div>
              </div>
            </div>
          ) : (
            <div className="pb-20 md:pb-0 min-h-full">
              {children}
            </div>
          )}
        </div>

        {/* Mobile Bottom Navigation Bar */}
        {!isSharedView && user && (
          <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-theme-surface/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-theme-border/80 px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around shadow-2xl">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all min-h-[48px] min-w-[56px]",
                  isActive ? "text-indigo-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <LayoutDashboard size={20} />
              <span className="text-[10px] mt-0.5">{t('nav.dashboard', { defaultValue: 'ภาพรวม' })}</span>
            </NavLink>

            <NavLink
              to="/log"
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all min-h-[48px] min-w-[56px] relative",
                  isActive ? "text-indigo-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center -mt-1 shadow-md text-indigo-400">
                <PlusCircle size={20} />
              </div>
              <span className="text-[10px] mt-0.5">{t('nav.logWork', { defaultValue: 'ลงงาน' })}</span>
            </NavLink>

            <NavLink
              to="/calendar"
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all min-h-[48px] min-w-[50px]",
                  isActive ? "text-indigo-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <Calendar size={19} />
              <span className="text-[9.5px] mt-0.5">{t('nav.calendar', { defaultValue: 'ปฏิทิน' })}</span>
            </NavLink>

            <NavLink
              to="/ai-chat"
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all min-h-[48px] min-w-[50px]",
                  isActive ? "text-violet-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <MessageSquare size={19} className="text-violet-500" />
              <span className="text-[9.5px] mt-0.5 font-bold text-violet-600 dark:text-violet-400">AI Chat</span>
            </NavLink>

            <NavLink
              to="/reports"
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all min-h-[48px] min-w-[50px]",
                  isActive ? "text-indigo-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <FileText size={19} />
              <span className="text-[9.5px] mt-0.5">{t('nav.reports', { defaultValue: 'รายงาน' })}</span>
            </NavLink>

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                cn(
                  "flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all min-h-[48px] min-w-[56px]",
                  isActive ? "text-indigo-500 font-bold" : "text-theme-text-muted hover:text-theme-text"
                )
              }
            >
              <User size={20} />
              <span className="text-[10px] mt-0.5">{t('nav.profile', { defaultValue: 'โปรไฟล์' })}</span>
            </NavLink>
          </nav>
        )}
      </main>

      {!isSharedView && user && (
        <UpdateAnnouncementModal
          isOpen={isUpdateModalOpen}
          onClose={handleCloseUpdateModal}
          showHistory={showUpdateHistory}
        />
      )}
    </div>
  );
}

interface NavItemProps {
  to: string;
  icon: ReactNode;
  label: string;
  isCollapsed?: boolean;
  onClick?: () => void;
  forceActive?: boolean;
  end?: boolean;
}

const NAV_ACTIVE_CLASS = "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/25 after:absolute after:left-0 after:top-1/4 after:h-1/2 after:w-1 after:bg-indigo-600 dark:after:bg-indigo-500 after:rounded-r-full shadow-xs font-semibold";
const NAV_INACTIVE_CLASS = "text-theme-text-secondary hover:bg-theme-surface-tertiary hover:text-theme-text border border-transparent";

function NavItem({ to, icon, label, isCollapsed, onClick, forceActive, end }: NavItemProps) {
  const activeClass = NAV_ACTIVE_CLASS;
  const inactiveClass = NAV_INACTIVE_CLASS;

  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center rounded-lg transition-all duration-200 group text-[13px] font-medium relative overflow-hidden",
          isCollapsed ? "md:justify-center space-x-2.5 md:space-x-0 py-2 px-2" : "space-x-2.5 px-3 py-2",
          (forceActive !== undefined ? forceActive : isActive) ? activeClass : inactiveClass
        )
      }
      title={isCollapsed ? label : undefined}
    >
      <span className={cn(
        "transition-transform duration-200 group-hover:scale-105 shrink-0",
        "text-theme-text-muted group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
      )}>
        {icon}
      </span>
      {!isCollapsed ? (
        <span className="tracking-wide whitespace-nowrap animate-fade-in truncate">{label}</span>
      ) : (
        <span className="tracking-wide whitespace-nowrap animate-fade-in md:hidden">{label}</span>
      )}
    </NavLink>
  );
}

function NavSubGroup({
  icon,
  label,
  isCollapsed,
  isOpen,
  onToggle,
  isActive,
  children
}: {
  icon: ReactNode;
  label: string;
  isCollapsed?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  isActive: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          "w-full flex items-center justify-between rounded-lg transition-all duration-200 group text-[13px] font-medium py-2 relative",
          isCollapsed ? "md:justify-center px-2" : "px-3",
          isActive
            ? "bg-indigo-50/70 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-semibold"
            : "text-theme-text-secondary hover:bg-theme-surface-tertiary hover:text-theme-text"
        )}
        title={isCollapsed ? label : undefined}
      >
        <div className="flex items-center space-x-2.5 min-w-0">
          <span className={cn(
            "transition-transform duration-200 group-hover:scale-105 shrink-0",
            isActive ? "text-indigo-600 dark:text-indigo-400" : "text-theme-text-muted group-hover:text-theme-text"
          )}>
            {icon}
          </span>
          {!isCollapsed && (
            <span className="tracking-wide truncate">{label}</span>
          )}
        </div>
        {!isCollapsed && (
          <span className="text-theme-text-muted transition-transform duration-200 shrink-0 ml-1">
            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
        )}
      </button>

      {/* Sub-items (only when expanded) */}
      {!isCollapsed && isOpen && (
        <div className="pl-4 pr-1 py-0.5 space-y-0.5 border-l-2 border-indigo-200/50 dark:border-indigo-500/25 ml-4 animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}

function SubNavItem({
  to,
  icon,
  label,
  onClick,
  end
}: {
  to: string;
  icon?: ReactNode;
  label: string;
  onClick?: () => void;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      onClick={onClick}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2 py-1.5 px-2.5 rounded-md text-[12px] font-medium transition-all duration-150",
          isActive
            ? "bg-indigo-100/70 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs"
            : "text-theme-text-secondary hover:bg-theme-surface-tertiary/80 hover:text-theme-text"
        )
      }
    >
      {icon && <span className="shrink-0 opacity-80">{icon}</span>}
      <span className="truncate">{label}</span>
    </NavLink>
  );
}

// "Admin" row that opens a flyout (cascading submenu) listing the Master Data
// collections to its right, instead of a column inside the Admin page itself.
// The panel is portaled to <body> with fixed positioning because the sidebar's
// <nav> scrolls (overflow clips absolutely positioned children).
function AdminFlyoutNav({
  variant,
  isCollapsed,
  user,
  onNav,
}: {
  variant: 'item' | 'sub';
  isCollapsed: boolean;
  user: SessionUser | null;
  onNav: () => void;
}) {
  const { t } = useTranslation();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; maxHeight: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const tabs = getAllowedAdminTabs(user);
  const isOnAdmin = location.pathname === '/admin';
  const currentTab = isOnAdmin ? new URLSearchParams(location.search).get('tab') || getDefaultAdminTab(user) : null;

  const updatePos = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const panelWidth = 232;
    const left = Math.max(8, Math.min(r.right + 8, window.innerWidth - panelWidth - 8));
    // Rows low on the screen open upward so a tall list never runs off the bottom.
    setPos(
      r.top > window.innerHeight / 2
        ? { left, bottom: window.innerHeight - r.bottom, maxHeight: r.bottom - 12 }
        : { left, top: r.top, maxHeight: window.innerHeight - r.top - 12 }
    );
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: MouseEvent) => {
      const node = e.target as Node;
      if (triggerRef.current?.contains(node) || menuRef.current?.contains(node)) return;
      setIsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [isOpen, updatePos]);

  const handleToggle = () => {
    if (!isOpen) updatePos();
    setIsOpen((prev) => !prev);
  };

  const isActive = isOnAdmin || isOpen;
  const label = t('nav.admin');

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title={isCollapsed ? label : undefined}
        className={
          variant === 'item'
            ? cn(
                "w-full flex items-center rounded-lg transition-all duration-200 group text-[13px] font-medium relative overflow-hidden",
                isCollapsed ? "md:justify-center space-x-2.5 md:space-x-0 py-2 px-2" : "space-x-2.5 px-3 py-2",
                isActive ? NAV_ACTIVE_CLASS : NAV_INACTIVE_CLASS
              )
            : cn(
                "w-full flex items-center gap-2 py-1.5 px-2.5 rounded-md text-[12px] font-medium transition-all duration-150",
                isActive
                  ? "bg-indigo-100/70 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold shadow-xs"
                  : "text-theme-text-secondary hover:bg-theme-surface-tertiary/80 hover:text-theme-text"
              )
        }
      >
        <span className={cn("shrink-0", variant === 'item' ? "text-theme-text-muted group-hover:text-indigo-600 dark:group-hover:text-indigo-400" : "opacity-80")}>
          <Database size={variant === 'item' ? 16 : 13} />
        </span>
        {!isCollapsed ? (
          <>
            <span className="tracking-wide whitespace-nowrap truncate flex-1 text-left">{label}</span>
            <ChevronRight size={14} className="shrink-0 text-theme-text-muted" />
          </>
        ) : (
          <span className="tracking-wide whitespace-nowrap md:hidden">{label}</span>
        )}
      </button>

      {isOpen && pos && (
        <ModalPortal>
          <div
            ref={menuRef}
            role="menu"
            className="fixed z-[70] w-56 overflow-y-auto rounded-xl border border-theme-border bg-theme-surface shadow-2xl p-1.5 animate-fade-in"
            style={{ left: pos.left, top: pos.top, bottom: pos.bottom, maxHeight: pos.maxHeight }}
          >
            <div className="px-2.5 pt-1 pb-1.5 text-[10px] font-black uppercase tracking-widest text-theme-text-muted">
              Master Data
            </div>
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isCurrent = currentTab === tab.key;
              return (
                <Link
                  key={tab.key}
                  to={`/admin?tab=${tab.key}`}
                  role="menuitem"
                  onClick={() => {
                    setIsOpen(false);
                    onNav();
                  }}
                  className={cn(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors",
                    isCurrent
                      ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 font-semibold"
                      : "text-theme-text-secondary hover:bg-theme-surface-tertiary hover:text-theme-text"
                  )}
                >
                  <Icon size={14} className="shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </ModalPortal>
      )}
    </>
  );
}

function SysAdminSection({ isCollapsed, user, onNav }: { isCollapsed: boolean; user: SessionUser | null; onNav: () => void }) {
  const { t } = useTranslation();
  const location = useLocation();
  const isWorkspacesActive = location.pathname === '/workspaces';
  const isMasterDataActive = location.pathname === '/admin';
  const isSysAdminActive = isWorkspacesActive || isMasterDataActive;

  const [isSysAdminOpen, setIsSysAdminOpen] = useState(() => isSysAdminActive);

  useEffect(() => {
    if (isSysAdminActive) {
      setIsSysAdminOpen(true);
    }
  }, [isSysAdminActive]);

  return (
    <div className="border-t border-rose-500/20 my-1.5 pt-1">
      {isCollapsed ? (
        <NavItem
          to="/workspaces"
          icon={<Shield size={16} className="text-rose-400" />}
          label={t('nav.systemAdmin')}
          isCollapsed={isCollapsed}
          onClick={onNav}
          forceActive={isSysAdminActive}
        />
      ) : (
        <NavSubGroup
          icon={<Shield size={16} className="text-rose-400" />}
          label={t('nav.systemAdmin')}
          isCollapsed={isCollapsed}
          isOpen={isSysAdminOpen}
          onToggle={() => setIsSysAdminOpen(prev => !prev)}
          isActive={isSysAdminActive}
        >
          <SubNavItem
            to="/workspaces"
            icon={<LayoutGrid size={13} />}
            label={t('nav.workspaces')}
            onClick={onNav}
          />
          <AdminFlyoutNav variant="sub" isCollapsed={isCollapsed} user={user} onNav={onNav} />
        </NavSubGroup>
      )}
    </div>
  );
}
