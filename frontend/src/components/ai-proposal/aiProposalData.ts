import { DEPARTMENT_AI_PRESETS } from '../ai-enterprise/aiDepartmentPresets';
import { AI_BAHT_PER_USD, AI_PLANS } from '../ai-enterprise/aiPlans';
import { HOURLY_RATE_THB, WEEKS_PER_MONTH } from '../ai-enterprise/aiRequestForm';

export type ProposalPlanId = 'a' | 'b' | 'c';

export const PROPOSAL_PLAN_ORDER: ProposalPlanId[] = ['a', 'b', 'c'];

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
  chatgptAnnualUsd: 20,
  chatgptMonthlyUsd: 25,
  chatgptPremiumAnnualUsd: 100,
  chatgptPremiumMonthlyUsd: 125,
  chatgptMinSeats: 2,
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

export interface PlanComparisonRow {
  topic: string;
  glh: string;
  ours: string;
  advantage: string;
}

export interface PlanGlhSummaryCard {
  label: string;
  value: string;
  desc: string;
  accent: 'blue' | 'emerald' | 'sky';
}

export interface PlanApprovalItem {
  no: number;
  title: string;
  detail: string;
}

export interface ProposalPlanConfig {
  id: ProposalPlanId;
  code: string;
  shortTitle: string;
  cardTagline: string;
  heroSubtitle: string;
  heroSummary: string;
  heroBadges: string[];
  imagePath: string;
  imageAlt: string;
  visualCaption: string;
  defaults: {
    claudeStandardSeats: number;
    claudePremiumSeats: number;
    chatgptStandardSeats: number;
    chatgptPremiumSeats: number;
    openRouterMonthlyUsd: number;
  };
  monthlyUsd: number;
  monthlyThb: number;
  annualThb: number;
  savingsVsGlhPct: number;
  kpiCoverageValue: string;
  kpiCoverageDesc: string;
  kpiBudgetValue: string;
  kpiBudgetDesc: string;
  roiRange: string;
  roiDesc: string;
  glhSummaryCards: PlanGlhSummaryCard[];
  glhComparisonRows: PlanComparisonRow[];
  departmentBannerNote: string;
  approvalItems: PlanApprovalItem[];
  closingSummaryText: string;
  emailApprovalReplyText: string;
  footerPricingNote: string;
}

