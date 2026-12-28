import { useState } from 'react';
import { CheckCircle2, ExternalLink, Layers, Scale, ShieldAlert, Zap } from 'lucide-react';
import {
  CLAUDE_VS_CHATGPT_ROWS,
  PREMIUM_VS_FIVE_STANDARD,
  PROPOSAL_CONSTANTS,
  PROPOSAL_PLANS,
  type ProposalPlanId,
} from './aiProposalData';

type ComparisonTabId = 'glh' | 'chatgpt' | 'premium';

const TABS: Array<{ id: ComparisonTabId; label: string; sub: string; Icon: typeof Scale }> = [
  {
    id: 'glh',
    label: 'เทียบแนวทางกับ GLH',
    sub: 'ทิศทางเดียวกันแต่คุ้มกว่า',
    Icon: Scale,
  },
  {
    id: 'chatgpt',
    label: 'Claude vs ChatGPT',
    sub: 'ทำไมเลือก Claude Team',
    Icon: Layers,
  },
  {
    id: 'premium',
    label: '1 Premium vs 5 Standard',
    sub: 'ต่างจากการซื้อแยกอย่างไร',
    Icon: Zap,
  },
];

export default function ProposalComparisonTabs({ planId }: { planId: ProposalPlanId }) {
  const [activeTab, setActiveTab] = useState<ComparisonTabId>('glh');
  const plan = PROPOSAL_PLANS[planId];
  const isDualVendor = planId === 'b' || planId === 'c';

  return (
    <div className="space-y-6">
      {/* 3 Interactive Tabs */}
      <div
        role="tablist"
        aria-label="หัวข้อเปรียบเทียบเชิงกลยุทธ์"
        className="grid grid-cols-1 md:grid-cols-3 gap-3"
      >
        {TABS.map((t) => {
          const active = activeTab === t.id;
          const Icon = t.Icon;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`text-left px-4 py-3.5 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer ${
                active
                  ? 'bg-[#0B245B] text-white border-[#0B245B] shadow-md shadow-blue-900/15'
                  : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40'
              }`}
            >
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  active ? 'bg-white/15 text-sky-300' : 'bg-blue-50 text-blue-700'
                }`}
              >
                <Icon size={19} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{t.label}</p>
                <p
                  className={`text-xs truncate ${
                    active ? 'text-blue-200' : 'text-slate-500'
                  }`}
                >
                  {t.id === 'chatgpt' && isDualVendor ? 'จุดเด่นแต่ละค่ายเพื่อเลือกใช้' : t.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Tab Panel 1: Corporate RE&LO vs GLH */}
      {activeTab === 'glh' && (
        <div role="tabpanel" className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {plan.glhSummaryCards.map((card) => {
              const borderClass =
                card.accent === 'emerald'
                  ? 'border-t-emerald-600'
                  : card.accent === 'sky'
                    ? 'border-t-sky-500'
                    : 'border-t-blue-700';
              const valueClass =
                card.accent === 'emerald'
                  ? 'text-emerald-700'
                  : card.accent === 'sky'
                    ? 'text-blue-700'
                    : 'text-slate-900';
              return (
                <div
                  key={card.label}
                  className={`rounded-2xl bg-white border border-slate-200 p-5 shadow-xs border-t-4 ${borderClass}`}
                >
                  <p className="text-xs font-semibold text-slate-500">{card.label}</p>
                  <p className={`text-xl font-extrabold mt-1 tabular-nums ${valueClass}`}>
                    {card.value}
                  </p>
                  <p className="text-xs text-slate-600 mt-1 text-pretty">{card.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Mobile stacked cards (<md) */}
          <div className="md:hidden space-y-3">
            {plan.glhComparisonRows.map((row) => (
              <div key={row.topic} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                <h4 className="text-sm font-bold text-slate-900">{row.topic}</h4>
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-bold text-slate-700 block mb-0.5">โครงการ GLH:</span>
                  {row.glh}
                </div>
                <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-xs text-slate-800">
                  <span className="font-bold text-blue-800 block mb-0.5">
                    {plan.code} ({plan.shortTitle}):
                  </span>
                  {row.ours}
                </div>
                <div className="flex items-start gap-1.5 text-xs font-medium text-emerald-800 pt-0.5">
                  <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{row.advantage}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop comparison table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#0B245B] text-white text-xs">
                  <th className="p-3.5 font-semibold min-w-[160px]">ประเด็นเปรียบเทียบ</th>
                  <th className="p-3.5 font-semibold min-w-[220px]">โครงการ GLH (ที่ขอไปแล้ว)</th>
                  <th className="p-3.5 font-semibold min-w-[260px] text-sky-200">
                    {plan.code} · {plan.shortTitle}
                  </th>
                  <th className="p-3.5 font-semibold min-w-[200px] text-emerald-300">
                    จุดที่เราได้เปรียบ / ข้อสังเกต
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {plan.glhComparisonRows.map((row) => (
                  <tr key={row.topic} className="hover:bg-blue-50/35">
                    <td className="p-3.5 font-bold text-slate-900 align-top">{row.topic}</td>
                    <td className="p-3.5 text-slate-600 align-top text-pretty">{row.glh}</td>
                    <td className="p-3.5 text-slate-800 font-medium align-top bg-blue-50/40 text-pretty">
                      {row.ours}
                    </td>
                    <td className="p-3.5 text-emerald-800 font-medium align-top text-pretty">
                      <span className="inline-flex items-start gap-1.5">
                        <CheckCircle2 size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                        <span>{row.advantage}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Panel 2: Claude Team vs ChatGPT Business */}
      {activeTab === 'chatgpt' && (
        <div role="tabpanel" className="space-y-5">
          {/* Mobile stacked cards (<md) */}
          <div className="md:hidden space-y-3">
            {CLAUDE_VS_CHATGPT_ROWS.map((row) => (
              <div key={row.topic} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-2.5">
                <h4 className="text-sm font-bold text-slate-900">{row.topic}</h4>
                <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3 text-xs text-slate-800">
                  <span className="font-bold text-blue-800 block mb-0.5">
                    {isDualVendor ? 'Claude Team:' : 'Claude Team (ที่เสนอใช้เป็นหลัก):'}
                  </span>
                  {row.claude}
                </div>
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  <span className="font-bold text-slate-700 block mb-0.5">ChatGPT Business / Team:</span>
                  {row.chatgpt}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop comparison table (md+) */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[#0B245B] text-white text-xs">
                  <th className="p-3.5 font-semibold min-w-[180px]">หัวข้อเปรียบเทียบ</th>
                  <th className="p-3.5 font-semibold min-w-[260px] text-sky-200">
                    {isDualVendor ? 'Claude Team (Anthropic)' : 'Claude Team (ที่เสนอใช้เป็นหลัก)'}
                  </th>
                  <th className="p-3.5 font-semibold min-w-[260px]">
                    ChatGPT Business / Team (OpenAI)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {CLAUDE_VS_CHATGPT_ROWS.map((row) => (
                  <tr key={row.topic} className="hover:bg-blue-50/35">
                    <td className="p-3.5 font-bold text-slate-900 align-top">{row.topic}</td>
                    <td className="p-3.5 text-slate-800 font-medium align-top bg-blue-50/40 text-pretty">
                      {row.claude}
                    </td>
                    <td className="p-3.5 text-slate-600 align-top text-pretty">{row.chatgpt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl bg-white border border-blue-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 size={20} className="text-blue-700 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-slate-700 leading-relaxed text-pretty">
                <strong className="text-slate-900">สรุปเชิงกลยุทธ์ ({plan.code}):</strong>{' '}
                {planId === 'a'
                  ? 'งานหลักของ 11 ฝ่ายงาน Corporate RE&LO เน้นความแม่นยำของตัวเลข เอกสารไทย-อังกฤษขนาดยาว และการเขียนโค้ด ซึ่ง Claude Team ทำได้ดีกว่าและคุมงบได้ชัด ส่วนพนักงานทั่วไปทั้ง 199 คนยังใช้ ChatGPT / Gemini / DeepSeek ผ่านหน้า AI Chat ของบริษัทได้ควบคู่กัน'
                  : planId === 'b'
                    ? 'งานเอกสารยาว/การเงิน/โค้ดเด่นที่ Claude Team ส่วนงานสร้างภาพ/เสียง/ค้นหาเว็บเด่นที่ ChatGPT Team — แผน B จึงเปิดให้แต่ละฝ่ายเลือกค่ายที่ถนัดได้อิสระ พร้อมมีหน้า AI Chat (OpenRouter งบประหยัด $50–$100/ด.) ติดโมเดลคุ้มค่าอย่าง Gemini Flash Lite, DeepSeek, GLM, MiniMax ให้พนักงานทั่วไปใช้ควบคู่กัน'
                    : 'แผน C เปิดให้แต่ละฝ่ายเลือก Claude Team หรือ ChatGPT Team ได้อิสระเฉพาะผู้ที่ผ่านเกณฑ์ CoE (ตัดงบ Web UI กลางออก) เพื่อให้ทุกบาทถูกใช้กับงานระดับทีมที่มี AI JD ชัดเจนและวัดผลได้จาก Daily Worklog'}
              </div>
            </div>
            {plan.defaults.openRouterMonthlyUsd > 0 && (
              <a
                href={PROPOSAL_CONSTANTS.aiChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
              >
                <span>เปิดดูหน้า AI Chat กลาง</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Tab Panel 3: Why 1 Premium Seat != 5 Standard Seats */}
      {activeTab === 'premium' && (
        <div role="tabpanel" className="space-y-5">
          <div className="rounded-2xl bg-[#0B245B] text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-sky-300">
                ตอบคำถาม: $100 ของ Premium เท่ากับ $20 × 5 ของ Standard หรือไม่?
              </span>
              <h3 className="text-lg sm:text-xl font-bold mt-1">
                ราคาต่อเดือนเท่ากัน แต่ใช้แทนกันไม่ได้ทั้งในแง่งานเทคนิคและกติกาองค์กร
              </h3>
            </div>
            <span className="px-3.5 py-1.5 rounded-full bg-white/15 border border-white/25 text-xs font-bold whitespace-nowrap self-start sm:self-center">
              จำกัด Premium เพียง 3 จาก 20 ที่นั่ง
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PREMIUM_VS_FIVE_STANDARD.map((item) => (
              <div
                key={item.no}
                className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex items-start gap-3.5"
              >
                <span className="w-8 h-8 rounded-xl bg-blue-700 text-white text-sm font-extrabold flex items-center justify-center shrink-0">
                  {item.no}
                </span>
                <div>
                  <h4 className="text-base font-bold text-slate-900">{item.title}</h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed text-pretty">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4 flex items-start gap-3 text-xs sm:text-sm text-amber-900">
            <ShieldAlert size={18} className="text-amber-600 shrink-0 mt-0.5" />
            <span className="leading-relaxed text-pretty">
              <strong>แนวทางคุมต้นทุนของเรา:</strong> ฝ่ายจัดการจะไม่ซื้อ Premium ให้ทุกคนเหมือนโมเดลเดิมของ GLH แต่จำกัดเพดาน Premium ไว้เพียง 5 ที่นั่ง (เริ่มเปิดจริง 2 ที่นั่งสำหรับ DIT และ IMP){' '}
              {isDualVendor
                ? 'ส่วนอีก 15 ที่นั่งเลือกใช้แพ็กเกจ Standard ($25 รายเดือน / $20 รายปี) ของค่ายที่ถนัด (Claude Standard หรือ ChatGPT Business Standard)'
                : 'ส่วนอีก 15 ที่นั่งใช้ Standard ($25 รายเดือน / $20 รายปี) ทั้งหมด'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
