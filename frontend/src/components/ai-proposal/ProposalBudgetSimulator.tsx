import { useMemo, useState } from 'react';
import { AlertTriangle, Check, ExternalLink, RotateCcw, SlidersHorizontal } from 'lucide-react';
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
import { PROPOSAL_CONSTANTS } from './aiProposalData';

type BillingCycle = 'annual' | 'monthly';

const PRESETS = [
  { id: 'pilot', label: 'Pilot Pool 11 ฝ่าย (แนะนำ · 20 ที่นั่ง)', standard: 17, premium: 3 },
  { id: 'glh', label: 'เทียบโมเดล GLH (Premium ล้วน 10 ที่นั่ง)', standard: 0, premium: 10 },
  { id: 'scale', label: 'เฟสขยายผล Q3 (35 ที่นั่ง)', standard: 30, premium: 5 },
] as const;

export default function ProposalBudgetSimulator() {
  const [standardSeats, setStandardSeats] = useState<number>(PROPOSAL_CONSTANTS.pilotStandardSeats);
  const [premiumSeats, setPremiumSeats] = useState<number>(PROPOSAL_CONSTANTS.pilotPremiumSeats);
  const [billing, setBilling] = useState<BillingCycle>('annual');
  const [includeAiChat, setIncludeAiChat] = useState<boolean>(true);

  const calc = useMemo(() => {
    const totalSeats = standardSeats + premiumSeats;
    const stdUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.standardAnnualUsd
        : PROPOSAL_CONSTANTS.standardMonthlyUsd;
    const premUnit =
      billing === 'annual'
        ? PROPOSAL_CONSTANTS.premiumAnnualUsd
        : PROPOSAL_CONSTANTS.premiumMonthlyUsd;

    const claudeUsd = standardSeats * stdUnit + premiumSeats * premUnit;
    const claudeThb = claudeUsd * PROPOSAL_CONSTANTS.bahtPerUsd;
    const aiChatUsd = includeAiChat ? PROPOSAL_CONSTANTS.aiChatMonthlyUsd : 0;
    const aiChatThb = aiChatUsd * PROPOSAL_CONSTANTS.bahtPerUsd;

    const monthlyUsd = claudeUsd + aiChatUsd;
    const monthlyThb = monthlyUsd * PROPOSAL_CONSTANTS.bahtPerUsd;
    const annualThb = monthlyThb * 12;

    // Estimate projected time value proportionally from the 20-seat baseline (113 hrs/wk)
    const avgHoursPerSeatWeek =
      PROPOSAL_CONSTANTS.baselineWeeklyHoursSaved / PROPOSAL_CONSTANTS.baselineSeats;
    const estWeeklyHours = Math.round(totalSeats * avgHoursPerSeatWeek);
    const estMonthlyHours = Math.round(estWeeklyHours * PROPOSAL_CONSTANTS.weeksPerMonth);
    const estMonthlyValueThb = estMonthlyHours * PROPOSAL_CONSTANTS.hourlyRateThb;
    const conservativeMonthlyValueThb = Math.round(estMonthlyValueThb * 0.7);

    const roiTarget = monthlyThb > 0 ? estMonthlyValueThb / monthlyThb : 0;
    const roiConservative = monthlyThb > 0 ? conservativeMonthlyValueThb / monthlyThb : 0;

    return {
      totalSeats,
      stdUnit,
      premUnit,
      claudeThb,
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
      belowMin: totalSeats > 0 && totalSeats < TEAM_MIN_SEATS,
    };
  }, [standardSeats, premiumSeats, billing, includeAiChat]);

  // Build exact 20-dot Pilot Pool matrix (or expanded slots if simulated > 20)
  const matrixCount = Math.max(PROPOSAL_CONSTANTS.pilotTotalSeats, calc.totalSeats);
  const dots = Array.from({ length: matrixCount }, (_, i) => {
    if (i < standardSeats) return 'standard';
    if (i < standardSeats + premiumSeats) return 'premium';
    return 'empty';
  });

  const applyPreset = (std: number, prem: number) => {
    setStandardSeats(std);
    setPremiumSeats(prem);
  };

  const chartData = [
    { name: 'งบที่จ่าย/เดือน', value: calc.monthlyThb, fill: '#38BDF8' },
    { name: 'ผลตอบแทน (70%)', value: calc.conservativeMonthlyValueThb, fill: '#93C5FD' },
    { name: 'ผลตอบแทน (เป้า)', value: calc.estMonthlyValueThb, fill: '#34D399' },
  ];

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#081C4A] via-[#0E2F76] to-[#1748B8] text-white p-5 sm:p-8 shadow-xl overflow-hidden relative">
      {/* Subtle decorative radial glow */}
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
              ทดลองปรับกรอบงบประมาณและจำนวนที่นั่ง
            </span>
            <h2 className="mt-2.5 text-2xl sm:text-3xl font-bold tracking-tight">
              กรอบงบประมาณปี 2027 และผังที่นั่ง Pilot Pool
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-blue-100/90 max-w-2xl">
              Claude Team เริ่มต้นขั้นต่ำ {PROPOSAL_CONSTANTS.teamMinSeats} ที่นั่ง (ขยายได้ถึง {PROPOSAL_CONSTANTS.teamMaxSeats} ที่นั่ง) กรอบ {PROPOSAL_CONSTANTS.pilotTotalSeats} ที่นั่งคือเพดานสูงสุด ไม่ต้องซื้อเหมาพร้อมกันทันที ทยอยเปิดจ่ายตามคำขอที่อนุมัติจริง
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
          <span className="text-xs text-blue-200 mr-1">ตัวเลือกด่วน:</span>
          {PRESETS.map((p) => {
            const active = standardSeats === p.standard && premiumSeats === p.premium;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.standard, p.premium)}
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
          {(standardSeats !== PROPOSAL_CONSTANTS.pilotStandardSeats ||
            premiumSeats !== PROPOSAL_CONSTANTS.pilotPremiumSeats ||
            billing !== 'annual' ||
            !includeAiChat) && (
            <button
              type="button"
              onClick={() => {
                setStandardSeats(PROPOSAL_CONSTANTS.pilotStandardSeats);
                setPremiumSeats(PROPOSAL_CONSTANTS.pilotPremiumSeats);
                setBilling('annual');
                setIncludeAiChat(true);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-sky-200 hover:text-white cursor-pointer"
            >
              <RotateCcw size={12} /> รีเซ็ตค่าที่เสนอ
            </button>
          )}
        </div>

        {/* Layer 1: AI Chat (OpenRouter $200/mo) Toggle Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/10 border border-white/15 px-4 py-3">
          <button
            type="button"
            onClick={() => setIncludeAiChat((v) => !v)}
            aria-pressed={includeAiChat}
            className="inline-flex items-center gap-2.5 text-left cursor-pointer"
          >
            <span
              className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                includeAiChat
                  ? 'bg-emerald-400 border-emerald-300 text-[#081C4A]'
                  : 'bg-white/10 border-white/30 text-transparent'
              }`}
            >
              <Check size={13} strokeWidth={3} />
            </span>
            <span className="text-xs sm:text-sm font-semibold text-white">
              รวมงบ AI Chat กลาง (+${PROPOSAL_CONSTANTS.aiChatMonthlyUsd}/ด. ≈ 7,000 บ. สำหรับพนักงานทั้ง 199 คน)
            </span>
          </button>

          <a
            href={PROPOSAL_CONSTANTS.aiChatUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-sky-100 whitespace-nowrap transition-colors"
          >
            <span>เปิดดูหน้า AI Chat</span>
            <ExternalLink size={12} />
          </a>
        </div>

        {/* Main 2-Column Balanced Interactive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Budget Numbers + Sliders + Guardrail */}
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
                {includeAiChat && (
                  <p className="mt-0.5 text-[11px] text-sky-200 tabular-nums">
                    Claude Team {calc.claudeThb.toLocaleString('th-TH')} บ. + AI Chat {calc.aiChatThb.toLocaleString('th-TH')} บ.
                  </p>
                )}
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

            {/* Sliders */}
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <label htmlFor="sim-standard" className="font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-sky-400 inline-block" />
                    Claude Team Standard (${calc.stdUnit}/เดือน)
                  </label>
                  <span className="font-bold tabular-nums text-sky-300">
                    {standardSeats} ที่นั่ง
                  </span>
                </div>
                <input
                  id="sim-standard"
                  type="range"
                  min={0}
                  max={35}
                  value={standardSeats}
                  onChange={(e) => setStandardSeats(Number(e.target.value))}
                  className="w-full accent-sky-400 cursor-pointer"
                />
                <p className="text-[11px] text-blue-200/80 mt-0.5">
                  สำหรับงานการเงิน บัญชี กฎหมาย HR BD Audit Share Holding และบริหาร
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <label htmlFor="sim-premium" className="font-semibold flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-white inline-block" />
                    Claude Team Premium (${calc.premUnit}/เดือน)
                  </label>
                  <span className="font-bold tabular-nums text-white">
                    {premiumSeats} ที่นั่ง
                  </span>
                </div>
                <input
                  id="sim-premium"
                  type="range"
                  min={0}
                  max={10}
                  value={premiumSeats}
                  onChange={(e) => setPremiumSeats(Number(e.target.value))}
                  className="w-full accent-white cursor-pointer"
                />
                <p className="text-[11px] text-blue-200/80 mt-0.5">
                  โควตาสูงกว่า Standard 5 เท่า สำหรับทีมพัฒนาซอฟต์แวร์ (IT) และงานวิเคราะห์ข้อมูลทั้งวัน
                </p>
              </div>
            </div>

            {/* Guardrail */}
            <div className="space-y-2 pt-1">
              {calc.belowMin && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 p-2.5 text-xs text-amber-100 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                  <span>แพ็กเกจ Claude Team กำหนดขั้นต่ำ {TEAM_MIN_SEATS} ที่นั่งต่อองค์กร</span>
                </div>
              )}
              {calc.overPilotCap && (
                <div className="rounded-xl bg-amber-500/20 border border-amber-300/40 p-2.5 text-xs text-amber-100 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                  <span>
                    จำนวนที่นั่งเกินกรอบ Pilot Pool 20 ที่นั่ง หากต้องการขยายผลให้เสนอทบทวนหลังเห็นผลลัพธ์ Q1–Q2
                  </span>
                </div>
              )}
              <div className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-[11px] text-blue-100 leading-relaxed">
                กติกาคุมงบ: Claude Team เริ่มต้นขั้นต่ำ {PROPOSAL_CONSTANTS.teamMinSeats} ที่นั่ง (สูงสุด {PROPOSAL_CONSTANTS.teamMaxSeats} ที่นั่ง) ทยอยเปิดจ่ายตามจริงไม่เกินเพดาน 20 ที่นั่ง หากปรับสัดส่วน Premium หรือเกินกรอบต้องขออนุมัติใหม่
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
                aria-label="ผังแสดงจำนวนที่นั่ง Standard และ Premium"
              >
                {dots.map((kind, i) => (
                  <div
                    key={i}
                    title={`ที่นั่ง #${i + 1}: ${
                      kind === 'standard'
                        ? 'Standard'
                        : kind === 'premium'
                          ? 'Premium'
                          : 'ว่าง'
                    }`}
                    className={`aspect-square rounded-full transition-all duration-200 ${
                      kind === 'standard'
                        ? 'bg-sky-400 shadow-sm shadow-sky-400/40'
                        : kind === 'premium'
                          ? 'bg-white shadow-sm shadow-white/50 ring-2 ring-sky-300/60'
                          : 'bg-white/15 border border-white/25'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                  Standard {standardSeats}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-white inline-block" />
                  Premium {premiumSeats}
                </span>
                {calc.totalSeats < PROPOSAL_CONSTANTS.pilotTotalSeats && (
                  <span className="inline-flex items-center gap-1.5 text-blue-200/80">
                    <span className="w-2.5 h-2.5 rounded-full bg-white/15 border border-white/30 inline-block" />
                    ว่างในโควตา {PROPOSAL_CONSTANTS.pilotTotalSeats - calc.totalSeats}
                  </span>
                )}
              </div>
            </div>

            {/* Cost vs Value Bar Chart (moved here to fill dead space & balance height) */}
            <div className="rounded-xl bg-[#07163B]/55 border border-white/10 p-3.5">
              <div className="flex items-center justify-between text-[11px] text-blue-200 mb-1.5">
                <span>เทียบงบที่จ่าย vs มูลค่าเวลาที่ประหยัด (บาท/เดือน)</span>
                <span className="text-emerald-300 font-semibold tabular-nums">
                  ~{calc.estWeeklyHours} ชม./สัปดาห์
                </span>
              </div>
              <div className="h-36 w-full">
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
