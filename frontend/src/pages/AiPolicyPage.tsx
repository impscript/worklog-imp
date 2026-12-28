import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { COE_RUBRIC_DIMENSIONS } from '../components/ai-proposal/aiProposalData';

const EMAIL_POLICY_INTRO = `หมายเหตุ: เอกสารแนบ (ร่าง) แนวทางปฏิบัติการใช้งาน AI ภายในองค์กร (AI Usage Guideline v0.1) จัดทำขึ้นเป็นคู่มือกลางสำหรับโครงการ AI Enterprise Hub ประจำปี 2027 โดยสามารถปรับปรุงให้ทันเทคโนโลยี AI ที่เปลี่ยนแปลงได้อย่างคล่องตัว มีสาระสำคัญคือ:
- โครงสร้างคณะทำงาน AI CoE (AI Center of Excellence): Process Improvement (รวมทีม DIT/IT) และ HR
- หลักการบัญชี: 1 บัญชี = 1 พนักงาน (ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง ห้ามแชร์รหัสผ่าน)
- รอบทดลองและประเมินผล: 30 วัน (ต่อสิทธิ์ได้รอบละ 30 วัน เมื่อใช้งานจริงและส่ง Daily Worklog ครบ) และหมุนเวียนสิทธิ์เมื่อไม่ใช้งานเกิน 30 วัน`;

const DATA_CLASSIFICATION_ROWS = [
  {
    level: 'Public / General',
    label: 'ข้อมูลทั่วไป',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    examples: 'ข้อมูลเผยแพร่สาธารณะ, บทความ, เอกสารอบรมทั่วไป, ข่าวสารอุตสาหกรรม',
    rule: 'ใช้งานได้ปกติทั้งใน AI Chat กลางและ Team Seats',
  },
  {
    level: 'Internal',
    label: 'ข้อมูลใช้ภายใน',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    examples: 'ขั้นตอนการทำงาน (SOP), รายงานประชุมทั่วไป, แม่แบบอีเมล/เอกสาร, โค้ดที่ไม่ติดความลับ',
    rule: 'ใช้งานได้เฉพาะบัญชีองค์กรที่เปิด Zero Data Training และไม่แชร์ออกภายนอก',
  },
  {
    level: 'Confidential (Masked)',
    label: 'ข้อมูลลับ/ส่วนบุคคล',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    examples: 'รายชื่อลูกค้า/พนักงาน, เบอร์โทร, อีเมล, สัญญา, ข้อมูลการเงินที่ยังไม่เผยแพร่',
    rule: 'ต้องปกปิดข้อมูล (Data Masking) ก่อนนำเข้าระบบ AI ทุกครั้ง และตรวจทานก่อนใช้งานจริง',
  },
  {
    level: 'Restricted',
    label: 'ข้อมูลต้องห้ามเด็ดขาด',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    examples: 'รหัสผ่าน, API Keys, Private Keys, เลขบัตรประชาชน, ข้อมูลสุขภาพ/ลายนิ้วมือ, ดีล M&A, ตัวเลขประมูลลับ',
    rule: 'ห้ามนำเข้าสู่ระบบ AI ทุกประเภทโดยเด็ดขาด หากฝ่าฝืนมีสิทธิ์ระงับบัญชีและพิจารณาทางวินัย',
  },
] as const;

