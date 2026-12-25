import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, FileText, Printer, ShieldCheck } from 'lucide-react';
import { PROPOSAL_PLANS, type ProposalPlanId } from './aiProposalData';

export default function ProposalDecisionSection({ planId }: { planId: ProposalPlanId }) {
  const [copied, setCopied] = useState(false);
  const plan = PROPOSAL_PLANS[planId];

  const handleCopyReply = async () => {
    try {
      await navigator.clipboard.writeText(plan.emailApprovalReplyText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback if clipboard API is blocked
      const area = document.createElement('textarea');
      area.value = plan.emailApprovalReplyText;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div className="space-y-8">
      {/* 4 Approval Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {plan.approvalItems.map((item) => (
          <div
            key={item.no}
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex items-start gap-4"
          >
            <span className="w-9 h-9 rounded-xl bg-blue-700 text-white text-sm font-extrabold flex items-center justify-center shrink-0">
              {item.no}
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{item.detail}</p>
              {item.no === 1 && (
                <Link
                  to="/ai-policy"
                  className="inline-flex items-center gap-1.5 mt-2.5 text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                >
                  <FileText size={13} />
                  <span>เปิดอ่าน (ร่าง) Policy WI-PI-AI-001 ฉบับเต็ม</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Closing Executive Action Banner with Studio Background Asset */}
      <div className="relative rounded-3xl overflow-hidden bg-[#091E4D] text-white shadow-xl">
        <img
          src="/assets/ai-proposal-2027/closing-visual.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#081A45]/95 via-[#0B245B]/85 to-[#0B245B]/45"
        />

        <div className="relative p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-sky-200 text-xs font-semibold">
              <ShieldCheck size={14} />
              {plan.code} · พร้อมเปิดใช้งานจริงในไตรมาส 1 ปี 2027
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
              สรุปการตัดสินใจสำหรับฝ่ายจัดการ ({plan.code})
            </h3>
            <p className="text-sm text-blue-100 leading-relaxed">{plan.closingSummaryText}</p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => void handleCopyReply()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white text-[#091E4D] hover:bg-sky-50 font-bold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={17} className="text-emerald-600" />
                  คัดลอกข้อความอนุมัติ ({plan.code}) แล้ว
                </>
              ) : (
                <>
                  <Copy size={17} />
                  คัดลอกข้อความอนุมัติ ({plan.code})
                </>
              )}
            </button>

            <div className="flex flex-wrap gap-2.5">
              <Link
                to="/ai-policy"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-semibold whitespace-nowrap transition-all"
              >
                <FileText size={15} />
                อ่านร่าง Policy
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white text-xs font-semibold whitespace-nowrap transition-all cursor-pointer"
              >
                <Printer size={15} />
                บันทึกเป็น PDF
              </button>
              <Link
                to="/ai-enterprise"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-300/40 text-sky-100 text-xs font-semibold whitespace-nowrap transition-all"
              >
                <ExternalLink size={15} />
                เปิดระบบจริง
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
