import { DEPARTMENT_AI_PRESETS } from '../ai-enterprise/aiDepartmentPresets';
import { AI_BAHT_PER_USD, AI_PLANS } from '../ai-enterprise/aiPlans';
import { HOURLY_RATE_THB, WEEKS_PER_MONTH } from '../ai-enterprise/aiRequestForm';

export type ProposalPlanId = 'a' | 'b' | 'c';

export const PROPOSAL_PLAN_ORDER: ProposalPlanId[] = ['a', 'b', 'c'];

export const PROPOSAL_CONSTANTS = {
  teamMinSeats: 2,
  teamMaxSeats: 150,
  pilotTotalSeats: 20,
  pilotStandardSeats: 15,
  pilotPremiumSeats: 5,
  initialLaunchSeats: 4,
  initialLaunchStdSeats: 2,
  initialLaunchPremSeats: 2,
  initialLaunchMonthlyUsd: 271,
  initialLaunchMonthlyThb: 9475,
  initialLaunchAnnualThb: 113700,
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

export const INITIAL_LAUNCH_BREAKDOWN = [
  {
    vendor: 'ChatGPT Pro (Individual · ยังไม่เปิด Team)',
    unit: 'DIT · 1 License (From THB 3,350/ด.)',
    seatsLabel: '1 License (Prem)',
    monthlyUsd: 96,
    monthlyThb: 3350,
    annualThb: 40200,
  },
  {
    vendor: 'Claude Team (รายเดือน · 3 License)',
    unit: 'IMP Prem 1 · Accounting Holding Std 2',
    seatsLabel: '3 License ($175/ด.)',
    monthlyUsd: 175,
    monthlyThb: 6125,
    annualThb: 73500,
  },
] as const;

/** HR latest manpower table (RE&LO group) split into office (Lv.1-6) vs field/worker (Lv.7-9). */
export const RELO_HEADCOUNT_GROUPS = [
  { key: 'corp', label: 'Corporate LO&RE', total: 174, officeLv1to6: 145, fieldLv7to9: 29 },
  { key: 'po', label: 'President Office (รวม IMP)', total: 18, officeLv1to6: 18, fieldLv7to9: 0 },
  { key: 'housing', label: 'Real Estate – Housing', total: 177, officeLv1to6: 84, fieldLv7to9: 93 },
  { key: 'commercial', label: 'Real Estate – Commercial', total: 107, officeLv1to6: 27, fieldLv7to9: 80 },
  { key: 'ip', label: 'Real Estate – Industrial Park', total: 89, officeLv1to6: 37, fieldLv7to9: 52 },
  { key: 'residential', label: 'Real Estate – Residential*', total: 74, officeLv1to6: 18, fieldLv7to9: 56 },
  { key: 'others', label: 'Others (CMP / Coconut / COOP / GRM)*', total: 63, officeLv1to6: 46, fieldLv7to9: 17 },
] as const;

export const RELO_TOTAL_HEADCOUNT = RELO_HEADCOUNT_GROUPS.reduce((sum, g) => sum + g.total, 0);
export const RELO_TOTAL_OFFICE = RELO_HEADCOUNT_GROUPS.reduce((sum, g) => sum + g.officeLv1to6, 0);
export const RELO_TOTAL_FIELD = RELO_HEADCOUNT_GROUPS.reduce((sum, g) => sum + g.fieldLv7to9, 0);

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
  recommended?: boolean;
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
  /** Headline ceiling values (Monthly billing · 15 Std + 5 Prem). */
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
    cardTagline: 'มาตรฐานเดียวกับ GLH · 20 ที่นั่ง + Web UI งบเต็ม $200',
    heroSubtitle: 'รวมศูนย์ค่ายเดียว + AI Chat กลางวงเงินเต็มสำหรับกลุ่ม RE&LO',
    heroSummary:
      'ครอบคลุมกลุ่ม RE&LO ด้วยเพดาน Claude Team 20 ที่นั่ง (15 Standard + 5 Premium) คู่กับ Web UI OpenRouter งบ $200/เดือน โดยเริ่มเปิดใช้งานจริง 4 บัญชีแรก (2 Standard + 2 Premium = $300/เดือน) และทยอยขยายตามคำขอที่ผ่านเกณฑ์ CoE',
    heroBadges: ['แผน A · มาตรฐานเดียวกับ GLH', 'เพดาน 20 ที่นั่ง (15 Std + 5 Prem)', 'OpenRouter $200/ด.'],
    imagePath: '/assets/ai-proposal-2027/plan-a-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน A: Claude Team 20 ที่นั่งเชื่อมต่อกับ OpenRouter Web UI สำหรับกลุ่ม RE&LO',
    visualCaption: '2-Tier Hub: 15 Std + 5 Prem + OpenRouter $200/ด. (เริ่มเปิดจริง 4 บัญชี)',
    defaults: {
      claudeStandardSeats: 15,
      claudePremiumSeats: 5,
      chatgptStandardSeats: 0,
      chatgptPremiumSeats: 0,
      openRouterMonthlyUsd: 200,
    },
    monthlyUsd: 1200,
    monthlyThb: 42000,
    annualThb: 504000,
    savingsVsGlhPct: 25,
    kpiCoverageValue: 'เริ่ม 4 / เพดาน 20 ที่นั่ง',
    kpiCoverageDesc: '2 Standard + 2 Premium (15 Std + 5 Prem · วางบิลรายเดือน · ทั่วทั้งกลุ่ม RE&LO)',
    kpiBudgetValue: '≤ 42,000',
    kpiBudgetDesc: 'เพดานรายเดือน $1,200/ด. · เริ่มจริง 4 บัญชี = $300/ด. (10,500 บ.) · ต่ำกว่า GLH 25%',
    roiRange: '2.4x – 3.4x ROI',
    roiDesc: 'ลดเวลาซ้ำซ้อน ~113 ชม./สัปดาห์ เมื่อใช้งานเต็มเพดาน 20 ที่นั่ง',
    glhSummaryCards: [
      {
        label: 'ทิศทางเดียวกัน (โมเดล 2 ชั้น)',
        value: 'สอดคล้องกับ GLH',
        desc: 'Claude Team สูงสุด 20 ที่นั่ง + AI Chat กลาง OpenRouter $200/เดือนสำหรับพนักงานทั่วไป',
        accent: 'blue',
      },
      {
        label: 'ต่ำกว่าเพดานงบ GLH',
        value: 'ลดลง 25% ($1,200 vs $1,600)',
        desc: 'เพดานรายเดือน 42,000 บ./ด. (504,000 บ./ปี) แต่ช่วงแรกเปิดใช้จริงแค่ 4 บัญชี ($300/ด.)',
        accent: 'emerald',
      },
      {
        label: 'คุมง่ายด้วย 2 ระบบคู่ขนาน',
        value: 'Hub เรา + Admin Console',
        desc: 'ตรวจคะแนน CoE, Worklog ROI และรอบ 30 วันบนเว็บเรา คู่กับการเปิด-ปิดสิทธิ์ใน Claude Admin',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'แพ็กเกจฝั่ง Team Seats (รายเดือน)',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน)',
        ours: '15 Standard ($25) + 5 Premium ($125) เพดาน 20 ที่นั่ง ($1,000/ด.) แต่ทยอยเปิดจ่ายจริงเริ่มที่ 4 บัญชี ($300/ด.)',
        advantage: 'ไม่จ่ายเหมา 20 ที่นั่งทันที ได้จำนวนคนรองรับมากกว่า GLH 2 เท่าในงบฝั่ง Team เท่ากัน',
      },
      {
        topic: 'AI สำหรับพนักงานทั่วไป (RE&LO)',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'เติมเครดิต Prepaid $200/เดือน (~7,000 บ.) บนหน้า AI Chat ที่มีอยู่แล้ว',
        advantage: 'งบเพดานรวม $1,200/เดือน ประหยัดกว่า GLH ($1,600/ด.) ถึง 25%',
      },
      {
        topic: 'ขั้นตอนขออนุมัติสิทธิ์และคณะทำงาน',
        glh: 'เขียน JD ส่งทาง E-Memo / Email โดยมี HR จัดสรรสิทธิ์ และ IT เป็น Admin',
        ours: 'ยื่นผ่านพอร์ทัล AI Enterprise Hub + หัวหน้าสายงานรับรอง โดย AI CoE (IMP รวม DIT/IT และ HR) ประเมิน ≥ 70/100',
        advantage: 'แนวทาง HR + Tech เหมือน GLH แต่โปร่งใสและตรวจคะแนนย้อนหลังได้บนเว็บ',
      },
      {
        topic: 'ระยะทดลองและการวัดผล',
        glh: 'ทดลอง 1 เดือน วัดผลผ่าน Google Calendar (Before/After)',
        ours: 'ทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน) ดึงชั่วโมงจริงจาก Daily Worklog พร้อมแจ้งเตือนสิทธิ์ว่าง >30 วัน',
        advantage: 'ตัดปัญหา Ghost Seat และคำนวณความคุ้มค่าได้จริงรายเดือน',
      },
      {
        topic: 'การขยายความรู้ข้ามกลุ่ม',
        glh: 'ใช้ Claude Team + จัดกิจกรรม BU Sharing / KM Days',
        ours: 'ใช้มาตรฐาน Claude Team เหมือนกันทั้งกลุ่ม พร้อม Shared Projects และ KM Days',
        advantage: 'ต่อยอดคลัง Prompt ร่วมกันในเครือ RE&LO ได้ทันที',
      },
    ],
    departmentBannerNote:
      'แผน A จัดสรรเพดาน 20 ที่นั่งในแพ็กเกจ Claude Team (15 Std + 5 Prem) พร้อม AI Chat กลาง ($200/ด.) · เริ่มเปิดใช้จริง 4 บัญชีแรก ($300/ด.)',
    approvalItems: [
      {
        no: 1,
        title: 'เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001',
        detail: 'คู่มือภายใน (ไม่ขึ้นทะเบียน ISO/DCC) ครอบคลุม 1 บัญชี = 1 คน (2–3 อุปกรณ์ส่วนตัว), เกณฑ์ CoE ≥ 70/100 และรอบทดลอง 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบแผน A (รายเดือน) ไม่เกิน $1,200/ด.',
        detail:
          '20 ที่นั่ง (15 Std × $25 + 5 Prem × $125 = $1,000/ด.) + OpenRouter $200/ด. = $1,200/ด. (42,000 บ./ด. หรือ 504,000 บ./ปี) · เริ่มเปิดจริง 4 บัญชี $300/ด.',
      },
      {
        no: 3,
        title: 'แต่งตั้งคณะทำงาน AI CoE (IMP + HR)',
        detail:
          'Improvement Process (IMP รวมทีม DIT/IT) ดูแลระบบและวัด ROI ส่วนฝ่าย HR ร่วมคัดกรอง AI JD และขับเคลื่อน KM Days ตัดรอบทุกวันที่ 15',
      },
      {
        no: 4,
        title: 'อนุมัติการบริหารจัดการผ่าน 2 ระบบคู่ขนาน',
        detail: 'Monitor คำขอ อายุสิทธิ์ 30 วัน และ Worklog บน AI Enterprise Hub ควบคู่กับการเปิด-ปิดสิทธิ์และตรวจบิลใน Claude Admin Console',
      },
    ],
    closingSummaryText:
      'หากเห็นชอบตาม แผน A (เพดานรายเดือน 42,000 บ./ด. · เริ่มใช้จริง 4 บัญชีแรก 10,500 บ./ด.) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมลได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Improvement Process (IMP) และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub ปี 2027 (RE&LO) — แผน A แบบวางบิลรายเดือน ตามรายละเอียดดังนี้:
1. เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001 (ไม่ขึ้นทะเบียน DCC, ปรับปรุงได้ตามเหมาะสม)
2. อนุมัติเพดานงบประมาณไม่เกิน 20 License (15 Standard + 5 Premium = $1,000/ด.) + AI Chat กลาง OpenRouter $200/ด. รวมสูงสุด $1,200/ด. (42,000 บ./ด. หรือ 504,000 บ./ปี) โดยเริ่มเปิดใช้จริง 4 บัญชีแรก (2 Standard + 2 Premium) = $300/ด. (10,500 บ./ด.)
3. เห็นชอบการจัดตั้งคณะทำงาน AI CoE (IMP รวม DIT/IT และ HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ดำเนินการบริหารจัดการผ่าน AI Enterprise Hub ควบคู่กับ Admin Console และทบทวนผลทุก 30 วัน`,
    footerPricingNote: 'แผน A: ราคาแบบวางบิลรายเดือน Anthropic Team + OpenRouter Prepaid (35 บาท/ดอลลาร์ ไม่รวมภาษี)',
  },

  b: {
    id: 'b',
    code: 'แผน B',
    shortTitle: '2 ค่ายหลัก + Web UI สำรอง',
    cardTagline: 'แนะนำ · เลือก Claude / ChatGPT อิสระ + กันวงเงิน OpenRouter $75',
    recommended: true,
    heroSubtitle: 'เปิดกว้าง 2 ค่ายหลัก + กันงบ AI Chat กลาง $75/ด. ไว้รองรับเมื่อจำเป็น',
    heroSummary:
      'ครอบคลุมกลุ่ม RE&LO ด้วยเพดาน 20 License (15 Standard + 5 Premium) เลือกใช้ Claude Team หรือ ChatGPT Business ได้ตามลักษณะงาน พร้อมกันวงเงิน OpenRouter $75/เดือน (ยังไม่เปิดใช้ในช่วงแรก) เริ่มใช้งานจริง 4 บัญชีแรก (2 ChatGPT Business + 2 Claude Team = $300/เดือน ≈ 28% ของเพดาน)',
    heroBadges: ['แผน B · แนะนำโดยทีม', 'เริ่มจริง 4 บัญชี ($300/ด.)', 'เพดาน 20 ที่นั่ง ($1,075/ด.)'],
    imagePath: '/assets/ai-proposal-2027/plan-b-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน B: Claude Team และ ChatGPT Business คู่ขนาน พร้อม Gateway OpenRouter สำรอง',
    visualCaption: 'แผน B (เสนอ): 15 Std + 5 Prem + OpenRouter $75/ด. (เริ่มเปิดจริง 4 บัญชี: 2+2)',
    defaults: {
      claudeStandardSeats: 8,
      claudePremiumSeats: 3,
      chatgptStandardSeats: 7,
      chatgptPremiumSeats: 2,
      openRouterMonthlyUsd: 75,
    },
    monthlyUsd: 1075,
    monthlyThb: 37625,
    annualThb: 451500,
    savingsVsGlhPct: 33,
    kpiCoverageValue: 'เริ่ม 4 / เพดาน 20 ที่นั่ง',
    kpiCoverageDesc: 'ChatGPT Pro 1 (DIT) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2)',
    kpiBudgetValue: '≤ 37,625',
    kpiBudgetDesc: 'เพดานรายเดือน $1,075/ด. (451,500 บ./ปี) · เริ่มจริง 9,475 บ./ด. (25.2%) · ต่ำกว่า GLH 33%',
    roiRange: '2.7x – 3.9x ROI',
    roiDesc: 'ลดเวลาซ้ำซ้อน ~113 ชม./สัปดาห์ เมื่อขยายเต็ม 20 ที่นั่ง (OpenRouter ยังไม่เปิดใช้จริง)',
    glhSummaryCards: [
      {
        label: 'เริ่มใช้จริง 4 บัญชีแรก',
        value: '9,475 บ./ด. (113,700 บ./ปี)',
        desc: 'ChatGPT Pro 1 (DIT: 3,350 บ.) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2: 6,125 บ.)',
        accent: 'blue',
      },
      {
        label: 'ต่ำกว่าเพดานงบ GLH',
        value: 'ลดลง 33% ($1,075 vs $1,600)',
        desc: '15 Std + 5 Prem ($1,000) + กันวงเงิน OpenRouter $75/ด. (ยังไม่เปิดใช้ช่วงแรก) รวม 37,625 บ./ด.',
        accent: 'emerald',
      },
      {
        label: 'ยืดหยุ่นแบบวางบิลรายเดือน',
        value: 'เพิ่ม-ลดได้ทุกเดือน',
        desc: 'จ่ายเพิ่มจากรายปี $60/ด. (2,100 บ.) สำหรับ 4 บัญชีแรก เพื่อไม่ผูกพันทั้งปีช่วงประเมินผล 30 วัน',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'ความยืดหยุ่นของแพ็กเกจ Team',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน) ล็อกค่ายเดียว',
        ours: 'Claude Team + ChatGPT Business รวมเพดาน 20 ที่นั่ง (15 Std × $25 + 5 Prem × $125 = $1,000/ด.) เริ่มเปิดจริง 4 บัญชี ($300/ด.)',
        advantage: 'ครบขั้นต่ำค่ายละ 2 ที่นั่ง เลือกตามลักษณะงานจริง และทยอยเปิดจ่ายตามที่จำเป็น',
      },
      {
        topic: 'AI Chat กลาง (OpenRouter)',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'กันวงเงินไว้ที่ $75/เดือน (~2,625 บ.) ช่วงแรกยังไม่เปิดใช้จริงและยังไม่มีค่าใช้จ่ายส่วนนี้',
        advantage: 'ประหยัดกว่างบ Web UI ของ GLH ถึง 87% และพร้อมเปิดเมื่อมีความจำเป็นในกลุ่ม RE&LO',
      },
      {
        topic: 'งบเพดานรวมเทียบกับ GLH',
        glh: '$1,600/เดือน (672,000 บ./ปี)',
        ours: 'เพดาน $1,075/เดือน (451,500 บ./ปี) · เริ่มใช้จริงช่วงแรก 4 บัญชี $300/เดือน (10,500 บ./ด.)',
        advantage: 'เพดานต่ำกว่า GLH 33% และช่วงแรกใช้จริงเพียง 19% ของงบ GLH',
      },
      {
        topic: 'รอบทดลองและการจ่ายเงิน',
        glh: 'ทดลอง 1 เดือน วัดผลผ่าน Google Calendar',
        ours: 'วางบิลรายเดือน + ทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน) ดึงชั่วโมงจริงจาก Daily Worklog',
        advantage: 'ปรับเพิ่ม-ลดที่นั่งและดึง Ghost Seat (>30 วัน) คืนได้ทันที',
      },
      {
        topic: 'การบริหารจัดการ 2 ระบบ',
        glh: 'ดูแลเฉพาะ Claude Admin',
        ours: 'ระบบเรา (AI Enterprise Hub) คุมคำขอ/ROI คู่กับ Admin Console ของ Claude/ChatGPT คุมสิทธิ์และบิลจริง',
        advantage: 'ตรวจสอบสิทธิ์รายบุคคล (1 บัญชี · 2–3 อุปกรณ์ส่วนตัว) และ Invoice ได้ครบวงจร',
      },
    ],
    departmentBannerNote:
      'แผน B (เสนอ): เพดาน 20 License (15 Std + 5 Prem) · เริ่มเปิดจริง 4 บัญชี = ChatGPT Pro 1 (DIT: 3,350 บ./ด.) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2: 6,125 บ./ด.)',
    approvalItems: [
      {
        no: 1,
        title: 'เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001',
        detail: 'คู่มือภายใน (ไม่ขึ้นทะเบียน ISO/DCC) ครอบคลุม 1 บัญชี = 1 คน (2–3 อุปกรณ์ส่วนตัว), เกณฑ์ CoE ≥ 70/100 และรอบทดลอง 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบแผน B (รายเดือน) ไม่เกิน $1,075/ด.',
        detail:
          '20 ที่นั่ง (15 Std + 5 Prem = $1,000/ด.) + กันวงเงิน OpenRouter $75/ด. = 37,625 บ./ด. (451,500 บ./ปี) · เริ่มใช้จริง 4 บัญชี = 9,475 บ./ด. (113,700 บ./ปี · 25.2% ของเพดาน)',
      },
      {
        no: 3,
        title: 'แต่งตั้งคณะทำงาน AI CoE (IMP + HR)',
        detail:
          'Improvement Process (IMP รวมทีม DIT/IT) ดูแลระบบและวัด ROI ส่วนฝ่าย HR ร่วมคัดกรอง AI JD และขับเคลื่อน KM Days ตัดรอบทุกวันที่ 15',
      },
      {
        no: 4,
        title: 'อนุมัติการชำระรายเดือนและการ Monitor 2 ระบบ',
        detail: 'จ่ายเพิ่มจากรายปี $60/ด. (สำหรับ 4 บัญชีแรก) เพื่อความยืดหยุ่นในการเพิ่ม-ลดที่นั่ง พร้อมตรวจสิทธิ์และบิลผ่าน Hub + Admin Console ทุกเดือน',
      },
    ],
    closingSummaryText:
      'หากเห็นชอบตาม แผน B (แบบวางบิลรายเดือน · เพดาน $1,075/ด. · เริ่มใช้จริง 4 บัญชีแรก $300/ด.) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมลได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Improvement Process (IMP) และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub ปี 2027 (RE&LO) — แผน B แบบวางบิลรายเดือน ตามที่เสนอดังนี้:
1. เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001 (ไม่ขึ้นทะเบียน DCC, ปรับปรุงได้ตามเหมาะสม)
2. อนุมัติเพดานงบประมาณรวมไม่เกิน 20 License (15 Standard + 5 Premium = $1,000/ด.) และกันวงเงิน OpenRouter $75/ด. (ยังไม่เปิดใช้ช่วงแรก) รวมเพดานสูงสุด $1,075/ด. (37,625 บ./ด. หรือ 451,500 บ./ปี) โดยเริ่มเปิดใช้จริง 4 บัญชีแรก = 9,475 บ./ด. (113,700 บ./ปี · 25.2% ของเพดาน): ChatGPT Pro 1 (DIT: 3,350 บ./ด.) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2: 6,125 บ./ด.)
3. เห็นชอบการจัดตั้งคณะทำงาน AI CoE (IMP รวม DIT/IT และ HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ดำเนินการบริหารจัดการและ Monitor ผ่านระบบ AI Enterprise Hub ควบคู่กับ Admin Console ของผู้ให้บริการ และรายงานผลทุก 30 วัน`,
    footerPricingNote: 'แผน B (เสนอ): ราคาแบบวางบิลรายเดือน Anthropic Team + ChatGPT Business (Std $25 / Prem $125) + OpenRouter สำรอง $75 (35 บ./USD ไม่รวมภาษี)',
  },

  c: {
    id: 'c',
    code: 'แผน C',
    shortTitle: '2 ค่ายหลักล้วน (ตัด Web UI)',
    cardTagline: 'Claude Team + ChatGPT Team เท่านั้น · ไม่กันวงเงิน Web UI กลาง',
    heroSubtitle: 'เน้นเฉพาะ Team License 2 ค่ายหลัก · ไม่ตั้งวงเงิน OpenRouter',
    heroSummary:
      'ตัดวงเงิน Web UI OpenRouter ออกทั้งหมด เพื่อคุมงบประมาณเฉพาะทีมที่ยื่นขอสิทธิ์จริงผ่านเกณฑ์ CoE โดยเลือก Claude Team หรือ ChatGPT Business ได้อย่างอิสระบนเพดาน 20 ที่นั่ง (15 Std + 5 Prem) เริ่มต้น 4 บัญชีแรก (2 Std + 2 Prem) $300/เดือน',
    heroBadges: ['แผน C · เน้น 2 ค่ายหลักล้วน', 'เพดาน 20 ที่นั่ง ($1,000/ด.)', 'ตัด Web UI OpenRouter ออก'],
    imagePath: '/assets/ai-proposal-2027/plan-c-isometric.jpg',
    imageAlt: 'แผนภาพ Isometric แผน C: Claude Team และ ChatGPT Business 2 แพลตฟอร์มหลักเฉพาะผู้ได้รับสิทธิ์',
    visualCaption: 'Pure Dual-Team: 15 Std + 5 Prem · Zero Web UI Overhead',
    defaults: {
      claudeStandardSeats: 8,
      claudePremiumSeats: 3,
      chatgptStandardSeats: 7,
      chatgptPremiumSeats: 2,
      openRouterMonthlyUsd: 0,
    },
    monthlyUsd: 1000,
    monthlyThb: 35000,
    annualThb: 420000,
    savingsVsGlhPct: 38,
    kpiCoverageValue: 'เริ่ม 4 / เพดาน 20 ที่นั่ง',
    kpiCoverageDesc: '2 Standard + 2 Premium (15 Std + 5 Prem) เลือกค่ายอิสระ · คนทั่วไปใช้ Free Tier ตามกฎ PDPA',
    kpiBudgetValue: '≤ 35,000',
    kpiBudgetDesc: 'เพดานรายเดือน $1,000/ด. (420,000 บ./ปี) · เริ่มจริง $300/ด. · ต่ำกว่า GLH 38%',
    roiRange: '2.9x – 4.2x ROI',
    roiDesc: 'งบเพดานต่ำที่สุดใน 3 แผน จ่ายเฉพาะผู้ใช้งานจริงที่มี AI JD ชัดเจน',
    glhSummaryCards: [
      {
        label: 'อิสระเต็มที่สำหรับผู้ใช้งานจริง',
        value: '2 ค่ายหลัก (Claude + ChatGPT)',
        desc: 'แต่ละฝ่ายเลือกค่ายและระดับที่นั่ง (Std $25 / Prem $125 รายเดือน) ได้เอง ไม่บังคับค่ายเดียว',
        accent: 'blue',
      },
      {
        label: 'เพดานงบต่ำที่สุด',
        value: 'ลดลง 38% ($1,000 vs $1,600)',
        desc: 'ตัดวงเงิน Web UI กลางออกทั้งหมด เหลือเฉพาะค่าที่นั่งทีม 15 Std + 5 Prem = 35,000 บ./ด.',
        accent: 'emerald',
      },
      {
        label: 'ข้อพิจารณา (Trade-off)',
        value: 'ไม่มีวงเงินสำรอง Web UI',
        desc: 'หากกลุ่ม RE&LO ต้องการเปิด AI Chat กลางภายหลัง ต้องทำเรื่องขออนุมัติวงเงินเพิ่มใหม่',
        accent: 'sky',
      },
    ],
    glhComparisonRows: [
      {
        topic: 'แพ็กเกจฝั่ง Team Seats (รายเดือน)',
        glh: 'Claude Premium ล้วน 10 ที่นั่ง ($1,000/เดือน)',
        ours: '15 Std ($25) + 5 Prem ($125) รวม 20 ที่นั่ง ($1,000/ด.) เริ่มเปิดจริง 4 บัญชี ($300/ด.)',
        advantage: 'รองรับผู้ใช้ได้มากกว่า GLH 2 เท่าในงบฝั่ง Team เท่ากัน และครบขั้นต่ำค่ายละ 2 ที่นั่ง',
      },
      {
        topic: 'Web UI สำหรับพนักงานทั่วไป',
        glh: 'ขอทำ Web UI ใหม่ + งบ Pay-As-You-Go $600/เดือน',
        ours: 'ตัดงบ Web UI กลางออก ($0) — พนักงานทั่วไปใช้ Free Tier ภายใต้กฎ PDPA Masking',
        advantage: 'ประหยัดงบส่วนกลางได้ทันที $600/ด. เทียบ GLH',
      },
      {
        topic: 'งบเพดานรวมทั้งโครงการ',
        glh: '$1,600/เดือน (672,000 บ./ปี)',
        ours: 'เพดาน $1,000/เดือน (420,000 บ./ปี) · เริ่มจริง 4 บัญชี $300/เดือน',
        advantage: 'ต่ำกว่าเพดานงบ GLH ถึง 38%',
      },
      {
        topic: 'การกำกับดูแลข้อมูล (PDPA)',
        glh: 'คุมผ่านระบบกลางและนโยบาย',
        ours: 'สิทธิ์ Team ได้ Zero Data Training 100% ส่วนผู้ใช้ทั่วไปยึดตามกฎห้ามป้อนข้อมูลลับ/PDPA',
        advantage: 'แยกขอบเขตชัดเจน: งานที่มีข้อมูลองค์กรต้องทำผ่านบัญชี Team เท่านั้น',
      },
      {
        topic: 'ระยะทดลองและการวัดผล',
        glh: 'ทดลอง 1 เดือน วัดผลผ่าน Google Calendar',
        ours: 'ทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน) วัดชั่วโมงจริงจาก Daily Worklog และดึงสิทธิ์คืนหากไม่ใช้งาน > 30 วัน',
        advantage: 'มั่นใจได้ว่าทุกบาทที่จ่ายไปเกิดการใช้งานจริง',
      },
    ],
    departmentBannerNote:
      'แผน C เพดาน 20 ที่นั่ง (15 Std + 5 Prem) เฉพาะผู้ผ่านเกณฑ์ CoE โดยไม่มีวงเงิน Web UI กลาง · เริ่มเปิดจริง 4 บัญชีแรก ($300/ด.)',
    approvalItems: [
      {
        no: 1,
        title: 'เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001',
        detail: 'คู่มือภายใน (ไม่ขึ้นทะเบียน ISO/DCC) ครอบคลุม 1 บัญชี = 1 คน (2–3 อุปกรณ์ส่วนตัว), เกณฑ์ CoE ≥ 70/100 และรอบทดลอง 30 วัน',
      },
      {
        no: 2,
        title: 'อนุมัติเพดานงบแผน C (รายเดือน) ไม่เกิน $1,000/ด.',
        detail:
          '20 ที่นั่ง (15 Std + 5 Prem = 35,000 บ./ด. หรือ 420,000 บ./ปี) ไม่ตั้งงบ OpenRouter Web UI · เริ่มเปิดจริง 4 บัญชี = $300/ด.',
      },
      {
        no: 3,
        title: 'แต่งตั้งคณะทำงาน AI CoE (IMP + HR)',
        detail:
          'Improvement Process (IMP รวมทีม DIT/IT) ดูแลระบบและวัด ROI ส่วนฝ่าย HR ร่วมคัดกรอง AI JD และขับเคลื่อน KM Days ตัดรอบทุกวันที่ 15',
      },
      {
        no: 4,
        title: 'อนุมัติการชำระรายเดือนและการ Monitor 2 ระบบ',
        detail: 'ดูแลสิทธิ์และบิลจริงบน AI Enterprise Hub คู่กับ Claude Admin / ChatGPT Workspace Console รายเดือน',
      },
    ],
    closingSummaryText:
      'หากเห็นชอบตาม แผน C (เพดานรายเดือน 35,000 บ./ด. · เริ่มใช้จริง 4 บัญชีแรก 10,500 บ./ด.) สามารถคัดลอกข้อความตอบอนุมัติส่งกลับทางอีเมลได้ทันที',
    emailApprovalReplyText: `เรียน ทีม Improvement Process (IMP) และคณะทำงาน AI Enterprise Hub

รับทราบและอนุมัติโครงการ AI Enterprise Hub ปี 2027 (RE&LO) — แผน C แบบวางบิลรายเดือน ตามรายละเอียดดังนี้:
1. เห็นชอบ (ร่าง) แนวทางปฏิบัติภายใน WI-PI-AI-001 (ไม่ขึ้นทะเบียน DCC, ปรับปรุงได้ตามเหมาะสม)
2. อนุมัติเพดานงบประมาณรวมไม่เกิน 20 License (15 Standard + 5 Premium = $1,000/ด. = 35,000 บ./ด. หรือ 420,000 บ./ปี) และงดตั้งงบ OpenRouter Web UI กลาง โดยเริ่มเปิดใช้จริง 4 บัญชีแรก (2 Standard + 2 Premium) = $300/ด. (10,500 บ./ด.)
3. เห็นชอบการจัดตั้งคณะทำงาน AI CoE (IMP รวม DIT/IT และ HR) เพื่อพิจารณาคำขอรอบวันที่ 15
4. ดำเนินการบริหารจัดการผ่าน AI Enterprise Hub ควบคู่กับ Admin Console และทบทวนผลทุก 30 วัน`,
    footerPricingNote: 'แผน C: ราคาแบบวางบิลรายเดือน Anthropic Team + ChatGPT Business (Std $25 / Prem $125 · 35 บาท/ดอลลาร์ ไม่รวมภาษี)',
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
      'ทุกคำขอต้องระบุหน้าที่ของ AI (AI JD) และยึดหลัก 1 บัญชี = 1 พนักงาน (ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง)',
    ],
  },
  {
    step: 2,
    id: 'evaluation',
    title: 'พิจารณา',
    shortDesc: 'CoE ให้คะแนน 4 ด้าน ผ่านที่ 70 จาก 100',
    badge: 'ตัดรอบวันที่ 15',
    owner: 'คณะทำงาน AI CoE (IMP และ HR)',
    summary:
      'คณะทำงานคัดกรองคำขอเดือนละครั้งตามรอบวางบิล เพื่อให้สิทธิ์ที่จำกัดไปอยู่กับงานที่พร้อมและวัดผลได้จริง',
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
      'ผู้ดูแลระงับสิทธิ์ที่ไม่ถูกใช้บน Admin Console และโอนโควตาให้ทีมในคิวรอทันที',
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
      'แพ็กเกจ Team ระดับองค์กร (ทั้ง Claude Team และ ChatGPT Business) เปิด Zero Data Training ไม่นำข้อมูลองค์กรไปเทรนโมเดล',
      '1 บัญชี = 1 พนักงาน (ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง) และต้องปกปิดข้อมูล PDPA อ่อนไหวก่อนอัปโหลด',
    ],
  },
  {
    id: 'value',
    title: 'คุ้มค่า',
    points: [
      'เริ่มเปิดจ่ายจริงเพียง 4 บัญชี (2 Std + 2 Prem = $300/ด. ≈ 28% ของเพดาน) แล้วค่อยขยายตามคำขอที่ผ่านเกณฑ์',
      'เดือนไหนไม่มีการใช้งานเลย ระบบแจ้งเตือนเพื่อระงับสิทธิ์และหมุนเวียนให้คิวรอทันที',
    ],
  },
  {
    id: 'provable',
    title: 'พิสูจน์ได้',
    points: [
      'แจ้งเวลาก่อนและหลังใช้ AI ตั้งแต่วันยื่นคำขอ พร้อมให้คะแนน CoE 4 มิติ',
      'รายงานผลรายเดือนอ้างอิงจากบันทึกงานจริงใน Daily Worklog เทียบกับยอดบิล Admin Console',
    ],
  },
] as const;

