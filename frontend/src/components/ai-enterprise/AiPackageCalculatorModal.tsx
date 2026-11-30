import { useEffect, useState } from 'react';
import { AlertTriangle, Calculator, Check, CheckCircle2, Shield, Users, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { LICENSING_ROUTES, type AiLicensingRouteId } from './aiDepartmentPresets';
import { AI_BAHT_PER_USD, AI_PLANS, TEAM_MIN_SEATS, formatUsd, type AiPlanId } from './aiPlans';
import ModalPortal from '../modals/ModalPortal';

const MAX_SEATS = 9999;

type Billing = 'annual' | 'monthly';

const ROUTE_PLAN: Record<AiLicensingRouteId, AiPlanId> = {
  subscription_team: 'team_standard',
  subscription_premium: 'team_premium',
};

const ROUTE_STYLE: Record<AiPlanId, { badge: string; text: string; ring: string }> = {
  team_standard: {
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    text: 'text-indigo-600 dark:text-indigo-400',
    ring: 'border-indigo-500/40',
  },
  team_premium: {
    badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    text: 'text-violet-600 dark:text-violet-400',
    ring: 'border-violet-500/40',
  },
};

function unitPrice(plan: AiPlanId, billing: Billing) {
  return billing === 'annual' ? AI_PLANS[plan].priceAnnualUsd : AI_PLANS[plan].priceMonthlyUsd;
}

function parseSeats(value: string): number {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, MAX_SEATS) : 0;
}

