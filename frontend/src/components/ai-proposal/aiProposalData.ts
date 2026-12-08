import { DEPARTMENT_AI_PRESETS } from '../ai-enterprise/aiDepartmentPresets';
import { AI_BAHT_PER_USD, AI_PLANS } from '../ai-enterprise/aiPlans';
import { HOURLY_RATE_THB, WEEKS_PER_MONTH } from '../ai-enterprise/aiRequestForm';

export const PROPOSAL_CONSTANTS = {
  pilotTotalSeats: 20,
  pilotStandardSeats: 17,
  pilotPremiumSeats: 3,
  bahtPerUsd: AI_BAHT_PER_USD,
  weeksPerMonth: WEEKS_PER_MONTH,
  hourlyRateThb: HOURLY_RATE_THB,
  standardAnnualUsd: AI_PLANS.team_standard.priceAnnualUsd,
  standardMonthlyUsd: AI_PLANS.team_standard.priceMonthlyUsd,
  premiumAnnualUsd: AI_PLANS.team_premium.priceAnnualUsd,
  premiumMonthlyUsd: AI_PLANS.team_premium.priceMonthlyUsd,
  baselineWeeklyHoursSaved: DEPARTMENT_AI_PRESETS.reduce(
    (sum, dept) => sum + dept.prefillForm.targetHoursSaved,
    0
  ),
  baselineSeats: DEPARTMENT_AI_PRESETS.reduce(
    (sum, dept) => sum + dept.recommendedSeats,
    0
  ),
  baselineActualHeadcount: DEPARTMENT_AI_PRESETS.reduce(
    (sum, dept) => sum + dept.headcountActual,
    0
  ),
} as const;

export interface LifecycleStage {
  step: number;
  id: 'intake' | 'evaluation' | 'execution' | 'review';
  title: string;
  shortDesc: string;
  badge: string;
  owner: string;
  summary: string;
  bullets: string[];
}

export const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    step: 1,
    id: 'intake',
    title: 'ยื่นคำขอ',
    shortDesc: 'ระบุหน้าที่ AI (AI JD) และเวลาที่คาดว่าจะประหยัด',
    badge: 'ยื่นได้ตลอดเดือน',
    owner: 'ผู้ขอใช้งาน และหัวหน้าสายงาน',
    summary:
      'พนักงานระบุงานเดิม (As-Is) เวลาที่ใช้ก่อนและหลังมี AI และเลือกหัวหน้าสายงานเป็นผู้รับรอง พร้อมยืนยันกติกาการปกปิดข้อมูลส่วนบุคคลก่อนส่งคำขอ',
    bullets: [
      'ลองใช้งานเบื้องต้นผ่าน AI Chat ของบริษัทได้ก่อนยื่นขอสิทธิ์',
      'เลือกแพ็กเกจ Standard สำหรับงานประจำวัน หรือ Premium สำหรับงานเขียนโค้ดและวิเคราะห์ข้อมูลทั้งวัน',
      'ทุกคำขอต้องระบุหน้าที่ของ AI (AI JD) และห้ามใช้บัญชีร่วมกัน',
    ],
  },
  {
    step: 2,
    id: 'evaluation',
    title: 'พิจารณา',
    shortDesc: 'CoE ให้คะแนน 4 ด้าน ผ่านที่ 70 จาก 100',
    badge: 'ตัดรอบวันที่ 15',
    owner: 'คณะกรรมการ AI CoE (Process Improvement, IT, Legal/DPO)',
    summary:
      'คณะกรรมการคัดกรองคำขอเดือนละครั้งตามรอบวางบิล เพื่อให้สิทธิ์ที่จำกัดไปอยู่กับงานที่พร้อมและวัดผลได้จริง',
    bullets: [
      'ประเมินจาก 4 ด้าน: ความคุ้มค่า (35), ความชัดเจนของปัญหา (25), ความพร้อมข้อมูล (20), ความปลอดภัย PDPA (20)',
      'คะแนน 70 ขึ้นไปจึงได้รับอนุมัติเข้าใช้งานช่วงทดลอง 90 วัน',
      'หากโควตาเต็ม 20 ที่นั่ง คำขอที่ผ่านเกณฑ์จะถูกจัดเข้าคิวรอ (Waiting List)',
    ],
  },
  {
    step: 3,
    id: 'execution',
    title: 'ออกบัญชี',
    shortDesc: 'ผู้ดูแลออกบัญชี และเริ่มนับอายุสิทธิ์',
    badge: 'ทดลอง 90 วัน',
    owner: 'ผู้ดูแลระบบ (IT / Admin) และผู้ได้รับสิทธิ์',
    summary:
      'ผู้ดูแลบันทึกทะเบียนบัญชีในระบบและเชิญเข้าทีม Claude ตั้งแต่วันที่ออกบัญชี ระบบจะสร้างโครงการใน Daily Worklog เพื่อใช้วัดผลจริง',
    bullets: [
      '1 บัญชีต่อ 1 พนักงาน ใช้ได้ทั้งคอมพิวเตอร์และมือถือ แต่ห้ามแชร์รหัสผ่าน',
      'บันทึกชั่วโมงที่ประหยัดได้และงานที่ทำร่วมกับ AI ลง Daily Worklog',
      'ผู้ใช้งานต้องตรวจทานความถูกต้องของผลลัพธ์จาก AI ก่อนส่งมอบงานทุกครั้ง',
    ],
  },
  {
    step: 4,
    id: 'review',
    title: 'รายงานผล',
    shortDesc: 'ส่งวันที่ใช้จริง และชั่วโมงที่ประหยัด',
    badge: 'ภายในวันที่ 25',
    owner: 'ตัวแทนแผนก / หัวหน้าแผนก และผู้ดูแลระบบ',
    summary:
      'แต่ละแผนกสรุปผลการใช้งานเดือนละ 1 ครั้ง โดยกดดึงจำนวนวันและชั่วโมงจาก Daily Worklog ได้ทันที เพื่อประกอบการตัดสินใจต่อหรือหมุนเวียนสิทธิ์',
    bullets: [
      'ระบุชิ้นงานสำคัญที่สำเร็จในเดือนนั้น พร้อมเวลาที่ลดลงหรือข้อผิดพลาดที่ลดลง',
      'หากบัญชีใดเปิดใช้งานเกิน 30 วันแล้วเดือนล่าสุดไม่มีการใช้งานเลย ระบบจะแจ้งเตือนเป็นผู้ไม่ได้ใช้งาน',
      'ผู้ดูแลระงับสิทธิ์ที่ไม่ถูกใช้และโอนโควตาให้ทีมในคิวรอทันที',
    ],
  },
];

