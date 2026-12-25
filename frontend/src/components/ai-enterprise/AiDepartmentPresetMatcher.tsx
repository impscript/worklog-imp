import { useState, type ReactNode } from 'react';
import {
  Calculator,
  Scale,
  Users,
  FileSignature,
  Code2,
  Settings,
  Briefcase,
  ShieldCheck,
  Sparkles,
  Zap,
  ArrowRight,
  RotateCw,
  Lock,
  Laptop,
  Layers,
  Check,
  AlertTriangle,
  ListChecks,
  Lightbulb,
  Target,
  Cpu,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AI_PLANS } from './aiPlans';
import {
  DEPARTMENT_AI_PRESETS,
  type DepartmentAiPreset,
  type DepartmentColorTheme
} from './aiDepartmentPresets';
import AiNeedsAssessmentWizard from './AiNeedsAssessmentWizard';
import { type AssessmentResult, getSuggestedDepartmentPreset } from './aiQuestionnaireData';

export interface AiDepartmentPresetMatcherProps {
  onApplyPreset: (preset: DepartmentAiPreset) => void;
}

const ICON_MAP = {
  Calculator,
  Scale,
  Users,
  FileSignature,
  Code2,
  Settings,
  Briefcase,
  ShieldCheck
};

// One accent colour per department, used sparingly: icon tile, the selected marker and the section captions.
const DEPT_THEMES: Record<DepartmentColorTheme, { iconBg: string; iconColor: string; bar: string; soft: string }> = {
  emerald: { iconBg: 'bg-emerald-500/10', iconColor: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500', soft: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' },
  amber: { iconBg: 'bg-amber-500/10', iconColor: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-500', soft: 'bg-amber-500/10 text-amber-700 dark:text-amber-300' },
  indigo: { iconBg: 'bg-indigo-500/10', iconColor: 'text-indigo-600 dark:text-indigo-400', bar: 'bg-indigo-500', soft: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300' },
  rose: { iconBg: 'bg-rose-500/10', iconColor: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500', soft: 'bg-rose-500/10 text-rose-700 dark:text-rose-300' },
  cyan: { iconBg: 'bg-cyan-500/10', iconColor: 'text-cyan-600 dark:text-cyan-400', bar: 'bg-cyan-500', soft: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300' },
  purple: { iconBg: 'bg-purple-500/10', iconColor: 'text-purple-600 dark:text-purple-400', bar: 'bg-purple-500', soft: 'bg-purple-500/10 text-purple-700 dark:text-purple-300' },
  blue: { iconBg: 'bg-blue-500/10', iconColor: 'text-blue-600 dark:text-blue-400', bar: 'bg-blue-500', soft: 'bg-blue-500/10 text-blue-700 dark:text-blue-300' },
  orange: { iconBg: 'bg-orange-500/10', iconColor: 'text-orange-600 dark:text-orange-400', bar: 'bg-orange-500', soft: 'bg-orange-500/10 text-orange-700 dark:text-orange-300' },
};

/** A captioned block with a rule, so a long recommendation reads as separate, named parts. */
function Section({ icon: Icon, title, children }: { icon: typeof Target; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2.5">
        <h5 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-theme-text-muted">
          <Icon size={14} />
          {title}
        </h5>
        <span aria-hidden="true" className="h-px flex-1 bg-theme-border/60" />
      </div>
      {children}
    </section>
  );
}

export default function AiDepartmentPresetMatcher({
  onApplyPreset
}: AiDepartmentPresetMatcherProps) {
  // 'wizard' = 5 short questions, 'presets' = recommendations by department
  const [activeMode, setActiveMode] = useState<'wizard' | 'presets'>('presets');
  const [selectedDeptId, setSelectedDeptId] = useState<string>(
    DEPARTMENT_AI_PRESETS[0]?.id ?? 'finance_insurance'
  );
  const [inspectorTab, setInspectorTab] = useState<'blueprint' | 'security'>('blueprint');
  // Shows a "done" state on the apply button for a moment
  const [appliedDeptId, setAppliedDeptId] = useState<string | null>(null);

  const selectedPreset =
    DEPARTMENT_AI_PRESETS.find((p) => p.id === selectedDeptId) || DEPARTMENT_AI_PRESETS[0];

  const DeptIcon = ICON_MAP[selectedPreset.iconName] || Briefcase;
  const selectedTheme = DEPT_THEMES[selectedPreset.colorTheme] || DEPT_THEMES.indigo;
  const selectedPlan = AI_PLANS[selectedPreset.prefillForm.tier];
  const applied = appliedDeptId === selectedPreset.id;

  const handleApply = (preset: DepartmentAiPreset) => {
    setAppliedDeptId(preset.id);
    onApplyPreset(preset);
    setTimeout(() => {
      setAppliedDeptId(null);
    }, 2500);
  };

  const handleApplyFromWizard = (wizardResult: AssessmentResult) => {
    const basePreset =
      getSuggestedDepartmentPreset(wizardResult.suggestedDepartmentId) ||
      selectedPreset;

    const tailoredPreset: DepartmentAiPreset = {
      ...basePreset,
      recommendedSeats: wizardResult.recommendedSeats,
      prefillForm: {
        ...basePreset.prefillForm,
        // The questionnaire decides the package, not the department the result happened to map to
        tier: wizardResult.matchedRouteId === 'subscription_premium' ? 'team_premium' : 'team_standard',
        title: wizardResult.summaryTitle,
        expectedBenefits: wizardResult.matchReason,
        recommendedSeats: wizardResult.recommendedSeats
      }
    };

    onApplyPreset(tailoredPreset);
  };

  const applyButton = (compact = false) => (
    <button
      type="button"
      onClick={() => handleApply(selectedPreset)}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl text-white font-bold shadow-sm transition-all cursor-pointer active:scale-95',
        compact ? 'px-4 py-2 text-xs' : 'px-5 py-3 text-sm',
        applied ? 'bg-emerald-600 ring-2 ring-emerald-500/40' : 'bg-indigo-600 hover:bg-indigo-500'
      )}
    >
      {applied ? (
        <>
          <Check size={16} />
          <span>ดึงข้อมูลเข้าแบบฟอร์มแล้ว</span>
        </>
      ) : (
        <>
          <Zap size={15} className="text-amber-300" />
          <span>ใช้ชุดนี้กรอกแบบฟอร์มขอใช้งาน AI</span>
          <ArrowRight size={14} />
        </>
      )}
    </button>
  );

  return (
    <div className="space-y-6 text-theme-text">
      {/* Two ways in: answer 5 questions, or browse by department */}
      <div role="tablist" aria-label="วิธีเลือกแพ็กเกจ" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {([
          { id: 'wizard', icon: Sparkles, title: 'ทำแบบประเมิน', desc: '5 คำถามสั้นๆ ใช้เวลา 1-2 นาที ระบบคำนวณแพ็กเกจและจำนวนที่นั่งให้', badge: 'แนะนำ' },
          { id: 'presets', icon: Briefcase, title: 'ดูคำแนะนำตามฝ่ายงาน', desc: 'เลือกฝ่ายของคุณเพื่อดูแพ็กเกจ ที่นั่ง และตัวอย่างการใช้งานที่เหมาะ', badge: '' },
        ] as const).map((m) => {
          const active = activeMode === m.id;
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveMode(m.id)}
              className={cn(
                'flex items-start gap-3.5 p-4 rounded-2xl border-2 text-left transition-all cursor-pointer',
                active ? 'border-indigo-500 bg-indigo-500/5 shadow-sm' : 'border-theme-border/70 bg-theme-surface hover:border-indigo-500/40'
              )}
            >
              <span className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', active ? 'bg-indigo-600 text-white' : 'bg-theme-surface-secondary text-theme-text-muted')}>
                <Icon size={18} />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-bold text-theme-text">{m.title}</span>
                  {m.badge && <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">{m.badge}</span>}
                </span>
                <span className="block text-xs text-theme-text-muted mt-0.5 leading-relaxed">{m.desc}</span>
              </span>
            </button>
          );
        })}
      </div>

      {activeMode === 'wizard' ? (
        <AiNeedsAssessmentWizard
          hideHeader={true}
          onComplete={() => {}}
          onApplyToFm001={handleApplyFromWizard}
          onSwitchToDepartmentPresets={(deptId) => {
            if (deptId) setSelectedDeptId(deptId);
            setActiveMode('presets');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[17rem_minmax(0,1fr)] gap-6 items-start">
          {/* Department list: stays beside the detail so switching is one click */}
          <nav aria-label="ฝ่ายงาน" className="lg:sticky lg:top-4 space-y-2">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-theme-text-muted">เลือกฝ่ายงานของคุณ</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
              {DEPARTMENT_AI_PRESETS.map((preset) => {
                const IconComp = ICON_MAP[preset.iconName] || Briefcase;
                const theme = DEPT_THEMES[preset.colorTheme] || DEPT_THEMES.indigo;
                const isSelected = selectedDeptId === preset.id;
                const plan = AI_PLANS[preset.prefillForm.tier];
                return (
                  <li key={preset.id}>
                    <button
                      type="button"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => setSelectedDeptId(preset.id)}
                      className={cn(
                        'relative w-full flex items-center gap-3 p-3 pl-4 rounded-xl border text-left transition-all cursor-pointer overflow-hidden',
                        isSelected
                          ? 'bg-theme-surface border-theme-border shadow-sm'
                          : 'bg-transparent border-transparent hover:bg-theme-surface/70 hover:border-theme-border/60'
                      )}
                    >
                      {isSelected && <span aria-hidden="true" className={cn('absolute left-0 inset-y-0 w-1', theme.bar)} />}
                      <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center shrink-0', theme.iconBg, theme.iconColor)}>
                        <IconComp size={18} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-[13px] leading-snug', isSelected ? 'font-bold text-theme-text' : 'font-semibold text-theme-text-secondary')}>
                          {preset.deptName}
                        </span>
                        <span className="block text-[11px] text-theme-text-muted mt-0.5">
                          {plan.shortName} · {preset.recommendedSeats} ที่นั่ง
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Detail of the chosen department */}
          <div className="min-w-0 rounded-2xl border border-theme-border/80 bg-theme-surface shadow-sm">
            <div className="p-5 sm:p-6 pb-0">
              <div className="flex items-start gap-4">
                <span className={cn('w-12 h-12 rounded-2xl flex items-center justify-center shrink-0', selectedTheme.iconBg, selectedTheme.iconColor)}>
                  <DeptIcon size={24} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn('px-2 py-0.5 rounded-md text-[11px] font-mono font-bold', selectedTheme.soft)}>{selectedPreset.deptCode}</span>
                    <h4 className="text-lg font-bold text-theme-text leading-tight">{selectedPreset.deptName}</h4>
                  </div>
                  <p className="text-xs text-theme-text-muted mt-1">
                    {selectedPreset.deptNameEn} · พนักงานจริง{' '}
                    <strong className="text-theme-text tabular-nums">{selectedPreset.headcountActual}</strong> คน (OC{' '}
                    <span className="tabular-nums">{selectedPreset.headcountOc}</span>)
                  </p>
                  {selectedPreset.expiredPilotNote && (
                    <p className="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                      {selectedPreset.expiredPilotNote}
                    </p>
                  )}
                </div>
              </div>

              <div role="tablist" aria-label="หัวข้อคำแนะนำ" className="mt-5 flex gap-1 border-b border-theme-border/70 overflow-x-auto">
                {([
                  { id: 'blueprint', label: 'คำแนะนำสำหรับฝ่ายนี้', icon: Sparkles },
                  { id: 'security', label: 'ใช้หลายเครื่อง & ความปลอดภัย', icon: Laptop },
                ] as const).map((t) => {
                  const active = inspectorTab === t.id;
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setInspectorTab(t.id)}
                      className={cn(
                        'shrink-0 -mb-px inline-flex items-center gap-1.5 px-4 py-2.5 border-b-2 text-xs font-bold transition-colors cursor-pointer',
                        active ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 dark:border-indigo-400' : 'border-transparent text-theme-text-muted hover:text-theme-text'
                      )}
                    >
                      <Icon size={14} />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-7">
              {inspectorTab === 'blueprint' ? (
                <>
                  {/* The answer first: package, seats, cost, time saved */}
                  <dl className="grid grid-cols-2 lg:grid-cols-4 rounded-2xl border border-theme-border/70 bg-theme-surface-secondary/40 divide-x divide-y lg:divide-y-0 divide-theme-border/60 overflow-hidden">
                    <div className="p-4">
                      <dt className="text-[11px] font-semibold text-theme-text-muted">แพ็กเกจที่แนะนำ</dt>
                      <dd className="mt-1 text-sm font-bold text-indigo-600 dark:text-indigo-400 leading-snug">{selectedPlan.name}</dd>
                    </div>
                    <div className="p-4">
                      <dt className="text-[11px] font-semibold text-theme-text-muted">จำนวนที่นั่ง</dt>
                      <dd className="mt-1 flex items-baseline gap-1">
                        <span className="text-2xl font-black text-theme-text tabular-nums leading-none">{selectedPreset.recommendedSeats}</span>
                        <span className="text-xs text-theme-text-muted">ที่นั่ง</span>
                      </dd>
                      <dd className="text-[11px] text-theme-text-muted mt-1">ทดลอง 30 วัน (ต่อรอบได้)</dd>
                    </div>
                    <div className="p-4">
                      <dt className="text-[11px] font-semibold text-theme-text-muted">ต้นทุนโดยประมาณ</dt>
                      <dd className="mt-1 text-sm font-bold text-theme-text tabular-nums leading-snug">{selectedPreset.estimatedCostPerSeat}</dd>
                    </div>
                    <div className="p-4">
                      <dt className="text-[11px] font-semibold text-theme-text-muted">เป้าหมายประหยัดเวลา</dt>
                      <dd className="mt-1 flex items-baseline gap-1">
                        <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">{selectedPreset.prefillForm.targetHoursSaved}</span>
                        <span className="text-xs text-theme-text-muted">ชม./สัปดาห์</span>
                      </dd>
                      <dd className="text-[11px] text-theme-text-muted mt-1">จากเดิม {selectedPreset.prefillForm.asIsHours} ชม.</dd>
                    </div>
                  </dl>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-7">
                    <Section icon={Target} title="เหตุผลที่เหมาะกับฝ่ายนี้">
                      <p className="text-sm text-theme-text leading-relaxed">{selectedPreset.whyThisFits}</p>
                      <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/20 p-3.5">
                        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">ผลประโยชน์ที่คาดว่าจะได้</p>
                        <p className="text-xs text-theme-text mt-1 leading-relaxed">{selectedPreset.prefillForm.expectedBenefits}</p>
                      </div>
                    </Section>

                    <Section icon={ListChecks} title="งานหลักของฝ่าย">
                      <ul className="space-y-2">
                        {selectedPreset.workCharacteristics.map((char, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-theme-text leading-relaxed">
                            <span className={cn('mt-2 w-1.5 h-1.5 rounded-full shrink-0', selectedTheme.bar)} />
                            <span>{char}</span>
                          </li>
                        ))}
                      </ul>
                    </Section>
                  </div>

                  <Section icon={Cpu} title="โมเดลที่แนะนำ">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-theme-border/70 p-4">
                        <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">โมเดลหลัก · งานที่ต้องแม่นยำ</p>
                        <p className="text-sm font-semibold text-theme-text mt-1 leading-snug">{selectedPreset.primaryModel}</p>
                      </div>
                      <div className="rounded-xl border border-theme-border/70 p-4">
                        <p className="text-[11px] font-bold text-purple-600 dark:text-purple-400">โมเดลรอง · งานทั่วไป ประหยัดโควตา</p>
                        <p className="text-sm font-semibold text-theme-text mt-1 leading-snug">{selectedPreset.secondaryModel}</p>
                      </div>
                    </div>
                  </Section>

                  <Section icon={Lightbulb} title="เทคนิคสำหรับผู้ใช้ในฝ่าย">
                    <ol className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {selectedPreset.proTricks.map((trick, i) => (
                        <li key={i} className="rounded-xl bg-amber-500/5 border border-amber-500/20 p-3.5 text-xs text-theme-text leading-relaxed">
                          <span className="mb-2 w-6 h-6 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-bold flex items-center justify-center">{i + 1}</span>
                          {trick}
                        </li>
                      ))}
                    </ol>
                  </Section>
                </>
              ) : (
                <>
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3">
                    <ShieldCheck size={20} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-theme-text leading-relaxed">
                      <strong>1 บัญชี = 1 คน</strong> ใช้ได้หลายเครื่องของตัวเอง แต่ห้ามแชร์รหัสให้คนอื่น หากต้องการใช้ความรู้ร่วมกัน ให้ใช้ Shared Project แทน
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-2.5">
                      <h5 className="text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5"><Check size={14} /> ทำได้</h5>
                      <ul className="space-y-2.5 text-xs text-theme-text leading-relaxed">
                        <li className="flex items-start gap-2">
                          <Laptop size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span>ผู้ถือสิทธิ์แต่ละคนล็อกอินได้หลายอุปกรณ์ของตนเอง ทั้งโน้ตบุ๊กทำงาน คอมพิวเตอร์ตั้งโต๊ะ และสมาร์ตโฟน</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <RotateCw size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span>ประวัติการแชตและโครงการซิงค์ข้ามอุปกรณ์ให้อัตโนมัติ</span>
                        </li>
                      </ul>
                    </div>
                    <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-4 space-y-2.5">
                      <h5 className="text-xs font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5"><AlertTriangle size={14} /> ห้ามเด็ดขาด</h5>
                      <ul className="space-y-2.5 text-xs text-theme-text leading-relaxed">
                        <li className="flex items-start gap-2">
                          <Users size={14} className="text-rose-500 shrink-0 mt-0.5" />
                          <span><strong>ห้ามแชร์ชื่อผู้ใช้และรหัสผ่านบัญชีเดียวกัน</strong> ให้เพื่อนร่วมงานหลายคนใช้พร้อมกัน ระบบตรวจจับและตัดการเชื่อมต่อ</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Lock size={14} className="text-rose-500 shrink-0 mt-0.5" />
                          <span>การแชร์รหัสอาจทำให้องค์กรถูกระงับ Workspace และผิดระเบียบ WI-PI-AI-001</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <Section icon={Briefcase} title={`แนวทางเฉพาะของ ${selectedPreset.deptName}`}>
                    <p className="text-sm text-theme-text leading-relaxed">{selectedPreset.deviceAndSharingRule}</p>
                  </Section>

                  <Section icon={Layers} title="แชร์ความรู้โดยไม่แชร์รหัสผ่าน (Shared Project)">
                    <ol className="relative">
                      {[
                        { t: 'สร้าง Shared Project', d: 'กดสร้าง Project ใน Claude Team เช่น "Holding & IP Accounting Hub" และกำหนดสิทธิ์ให้สมาชิกในฝ่าย' },
                        { t: 'อัปโหลดข้อมูลกลาง', d: 'ใส่ผังบัญชี เทมเพลตสัญญา หรือ SOP ไว้ใน Project Knowledge ไม่ต้องแนบไฟล์ซ้ำทุกครั้ง' },
                        { t: 'สมาชิกใช้ร่วมกัน', d: 'ทุกคนในโปรเจกต์เปิดแชตถามจากฐานความรู้เดียวกันได้จากเครื่องของตนเอง' },
                      ].map((step, i, arr) => (
                        <li key={step.t} className="relative flex items-start gap-3.5 pb-4 last:pb-0">
                          {i < arr.length - 1 && <span aria-hidden="true" className="absolute left-[13px] top-7 bottom-0 w-0.5 bg-indigo-500/25" />}
                          <span className="relative z-10 w-7 h-7 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center justify-center shrink-0">{i + 1}</span>
                          <span className="pt-0.5">
                            <span className="block text-sm font-semibold text-theme-text">{step.t}</span>
                            <span className="block text-xs text-theme-text-muted mt-0.5 leading-relaxed">{step.d}</span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  </Section>

                  <Section icon={ShieldCheck} title="ความปลอดภัยของข้อมูล">
                    <p className="text-sm text-theme-text leading-relaxed">{selectedPreset.zdrAndPrivacyNote}</p>
                  </Section>
                </>
              )}
            </div>

            {/* Action bar: always within reach while reading a long recommendation */}
            <div className="sticky bottom-0 flex flex-col sm:flex-row items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t border-theme-border/70 bg-theme-surface/95 backdrop-blur rounded-b-2xl">
              <p className="text-xs text-theme-text-muted text-center sm:text-left">
                ดึงค่าของ <strong className="text-theme-text">{selectedPreset.deptName}</strong> ไปกรอกแบบฟอร์มให้ก่อน แล้วแก้ไขเพิ่มได้
              </p>
              {applyButton(inspectorTab === 'security')}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
