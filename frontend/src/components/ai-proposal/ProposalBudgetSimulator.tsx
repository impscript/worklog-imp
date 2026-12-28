import { useMemo, useState } from 'react';
import { AlertTriangle, ExternalLink, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TEAM_MIN_SEATS } from '../ai-enterprise/aiPlans';
import PlanSwitcherPills from './PlanSwitcherPills';
import { PROPOSAL_CONSTANTS, PROPOSAL_PLANS, type ProposalPlanId } from './aiProposalData';

type BillingCycle = 'annual' | 'monthly';

const OPENROUTER_TIERS = [
  { usd: 0, label: 'ตัดออก ($0)' },
  { usd: 50, label: '$50' },
  { usd: 75, label: '$75' },
  { usd: 100, label: '$100' },
  { usd: 200, label: 'เต็ม $200' },
] as const;

const PRESETS = [
  {
    id: 'launch4',
    label: 'เริ่มใช้จริงงวดแรก (4 บัญชี: 2 Claude + 2 ChatGPT · $300/ด.)',
    claudeStd: 1,
    claudePrem: 1,
    gptStd: 1,
    gptPrem: 1,
    openRouterUsd: 0,
  },
  {
    id: 'glh',
    label: 'เทียบโมเดล GLH (Claude Prem ล้วน 10 ที่นั่ง)',
    claudeStd: 0,
    claudePrem: 10,
    gptStd: 0,
    gptPrem: 0,
    openRouterUsd: 200,
  },
  {
    id: 'scale',
    label: 'เฟสขยายผล Q3 (35 ที่นั่ง)',
    claudeStd: 18,
    claudePrem: 3,
    gptStd: 12,
    gptPrem: 2,
    openRouterUsd: 75,
  },
] as const;

