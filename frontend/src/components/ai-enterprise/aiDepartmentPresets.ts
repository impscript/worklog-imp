/**
 * Enterprise AI Governance & Department Preset Hub
 * ข้อมูลโครงสร้างและพรีเซ็ตการจัดสรร AI ประจำ 11 ฝ่ายงานองค์กร Corporate RE&LO
 * อ้างอิงตาม Summary Manpower 2026 (Full OC 240 / Actual 199)
 *
 * สอดคล้องกับระเบียบปฏิบัติการใช้งานปัญญาประดิษฐ์ WI-PI-AI-001
 * และมาตรฐานความปลอดภัยข้อมูล Zero Data Retention (ZDR)
 */

import type { AiPlanId } from './aiPlans';

export type AiLicensingRouteId = 'subscription_team' | 'subscription_premium';

export type DepartmentColorTheme =
  | 'emerald'
  | 'amber'
  | 'indigo'
  | 'rose'
  | 'cyan'
  | 'purple'
  | 'blue'
  | 'orange';

export interface AiLicensingRoute {
  id: AiLicensingRouteId;
  name: string;
  badge: string;
  priceRange: string;
  billingType: string;
  bestFor: string;
  pros: string[];
  cons: string[];
  securityLevel: string;
  colorScheme: 'indigo' | 'purple' | 'emerald' | 'amber';
}

export interface DepartmentAiPreset {
  id: string;
  deptCode: string;
  deptName: string;
  deptNameEn: string;
  colorTheme: DepartmentColorTheme;
  iconName: 'Calculator' | 'Scale' | 'Users' | 'FileSignature' | 'Code2' | 'Settings' | 'Briefcase' | 'ShieldCheck';
  headcountActual: number;
  headcountOc: number;
  /** Note on prior 2026 pilots that have expired and are consolidated into the 2027 plan */
  expiredPilotNote?: string;
  workCharacteristics: string[];
  recommendedProvider: string;
  primaryModel: string;
  secondaryModel: string;
  licensingType:
    | 'Subscription (Claude Team Standard)'
    | 'Subscription (Claude Team Premium)';
  estimatedCostPerSeat: string;
  recommendedSeats: number;
  whyThisFits: string;
  deviceAndSharingRule: string;
  zdrAndPrivacyNote: string;
  proTricks: string[];
  prefillForm: {
    tier: AiPlanId;
    title: string;
    aiJd: string;
    asIsProcess: string;
    workFrequency: 'daily' | 'weekly' | 'monthly';
    asIsHours: number;
    targetHoursSaved: number;
    aiFunctions: string[];
    expectedBenefits: string;
    recommendedSeats: number;
  };
}

/**
 * ช่องทางการจัดสรรสิทธิ์และสถาปัตยกรรมต้นทุนใบอนุญาต (AI Licensing Routes)
 */
export const LICENSING_ROUTES: AiLicensingRoute[] = [
  {
    id: 'subscription_team',
    name: 'Claude Team Standard',
    badge: 'งานประจำวัน • เริ่มต้นแนะนำ',
    priceRange: '700 - 875 บาท',
    billingType: 'ต่อที่นั่ง/เดือน ($20 วางบิลรายปี หรือ $25 รายเดือน)',
    bestFor: 'การเงิน, บัญชี, กฎหมาย, HR, พัฒนาธุรกิจ, ตรวจสอบภายใน, Share Holding และฝ่ายบริหาร',
    pros: [
      'แชร์ฐานข้อมูลและผังบัญชีในทีมได้ผ่าน Shared Projects โดยไม่ต้องส่งไฟล์ซ้ำ',
      'ข้อมูลองค์กรไม่ถูกนำไปเทรนโมเดล',
      '1 บัญชีสลับใช้งานระหว่างโน้ตบุ๊กและมือถือได้',
    ],
    cons: [
      'ปริมาณการใช้งานมีจำกัด หากใช้หนักต่อเนื่องทั้งวันอาจเต็มก่อนเลิกงาน (พิจารณา Premium)',
      'ห้ามใช้รหัสผ่านร่วมกันหลายคน',
    ],
    securityLevel: 'ข้อมูลองค์กรไม่ถูกนำไปเทรนโมเดล มีระบบผู้ดูแลจัดการสมาชิกและสิทธิ์ของทีม',
    colorScheme: 'indigo',
  },
  {
    id: 'subscription_premium',
    name: 'Claude Team Premium',
    badge: 'งานหนัก • ใช้ต่อเนื่องทั้งวัน',
    priceRange: '3,500 - 4,375 บาท',
    billingType: 'ต่อที่นั่ง/เดือน ($100 วางบิลรายปี หรือ $125 รายเดือน)',
    bestFor: 'ทีมพัฒนาซอฟต์แวร์ (DIT), ทีมออกแบบระบบอัตโนมัติ (Process Improvement) และงานที่ใช้ AI ต่อเนื่องทั้งวัน',
    pros: [
      'ปริมาณการใช้งานมากกว่า Standard ประมาณ 5 เท่าในบัญชีเดียว (รองรับ Claude Code)',
      'ทำงานต่อเนื่องใน Context เดียวและ Shared Projects เดิมโดยไม่ติดลิมิตระหว่างวัน',
      '1 คน = 1 บัญชี ถูกต้องตาม ToS และตรวจสอบสิทธิ์ย้อนหลังได้ชัดเจน',
    ],
    cons: [
      'ค่าบริการสูงกว่า Standard ประมาณ 5 เท่า',
      'คุ้มเมื่อใช้หนักจริงเท่านั้น หากใช้ไม่ถึงควรเลือก Standard',
    ],
    securityLevel: 'ข้อมูลองค์กรไม่ถูกนำไปเทรนโมเดล มีระบบผู้ดูแลจัดการสมาชิกและสิทธิ์ของทีม',
    colorScheme: 'purple',
  },
];

/**
 * พรีเซ็ตการจัดสรร AI ประจำ 11 ฝ่ายงาน Corporate RE&LO (Summary Manpower 2026)
 * Full OC: 240 คน | Actual: 199 คน | Pilot Pool 2027: 17 Standard + 3 Premium = 20 Seats
 */