export const COE_RUBRIC_DIMENSIONS = [
  { label: 'ความคุ้มค่าทางธุรกิจและเวลาที่ประหยัด (ROI)', max: 35, color: 'bg-blue-600' },
  { label: 'ความชัดเจนของปัญหาและขั้นตอนเดิม (As-Is)', max: 25, color: 'bg-sky-500' },
  { label: 'ความพร้อมของข้อมูลและคนทำงาน (Readiness)', max: 20, color: 'bg-indigo-500' },
  { label: 'ความปลอดภัยข้อมูลและ PDPA', max: 20, color: 'bg-emerald-600' },
] as const;

export const TRUST_PILLARS = [
  {
    id: 'safety',
    title: 'ปลอดภัย',
    points: [
      'แพ็กเกจ Claude Team ไม่นำข้อมูลองค์กรไปเทรนโมเดล',
      'ห้ามนำรหัสผ่าน API Keys และข้อมูล PDPA อ่อนไหวเข้าสู่ระบบ และต้องปกปิดข้อมูลก่อนอัปโหลด',
    ],
  },
  {
    id: 'value',
    title: 'คุ้มค่า',
    points: [
      'เดือนไหนไม่มีการใช้งานเลย ระบบแจ้งเตือนเพื่อระงับสิทธิ์',
      'นำสิทธิ์ว่างหมุนเวียนให้ทีมที่รออยู่ในคิว (Waiting List) ทันที',
    ],
  },
  {
    id: 'provable',
    title: 'พิสูจน์ได้',
    points: [
      'แจ้งเวลาก่อนและหลังใช้ AI ตั้งแต่วันยื่นคำขอ พร้อมถ่วงน้ำหนักความน่าเชื่อถือ',
      'รายงานผลรายเดือนอ้างอิงจากบันทึกงานจริงใน Daily Worklog',
    ],
  },
] as const;

