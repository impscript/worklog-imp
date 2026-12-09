import React, { useRef, useEffect, useState } from 'react';
import {
  ArrowUp,
  Square,
  Plus,
  Paperclip,
  RefreshCw,
  Sliders,
  Globe,
  Database,
  Palette,
  X,
  Check,
} from 'lucide-react';
import type { ChatAttachment } from '../../../lib/chat-files';
import { AttachmentTray } from './AttachmentTray';
import { AI_SKILLS } from './QuickToolChips';
import { cn } from '../../../lib/utils';

interface PromptInputBarProps {
  input: string;
  setInput: (val: string) => void;
  isGenerating: boolean;
  onSendMessage: () => void;
  onAbortGeneration: () => void;
  // Attachments
  attachments: ChatAttachment[];
  onPickFiles: (files: FileList | null) => void;
  onRemoveAttachment: (id: string) => void;
  isProcessingFiles: boolean;
  // Tools
  webSearch: boolean;
  onToggleWebSearch: () => void;
  isDrawMode: boolean;
  onToggleDrawMode: () => void;
  onOpenImageStudio: () => void;
  hasWorklogContext: boolean;
  onFetchWorklogContext: () => void;
  onClearWorklogContext?: () => void;
  activeSkillId: string;
  onSelectSkill: (skillId: string) => void;
  placeholder?: string;
  popoverDirection?: 'up' | 'down';
}