export const CLAUDE_VS_CHATGPT_ROWS = [
  {
    topic: 'ที่นั่ง Standard (รายเดือน / รายปี)',
    claude: '$25 / $20 ต่อที่นั่ง/เดือน (งานประจำวัน)',
    chatgpt: '$25 / $20 ต่อที่นั่ง/เดือน (ใช้งาน ChatGPT, Work & Codex ตามรอบ 5 ชม.)',
  },
  {
    topic: 'ที่นั่ง Premium (งานหนัก · ผสมในทีมได้)',
    claude: '$125 / $100 ต่อที่นั่ง/เดือน (โควตาสูงขึ้น 5 เท่า + Claude Code)',
    chatgpt: '$125 / $100 ต่อที่นั่ง/เดือน (โควตาสูงขึ้นมาก ไม่ติดลิมิต 5 ชม. + Codex)',
  },
  {
    topic: 'ความปลอดภัยข้อมูลองค์กร',
    claude: 'Zero Data Training (ไม่นำข้อมูลไปเทรนโมเดล) + DPA + Admin Console',
    chatgpt: 'Zero Data Training (ไม่นำข้อมูลไปเทรนโมเดล) + Admin Console',
  },
  {
    topic: 'จุดเด่นเทียบกับงานกลุ่ม RE&LO',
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
      'การเปิด 5 บัญชีให้พนักงาน 1 คนเวียนล็อกอินเพื่อหลบโควตาขัดเงื่อนไขของ Anthropic เสี่ยงถูกระงับ Workspace และผิดหลัก 1 คน = 1 บัญชี (ไม่เกิน 3 อุปกรณ์ของตนเอง) ในแนวทาง WI-PI-AI-001',
  },
  {
    no: 4,
    title: 'การจัดสรรเฉพาะกลุ่มที่จำเป็นจริง',
    detail:
      'เราจึงจำกัด Premium เริ่มต้นไว้ที่ 2 ที่นั่ง (DIT 1 บน ChatGPT Business + IMP 1 บน Claude Team) และตั้งเพดานรวมไม่เกิน 5 ที่นั่ง เพื่อรองรับทีมที่ต้องใช้จริงในกลุ่ม RE&LO โดยไม่เหมาทั้งองค์กร',
  },
] as const;

