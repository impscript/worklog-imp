import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Download,
  KeyRound,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';

const MONITOR_STEPS = [
  {
    id: 'intake',
    step: 1,
    shortLabel: 'ยื่นขอ & ให้คะแนน',
    hubTitle: 'ยื่นคำขอ + คะแนน CoE (≥ 70/100)',
    hubSubtitle: 'คัดกรองก่อนจ่ายเงินจริง · ตัดรอบวันที่ 15',
    hubStatus: 'ผ่านเกณฑ์ 84/100',
    hubStatusClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    hubRows: [
      { label: 'หน่วยงานผู้ขอ', value: 'Accounting · PI · DIT' },
      { label: 'AI JD & เป้าหมาย', value: 'ระบุชัดเจน + หัวหน้าสายงานรับรอง' },
      { label: 'ผลประเมิน AI CoE', value: 'ผ่านทั้ง 3 คำขอ (เกณฑ์ ≥ 70)' },
      { label: 'คำขออื่นในคิว', value: 'รอคิวรอบวันที่ 15 (Waiting List)' },
    ],
    hubNote: 'ยังไม่มีการตัดบัตรใดๆ จนกว่าคำขอจะผ่านเกณฑ์ AI CoE',
    adminTitle: 'เตรียมโควตาที่นั่ง (ยังไม่เสียเงิน)',
    adminSubtitle: 'Claude Team / ChatGPT Business Admin',
    adminStatus: 'ล็อกสิทธิ์ซื้อเอง',
    adminStatusClass: 'bg-sky-50 text-sky-700 border-sky-200',
    adminRows: [
      { label: 'สิทธิ์สมาชิกทั่วไป', value: 'ปิดปุ่มเพิ่ม Seat เอง (Admin Only)' },
      { label: 'Zero Data Training', value: 'เปิดไว้เป็นค่าเริ่มต้นทั้ง Workspace' },
      { label: 'เพดานที่ขออนุมัติ', value: '20 ที่นั่ง (15 Std + 5 Prem)' },
      { label: 'ค่าใช้จ่ายปัจจุบัน', value: '$0 / เดือน (ก่อนเชิญเข้าทีม)' },
    ],
    adminNote: 'กันปัญหาพนักงานกดอัปเกรดหรือเพิ่มที่นั่งเองโดยไม่ผ่าน CoE',
  },
  {
    id: 'provision',
    step: 2,
    shortLabel: 'เปิดใช้ 3 ที่นั่งแรก',
    hubTitle: 'บันทึกทะเบียนสิทธิ์ & นับอายุ 30 วัน',
    hubSubtitle: 'เปิดใช้จริง 3 ที่นั่ง (26% ของเพดาน)',
    hubStatus: '3 / 20 ที่นั่ง',
    hubStatusClass: 'bg-blue-50 text-blue-700 border-blue-200',
    hubRows: [
      { label: 'Accounting', value: '1 Standard · $25/ด. (875 บ.)' },
      { label: 'Process Improvement', value: '1 Premium · $125/ด. (4,375 บ.)' },
      { label: 'IT & นวัตกรรม (DIT)', value: '1 Premium · $125/ด. (4,375 บ.)' },
      { label: 'รอบทดลองสิทธิ์', value: 'เริ่มนับ 30 วัน + สร้างโปรเจกต์ Worklog' },
    ],
    hubNote: '1 บัญชี = 1 พนักงาน (ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง)',
    adminTitle: 'Invite รายบุคคล (Named User)',
    adminSubtitle: 'Claude Team / ChatGPT Business Admin',
    adminStatus: 'Active · 3 Seats',
    adminStatusClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    adminRows: [
      { label: 'บัญชีที่เชิญเข้าทีม', value: 'อีเมลบริษัทเท่านั้น (3 คนตรงทะเบียน)' },
      { label: 'ระดับสิทธิ์ที่ตั้ง', value: 'Standard 1 · Premium 2' },
      { label: 'การล็อกอินข้ามอุปกรณ์', value: 'PC / Notebook / Mobile (เจ้าของบัญชี)' },
      { label: 'ยอดบิลรายเดือนจริง', value: '$275 / เดือน (9,625 บาท)' },
    ],
    adminNote: 'วงเงิน OpenRouter $75/ด. ยังไม่เปิดใช้จริง ($0)',
  },
  {
    id: 'monitor',
    step: 3,
    shortLabel: 'Monitor & Worklog',
    hubTitle: 'ติดตามการใช้งาน & ชั่วโมงที่ลดได้จริง',
    hubSubtitle: 'ดึงข้อมูลจาก Daily Worklog รายเดือน',
    hubStatus: 'กำลังติดตาม',
    hubStatusClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    hubRows: [
      { label: 'วันที่ใช้งานจริง', value: 'ดึงจากบันทึก [AI] ใน Daily Worklog' },
      { label: 'ชั่วโมงที่ประหยัดได้', value: 'เทียบเป้าหมายที่แจ้งตอนยื่นคำขอ' },
      { label: 'แจ้งเตือนส่งรายงาน', value: 'ตัวแทนฝ่ายสรุปผลภายในวันที่ 25' },
      { label: 'ตรวจ Ghost Seat', value: 'จับอัตโนมัติหากไม่ใช้งาน > 30 วัน' },
    ],
    hubNote: 'พิสูจน์ความคุ้มค่าได้จริงด้วยข้อมูล ไม่ใช่แค่ความรู้สึก',
    adminTitle: 'ตรวจ Activity & ระดับการใช้งานจริง',
    adminSubtitle: 'Claude Team / ChatGPT Business Admin',
    adminStatus: 'ใช้งานปกติ',
    adminStatusClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    adminRows: [
      { label: 'Last Active / Usage', value: 'ตรวจการเข้าใช้งานจริงรายบัญชี' },
      { label: 'งานหนักเกิน Standard?', value: 'พิจารณาอัปเกรด ↔ ดาวน์เกรดรายเดือน' },
      { label: 'Shared Projects', value: 'แชร์ไฟล์/Prompt ในทีมแทนแชร์รหัส' },
      { label: 'Security & DPA', value: 'ยืนยัน Zero Data Training ตลอดเวลา' },
    ],
    adminNote: 'หากพบ Premium ใช้งานน้อย สามารถลดเป็น Standard เพื่อประหยัด $100/ด.',
  },
  {
    id: 'review',
    step: 4,
    shortLabel: 'ทบทวน 30 วัน & บิล',
    hubTitle: 'ต่อสิทธิ์ / ดึงคืนให้คิวรอ (Rotation)',
    hubSubtitle: 'ประชุมคณะทำงาน AI CoE เดือนละ 1 ครั้ง',
    hubStatus: 'พร้อมตัดรอบ',
    hubStatusClass: 'bg-amber-50 text-amber-800 border-amber-200',
    hubRows: [
      { label: 'ใช้งานจริง & ส่งรายงานครบ', value: 'ต่อสิทธิ์อัตโนมัติอีก 30 วัน' },
      { label: 'ไม่ใช้งาน > 30 วัน', value: 'แจ้งเตือน → ดึงสิทธิ์คืนให้คิวรอ' },
      { label: 'แผนขยายผลเดือนถัดไป', value: 'อนุมัติเพิ่มได้สูงสุดไม่เกิน 20 ที่นั่ง' },
      { label: 'จุดเปลี่ยนเป็นรายปี', value: 'เมื่อฐานผู้ใช้คงที่ ลดค่าใช้จ่ายได้ 20%' },
    ],
    hubNote: 'คุมงบไม่ให้บาน และมั่นใจว่าทุกบาทเกิดงานจริง',
    adminTitle: 'Reconcile ยอดบิลสิ้นเดือน (Invoice)',
    adminSubtitle: 'Claude Team / ChatGPT Business Admin',
    adminStatus: 'ยอดตรงทะเบียน',
    adminStatusClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    adminRows: [
      { label: 'Revoke สิทธิ์ที่คืน', value: 'ถอดออกทันทีไม่ให้ถูกคิดเงินรอบถัดไป' },
      { label: 'เทียบ Invoice รายเดือน', value: 'จำนวน Seat ในบิล = ทะเบียนใน Hub' },
      { label: 'การส่งรายงานผู้บริหาร', value: 'สรุปคนใช้จริง + ค่าใช้จ่าย + ROI' },
      { label: 'Audit Trail', value: 'ตรวจย้อนหลังได้ทุกบัญชีและทุกเดือน' },
    ],
    adminNote: 'จ่ายรายเดือนจึงลด-เพิ่มที่นั่งได้จริงโดยไม่ติดสัญญาทั้งปี',
  },
] as const;

