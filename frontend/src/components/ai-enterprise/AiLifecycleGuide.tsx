import { useState, type ReactNode } from 'react';
import {
  Target, Clock, ArrowRight, Workflow, Bot, Zap, Check, FilePlus2, ClipboardCheck, Rocket, BarChart3,
  CalendarClock, UserRound, ListChecks, Flag,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AiHubTab } from './aiHubTabs';
import { LIFECYCLE_STEPS, type LifecycleStepId } from './aiLifecycleSteps';
import { AI_PLANS, AI_PLAN_IDS, formatUsd, type AiPlanId } from './aiPlans';
import { LICENSING_ROUTES } from './aiDepartmentPresets';

interface AiLifecycleGuideProps {
  onNavigate: (tab: AiHubTab) => void;
}

// CoE scoring rubric (pass mark 70 / 100). Bar width is the share of the 100 points.
const RUBRIC = [
  { label: 'ความชัดเจนของปัญหา (As-Is Process)', score: 25, bar: 'bg-indigo-500' },
  { label: 'ความคุ้มค่าและชั่วโมงที่ประหยัดได้ (ROI)', score: 35, bar: 'bg-purple-500' },
  { label: 'ความพร้อมของข้อมูล (Readiness)', score: 20, bar: 'bg-teal-500' },
  { label: 'ความปลอดภัยข้อมูลและ PDPA', score: 20, bar: 'bg-emerald-500' },
];

const FACTS: Partial<Record<LifecycleStepId, { label: string; value: string }[]>> = {
  execution: [
    { label: 'ระยะสัญญา', value: 'Sandbox 30 วัน (ต่อสิทธิ์ได้รอบละ 30 วัน เมื่อใช้งานจริง)' },
    { label: 'ที่ต้องบันทึก', value: 'ชั่วโมงที่ประหยัดได้จริงและภารกิจที่ทำร่วมกับ AI ใน Daily Worklog' },
    { label: 'หลักการ', value: 'ตรวจผลลัพธ์จาก AI ทุกครั้งก่อนส่งมอบงาน (Human-in-the-loop)' },
  ],
  review: [
    { label: 'ส่งรายงาน', value: 'ภายในวันที่ 25 ของทุกเดือน' },
    { label: 'การพิจารณา', value: 'ตรวจเป็นรายเดือน' },
    { label: 'ระงับสิทธิ์เมื่อ', value: 'เดือนที่ผ่านมาไม่ได้ใช้งานเลย แล้วโอนสิทธิ์ให้ Waiting List' },
  ],
};

const PLAN_ROUTE_ID = { team_standard: 'subscription_team', team_premium: 'subscription_premium' } as const;

const PLAN_LOOK: Record<AiPlanId, { icon: typeof Bot; iconBox: string; accent: string; button: string; ring: string; ribbon: string; ribbonText: string }> = {
  team_standard: {
    icon: Bot,
    iconBox: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    accent: 'text-indigo-600 dark:text-indigo-400',
    button: 'bg-indigo-600 text-white',
    ring: 'border-theme-border',
    ribbon: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    ribbonText: 'เริ่มต้นแนะนำ',
  },
  team_premium: {
    icon: Zap,
    iconBox: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    accent: 'text-violet-600 dark:text-violet-400',
    button: 'bg-violet-600 text-white',
    ring: 'border-violet-500/50 shadow-lg shadow-violet-500/10',
    ribbon: 'bg-violet-600 text-white border-violet-600',
    ribbonText: 'สำหรับงานหนัก',
  },
};

