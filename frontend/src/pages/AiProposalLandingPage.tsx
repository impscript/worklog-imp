import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  Calendar,
  Check,
  Coins,
  ExternalLink,
  Printer,
  Search,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import ProposalBudgetSimulator from '../components/ai-proposal/ProposalBudgetSimulator';
import ProposalComparisonTabs from '../components/ai-proposal/ProposalComparisonTabs';
import ProposalDecisionSection from '../components/ai-proposal/ProposalDecisionSection';
import ProposalDepartmentExplorer from '../components/ai-proposal/ProposalDepartmentExplorer';
import ProposalLifecycleInteractive from '../components/ai-proposal/ProposalLifecycleInteractive';
import {
  PROPOSAL_CONSTANTS,
  ROADMAP_2027,
  TRUST_PILLARS,
} from '../components/ai-proposal/aiProposalData';

const NAV_LINKS = [
  { href: '#comparison', label: 'เปรียบเทียบ' },
  { href: '#budget', label: 'งบ & ROI' },
  { href: '#departments', label: '11 ฝ่ายงาน' },
  { href: '#governance', label: 'กติกาควบคุม' },
  { href: '#approval', label: 'ขออนุมัติ' },
] as const;

const TRUST_ICONS = {
  safety: Shield,
  value: Coins,
  provable: Search,
} as const;

function SectionHeading({
  title,
  subtitle,
  pill,
}: {
  title: string;
  subtitle?: string;
  pill?: string;
}) {
  return (
    <div className="mb-8">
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
  );
}

