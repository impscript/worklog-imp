import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  PanelLeftOpen,
  ChevronDown,
  Search,
  Check,
  Brain,
  LayoutTemplate,
  Swords,
  ArrowLeft,
  SquarePen,
} from 'lucide-react';
import type { ModelInfo, ThinkingLevel } from '../../../hooks/useOpenRouterModels';
import { SMART_PRESETS } from '../../../hooks/useOpenRouterModels';
import { cn } from '../../../lib/utils';

interface ChatHeaderProps {
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenMobileHistory: () => void;
  onCreateNewChat: () => void;
  onBackToWorklog: () => void;
  activeModelInfo: ModelInfo;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  favoriteModelsList: ModelInfo[];
  thinkingLevel: ThinkingLevel;
  onChangeThinkingLevel: (level: ThinkingLevel) => void;
  onOpenModelSearch: () => void;
  hasArtifacts: boolean;
  isArtifactDrawerOpen: boolean;
  onToggleArtifactDrawer: () => void;
  isArenaMode?: boolean;
  onToggleArenaMode?: () => void;
}

const THINKING_OPTIONS: Array<{ level: ThinkingLevel; icon: string; label: string; hint: string }> = [
  { level: 'low', icon: '⚡', label: 'เร็ว', hint: 'ตอบเร็ว คิดน้อย' },
  { level: 'medium', icon: '⚖️', label: 'สมดุล', hint: 'สมดุลระหว่างความเร็วและความลึก' },
  { level: 'high', icon: '🧠', label: 'คิดลึก', hint: 'คิดละเอียดที่สุด' },
];

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  isSidebarOpen,
  onToggleSidebar,
  onOpenMobileHistory,
  onCreateNewChat,
  onBackToWorklog,
  activeModelInfo,
  selectedModel,
  onSelectModel,
  favoriteModelsList,
  thinkingLevel,
  onChangeThinkingLevel,
  onOpenModelSearch,
  hasArtifacts,
  isArtifactDrawerOpen,
  onToggleArtifactDrawer,
  isArenaMode = false,
  onToggleArenaMode,
}) => {
  const [isModelMenuOpen, setIsModelMenuOpen] = useState(false);
  const [isThinkingMenuOpen, setIsThinkingMenuOpen] = useState(false);
  const modelMenuRef = useRef<HTMLDivElement>(null);
  const thinkingMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modelMenuRef.current && !modelMenuRef.current.contains(e.target as Node)) {
        setIsModelMenuOpen(false);
      }
      if (thinkingMenuRef.current && !thinkingMenuRef.current.contains(e.target as Node)) {
        setIsThinkingMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentThinking = THINKING_OPTIONS.find((t) => t.level === thinkingLevel) || THINKING_OPTIONS[1];

  return (
    <header className="shrink-0 relative z-20 h-13 px-3 sm:px-4 flex items-center justify-between gap-2">
      {/* Left: Sidebar toggle (when collapsed / mobile) + Unified Model Dropdown */}
      <div className="flex items-center gap-1.5 min-w-0">
        {!isSidebarOpen && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-xl text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
            title="แสดงแถบข้าง"
            aria-label="แสดงแถบข้าง"
          >
            <PanelLeftOpen size={18} />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenMobileHistory}
          className="inline-flex md:hidden items-center justify-center w-9 h-9 rounded-xl text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
          aria-label="เปิดประวัติการสนทนา"
        >
          <Menu size={18} />
        </button>

        {!isSidebarOpen && (
          <button
            type="button"
            onClick={onCreateNewChat}
            className="hidden md:inline-flex items-center justify-center w-9 h-9 rounded-xl text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
            title="แชทใหม่"
            aria-label="แชทใหม่"
          >
            <SquarePen size={17} />
          </button>
        )}

        {/* Unified Open WebUI-style Model Picker */}
        <div className="relative min-w-0" ref={modelMenuRef}>
          <button
            type="button"
            onClick={() => setIsModelMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl hover:bg-theme-surface-secondary text-theme-text transition-colors cursor-pointer max-w-[230px] sm:max-w-[320px]"
            aria-expanded={isModelMenuOpen}
            aria-label="เลือกโมเดล AI"
          >
            <span className="font-semibold text-sm truncate">{activeModelInfo.name}</span>
            <ChevronDown size={15} className="text-theme-text-muted shrink-0" />
          </button>

          {isModelMenuOpen && (
            <div className="absolute left-0 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-theme-border bg-theme-surface dark:bg-theme-bg-page shadow-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="max-h-80 overflow-y-auto custom-scrollbar space-y-1">
                <div className="px-2.5 py-1 text-[11px] font-semibold text-theme-text-muted">
                  โมเดลแนะนำ (Presets)
                </div>
                {SMART_PRESETS.map((preset) => {
                  const active = selectedModel === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectModel(preset.id);
                        setIsModelMenuOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer',
                        active ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300' : 'hover:bg-theme-surface-secondary text-theme-text'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{preset.name}</div>
                        <div className="text-[11px] text-theme-text-muted truncate">{preset.bestFor}</div>
                      </div>
                      {active && <Check size={14} className="shrink-0 mt-0.5 text-indigo-500" />}
                    </button>
                  );
                })}

                {favoriteModelsList.length > 0 && (
                  <>
                    <div className="px-2.5 pt-2 pb-1 text-[11px] font-semibold text-theme-text-muted border-t border-theme-border/40">
                      โมเดลโปรด ({favoriteModelsList.length})
                    </div>
                    {favoriteModelsList.map((m) => {
                      const active = selectedModel === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onSelectModel(m.id);
                            setIsModelMenuOpen(false);
                          }}
                          className={cn(
                            'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer',
                            active ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 font-semibold' : 'hover:bg-theme-surface-secondary text-theme-text'
                          )}
                        >
                          <span className="truncate">{m.name}</span>
                          {active && <Check size={14} className="shrink-0 text-indigo-500" />}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>

              <div className="pt-1.5 mt-1.5 border-t border-theme-border/50">
                <button
                  type="button"
                  onClick={() => {
                    setIsModelMenuOpen(false);
                    onOpenModelSearch();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                >
                  <Search size={14} />
                  <span>ค้นหาโมเดลทั้งหมดใน OpenRouter...</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right: Minimal Utility Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Back to Worklog (visible on mobile or when sidebar is collapsed) */}
        <button
          type="button"
          onClick={onBackToWorklog}
          className={cn(
            'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-medium text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer',
            isSidebarOpen ? 'md:hidden' : ''
          )}
          title="กลับหน้า Worklog"
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Worklog</span>
        </button>

        {/* Thinking Depth Popover */}
        <div className="relative" ref={thinkingMenuRef}>
          <button
            type="button"
            onClick={() => setIsThinkingMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-medium text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer"
            title={`ระดับการคิด: ${currentThinking.label}`}
          >
            <Brain size={15} className="text-violet-500" />
            <span className="hidden sm:inline">{currentThinking.label}</span>
          </button>

          {isThinkingMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-56 rounded-2xl border border-theme-border bg-theme-surface dark:bg-theme-bg-page shadow-xl p-1.5 z-50">
              <div className="px-2.5 py-1 text-[11px] font-semibold text-theme-text-muted">
                ระดับการคิดของ AI
              </div>
              {THINKING_OPTIONS.map((opt) => (
                <button
                  key={opt.level}
                  type="button"
                  onClick={() => {
                    onChangeThinkingLevel(opt.level);
                    setIsThinkingMenuOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-xs transition-colors cursor-pointer',
                    thinkingLevel === opt.level
                      ? 'bg-violet-500/10 text-violet-600 dark:text-violet-300 font-semibold'
                      : 'hover:bg-theme-surface-secondary text-theme-text'
                  )}
                >
                  <div>
                    <div>
                      {opt.icon} {opt.label}
                    </div>
                    <div className="text-[10px] text-theme-text-muted">{opt.hint}</div>
                  </div>
                  {thinkingLevel === opt.level && <Check size={14} className="text-violet-500 shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Arena Toggle */}
        {onToggleArenaMode && (
          <button
            type="button"
            onClick={onToggleArenaMode}
            aria-pressed={isArenaMode}
            className={cn(
              'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
              isArenaMode
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary'
            )}
            title="สลับโหมดประลองหลายโมเดล (Arena)"
          >
            <Swords size={15} />
            <span className="hidden sm:inline">Arena</span>
          </button>
        )}

        {/* Canvas Toggle */}
        {(hasArtifacts || isArtifactDrawerOpen) && (
          <button
            type="button"
            onClick={onToggleArtifactDrawer}
            aria-pressed={isArtifactDrawerOpen}
            className={cn(
              'inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer',
              isArtifactDrawerOpen
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20'
            )}
            title="เปิด-ปิดหน้าต่าง Canvas"
          >
            <LayoutTemplate size={15} />
            <span className="hidden sm:inline">Canvas</span>
          </button>
        )}
      </div>
    </header>
  );
};
