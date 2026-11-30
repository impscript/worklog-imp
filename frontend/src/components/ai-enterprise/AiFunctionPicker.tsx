import { useMemo, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  AI_FUNCTION_GROUPS,
  AI_FUNCTION_GROUP_SHORT,
  OTHER_FUNCTION_ID,
  OTHER_FUNCTION_MAX_LENGTH,
  type AiFunctionOption,
} from './aiFunctionOptions';

interface AiFunctionPickerProps {
  /** Unique within the page; used for element ids. */
  idPrefix: string;
  options: AiFunctionOption[];
  selected: string[];
  otherText: string;
  onToggle: (id: string) => void;
  onOtherChange: (text: string) => void;
}

const ALL_TAB = 'all';
const INPUT =
  'w-full text-sm py-2 px-3 rounded-lg bg-theme-surface border border-theme-border text-theme-text focus:outline-none focus:border-indigo-500';

/**
 * Compact picker for the "what should AI help with" answer. The summary of what is already chosen stays on top,
 * and only one department's choices are listed at a time, so the card stays short however long the option list is.
 */
export default function AiFunctionPicker({ idPrefix, options, selected, otherText, onToggle, onOtherChange }: AiFunctionPickerProps) {
  const [tab, setTab] = useState<string>(AI_FUNCTION_GROUPS[0]);
  const [query, setQuery] = useState('');

  const other = options.find((o) => o.id === OTHER_FUNCTION_ID);
  const regular = useMemo(() => options.filter((o) => o.id !== OTHER_FUNCTION_ID), [options]);
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const q = query.trim().toLowerCase();
  const searching = q.length > 0;
  const visible = regular.filter((o) => {
    if (searching) return `${o.label} ${o.desc} ${o.group}`.toLowerCase().includes(q);
    return tab === ALL_TAB || o.group === tab;
  });

  const countIn = (group: string) => regular.filter((o) => o.group === group && selected.includes(o.id)).length;
  const otherChosen = selected.includes(OTHER_FUNCTION_ID);

  const chip = (opt: AiFunctionOption) => {
    const checked = selected.includes(opt.id);
    return (
      <button
        key={opt.id}
        type="button"
        role="checkbox"
        aria-checked={checked}
        title={opt.desc}
        onClick={() => onToggle(opt.id)}
        className={cn(
          'inline-flex items-center gap-1.5 max-w-full rounded-full border px-3 py-1.5 text-xs text-left leading-snug cursor-pointer transition-colors',
          checked
            ? 'border-indigo-500 bg-indigo-600 text-white font-semibold'
            : 'border-theme-border bg-theme-surface text-theme-text hover:border-indigo-500/50 hover:bg-indigo-500/5'
        )}
      >
        {checked && <Check size={12} strokeWidth={3} className="shrink-0" />}
        <span>{opt.label}</span>
      </button>
    );
  };

  return (
    <div className="rounded-xl border border-theme-border/80 bg-theme-surface-secondary/30 p-3 space-y-3">
      {/* What is chosen so far: always visible, so the answer is never lost while browsing */}
      <div aria-live="polite" className="min-h-[2rem]">
        {selected.length === 0 ? (
          <p className="text-xs text-theme-text-muted py-1.5">ยังไม่ได้เลือก เลือกจากหมวดด้านล่างได้มากกว่า 1 ข้อ</p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-theme-text-muted mr-1">เลือกแล้ว {selected.length} ข้อ</span>
            {selected.map((id) => {
              const opt = byId.get(id);
              const text = id === OTHER_FUNCTION_ID ? `อื่นๆ${otherText.trim() ? `: ${otherText.trim()}` : ''}` : opt?.label ?? id;
              return (
                <span
                  key={id}
                  className="inline-flex items-center gap-1 max-w-full rounded-full bg-indigo-500/10 border border-indigo-500/30 pl-2.5 pr-1 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300"
                >
                  <span className="truncate">{text}</span>
                  <button
                    type="button"
                    onClick={() => onToggle(id)}
                    aria-label={`เอาออก: ${text}`}
                    className="shrink-0 w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-indigo-500/20 cursor-pointer"
                  >
                    <X size={10} strokeWidth={3} />
                  </button>
                </span>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-theme-text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหางาน เช่น สัญญา, SQL, ประชุม"
          aria-label="ค้นหางานที่ให้ AI ช่วย"
          className={cn(INPUT, 'pl-8 py-1.5 text-xs')}
        />
      </div>

      {!searching && (
        <div role="tablist" aria-label="หมวดงาน" className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {[ALL_TAB, ...AI_FUNCTION_GROUPS].map((g) => {
            const active = tab === g;
            const n = g === ALL_TAB ? regular.filter((o) => selected.includes(o.id)).length : countIn(g);
            return (
              <button
                key={g}
                type="button"
                role="tab"
                id={`${idPrefix}-tab-${g}`}
                aria-selected={active}
                onClick={() => setTab(g)}
                className={cn(
                  'shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                  active ? 'bg-theme-text text-theme-surface' : 'text-theme-text-muted hover:bg-theme-surface-secondary hover:text-theme-text'
                )}
              >
                {g === ALL_TAB ? 'ทั้งหมด' : AI_FUNCTION_GROUP_SHORT[g] ?? g}
                {n > 0 && (
                  <span className={cn('min-w-4 h-4 px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center', active ? 'bg-indigo-500 text-white' : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300')}>
                    {n}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div
        role="group"
        aria-label={searching ? 'ผลการค้นหา' : tab === ALL_TAB ? 'ทุกหมวด' : tab}
        className="flex flex-wrap gap-2 max-h-52 overflow-y-auto pr-1"
      >
        {visible.map(chip)}
        {visible.length === 0 && <p className="text-xs text-theme-text-muted py-1">ไม่พบงานที่ตรงกับ "{query.trim()}" ลองคำอื่น หรือเลือก "อื่นๆ" แล้วระบุเอง</p>}
        {other && chip(other)}
      </div>

      {otherChosen && (
        <div>
          <label htmlFor={`${idPrefix}-other`} className="block text-xs font-medium text-theme-text mb-1">
            ระบุสิ่งที่ให้ AI ช่วย (อื่นๆ) *
          </label>
          <input
            id={`${idPrefix}-other`}
            type="text"
            value={otherText}
            maxLength={OTHER_FUNCTION_MAX_LENGTH}
            onChange={(e) => onOtherChange(e.target.value)}
            placeholder="เช่น ตรวจแบบก่อสร้างเทียบมาตรฐาน, ตั้งชื่อและจัดหมวดไฟล์ภาพสินค้า"
            className={INPUT}
          />
        </div>
      )}
    </div>
  );
}