export const ROADMAP_2027 = [
  {
    phase: 'Q1 2027 (ม.ค. – มี.ค.)',
    title: 'วางกติกาและเปิด Pilot Pool 20 ที่นั่ง',
    status: 'เตรียมเปิดใช้งาน',
    items: [
      'ประกาศใช้ระเบียบ WI-PI-AI-001 และแต่งตั้งคณะกรรมการ AI CoE',
      'พัฒนาปุ่มให้หัวหน้าสายงานกดยืนยันคำขอในระบบ และตั้งค่างบประมาณปรับได้',
      'เปิดรับคำขอรอบแรก 8 ฝ่ายงานหลัก ในรอบทดลอง 90 วัน',
    ],
  },
  {
    phase: 'Q2 – Q3 2027 (เม.ย. – ก.ย.)',
    title: 'วัดผลจริง หมุนเวียนสิทธิ์ และขยายความรู้',
    status: 'ติดตาม ROI',
    items: [
      'ใช้ระบบตรวจสิทธิ์ว่าง (>30 วัน) หมุนเวียนโควตาให้ทีมใน Waiting List',
      'จัดรอบแลกเปลี่ยน Use Case ข้ามฝ่ายงาน (Transform Us / KM Days)',
      'ทบทวนผลตอบแทนครึ่งปี เพื่อประเมินความเหมาะสมในการขยายเพิ่มเป็น 35 ที่นั่ง',
    ],
  },
  {
    phase: 'Q4 2027 (ต.ค. – ธ.ค.)',
    title: 'สรุปผลทั้งปีและวางแผนปี 2028',
    status: 'วางแผนระยะยาว',
    items: [
      'สรุปชั่วโมงที่ประหยัดได้จริงและมูลค่าผลตอบแทนรวมทั้งองค์กรตลอดปี 2027',
      'พิจารณาเชื่อมระบบยืนยันตัวตนองค์กร (Corporate SSO) เมื่อจำนวนผู้ใช้ขยายตัว',
      'ประเมินความต้องการระบบ AI ส่วนตัว (Private AI) สำหรับข้อมูลชั้นความลับสูง',
    ],
  },
] as const;

export const EXECUTIVE_APPROVAL_ITEMS = [
  {
    no: 1,
    title: 'อนุมัติกรอบแนวทางและระเบียบ WI-PI-AI-001',
    detail: 'รับรองขั้นตอนขอใช้ การให้คะแนน CoE (ผ่าน ≥ 70) และกติกาหมุนเวียนสิทธิ์เมื่อไม่ใช้งานเกิน 30 วัน',
  },
  {
    no: 2,
    title: 'อนุมัติงบประมาณปี 2027 สำหรับ Pilot Pool 20 ที่นั่ง',
    detail: 'วงเงินประมาณ 268,800 บาท/ปี (22,400 บาท/เดือน แบบวางบิลรายปี ไม่รวมภาษี) แบ่งเป็น Standard 17 และ Premium 3',
  },
  {
    no: 3,
    title: 'แต่งตั้งคณะกรรมการ AI CoE',
    detail: 'ประกอบด้วยฝ่ายปรับปรุงกระบวนการ ฝ่าย IT และตัวแทนฝ่ายกฎหมาย/DPO เพื่อพิจารณาคำขอทุกวันที่ 15',
  },
  {
    no: 4,
    title: 'อนุมัติแผนปิดช่องว่างระบบก่อน Q1/2027',
    detail: 'เพิ่มระบบให้หัวหน้าสายงานกดอนุมัติในเว็บ และวางรอบตรวจบิล Claude Admin รายเดือนให้ตรงกับทะเบียนสิทธิ์',
  },
] as const;

export const EMAIL_APPROVAL_REPLY_TEXT = `เรียน ทีม Process Improvement และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub สำหรับปี 2027 ตามที่เสนอทั้ง 4 ข้อ:
1. อนุมัติกรอบแนวทางการใช้งานและประกาศใช้ระเบียบ WI-PI-AI-001
2. อนุมัติงบประมาณ Pilot Pool 20 ที่นั่ง (Standard 17 / Premium 3) วงเงินประมาณ 268,800 บาท/ปี (วางบิลรายปี)
3. เห็นชอบการจัดตั้งคณะกรรมการ AI CoE เพื่อพิจารณาคำขอรอบวันที่ 15
4. ให้ดำเนินการปรับระบบยืนยันของหัวหน้าสายงานและขั้นตอนตรวจบิลรายเดือนให้พร้อมก่อนเปิดใช้งานใน Q1/2027

ขอให้รายงานความคืบหน้าและผลการใช้งานจริงอีกครั้งในรอบทบทวน Q2/2027`;