/** Product-style comparison of the two packages: white cards side by side, price first. */
function PackagePicker() {
  return (
    <div className="lg:col-span-5 rounded-2xl bg-theme-surface p-5 sm:p-7 text-theme-text">
      <div className="text-center max-w-xl mx-auto">
        <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600">เลือกแพ็กเกจให้ตรงกับงาน</p>
        <h5 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-theme-text">สองแพ็กเกจ เลือกตามลักษณะการใช้งานของคุณ</h5>
        <p className="mt-1.5 text-xs sm:text-sm text-theme-text-muted">ทุกคำขอต้องระบุหน้าที่ของ AI (AI JD) ให้ชัดเจน ไม่ว่าจะเลือกแพ็กเกจใด</p>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
        {AI_PLAN_IDS.map((planId) => {
          const plan = AI_PLANS[planId];
          const look = PLAN_LOOK[planId];
          const Icon = look.icon;
          const route = LICENSING_ROUTES.find((r) => r.id === PLAN_ROUTE_ID[planId]);
          return (
            <article key={planId} className={cn('relative flex flex-col rounded-2xl border-2 bg-theme-surface p-5 sm:p-6', look.ring)}>
              <span className={cn('absolute -top-3 left-5 px-3 py-0.5 rounded-full border text-[11px] font-bold', look.ribbon)}>{look.ribbonText}</span>

              <div className="flex items-center gap-3">
                <span className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', look.iconBox)}>
                  <Icon size={22} />
                </span>
                <div className="min-w-0">
                  <h6 className="text-base font-bold text-theme-text leading-tight">{plan.name}</h6>
                  <p className="text-xs text-theme-text-muted">{plan.tagline}</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl font-extrabold tracking-tight text-theme-text tabular-nums">{formatUsd(plan.priceAnnualUsd)}</span>
                  <span className="text-sm text-theme-text-muted">/ ที่นั่ง / เดือน</span>
                </div>
                <p className="mt-1 text-xs text-theme-text-muted">
                  วางบิลรายปี · หรือ {formatUsd(plan.priceMonthlyUsd)} / เดือน หากวางบิลรายเดือน
                </p>
              </div>

              <p className={cn('mt-4 inline-flex self-start rounded-full bg-theme-surface-secondary px-3 py-1 text-xs font-semibold', look.accent)}>{plan.usageNote}</p>

              <p className="mt-4 text-sm text-theme-text-secondary leading-relaxed">
                <span className="font-semibold text-theme-text">เหมาะกับ </span>
                {plan.bestFor}
              </p>

              <ul className="mt-4 space-y-2 border-t border-theme-border/60 pt-4">
                {(route?.pros ?? []).map((pro) => (
                  <li key={pro} className="flex items-start gap-2.5 text-sm text-theme-text leading-snug">
                    <span className={cn('mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0', look.button)}>
                      <Check size={12} strokeWidth={3} />
                    </span>
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <p className="mt-5 text-center text-xs text-theme-text-muted">
        ขั้นต่ำ 2 ที่นั่งต่อองค์กร (นับรวมทั้งสองแพ็กเกจ) · ราคาไม่รวมภาษี · Claude Team ไม่นำข้อมูลองค์กรไปเทรนโมเดล
      </p>
    </div>
  );
}

type StepLook = {
  icon: typeof FilePlus2;
  solid: string; // filled badge
  soft: string; // tinted badge / chip
  text: string;
  border: string;
  band: string; // header gradient
  line: string; // timeline rail
};

// Static class names so Tailwind can see them; one accent colour per step.
const STEP_LOOK: Record<LifecycleStepId, StepLook> = {
  intake: {
    icon: FilePlus2,
    solid: 'bg-indigo-600 text-white',
    soft: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    text: 'text-indigo-600 dark:text-indigo-400',
    border: 'border-indigo-500/40',
    band: 'from-indigo-500/10',
    line: 'bg-indigo-500/25',
  },
  evaluation: {
    icon: ClipboardCheck,
    solid: 'bg-amber-500 text-white',
    soft: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-500/40',
    band: 'from-amber-500/10',
    line: 'bg-amber-500/25',
  },
  execution: {
    icon: Rocket,
    solid: 'bg-emerald-600 text-white',
    soft: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    text: 'text-emerald-700 dark:text-emerald-400',
    border: 'border-emerald-500/40',
    band: 'from-emerald-500/10',
    line: 'bg-emerald-500/25',
  },
  review: {
    icon: BarChart3,
    solid: 'bg-sky-600 text-white',
    soft: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
    text: 'text-sky-700 dark:text-sky-400',
    border: 'border-sky-500/40',
    band: 'from-sky-500/10',
    line: 'bg-sky-500/25',
  },
};

/** Small caption with a rule, used to split a step into clearly named sections. */
function SectionLabel({ icon: Icon, children, className }: { icon: typeof Target; children: ReactNode; className?: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <h5 className={cn('inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider', className ?? 'text-theme-text-muted')}>
        <Icon size={14} />
        {children}
      </h5>
      <span aria-hidden="true" className="h-px flex-1 bg-theme-border/60" />
    </div>
  );
}

/** The four-step lifecycle (request → CoE review → use → monthly report), written as a section of the policy manual. */
export default function AiLifecycleGuide({ onNavigate }: AiLifecycleGuideProps) {
  const [index, setIndex] = useState(0);
  const step = LIFECYCLE_STEPS[index] ?? LIFECYCLE_STEPS[0];
  const look = STEP_LOOK[step.id];
  const StepIcon = look.icon;
  const canJump = !!step.tabTarget;
  // Only steps with a rubric or key facts get a side column; the others use the full width for the text
  const hasAside = step.id === 'evaluation' || !!FACTS[step.id];

  return (
    <section aria-labelledby="lifecycle-heading" className="space-y-5">
      <div>
        <h3 id="lifecycle-heading" className="text-xs font-bold uppercase tracking-wider text-theme-text flex items-center gap-1.5">
          <Workflow size={16} className="text-indigo-500" />
          <span>วงจรการทำงาน: AI Enterprise Lifecycle</span>
        </h3>
        <p className="text-xs text-theme-text-muted mt-1">
          ตั้งแต่ยื่นคำขอ ประเมินความคุ้มค่า ใช้งานจริง ไปจนถึงรายงานผลรายเดือนตามระเบียบ WI-PI-AI-001
        </p>
      </div>

      {/* Stepper: one stop per step, joined by a line on wide screens */}
      <div role="tablist" aria-label="ขั้นตอนของวงจรการทำงาน" className="relative grid grid-cols-2 md:grid-cols-4 gap-3">
        <span aria-hidden="true" className="hidden md:block absolute left-[12.5%] right-[12.5%] top-6 h-0.5 bg-theme-border/60" />
        <span
          aria-hidden="true"
          className="hidden md:block absolute left-[12.5%] top-6 h-0.5 bg-indigo-500 transition-all duration-300"
          style={{ width: `${(index / (LIFECYCLE_STEPS.length - 1)) * 75}%` }}
        />
        {LIFECYCLE_STEPS.map((s, i) => {
          const active = i === index;
          const done = i < index;
          const l = STEP_LOOK[s.id];
          const Icon = l.icon;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              id={`lifecycle-tab-${s.id}`}
              aria-selected={active}
              aria-controls="lifecycle-panel"
              onClick={() => setIndex(i)}
              className="relative flex flex-col items-center text-center gap-2 px-1 cursor-pointer group"
            >
              <span
                className={cn(
                  'relative z-10 w-12 h-12 rounded-full border-2 flex items-center justify-center transition-all',
                  active
                    ? cn(l.solid, 'border-transparent shadow-lg scale-105')
                    : done
                      ? 'bg-indigo-600 text-white border-transparent'
                      : 'bg-theme-surface text-theme-text-muted border-theme-border group-hover:border-indigo-500/50'
                )}
              >
                {done ? <Check size={20} strokeWidth={3} /> : <Icon size={20} />}
              </span>
              <span className="min-w-0">
                <span className={cn('block text-[10px] font-bold uppercase tracking-widest', active ? l.text : 'text-theme-text-muted')}>
                  ขั้นที่ {s.stepNumber}
                </span>
                <span className={cn('block text-xs font-bold leading-snug mt-0.5', active ? 'text-theme-text' : 'text-theme-text-secondary')}>{s.title}</span>
                <span className="hidden sm:block text-[11px] text-theme-text-muted mt-0.5 leading-snug">{s.subtitle}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected step */}
      <div
        role="tabpanel"
        id="lifecycle-panel"
        aria-labelledby={`lifecycle-tab-${step.id}`}
        className={cn('rounded-2xl border bg-theme-surface shadow-sm overflow-hidden', look.border)}
      >
        {/* Header band */}
        <div className={cn('flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 bg-gradient-to-r to-transparent border-b border-theme-border/60', look.band)}>
          <div className="flex items-center gap-3.5 min-w-0">
            <span className={cn('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm', look.solid)}>
              <StepIcon size={22} />
            </span>
            <div className="min-w-0">
              <p className={cn('text-[11px] font-bold uppercase tracking-widest', look.text)}>ขั้นที่ {step.stepNumber} จาก {LIFECYCLE_STEPS.length}</p>
              <h4 className="text-base sm:text-lg font-bold text-theme-text leading-tight">{step.title}</h4>
              <p className="text-xs text-theme-text-muted mt-0.5">{step.subtitle}</p>
            </div>
          </div>
          {canJump && step.tabTarget && (
            <button
              type="button"
              onClick={() => onNavigate(step.tabTarget as AiHubTab)}
              className={cn('inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 cursor-pointer', look.solid)}
            >
              <span>{step.actionLabel}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Who / when at a glance */}
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl bg-theme-surface-secondary/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold text-theme-text-muted"><UserRound size={13} /> ผู้รับผิดชอบ</dt>
              <dd className="mt-1 text-sm font-semibold text-theme-text leading-snug">{step.role}</dd>
              <dd className="mt-0.5 text-[11px] text-theme-text-muted leading-relaxed">{step.who}</dd>
            </div>
            <div className="rounded-xl bg-theme-surface-secondary/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold text-theme-text-muted"><CalendarClock size={13} /> กำหนดการ</dt>
              <dd className="mt-1 text-sm font-semibold text-theme-text leading-snug">{step.timeline}</dd>
            </div>
            <div className="rounded-xl bg-theme-surface-secondary/60 p-3.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-bold text-theme-text-muted"><Clock size={13} /> รายละเอียดเวลา</dt>
              <dd className="mt-1 text-xs text-theme-text leading-relaxed">{step.when}</dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <div className={cn('space-y-6', hasAside ? 'lg:col-span-3' : 'lg:col-span-5')}>
              <div className="space-y-2.5">
                <SectionLabel icon={Target} className={look.text}>เป้าหมายของขั้นตอนนี้</SectionLabel>
                <p className="text-sm text-theme-text leading-relaxed">{step.what}</p>
              </div>

              <div className="space-y-3">
                <SectionLabel icon={ListChecks} className={look.text}>ขั้นตอนการปฏิบัติ</SectionLabel>
                <ol className="relative">
                  {step.how.map((instruction, i) => {
                    const last = i === step.how.length - 1;
                    return (
                      <li key={i} className="relative flex items-start gap-3.5 pb-4 last:pb-0">
                        {!last && <span aria-hidden="true" className={cn('absolute left-[13px] top-7 bottom-0 w-0.5', look.line)} />}
                        <span className={cn('relative z-10 w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0', look.soft)}>{i + 1}</span>
                        <span className="pt-0.5 text-sm text-theme-text leading-relaxed">{instruction}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>

            {hasAside && (
            <aside className="lg:col-span-2 space-y-3 lg:border-l lg:border-theme-border/60 lg:pl-6">
              {step.id === 'evaluation' && (
                <div className="space-y-3">
                  <SectionLabel icon={ClipboardCheck} className={look.text}>เกณฑ์ 4 มิติ (เต็ม 100)</SectionLabel>
                  <div className="rounded-xl bg-theme-surface-secondary/60 p-4 space-y-3">
                    {RUBRIC.map((r) => (
                      <div key={r.label}>
                        <div className="flex justify-between gap-2 text-[11px] text-theme-text-muted mb-1">
                          <span>{r.label}</span>
                          <span className="font-semibold text-theme-text shrink-0">{r.score} คะแนน</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-theme-border/50 overflow-hidden">
                          <div className={cn('h-full rounded-full', r.bar)} style={{ width: `${r.score}%` }} />
                        </div>
                      </div>
                    ))}
                    <p className="pt-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">ผ่านเกณฑ์ที่ ≥ 70 คะแนน</p>
                  </div>
                </div>
              )}

              {FACTS[step.id] && (
                <div className="space-y-3">
                  <SectionLabel icon={Flag} className={look.text}>สรุปสำคัญ</SectionLabel>
                  <dl className="divide-y divide-theme-border/50 rounded-xl bg-theme-surface-secondary/60 px-4">
                    {FACTS[step.id]!.map((f) => (
                      <div key={f.label} className="py-3">
                        <dt className="text-[11px] font-bold text-theme-text-muted">{f.label}</dt>
                        <dd className="text-sm text-theme-text mt-0.5 leading-relaxed">{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

            </aside>
            )}
          </div>

          {step.id === 'intake' && <PackagePicker />}
        </div>
      </div>
    </section>
  );
}
