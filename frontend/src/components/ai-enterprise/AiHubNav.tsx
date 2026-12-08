import { Home, Compass, ListChecks, ClipboardList, TrendingUp, BookOpen, Sliders, KeyRound, History, Presentation, ExternalLink, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import type { AiHubTab } from './aiHubTabs';

interface NavItem {
  id: AiHubTab;
  label: string;
  icon: LucideIcon;
}

// Ordered by the employee journey: land → choose → track my status → report usage → read. (The request form opens from the header button.)
const MEMBER_ITEMS: NavItem[] = [
  { id: 'home', label: 'หน้าแรก', icon: Home },
  { id: 'presets', label: 'เลือกแพ็กเกจ', icon: Compass },
  { id: 'status', label: 'สถานะของฉัน', icon: ListChecks },
  { id: 'usage', label: 'ผลการใช้งานแผนก', icon: ClipboardList },
  { id: 'dashboard', label: 'ผลลัพธ์ & สถิติ', icon: TrendingUp },
  { id: 'governance', label: 'คู่มือ & นโยบาย', icon: BookOpen },
];

const ADMIN_ITEMS: NavItem[] = [
  { id: 'evaluations', label: 'พิจารณาคำขอ', icon: Sliders },
  { id: 'accounts', label: 'ทะเบียนบัญชี', icon: KeyRound },
  { id: 'history', label: 'คำขอทั้งหมด', icon: History },
];

interface AiHubNavProps {
  active: AiHubTab;
  onChange: (tab: AiHubTab) => void;
  isAdmin: boolean;
  pendingCount: number;
  /** Seats that need an admin's attention (approved requests waiting for an account, idle seats). */
  accountsAttention: number;
}

function NavButton({ item, active, onChange, badge }: { item: NavItem; active: boolean; onChange: (tab: AiHubTab) => void; badge?: number }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={() => onChange(item.id)}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'relative inline-flex items-center gap-2 px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 -mb-px',
        active
          ? 'border-indigo-600 dark:border-indigo-400 text-indigo-700 dark:text-indigo-300'
          : 'border-transparent text-theme-text-muted hover:text-theme-text hover:border-theme-border'
      )}
    >
      <Icon size={16} className={active ? 'text-indigo-600 dark:text-indigo-400' : 'text-theme-text-muted'} />
      <span>{item.label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold inline-flex items-center justify-center">
          {badge}
        </span>
      )}
    </button>
  );
}

export default function AiHubNav({ active, onChange, isAdmin, pendingCount, accountsAttention }: AiHubNavProps) {
  return (
    <div className="space-y-0">
      <nav aria-label="AI Enterprise Hub" className="flex items-end gap-1 overflow-x-auto scrollbar-none border-b border-theme-border/80">
        {MEMBER_ITEMS.map((item) => (
          <NavButton key={item.id} item={item} active={active === item.id} onChange={onChange} />
        ))}
      </nav>

      {isAdmin && (
        <div
          aria-label="เมนูสำหรับผู้ดูแลระบบ"
          className="flex flex-wrap items-center justify-between gap-2 py-2 border-b border-theme-border/60"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1.5 px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-bold uppercase tracking-wider shrink-0">
              ผู้ดูแลระบบ
            </span>
            {ADMIN_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = active === item.id;
              const badge = item.id === 'evaluations' ? pendingCount : item.id === 'accounts' ? accountsAttention : undefined;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChange(item.id)}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors',
                    isCurrent
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary'
                  )}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                  {badge !== undefined && badge > 0 && (
                    <span
                      className={cn(
                        'min-w-4 h-4 px-1 rounded-full text-[10px] font-bold inline-flex items-center justify-center',
                        isCurrent ? 'bg-white text-indigo-700' : 'bg-rose-500 text-white'
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <Link
            to="/ai-proposal-2027"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/5 hover:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-xs font-semibold whitespace-nowrap transition-colors"
          >
            <Presentation size={14} />
            <span>แผนนำเสนอผู้บริหาร ปี 2027</span>
            <ExternalLink size={12} />
          </Link>
        </div>
      )}
    </div>
  );
}