export default function AiProposalLandingPage() {
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'ข้อเสนอโครงการ AI Enterprise Hub ปี 2027';
    return () => {
      document.title = prevTitle;
    };
  }, []);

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
        {/* 1. HERO BANNER */}
        <section className="relative bg-gradient-to-br from-[#081C4A] via-[#0F317E] to-[#1A50CE] text-white overflow-hidden">
          {/* Curved bottom wave */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1 left-0 right-0 h-12 sm:h-16 bg-white rounded-t-[2.5rem] sm:rounded-t-[4rem]"
          />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-24 sm:pt-16 sm:pb-28 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3.5 py-1 rounded-full border border-white/30 bg-white/10 text-sky-100 text-xs font-semibold">
                    ขออนุมัติโครงการปี 2027
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-white text-[#0B245B] text-xs font-bold">
                    Claude Team
                  </span>
                  <span className="px-3.5 py-1 rounded-full bg-sky-400 text-[#081C4A] text-xs font-bold">
                    Pilot Pool 20 ที่นั่ง
                  </span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.18]">
                  แนวทางการใช้งาน AI ในองค์กร
                </h1>

                <p className="text-lg sm:text-2xl font-medium text-sky-200 tracking-wide">
                  ขอให้ง่าย &nbsp;·&nbsp; คุมได้ &nbsp;·&nbsp; วัดผลได้
                </p>

                <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl text-pretty">
                  รวมศูนย์การใช้งาน AI ของทั้ง {PROPOSAL_CONSTANTS.totalDepartments} ฝ่ายงาน Corporate RE&amp;LO ({PROPOSAL_CONSTANTS.baselineActualHeadcount} คน) ไว้ในระบบเดียว คุมงบประมาณรายปีชัดเจน และวัดเวลาที่ประหยัดได้จริงจาก Daily Worklog
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2 print:hidden">
                  <a
                    href="#comparison"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-[#0B245B] hover:bg-sky-50 text-sm font-bold shadow-md transition-all active:scale-[0.98]"
                  >
                    <span>ดูเปรียบเทียบและงบประมาณ</span>
                    <ArrowDown size={16} />
                  </a>
                  <a
                    href={PROPOSAL_CONSTANTS.aiChatUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold transition-all"
                  >
                    <span>ทดลอง AI Chat กลาง</span>
                    <ExternalLink size={15} />
                  </a>
                  <a
                    href="#approval"
                    className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/35 text-sky-100 text-sm font-semibold transition-all"
                  >
                    <span>ดู 4 ข้อขออนุมัติ</span>
                  </a>
                </div>
              </div>

              {/* Studio Architectural Glass Visual + Live Snapshot */}
              <div className="lg:col-span-5">
                <div className="relative rounded-3xl overflow-hidden border border-white/25 bg-[#091E4D] shadow-2xl p-6 sm:p-7 flex flex-col justify-between min-h-[300px]">
                  <img
                    src="/assets/ai-proposal-2027/closing-visual.jpg"
                    alt="ภาพประกอบสถาปัตยกรรมโครงการ AI Enterprise Hub"
                    className="absolute inset-0 w-full h-full object-cover opacity-80"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-[#081C4A]/70 via-[#0F317E]/45 to-transparent"
                  />

                  <div className="relative flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-sky-100">
                      WI-PI-AI-001 Governance
                    </span>
                    <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/35 text-[11px] font-bold text-emerald-100">
                      Zero Data Training
                    </span>
                  </div>

                  <div className="relative my-5 rounded-2xl bg-white/12 backdrop-blur-md border border-white/20 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs text-sky-100">
                      <span>ผังโควตา Pilot ปี 2027</span>
                      <span className="font-bold text-white tabular-nums">17 Std + 3 Prem</span>
                    </div>
                    <div className="grid grid-cols-10 gap-1.5" aria-hidden="true">
                      {Array.from({ length: 20 }, (_, idx) => (
                        <span
                          key={idx}
                          className={`h-2.5 rounded-full ${
                            idx < 17 ? 'bg-sky-300' : 'bg-white'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-blue-100/90 pt-1 border-t border-white/15">
                      <span>เกณฑ์ CoE ≥ 70/100</span>
                      <span>ตรวจสิทธิ์ว่าง &gt; 30 วัน</span>
                    </div>
                  </div>

                  <div className="relative flex items-center justify-between text-xs text-white/95 bg-[#081C4A]/75 backdrop-blur-md border border-white/15 rounded-xl px-4 py-2.5">
                    <span>ความพร้อมระบบพอร์ทัล</span>
                    <span className="font-bold text-sky-300">พร้อมเปิดใช้ Q1 2027</span>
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
            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5 border-t-4 border-t-blue-700">
              <p className="text-xs font-semibold text-slate-500">ความครอบคลุม (โมเดล 2 ชั้น)</p>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {PROPOSAL_CONSTANTS.baselineActualHeadcount} คน + {PROPOSAL_CONSTANTS.pilotTotalSeats} ที่นั่ง
              </p>
              <p className="text-xs text-slate-600 mt-1">
                AI Chat กลางครบทั้ง {PROPOSAL_CONSTANTS.totalDepartments} ฝ่าย + Claude Team (Std {PROPOSAL_CONSTANTS.pilotStandardSeats} / Prem {PROPOSAL_CONSTANTS.pilotPremiumSeats})
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5 border-t-4 border-t-sky-500">
              <p className="text-xs font-semibold text-slate-500">งบรวมปี 2027 (2 ชั้น)</p>
              <p className="text-3xl font-extrabold text-blue-700 tabular-nums mt-1">
                29,400 <span className="text-base font-bold text-slate-700">บาท/เดือน</span>
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Claude Team 22,400 บ. + AI Chat 7,000 บ. (ประหยัดกว่า GLH 48%)
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 shadow-md shadow-slate-900/5 border-t-4 border-t-emerald-600">
              <p className="text-xs font-semibold text-slate-500">ผลตอบแทนเวลาทำงานที่คาดหวัง</p>
              <p className="text-3xl font-extrabold text-emerald-700 tabular-nums mt-1">
                3.4x – 4.8x ROI
              </p>
              <p className="text-xs text-slate-600 mt-1">
                ลดเวลาซ้ำซ้อน ~{PROPOSAL_CONSTANTS.baselineWeeklyHoursSaved} ชม./สัปดาห์ (มูลค่า ~1.71 ลบ./ปี)
              </p>
            </div>
          </div>
        </section>

        {/* 2. STRATEGIC COMPARISON TABS (FIRST — ANSWERS GLH / CHATGPT / PREMIUM RIGHT AWAY) */}
        <section id="comparison" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-20">
          <SectionHeading
            title="บทเปรียบเทียบเชิงกลยุทธ์"
            subtitle="เทียบแนวทางเรากับโครงการ GLH, เปรียบเทียบ Claude Team กับ ChatGPT Business และคำตอบว่าทำไม 1 Premium จึงใช้ 5 Standard แทนไม่ได้"
            pill="คำตอบสำหรับฝ่ายจัดการ"
          />
          <ProposalComparisonTabs />
        </section>

        {/* 3. INTERACTIVE 2-TIER BUDGET & 20-SEAT SIMULATOR */}
        <section id="budget" className="bg-[#F3F8FF] border-y border-blue-100/80 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <ProposalBudgetSimulator />
          </div>
        </section>

        {/* 4. 11 TARGET DEPARTMENTS EXPLORER */}
        <section id="departments" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20 scroll-mt-20">
          <SectionHeading
            title="กลุ่มงานเป้าหมาย 11 ฝ่ายงาน (Corporate RE&LO · 199 คน)"
            subtitle="อ้างอิงโครงสร้าง Summary Manpower 2026 รวมรอบทดลองเดิมปี 2026 ที่หมดอายุแล้วเข้ามาในชุด 20 ที่นั่งนี้อย่างครบถ้วน"
          />
          <ProposalDepartmentExplorer />
        </section>

        {/* 5. GOVERNANCE: 4-STAGE LIFECYCLE + 3 TRUST PILLARS + 3Ts + TRIAL EXIT RULES */}
        <section id="governance" className="bg-[#F3F8FF] border-y border-blue-100/80 py-16 sm:py-20 scroll-mt-20">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16">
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

            {/* Visual 12-Month Track & Decision Gates (Desktop) */}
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
                <div className="col-span-3 font-medium">ประกาศ WI-PI-AI-001 &amp; เปิด 20 ที่นั่ง</div>
                <div className="col-span-6 text-center font-medium">
                  วัดผลรายเดือน · หมุนเวียนสิทธิ์ · ทบทวนขยายเป็น 35 ที่นั่ง
                </div>
                <div className="col-span-3 text-right font-medium">สรุปผลทั้งปี &amp; วางแผนปี 2028</div>
              </div>
            </div>

            {/* Phase Detail Cards (Vertical connected rail on mobile, 3 columns on desktop) */}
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
              title="ประเด็นที่ขอรับการอนุมัติจากฝ่ายจัดการ"
              subtitle="4 ข้อตัดสินใจหลักเพื่อเปิดใช้งานโครงการ AI Enterprise Hub ในไตรมาส 1 ปี 2027"
            />
            <ProposalDecisionSection />
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50 py-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
          <span>ผู้เสนอ: ทีม Process Improvement · อ้างอิงระเบียบปฏิบัติ WI-PI-AI-001</span>
          <span>ราคาอ้างอิง Anthropic Team Plan (35 บาท/ดอลลาร์ ไม่รวมภาษี)</span>
        </div>
      </footer>
    </div>
  );
}
