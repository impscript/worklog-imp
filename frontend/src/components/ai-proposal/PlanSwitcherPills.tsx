import { ChatGptLogo, ClaudeLogo, OpenRouterLogo } from './AiBrandLogos';
import { PROPOSAL_PLANS, PROPOSAL_PLAN_ORDER, type ProposalPlanId } from './aiProposalData';

interface PlanSwitcherPillsProps {
  planId: ProposalPlanId;
  onSelectPlan: (id: ProposalPlanId) => void;
  variant?: 'light' | 'dark';
}

export default function PlanSwitcherPills({
  planId,
  onSelectPlan,
  variant = 'light',
}: PlanSwitcherPillsProps) {
  const isDark = variant === 'dark';

  return (
    <div
      role="group"
      aria-label="สลับดูแผนโครงการ"
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border text-xs font-semibold print:hidden ${
        isDark
          ? 'bg-white/10 border-white/15'
          : 'bg-slate-100/90 border-slate-200/90'
      }`}
    >
      {PROPOSAL_PLAN_ORDER.map((id) => {
        const p = PROPOSAL_PLANS[id];
        const active = p.id === planId;
        const hasChatGpt =
          p.defaults.chatgptStandardSeats + p.defaults.chatgptPremiumSeats > 0;
        const hasOpenRouter = p.defaults.openRouterMonthlyUsd > 0;

        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelectPlan(p.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
              active
                ? isDark
                  ? 'bg-white text-[#0A2259] shadow-xs'
                  : 'bg-[#0B245B] text-white shadow-xs'
                : isDark
                  ? 'text-blue-100 hover:text-white hover:bg-white/10'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
            }`}
          >
            <span>{p.code}</span>
            <span className="inline-flex items-center gap-0.5 opacity-90">
              <ClaudeLogo className="w-3 h-3" />
              {hasChatGpt && <ChatGptLogo className="w-3 h-3" />}
              {hasOpenRouter && <OpenRouterLogo className="w-3 h-3" />}
            </span>
            <span
              className={`text-[10px] font-bold tabular-nums ${
                active
                  ? isDark
                    ? 'text-blue-700'
                    : 'text-sky-300'
                  : isDark
                    ? 'text-blue-200/80'
                    : 'text-slate-500'
              }`}
            >
              ${p.monthlyUsd}
            </span>
          </button>
        );
      })}
    </div>
  );
}