function SeatInput({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-theme-text mb-1.5">{label}</label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={MAX_SEATS}
          step={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-28 px-3 py-2 rounded-xl bg-theme-bg-page border border-theme-border text-sm font-mono font-bold text-theme-text focus:outline-none focus:border-indigo-500"
        />
        <span className="text-sm text-theme-text-muted">ที่นั่ง</span>
      </div>
    </div>
  );
}

interface AiPackageCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** Budget calculator and side-by-side comparison of the two Claude Team seat types, opened from the AI Hub header. */
export default function AiPackageCalculatorModal({ isOpen, onClose }: AiPackageCalculatorModalProps) {
  const [standardInput, setStandardInput] = useState('2');
  const [premiumInput, setPremiumInput] = useState('0');
  const [billing, setBilling] = useState<Billing>('annual');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const seats: Record<AiPlanId, number> = {
    team_standard: parseSeats(standardInput),
    team_premium: parseSeats(premiumInput),
  };
  const totalSeats = seats.team_standard + seats.team_premium;
  const totalUsd = seats.team_standard * unitPrice('team_standard', billing) + seats.team_premium * unitPrice('team_premium', billing);
  const totalThb = totalUsd * AI_BAHT_PER_USD;
  const belowMinimum = totalSeats > 0 && totalSeats < TEAM_MIN_SEATS;

  const rows: Array<{ label: string; standard: string; premium: string }> = [
    { label: 'ราคาต่อที่นั่ง/เดือน (วางบิลรายปี)', standard: formatUsd(AI_PLANS.team_standard.priceAnnualUsd), premium: formatUsd(AI_PLANS.team_premium.priceAnnualUsd) },
    { label: 'ราคาต่อที่นั่ง/เดือน (วางบิลรายเดือน)', standard: formatUsd(AI_PLANS.team_standard.priceMonthlyUsd), premium: formatUsd(AI_PLANS.team_premium.priceMonthlyUsd) },
    { label: 'ปริมาณการใช้งาน', standard: 'มาตรฐานของ Team', premium: 'มากกว่า Standard ประมาณ 5 เท่า' },
    { label: 'ต้องระบุหน้าที่ของ AI (AI JD) ในคำขอ', standard: 'ต้อง', premium: 'ต้อง' },
    { label: 'ข้อมูลองค์กรถูกนำไปเทรนโมเดลหรือไม่', standard: 'ไม่', premium: 'ไม่' },
    { label: 'ผู้ดูแลจัดการสมาชิกและสิทธิ์ของทีม', standard: 'ได้', premium: 'ได้' },
    { label: 'ขั้นต่ำของแพ็กเกจ Team', standard: `${TEAM_MIN_SEATS} ที่นั่งต่อองค์กร (รวมทั้งสองแบบ)`, premium: `${TEAM_MIN_SEATS} ที่นั่งต่อองค์กร (รวมทั้งสองแบบ)` },
  ];

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-2 sm:p-6 overflow-y-auto">
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="เครื่องคิดเลขงบประมาณ AI"
          className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-theme-border bg-theme-surface shadow-2xl text-theme-text"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-theme-border/70">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Calculator size={18} />
              </span>
              <div>
                <h2 className="text-base font-bold text-theme-text">เครื่องคิดเลข AI</h2>
                <p className="text-xs text-theme-text-muted">คำนวณงบประมาณรายเดือนและเปรียบเทียบ Claude Team Standard กับ Premium</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="ปิด" className="p-2 rounded-lg text-theme-text-muted hover:text-theme-text hover:bg-theme-surface-secondary cursor-pointer">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {/* Seats + headline budget */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-500/10 via-theme-surface to-violet-500/10 border border-indigo-500/25">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-3 flex-1">
                  <p className="text-xs font-bold text-theme-text flex items-center gap-1.5">
                    <Users size={14} className="text-indigo-500" /> จำนวนที่นั่งที่ต้องการ
                  </p>
                  <div className="flex flex-wrap items-end gap-4">
                    <SeatInput id="calc-standard-seats" label="Claude Team Standard" value={standardInput} onChange={setStandardInput} />
                    <SeatInput id="calc-premium-seats" label="Claude Team Premium" value={premiumInput} onChange={setPremiumInput} />
                    <div role="group" aria-label="รอบการวางบิล" className="inline-flex rounded-lg border border-theme-border overflow-hidden text-xs font-semibold">
                      {([['annual', 'รายปี'], ['monthly', 'รายเดือน']] as const).map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          aria-pressed={billing === value}
                          onClick={() => setBilling(value)}
                          className={cn('px-3 py-2 cursor-pointer transition-colors', billing === value ? 'bg-indigo-600 text-white' : 'bg-theme-surface text-theme-text-muted hover:text-theme-text')}
                        >
                          วางบิล{label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 sm:p-4 rounded-xl bg-theme-surface/85 border border-indigo-500/30 shrink-0 min-w-[260px]" aria-live="polite">
                  <span className="text-xs font-semibold text-theme-text-muted block">งบประมาณรวมต่อเดือน</span>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {totalSeats > 0 ? totalThb.toLocaleString('th-TH') : '-'}
                    </span>
                    <span className="text-xs text-theme-text-muted">บาท</span>
                    <span className="text-[11px] font-mono font-semibold text-theme-text-muted ml-auto">({totalSeats > 0 ? formatUsd(totalUsd) : '-'})</span>
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-theme-text-muted">
                    {totalSeats > 0
                      ? `${seats.team_standard} × ${formatUsd(unitPrice('team_standard', billing))} + ${seats.team_premium} × ${formatUsd(unitPrice('team_premium', billing))} · ~${AI_BAHT_PER_USD} บาท/$`
                      : 'กรอกจำนวนที่นั่งอย่างน้อย 1 ที่นั่ง'}
                  </div>
                </div>
              </div>
              {belowMinimum && (
                <p role="status" className="mt-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle size={14} /> แพ็กเกจ Team ต้องมีอย่างน้อย {TEAM_MIN_SEATS} ที่นั่งต่อองค์กร (นับรวม Standard และ Premium) ตัวเลขข้างบนยังไม่ได้บวกให้ครบขั้นต่ำ
                </p>
              )}
            </div>

            {/* Two package cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {LICENSING_ROUTES.map((route) => {
                const planId = ROUTE_PLAN[route.id];
                const plan = AI_PLANS[planId];
                const style = ROUTE_STYLE[planId];
                const planSeats = seats[planId];
                const planUsd = planSeats * unitPrice(planId, billing);
                return (
                  <article key={route.id} className={cn('p-4 sm:p-5 rounded-2xl border bg-theme-bg-page/75 flex flex-col gap-3', style.ring)}>
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn('px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap', style.badge)}>{route.badge}</span>
                      <span className="text-[10px] text-theme-text-muted font-medium text-right">{route.billingType}</span>
                    </div>
                    <h3 className="text-base font-bold text-theme-text">{route.name}</h3>
                    <div className="p-3 rounded-xl bg-theme-bg-page/90 border border-theme-border/70">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xl font-black font-mono text-theme-text tabular-nums">
                          {planSeats > 0 ? `${(planUsd * AI_BAHT_PER_USD).toLocaleString('th-TH')} บาท` : '-'}
                        </span>
                        <span className={cn('text-xs font-mono font-bold', style.text)}>{planSeats > 0 ? `${formatUsd(planUsd)} / เดือน` : ''}</span>
                      </div>
                      <p className="mt-1 text-[10px] font-mono text-theme-text-muted border-t border-theme-border/40 pt-1">
                        {planSeats} ที่นั่ง × {formatUsd(unitPrice(planId, billing))} · {plan.usageNote}
                      </p>
                    </div>
                    <p className="text-xs text-theme-text-muted leading-relaxed"><strong className="text-theme-text">เหมาะกับ:</strong> {route.bestFor}</p>
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><Check size={13} /> จุดเด่น</span>
                      <ul className="space-y-1.5">
                        {route.pros.map((pro) => (
                          <li key={pro} className="text-xs text-theme-text flex items-start gap-1.5 leading-relaxed">
                            <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                            <span>{pro}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1"><AlertTriangle size={12} /> ข้อควรระวัง</span>
                      <ul className="space-y-1">
                        {route.cons.map((con) => (
                          <li key={con} className="text-xs text-theme-text-muted flex items-start gap-1.5 leading-relaxed">
                            <span className="text-amber-500 font-bold shrink-0">•</span>
                            <span>{con}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <p className="mt-auto pt-2 border-t border-theme-border/50 text-[11px] text-theme-text-muted flex items-center gap-1.5">
                      <Shield size={12} className={style.text} /> {route.securityLevel}
                    </p>
                  </article>
                );
              })}
            </div>

            {/* Comparison table */}
            <div className="overflow-x-auto rounded-2xl border border-theme-border/80">
              <table className="w-full text-left text-xs text-theme-text border-collapse">
                <thead>
                  <tr className="border-b border-theme-border/80 bg-theme-bg-page/90 text-[11px] font-bold text-theme-text-muted">
                    <th className="p-3 min-w-[200px]">หัวข้อเปรียบเทียบ</th>
                    <th className="p-3 min-w-[170px] text-indigo-600 dark:text-indigo-400">Claude Team Standard</th>
                    <th className="p-3 min-w-[170px] text-violet-600 dark:text-violet-400">Claude Team Premium</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-theme-border/50">
                  {rows.map((row) => (
                    <tr key={row.label}>
                      <td className="p-3 font-semibold text-theme-text">{row.label}</td>
                      <td className="p-3">{row.standard}</td>
                      <td className="p-3">{row.premium}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-theme-text-muted">
              ราคาเป็นดอลลาร์สหรัฐต่อที่นั่งต่อเดือน ไม่รวมภาษี อ้างอิงหน้าราคา Team ของ Anthropic ซึ่งอาจเปลี่ยนแปลงได้ ราคาบาทเป็นประมาณการที่ {AI_BAHT_PER_USD} บาท/ดอลลาร์
            </p>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
