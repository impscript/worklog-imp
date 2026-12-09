import { DEPARTMENT_AI_PRESETS } from '../ai-enterprise/aiDepartmentPresets';
import { AI_BAHT_PER_USD, AI_PLANS } from '../ai-enterprise/aiPlans';
import { HOURLY_RATE_THB, WEEKS_PER_MONTH } from '../ai-enterprise/aiRequestForm';

export const PROPOSAL_CONSTANTS = {
  teamMinSeats: 2,
  teamMaxSeats: 150,
  pilotTotalSeats: 20,
  pilotStandardSeats: 17,
  pilotPremiumSeats: 3,
  aiChatMonthlyUsd: 200,
  aiChatUrl: 'https://worklog-imp.pages.dev/ai-chat',
  bahtPerUsd: AI_BAHT_PER_USD,
  weeksPerMonth: WEEKS_PER_MONTH,
  hourlyRateThb: HOURLY_RATE_THB,
  standardAnnualUsd: AI_PLANS.team_standard.priceAnnualUsd,
  standardMonthlyUsd: AI_PLANS.team_standard.priceMonthlyUsd,
  premiumAnnualUsd: AI_PLANS.team_premium.priceAnnualUsd,
  premiumMonthlyUsd: AI_PLANS.team_premium.priceMonthlyUsd,
  totalDepartments: DEPARTMENT_AI_PRESETS.length,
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
  baselineOcHeadcount: DEPARTMENT_AI_PRESETS.reduce(
    (sum, dept) => sum + dept.headcountOc,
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
      'เลือกแพ็กเกจ Standard สำหรับงานประจำวัน หรือ Premium สำหรับงานเขียนโค้ดและออกแบบระบบทั้งวัน',
      'ทุกคำขอต้องระบุหน้าที่ของ AI (AI JD) และห้ามใช้บัญชีร่วมกัน',
    ],
  },
  {
    step: 2,
    id: 'evaluation',
    title: 'พิจารณา',
    shortDesc: 'CoE ให้คะแนน 4 ด้าน ผ่านที่ 70 จาก 100',
    badge: 'ตัดรอบวันที่ 15',
    owner: 'คณะกรรมการ AI CoE (Process Improvement และ HR)',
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

export const GLH_COMPARISON_ROWS = [
  {
    topic: 'แพ็กเกจฝั่ง Claude Team',
    glh: 'Premium ล้วน 10 ที่นั่ง ($1,000/เดือน)',
    ours: 'ผสม Standard 17 + Premium 3 เพดานสูงสุด 20 ที่นั่ง ($640/เดือน) โดยเริ่มเปิดได้ตั้งแต่ 2 ที่นั่งและขยายได้ถึง 150 ที่นั่ง ทยอยจ่ายตามคำขอที่อนุมัติจริง',
    advantage: 'ไม่ต้องซื้อเหมา 20 ที่นั่งทันที ประหยัดงบ Claude 36% และรองรับคนได้มากกว่า 2 เท่า',
  },
  {
    topic: 'AI สำหรับพนักงานทั่วไป',
    glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
    ours: 'เปิดเติมเครดิต Prepaid $200/เดือน (~7,000 บ.) บนหน้า AI Chat ที่มีอยู่แล้ว (worklog-imp.pages.dev/ai-chat) ให้พนักงานทั้ง 199 คนใช้ ChatGPT / Claude / Gemini / DeepSeek',
    advantage: 'งบรวมทั้ง 2 ชั้นอยู่ที่ $840/เดือน (~29,400 บ.) ประหยัดกว่างบรวมของ GLH ($1,600/ด.) ถึง 48% และคุมเพดานเครดิตได้ 100%',
  },
  {
    topic: 'ขั้นตอนขออนุมัติสิทธิ์และคณะกรรมการ',
    glh: 'เขียน JD ส่งทาง E-Memo / Email โดยมี HR จัดสรรสิทธิ์ และ IT เป็น Admin',
    ours: 'ยื่นผ่านพอร์ทัล AI Enterprise Hub + หัวหน้าสายงานรับรอง โดยมี Process Improvement (รวมทีม DIT/IT) และ HR ร่วมเป็นคณะกรรมการ CoE ประเมิน 100 คะแนน (ผ่าน ≥ 70)',
    advantage: 'แนวทาง HR + Tech เหมือน GLH แต่โปร่งใส ตรวจสอบคะแนนและประวัติย้อนหลังได้',
  },
  {
    topic: 'ระยะทดลองและการวัดผล',
    glh: 'ทดลอง 1 เดือน วัดผลผ่าน Google Calendar (Before/After)',
    ours: 'ทดลอง 90 วัน ดึงวันและชั่วโมงจริงจาก Daily Worklog พร้อมระบบตรวจสิทธิ์ว่าง >30 วัน',
    advantage: 'ตัดปัญหา Ghost Seat และคำนวณ ROI เป็นบาทได้รายฝ่าย',
  },
  {
    topic: 'การขยายความรู้ข้ามกลุ่ม',
    glh: 'ใช้ Claude Team + จัดกิจกรรม BU Sharing / KM Days',
    ours: 'ใช้มาตรฐาน Claude Team เหมือนกันทั้งกลุ่ม พร้อมรองรับ BU Sharing / KM Days ข้ามหน่วยงาน',
    advantage: 'ต่อยอด Shared Projects และคลัง Prompt ร่วมกันในเครือได้ทันที',
  },
] as const;

export const CLAUDE_VS_CHATGPT_ROWS = [
  {
    topic: 'ราคา Standard (รายปี / รายเดือน)',
    claude: '$20 / $25 ต่อที่นั่ง/เดือน',
    chatgpt: '$20–$25 / $30 ต่อที่นั่ง/เดือน',
  },
  {
    topic: 'แพ็กเกจงานหนัก (Heavy Tier)',
    claude: 'Team Premium $100/$125 (โควตาสูงขึ้น 5 เท่า ผสมในทีมเดียวกันได้)',
    chatgpt: 'ระดับ Pro/Credits ~$100–$125 หรือซื้อเครดิตเพิ่มรายพื้นที่',
  },
  {
    topic: 'ความปลอดภัยข้อมูลองค์กร',
    claude: 'Zero Data Training (ไม่นำข้อมูลไปเทรนโมเดล) + DPA + Admin Console',
    chatgpt: 'Zero Data Training + Admin Console',
  },
  {
    topic: 'จุดเด่นเทียบกับงาน 11 ฝ่าย RE&LO',
    claude: 'ภาษาไทยสุภาพเป็นธรรมชาติ อ่านงบการเงิน สัญญา 50–100 หน้าแม่นยำ มี Shared Projects และ Claude Code',
    chatgpt: 'เด่นด้านสร้างภาพและเสียง (Multimodal), Custom GPTs และค้นหาเว็บทั่วไป',
  },
  {
    topic: 'ความสอดคล้องกับกลุ่มบริษัท',
    claude: 'ตรงกับมาตรฐานที่ GLH ใช้ และ Accounting LO เคยมีประสบการณ์ใช้งานมาก่อน',
    chatgpt: 'สามารถเปิดเสริมในหน้า AI Chat (Pay-As-You-Go) ได้ภายหลังหากทีมการตลาดหรือทั่วไปต้องการใช้',
  },
] as const;

export const PREMIUM_VS_FIVE_STANDARD = [
  {
    no: 1,
    title: 'ความต่อเนื่องของบริบทและไฟล์งาน',
    detail:
      'งานพัฒนาซอฟต์แวร์หรือตรวจเอกสารขนาดใหญ่ต้องคุยต่อเนื่องในแชตและ Project เดียว ถ้าสลับ 5 บัญชี Standard พอติดลิมิตต้องล็อกเอาต์ อัปโหลดไฟล์เดิม และอธิบายโจทย์ใหม่ทุกครั้ง',
  },
  {
    no: 2,
    title: 'เพดานงานหนักต่อรอบ 5 ชั่วโมงและ Claude Code',
    detail:
      'Claude Code CLI บน Terminal ใช้ Token สูงต่อครั้ง บัญชี Standard 1 บัญชีจะเต็มภายในไม่กี่คำสั่งและต้องรอรีเซ็ต แต่ Premium ขยายเพดานต่อรอบให้ 5 เท่าในบัญชีเดียวเพื่อทำงานต่อได้ทั้งวัน',
  },
  {
    no: 3,
    title: 'เงื่อนไขผู้ให้บริการ (ToS) และหลัก Audit',
    detail:
      'การเปิด 5 บัญชีให้พนักงาน 1 คนเวียนล็อกอินเพื่อหลบโควตาขัดเงื่อนไขของ Anthropic เสี่ยงถูกระงับ Workspace และผิดหลัก 1 คน = 1 บัญชี ในระเบียบ WI-PI-AI-001',
  },
  {
    no: 4,
    title: 'การจัดสรรเฉพาะกลุ่มที่จำเป็นจริง',
    detail:
      'เราจึงจำกัด Premium ไว้แค่ 3 ที่นั่ง (DIT 2 + Process Improvement 1) ส่วนอีก 17 ที่นั่งใน 9 ฝ่ายงานใช้ Standard ($20) ทั้งหมด เพื่อไม่ให้งบบานเหมือนการเหมา Premium ทุกคน',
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
      'เปิดรับคำขอรอบแรกครบทั้ง 11 ฝ่ายงาน Corporate RE&LO ในรอบทดลอง 90 วัน',
    ],
  },
  {
    phase: 'Q2 – Q3 2027 (เม.ย. – ก.ย.)',
    title: 'วัดผลจริง หมุนเวียนสิทธิ์ และขยายความรู้',
    status: 'ติดตาม ROI',
    items: [
      'ใช้ระบบตรวจสิทธิ์ว่าง (>30 วัน) หมุนเวียนโควตาให้ทีมใน Waiting List',
      'จัดรอบแลกเปลี่ยน Use Case ข้ามหน่วยงานและกลุ่มบริษัท (BU Sharing / KM Days)',
      'ทบทวนผลตอบแทนครึ่งปี เพื่อประเมินความเหมาะสมในการขยายเพิ่มเป็น 35 ที่นั่ง หรือเปิดเติมเครดิต AI Chat กลาง',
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
    title: 'อนุมัติเพดานงบประมาณปี 2027 โมเดล 2 ชั้น (ไม่เกิน 20 ที่นั่ง + AI Chat กลาง)',
    detail:
      'Claude Team เริ่มต้นขั้นต่ำ 2 ที่นั่ง (ขยายได้สูงสุด 150 ที่นั่ง) กรอบ 20 ที่นั่งเป็นเพดานสูงสุดสำหรับทยอยเปิดจ่ายตามจริง สูงสุด 22,400 บ./เดือน (268,800 บ./ปี) + เครดิต AI Chat $200/เดือน (7,000 บ./ด. หรือ 84,000 บ./ปี) รวมเพดานสูงสุด 29,400 บ./เดือน หรือ 352,800 บ./ปี (วางบิลรายปี ไม่รวมภาษี)',
  },
  {
    no: 3,
    title: 'แต่งตั้งคณะกรรมการ AI CoE (Process Improvement + HR)',
    detail:
      'เดินแนวทางเดียวกับ GLH โดยฝ่าย Process Improvement (รวมทีม DIT/IT) ดูแลด้านกระบวนการ ROI และระบบบัญชี ส่วนฝ่าย HR ร่วมคัดกรอง AI JD และขับเคลื่อน Workshop / KM Days พิจารณาตัดรอบทุกวันที่ 15',
  },
  {
    no: 4,
    title: 'อนุมัติแผนปิดช่องว่างระบบก่อน Q1/2027',
    detail: 'เพิ่มระบบให้หัวหน้าสายงานกดอนุมัติในเว็บ และวางรอบตรวจบิล Claude Admin รายเดือนให้ตรงกับทะเบียนสิทธิ์',
  },
] as const;

export const EMAIL_APPROVAL_REPLY_TEXT = `เรียน ทีม Process Improvement และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub สำหรับปี 2027 ครอบคลุมทั้ง 11 ฝ่ายงาน Corporate RE&LO ตามที่เสนอทั้ง 4 ข้อ:
1. อนุมัติกรอบแนวทางการใช้งานและประกาศใช้ระเบียบ WI-PI-AI-001
2. อนุมัติเพดานงบประมาณโมเดล 2 ชั้น: Claude Team เพดานสูงสุด 20 ที่นั่ง (Standard 17 / Premium 3 กรอบสูงสุด 268,800 บาท/ปี โดยทยอยเปิดจ่ายตามจริงเริ่มต้นตั้งแต่ 2 ที่นั่ง รองรับขยายถึง 150 ที่นั่ง) + เครดิต AI Chat กลาง $200/เดือน (84,000 บาท/ปี) รวมเพดานสูงสุด 352,800 บาท/ปี (วางบิลรายปี)
3. เห็นชอบการจัดตั้งคณะกรรมการ AI CoE (ฝ่าย Process Improvement รวมทีม DIT/IT และฝ่าย HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ให้ดำเนินการปรับระบบยืนยันของหัวหน้าสายงานและขั้นตอนตรวจบิลรายเดือนให้พร้อมก่อนเปิดใช้งานใน Q1/2027

ขอให้รายงานความคืบหน้าและผลการใช้งานจริงอีกครั้งในรอบทบทวน Q2/2027`;