export const PromptInputBar: React.FC<PromptInputBarProps> = ({
  input,
  setInput,
  isGenerating,
  onSendMessage,
  onAbortGeneration,
  attachments,
  onPickFiles,
  onRemoveAttachment,
  isProcessingFiles,
  webSearch,
  onToggleWebSearch,
  isDrawMode,
  onToggleDrawMode,
  onOpenImageStudio,
  hasWorklogContext,
  onFetchWorklogContext,
  onClearWorklogContext,
  activeSkillId,
  onSelectSkill,
  placeholder,
  popoverDirection = 'up',
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(scrollHeight, 200)}px`;
    }
  }, [input]);

  // Close + menu on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsPlusMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isGenerating && (input.trim() || attachments.length > 0)) {
        onSendMessage();
      }
    }
  };

  const activeSkill = AI_SKILLS.find((s) => s.id === activeSkillId && s.id !== 'none');
  const hasActiveModes = webSearch || hasWorklogContext || isDrawMode || !!activeSkill;

  return (
    <div className="w-full max-w-3xl mx-auto px-3 sm:px-4 pb-3">
      {/* Active Tool Pills (only visible when turned ON) */}
      {hasActiveModes && (
        <div className="flex flex-wrap items-center gap-1.5 mb-2 text-xs">
          {webSearch && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 font-medium">
              <Globe size={12} />
              <span>ค้นหาเว็บ</span>
              <button
                type="button"
                onClick={onToggleWebSearch}
                className="hover:text-indigo-800 dark:hover:text-white cursor-pointer"
                aria-label="ปิดค้นหาเว็บ"
              >
                <X size={12} />
              </button>
            </span>
          )}

          {hasWorklogContext && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 font-medium">
              <Database size={12} />
              <span>แนบ Worklog แล้ว</span>
              {onClearWorklogContext && (
                <button
                  type="button"
                  onClick={onClearWorklogContext}
                  className="hover:text-emerald-800 dark:hover:text-white cursor-pointer"
                  aria-label="ยกเลิกการแนบ Worklog"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          )}

          {isDrawMode && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/25 font-medium">
              <Palette size={12} />
              <span>โหมดสร้างภาพ</span>
              <button
                type="button"
                onClick={onToggleDrawMode}
                className="hover:text-violet-800 dark:hover:text-white cursor-pointer"
                aria-label="ปิดโหมดสร้างภาพ"
              >
                <X size={12} />
              </button>
            </span>
          )}

          {activeSkill && !isDrawMode && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/25 font-medium">
              <span>{activeSkill.name}</span>
              <button
                type="button"
                onClick={() => onSelectSkill('none')}
                className="hover:text-amber-900 dark:hover:text-white cursor-pointer"
                aria-label="ยกเลิกบทบาทผู้ช่วย"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Attachment Tray */}
      <AttachmentTray attachments={attachments} onRemove={onRemoveAttachment} />

      {/* Main Input Container */}
      <div className="relative rounded-3xl border border-theme-border-strong bg-theme-surface dark:bg-theme-surface-secondary/90 shadow-lg focus-within:border-indigo-500/70 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all px-3 py-2.5 flex flex-col gap-1">
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.pdf,.xlsx,.xls,.csv,text/plain,.txt,.md"
          onChange={(e) => {
            onPickFiles(e.target.files);
            e.target.value = '';
          }}
        />

        {/* Text Area */}
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder={
            placeholder ||
            (isDrawMode
              ? 'พิมพ์คำอธิบายภาพที่ต้องการสร้าง...'
              : 'พิมพ์ข้อความเพื่อถาม AI ได้เลย...')
          }
          className="w-full resize-none bg-transparent px-1.5 py-1 text-sm text-theme-text placeholder:text-theme-text-muted focus:outline-none custom-scrollbar leading-relaxed"
          style={{ minHeight: '40px', maxHeight: '200px' }}
        />

        {/* Bottom Bar: + Menu & Send Button */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5 relative" ref={menuRef}>
            {/* Unified + Menu Trigger */}
            <button
              type="button"
              disabled={isGenerating || isProcessingFiles}
              onClick={() => setIsPlusMenuOpen((v) => !v)}
              className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer select-none',
                isPlusMenuOpen && 'bg-theme-surface-secondary text-theme-text',
                isProcessingFiles && 'animate-spin text-indigo-500'
              )}
              title="แนบไฟล์และเครื่องมือเพิ่มเติม"
              aria-label="แนบไฟล์และเครื่องมือเพิ่มเติม"
              aria-expanded={isPlusMenuOpen}
            >
              {isProcessingFiles ? <RefreshCw size={16} /> : <Plus size={18} />}
            </button>

            {/* Open WebUI-style + Popover Menu */}
            {isPlusMenuOpen && (
              <div
                className={cn(
                  'absolute left-0 w-64 rounded-2xl border border-theme-border bg-theme-surface dark:bg-theme-bg-page shadow-2xl p-1.5 z-50 text-xs animate-in fade-in duration-150',
                  popoverDirection === 'down' ? 'top-full mt-2' : 'bottom-full mb-2'
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    fileInputRef.current?.click();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer text-left"
                >
                  <Paperclip size={15} className="text-theme-text-muted shrink-0" />
                  <span>อัปโหลดไฟล์ (ภาพ, PDF, Excel)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    if (hasWorklogContext && onClearWorklogContext) {
                      onClearWorklogContext();
                    } else {
                      onFetchWorklogContext();
                    }
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Database size={15} className="text-emerald-500 shrink-0" />
                    <span>ดึงงานของฉัน (Worklog)</span>
                  </span>
                  {hasWorklogContext && <Check size={14} className="text-emerald-500 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    onToggleWebSearch();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Globe size={15} className="text-indigo-500 shrink-0" />
                    <span>ค้นหาเว็บออนไลน์</span>
                  </span>
                  {webSearch && <Check size={14} className="text-indigo-500 shrink-0" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsPlusMenuOpen(false);
                    onToggleDrawMode();
                  }}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2.5">
                    <Palette size={15} className="text-violet-500 shrink-0" />
                    <span>สร้างภาพ / Infographic</span>
                  </span>
                  {isDrawMode && <Check size={14} className="text-violet-500 shrink-0" />}
                </button>

                {!isDrawMode && (
                  <>
                    <div className="my-1 border-t border-theme-border/50" />
                    <div className="px-3 py-1 text-[10px] font-semibold text-theme-text-muted">
                      บทบาทผู้ช่วย (Skills)
                    </div>
                    {AI_SKILLS.filter((s) => s.id !== 'none').map((skill) => {
                      const active = activeSkillId === skill.id;
                      return (
                        <button
                          key={skill.id}
                          type="button"
                          onClick={() => {
                            onSelectSkill(active ? 'none' : skill.id);
                            setIsPlusMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-theme-text hover:bg-theme-surface-secondary transition-colors cursor-pointer text-left"
                        >
                          <span>{skill.name}</span>
                          {active && <Check size={14} className="text-amber-500 shrink-0" />}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}

            {/* If Draw Mode: Image Studio Options button */}
            {isDrawMode && (
              <button
                type="button"
                onClick={onOpenImageStudio}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/25 text-xs font-medium transition-colors cursor-pointer select-none"
              >
                <Sliders size={12} />
                <span>ตั้งค่าสัดส่วน & สไตล์</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Send / Stop Button */}
            {isGenerating ? (
              <button
                type="button"
                onClick={onAbortGeneration}
                className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-colors cursor-pointer flex items-center justify-center"
                title="หยุดการพิมพ์คำตอบ"
              >
                <Square size={14} className="fill-white" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!input.trim() && attachments.length === 0}
                onClick={onSendMessage}
                className={cn(
                  'w-8 h-8 rounded-full transition-all flex items-center justify-center cursor-pointer',
                  input.trim() || attachments.length > 0
                    ? 'bg-theme-text text-theme-bg-page hover:opacity-90 shadow-sm active:scale-95'
                    : 'bg-theme-surface-secondary text-theme-text-muted cursor-not-allowed opacity-40'
                )}
                title="ส่งข้อความ (Enter)"
              >
                <ArrowUp size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