export const DEPARTMENT_AI_PRESETS: DepartmentAiPreset[] = [
  {
    id: 'finance_insurance',
    deptCode: 'FIN-INS',
    deptName: 'ฝ่ายการเงินและประกันภัย',
    deptNameEn: 'Finance & Insurance',
    colorTheme: 'emerald',
    iconName: 'Calculator',
    headcountActual: 29,
    headcountOc: 32,
    workCharacteristics: [
      'จัดทำแบบจำลองกระแสเงินสด (Cash Flow Forecasting) และติดตามสภาพคล่องรายสัปดาห์',
      'วิเคราะห์งบการเงิน สัดส่วนทางการเงิน (Financial Ratios) และเงื่อนไขสินเชื่อธนาคาร',
      'เปรียบเทียบความคุ้มครอง เบี้ยประกันภัย และเงื่อนไขกรมธรรม์ทรัพย์สินกลุ่มบริษัท',
      'ตรวจทานสัญญาเงินกู้ ดอกเบี้ย และสรุปภาระผูกพันทางการเงินเสนอฝ่ายบริหาร',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (วิเคราะห์กระแสเงินสด/สินเชื่อ/กรมธรรม์)',
    secondaryModel: 'Claude Haiku (ร่างอีเมลประสานงานธนาคารและสรุปย่อ)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'Claude Sonnet อ่านตารางตัวเลขและเงื่อนไขสัญญาทางการเงินและกรมธรรม์ประกันภัยได้ละเอียด ลดข้อผิดพลาดในการเทียบตัวเลขข้ามไฟล์',
    deviceAndSharingRule:
      '1 Account ล็อกอินได้ทั้งคอมพิวเตอร์และมือถือ ห้ามแชร์รหัสผ่านร่วมกัน แนะนำสร้าง Shared Project เก็บเทมเพลต Cash Flow และตารางเทียบกรมธรรม์กลางของฝ่าย',
    zdrAndPrivacyNote:
      'Team Plan ไม่นำข้อมูลไปเทรนโมเดล (Zero Data Training) และต้องปิดเลขบัญชีหรือข้อมูลระบุตัวตนลูกค้าก่อนอัปโหลดทุกครั้ง',
    proTricks: [
      'อัปโหลดตารางเปรียบเทียบเบี้ยประกันหลายบริษัทให้สรุปความต่างของข้อยกเว้นความคุ้มครองในตารางเดียว',
      'ใช้ Shared Project เก็บเงื่อนไข Covenant เงินกู้เพื่อเช็กผลกระทบก่อนออกรายงานรายเดือน',
      'ใช้ Haiku สำหรับงานร่างอีเมลโต้ตอบธนาคารและบริษัทประกันเพื่อประหยัดโควตา',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยวิเคราะห์การเงินและประกันภัย (Finance & Insurance Analyst)',
      aiJd: 'ช่วยวิเคราะห์กระแสเงินสด ตรวจสอบเงื่อนไขสัญญาเงินกู้และกรมธรรม์ประกันภัย พร้อมสรุปตารางเปรียบเทียบเสนอผู้บริหาร',
      asIsProcess:
        'ทีมการเงินต้องรวบรวมตัวเลขจากหลายบัญชีและอ่านกรมธรรม์ประกันภัยหนาหลายสิบหน้าเพื่อเทียบเงื่อนไขด้วยมือ ใช้เวลาประมาณ 22 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 22,
      targetHoursSaved: 10,
      aiFunctions: [
        'สรุปและเปรียบเทียบเงื่อนไขกรมธรรม์ประกันภัยและสัญญาเงินกู้',
        'วิเคราะห์กระแสเงินสดและไฮไลต์รายการผลต่างสำคัญ (Variance)',
        'ร่างรายงานสรุปสถานะการเงินและหนังสือประสานงานธนาคาร',
      ],
      expectedBenefits: 'ลดเวลาตรวจเทียบเอกสารการเงินและประกันภัยลงเกือบครึ่งหนึ่ง พร้อมลดความเสี่ยงตกหล่นเงื่อนไขสำคัญ',
      recommendedSeats: 2,
    },
  },
  {
    id: 'accounting_re',
    deptCode: 'ACC-RE',
    deptName: 'ฝ่ายบัญชี (RE)',
    deptNameEn: 'Accounting RE',
    colorTheme: 'emerald',
    iconName: 'Calculator',
    headcountActual: 56,
    headcountOc: 62,
    workCharacteristics: [
      'ปิดบัญชีประจำเดือน (Month-end Closing) และตรวจสอบความครบถ้วนของรายการบันทึกบัญชีธุรกิจอสังหาริมทรัพย์',
      'กระทบยอดรายการบัญชีแยกประเภท (GL Reconciliation) และ Bank Statement หลายบัญชี',
      'ตรวจสอบความถูกต้องของการยื่นแบบภาษี ภ.ง.ด. 50, 51, 53, 54 และภาษีมูลค่าเพิ่ม',
      'วิเคราะห์ผลต่างรายได้-ค่าใช้จ่ายรายโครงการ (Variance Analysis) เพื่อส่งต่อผู้บริหาร',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (ปิดบัญชี/กระทบยอด GL/ตรวจภาษี)',
    secondaryModel: 'Claude Haiku (ร่างบันทึกชี้แจงและงานทั่วไป)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 3,
    whyThisFits:
      'ฝ่ายบัญชี RE มีพนักงานมากที่สุด (56 คน) และมีธุรกรรมปริมาณสูง Claude Sonnet ช่วยตรวจตาราง Excel กระทบยอดและข้อกฎหมายภาษีไทยได้อย่างแม่นยำ',
    deviceAndSharingRule:
      'จัดสรรให้ตัวแทนหลัก 3 ที่นั่ง ห้ามแชร์รหัสผ่านร่วมกัน แต่สร้าง Shared Project เก็บผังบัญชี (COA) และระเบียบปิดงบไว้เป็นคลังกลาง',
    zdrAndPrivacyNote:
      'Team Plan ไม่นำข้อมูลไปเทรนโมเดล โดยต้อง Mask เลขประจำตัวผู้เสียภาษี ชื่อคู่ค้า และเลขบัญชีธนาคารก่อนนำเข้า',
    proTricks: [
      'สร้าง Shared Project เก็บผังบัญชีและเช็กลิสต์ปิดงบประจำเดือนเพื่อไม่ต้องอธิบายกติกาซ้ำ',
      'ใช้ช่วยตรวจสูตร Excel และหาจุดผิดปกติของยอด GL ที่ไม่ดุลข้ามชีต',
      'แยกงานร่างเมลถามคู่ค้าไปใช้ Haiku เพื่อเก็บโควตา Sonnet ไว้ช่วงปิดบัญชี',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยปิดบัญชีและกระทบยอดกลุ่มธุรกิจ RE (Accounting RE Assistant)',
      aiJd: 'ช่วยตรวจสอบความถูกต้องของรายการกระทบยอด GL ตรวจเงื่อนไขภาษี ภ.ง.ด. และสรุปรายงาน Variance ประจำเดือน',
      asIsProcess:
        'นักบัญชีต้องดึงข้อมูลจาก ERP มารวมใน Excel เพื่อกระทบยอดทีละบรรทัดและเขียนหมายเหตุประกอบงบ ใช้เวลาประมาณ 30 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 30,
      targetHoursSaved: 14,
      aiFunctions: [
        'ตรวจสอบและจับคู่รายการกระทบยอดบัญชี GL และ Bank Statement',
        'ตรวจเช็กความสอดคล้องของรายการภาษีหัก ณ ที่จ่าย ภ.ง.ด. 53/54',
        'สรุปตารางผลต่างค่าใช้จ่ายรายโครงการช่วงปิดงบ',
      ],
      expectedBenefits: 'เร่งรอบการปิดบัญชีประจำเดือนให้เร็วขึ้นและลดข้อผิดพลาดจากการคีย์หรือเทียบข้อมูลด้วยมือ',
      recommendedSeats: 3,
    },
  },
  {
    id: 'accounting_lo',
    deptCode: 'ACC-LO',
    deptName: 'ฝ่ายบัญชี (LO)',
    deptNameEn: 'Accounting LO',
    colorTheme: 'amber',
    iconName: 'FileSignature',
    headcountActual: 19,
    headcountOc: 20,
    expiredPilotNote: 'เคยได้รับสิทธิ์ Claude AI ร่วมกับ BU NPS 2 User (ก.ย. 2026) ซึ่งปัจจุบันหมดอายุแล้ว จึงรวมเข้ามาอยู่ในโควตาปี 2027 ชุดนี้',
    workCharacteristics: [
      'ตรวจสอบและบันทึกบัญชีต้นทุนค่าขนส่ง ค่าน้ำมัน ค่าซ่อมบำรุง และค่าผ่านทางกลุ่มโลจิสติกส์',
      'กระทบยอดใบแจ้งหนี้ค่าบริการขนส่งเทียบกับใบส่งมอบงาน (POD / Delivery Note)',
      'ตรวจสอบภาษีหัก ณ ที่จ่ายค่าขนส่งและบริการตามประมวลรัษฎากร',
      'จัดทำรายงานต้นทุนต่อเที่ยวและผลต่างค่าใช้จ่ายรายเดือน',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (กระทบยอดบิลขนส่งและวิเคราะห์ต้นทุน)',
    secondaryModel: 'Claude Haiku (สรุปข้อมูลบิลและร่างหนังสือแจ้งคู่ค้า)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'ทีมบัญชี LO เคยทดลองใช้ Claude มาก่อน (2 User ร่วมกับ BU NPS ในปี 2026 ที่หมดอายุไปแล้ว) จึงมีทักษะพร้อมใช้งานต่อทันทีโดยไม่ต้องเริ่มนับหนึ่งใหม่',
    deviceAndSharingRule:
      'กำหนด 2 ที่นั่งตามสัดส่วนเดิมที่เคยใช้งานได้ผลจริง โดยให้รวมศูนย์ภายใต้ทะเบียนสิทธิ์และ Daily Worklog ขององค์กร',
    zdrAndPrivacyNote:
      'Team Plan ไม่นำข้อมูลไปเทรนโมเดล ต้องปกปิดชื่อลูกค้าและข้อมูลส่วนบุคคลบนใบแจ้งหนี้ก่อนประมวลผล',
    proTricks: [
      'นำรูปแบบงานที่ได้ผลจากรอบทดลอง ก.ย. 2026 มาบันทึกเป็น Template ใน Shared Project ของฝ่าย',
      'สั่งเทียบข้อมูลรายการบิลขนส่งที่ซ้ำซ้อนหรือตัวเลขผิดปกติจากไฟล์สรุปประจำสัปดาห์',
      'ใช้ช่วยสรุปรายการเอกสารค้างรับจากคู่ค้าเพื่อส่งติดตามทวงถามอย่างเป็นระบบ',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยตรวจสอบบัญชีและต้นทุนโลจิสติกส์ (Accounting LO Assistant)',
      aiJd: 'ช่วยกระทบยอดใบแจ้งหนี้ค่าขนส่ง ตรวจความถูกต้องของรายการภาษีหัก ณ ที่จ่าย และสรุปต้นทุนรายเดือน',
      asIsProcess:
        'ทีมบัญชี LO ต้องตรวจเทียบใบแจ้งหนี้ค่าขนส่งกับเอกสารประกอบจำนวนมากและจัดทำรายงานต้นทุนด้วยมือ ใช้เวลาประมาณ 20 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 20,
      targetHoursSaved: 9,
      aiFunctions: [
        'ตรวจสอบความครบถ้วนและกระทบยอดบิลค่าขนส่งรายเดือน',
        'วิเคราะห์ผลต่างต้นทุนค่าขนส่งเทียบกับงบประมาณ',
        'ร่างรายงานสรุปบัญชีและอีเมลติดตามเอกสารจากคู่ค้า',
      ],
      expectedBenefits: 'ต่อยอดประสบการณ์จากรอบทดลองเดิมให้ใช้งานต่อเนื่องและวัดเวลาที่ประหยัดได้ชัดเจนผ่าน Worklog',
      recommendedSeats: 2,
    },
  },
  {
    id: 'human_resources',
    deptCode: 'HR',
    deptName: 'ฝ่ายทรัพยากรบุคคลและพัฒนาองค์กร',
    deptNameEn: 'Human Resources',
    colorTheme: 'rose',
    iconName: 'Users',
    headcountActual: 23,
    headcountOc: 34,
    workCharacteristics: [
      'คัดกรองประวัติผู้สมัครงาน (Resume Screening) และจับคู่ทักษะกับ Job Description',
      'ร่างประกาศรับสมัครงาน แบบประเมิน และคำถามสัมภาษณ์เชิงพฤติกรรม (STAR)',
      'ออกแบบหลักสูตรฝึกอบรม แผนพัฒนาบุคลากร (Training Roadmap) และคู่มือปฐมนิเทศ',
      'จัดทำและปรับปรุงนโยบายองค์กร ระเบียบข้อบังคับ และสื่อสารภายใน',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (ร่างนโยบาย ออกแบบหลักสูตร และประเมิน JD)',
    secondaryModel: 'Claude Haiku (คัดกรองประวัติเบื้องต้นและร่างประกาศ)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'Claude ใช้ภาษาไทยได้สุภาพ เป็นทางการ และเข้าใจบริบทงานบุคคล สามารถช่วยร่างนโยบาย กรอบสมรรถนะ และสรุปผลประเมินได้ตรงมาตรฐานองค์กร',
    deviceAndSharingRule:
      '1 Account ต่อ 1 คน ใช้ Shared Project "HR Policy & JD Framework" เก็บโครงสร้างตำแหน่งงานกลางร่วมกันในทีม HR',
    zdrAndPrivacyNote:
      'ห้ามอัปโหลดข้อมูลส่วนบุคคลอ่อนไหว (Sensitive PII) เช่น เลขบัตรประชาชน เงินเดือนรายบุคคล ข้อมูลสุขภาพ หรือประวัติอาชญากรรม ให้ Mask ชื่อ-ข้อมูลติดต่อออกก่อนเสมอ',
    proTricks: [
      'สร้าง Shared Project เก็บ JD มาตรฐานของทุกสายงานไว้เทียบ Resume ได้รวดเร็ว',
      'ให้ช่วยร่างชุดคำถามสัมภาษณ์ตามเกณฑ์ Competency สำหรับหัวหน้างานแต่ละฝ่าย',
      'แปลงระเบียบข้อบังคับที่ยาวให้เป็นสรุปสั้นๆ 1 หน้าสำหรับสื่อสารพนักงานใหม่',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยพัฒนาองค์กรและสรรหาบุคลากร (HR & OD Assistant)',
      aiJd: 'ช่วยคัดกรองทักษะผู้สมัครเทียบ JD ร่างแผนฝึกอบรมประจำปี ปรับปรุงคู่มือนโยบาย และร่างแบบสำรวจภายใน',
      asIsProcess:
        'ทีม HR ต้องอ่าน Resume จำนวนมาก ร่างคำถามสัมภาษณ์ และเขียนโครงสร้างหลักสูตรอบรมด้วยตนเอง ใช้เวลาประมาณ 22 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 22,
      targetHoursSaved: 10,
      aiFunctions: [
        'สรุปความสอดคล้องของประวัติผู้สมัครเทียบกับคุณสมบัติตำแหน่งงาน',
        'ออกแบบโครงสร้างหลักสูตรฝึกอบรมและแบบประเมินหลังอบรม',
        'ร่างและปรับปรุงประกาศนโยบายและคู่มือพนักงาน',
      ],
      expectedBenefits: 'ลดเวลาคัดกรองผู้สมัครและเตรียมเอกสารอบรมลงกว่าครึ่ง พร้อมยกระดับมาตรฐานการสื่อสารองค์กร',
      recommendedSeats: 2,
    },
  },
  {
    id: 'business_development',
    deptCode: 'BD',
    deptName: 'ฝ่ายพัฒนาธุรกิจ',
    deptNameEn: 'Business Development',
    colorTheme: 'blue',
    iconName: 'Briefcase',
    headcountActual: 22,
    headcountOc: 24,
    workCharacteristics: [
      'ศึกษาความเป็นไปได้ของโครงการลงทุนใหม่ (Feasibility Studies & Market Research)',
      'จัดทำสไลด์และข้อเสนอโครงการทางธุรกิจ (Pitch Decks & Proposals)',
      'วิเคราะห์แนวโน้มตลาดอสังหาริมทรัพย์ โลจิสติกส์ พลังงานสะอาด และคู่แข่ง',
      'สรุปสมมติฐานผลตอบแทนทางการเงินเบื้องต้น (IRR, NPV, Payback Period)',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (ศึกษาความเป็นไปได้และร่างข้อเสนอโครงการ)',
    secondaryModel: 'Claude Haiku (ระดมไอเดียและสรุปข่าวตลาด)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'Claude Sonnet สังเคราะห์รายงานตลาดและแปลงข้อมูลเชิงเทคนิคให้เป็นบทสรุปผู้บริหารที่อ่านตัดสินใจได้ทันที',
    deviceAndSharingRule:
      '1 Account ใช้ได้ทั้งที่สำนักงานและขณะออกไปพบลูกค้า ห้ามแชร์รหัสผ่านร่วมกัน และใช้ Shared Project เก็บข้อมูลจุดขายโครงการร่วมกัน',
    zdrAndPrivacyNote:
      'Zero Data Training คุ้มครองแผนยุทธศาสตร์และตัวเลขลงทุนที่ยังไม่เปิดเผยไม่ให้ถูกนำไปเทรนโมเดล',
    proTricks: [
      'รวบรวมข้อมูลจุดขายและเงื่อนไขสิทธิประโยชน์ของโครงการไว้ใน Shared Project เพื่อตอบคำถามลูกค้าได้ทันที',
      'ให้ช่วยปรับโทนเอกสารข้อเสนอโครงการเป็นภาษาอังกฤษหรือภาษาธุรกิจตามกลุ่มลูกค้า',
      'ให้ลองตั้งคำถามโต้แย้ง (Devil’s Advocate) เพื่อทดสอบจุดอ่อนของโมเดลธุรกิจก่อนนำเสนอบอร์ด',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยวิเคราะห์กลยุทธ์และพัฒนาธุรกิจ (BD Strategist Assistant)',
      aiJd: 'ช่วยสังเคราะห์ข้อมูลตลาด ร่างข้อเสนอโครงการเชิงพาณิชย์ สรุปสมมติฐานการลงทุน และจัดทำบทสรุปผู้บริหาร',
      asIsProcess:
        'ทีม BD ต้องรวบรวมข้อมูลตลาดจากหลายแหล่งมาเรียบเรียงเป็นรายงานความเป็นไปได้และสไลด์นำเสนอ ใช้เวลาประมาณ 24 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 24,
      targetHoursSaved: 10,
      aiFunctions: [
        'สังเคราะห์แนวโน้มอุตสาหกรรมและวิเคราะห์คู่แข่งทางการตลาด',
        'ร่างข้อเสนอโครงการทางธุรกิจและโครงสร้างสไลด์นำเสนอ',
        'สรุปความเสี่ยงและสมมติฐานจุดคุ้มทุนของโครงการใหม่',
      ],
      expectedBenefits: 'ย่นเวลาจัดทำข้อเสนอโครงการจาก 5 วันทำการเหลือไม่ถึง 2 วัน และเตรียมข้อมูลรับคำถามผู้บริหารได้ครบขึ้น',
      recommendedSeats: 2,
    },
  },
  {
    id: 'legal_compliance',
    deptCode: 'LEGAL',
    deptName: 'ฝ่ายกฎหมายและกำกับดูแล',
    deptNameEn: 'Legal',
    colorTheme: 'indigo',
    iconName: 'Scale',
    headcountActual: 14,
    headcountOc: 19,
    workCharacteristics: [
      'ร่างและตรวจทานสัญญาทางธุรกิจสองภาษา (NDA, Lease, Commercial & Service Agreements)',
      'ทบทวนข้อกำหนดกฎหมาย กฎกระทรวง และระเบียบหน่วยงานกำกับที่เกี่ยวข้อง',
      'ตรวจสอบความสอดคล้องตามกฎหมาย PDPA และสัญญาประมวลผลข้อมูล (DPA)',
      'สรุปความเสี่ยงทางสัญญาและร่างหนังสือบอกกล่าวทางกฎหมาย',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (ตรวจสัญญาภาษาไทย-อังกฤษละเอียดสูง)',
    secondaryModel: 'Claude Haiku (คัดแยกเอกสารและสรุปข้อสัญญาเบื้องต้น)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'Claude Sonnet รองรับหน้าต่างบริบทขนาดใหญ่ อ่านสัญญา 50–100 หน้าภาษาไทย-อังกฤษได้ครบถ้วนโดยไม่ตัดทอนสาระสำคัญ',
    deviceAndSharingRule:
      'ใช้งานผ่านบัญชีเฉพาะบุคคลของนักกฎหมายในฝ่าย และตั้ง Shared Project "Corporate Legal Templates" เก็บข้อกำหนดมาตรฐานของกลุ่มบริษัท',
    zdrAndPrivacyNote:
      'Zero Data Training 100% บน Team Plan และควรตัดชื่อบุคคลหรือคู่กรณีพิเศษออกก่อนนำร่างสัญญาเข้าตรวจ',
    proTricks: [
      'กำหนด System Instruction ใน Project ให้ตรวจสัญญาเทียบกับ Red Flags Checklist ของบริษัททุกครั้ง',
      'สั่งเทียบสัญญาฉบับคู่ค้าแก้ไขกับฉบับมาตรฐานเพื่อหาข้อความที่เปลี่ยนไปทีละมาตรา',
      'ใช้สรุปตารางภาระผูกพันและวันครบกำหนดต่อสัญญาให้ฝ่ายธุรกิจอ่านเข้าใจง่าย',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยตรวจทานสัญญาและกำกับดูแลกฎหมาย (Legal Review Assistant)',
      aiJd: 'ช่วยตรวจทานร่างสัญญาทางธุรกิจไทย-อังกฤษ ชี้จุดเสี่ยงตามเช็กลิสต์องค์กร ตรวจข้อกำหนด PDPA และสรุปภาระผูกพันตามสัญญา',
      asIsProcess:
        'นิติกรต้องอ่านตรวจสัญญาความยาว 30–100 หน้าด้วยตัวเองทีละฉบับและทำตารางสรุปความเสี่ยง ใช้เวลาประมาณ 25 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 25,
      targetHoursSaved: 11,
      aiFunctions: [
        'ตรวจร่างสัญญาทางธุรกิจและชี้จุดเสี่ยง (Risk Flagging & Redlining)',
        'เทียบความแตกต่างระหว่างสัญญาฉบับร่างกับฉบับคู่ค้าแก้ไข',
        'ตรวจเช็กความครบถ้วนของข้อกำหนด PDPA และ DPA',
      ],
      expectedBenefits: 'ลดเวลารีวิวสัญญาเบื้องต้นลงครึ่งหนึ่ง ช่วยให้นิติกรโฟกัสที่การเจรจาและข้อกฎหมายซับซ้อนได้มากขึ้น',
      recommendedSeats: 2,
    },
  },
  {
    id: 'internal_audit',
    deptCode: 'IA',
    deptName: 'ฝ่ายตรวจสอบภายใน',
    deptNameEn: 'Internal Audit',
    colorTheme: 'purple',
    iconName: 'ShieldCheck',
    headcountActual: 10,
    headcountOc: 23,
    workCharacteristics: [
      'ตรวจสอบความถูกต้องของการควบคุมภายใน (Internal Controls & Compliance Audit)',
      'เทียบระเบียบปฏิบัติและกระดาษทำการ (Workpapers) กับกรอบควบคุม COSO',
      'วิเคราะห์ความผิดปกติของข้อมูลธุรกรรมสุ่มตรวจ (Anomaly & Sampling Review)',
      'ร่างรายงานข้อสังเกตการตรวจสอบและข้อเสนอแนะแก้ไข (Audit Findings & CAPA)',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (Gap Analysis เทียบกรอบ COSO และร่าง Audit Findings)',
    secondaryModel: 'Claude Haiku (สรุปบันทึกการประชุมตรวจสอบ)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 1,
    whyThisFits:
      'งานตรวจสอบภายในต้องการความละเอียดในการจับความไม่สอดคล้องระหว่าง SOP กับหลักฐานตรวจจริง Claude Sonnet ทำ Gap Analysis และเขียนสำนวนรายงานที่เป็นกลางได้ดี',
    deviceAndSharingRule:
      'จัดสรร 1 ที่นั่งหลักให้ทีม Audit (สามารถขยายเพิ่มจากโควตาหมุนเวียนได้หากตรวจพบ ROI ชัดเจน) โดยใช้ Shared Project เก็บ Checklist มาตรฐาน',
    zdrAndPrivacyNote:
      'ห้ามนำข้อมูลธุรกรรมที่มีข้อมูลส่วนบุคคลหรือข้อมูลลับทางการค้าเข้าตรวจโดยตรง ให้ Mask ข้อมูลและใช้เฉพาะข้อมูลสุ่มตัวอย่างที่ตัดตัวตนออกแล้ว',
    proTricks: [
      'ให้เทียบ SOP ของหน่วยงานที่เข้าตรวจกับกรอบควบคุมภายในเพื่อหาจุดควบคุมที่ขาดหาย',
      'ช่วยปรับสำนวนข้อสังเกต (Audit Findings) ให้อ้างอิงหลักฐานและเกณฑ์ชัดเจนเป็นมาตรฐานเดียวกัน',
      'ใช้สรุปความคืบหน้าการปิดประเด็น CAPA จากหลายฝ่ายในรอบไตรมาส',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยวิเคราะห์การควบคุมภายในและรายงานตรวจสอบ (Internal Audit Assistant)',
      aiJd: 'ช่วยวิเคราะห์ช่องว่างการควบคุมภายใน (Gap Analysis) เทียบ SOP และร่างข้อสังเกตการตรวจสอบที่เป็นระบบ',
      asIsProcess:
        'ผู้ตรวจสอบต้องอ่านระเบียบและกระดาษทำการจำนวนมากเพื่อสรุปความเบี่ยงเบนและเขียนรายงานตรวจสอบ ใช้เวลาประมาณ 18 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 18,
      targetHoursSaved: 8,
      aiFunctions: [
        'วิเคราะห์ Gap Analysis ระหว่างระเบียบปฏิบัติจริงกับกรอบควบคุมภายใน',
        'ช่วยจัดโครงสร้างและร่างรายงานข้อสังเกตการตรวจสอบ (Audit Findings)',
        'สรุปความผิดปกติเบื้องต้นจากชุดข้อมูลสุ่มตรวจที่ปกปิดข้อมูลส่วนบุคคลแล้ว',
      ],
      expectedBenefits: 'เพิ่มความครอบคลุมในการตรวจเอกสารและลดเวลาจัดทำรายงานสรุปผลตรวจสอบลงอย่างชัดเจน',
      recommendedSeats: 1,
    },
  },
  {
    id: 'digital_innovation_it',
    deptCode: 'DIT',
    deptName: 'ฝ่ายเทคโนโลยีสารสนเทศและนวัตกรรมดิจิทัล',
    deptNameEn: 'Digital Innovation Technology',
    colorTheme: 'cyan',
    iconName: 'Code2',
    headcountActual: 4,
    headcountOc: 4,
    expiredPilotNote: 'เคยได้รับอนุมัติ Pilot: Enterprise AI Portal (OpenRouter) เมื่อ ก.ค. 2026 (หมดอายุแล้ว) จึงรวมเป็นแกนหลักในแผนปี 2027 ชุดนี้',
    workCharacteristics: [
      'พัฒนาเว็บพอร์ทัลและแอปพลิเคชันภายในองค์กร (TypeScript, React, SQL, Backend APIs)',
      'ใช้งาน Claude Code CLI ช่วยเขียนโค้ด ดีบั๊ก และรีแฟกเตอร์ระบบทั้งโมดูลต่อเนื่องทั้งวัน',
      'ออกแบบสถาปัตยกรรมระบบ เชื่อมต่อ API และดูแลโครงสร้างคลาวด์/CI-CD',
      'ตรวจสอบช่องโหว่ความปลอดภัยโค้ด (Code Review & Automated Tests)',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet / Opus + Claude Code (Coding ต่อเนื่องทั้งวัน)',
    secondaryModel: 'Claude Haiku (งานคอมเมนต์โค้ดและคำถามเร็ว)',
    licensingType: 'Subscription (Claude Team Premium)',
    estimatedCostPerSeat: '$100 - $125 / คน / เดือน (โควตาสูงกว่า Standard 5 เท่า)',
    recommendedSeats: 1,
    whyThisFits:
      'งานพัฒนาซอฟต์แวร์และ Claude Code CLI ใช้ Token สูงมากต่อรอบ 5 ชั่วโมง หากใช้ Standard จะติดลิมิตภายในไม่กี่คำสั่ง Premium จึงจำเป็นเพื่อให้พัฒนาได้ต่อเนื่องในบัญชีเดียว',
    deviceAndSharingRule:
      'จัดสรรเริ่มต้น 1 ที่นั่ง Premium สำหรับแกนหลักทีมวิศวกร เพื่อพัฒนาและดูแลระบบ Worklog รวมถึงเครื่องมือ AI กลางให้ทุกฝ่ายในองค์กร (1 บัญชี = 1 พนักงาน ใช้ได้ไม่เกิน 3 อุปกรณ์ของตนเอง)',
    zdrAndPrivacyNote:
      'Zero Data Training ป้องกัน Source Code รั่วไหล และห้ามใส่ API Keys, Passwords หรือ Connection Strings ลงใน Prompt เด็ดขาด',
    proTricks: [
      'ใช้ Claude Code CLI ทำงานบน Terminal เพื่อตรวจแก้หลายไฟล์และรันทดสอบอัตโนมัติในรอบเดียว',
      'ตั้ง CLAUDE.md / Shared Project เก็บมาตรฐานโค้ด กฎความปลอดภัย และโครงสร้าง DB ขององค์กร',
      'ใช้ช่วยเขียน Unit / Integration Tests และสแกนจุดเสี่ยง OWASP ก่อนขึ้น Production',
    ],
    prefillForm: {
      tier: 'team_premium',
      title: 'วิศวกรซอฟต์แวร์และนวัตกรรมดิจิทัล (DIT Engineering Co-pilot)',
      aiJd: 'ช่วยเขียนโค้ด Full-stack ดีบั๊กระบบที่ซับซ้อน เขียนชุดทดสอบอัตโนมัติ และรีวิวความปลอดภัยสถาปัตยกรรมระบบผ่าน Claude Code',
      asIsProcess:
        'ทีมพัฒนามี 4 คนแต่ต้องดูแลและสร้างระบบงานให้ทั้งองค์กร งานเขียนโค้ด ทดสอบ และแก้บั๊กใช้เวลาประมาณ 35 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 35,
      targetHoursSaved: 16,
      aiFunctions: [
        'เขียนและรีแฟกเตอร์โค้ดระบบงานภายใน (TypeScript, React, SQL, APIs)',
        'ใช้ Claude Code CLI ดีบั๊กและสร้างชุดทดสอบอัตโนมัติทั้งโมดูล',
        'ตรวจสอบความปลอดภัยโค้ดและจัดทำเอกสารสถาปัตยกรรมระบบ',
      ],
      expectedBenefits: 'เพิ่มความเร็วในการส่งมอบฟีเจอร์และแก้ปัญหาทางเทคนิคให้กับทุกฝ่ายด้วยทีมขนาดเล็กได้อย่างคุ้มค่า',
      recommendedSeats: 1,
    },
  },
  {
    id: 'management',
    deptCode: 'MGMT',
    deptName: 'ฝ่ายบริหาร',
    deptNameEn: 'Management',
    colorTheme: 'indigo',
    iconName: 'Briefcase',
    headcountActual: 3,
    headcountOc: 3,
    workCharacteristics: [
      'กลั่นกรองและสรุปประเด็นสำคัญจากเอกสารการประชุมคณะกรรมการและรายงานประจำเดือน',
      'วิเคราะห์ตัวเลขผลประกอบการข้ามสายงานและตั้งคำถามสำคัญก่อนตัดสินใจลงทุน',
      'ร่างสารสื่อสารนโยบาย ทิศทางองค์กร และบทสรุปผู้บริหารภาษาไทย-อังกฤษ',
      'ตรวจสอบความสอดคล้องของข้อเสนอโครงการจากแต่ละฝ่ายเทียบกับเป้าหมายกลยุทธ์',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (สรุปเอกสารบอร์ดและวิเคราะห์ประเด็นเชิงกลยุทธ์)',
    secondaryModel: 'Claude Haiku (ร่างบันทึกสั่งการและสื่อสารสั้น)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 1,
    whyThisFits:
      'ช่วยให้ผู้บริหารย่อยเอกสารหนาหลายสิบหน้าก่อนเข้าประชุมได้ภายในไม่กี่นาที พร้อมใช้เป็นตัวอย่างจริงในการนำร่องการใช้งานระดับองค์กร',
    deviceAndSharingRule:
      'จัดสรร 1 ที่นั่งในกลุ่มผู้บริหาร (สลับใช้งานระหว่างคอมพิวเตอร์และมือถือส่วนตัวได้สะดวก) และไม่แชร์บัญชีร่วมกับผู้อื่น',
    zdrAndPrivacyNote:
      'Zero Data Training คุ้มครองข้อมูลการตัดสินใจบริหาร โดยห้ามป้อนข้อมูลดีล M&A ลับขั้นสูงสุดหรือข้อมูลส่วนบุคคลอ่อนไหว',
    proTricks: [
      'อัปโหลดรายงานหลายฝ่ายพร้อมกันแล้วสั่งสรุปเป็นประเด็นที่ต้องตัดสินใจ (Decision Points) 1 หน้า',
      'ใช้ช่วยทบทวนความสมบูรณ์ของข้อเสนอโครงการและตั้งคำถามเจาะลึกด้านความเสี่ยง',
      'ใช้ช่วยเกลาสำนวนสารสื่อสารองค์กรให้กระชับและตรงประเด็นทั้งภาษาไทยและอังกฤษ',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยกลั่นกรองข้อมูลและเอกสารผู้บริหาร (Executive Briefing Assistant)',
      aiJd: 'ช่วยสรุปสาระสำคัญจากเอกสารประชุมบอร์ด วิเคราะห์ประเด็นความเสี่ยงของข้อเสนอโครงการ และร่างเอกสารสื่อสารระดับบริหาร',
      asIsProcess:
        'ผู้บริหารต้องอ่านเอกสารประกอบการประชุมและรายงานจากหลายสายงานจำนวนมากก่อนตัดสินใจ ใช้เวลาประมาณ 14 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 14,
      targetHoursSaved: 6,
      aiFunctions: [
        'สรุปประเด็นสำคัญและจุดตัดสินใจจากเอกสารประชุมขนาดยาว',
        'วิเคราะห์เปรียบเทียบข้อเสนอโครงการและความคุ้มค่าข้ามฝ่ายงาน',
        'ร่างและเกลาสารสื่อสารนโยบายองค์กรสองภาษา',
      ],
      expectedBenefits: 'ลดเวลาเตรียมตัวก่อนประชุมผู้บริหารและช่วยให้จับประเด็นความเสี่ยงข้ามสายงานได้แม่นยำขึ้น',
      recommendedSeats: 1,
    },
  },
  {
    id: 'share_holding',
    deptCode: 'SHO',
    deptName: 'กลุ่ม Share Holding (SHO)',
    deptNameEn: 'Share Holding',
    colorTheme: 'orange',
    iconName: 'ShieldCheck',
    headcountActual: 15,
    headcountOc: 15,
    workCharacteristics: [
      'วิเคราะห์ผลการดำเนินงาน พอร์ตการลงทุน และงบการเงินของบริษัทย่อยและบริษัทร่วม',
      'จัดทำและตรวจทานรายงานผู้ถือหุ้น วาระการประชุมผู้ถือหุ้น และเอกสารประกอบบอร์ด Holding',
      'ตรวจสอบเงื่อนไขสัญญาร่วมทุน (Shareholders Agreement / JV) และภาระผูกพันข้ามบริษัท',
      'ติดตามการปฏิบัติตามหลักธรรมาภิบาล โครงสร้างการถือหุ้น และมติที่ประชุมสำคัญ',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet (วิเคราะห์งบบริษัทในเครือและสัญญาร่วมทุน)',
    secondaryModel: 'Claude Haiku (สรุปมติที่ประชุมและบันทึกติดตามงาน)',
    licensingType: 'Subscription (Claude Team Standard)',
    estimatedCostPerSeat: '$20 - $25 / คน / เดือน',
    recommendedSeats: 2,
    whyThisFits:
      'งาน Share Holding ต้องเปรียบเทียบตัวเลขการเงินและข้อตกลงทางกฎหมายของหลายบริษัทในเครือพร้อมกัน Claude Sonnet จัดการเอกสารหลายฉบับในบริบทเดียวได้แม่นยำ',
    deviceAndSharingRule:
      'จัดสรร 2 ที่นั่งสำหรับผู้รับผิดชอบหลักในกลุ่ม SHO และใช้ Shared Project เก็บโครงสร้างกลุ่มบริษัทและสรุปมติสำคัญร่วมกัน',
    zdrAndPrivacyNote:
      'Zero Data Training 100% บน Team Plan พร้อมย้ำข้อห้ามไม่นำข้อมูลดีล M&A ที่ยังไม่เปิดเผยต่อสาธารณะหรือข้อมูลลับทางการค้าขั้นสูงสุดขึ้นระบบ',
    proTricks: [
      'สร้าง Shared Project รวบรวมสรุปรายงานประจำงวดของแต่ละบริษัทย่อยเพื่อเปรียบเทียบภาพรวมกลุ่ม',
      'ใช้ช่วยสกัดเงื่อนไขสิทธิและหน้าที่ในสัญญาร่วมทุนออกมาเป็นตารางเช็กลิสต์ติดตามรายไตรมาส',
      'ใช้สรุปวาระและมติการประชุมผู้ถือหุ้นให้กระชับและตรวจสอบง่าย',
    ],
    prefillForm: {
      tier: 'team_standard',
      title: 'ผู้ช่วยวิเคราะห์พอร์ตการถือหุ้นและงานกำกับ Holding (Share Holding Assistant)',
      aiJd: 'ช่วยสรุปและเปรียบเทียบผลการดำเนินงานบริษัทในเครือ ตรวจทวนข้อตกลงในสัญญาร่วมทุน และเตรียมเอกสารประชุมผู้ถือหุ้น',
      asIsProcess:
        'ทีม Share Holding ต้องรวบรวมรายงานจากหลายบริษัทย่อยและอ่านทวนข้อตกลงการถือหุ้นด้วยตนเอง ใช้เวลาประมาณ 20 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 20,
      targetHoursSaved: 9,
      aiFunctions: [
        'สรุปและเปรียบเทียบผลการดำเนินงานข้ามบริษัทในเครือ',
        'สกัดเงื่อนไขสำคัญจากสัญญาร่วมทุนและบันทึกข้อตกลงผู้ถือหุ้น',
        'ช่วยเตรียมบทสรุปวาระการประชุมและติดตามมติสำคัญ',
      ],
      expectedBenefits: 'ร่นเวลาสรุปภาพรวมพอร์ตบริษัทในเครือและลดโอกาสตกหล่นเงื่อนไขผูกพันตามสัญญาร่วมทุน',
      recommendedSeats: 2,
    },
  },
  {
    id: 'process_improvement',
    deptCode: 'PI',
    deptName: 'ฝ่ายปรับปรุงกระบวนการ',
    deptNameEn: 'Process Improvement',
    colorTheme: 'purple',
    iconName: 'Settings',
    headcountActual: 3,
    headcountOc: 3,
    expiredPilotNote: 'เคยได้รับอนุมัติ Pilot: Enterprise AI Portal (OpenRouter) เมื่อ ก.ค. 2026 (หมดอายุแล้ว) จึงรวมเป็นแกนหลักในแผนปี 2027 ชุดนี้',
    workCharacteristics: [
      'วิเคราะห์ผังกระบวนการทำงานข้าม 11 ฝ่ายงาน (As-Is vs To-Be Workflows) และตัดขั้นตอนซ้ำซ้อน',
      'บริหารจัดการระบบ AI Enterprise Hub, เกณฑ์ CoE Rubric และติดตามตัวเลข ROI รายเดือน',
      'ออกแบบและทดสอบต้นแบบ Prompt / Workflow อัตโนมัติ (Shared Projects & Standards) ให้ทุกฝ่ายนำไปใช้ต่อ',
      'จัดกิจกรรมถ่ายทอดความรู้ (BU Sharing / KM Days) และสอบทานผลลัพธ์จาก Daily Worklog',
    ],
    recommendedProvider: 'Anthropic',
    primaryModel: 'Claude Sonnet / Opus + Claude Code (ออกแบบ Workflow และมาตรฐานกลาง)',
    secondaryModel: 'Claude Haiku (สรุปรายงานการประชุมและเช็กข้อมูลเร็ว)',
    licensingType: 'Subscription (Claude Team Premium)',
    estimatedCostPerSeat: '$100 - $125 / คน / เดือน (โควตาสูงกว่า Standard 5 เท่า)',
    recommendedSeats: 1,
    whyThisFits:
      'ทีม Process Improvement ทำหน้าที่เป็นแกนกลางออกแบบระบบงาน วัดผล ROI และสร้างต้นแบบ AI Workflow ให้ทั้ง 11 ฝ่ายตลอดวัน จึงต้องใช้สิทธิ์ Premium เพื่อไม่ให้ติดข้อจำกัดระหว่างทดสอบและช่วยฝ่ายอื่น',
    deviceAndSharingRule:
      'จัดสรร 1 ที่นั่ง Premium สำหรับแกนหลักด้าน AI Process & Governance เพื่อดูแลมาตรฐานกลาง WI-PI-AI-001 และสร้างแม่แบบ Shared Projects ให้ฝ่ายงานต่างๆ',
    zdrAndPrivacyNote:
      'ปฏิบัติตาม WI-PI-AI-001 อย่างเคร่งครัด ใช้ข้อมูลตัวอย่างที่ผ่านการ Masking แล้วในการสร้าง Workflow ต้นแบบให้ฝ่ายงานอื่น',
    proTricks: [
      'ใช้สร้างชุด Template และ System Instruction มาตรฐานให้แต่ละฝ่ายนำไปวางใน Shared Project ของตัวเองได้ทันที',
      'วิเคราะห์ข้อมูลสรุปรายงานรายเดือนและหาคอขวดจากผังกระบวนการข้ามแผนก',
      'ใช้ Claude Code ช่วยสร้างต้นแบบเครื่องมืออัตโนมัติและสคริปต์ตรวจสอบคุณภาพข้อมูล',
    ],
    prefillForm: {
      tier: 'team_premium',
      title: 'วิศวกรปรับปรุงกระบวนการและศูนย์กลาง AI CoE (Process & AI Governance Co-pilot)',
      aiJd: 'ช่วยวิเคราะห์และออกแบบผังกระบวนการข้าม 11 ฝ่ายงาน สร้างต้นแบบ AI Workflow มาตรฐานกลาง และวิเคราะห์ข้อมูลผลลัพธ์ ROI ขององค์กร',
      asIsProcess:
        'ทีม PI มี 3 คน ต้องลงเก็บข้อมูลกระบวนการ ออกแบบมาตรฐานกลาง และช่วยทำต้นแบบให้ทุกสายงาน ใช้เวลาประมาณ 24 ชม./สัปดาห์',
      workFrequency: 'daily',
      asIsHours: 24,
      targetHoursSaved: 10,
      aiFunctions: [
        'วิเคราะห์คอขวดและออกแบบกระบวนการทำงานใหม่ (As-Is / To-Be) ข้ามฝ่าย',
        'สร้างต้นแบบ Prompt และ Workflow มาตรฐานกลางให้ทุกฝ่ายใช้งานต่อได้ทันที',
        'สังเคราะห์รายงานผลการใช้งาน AI รายเดือนและจัดทำสรุปนำเสนอฝ่ายจัดการ',
      ],
      expectedBenefits: 'ช่วยให้ทีมขนาด 3 คนเป็นตัวคูณในการยกระดับกระบวนการและสร้างมาตรฐาน AI ให้ครบทั้ง 11 ฝ่ายงานได้ทันเวลา',
      recommendedSeats: 1,
    },
  },
];

/**
 * ฟังก์ชันตัวช่วยค้นหาและคำนวณสถิติของ Department Presets
 */

export function getDepartmentPresetById(id: string): DepartmentAiPreset | undefined {
  return DEPARTMENT_AI_PRESETS.find((preset) => preset.id === id);
}

export function getLicensingRouteById(id: AiLicensingRouteId): AiLicensingRoute | undefined {
  return LICENSING_ROUTES.find((route) => route.id === id);
}

export function calculateTotalRecommendedSeats(): number {
  return DEPARTMENT_AI_PRESETS.reduce((sum, dept) => sum + dept.recommendedSeats, 0);
}

export function calculateTotalActualHeadcount(): number {
  return DEPARTMENT_AI_PRESETS.reduce((sum, dept) => sum + dept.headcountActual, 0);
}
