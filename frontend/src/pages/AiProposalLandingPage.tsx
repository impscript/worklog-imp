import { useEffect, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  Calendar,
  Check,
  Coins,
  Download,
  ExternalLink,
  FileText,
  Layers,
  PlayCircle,
  Printer,
  Search,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ChatGptLogo,
  ClaudeLogo,
  OpenRouterLogo,
} from '../components/ai-proposal/AiBrandLogos';
import PlanSwitcherPills from '../components/ai-proposal/PlanSwitcherPills';
import ProposalBudgetSimulator from '../components/ai-proposal/ProposalBudgetSimulator';
import ProposalComparisonTabs from '../components/ai-proposal/ProposalComparisonTabs';
import ProposalDecisionSection from '../components/ai-proposal/ProposalDecisionSection';
import ProposalDepartmentExplorer from '../components/ai-proposal/ProposalDepartmentExplorer';
import ProposalLifecycleInteractive from '../components/ai-proposal/ProposalLifecycleInteractive';
import ProposalMonitorWalkthrough from '../components/ai-proposal/ProposalMonitorWalkthrough';
import {
  INITIAL_LAUNCH_BREAKDOWN,
  PROPOSAL_PLANS,
  PROPOSAL_PLAN_ORDER,
  RELO_HEADCOUNT_GROUPS,
  RELO_TOTAL_FIELD,
  RELO_TOTAL_HEADCOUNT,
  RELO_TOTAL_OFFICE,
  ROADMAP_2027,
  TRUST_PILLARS,
  type ProposalPlanId,
} from '../components/ai-proposal/aiProposalData';

const NAV_LINKS = [
  { href: '#video', label: 'VDO นำเสนอ' },
  { href: '#comparison', label: 'เปรียบเทียบ' },
  { href: '#budget', label: 'งบ & ROI' },
  { href: '#departments', label: 'กำลังคน RE&LO' },
  { href: '#governance', label: 'กติกาควบคุม' },
  { href: '#approval', label: 'ขออนุมัติ' },
] as const;

const TRUST_ICONS = {
  safety: Shield,
  value: Coins,
  provable: Search,
} as const;

function parsePlanId(raw: string | null): ProposalPlanId {
  if (raw === 'a' || raw === 'b' || raw === 'c') return raw;
  return 'b';
}