const COE_COMMITTEE_ROWS = [
  {
    role: 'ประธานคณะกรรมการ',
    unit: 'ผู้บริหารสายงาน / หัวหน้าฝ่าย Process Improvement',
    placeholder: '(รอระบุชื่อ-นามสกุล)',
    responsibility:
      'อนุมัติกรอบนโยบายและแนวทางกำกับดูแล พิจารณาเคสยกเว้นพิเศษ และทบทวนผลตอบแทน (ROI) รายไตรมาส',
  },
  {
    role: 'เลขานุการ & ผู้ดูแลระบบ',
    unit: 'ฝ่าย Process Improvement (รวมทีม DIT / IT)',
    placeholder: '(รอระบุชื่อ-นามสกุล)',
    responsibility:
      'บริหารพอร์ทัล AI Enterprise Hub, คุมบัญชี/งบประมาณ/การตรวจบิล, ติดตามชั่วโมงที่ประหยัดจาก Daily Worklog และตรวจสอบสิทธิ์ว่าง (>30 วัน)',
  },
  {
    role: 'กรรมการร่วมด้านบุคลากร',
    unit: 'ฝ่าย HR',
    placeholder: '(รอระบุชื่อ-นามสกุล)',
    responsibility:
      'ร่วมคัดกรองความสอดคล้องของ AI JD ตามเกณฑ์ ≥ 70/100 และขับเคลื่อนกิจกรรมอบรม Workshop / BU Sharing / KM Days',
  },
  {
    role: 'ผู้รับรองคำขอ (ไม่เป็นกรรมการ)',
    unit: 'หัวหน้าสายงานของผู้ขอใช้สิทธิ์',
    placeholder: 'ตามโครงสร้างหน่วยงาน',
    responsibility:
      'ยืนยันความจำเป็นทางธุรกิจและเป้าหมายเวลาที่ประหยัดได้จริงก่อนนำเรื่องเข้าสู่การพิจารณาของ AI CoE',
  },
] as const;

const TEAM_ALTERNATIVES = [
  {
    title: '1. AI Chat กลาง (OpenRouter)',
    detail:
      'สมาชิกในทีมที่ไม่ได้ถือสิทธิ์ Claude/ChatGPT Team หลัก สามารถใช้งาน AI Chat กลางขององค์กรด้วยบัญชีตนเอง ปลอดภัย คุมเพดานงบได้ และไม่เสี่ยงถูกระงับ Workspace',
  },
  {
    title: '2. คลังงานกลาง (Shared Projects)',
    detail:
      'ใช้ฟีเจอร์ Shared Projects ในแพ็กเกจ Team เพื่อแชร์ไฟล์บริบท แม่แบบเอกสาร และ Prompt กลางร่วมกันในฝ่าย แทนการแชร์รหัสผ่าน',
  },
  {
    title: '3. ทำงานร่วมกันหน้าจอเดียว (Pair / Co-pilot)',
    detail:
      'กรณีทีมนั่งทำงานด้วยกันบนโจทย์สำคัญ ให้เจ้าของบัญชีเป็นผู้ควบคุมการป้อนข้อมูลและตรวจสอบผลลัพธ์ เพื่อรักษาความรับผิดชอบรายบุคคล (Accountability)',
  },
] as const;

const TOC_ITEMS = [
  { id: 'purpose', label: '1. วัตถุประสงค์และขอบเขต' },
  { id: 'coe', label: '2. คณะกรรมการ AI CoE' },
  { id: 'account', label: '3. กติกาบัญชีและอุปกรณ์' },
  { id: 'data', label: '4. ระดับข้อมูลและ PDPA' },
  { id: 'process', label: '5. ขั้นตอนขอสิทธิ์และเกณฑ์' },
  { id: 'rotation', label: '6. ทดลอง 30 วัน & หมุนเวียนสิทธิ์' },
  { id: 'enforcement', label: '7. การกำกับดูแลและบทลงโทษ' },
  { id: 'signoff', label: '8. การลงนามอนุมัติ' },
] as const;