export default function ProposalBudgetSimulator({
  planId,
  onSelectPlan,
}: {
  planId: ProposalPlanId;
  onSelectPlan?: (id: ProposalPlanId) => void;
}) {
  const plan = PROPOSAL_PLANS[planId];

  const [claudeStdSeats, setClaudeStdSeats] = useState<number>(plan.defaults.claudeStandardSeats);
  const [claudePremSeats, setClaudePremSeats] = useState<number>(plan.defaults.claudePremiumSeats);
  const [gptStdSeats, setGptStdSeats] = useState<number>(plan.defaults.chatgptStandardSeats);
  const [gptPremSeats, setGptPremSeats] = useState<number>(plan.defaults.chatgptPremiumSeats);
  const [openRouterUsd, setOpenRouterUsd] = useState<number>(plan.defaults.openRouterMonthlyUsd);
  const [billing, setBilling] = useState<BillingCycle>('monthly');

  const calc = useMemo(() => {
    const claudeSeats = claudeStdSeats + claudePremSeats;
    const chatgptSeats = gptStdSeats + gptPremSeats;
    const totalSeats = claudeSeats + chatgptSeats;

    const stdUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.standardAnnualUsd
        : PROPOSAL_CONSTANTS.standardMonthlyUsd;
    const premUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.premiumAnnualUsd
        : PROPOSAL_CONSTANTS.premiumMonthlyUsd;
    const gptStdUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.chatgptAnnualUsd
        : PROPOSAL_CONSTANTS.chatgptMonthlyUsd;
    const gptPremUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.chatgptPremiumAnnualUsd
        : PROPOSAL_CONSTANTS.chatgptPremiumMonthlyUsd;

    const claudeUsd = claudeStdSeats * stdUnit + claudePremSeats * premUnit;
    const chatgptUsd = gptStdSeats * gptStdUnit + gptPremSeats * gptPremUnit;
    const teamsThb = (claudeUsd + chatgptUsd) * PROPOSAL_CONSTANTS.bahtPerUsd;
    const aiChatThb = openRouterUsd * PROPOSAL_CONSTANTS.bahtPerUsd;

    const monthlyUsd = claudeUsd + chatgptUsd + openRouterUsd;
    const monthlyThb = monthlyUsd * PROPOSAL_CONSTANTS.bahtPerUsd;
    const annualThb = monthlyThb * 12;

    const avgHoursPerSeatWeek =
      PROPOSAL_CONSTANTS.baselineWeeklyHoursSaved / PROPOSAL_CONSTANTS.baselineSeats;
    const estWeeklyHours = Math.round(totalSeats * avgHoursPerSeatWeek);
    const estMonthlyHours = Math.round(estWeeklyHours * PROPOSAL_CONSTANTS.weeksPerMonth);
    const estMonthlyValueThb = estMonthlyHours * PROPOSAL_CONSTANTS.hourlyRateThb;
    const conservativeMonthlyValueThb = Math.round(estMonthlyValueThb * 0.7);

    const roiTarget = monthlyThb > 0 ? estMonthlyValueThb / monthlyThb : 0;
    const roiConservative = monthlyThb > 0 ? conservativeMonthlyValueThb / monthlyThb : 0;

    return {
      claudeSeats,
      chatgptSeats,
      totalSeats,
      stdUnit,
      premUnit,
      gptStdUnit,
      gptPremUnit,
      teamsThb,
      aiChatThb,
      monthlyUsd,
      monthlyThb,
      annualThb,
      estWeeklyHours,
      estMonthlyValueThb,
      conservativeMonthlyValueThb,
      roiTarget,
      roiConservative,
      overPilotCap: totalSeats > PROPOSAL_CONSTANTS.pilotTotalSeats,
      claudeBelowMin: claudeSeats > 0 && claudeSeats < TEAM_MIN_SEATS,
      chatgptBelowMin: chatgptSeats > 0 && chatgptSeats < PROPOSAL_CONSTANTS.chatgptMinSeats,
    };
  }, [claudeStdSeats, claudePremSeats, gptStdSeats, gptPremSeats, openRouterUsd, billing]);

  const matrixCount = Math.max(PROPOSAL_CONSTANTS.pilotTotalSeats, calc.totalSeats);
  const dots = Array.from({ length: matrixCount }, (_, i) => {
    if (i < claudeStdSeats) return 'claude_std';
    if (i < claudeStdSeats + claudePremSeats) return 'claude_prem';
    if (i < claudeStdSeats + claudePremSeats + gptStdSeats) return 'gpt_std';
    if (i < claudeStdSeats + claudePremSeats + gptStdSeats + gptPremSeats) return 'gpt_prem';
    return 'empty';
  });

  const applyPreset = (
    claudeStd: number,
    claudePrem: number,
    gptStd: number,
    gptPrem: number,
    orUsd: number
  ) => {
    setClaudeStdSeats(claudeStd);
    setClaudePremSeats(claudePrem);
    setGptStdSeats(gptStd);
    setGptPremSeats(gptPrem);
    setOpenRouterUsd(orUsd);
  };

  const isModified =
    claudeStdSeats !== plan.defaults.claudeStandardSeats ||
    claudePremSeats !== plan.defaults.claudePremiumSeats ||
    gptStdSeats !== plan.defaults.chatgptStandardSeats ||
    gptPremSeats !== plan.defaults.chatgptPremiumSeats ||
    openRouterUsd !== plan.defaults.openRouterMonthlyUsd ||
    billing !== 'monthly';

  const chartData = [
    { name: 'งบที่จ่าย/เดือน', value: calc.monthlyThb, fill: '#38BDF8' },
    { name: 'ผลตอบแทน (70%)', value: calc.conservativeMonthlyValueThb, fill: '#93C5FD' },
    { name: 'ผลตอบแทน (เป้า)', value: calc.estMonthlyValueThb, fill: '#34D399' },
  ];

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#081C4A] via-[#0E2F76] to-[#1748B8] text-white p-5 sm:p-8 shadow-xl overflow-hidden relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-400/15 blur-3xl"
      />

      <div className="relative space-y-5">
        {/* Top Row: Heading + Billing Switch */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sky-200 text-xs font-semibold">
              <SlidersHorizontal size={13} />
              จำลองงบประมาณ ({plan.code}: {plan.shortTitle})
            </span>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight">
              กรอบงบประมาณปี 2027 และผังที่นั่ง Pilot Pool
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-blue-100/90 max-w-2xl">
              ทั้ง Claude Team และ ChatGPT Business ใช้โครงสร้างเดียวกัน (รายเดือน Std $25 / Prem $125 · รายปี Std $20 / Prem $100) เริ่มต้นขั้นต่ำ {PROPOSAL_CONSTANTS.teamMinSeats} ที่นั่ง และสลับเทียบรายปีได้ทันที
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onSelectPlan && (
              <PlanSwitcherPills planId={planId} onSelectPlan={onSelectPlan} variant="dark" />
            )}
            <div
              role="group"
              aria-label="รอบการวางบิล"
              className="inline-flex rounded-xl bg-white/10 p-1 border border-white/15 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => setBilling('annual')}
                className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  billing === 'annual'
                    ? 'bg-white text-[#0A2259] shadow-xs'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                วางบิลรายปี (ประหยัด 20%)
              </button>
              <button
                type="button"
                onClick={() => setBilling('monthly')}
                className={`px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  billing === 'monthly'
                    ? 'bg-white text-[#0A2259] shadow-xs'
                    : 'text-blue-100 hover:text-white'
                }`}
              >
                วางบิลรายเดือน
              </button>
            </div>
          </div>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-blue-200 mr-1">จำลองสถานการณ์:</span>
          {PRESETS.map((p) => {
            const active =
              claudeStdSeats === p.claudeStd &&
              claudePremSeats === p.claudePrem &&
              gptStdSeats === p.gptStd &&
              gptPremSeats === p.gptPrem &&
              openRouterUsd === p.openRouterUsd;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  applyPreset(p.claudeStd, p.claudePrem, p.gptStd, p.gptPrem, p.openRouterUsd)
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-sky-400 text-[#081C4A] border-sky-300'
                    : 'bg-white/10 text-blue-50 border-white/20 hover:bg-white/20'
                }`}
              >
                {p.label}
              </button>
            );
          })}
          {isModified && (
            <button
              type="button"
              onClick={() => {
                setClaudeStdSeats(plan.defaults.claudeStandardSeats);
                setClaudePremSeats(plan.defaults.claudePremiumSeats);
                setGptStdSeats(plan.defaults.chatgptStandardSeats);
                setGptPremSeats(plan.defaults.chatgptPremiumSeats);
                setOpenRouterUsd(plan.defaults.openRouterMonthlyUsd);
                setBilling('annual');
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-sky-200 hover:text-white cursor-pointer"
            >
              <RotateCcw size={12} /> รีเซ็ตค่า {plan.code}
            </button>
          )}
        </div>

        {/* Layer 1: OpenRouter AI Chat Budget Tier Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
          <div className="space-y-0.5 min-w-0">
            <span className="text-xs sm:text-sm font-semibold text-white block">
              งบ Web UI OpenRouter (199 คน):{' '}
              <span className="text-sky-300 whitespace-nowrap">
                {openRouterUsd === 0
                  ? 'ตัดออก ($0/ด.)'
                  : `$${openRouterUsd}/ด. (≈ ${(openRouterUsd * PROPOSAL_CONSTANTS.bahtPerUsd).toLocaleString('th-TH')} บ.)`}
              </span>
            </span>
            <span className="text-[11px] text-blue-200 block">
              {openRouterUsd === 0
                ? 'พนักงานที่ไม่มีสิทธิ์ Team ใช้ Free Tier ส่วนตัวภายใต้กติกา PDPA Masking'
                : openRouterUsd <= 100
                  ? 'เน้นโมเดลคุ้มค่าราคาประหยัด (Gemini Flash Lite, DeepSeek, GLM, MiniMax) คุมงบเบาแต่ยังครอบคลุมทั้งองค์กร'
                  : 'งบเต็มรูปแบบ ใช้ได้ครบทั้ง ChatGPT, Claude, Gemini และ DeepSeek บนหน้า AI Chat'}
            </span>
            {openRouterUsd > 0 && openRouterUsd <= 100 && (
              <span className="text-[11px] text-sky-200/90 block leading-relaxed">
                ราคา/1M โทเคน (เข้า/ออก): Gemini 3.1 Flash Lite $0.25/$1.5 · DeepSeek V4.1 Flash $0.14/$0.42 · GLM 5.3 Flash $0.07/$0.24 · MiniMax M3.1 Flash $0.15/$0.6 · Claude Haiku 5.5 $0.1/$0.5
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {OPENROUTER_TIERS.map((tier) => {
              const selected = openRouterUsd === tier.usd;
              return (
                <button
                  key={tier.usd}
                  type="button"
                  onClick={() => setOpenRouterUsd(tier.usd)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-emerald-400 text-[#081C4A] border-emerald-300'
                      : 'bg-white/10 text-blue-100 border-white/20 hover:bg-white/20'
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
            <a
              href={PROPOSAL_CONSTANTS.aiChatUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold text-sky-100 whitespace-nowrap transition-colors"
            >
              <span>ดู AI Chat</span>
              <ExternalLink size={11} />
            </a>
          </div>
        </div>

        {/* Main 2-Column Balanced Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Budget Numbers + 4 Symmetric Sliders + Guardrail */}
          <div className="lg:col-span-6 rounded-2xl bg-white/8 border border-white/15 p-5 flex flex-col justify-between space-y-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-white/15">
              <div>
                <p className="text-xs font-medium text-sky-200">งบประมาณต่อเดือน</p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold tracking-tight tabular-nums">
                    {calc.monthlyThb.toLocaleString('th-TH')}
                  </span>
                  <span className="text-sm font-semibold text-blue-100 whitespace-nowrap">บาท/เดือน</span>
                </div>
                <p className="mt-1 text-xs text-blue-100/90 tabular-nums">
                  รวมทั้งปี{' '}
                  <strong className="text-white whitespace-nowrap">
                    {calc.annualThb.toLocaleString('th-TH')} บาท
                  </strong>{' '}
                  (${calc.monthlyUsd.toLocaleString('en-US')}/เดือน)
                </p>
                <p className="mt-0.5 text-[11px] text-sky-200 tabular-nums">
                  Team Seats {calc.teamsThb.toLocaleString('th-TH')} บ.
                  {openRouterUsd > 0
                    ? ` + Web UI OpenRouter ${calc.aiChatThb.toLocaleString('th-TH')} บ.`
                    : ' (ไม่รวม Web UI OpenRouter)'}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/20 border border-emerald-300/30 px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-emerald-200">ผลตอบแทนคาดการณ์</p>
                <p className="text-lg font-extrabold text-white tabular-nums whitespace-nowrap">
                  {calc.roiConservative.toFixed(1)}x – {calc.roiTarget.toFixed(1)}x ROI
                </p>
                <p className="text-[11px] text-emerald-100 tabular-nums whitespace-nowrap">
                  ~{calc.conservativeMonthlyValueThb.toLocaleString('th-TH')}–
                  {calc.estMonthlyValueThb.toLocaleString('th-TH')} บ./ด.
                </p>
              </div>
            </div>

            {/* 4 Symmetric Sliders: Claude Std/Prem & ChatGPT Std/Prem */}
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="sim-claude-std" className="font-semibold flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                      Claude Std (${calc.stdUnit})
                    </label>
                    <span className="font-bold tabular-nums text-sky-300">
                      {claudeStdSeats} ที่นั่ง
                    </span>
                  </div>
                  <input
                    id="sim-claude-std"
                    type="range"
                    min={0}
                    max={30}
                    value={claudeStdSeats}
                    onChange={(e) => setClaudeStdSeats(Number(e.target.value))}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="sim-claude-prem" className="font-semibold flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" />
                      Claude Prem (${calc.premUnit})
                    </label>
                    <span className="font-bold tabular-nums text-white">
                      {claudePremSeats} ที่นั่ง
                    </span>
                  </div>
                  <input
                    id="sim-claude-prem"
                    type="range"
                    min={0}
                    max={10}
                    value={claudePremSeats}
                    onChange={(e) => setClaudePremSeats(Number(e.target.value))}
                    className="w-full accent-white cursor-pointer"
                  />
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="sim-gpt-std" className="font-semibold flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                      ChatGPT Std (${calc.gptStdUnit})
                    </label>
                    <span className="font-bold tabular-nums text-emerald-300">
                      {gptStdSeats} ที่นั่ง
                    </span>
                  </div>
                  <input
                    id="sim-gpt-std"
                    type="range"
                    min={0}
                    max={30}
                    value={gptStdSeats}
                    onChange={(e) => setGptStdSeats(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div className="rounded-xl bg-white/5 border border-white/10 p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <label htmlFor="sim-gpt-prem" className="font-semibold flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-200 ring-2 ring-emerald-400/70 inline-block" />
                      ChatGPT Prem (${calc.gptPremUnit})
                    </label>
                    <span className="font-bold tabular-nums text-teal-200">
                      {gptPremSeats} ที่นั่ง
                    </span>
                  </div>
                  <input
                    id="sim-gpt-prem"
                    type="range"
                    min={0}
                    max={10}
                    value={gptPremSeats}
                    onChange={(e) => setGptPremSeats(Number(e.target.value))}
                    className="w-full accent-teal-300 cursor-pointer"
                  />
                </div>
              </div>
              <p className="text-[11px] text-blue-200/85">
                Standard (${calc.stdUnit}/ด.): งานประจำวันทั่วไป · Premium (${calc.premUnit}/ด.): งานหนักต่อเนื่องทั้งวัน ไม่ติดลิมิต 5 ชม. (Claude Code / Codex)
              </p>
            </div>

            {/* Guardrail */}
            <div className="space-y-2 pt-1">
              {(calc.claudeBelowMin || calc.chatgptBelowMin) && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 p-2.5 text-xs text-amber-100 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                  <span>
                    แพ็กเกจ Team ของทั้งสองค่ายกำหนดขั้นต่ำ {TEAM_MIN_SEATS} ที่นั่งต่อองค์กร (หากเปิดใช้ต้องมีอย่างน้อย 2 ที่นั่ง)
                  </span>
                </div>
              )}
              {calc.overPilotCap && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 p-2.5 text-xs text-amber-100 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                  <span>
                    จำนวนที่นั่งรวมเกินกรอบ Pilot Pool {PROPOSAL_CONSTANTS.pilotTotalSeats} ที่นั่ง หากต้องการขยายผลให้เสนอทบทวนหลังเห็นผลลัพธ์ Q1–Q2
                  </span>
                </div>
              )}
              <div className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-[11px] text-blue-100 leading-relaxed">
                กติกาคุมงบ: ทยอยเปิดจ่ายตามจริงไม่เกินเพดาน {PROPOSAL_CONSTANTS.pilotTotalSeats} ที่นั่ง และตรวจสิทธิ์ว่าง &gt; 30 วันเพื่อหมุนเวียนโควตา
              </div>
            </div>
          </div>

          {/* Right: 20-Seat Dot Matrix + Cost vs Value Bar Chart */}
          <div className="lg:col-span-6 rounded-2xl bg-white/8 border border-white/15 p-5 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm sm:text-base font-bold">
                  ผังจัดสรรที่นั่ง ({calc.totalSeats} ที่นั่ง)
                </h3>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-sky-200 tabular-nums">
                  {calc.overPilotCap
                    ? `เกินกรอบ Pilot (+${calc.totalSeats - PROPOSAL_CONSTANTS.pilotTotalSeats})`
                    : `กรอบ Pilot ไม่เกิน ${PROPOSAL_CONSTANTS.pilotTotalSeats} ที่นั่ง`}
                </span>
              </div>

              {/* 10-column Dot Matrix */}
              <div
                className="mt-3.5 grid grid-cols-10 gap-2"
                aria-label="ผังแสดงจำนวนที่นั่ง Claude และ ChatGPT"
              >
                {dots.map((kind, i) => (
                  <div
                    key={i}
                    title={`ที่นั่ง #${i + 1}: ${
                      kind === 'claude_std'
                        ? 'Claude Standard'
                        : kind === 'claude_prem'
                          ? 'Claude Premium'
                          : kind === 'gpt_std'
                            ? 'ChatGPT Business Standard'
                            : kind === 'gpt_prem'
                              ? 'ChatGPT Business Premium'
                              : 'ว่าง'
                    }`}
                    className={`aspect-square rounded-full transition-all duration-200 ${
                      kind === 'claude_std'
                        ? 'bg-sky-400 shadow-sm shadow-sky-400/40'
                        : kind === 'claude_prem'
                          ? 'bg-white shadow-sm shadow-white/50 ring-2 ring-sky-300/60'
                          : kind === 'gpt_std'
                            ? 'bg-emerald-400 shadow-sm shadow-emerald-400/40'
                            : kind === 'gpt_prem'
                              ? 'bg-teal-200 shadow-sm shadow-teal-200/50 ring-2 ring-emerald-400/70'
                              : 'bg-white/15 border border-white/25'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                  Claude Std {claudeStdSeats}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" />
                  Claude Prem {claudePremSeats}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                  ChatGPT Std {gptStdSeats}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-200 ring-1 ring-emerald-400 inline-block" />
                  ChatGPT Prem {gptPremSeats}
                </span>
                {calc.totalSeats < PROPOSAL_CONSTANTS.pilotTotalSeats && (
                  <span className="inline-flex items-center gap-1.5 text-blue-200/80">
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15 border border-white/30 inline-block" />
                    ว่าง {PROPOSAL_CONSTANTS.pilotTotalSeats - calc.totalSeats}
                  </span>
                )}
              </div>
            </div>

            {/* Cost vs Value Bar Chart */}
            <div className="rounded-xl bg-[#07163B]/55 border border-white/10 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-blue-200 mb-1.5">
                <span>เทียบงบที่จ่าย vs มูลค่าเวลาที่ประหยัด (บาท/เดือน)</span>
                <span className="text-emerald-300 font-semibold tabular-nums">
                  ~{calc.estWeeklyHours} ชม./สัปดาห์
                </span>
              </div>
              <div className="h-36 w-full [&_.recharts-cartesian-axis-tick-value]:!fill-sky-100">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 18, right: 10, left: 10, bottom: 2 }}>
                    <XAxis
                      dataKey="name"
                      tick={{ fill: '#E0F2FE', fontSize: 11 }}
                      axisLine={{ stroke: 'rgba(255,255,255,0.18)' }}
                      tickLine={false}
                    />
                    <YAxis hide domain={[0, 'dataMax + 25000']} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                      contentStyle={{
                        backgroundColor: '#0A2259',
                        borderColor: 'rgba(255,255,255,0.2)',
                        borderRadius: '10px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [`${Number(val ?? 0).toLocaleString('th-TH')} บาท/เดือน`, 'มูลค่า']}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={52}>
                      {chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                      <LabelList
                        dataKey="value"
                        position="top"
                        fill="#FFFFFF"
                        fontSize={11}
                        fontWeight={700}
                        formatter={(v) => `${Math.round(Number(v ?? 0) / 1000)}k`}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <p className="text-[11px] text-blue-200/80">
              คำนวณที่ {PROPOSAL_CONSTANTS.bahtPerUsd} บาท/ดอลลาร์ (ยังไม่รวมภาษี) · มูลค่าเวลาคำนวณจากค่าแรงเฉลี่ย {PROPOSAL_CONSTANTS.hourlyRateThb} บาท/ชม.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