export const PROPOSAL_PLANS: Record<ProposalPlanId, ProposalPlanConfig> = {
  a: {
    id: 'a',
    code: 'แผน A',
    shortTitle: 'Claude Team + OpenRouter',
    cardTagline: 'มาตรฐานเดียวกับ GLH · 20 ที่นั่ง + Web UI เต็มรูปแบบ',
    heroSubtitle: 'รวมศูนย์ค่ายเดียว + AI Chat กลางสำหรับพนักงานทุกคน',
    heroSummary:
      'รวมศูนย์การใช้งาน AI ของทั้ง 11 ฝ่ายงาน Corporate RE&LO (199 คน) ด้วย Claude Team 20 ที่นั่ง (Standard 17 + Premium 3) คู่กับ Web UI OpenRouter งบ $200/เดือน ให้พนักงานทุกคนเข้าถึง AI ระดับองค์กรได้อย่างปลอดภัย',
    heroBadges: ['แผน A · มาตรฐานเดียวกับ GLH', 'Claude Team 20 ที่นั่ง', 'OpenRouter $200/ด.'],
    imagePath: '/assets/ai-proposal-2027/plan-a-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน A: Claude Team 20 ที่นั่งเชื่อมต่อกับ OpenRouter Web UI สำหรับ 199 คน',
    visualCaption: '2-Tier Hub: Claude Team 20 ที่นั่ง + OpenRouter $200/ด. (199 คน)',
    defaults: {
      claudeStandardSeats: 17,
      claudePremiumSeats: 3,
      chatgptStandardSeats: 0,
      chatgptPremiumSeats: 0,
      openRouterMonthlyUsd: 200,
    },
    monthlyUsd: 840,
    monthlyThb: 29400,
    annualThb: 352800,
    savingsVsGlhPct: 48,
    kpiCoverageValue: '199 คน + ไม่เกิน 20 ที่นั่ง',
    kpiCoverageDesc: 'Claude Team เริ่มที่ 2–150 ที่นั่ง (ทยอยเปิดตามจริง ไม่ต้องเหมา 20 ทีเดียว)',
    kpiBudgetValue: '≤ 29,400',
    kpiBudgetDesc: 'เพดานสูงสุด ($840/ด. · จ่ายจริงตามที่นั่งที่เปิดใช้ · ประหยัดกว่า GLH 48%)',
    roiRange: '3.4x – 4.8x ROI',
    roiDesc: 'ลดเวลาซ้ำซ้อน ~113 ชม./สัปดาห์ (มูลค่า ~1.71 ลบ./ปี)',
    glhSummaryCards: [
      {
        label: 'ทิศทางเดียวกัน (โมเดล 2 ชั้น)',
        value: 'สอดคล้องกับ GLH',
        desc: 'AI Chat กลางให้ทุกคน 199 คนใช้ ChatGPT/Gemini/Claude + Claude Team 20 ที่นั่งสำหรับงานหลัก',
        accent: 'blue',
      },
      {
        label: 'ประหยัดงบรวม 2 ชั้น',
        value: 'ลดลง 48% ($840 vs $1,600)',
        desc: 'Claude Team ลดลง 36% ($640 vs $1,000) และคุมเพดาน AI Chat OpenRouter ที่ $200/เดือน',
        accent: 'emerald',
      },
      {
        label: 'ความครอบคลุมและระบบคุม',
        value: '199 คน + 20 ที่นั่ง Claude',
        desc: 'ได้ผู้ใช้ Claude Team มากกว่า GLH 2 เท่า พร้อมพอร์ทัล AI Enterprise Hub และ Daily Worklog วัดผลจริง',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'แพ็กเกจฝั่ง Team Seats',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน)',
        ours: 'ผสม Standard 17 + Premium 3 เพดานสูงสุด 20 ที่นั่ง ($640/เดือน) เริ่มเปิดได้ตั้งแต่ 2 ที่นั่งและทยอยจ่ายตามคำขอจริง',
        advantage: 'ไม่ต้องซื้อเหมา 20 ที่นั่งทันที ประหยัดงบ Claude 36% และรองรับคนได้มากกว่า 2 เท่า',
      },
      {
        topic: 'AI สำหรับพนักงานทั่วไป (199 คน)',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'เปิดเติมเครดิต Prepaid $200/เดือน (~7,000 บ.) บนหน้า AI Chat ที่มีอยู่แล้ว ให้พนักงานทั้ง 199 คนใช้ ChatGPT / Claude / Gemini / DeepSeek',
        advantage: 'งบรวมทั้ง 2 ชั้นอยู่ที่ $840/เดือน (~29,400 บ.) ประหยัดกว่า GLH ($1,600/ด.) ถึง 48% และคุมเพดานเครดิตได้ 100%',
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
        ours: 'ทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน) ดึงวันและชั่วโมงจริงจาก Daily Worklog พร้อมระบบตรวจสิทธิ์ว่าง >30 วัน',
        advantage: 'ตัดปัญหา Ghost Seat และคำนวณ ROI เป็นบาทได้รายฝ่าย',
      },
      {
        topic: 'การขยายความรู้ข้ามกลุ่ม',
        glh: 'ใช้ Claude Team + จัดกิจกรรม BU Sharing / KM Days',
        ours: 'ใช้มาตรฐาน Claude Team เหมือนกันทั้งกลุ่ม พร้อมรองรับ BU Sharing / KM Days ข้ามหน่วยงาน',
        advantage: 'ต่อยอด Shared Projects และคลัง Prompt ร่วมกันในเครือได้ทันที',
      },
    ],
    departmentBannerNote:
      'แผน A จัดสรรโควตา 20 ที่นั่งในแพ็กเกจ Claude Team (Standard 17 + Premium 3) พร้อม AI Chat กลาง ($200/ด.) ให้พนักงานทั่วไปทั้ง 199 คน',
    approvalItems: [
      {
        no: 1,
        title: 'อนุมัติกรอบแนวทางและ (ร่าง) ระเบียบ WI-PI-AI-001',
        detail: 'รับรองขั้นตอนขอใช้ การให้คะแนน CoE (ผ่าน ≥ 70) และกติกาหมุนเวียนสิทธิ์เมื่อไม่ใช้งานเกิน 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบประมาณปี 2027 แผน A (ไม่เกิน 20 ที่นั่ง + AI Chat $200/ด.)',
        detail:
          'Claude Team เริ่มต้นขั้นต่ำ 2 ที่นั่ง เพดาน 20 ที่นั่งสูงสุด 22,400 บ./เดือน (268,800 บ./ปี) + เครดิต AI Chat $200/เดือน (7,000 บ./ด. หรือ 84,000 บ./ปี) รวมเพดานสูงสุด 29,400 บ./เดือน หรือ 352,800 บ./ปี (วางบิลรายปี ไม่รวมภาษี)',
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
    ],
    closingSummaryText:
      'หากเห็นชอบตามแนวทาง แผน A และกรอบงบประมาณเพดานสูงสุด 29,400 บาท/เดือน (352,800 บาท/ปี) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมล หรือเปิดดูหน้าจอระบบจริงที่พัฒนาไว้แล้วได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Process Improvement และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub สำหรับปี 2027 (แผน A: Claude Team + OpenRouter) ครอบคลุมทั้ง 11 ฝ่ายงาน Corporate RE&LO ตามที่เสนอทั้ง 4 ข้อ:
1. อนุมัติกรอบแนวทางการใช้งานและ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001 (แนบมาพร้อมกัน สามารถปรับปรุงได้ตามความเหมาะสม)
2. อนุมัติเพดานงบประมาณโมเดล 2 ชั้น: Claude Team เพดานสูงสุด 20 ที่นั่ง (Standard 17 / Premium 3 กรอบสูงสุด 268,800 บาท/ปี โดยทยอยเปิดจ่ายตามจริง) + เครดิต AI Chat กลาง $200/เดือน (84,000 บาท/ปี) รวมเพดานสูงสุด 352,800 บาท/ปี (วางบิลรายปี)
3. เห็นชอบการจัดตั้งคณะกรรมการ AI CoE (ฝ่าย Process Improvement รวมทีม DIT/IT และฝ่าย HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ให้ดำเนินการปรับระบบยืนยันของหัวหน้าสายงานและขั้นตอนตรวจบิลรายเดือนให้พร้อมก่อนเปิดใช้งานใน Q1/2027

ขอให้รายงานความคืบหน้าและผลการใช้งานจริงอีกครั้งในรอบทบทวน Q2/2027`,
    footerPricingNote: 'แผน A: ราคาอ้างอิง Anthropic Team Plan + OpenRouter Prepaid (35 บาท/ดอลลาร์ ไม่รวมภาษี)',
  },

  b: {
    id: 'b',
    code: 'แผน B',
    shortTitle: '2 ค่ายหลัก + Web UI ประหยัด',
    cardTagline: 'เลือก Claude / ChatGPT อิสระ + คง Web UI โมเดลคุ้มค่า',
    heroSubtitle: 'เปิดกว้าง 2 ค่ายหลัก + Web UI งบประหยัด (Gemini Flash Lite, DeepSeek, GLM, MiniMax)',
    heroSummary:
      'แต่ละฝ่ายเลือกใช้งาน Claude Team หรือ ChatGPT Team ได้อย่างอิสระในโควตา 20 ที่นั่ง พร้อมคงหน้า Web UI OpenRouter ด้วยงบเบาเพียง $50–$100/เดือน เน้นโมเดลคุ้มค่า (Gemini Flash Lite, DeepSeek, GLM, MiniMax) ให้พนักงาน 199 คนใช้งานได้อย่างปลอดภัย',
    heroBadges: ['แผน B · สมดุล 2 ค่าย + Web UI เบา', '20 ที่นั่ง (เลือกค่ายอิสระ)', 'OpenRouter $50–$100/ด.'],
    imagePath: '/assets/ai-proposal-2027/plan-b-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน B: Claude Team และ ChatGPT Team คู่ขนาน พร้อม Gateway OpenRouter งบประหยัด',
    visualCaption: 'Balanced Dual-Team: Claude (11) + ChatGPT (9) + OpenRouter Lite ($75/ด.)',
    defaults: {
      claudeStandardSeats: 9,
      claudePremiumSeats: 2,
      chatgptStandardSeats: 8,
      chatgptPremiumSeats: 1,
      openRouterMonthlyUsd: 75,
    },
    monthlyUsd: 715,
    monthlyThb: 25025,
    annualThb: 300300,
    savingsVsGlhPct: 55,
    kpiCoverageValue: '199 คน + ไม่เกิน 20 ที่นั่ง',
    kpiCoverageDesc: 'เลือกค่าย Claude หรือ ChatGPT อิสระ (17 Std + 3 Prem) + Web UI โมเดลประหยัด',
    kpiBudgetValue: '≤ 25,025',
    kpiBudgetDesc: 'เพดานเริ่มต้น ($715/ด. · ปรับ OpenRouter $50–$100 ได้ · ประหยัดกว่า GLH 55%)',
    roiRange: '4.0x – 5.7x ROI',
    roiDesc: 'ลดเวลาซ้ำซ้อน ~113 ชม./สัปดาห์ ในงบที่ประหยัดกว่าแผนเดิม 15%',
    glhSummaryCards: [
      {
        label: 'อิสระในการเลือกเครื่องมือ',
        value: '2 ค่ายหลัก (Claude + ChatGPT)',
        desc: 'ไม่ล็อกค่ายเดียวเหมือน GLH แต่ละฝ่ายเลือก Claude Team หรือ ChatGPT Business (ราคา Std $20 / Prem $100 เท่ากันทั้งคู่)',
        accent: 'blue',
      },
      {
        label: 'ประหยัดงบรวม 2 ชั้น',
        value: 'ลดลง 55% ($715 vs $1,600)',
        desc: 'งบ Teams 20 ที่นั่ง (17 Std + 3 Prem) $640 + OpenRouter Lite $50–$100 (ตัวอย่าง $75) ถูกกว่า GLH กว่าครึ่ง',
        accent: 'emerald',
      },
      {
        label: 'ไม่ทิ้งพนักงานทั่วไป 199 คน',
        value: 'Web UI โมเดลประหยัด',
        desc: 'ใช้ Gemini Flash Lite, DeepSeek, GLM, MiniMax บนหน้า AI Chat เดิม ช่วยลดความเสี่ยงพนักงานนำข้อมูลบริษัทไปวางในเว็บฟรีส่วนตัว',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'ความยืดหยุ่นของแพ็กเกจ Team',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน) ล็อกค่ายเดียว',
        ours: 'เปิดทั้ง Claude Team และ ChatGPT Business รวม 20 ที่นั่ง (17 Std × $20 + 3 Prem × $100 = $640/ด.) ให้แต่ละฝ่ายเลือกค่ายและระดับที่นั่งได้อิสระ',
        advantage: 'รองรับงานหลากหลายกว่า (ทั้งโค้ด/เอกสารยาวของ Claude และภาพ/เสียง/Codex ของ ChatGPT) ในงบน้อยกว่า GLH 36%',
      },
      {
        topic: 'AI สำหรับพนักงานทั่วไป (199 คน)',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'ลดงบ AI Chat กลางเหลือ $50–$100/เดือน (~1,750–3,500 บ.) โดยตั้งค่าโมเดลราคาประหยัดคุณภาพสูง (Gemini Flash Lite, DeepSeek, GLM, MiniMax) แทนรุ่นแพง',
        advantage: 'ประหยัดกว่างบ Web UI ของ GLH ถึง 83–92% แต่ยังคงมีพื้นที่ปลอดภัยให้พนักงาน 199 คนใช้งาน',
      },
      {
        topic: 'งบรวมทั้งโครงการเทียบกับ GLH',
        glh: '$1,600/เดือน (~56,000 บ./เดือน)',
        ours: '$690–$740/เดือน (ค่ากลาง $715/ด. ≈ 25,025 บ./ด.) คุมเพดานเครดิตแบบ Prepaid เติมเท่าที่ตั้งงบ',
        advantage: 'ประหยัดงบรวมถึง 55% โดยยังคงหลักการ 2 ชั้นครบถ้วน',
      },
      {
        topic: 'ขั้นตอน CoE และการวัดผล ROI',
        glh: 'E-Memo + ทดลอง 1 เดือนผ่าน Google Calendar',
        ours: 'พอร์ทัล AI Enterprise Hub + เกณฑ์ CoE 100 คะแนน (ผ่าน ≥ 70) + ทดลอง 30 วันดึงผลจาก Daily Worklog',
        advantage: 'วัดผลได้จริงทั้ง 2 ค่ายและหมุนเวียนสิทธิ์ว่าง >30 วันได้ทันที',
      },
      {
        topic: 'การบริหารจัดการ 2 Admin Console',
        glh: 'ดูแลเฉพาะ Claude Admin',
        ours: 'IT/PI ดูแล Admin Console ของทั้ง Claude และ ChatGPT ผ่านทะเบียนสิทธิ์กลางใน Worklog Newgen',
        advantage: 'รวมการติดตามอายุสิทธิ์ 30 วันและ Ghost Seat ไว้ในระบบเดียว ไม่ตกหล่น',
      },
    ],
    departmentBannerNote:
      'แผน B คงโควตา 20 ที่นั่งรวมทั้ง 11 ฝ่ายงาน โดยแต่ละฝ่ายสามารถระบุเลือกค่าย Claude Team หรือ ChatGPT Business (Std $20 / Prem $100) ได้อิสระ',
    approvalItems: [
      {
        no: 1,
        title: 'อนุมัติกรอบแนวทาง 2 ค่ายหลัก และ (ร่าง) ระเบียบ WI-PI-AI-001',
        detail: 'อนุญาตให้แต่ละฝ่ายเลือกใช้ Claude Team หรือ ChatGPT Business ได้ตามลักษณะงาน ภายใต้เกณฑ์ CoE (ผ่าน ≥ 70) และกติกาตรวจสิทธิ์ว่าง > 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบประมาณ แผน B (20 ที่นั่ง 2 ค่าย + OpenRouter งบเบา $50–$100/ด.)',
        detail:
          'กรอบ Teams 20 ที่นั่ง (17 Std + 3 Prem = 22,400 บ./ด.) + เครดิต OpenRouter Lite $75/ด. (ช่วง $50–$100 หรือ 1,750–3,500 บ./ด.) รวมเพดานตั้งต้น 25,025 บ./เดือน หรือ 300,300 บ./ปี (วางบิลรายปี ไม่รวมภาษี)',
      },
      {
        no: 3,
        title: 'แต่งตั้งคณะกรรมการ AI CoE (Process Improvement + HR)',
        detail:
          'ดูแลการจัดสรรโควตาข้าม 2 ค่ายให้เหมาะสมกับ JD ของแต่ละฝ่าย และจัดรอบแลกเปลี่ยนความรู้ KM Days ทั้งฝั่ง Claude และ ChatGPT',
      },
      {
        no: 4,
        title: 'ปรับระบบพอร์ทัลและตั้งค่าโมเดลประหยัดบน AI Chat กลาง',
        detail: 'เพิ่มช่องเลือกค่ายในฟอร์มคำขอ และตั้งค่า Default Model ในหน้า AI Chat เป็น Gemini 3.1 Flash Lite พร้อมกลุ่มโมเดลคุ้มค่า (DeepSeek V4.1 Flash, GLM 5.3 Flash, MiniMax M3.1 Flash, Claude Haiku 5.5) เพื่อคุมงบ $50–$100/ด.',
      },
    ],
    closingSummaryText:
      'หากเห็นชอบตามแนวทาง แผน B (เปิดอิสระ 2 ค่ายหลัก + Web UI OpenRouter งบเบา $75/ด. รวม 25,025 บ./ด.) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมลได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Process Improvement และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub สำหรับปี 2027 (แผน B: Claude Team + ChatGPT Business + OpenRouter งบประหยัด) ครอบคลุมทั้ง 11 ฝ่ายงาน Corporate RE&LO ตามที่เสนอทั้ง 4 ข้อ:
1. อนุมัติกรอบแนวทางการใช้งานแบบเปิดกว้าง 2 ค่าย (Claude Team / ChatGPT Business) และ (ร่าง) ระเบียบปฏิบัติ WI-PI-AI-001
2. อนุมัติเพดานงบประมาณโมเดล 2 ชั้น: สิทธิ์ระดับทีมไม่เกิน 20 ที่นั่ง (17 Std + 3 Prem = 22,400 บาท/เดือน โดยทยอยเปิดจ่ายตามจริง) + เครดิต AI Chat กลางงบประหยัด $75/เดือน (กรอบ $50–$100/ด. เน้นโมเดลคุ้มค่า Gemini/DeepSeek/GLM/MiniMax ≈ 31,500 บาท/ปี) รวมเพดานตั้งต้น 300,300 บาท/ปี (วางบิลรายปี)
3. เห็นชอบการจัดตั้งคณะกรรมการ AI CoE (ฝ่าย Process Improvement รวมทีม DIT/IT และฝ่าย HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ให้ดำเนินการปรับระบบเลือกค่ายและตั้งค่าโมเดลประหยัดในหน้า AI Chat ให้พร้อมก่อนเปิดใช้งานใน Q1/2027

ขอให้รายงานความคืบหน้าและผลการใช้งานจริงอีกครั้งในรอบทบทวน Q2/2027`,
    footerPricingNote: 'แผน B: ราคาอ้างอิง Anthropic Team + OpenAI ChatGPT Business (Std $20 / Prem $100 รายปี) + OpenRouter Lite (35 บาท/ดอลลาร์)',
  },

  c: {
    id: 'c',
    code: 'แผน C',
    shortTitle: '2 ค่ายหลักล้วน (ตัด Web UI)',
    cardTagline: 'Claude Team + ChatGPT Team เท่านั้น · คุมงบเฉพาะคนใช้จริง',
    heroSubtitle: 'เน้นเฉพาะ Team License 2 ค่ายหลัก · ไม่เสียค่า Web UI กลาง',
    heroSummary:
      'ตัดงบ Web UI OpenRouter ออกทั้งหมด เพื่อทุ่มงบประมาณให้กับทีมที่ยื่นขอสิทธิ์จริงผ่านเกณฑ์ CoE โดยให้แต่ละฝ่ายเลือก Claude Team หรือ ChatGPT Business ได้อย่างอิสระ 20 ที่นั่ง (17 Std + 3 Prem) ลดค่าใช้จ่ายรวมลงเหลือ $640/เดือน',
    heroBadges: ['แผน C · เน้น 2 ค่ายหลักล้วน', '20 ที่นั่ง (เลือกค่ายอิสระ)', 'ตัด Web UI OpenRouter ออก'],
    imagePath: '/assets/ai-proposal-2027/plan-c-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน C: Claude Team และ ChatGPT Business 2 แพลตฟอร์มหลักแบบปิดเฉพาะผู้ได้รับสิทธิ์',
    visualCaption: 'Pure Dual-Team: Claude (11) + ChatGPT (9) · Zero Web UI Overhead',
    defaults: {
      claudeStandardSeats: 9,
      claudePremiumSeats: 2,
      chatgptStandardSeats: 8,
      chatgptPremiumSeats: 1,
      openRouterMonthlyUsd: 0,
    },
    monthlyUsd: 640,
    monthlyThb: 22400,
    annualThb: 268800,
    savingsVsGlhPct: 60,
    kpiCoverageValue: 'ไม่เกิน 20 ที่นั่ง (เฉพาะผู้ได้รับสิทธิ์)',
    kpiCoverageDesc: 'เลือกค่าย Claude หรือ ChatGPT อิสระ (17 Std + 3 Prem) · คนทั่วไปใช้ Free Tier ตามกฎ PDPA',
    kpiBudgetValue: '≤ 22,400',
    kpiBudgetDesc: 'เพดานสูงสุด ($640/ด. · ตัดงบ Web UI ออก · ประหยัดกว่า GLH 60%)',
    roiRange: '4.5x – 6.4x ROI',
    roiDesc: 'งบต่ำที่สุดใน 3 แผน จ่ายเฉพาะผู้ใช้งานจริงที่มี AI JD ชัดเจน',
    glhSummaryCards: [
      {
        label: 'อิสระเต็มที่สำหรับผู้ใช้งานจริง',
        value: '2 ค่ายหลัก (Claude + ChatGPT)',
        desc: 'แต่ละฝ่ายเลือกค่ายและระดับที่นั่ง (Std $20 / Prem $100) ได้เอง ไม่บังคับค่ายเดียวเหมือน GLH',
        accent: 'blue',
      },
      {
        label: 'ประหยัดงบสูงสุด',
        value: 'ลดลง 60% ($640 vs $1,600)',
        desc: 'ตัดงบ Web UI กลาง ($600 ของ GLH / $200 ของแผนเดิม) ออกทั้งหมด เหลือเฉพาะค่าที่นั่งทีม 17 Std + 3 Prem',
        accent: 'emerald',
      },
      {
        label: 'ข้อแลกเปลี่ยน (Trade-off)',
        value: 'คนทั่วไปใช้ Free Tier ส่วนตัว',
        desc: 'ลดภาระดูแล Web UI กลาง แต่ต้องกำชับกฎ PDPA Masking สำหรับพนักงานที่ยังไม่ได้รับสิทธิ์ทีม',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'แพ็กเกจฝั่ง Team Seats',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน)',
        ours: 'Claude Team + ChatGPT Business รวม 20 ที่นั่ง (17 Std × $20 + 3 Prem × $100 = $640/ด.) ให้แต่ละฝ่ายเลือกค่ายเองได้',
        advantage: 'ได้ผู้ใช้งานจริงมากกว่า GLH 2 เท่า ในงบฝั่ง Team ที่ถูกกว่า 36% และไม่ล็อกค่ายเดียว',
      },
      {
        topic: 'Web UI สำหรับพนักงานทั่วไป',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'ตัดงบ Web UI กลางออก ($0) เนื่องจากพนักงานทั่วไปมักคุ้นเคยกับเว็บฟรีส่วนตัวอยู่แล้ว และให้ยื่นขอ Team License เมื่อมีงานจริง',
        advantage: 'ประหยัดงบส่วนกลางได้ทันที $600/ด. เมื่อเทียบ GLH (และไม่ต้องดูแลระบบเติมเครดิตกลาง)',
      },
      {
        topic: 'งบรวมทั้งโครงการ',
        glh: '$1,600/เดือน (~56,000 บ./เดือน)',
        ours: '$640/เดือน (~22,400 บ./ด. หรือ 268,800 บ./ปี) ต่ำที่สุดในทั้ง 3 แผน',
        advantage: 'ประหยัดกว่างบรวมของ GLH ถึง 60% จ่ายเฉพาะผู้ที่ผ่านเกณฑ์ CoE เท่านั้น',
      },
      {
        topic: 'การกำกับดูแลข้อมูล (PDPA)',
        glh: 'คุมผ่านระบบกลางและนโยบาย',
        ours: 'สิทธิ์ Team 20 ที่นั่งได้ Zero Data Training 100% ส่วนพนักงานทั่วไปยึดตามประกาศห้ามป้อนข้อมูลลับ/PDPA ลงเว็บสาธารณะ',
        advantage: 'แยกขอบเขตชัดเจน: งานที่มีข้อมูลองค์กรต้องทำผ่านบัญชี Team เท่านั้น',
      },
      {
        topic: 'ระยะทดลองและการวัดผล',
        glh: 'ทดลอง 1 เดือน วัดผลผ่าน Google Calendar',
        ours: 'ทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน) วัดชั่วโมงจริงจาก Daily Worklog และดึงสิทธิ์คืนหากไม่ใช้งาน > 30 วัน',
        advantage: 'มั่นใจได้ว่าทุกบาทที่จ่ายไปเกิดการใช้งานจริง 100%',
      },
    ],
    departmentBannerNote:
      'แผน C จัดสรรโควตา 20 ที่นั่งเฉพาะผู้ผ่านเกณฑ์ CoE โดยเลือกใช้ Claude Team หรือ ChatGPT Business (Std $20 / Prem $100) ได้อิสระ (ไม่มี Web UI กลาง)',
    approvalItems: [
      {
        no: 1,
        title: 'อนุมัติกรอบแนวทาง 2 ค่ายหลัก และ (ร่าง) ระเบียบ WI-PI-AI-001',
        detail: 'เปิดให้ฝ่ายงานเลือกใช้ Claude Team หรือ ChatGPT Business ตามความเหมาะสม ภายใต้เกณฑ์ CoE (ผ่าน ≥ 70) และกติกาตรวจสิทธิ์ว่าง > 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบประมาณ แผน C (20 ที่นั่ง 2 ค่าย · ตัด Web UI กลาง)',
        detail:
          'กรอบ 20 ที่นั่งรวม 2 ค่าย (17 Std + 3 Prem) สูงสุด 22,400 บ./เดือน หรือ 268,800 บ./ปี โดยทยอยเปิดจ่ายตามจริง และไม่ตั้งงบ OpenRouter Web UI (วางบิลรายปี ไม่รวมภาษี)',
      },
      {
        no: 3,
        title: 'แต่งตั้งคณะกรรมการ AI CoE (Process Improvement + HR)',
        detail:
          'คัดกรองคำขอและกำกับดูแลการใช้เครื่องมือฟรีของพนักงานทั่วไปให้เป็นไปตามนโยบาย PDPA อย่างเคร่งครัด',
      },
      {
        no: 4,
        title: 'ปรับระบบพอร์ทัลและทะเบียนสิทธิ์ 2 ค่าย',
        detail: 'เพิ่มช่องเลือกค่ายในระบบคำขอ และเชื่อมรอบตรวจบิลทั้ง Claude Admin และ ChatGPT Workspace รายเดือน',
      },
    ],
    closingSummaryText:
      'หากเห็นชอบตามแนวทาง แผน C (เน้น 2 ค่ายหลักล้วน 20 ที่นั่ง ตัดงบ Web UI ออก รวม 22,400 บ./ด.) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมลได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Process Improvement และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub สำหรับปี 2027 (แผน C: Claude Team + ChatGPT Business เท่านั้น) ครอบคลุมทั้ง 11 ฝ่ายงาน Corporate RE&LO ตามที่เสนอทั้ง 4 ข้อ:
1. อนุมัติกรอบแนวทางการใช้งานแบบเปิดกว้าง 2 ค่าย (Claude Team / ChatGPT Business) และ (ร่าง) ระเบียบปฏิบัติ WI-PI-AI-001
2. อนุมัติเพดานงบประมาณเฉพาะสิทธิ์ระดับทีมไม่เกิน 20 ที่นั่ง (17 Std + 3 Prem = 22,400 บาท/เดือน หรือ 268,800 บาท/ปี โดยทยอยเปิดจ่ายตามจริง) และงดตั้งงบ Web UI OpenRouter กลาง
3. เห็นชอบการจัดตั้งคณะกรรมการ AI CoE (ฝ่าย Process Improvement รวมทีม DIT/IT และฝ่าย HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ให้ดำเนินการปรับระบบเลือกค่ายและกติกาตรวจบิลทั้ง 2 ค่ายให้พร้อมก่อนเปิดใช้งานใน Q1/2027

ขอให้รายงานความคืบหน้าและผลการใช้งานจริงอีกครั้งในรอบทบทวน Q2/2027`,
    footerPricingNote: 'แผน C: ราคาอ้างอิง Anthropic Team + OpenAI ChatGPT Business (Std $20 / Prem $100 รายปี · 35 บาท/ดอลลาร์ ไม่รวมภาษี)',
  },
};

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
      'ลองใช้งานเบื้องต้นหรือเตรียม Use Case จริงก่อนยื่นขอสิทธิ์ระดับทีม',
      'เลือกแพ็กเกจที่เหมาะกับงาน (Standard สำหรับงานประจำวัน หรือ Premium สำหรับงานโค้ด/วิเคราะห์หนักทั้งวัน)',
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
      'คะแนน 70 ขึ้นไปจึงได้รับอนุมัติเข้าใช้งานช่วงทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วันเมื่อใช้งานจริง)',
      'หากโควตาเต็ม 20 ที่นั่ง คำขอที่ผ่านเกณฑ์จะถูกจัดเข้าคิวรอ (Waiting List)',
    ],
  },
  {
    step: 3,
    id: 'execution',
    title: 'ออกบัญชี',
    shortDesc: 'ผู้ดูแลออกบัญชี และเริ่มนับอายุสิทธิ์',
    badge: 'ทดลอง 30 วัน',
    owner: 'ผู้ดูแลระบบ (IT / Admin) และผู้ได้รับสิทธิ์',
    summary:
      'ผู้ดูแลบันทึกทะเบียนบัญชีในระบบและเชิญเข้า Workspace องค์กร ตั้งแต่วันที่ออกบัญชี ระบบจะสร้างโครงการใน Daily Worklog เพื่อใช้วัดผลจริง',
    bullets: [
      '1 บัญชีต่อ 1 พนักงาน (ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง) และห้ามแชร์รหัสผ่านให้บุคคลอื่น',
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
      'แพ็กเกจ Team ระดับองค์กร (ทั้ง Claude Team และ ChatGPT Team) ไม่นำข้อมูลองค์กรไปเทรนโมเดล',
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

export const CLAUDE_VS_CHATGPT_ROWS = [
  {
    topic: 'ที่นั่ง Standard (รายปี / รายเดือน)',
    claude: '$20 / $25 ต่อที่นั่ง/เดือน (งานประจำวัน)',
    chatgpt: '$20 / $25 ต่อที่นั่ง/เดือน (ใช้งาน ChatGPT, Work & Codex ตามรอบ 5 ชม.)',
  },
  {
    topic: 'ที่นั่ง Premium (งานหนัก · ผสมในทีมได้)',
    claude: '$100 / $125 ต่อที่นั่ง/เดือน (โควตาสูงขึ้น 5 เท่า + Claude Code)',
    chatgpt: '$100 / $125 ต่อที่นั่ง/เดือน (โควตาสูงขึ้นมาก ไม่ติดลิมิต 5 ชม. + Codex)',
  },
  {
    topic: 'ความปลอดภัยข้อมูลองค์กร',
    claude: 'Zero Data Training (ไม่นำข้อมูลไปเทรนโมเดล) + DPA + Admin Console',
    chatgpt: 'Zero Data Training (ไม่นำข้อมูลไปเทรนโมเดล) + Admin Console',
  },
  {
    topic: 'จุดเด่นเทียบกับงาน 11 ฝ่าย RE&LO',
    claude: 'ภาษาไทยสุภาพเป็นธรรมชาติ อ่านงบการเงิน สัญญา 50–100 หน้าแม่นยำ มี Shared Projects และ Claude Code',
    chatgpt: 'เด่นด้านสร้างภาพและเสียง (Multimodal), Custom GPTs, Deep Research และ Codex',
  },
  {
    topic: 'ความสอดคล้องกับกลุ่มบริษัท',
    claude: 'ตรงกับมาตรฐานที่ GLH ใช้ และ Accounting LO เคยมีประสบการณ์ใช้งานมาก่อน',
    chatgpt: 'ราคาเท่ากันทุก tier สามารถให้ฝ่ายที่ถนัดเลือกใช้ได้อิสระในแผน B/C',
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
      'เราจึงจำกัด Premium ไว้แค่ 3 ที่นั่ง (DIT 2 + Process Improvement 1) ส่วนที่เหลือใช้ Standard ($20) ทั้งสองค่าย เพื่อไม่ให้งบบานเหมือนการเหมา Premium ทุกคน',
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
      'เปิดรับคำขอรอบแรกครบทั้ง 11 ฝ่ายงาน Corporate RE&LO ในรอบทดลอง 30 วัน',
    ],
  },
  {
    phase: 'Q2 – Q3 2027 (เม.ย. – ก.ย.)',
    title: 'วัดผลจริง · หมุนเวียนสิทธิ์ · ขยายความรู้',
    status: 'ติดตาม ROI',
    items: [
      'ใช้ระบบตรวจสิทธิ์ว่าง (>30 วัน) หมุนเวียนโควตาให้ทีมใน Waiting List',
      'จัดรอบแลกเปลี่ยน Use Case ข้ามหน่วยงานและกลุ่มบริษัท (BU Sharing / KM Days)',
      'ทบทวนผลตอบแทนครึ่งปี เพื่อประเมินความเหมาะสมในการขยายเพิ่มเป็น 35 ที่นั่ง หรือปรับสัดส่วนงบ',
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