export default function AiPolicyPage() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = 'แนวทางปฏิบัติการใช้งาน AI (AI Guideline v0.1) | AI Enterprise Hub';
  }, []);

  const handleCopyIntro = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL_POLICY_INTRO);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      const area = document.createElement('textarea');
      area.value = EMAIL_POLICY_INTRO;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Top Action Bar */}
      <header className="sticky top-0 z-40 bg-white/92 backdrop-blur-md border-b border-slate-200 print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/ai-proposal-2027"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors shrink-0"
            >
              <ArrowLeft size={15} />
              <span>กลับหน้าข้อเสนอ</span>
            </Link>
            <span className="text-slate-300 hidden sm:inline">|</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full truncate">
              DRAFT · WI-PI-AI-001 (v0.1)
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopyIntro()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-600" />
                  <span>คัดลอกหมายเหตุแล้ว</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span>คัดลอกสรุปแนบอีเมล</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B245B] hover:bg-blue-800 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <Printer size={14} />
              <span>พิมพ์ / บันทึก PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 print:py-0 print:px-0">
        <article className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden print:border-0 print:shadow-none print:rounded-none">
          {/* Document Header / Control Block */}
          <div className="bg-gradient-to-br from-[#081C4A] via-[#0F317E] to-[#1A50CE] text-white p-6 sm:p-10 print:bg-white print:text-slate-900 print:border-b-2 print:border-slate-900 print:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/45 text-amber-100 text-xs font-semibold print:bg-amber-50 print:text-amber-900 print:border-amber-400">
                <FileText size={14} />
                <span>คู่มือแนวทางปฏิบัติภายใน (Internal Guideline · v0.1) — ปรับปรุงได้ตามความเหมาะสม</span>
              </div>
              <span className="font-mono text-xs font-bold bg-white/12 border border-white/25 px-3 py-1 rounded-lg print:bg-slate-100 print:text-slate-900 print:border-slate-300">
                อ้างอิงภายใน: WI-PI-AI-001
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-4 leading-snug">
              แนวทางปฏิบัติการใช้งานปัญญาประดิษฐ์ (AI) ภายในองค์กร
            </h1>
            <p className="text-sm sm:text-base text-blue-100 mt-2 print:text-slate-600">
              Internal AI Usage Guideline (Living Document) · โครงการ AI Enterprise Hub ประจำปี 2027 (กลุ่ม RE&amp;LO)
            </p>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/20 text-xs print:border-slate-300">
              <div>
                <p className="text-blue-200 print:text-slate-500">หน่วยงานผู้จัดทำ</p>
                <p className="font-bold mt-0.5">ทีม Process Improvement</p>
              </div>
              <div>
                <p className="text-blue-200 print:text-slate-500">ลักษณะเอกสาร</p>
                <p className="font-bold mt-0.5">คู่มือภายใน (v0.1 · ไม่ขึ้นทะเบียน DCC)</p>
              </div>
              <div>
                <p className="text-blue-200 print:text-slate-500">รอบทดลองและทบทวน</p>
                <p className="font-bold mt-0.5">30 วัน (ต่อรอบได้ทีละ 30 วัน)</p>
              </div>
              <div>
                <p className="text-blue-200 print:text-slate-500">การปรับปรุงเอกสาร</p>
                <p className="font-bold mt-0.5">ทบทวนได้ตามรอบไตรมาส / เทคโนโลยี</p>
              </div>
            </div>
          </div>

          {/* Quick Table of Contents */}
          <nav
            aria-label="สารบัญเอกสาร"
            className="bg-slate-50/80 border-b border-slate-200 px-6 sm:px-10 py-4 print:hidden"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide mr-1">
                หัวข้อ:
              </span>
              {TOC_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </nav>

          {/* Policy Body */}
          <div className="p-6 sm:p-10 space-y-10 text-sm leading-relaxed text-slate-700 print:p-6 print:space-y-6">
            {/* 1. Purpose & Scope */}
            <section id="purpose" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>วัตถุประสงค์และขอบเขต</span>
              </h2>
              <p>
                เอกสารฉบับนี้จัดทำขึ้นเพื่อเป็นกรอบกติกากลางในการใช้งานเครื่องมือ AI ระดับองค์กรภายใต้โครงการ{' '}
                <strong>AI Enterprise Hub ปี 2027</strong> เพื่อเป็นแนวทางปฏิบัติกลางสำหรับพนักงานใน{' '}
                <strong>กลุ่มธุรกิจ RE&amp;LO</strong> (เริ่มจากทีม Pilot 4 บัญชีแรก: 2 Standard + 2 Premium บนเพดาน 20 License และเปิดรับคำขอจากทุก BU ผ่านเกณฑ์ AI CoE) ทั้งผู้ใช้งาน AI Chat กลางและผู้ได้รับสิทธิ์ระดับทีม (Claude Team / ChatGPT Business)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-bold text-slate-900">ปลอดภัย (Security &amp; PDPA)</p>
                  <p className="text-xs text-slate-600 mt-1">
                    กำหนดมาตรฐาน Zero Data Training และกติกา Data Masking ก่อนใช้งานจริง
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-bold text-slate-900">คุ้มค่า (Governance &amp; ROI)</p>
                  <p className="text-xs text-slate-600 mt-1">
                    คัดกรองคำขอด้วยเกณฑ์คะแนน ≥ 70/100 และหมุนเวียนสิทธิ์ที่ไม่ถูกใช้งาน
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs font-bold text-slate-900">พิสูจน์ได้ (Accountability)</p>
                  <p className="text-xs text-slate-600 mt-1">
                    บันทึกการใช้งานและชั่วโมงที่ประหยัดได้จริงผ่าน Daily Worklog รายบุคคล
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-lg px-3.5 py-2">
                <strong>หมายเหตุลักษณะเอกสาร:</strong> เอกสารนี้เป็น <strong>คู่มือแนวทางปฏิบัติภายใน (Internal Guideline)</strong> เพื่อความคล่องตัว ไม่ใช่เอกสารขึ้นทะเบียน ISO/DCC โดยใช้รหัส <code className="font-mono font-bold text-slate-700">WI-PI-AI-001</code> เพื่อใช้อ้างอิงภายในระบบ AI Enterprise Hub เท่านั้น และสามารถปรับปรุงเวอร์ชันได้ตามเทคโนโลยี AI ที่เปลี่ยนไปโดยแจ้งทีมที่เกี่ยวข้องและให้ผู้บริหารสายงานรับทราบ
              </p>
            </section>

            {/* 2. AI CoE Committee */}
            <section id="coe" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>โครงสร้างและอำนาจหน้าที่คณะกรรมการ AI CoE</span>
              </h2>
              <p>
                <strong>คณะกรรมการ AI CoE (AI Center of Excellence)</strong> คือคณะทำงานกลางที่เสนอแต่งตั้งขึ้นเพื่อพิจารณาอนุมัติคำขอใช้สิทธิ์ ดูแลมาตรฐานความปลอดภัย และติดตามความคุ้มค่าของการลงทุนด้าน AI โดยอิงโครงสร้างเดียวกับ{' '}
                <strong>GLH</strong> (HR ดูแล AI JD/บุคลากร และ IT เป็น Admin) และเพิ่ม <strong>Process Improvement</strong> เข้ามารับผิดชอบการวัดผล ROI และการตัดรอบรายเดือน
              </p>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">บทบาท</th>
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">หน่วยงาน / ตำแหน่ง</th>
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">รายชื่อแต่งตั้ง</th>
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">หน้าที่หลัก</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {COE_COMMITTEE_ROWS.map((row) => (
                      <tr key={row.role} className="align-top">
                        <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">{row.role}</td>
                        <td className="py-3 px-3 text-slate-700">{row.unit}</td>
                        <td className="py-3 px-3 text-slate-500 italic whitespace-nowrap">{row.placeholder}</td>
                        <td className="py-3 px-3 text-slate-600 leading-relaxed">{row.responsibility}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Users size={14} className="text-blue-600 shrink-0" />
                <span>
                  รอบการประชุมพิจารณา: ตัดรอบคำขอทุก<strong>วันที่ 15 ของเดือน</strong> เพื่อให้สอดคล้องกับรอบวางบิลของผู้ให้บริการและเปิดสิทธิ์ใช้งานในรอบถัดไป
                </span>
              </p>
            </section>

            {/* 3. Account & Multi-Device Policy */}
            <section id="account" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>หลักการบัญชีและจำนวนอุปกรณ์ (Account &amp; Device Rule)</span>
              </h2>
              <div className="rounded-xl border-2 border-blue-200 bg-blue-50/60 p-4 sm:p-5 space-y-2">
                <p className="text-sm font-extrabold text-[#0B245B] flex items-center gap-2">
                  <ShieldCheck size={18} className="text-blue-700 shrink-0" />
                  <span>1 บัญชี = 1 พนักงาน (เจ้าของบัญชีใช้งานได้ไม่เกิน 3 อุปกรณ์ของตนเอง)</span>
                </p>
                <ul className="text-xs sm:text-sm text-slate-700 space-y-1.5 list-disc list-inside">
                  <li>
                    พนักงาน 1 คนที่ได้รับสิทธิ์สามารถเข้าสู่ระบบด้วยบัญชีตนเองบนอุปกรณ์ส่วนตัว/ของบริษัทได้{' '}
                    <strong>ไม่เกิน 3 อุปกรณ์</strong> (เช่น PC สำนักงาน, Notebook, และมือถือ) เพื่อความสะดวกในการทำงาน
                  </li>
                  <li>
                    <strong>ห้ามแชร์รหัสผ่านหรือบัญชีให้บุคคลอื่นใช้งานร่วมกัน</strong> ไม่ว่ากรณีใดๆ เนื่องจากขัดต่อเงื่อนไขผู้ให้บริการ (ToS) ซึ่งอาจทำให้ Workspace ขององค์กรถูกระงับ และทำให้ไม่สามารถตรวจสอบผู้รับผิดชอบ (Audit Trail) หรือวัดผล ROI รายบุคคลได้
                  </li>
                </ul>
              </div>

              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-slate-800">
                  แนวทางที่อนุญาตสำหรับทีมที่นั่งทำงานด้วยกันแต่ไม่ได้ถือ Seat ทุกคน:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {TEAM_ALTERNATIVES.map((alt) => (
                    <div key={alt.title} className="rounded-xl border border-slate-200 bg-white p-3.5">
                      <p className="text-xs font-bold text-slate-900">{alt.title}</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alt.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* 4. Data Classification & PDPA */}
            <section id="data" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  4
                </span>
                <span>ชั้นความลับข้อมูล ความปลอดภัย และ PDPA</span>
              </h2>
              <p>
                แพ็กเกจ Team ระดับองค์กรที่จัดหาต้องเปิดใช้งานเงื่อนไข <strong>Zero Data Training</strong> (ไม่นำข้อมูลองค์กรไปฝึกสอนโมเดล) เสมอ และผู้ใช้งานต้องตรวจสอบชั้นความลับของข้อมูลก่อนนำเข้าระบบทุกครั้งตามตารางนี้:
              </p>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">ระดับข้อมูล</th>
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">ตัวอย่างข้อมูล</th>
                      <th className="py-2.5 px-3 font-bold border-b border-slate-200">ข้อกำหนดการใช้งาน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {DATA_CLASSIFICATION_ROWS.map((row) => (
                      <tr key={row.level} className="align-top">
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`inline-flex px-2 py-0.5 rounded-md border font-bold ${row.badgeClass}`}>
                            {row.level}
                          </span>
                          <p className="text-[11px] text-slate-500 mt-1">{row.label}</p>
                        </td>
                        <td className="py-3 px-3 text-slate-600">{row.examples}</td>
                        <td className="py-3 px-3 text-slate-700 font-medium">{row.rule}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-600 flex items-start gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong>หลัก Human-in-the-loop:</strong> ผู้ใช้งานต้องตรวจสอบความถูกต้องของผลลัพธ์จาก AI ทุกครั้งก่อนนำไปใช้อ้างอิงหรือส่งมอบงานให้ลูกค้า/ผู้บริหาร
                </span>
              </p>
            </section>

            {/* 5. Request Process & CoE Rubric */}
            <section id="process" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  5
                </span>
                <span>ขั้นตอนการขอสิทธิ์และเกณฑ์ประเมิน AI CoE (≥ 70/100)</span>
              </h2>
              <ol className="text-sm text-slate-700 space-y-1.5 list-decimal list-inside">
                <li>ผู้ขอใช้สิทธิ์ยื่นคำขอผ่านพอร์ทัล <strong>AI Enterprise Hub</strong> พร้อมระบุงานเดิม (As-Is), หน้าที่ของ AI (AI JD), และเป้าหมายชั่วโมงที่ประหยัดได้</li>
                <li>หัวหน้าสายงานของผู้ขอรับรองความจำเป็นทางธุรกิจก่อนเข้าสู่รอบพิจารณา</li>
                <li>คณะกรรมการ <strong>AI CoE</strong> ประเมินคำขอทุกวันที่ 15 ตามเกณฑ์ 4 ด้าน (เต็ม 100 คะแนน)</li>
                <li>คำขอที่ได้คะแนน <strong>≥ 70/100</strong> ได้รับสิทธิ์ใช้งานรอบทดลอง 30 วัน (หากโควตาเต็มจะจัดเข้า Waiting List) ส่วนคำขอที่ต่ำกว่า 70 คะแนนจะส่งกลับเพื่อปรับปรุงโจทย์</li>
              </ol>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {COE_RUBRIC_DIMENSIONS.map((dim) => (
                  <div key={dim.label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-800">{dim.label}</span>
                      <span className="font-mono font-extrabold text-blue-700 shrink-0">{dim.max} คะแนน</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full rounded-full ${dim.color}`} style={{ width: `${(dim.max / 35) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 6. 30-day Trial & Ghost Seat Rotation */}
            <section id="rotation" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  6
                </span>
                <span>รอบทดลอง 30 วัน และการหมุนเวียนสิทธิ์ (Ghost Seat Rule)</span>
              </h2>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-2.5">
                <p className="text-sm font-bold text-amber-950 flex items-center gap-2">
                  <RefreshCw size={16} className="text-amber-700 shrink-0" />
                  <span>ทดลองและทบทวนผลทุก 30 วัน (ปรับให้กระชับและสอดคล้องกับแนวทาง GLH)</span>
                </p>
                <ul className="text-xs sm:text-sm text-amber-950/90 space-y-1.5 list-disc list-inside">
                  <li>
                    ผู้ได้รับสิทธิ์เข้าใช้งานในรอบทดลอง <strong>30 วัน</strong> นับจากวันที่ผู้ดูแลระบบออกบัญชีและเชิญเข้า Workspace
                  </li>
                  <li>
                    ผู้ได้รับสิทธิ์ต้องบันทึกชั่วโมงที่ประหยัดได้จริงลง <strong>Daily Worklog</strong> และส่งรายงานสรุปผลรายเดือนภายในวันที่ <strong>25 ของเดือน</strong>
                  </li>
                  <li>
                    <strong>ต่อสิทธิ์อัตโนมัติทีละ 30 วัน</strong> เมื่อมีการใช้งานจริงต่อเนื่องและส่งรายงานครบตามกำหนด
                  </li>
                  <li>
                    <strong>หมุนเวียนสิทธิ์เมื่อไม่ใช้งานเกิน 30 วัน (Ghost Seat):</strong> หากบัญชีใดเปิดใช้งานแล้วไม่มีการใช้งานเลยเกิน 30 วัน หรือขาดส่งรายงานผลรายเดือน คณะกรรมการ AI CoE มีสิทธิ์ระงับและโอนย้ายที่นั่งให้ผู้ขอในคิวรอ (Waiting List) ทันที
                  </li>
                </ul>
              </div>
            </section>

            {/* 7. Enforcement & Pre-Launch Checklist */}
            <section id="enforcement" className="scroll-mt-20 space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  7
                </span>
                <span>การกำกับดูแล การระงับสิทธิ์ และแผนเตรียมความพร้อม</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
                  <p className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
                    <ShieldAlert size={15} className="text-rose-600 shrink-0" />
                    <span>มาตรการกรณีฝ่าฝืนระเบียบ</span>
                  </p>
                  <ul className="text-xs text-rose-950/90 space-y-1.5 list-disc list-inside leading-relaxed">
                    <li><strong>ครั้งที่ 1 (ไม่ร้ายแรง):</strong> แจ้งเตือนเป็นลายลักษณ์อักษรและชี้แจงแนวทางแก้ไข</li>
                    <li><strong>ครั้งที่ 2 หรือแชร์รหัสผ่าน:</strong> ระงับสิทธิ์การใช้งาน AI ชั่วคราวและแจ้งหัวหน้าสายงาน</li>
                    <li><strong>กรณีนำข้อมูล Restricted / PDPA เข้าระบบโดยเจตนา:</strong> เพิกถอนสิทธิ์ถาวรทันทีและส่งพิจารณาตามระเบียบวินัยบริษัท</li>
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <AlertTriangle size={15} className="text-amber-600 shrink-0" />
                    <span>รายการปรับปรุงระบบก่อนเปิดใช้ Q1/2027</span>
                  </p>
                  <ul className="text-xs text-slate-700 space-y-1.5 list-disc list-inside leading-relaxed">
                    <li>เพิ่มปุ่มให้หัวหน้าสายงานกดอนุมัติ/รับรองคำขอในระบบ AI Enterprise Hub</li>
                    <li>วางขั้นตอนตรวจยอดบิล Admin รายเดือนให้ตรงกับทะเบียนสิทธิ์จริง</li>
                    <li>ปรับข้อความในระบบที่อ้างอิงรอบทดลองเดิมให้เป็น 30 วันตรงกับเอกสารฉบับนี้</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* 8. Approval Sign-off Block */}
            <section id="signoff" className="scroll-mt-20 space-y-4 pt-2 break-inside-avoid">
              <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2 border-b border-slate-200 pb-2">
                <span className="w-7 h-7 rounded-lg bg-blue-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  8
                </span>
                <span>การเห็นชอบและรอบทบทวนแนวทาง (Living Guideline)</span>
              </h2>
              <p className="text-xs text-slate-600">
                เอกสารนี้เป็นแนวทางปฏิบัติภายใน ไม่ต้องขึ้นทะเบียนเอกสารกลาง (DCC/ISO) เมื่อผู้บริหารสายงานเห็นชอบสามารถนำไปสื่อสารใช้งานกับทีมได้ทันที และปรับปรุงได้ตามรอบไตรมาสหรือเมื่อมีเครื่องมือ/นโยบายผู้ให้บริการเปลี่ยนแปลง
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {[
                  { title: 'ผู้จัดทำและดูแลคู่มือ (Owner)', role: 'ทีม Process Improvement' },
                  { title: 'ผู้เห็นชอบแนวทาง (Acknowledged By)', role: 'ผู้บริหารสายงาน Corporate RE&LO / คณะทำงาน AI CoE' },
                ].map((box) => (
                  <div key={box.title} className="rounded-xl border border-slate-300 p-4 space-y-6 bg-slate-50/40">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{box.title}</p>
                      <p className="text-[11px] text-slate-500">{box.role}</p>
                    </div>
                    <div className="space-y-3 text-xs text-slate-600">
                      <div className="border-b border-dashed border-slate-400 h-6" />
                      <p className="text-center text-[11px]">( ................................................ )</p>
                      <p className="text-center text-[11px]">วันที่ ........ / ........ / 2027</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </article>
      </main>
    </div>
  );
}