export default function ProposalMonitorWalkthrough() {
  const [stepIdx, setStepIdx] = useState(1); // Start at step 2 ("เปิดใช้ 3 ที่นั่งแรก") so execs immediately see the concrete numbers!
  const active = MONITOR_STEPS[stepIdx] ?? MONITOR_STEPS[0];

  return (
    <div className="space-y-6">
      {/* Embedded 50s Executive Walkthrough Video */}
      <div className="rounded-2xl bg-[#071942] border border-blue-900/40 shadow-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#081C4A] to-[#113C9E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-white min-w-0">
            <span className="w-8 h-8 rounded-lg bg-sky-400/20 border border-sky-300/35 text-sky-200 flex items-center justify-center shrink-0">
              <PlayCircle size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold truncate">
                วิดีโอสรุปการบริหารและ Monitor 2 ระบบ (50 วินาที · Full HD)
              </p>
              <p className="text-[11px] text-sky-200/90">
                ดูจบได้แม้ปิดเสียง · ตั้งแต่คัดกรอง CoE, เปิดจริง 3 ที่นั่ง, ตรวจ Ghost Seat 30 วัน ถึงปิดบิลสิ้นเดือน
              </p>
            </div>
          </div>
          <a
            href="/assets/ai-proposal-2027/ai-governance-demo.mp4"
            download="ai-enterprise-hub-2027-demo.mp4"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors shrink-0 print:hidden"
          >
            <Download size={14} />
            <span>ดาวน์โหลด MP4 (3.5 MB)</span>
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
      </div>

      {/* Stepper Bar */}
      <div
        role="tablist"
        aria-label="ขั้นตอนการบริหารจัดการและ Monitor 2 ระบบ"
        className="grid grid-cols-2 lg:grid-cols-4 gap-2.5"
      >
        {MONITOR_STEPS.map((s, idx) => {
          const selected = idx === stepIdx;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setStepIdx(idx)}
              className={`text-left rounded-2xl px-4 py-3 border transition-all cursor-pointer flex items-center gap-3 ${
                selected
                  ? 'bg-[#0B245B] text-white border-[#0B245B] shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/40'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 ${
                  selected ? 'bg-sky-400 text-[#081C4A]' : 'bg-blue-50 text-blue-700'
                }`}
              >
                {s.step}
              </span>
              <span className="text-xs sm:text-sm font-bold leading-snug">{s.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Side-by-Side 2-Layer Console Mockup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        {/* Layer 1: Our System (AI Enterprise Hub) */}
        <div className="rounded-2xl bg-white border border-blue-200/90 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-gradient-to-r from-[#0B245B] to-[#1A4FB8] text-white px-5 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <ClipboardCheck size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-200">
                  ส่วนที่ 1 · ระบบของเรา (หน้าบ้าน &amp; วัด ROI)
                </p>
                <p className="text-sm font-bold truncate">AI Enterprise Hub (/ai-enterprise)</p>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${active.hubStatusClass}`}>
              {active.hubStatus}
            </span>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">{active.hubTitle}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{active.hubSubtitle}</p>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
                {active.hubRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-3.5 py-2.5 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-600 font-medium">{row.label}</span>
                    <span className="font-bold text-slate-900 text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-blue-50/70 border border-blue-100 px-3.5 py-2.5 text-xs text-blue-900 flex items-center gap-2">
              {stepIdx === 3 ? (
                <RefreshCw size={14} className="text-blue-700 shrink-0" />
              ) : stepIdx === 2 ? (
                <Activity size={14} className="text-blue-700 shrink-0" />
              ) : (
                <CheckCircle2 size={14} className="text-blue-700 shrink-0" />
              )}
              <span>{active.hubNote}</span>
            </div>
          </div>
        </div>

        {/* Layer 2: Vendor Admin Console (Claude / ChatGPT) */}
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-white/12 flex items-center justify-center shrink-0">
                <KeyRound size={16} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  ส่วนที่ 2 · หลังบ้านผู้ให้บริการ (สิทธิ์ &amp; บิลจริง)
                </p>
                <p className="text-sm font-bold truncate">Claude Team / ChatGPT Admin Console</p>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${active.adminStatusClass}`}>
              {active.adminStatus}
            </span>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div>
                <h4 className="text-base font-bold text-slate-900">{active.adminTitle}</h4>
                <p className="text-xs text-slate-500 mt-0.5">{active.adminSubtitle}</p>
              </div>

              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
                {active.adminRows.map((row) => (
                  <div
                    key={row.label}
                    className="px-3.5 py-2.5 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-600 font-medium">{row.label}</span>
                    <span className="font-bold text-slate-900 text-right">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
              {stepIdx === 3 ? (
                <CreditCard size={14} className="text-emerald-700 shrink-0" />
              ) : stepIdx === 1 ? (
                <Users size={14} className="text-emerald-700 shrink-0" />
              ) : stepIdx === 0 ? (
                <AlertTriangle size={14} className="text-emerald-700 shrink-0" />
              ) : (
                <ShieldCheck size={14} className="text-emerald-700 shrink-0" />
              )}
              <span>{active.adminNote}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