export const ROADMAP_2027 = [
  {
    phase: 'Q1 2027 (ม.ค. – มี.ค.)',
    title: 'วางกติกา & เริ่มเปิดจริง 4 บัญชีแรก',
    status: 'เตรียมเปิดใช้งาน',
    items: [
      'สื่อสารแนวทางปฏิบัติภายใน WI-PI-AI-001 และตั้งคณะทำงาน AI CoE (IMP + HR)',
      'เปิดใช้จริง 4 บัญชีแรก (9,475 บ./ด. · 113,700 บ./ปี): ChatGPT Pro 1 (DIT) + Claude Team 3 (IMP Prem 1, Accounting Holding Std 2)',
      'เปิดรับคำขอจากทุก BU ในกลุ่ม RE&LO เข้าสู่รอบทดลอง 30 วัน',
    ],
  },
  {
    phase: 'Q2 – Q3 2027 (เม.ย. – ก.ย.)',
    title: 'วัดผลจริง · หมุนเวียนสิทธิ์ · ขยายตามจำเป็น',
    status: 'ติดตาม ROI',
    items: [
      'ใช้ระบบตรวจสิทธิ์ว่าง (>30 วัน) หมุนเวียนโควตาให้ทีมใน Waiting List',
      'จัดรอบแลกเปลี่ยน Use Case ข้ามหน่วยงานและกลุ่มบริษัท (BU Sharing / KM Days)',
      'พิจารณาเปิดวงเงิน OpenRouter ($75/ด.) หรือเปลี่ยนเป็นวางบิลรายปีเมื่อฐานผู้ใช้คงที่',
    ],
  },
  {
    phase: 'Q4 2027 (ต.ค. – ธ.ค.)',
    title: 'สรุปผลทั้งปีและวางแผนปี 2028',
    status: 'วางแผนระยะยาว',
    items: [
      'สรุปชั่วโมงที่ประหยัดได้จริงและมูลค่าผลตอบแทนรวมทั้งกลุ่ม RE&LO ตลอดปี 2027',
      'พิจารณาเชื่อมระบบยืนยันตัวตนองค์กร (Corporate SSO) เมื่อจำนวนผู้ใช้ขยายตัว',
      'ประเมินความต้องการระบบ AI ส่วนตัว (Private AI) สำหรับข้อมูลชั้นความลับสูง',
    ],
  },
] as const;