function SectionHeading({
  title,
  subtitle,
  pill,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  pill?: string;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <span
            aria-hidden="true"
            className="w-1.5 h-7 rounded-full bg-blue-700 inline-block shrink-0"
          />
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {title}
          </h2>
          {pill && (
            <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold whitespace-nowrap">
              {pill}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-2 pl-4 text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed text-pretty">
            {subtitle}
          </p>
        )}
      </div>
      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
}

export default function AiProposalLandingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const planId = parsePlanId(searchParams.get('plan'));
  const activePlan = PROPOSAL_PLANS[planId];
  const [scrollPct, setScrollPct] = useState(0);

  const selectPlan = (nextId: ProposalPlanId) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('plan', nextId);
        return next;
      },
      { replace: true }
    );
  };

  useEffect(() => {
    const prevTitle = document.title;
    document.title = `ข้อเสนอโครงการ AI Enterprise Hub ปี 2027 (${activePlan.code})`;
    return () => {
      document.title = prevTitle;
    };
  }, [activePlan.code]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      if (max <= 0) {
        setScrollPct(0);
        return;
      }
      setScrollPct(Math.min(100, Math.round((window.scrollY / max) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div
      className="min-h-screen bg-white text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900"
      style={{
        fontFamily:
          "'IBM Plex Sans Thai', 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Top Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-1 z-50 bg-transparent print:hidden"
      >
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-blue-600 to-indigo-600 transition-[width] duration-150"
          style={{ width: `${scrollPct}%` }}
        />
      </div>

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 bg-white/88 backdrop-blur-md border-b border-slate-200/80 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-slate-900 font-bold text-sm sm:text-base tracking-tight shrink-0"
          >
            <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0B245B] to-blue-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles size={16} />
            </span>
            <span>AI Enterprise Hub 2027</span>
          </a>

          <nav
            aria-label="หัวข้อในหน้านี้"
            className="hidden md:flex items-center gap-1 overflow-x-auto"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-blue-700 hover:bg-blue-50/70 transition-colors whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold">
              กำลังดู: {activePlan.code}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer size={14} />
              PDF
            </button>
            <Link
              to="/ai-enterprise"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B245B] hover:bg-blue-800 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <span>เปิดระบบจริง</span>
              <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 1. HERO BANNER WITH 3-STYLE PACKAGE SWITCHER & ISOMETRIC VISUAL */}
        <section className="relative bg-gradient-to-br from-[#081C4A] via-[#0F317E] to-[#1A50CE] text-white overflow-hidden">
          {/* Curved bottom wave */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-0 right-0 h-12 sm:h-16 bg-white rounded-t-[2.5rem] sm:rounded-t-[4rem]"
          />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 sm:pt-12 sm:pb-28 relative space-y-8">
            {/* 3 Strategic Plan Switcher Cards */}
            <div className="space-y-2.5 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-sky-200">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Layers size={14} />
                  เลือกดูทางเลือกเชิงกลยุทธ์ 3 รูปแบบ (ข้อมูลทั้งหน้าและอีเมลอนุมัติจะเปลี่ยนตามแผนที่เลือก)
                </span>
                <span className="text-[11px] text-blue-200/90">
                  เทียบกับงบอ้างอิง GLH ($1,600/เดือน)
                </span>
              </div>

              <div
                role="tablist"
                aria-label="ทางเลือกแผนโครงการ AI Enterprise Hub ปี 2027"
                className="grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                {PROPOSAL_PLAN_ORDER.map((id) => {
                  const p = PROPOSAL_PLANS[id];
                  const selected = p.id === planId;
                  const hasChatGpt =
                    p.defaults.chatgptStandardSeats + p.defaults.chatgptPremiumSeats > 0;
                  const hasOpenRouter = p.defaults.openRouterMonthlyUsd > 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => selectPlan(p.id)}
                      className={`text-left rounded-2xl p-4 border transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        selected
                          ? 'bg-white text-[#0B245B] border-white shadow-xl ring-2 ring-sky-300'
                          : 'bg-white/10 hover:bg-white/16 text-white border-white/20 backdrop-blur-sm'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              selected
                                ? 'bg-[#0B245B] text-white'
                                : 'bg-white/15 text-sky-200'
                            }`}
                          >
                            {p.code}
                          </span>
                          {p.recommended && (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                selected
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-emerald-400/25 text-emerald-100 border border-emerald-300/40'
                              }`}
                            >
                              แนะนำ
                            </span>
                          )}
                          {/* Brand Logo Marks */}
                          <span className="inline-flex items-center gap-1">
                            <span
                              title="Claude Team"
                              className={`w-5 h-5 rounded-md flex items-center justify-center ${
                                selected
                                  ? 'bg-[#D97757]/12 text-[#D97757]'
                                  : 'bg-white/12 text-[#F5A88E]'
                              }`}
                            >
                              <ClaudeLogo className="w-3.5 h-3.5" />
                            </span>
                            {hasChatGpt && (
                              <span
                                title="ChatGPT Team"
                                className={`w-5 h-5 rounded-md flex items-center justify-center ${
                                  selected
                                    ? 'bg-[#10A37F]/12 text-[#10A37F]'
                                    : 'bg-white/12 text-emerald-300'
                                }`}
                              >
                                <ChatGptLogo className="w-3.5 h-3.5" />
                              </span>
                            )}
                            {hasOpenRouter && (
                              <span
                                title={`OpenRouter $${p.defaults.openRouterMonthlyUsd}/ด.`}
                                className={`w-5 h-5 rounded-md flex items-center justify-center ${
                                  selected
                                    ? 'bg-indigo-500/12 text-indigo-600'
                                    : 'bg-white/12 text-sky-200'
                                }`}
                              >
                                <OpenRouterLogo className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-bold tabular-nums ${
                            selected ? 'text-emerald-700' : 'text-emerald-300'
                          }`}
                        >
                          ประหยัด {p.savingsVsGlhPct}%
                        </span>
                      </div>

                      <div>
                        <p className="text-sm sm:text-base font-extrabold leading-snug truncate">
                          {p.shortTitle}
                        </p>
                        <p
                          className={`text-xs mt-1 leading-relaxed line-clamp-2 ${
                            selected ? 'text-slate-600' : 'text-blue-100/85'
                          }`}
                        >
                          {p.cardTagline}
                        </p>
                      </div>

                      <div
                        className={`pt-2 border-t flex items-baseline justify-between text-xs tabular-nums ${
                          selected
                            ? 'border-slate-200 text-slate-700'
                            : 'border-white/15 text-sky-100'
                        }`}
                      >
                        <span className="font-bold">
                          {p.monthlyThb.toLocaleString('th-TH')} บ./ด.
                        </span>
                        <span className="opacity-80">(${p.monthlyUsd}/เดือน)</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Hero Main Content + Isometric Architecture Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                  ข้อเสนอโครงการปี 2027 · {activePlan.code} ({activePlan.shortTitle})
                </p>

                <h1 className="text-3xl sm:text-4xl lg:text-[2.5rem] font-extrabold tracking-tight leading-[1.18]">
                  แนวทาง<span className="whitespace-nowrap">ใช้งาน AI</span> ในองค์กร
                </h1>

                <p className="text-base sm:text-lg font-medium text-sky-100 leading-snug">
                  {activePlan.heroSubtitle}
                </p>

                <p className="text-sm sm:text-base text-blue-100/88 leading-relaxed max-w-xl text-pretty">
                  {activePlan.heroSummary}
                </p>

                {/* Active Provider Stack Strip */}
                <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white">
                    <ClaudeLogo className="w-3.5 h-3.5 text-[#F5A88E]" />
                    Claude Team ({activePlan.defaults.claudeStandardSeats + activePlan.defaults.claudePremiumSeats})
                  </span>
                  {activePlan.defaults.chatgptStandardSeats + activePlan.defaults.chatgptPremiumSeats >
                    0 && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-semibold text-white">
                      <ChatGptLogo className="w-3.5 h-3.5 text-emerald-300" />
                      ChatGPT Business (
                      {activePlan.defaults.chatgptStandardSeats +
                        activePlan.defaults.chatgptPremiumSeats}
                      )
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                      activePlan.defaults.openRouterMonthlyUsd > 0
                        ? 'bg-white/10 border-white/15 text-sky-100'
                        : 'bg-white/5 border-white/10 text-blue-200/60 line-through'
                    }`}
                  >
                    <OpenRouterLogo className="w-3.5 h-3.5 text-sky-300" />
                    {activePlan.defaults.openRouterMonthlyUsd > 0
                      ? `OpenRouter ($${activePlan.defaults.openRouterMonthlyUsd}/ด.)`
                      : 'OpenRouter ($0)'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 print:hidden">
                  <a
                    href="#comparison"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0B245B] hover:bg-sky-50 text-sm font-bold shadow-md transition-all active:scale-[0.98]"
                  >
                    <span>เปรียบเทียบและคำนวณงบ</span>
                    <ArrowDown size={16} />
                  </a>
                  <a
                    href="#video"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/40 text-sky-100 text-sm font-semibold transition-all"
                  >
                    <PlayCircle size={16} />
                    <span>ดู VDO นำเสนอ (2:42 นาที)</span>
                  </a>
                  <a
                    href="#approval"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-all"
                  >
                    <span>4 ข้อขออนุมัติ</span>
                  </a>
                </div>
              </div>

              {/* Isometric Architectural Visual + Slim Live Overlay */}
              <div className="lg:col-span-6">
                <div className="relative rounded-3xl overflow-hidden border border-white/20 bg-[#07163B] shadow-2xl aspect-[4/3] flex flex-col justify-between p-4">
                  <img
                    key={activePlan.imagePath}
                    src={activePlan.imagePath}
                    alt={activePlan.imageAlt}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#061436]/85 via-transparent to-[#061436]/40"
                  />

                  <div className="relative flex items-center justify-between gap-2">
                    <Link
                      to="/ai-policy"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#081C4A]/80 hover:bg-[#081C4A] backdrop-blur-md border border-white/25 text-[11px] font-semibold text-sky-100 transition-colors"
                    >
                      <FileText size={12} />
                      <span>ร่าง WI-PI-AI-001</span>
                    </Link>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-300/35 text-[11px] font-semibold text-emerald-100">
                      Zero Data Training
                    </span>
                  </div>

                  <div className="relative rounded-2xl bg-[#081C4A]/75 backdrop-blur-md border border-white/15 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">{activePlan.visualCaption}</span>
                    <span className="text-[11px] text-sky-200 font-semibold tabular-nums">
                      CoE ≥ 70/100
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Overlapping 3 Executive KPI Cards */}
        <section
          aria-label="ตัวเลขสำคัญของโครงการ"
          className="max-w-6xl mx-auto px-4 sm:px-6 -mt-10 sm:-mt-12 relative z-10"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5">
              <p className="text-xs font-semibold text-slate-500">
                ความครอบคลุม ({activePlan.code})
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums mt-1.5 leading-snug">
                {activePlan.kpiCoverageValue}
              </p>
              <p className="text-xs text-slate-600 mt-1.5">{activePlan.kpiCoverageDesc}</p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5">
              <p className="text-xs font-semibold text-slate-500">
                เพดานงบรวมปี 2027 ({activePlan.code})
              </p>
              <p className="text-3xl font-extrabold text-blue-700 tabular-nums mt-1.5">
                {activePlan.kpiBudgetValue}{' '}
                <span className="text-base font-bold text-slate-700">บาท/เดือน</span>
              </p>
              <p className="text-xs text-slate-600 mt-1.5">{activePlan.kpiBudgetDesc}</p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5">
              <p className="text-xs font-semibold text-slate-500">ผลตอบแทนเวลาทำงานที่คาดหวัง</p>
              <p className="text-3xl font-extrabold text-emerald-700 tabular-nums mt-1.5">
                {activePlan.roiRange}
              </p>
              <p className="text-xs text-slate-600 mt-1.5">{activePlan.roiDesc}</p>
            </div>
          </div>
        </section>

        {/* 1.5 EXECUTIVE PRESENTATION VIDEO (TOP SECTION FOR QUICK VIEW) */}
        <section id="video" className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-14 scroll-mt-20">
          <SectionHeading
            title="วิดีโอนำเสนอโครงการฉบับเต็ม (2 นาที 42 วิ)"
            subtitle="มีเสียงบรรยายไทยและซับไตเติล สรุปภาพรวมโครงการ 3 แผน, แนวทาง WI-PI-AI-001, การ Monitor 2 ระบบ ถึงปิดรอบบิลสิ้นเดือน"
            pill="ดูจบใน 3 นาที"
          />
          <div className="rounded-2xl bg-[#071942] border border-blue-900/40 shadow-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#081C4A] to-[#113C9E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-white min-w-0">
                <span className="w-8 h-8 rounded-lg bg-sky-400/20 border border-sky-300/35 text-sky-200 flex items-center justify-center shrink-0">
                  <PlayCircle size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold truncate">
                    AI Enterprise Hub 2027 · RE&amp;LO (Full HD 1080p)
                  </p>
                  <p className="text-[11px] text-sky-200/90">
                    เสียงบรรยายไทย (Gemini Leda) · เปิดฟังได้ทั้งบนคอมพิวเตอร์และมือถือ
                  </p>
                </div>
              </div>
              <a
                href="/assets/ai-proposal-2027/ai-governance-demo.mp4"
                download="ai-enterprise-hub-2027-demo.mp4"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors shrink-0 print:hidden"
              >
                <Download size={14} />
                <span>ดาวน์โหลด MP4 (10.4 MB)</span>
              </a>
            </div>
            <div className="bg-black aspect-video w-full">
              <video
                controls
                playsInline
                preload="metadata"
                poster="/assets/ai-proposal-2027/ai-governance-demo-poster.jpg"
                className="w-full h-full object-contain"
              >
                <source src="/assets/ai-proposal-2027/ai-governance-demo.mp4" type="video/mp4" />
                เบราว์เซอร์ของคุณไม่รองรับการเล่นวิดีโอ HTML5 สามารถดาวน์โหลดไฟล์ MP4 ด้านบนเพื่อเปิดดูได้ครับ
              </video>
            </div>
            <div className="px-5 py-2.5 bg-amber-50 border-t border-amber-200 text-xs text-amber-900">
              <strong>หมายเหตุ:</strong> วิดีโอเน้นนำเสนอภาพรวมระบบและแนวทางกำกับดูแล สำหรับตัวเลขเริ่มต้นล่าสุดปรับเป็น{' '}
              <strong>4 บัญชี (9,475 บ./ด. · 113,700 บ./ปี = 25.2% ของเพดาน):</strong> ChatGPT Pro 1 (DIT: 3,350 บ./ด.) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2: 6,125 บ./ด.) ครับ
            </div>
          </div>
        </section>

        {/* 2. STRATEGIC COMPARISON TABS */}
        <section id="comparison" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-20">
          <SectionHeading
            title={`บทเปรียบเทียบเชิงกลยุทธ์ (${activePlan.code})`}
            subtitle="เทียบแนวทางเรากับโครงการ GLH, เปรียบเทียบ Claude Team กับ ChatGPT Business และคำตอบว่าทำไม 1 Premium จึงใช้ 5 Standard แทนไม่ได้"
            pill="คำตอบสำหรับฝ่ายจัดการ"
            rightSlot={<PlanSwitcherPills planId={planId} onSelectPlan={selectPlan} />}
          />
          <ProposalComparisonTabs planId={planId} />
        </section>

        {/* 3. INTERACTIVE BUDGET & 20-SEAT SIMULATOR */}
        <section id="budget" className="bg-[#F3F8FF] border-y border-blue-100/80 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <ProposalBudgetSimulator key={planId} planId={planId} onSelectPlan={selectPlan} />
          </div>
        </section>

        {/* 4. RE&LO GROUP HEADCOUNT + INITIAL 3 SEATS + 11 CORE DEPARTMENTS */}
        <section id="departments" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-20 space-y-10">
          <div>
            <SectionHeading
              title={`ภาพรวมกำลังคนกลุ่ม RE&LO (${RELO_TOTAL_HEADCOUNT} คน) & การเปิดใช้ระยะแรก`}
              subtitle="อ้างอิงตารางกำลังคนล่าสุดจาก HR แยกกลุ่มระดับสำนักงาน (Lv.1–6) กับหน้างาน/ช่าง (Lv.7–9) พร้อมแผนเปิดใช้งานจริง 4 บัญชีแรกบนเพดาน 20 License"
              pill="Pilot Pool ทั้งกลุ่ม"
              rightSlot={<PlanSwitcherPills planId={planId} onSelectPlan={selectPlan} />}
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* RE&LO Headcount Table */}
              <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    จำนวนพนักงานแยกกลุ่มธุรกิจ (ตาราง HR ล่าสุด)
                  </h3>
                  <span className="text-xs font-bold text-blue-700 tabular-nums">
                    Office {RELO_TOTAL_OFFICE} · หน้างาน {RELO_TOTAL_FIELD}
                  </span>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50/70 text-slate-600 border-b border-slate-200">
                        <th className="py-2 px-4 font-bold">BU / กลุ่มงาน</th>
                        <th className="py-2 px-3 font-bold text-right">รวม</th>
                        <th className="py-2 px-3 font-bold text-right text-blue-700">Lv.1–6 (Office)</th>
                        <th className="py-2 px-3 font-bold text-right text-slate-500">Lv.7–9 (หน้างาน)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {RELO_HEADCOUNT_GROUPS.map((g) => (
                        <tr key={g.key} className="hover:bg-blue-50/30">
                          <td className="py-2.5 px-4 font-medium text-slate-800">{g.label}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">{g.total}</td>
                          <td className="py-2.5 px-3 text-right font-semibold text-blue-700 tabular-nums">{g.officeLv1to6}</td>
                          <td className="py-2.5 px-3 text-right text-slate-500 tabular-nums">{g.fieldLv7to9}</td>
                        </tr>
                      ))}
                      <tr className="bg-blue-50/60 font-bold text-slate-900 border-t border-blue-200">
                        <td className="py-2.5 px-4">รวมกลุ่ม RE&amp;LO (ตามตาราง HR)</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{RELO_TOTAL_HEADCOUNT}</td>
                        <td className="py-2.5 px-3 text-right text-blue-800 tabular-nums">{RELO_TOTAL_OFFICE}</td>
                        <td className="py-2.5 px-3 text-right text-slate-600 tabular-nums">{RELO_TOTAL_FIELD}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                  *หมายเหตุข้อมูล HR: Residential ในตารางรวมได้ 74 คน (อยู่ระหว่างยืนยันกับตัวเลข 77), Others ยังไม่รวม Other_Maiton 22 คน และ Marine Logistics Back Office อีก ~80 คน (รอยืนยันการนับซ้ำกับ Corporate LO&amp;RE)
                </p>
              </div>

              {/* Initial Launch 4 Seats Card */}
              <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#081C4A] to-[#1542AA] text-white p-5 sm:p-6 shadow-md flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[11px] font-bold">
                      เริ่มใช้จริงระยะแรก
                    </span>
                    <span className="text-xs font-semibold text-sky-200 tabular-nums">
                      4 / 20 ที่นั่ง (25.2% ของเพดาน)
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold tracking-tight">
                    เปิดจริง 4 License · 9,475 บ./เดือน
                  </h3>
                  <p className="text-xs text-blue-100/90 leading-relaxed">
                    ChatGPT Pro 1 (ยังไม่เปิด Team) + Claude Team 3 License รวมทั้งปี <strong>113,700 บาท</strong> (ต่ำกว่าเพดานแผน B 74.8%)
                  </p>

                  <div className="divide-y divide-white/12 rounded-xl bg-white/8 border border-white/15 overflow-hidden">
                    {INITIAL_LAUNCH_BREAKDOWN.map((row) => (
                      <div key={row.vendor} className="px-3.5 py-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-bold text-white">{row.vendor}</p>
                          <p className="text-[11px] text-sky-200 mt-0.5">{row.unit}</p>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <p className="font-bold text-white">{row.monthlyThb.toLocaleString('th-TH')} บ./ด.</p>
                          <p className="text-[11px] text-blue-100">{row.annualThb.toLocaleString('th-TH')} บ./ปี</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/20 space-y-1 text-xs tabular-nums">
                  <div className="flex items-baseline justify-between">
                    <span className="text-sky-200">รวม 4 บัญชี (วางบิลรายเดือน)</span>
                    <span className="text-base font-extrabold text-white">9,475 บ./เดือน</span>
                  </div>
                  <div className="flex items-baseline justify-between text-[11px] text-blue-100">
                    <span>รวมตลอดปี 2027 (12 เดือน)</span>
                    <span className="font-bold text-emerald-200">113,700 บ./ปี (-337,800 บ. จากเพดาน)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <SectionHeading
              title="ตัวอย่างการจัดสรรในกลุ่ม Corporate LO&RE + PO (11 ฝ่ายงาน)"
              subtitle="รายละเอียดลักษณะงานเดิมและเป้าหมายเวลาที่ลดได้ต่อฝ่าย (ปรับ DIT เป็น 1 ที่นั่ง Premium แล้ว รวม 19 ที่นั่งตัวอย่าง บนกรอบเพดาน 20 License)"
            />
            <ProposalDepartmentExplorer planId={planId} />
          </div>
        </section>

        {/* 5. GOVERNANCE: 4-STAGE LIFECYCLE + 3 TRUST PILLARS + 3Ts + TRIAL EXIT RULES */}
        <section id="governance" className="bg-[#F3F8FF] border-y border-blue-100/80 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
            <div id="monitor" className="scroll-mt-20">
              <SectionHeading
                title="แนวทางการบริหารและ Monitor 2 ระบบ"
                subtitle="แยกการควบคุมชัดเจนระหว่างระบบของเรา (AI Enterprise Hub) และหลังบ้านผู้ให้บริการ (Claude Team / ChatGPT Business Admin Console)"
                pill="ตัวอย่างการทำงานจริง"
              />
              <ProposalMonitorWalkthrough />
            </div>

            <div id="lifecycle" className="scroll-mt-20">
              <SectionHeading
                title="เส้นทาง 4 ขั้นตอน"
                subtitle="ตั้งแต่พนักงานยื่นคำขอจนถึงการทบทวนผลรายเดือน เพื่อดูว่าควรต่ออายุหรือหมุนเวียนสิทธิ์ให้ทีมอื่น"
              />
              <ProposalLifecycleInteractive />
            </div>

            <div id="trust" className="scroll-mt-20">
              <SectionHeading
                title="3 หลักที่ทำให้ไว้วางใจได้"
                subtitle="กติกาหลักที่ออกแบบมาเพื่อป้องกันข้อมูลรั่วไหล คุมค่าใช้จ่าย และพิสูจน์ผลลัพธ์ได้จริง"
              />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {TRUST_PILLARS.map((pillar) => {
                  const Icon = TRUST_ICONS[pillar.id];
                  return (
                    <div
                      key={pillar.id}
                      className="rounded-2xl bg-white border border-slate-200/80 border-t-4 border-t-blue-700 p-6 shadow-xs space-y-4"
                    >
                      <span className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                        <Icon size={22} />
                      </span>
                      <h3 className="text-lg font-bold text-slate-900">{pillar.title}</h3>
                      <ul className="space-y-2.5">
                        {pillar.points.map((pt) => (
                          <li
                            key={pt}
                            className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed"
                          >
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>

              {/* Concise 3Ts & Transform Me / Transform Us Strip */}
              <div className="mt-5 rounded-2xl bg-white border border-blue-200/80 p-5 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      ค่านิยมองค์กรในการขับเคลื่อน AI
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      Transform Me · Transform Us · 3Ts
                    </h3>
                  </div>
                  <p className="text-xs text-slate-600 text-pretty">
                    ฝึกใช้ AI ยกระดับงานตนเอง (Transform Me) แล้วนำ Use Case จริงมาแบ่งปันข้ามฝ่ายงาน (Transform Us)
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="px-4 py-3 rounded-xl bg-blue-50/80 border border-blue-100 text-xs text-slate-700 leading-relaxed">
                    <strong className="block text-blue-800 mb-0.5">Trust</strong>
                    ปลอดภัย ไม่นำข้อมูลองค์กรไปเทรนโมเดล
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-sky-50/80 border border-sky-100 text-xs text-slate-700 leading-relaxed">
                    <strong className="block text-sky-800 mb-0.5">Transparency</strong>
                    ตรวจสอบสิทธิ์และเวลาที่ลดได้จริงจาก Worklog
                  </div>
                  <div className="px-4 py-3 rounded-xl bg-indigo-50/80 border border-indigo-100 text-xs text-slate-700 leading-relaxed">
                    <strong className="block text-indigo-800 mb-0.5">Transformation</strong>
                    ยกระดับกระบวนการทำงานร่วมกันทั้งองค์กร
                  </div>
                </div>
              </div>
            </div>

            <div>
              <SectionHeading
                title="ครบช่วงทดลอง ตัดสินใจอย่างไร"
                pill="กติกาควบคุมสิทธิ์"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-[#1648D0] text-white p-6 sm:p-7 shadow-md shadow-blue-900/15 flex items-start gap-4">
                  <span className="w-10 h-10 rounded-full bg-white text-[#1648D0] flex items-center justify-center shrink-0">
                    <Check size={20} strokeWidth={3} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold">ต่ออายุ / ขยายผล</h3>
                    <p className="text-sm text-blue-100 mt-1 leading-relaxed">
                      เมื่อมีประวัติใช้งานจริงสม่ำเสมอทุกเดือน และรายงานเวลาที่ประหยัดได้จริงตามเป้าหมายที่เสนอไว้
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 shadow-xs flex items-start gap-4">
                  <span className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                    <X size={20} strokeWidth={2.5} />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">คืนสิทธิ์ให้ผู้รอ</h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      เมื่อไม่ผ่านเกณฑ์ที่กำหนด หรือเปิดบัญชีเกิน 30 วันแล้วเดือนล่าสุดไม่มีการใช้งานเลย ระบบจะส่งคืนคิวทันที
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. 2027 ROLLOUT ROADMAP (VISUAL TIMELINE) */}
        <section id="roadmap" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-20">
          <div>
            <SectionHeading
              title="แผนการขับเคลื่อนตลอดปี 2027"
              subtitle="วางเส้นทาง 3 ช่วง พร้อมจุดทบทวนผลตอบแทนกลางปี เพื่อคุมงบประมาณก่อนขยายผล"
            />

            <div className="hidden md:block mb-8 rounded-2xl bg-white border border-blue-200/80 p-5 shadow-xs">
              <div className="grid grid-cols-12 gap-2 text-[11px] font-semibold text-slate-500 mb-3">
                <div className="col-span-3 text-blue-700">Q1 (ม.ค. – มี.ค.)</div>
                <div className="col-span-6 text-sky-700 text-center">Q2 – Q3 (เม.ย. – ก.ย.)</div>
                <div className="col-span-3 text-indigo-700 text-right">Q4 (ต.ค. – ธ.ค.)</div>
              </div>

              <div className="relative grid grid-cols-12 gap-2 items-center">
                <div className="col-span-3 h-3 rounded-l-full bg-blue-700 relative">
                  <span className="absolute -top-1.5 left-0 w-6 h-6 rounded-full bg-blue-700 text-white text-[10px] font-bold flex items-center justify-center ring-4 ring-white">
                    1
                  </span>
                </div>
                <div className="col-span-6 h-3 bg-sky-500 relative">
                  <span className="absolute -top-1.5 left-0 w-6 h-6 rounded-full bg-sky-500 text-white text-[10px] font-bold flex items-center justify-center ring-4 ring-white">
                    2
                  </span>
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold whitespace-nowrap shadow-xs">
                    Mid-Year ROI Gate
                  </span>
                </div>
                <div className="col-span-3 h-3 rounded-r-full bg-indigo-600 relative">
                  <span className="absolute -top-1.5 left-0 w-6 h-6 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center ring-4 ring-white">
                    3
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2 mt-3 text-xs text-slate-600">
                <div className="col-span-3 font-medium">สื่อสาร WI-PI-AI-001 &amp; เปิด 4 บัญชีแรก</div>
                <div className="col-span-6 text-center font-medium">
                  วัดผลรายเดือน · หมุนเวียนสิทธิ์ · ทบทวนขยายเป็น 35 ที่นั่ง
                </div>
                <div className="col-span-3 text-right font-medium">สรุปผลทั้งปี &amp; วางแผนปี 2028</div>
              </div>
            </div>

            <div className="relative pl-6 md:pl-0 border-l-2 border-blue-200 md:border-l-0 grid grid-cols-1 md:grid-cols-3 gap-5">
              {ROADMAP_2027.map((rm, idx) => (
                <div
                  key={rm.phase}
                  className="relative rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <span
                    aria-hidden="true"
                    className="md:hidden absolute -left-[31px] top-6 w-4 h-4 rounded-full bg-blue-700 border-2 border-white"
                  />
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                        <Calendar size={14} />
                        {rm.phase}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-semibold whitespace-nowrap">
                        เฟส {idx + 1} · {rm.status}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mt-3 text-balance">{rm.title}</h3>
                    <ul className="mt-4 space-y-2.5">
                      {rm.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-slate-600 leading-relaxed text-pretty"
                        >
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. EXECUTIVE APPROVAL & CLOSING BANNER */}
        <section id="approval" className="bg-[#F3F8FF] border-t border-blue-100/80 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <SectionHeading
              title={`ประเด็นที่ขอรับการอนุมัติจากฝ่ายจัดการ (${activePlan.code})`}
              subtitle="4 ข้อตัดสินใจหลักเพื่อเปิดใช้งานโครงการ AI Enterprise Hub ในไตรมาส 1 ปี 2027"
              rightSlot={<PlanSwitcherPills planId={planId} onSelectPlan={selectPlan} />}
            />
            <ProposalDecisionSection planId={planId} />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex flex-wrap items-center gap-2">
            <span>ผู้เสนอ: ทีม Process Improvement</span>
            <span>·</span>
            <Link to="/ai-policy" className="text-blue-700 hover:underline font-semibold">
              เปิดอ่าน (ร่าง) ระเบียบปฏิบัติ WI-PI-AI-001
            </Link>
          </span>
          <span>{activePlan.footerPricingNote}</span>
        </div>
      </footer>
    </div>
  );
}
