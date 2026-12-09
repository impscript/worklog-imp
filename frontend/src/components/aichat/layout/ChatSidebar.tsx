import React, { useState, useMemo } from 'react';
import {
  SquarePen,
  MessageSquare,
  Search,
  Trash2,
  Pin,
  Key,
  X,
  Sparkles,
  PanelLeftClose,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Sun,
  Moon,
} from 'lucide-react';
import type { ChatSession, GroupedSessions } from '../../../hooks/useChatSessions';
import { cn } from '../../../lib/utils';

interface ChatSidebarProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onCreateNewChat: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  onTogglePinSession: (id: string) => void;
  onOpenClearModal: (type: 'history' | 'key') => void;
  onOpenApiKeyModal: () => void;
  onOpenTaskKitsModal: () => void;
  onOpenGraduationModal: () => void;
  onBackToWorklog: () => void;
  hasApiKey: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  isOpen,
  onToggleOpen,
  isMobileOpen,
  onCloseMobile,
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateNewChat,
  onDeleteSession,
  onTogglePinSession,
  onOpenClearModal,
  onOpenApiKeyModal,
  onOpenTaskKitsModal,
  onOpenGraduationModal,
  onBackToWorklog,
  hasApiKey,
  theme,
  onToggleTheme,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSessions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(q));
  }, [sessions, searchQuery]);

  const grouped = useMemo((): GroupedSessions => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 86400000;
    const last7DaysStart = todayStart - 86400000 * 7;

    const res: GroupedSessions = { today: [], yesterday: [], last7Days: [], older: [] };

    filteredSessions.forEach((s) => {
      const time = new Date(s.createdAt).getTime();
      if (s.isPinned || time >= todayStart) {
        res.today.push(s);
      } else if (time >= yesterdayStart) {
        res.yesterday.push(s);
      } else if (time >= last7DaysStart) {
        res.last7Days.push(s);
      } else {
        res.older.push(s);
      }
    });
    return res;
  }, [filteredSessions]);

  const renderSessionGroup = (title: string, groupSessions: ChatSession[]) => {
    if (groupSessions.length === 0) return null;

    return (
      <div className="space-y-0.5 my-2">
        <div className="text-[11px] font-semibold text-theme-text-muted px-2.5 py-1">
          {title}
        </div>
        {groupSessions.map((s) => {
          const isActive = s.id === activeSessionId;
          return (
            <div
              key={s.id}
              onClick={() => {
                onSelectSession(s.id);
                onCloseMobile();
              }}
              className={cn(
                'group flex items-center justify-between px-2.5 py-2 rounded-xl text-[13px] cursor-pointer transition-colors relative select-none',
                isActive
                  ? 'bg-theme-surface-secondary text-theme-text font-semibold'
                  : 'text-theme-text-secondary hover:bg-theme-surface-secondary/70 hover:text-theme-text'
              )}
            >
              <div className="flex items-center gap-2 min-w-0 pr-2">
                {s.isPinned && <Pin size={12} className="shrink-0 fill-amber-400 text-amber-400" />}
                <span className="truncate">{s.title || 'บทสนทนาใหม่'}</span>
              </div>

              {/* Action Icons */}
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinSession(s.id);
                  }}
                  className="p-1 rounded-lg hover:bg-theme-surface text-theme-text-muted hover:text-amber-500 transition-colors cursor-pointer"
                  title={s.isPinned ? 'ถอดหมุด' : 'ปักหมุด'}
                >
                  <Pin size={12} className={cn(s.isPinned && 'fill-amber-400 text-amber-400')} />
                </button>
                <button
                  type="button"
                  onClick={(e) => onDeleteSession(s.id, e)}
                  className="p-1 rounded-lg hover:bg-theme-surface text-theme-text-muted hover:text-rose-500 transition-colors cursor-pointer"
                  title="ลบแชทนี้"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between overflow-hidden bg-theme-surface/70 dark:bg-theme-bg-page/90">
      {/* Top Section: Brand + New Chat + Search + Workspace */}
      <div className="p-3 space-y-2">
        {/* Desktop Brand & Collapse */}
        <div className="hidden md:flex items-center justify-between px-1.5 py-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles size={14} />
            </div>
            <span className="font-bold text-sm text-theme-text truncate">Worklog AI</span>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
            title="ซ่อนแถบข้าง"
            aria-label="ซ่อนแถบข้าง"
          >
            <PanelLeftClose size={16} />
          </button>
        </div>

        {/* New Chat Button (Open WebUI style) */}
        <button
          type="button"
          onClick={() => {
            onCreateNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-semibold text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer select-none"
        >
          <SquarePen size={16} className="text-indigo-500 shrink-0" />
          <span>แชทใหม่ (New Chat)</span>
        </button>

        {/* Search Chat Input */}
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-2.5 text-theme-text-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาแชท..."
            className="w-full text-xs py-2 pl-8 pr-3 rounded-xl border border-theme-border/70 bg-theme-surface text-theme-text placeholder:text-theme-text-muted focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Workspace Quick Tools (moved from cluttered header) */}
        <div className="pt-1 space-y-0.5 border-t border-theme-border/40">
          <div className="text-[11px] font-semibold text-theme-text-muted px-2.5 pt-1.5 pb-0.5">
            Workspace
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenTaskKitsModal();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[13px] text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
          >
            <BookOpen size={15} className="text-indigo-500 shrink-0" />
            <span className="truncate">โจทย์ตามฝ่ายงาน</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenGraduationModal();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-[13px] text-theme-text-secondary hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
          >
            <GraduationCap size={15} className="text-amber-500 shrink-0" />
            <span className="truncate">ขอสิทธิ์จากผล Sandbox</span>
          </button>
        </div>
      </div>

      {/* Middle: Sessions List */}
      <div className="flex-1 overflow-y-auto px-3 pb-2 custom-scrollbar border-t border-theme-border/40">
        {sessions.length === 0 ? (
          <div className="text-center py-10 text-xs text-theme-text-muted space-y-2">
            <MessageSquare size={22} className="mx-auto opacity-30" />
            <p>ยังไม่มีประวัติการสนทนา</p>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-8 text-xs text-theme-text-muted">
            ไม่พบแชทที่ตรงกับคำค้นหา
          </div>
        ) : (
          <>
            {renderSessionGroup('ปักหมุด / วันนี้', grouped.today)}
            {renderSessionGroup('เมื่อวานนี้', grouped.yesterday)}
            {renderSessionGroup('7 วันที่ผ่านมา', grouped.last7Days)}
            {renderSessionGroup('ก่อนหน้านี้', grouped.older)}
          </>
        )}
      </div>

      {/* Bottom Bar: API Key + Theme + Clear + Back to Worklog */}
      <div className="p-3 border-t border-theme-border/60 space-y-1.5 text-xs bg-theme-surface/50 dark:bg-theme-bg-page/60">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="flex-1 flex items-center justify-between px-2.5 py-2 rounded-xl border border-theme-border/70 bg-theme-surface hover:bg-theme-surface-secondary text-theme-text transition-colors cursor-pointer min-w-0"
            title="ตั้งค่า OpenRouter API Key"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Key size={13} className={hasApiKey ? 'text-emerald-500 shrink-0' : 'text-amber-500 shrink-0'} />
              <span className="font-medium text-[11px] truncate">
                {hasApiKey ? 'API Key พร้อมใช้' : 'ตั้งค่า API Key'}
              </span>
            </div>
            <span
              className={cn(
                'w-2 h-2 rounded-full shrink-0',
                hasApiKey ? 'bg-emerald-500' : 'bg-amber-500'
              )}
            />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-xl border border-theme-border/70 bg-theme-surface hover:bg-theme-surface-secondary text-theme-text-muted hover:text-theme-text transition-colors cursor-pointer shrink-0"
            title={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            aria-label="สลับธีมสี"
          >
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>

          {sessions.length > 0 && (
            <button
              type="button"
              onClick={() => onOpenClearModal('history')}
              className="p-2 rounded-xl border border-theme-border/70 bg-theme-surface hover:bg-rose-500/10 text-theme-text-muted hover:text-rose-500 transition-colors cursor-pointer shrink-0"
              title="ล้างประวัติแชททั้งหมด"
              aria-label="ล้างประวัติแชททั้งหมด"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>

        {/* Back to Worklog Button */}
        <button
          type="button"
          onClick={onBackToWorklog}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-theme-border/80 bg-theme-surface hover:bg-theme-surface-secondary text-theme-text font-semibold text-xs transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>กลับหน้า Worklog</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'border-r border-theme-border/60 shrink-0 hidden md:flex flex-col transition-all duration-200 relative overflow-hidden',
          isOpen ? 'w-64 lg:w-72' : 'w-0 border-r-0'
        )}
      >
        <div className="w-64 lg:w-72 h-full">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="w-4/5 max-w-xs h-full bg-theme-surface dark:bg-theme-bg-page border-r border-theme-border flex flex-col shadow-2xl animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-theme-border/60">
              <span className="font-bold text-sm text-theme-text flex items-center gap-2">
                <Sparkles size={15} className="text-indigo-500" />
                Worklog AI
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg text-theme-text-muted hover:text-theme-text cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sidebarContent}</div>
          </div>
          <div className="flex-1" onClick={onCloseMobile} />
        </div>
      )}
    </>
  );
};
