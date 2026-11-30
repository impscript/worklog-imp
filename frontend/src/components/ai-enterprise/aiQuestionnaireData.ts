/**
 * AI Needs Assessment Questionnaire Engine & Types
 * ระบบประเมินความต้องการใช้งาน AI และจับคู่โมเดลที่เหมาะสมตามระเบียบองค์กร WI-PI-AI-001
 *
 * ครอบคลุมการวิเคราะห์ 5 มิติ:
 * 1. เป้าหมายหลักในการใช้งาน (Primary Goal)
 * 2. ระดับความลับของข้อมูล (Data Sensitivity & Privacy)
 * 3. ความต้องการพิเศษเฉพาะทาง (Special Needs / Workloads)
 * 4. รูปแบบการทำงานร่วมกัน (Collaboration Mode)
 * 5. ความถี่และปริมาณการใช้งาน (Usage Frequency)
 */

import { DEPARTMENT_AI_PRESETS, type DepartmentAiPreset } from './aiDepartmentPresets';

export interface WizardQuestionOption {
  id: string;
  label: string;
  description: string;
  badge?: string;
  iconName: string;
  tags?: string[];
}

export interface WizardQuestion {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  options: WizardQuestionOption[];
}

export interface WizardAnswers {
  primaryGoal?: string; // Q1: numbers_accounting | writing_comms | creative_media | coding_automation | research_analysis
  dataSensitivity?: string; // Q2: public | internal | confidential | restricted
  specialNeeds?: string; // Q3: dashboard_visuals | image_gen | erp_database | long_docs
  collaborationMode?: string; // Q4: solo_pro | team_shared
  usageFrequency?: string; // Q5: ad_hoc | daily_standard | heavy_all_day
}

export interface AssessmentResult {
  matchedRouteId: 'subscription_team' | 'subscription_premium';
  recommendedProvider: string; // e.g. 'Anthropic Claude'
  primaryModel: string; // e.g. 'Claude Sonnet'
  secondaryModel: string;
  estimatedCost: string;
  recommendedSeats: number;
  summaryTitle: string;
  matchReason: string;
  keyFeatures: string[];
  complianceNotice: string;
  multiDeviceRule: string;
  suggestedDepartmentId?: string; // e.g. 'accounting_finance', 'digital_innovation_it', 'business_development_commercial', etc.
}

export const WIZARD_QUESTIONS: WizardQuestion[] = [
  {
    id: 'primaryGoal',
    stepNumber: 1,
    title: 'เป้าหมายหลักในการนำ AI มาช่วยงาน (Primary Work Goal)',
    subtitle: 'เลือกประเภทของงานที่คุณหรือทีมต้องจัดการเป็นประจำมากที่สุด เพื่อกำหนดจุดเด่นของ AI Model',
    options: [
      {
        id: 'numbers_accounting',
        label: 'ตัวเลข งบการเงิน บัญชี และสูตรคำนวณ Excel',
        description: 'วิเคราะห์งบดุล ภ.ง.ด. กระทบยอดบัญชีแยกประเภท (GL) ตรวจสอบความถูกต้องของตารางคำนวณซับซ้อน',
        badge: 'ความแม่นยำสูง (Precision)',
        iconName: 'Calculator',
        tags: ['Claude Sonnet', 'งบการเงิน & GL', 'ภาษี ภ.ง.ด.', 'Excel/CSV']
      },
      {
        id: 'writing_comms',
        label: 'ร่างเอกสาร หนังสือราชการ และสื่อสารองค์กร',
        description: 'ร่างหนังสือทางการ อีเมลธุรกิจ จัดทำบันทึกข้อความ สรุปการประชุม แปลภาษา และขัดเกลาสำนวน',
        badge: 'งานประจำวัน (Daily Comms)',
        iconName: 'FileText',
        tags: ['Claude Haiku', 'หนังสือราชการ', 'อีเมลธุรกิจ', 'สรุปการประชุม']
      },
      {
        id: 'creative_media',
        label: 'คอนเทนต์ สื่อการตลาด และงานสร้างสรรค์',
        description: 'ให้ Claude ช่วยคิดคอนเซ็ปต์ เขียนบรีฟ สคริปต์ แคปชัน และข้อความโฆษณา (Claude ไม่สร้างภาพให้โดยตรง)',
        badge: 'ความคิดสร้างสรรค์ (Visual AI)',
        iconName: 'Sparkles',
        tags: ['คอนเซ็ปต์แคมเปญ', 'บรีฟงานออกแบบ', 'สคริปต์ & แคปชัน']
      },
      {
        id: 'coding_automation',
        label: 'เขียนโปรแกรม พัฒนาระบบ และระบบอัตโนมัติ (Automation)',
        description: 'เขียนโค้ด Python, SQL, Web API ดีบั๊กข้อผิดพลาด และเชื่อมโยงระบบอัตโนมัติข้ามเครื่องมือ',
        badge: 'วิศวกรรม & IT (High Throughput)',
        iconName: 'Code2',
        tags: ['Claude Sonnet & Code CLI', 'Full-stack & API', 'Python / n8n', 'Automated QA']
      },
      {
        id: 'research_analysis',
        label: 'ค้นคว้า วิจัย วิเคราะห์สัญญา และเอกสารยาว',
        description: 'อ่านสรุปสัญญาทางกฎหมาย ข้อกำหนดจัดซื้อ (TOR) รายงานวิเคราะห์คู่แข่ง และนโยบายหนา 50-100+ หน้า',
        badge: 'วิเคราะห์เชิงลึก (Deep Reasoning)',
        iconName: 'Scale',
        tags: ['Claude Sonnet', 'เอกสารยาว', 'ตรวจสัญญา & TOR']
      }
    ]
  },
  {
    id: 'dataSensitivity',
    stepNumber: 2,
    title: 'ระดับชั้นความลับของข้อมูลที่นำมาประมวลผล (Data Sensitivity)',
    subtitle: 'อ้างอิงตามระเบียบความปลอดภัยสารสนเทศและ WI-PI-AI-001 เพื่อกำหนดมาตรการกักเก็บข้อมูล',
    options: [
      {
        id: 'public',
        label: 'ข้อมูลสาธารณะทั่วไป (Public Data)',
        description: 'ข่าวสาร ข้อมูลที่เปิดเผยต่อสาธารณะ บทความวิชาการ คู่มือมาตรฐานสากล หรือข้อมูลบนเว็บไซต์ทั่วไป',
        badge: 'ปลอดภัยไร้ข้อจำกัด',
        iconName: 'Globe',
        tags: ['ข่าวสารทั่วไป', 'คู่มือมาตรฐาน', 'ข้อมูลสาธารณะ']
      },
      {
        id: 'internal',
        label: 'ข้อมูลใช้เฉพาะภายในองค์กร (Internal Use Only)',
        description: 'บันทึกข้อความภายใน ขั้นตอนการทำงาน (SOP) คู่มือพนักงาน และแบบฟอร์มเอกสารของบริษัท',
        badge: 'ใช้งานได้ตามปกติ',
        iconName: 'Building',
        tags: ['SOP ภายใน', 'คู่มือพนักงาน', 'บันทึกช่วยจำ']
      },
      {
        id: 'confidential',
        label: 'ข้อมูลสำคัญทางธุรกิจ (Confidential Data)',
        description: 'งบการเงินภายใน สัญญาคู่ค้า ใบเสนอราคา ข้อมูลเงินเดือน หรือข้อมูลลูกค้าที่มีผลต่อธุรกิจ',
        badge: 'ต้องมี ZDR & Data Masking',
        iconName: 'Shield',
        tags: ['งบการเงิน', 'ราคาจัดซื้อ', 'ข้อมูลคู่ค้า', 'สัญญาทางธุรกิจ']
      },
      {
        id: 'restricted',
        label: 'ข้อมูลลับที่สุด / ความมั่นคง (Restricted / Strictly Secret)',
        description: 'รหัสผ่านระบบ กุญแจ API ข้อมูลลับทางการค้า สูตรการผลิต หรือข้อมูลอ่อนไหว PDPA ระดับสูง',
        badge: 'ห้ามใช้ Public Cloud เด็ดขาด',
        iconName: 'Lock',
        tags: ['API Keys & Passwords', 'สูตรลับทางการค้า', 'PDPA อ่อนไหว', 'Private Only']
      }
    ]
  },
  {
    id: 'specialNeeds',
    stepNumber: 3,
    title: 'ลักษณะความต้องการเฉพาะทางเพิ่มเติม (Special Needs)',
    subtitle: 'เลือกรูปแบบการป้อนข้อมูลและผลลัพธ์ที่ตอบโจทย์ขั้นตอนการทำงานจริงของคุณ',
    options: [
      {
        id: 'dashboard_visuals',
        label: 'ชาร์ต แดชบอร์ด และการนำเสนอข้อมูลสถิติ',
        description: 'แปลงตารางข้อมูลดิบเป็นกราฟ ชาร์ตเปรียบเทียบ KPI และสรุป Insight รายงานผู้บริหาร',
        badge: 'Data Visuals',
        iconName: 'BarChart3',
        tags: ['Charts & KPI', 'Executive Dashboard', 'สถิติเปรียบเทียบ']
      },
      {
        id: 'image_gen',
        label: 'งานคอนเทนต์และบรีฟงานออกแบบ',
        description: 'ร่างบรีฟงานออกแบบ ข้อความบนสื่อ และโครงเรื่อง (ไม่รวมการสร้างภาพ)',
        badge: 'Creative Content',
        iconName: 'Image',
        tags: ['คอนเซ็ปต์แคมเปญ', 'บรีฟงานออกแบบ', 'สคริปต์ & แคปชัน']
      },
      {
        id: 'erp_database',
        label: 'เชื่อมต่อฐานข้อมูล หรือระบบ ERP / SAP / CRM',
        description: 'ต้องการให้ AI ช่วยเขียนคิวรี ตรวจสอบโครงสร้างข้อมูล หรือเชื่อมประสานงานกับระบบหลัก',
        badge: 'System Integration',
        iconName: 'Database',
        tags: ['SQL Queries', 'SAP/ERP Interface', 'ระบบคงคลัง/บิล']
      },
      {
        id: 'long_docs',
        label: 'อ่านเอกสารขนาดยาว หลายสิบหรือหลักร้อยหน้า',
        description: 'อ่านวิเคราะห์สัญญาหนาๆ เล่มรายงานประจำปี TOR หรือมาตรฐาน ISO ครบทั้งเล่มโดยไม่หลุดบริบท',
        badge: 'Large Context (200k+)',
        iconName: 'BookOpen',
        tags: ['สัญญา 50+ หน้า', 'TOR เล่มใหญ่', 'รายงานประจำปี']
      }
    ]
  },
  {
    id: 'collaborationMode',
    stepNumber: 4,
    title: 'รูปแบบการทำงานร่วมกันในฝ่ายหรือทีมงาน (Collaboration Mode)',
    subtitle: 'ช่วยกำหนดประเภทสิทธิ์การใช้งาน (Standard vs Premium) ที่คุ้มค่าที่สุด',
    options: [
      {
        id: 'solo_pro',
        label: 'ผู้เชี่ยวชาญเฉพาะทาง (Solo Specialist)',
        description: 'ใช้งานคนเดียวเป็นหลักในการทำงานเชิงลึก ไม่จำเป็นต้องแชร์ Project หรือสร้างคลังเอกสารร่วมกับผู้อื่น',
        badge: '1 ที่นั่งเฉพาะทาง',
        iconName: 'UserCheck',
        tags: ['ความคล่องตัวเดี่ยว', 'เน้นงานส่วนบุคคล', '1 Account Multi-device']
      },
      {
        id: 'team_shared',
        label: 'ทีมทำงานร่วมกัน พร้อมคลังความรู้กลาง (Team Shared Knowledge)',
        description: 'มีทีม 2 คนขึ้นไป ต้องการแชร์โฟลเดอร์ระเบียบ แบบฟอร์ม และข้อกำหนดกลางใน Shared Projects',
        badge: 'แนะนำสูงสุดสำหรับองค์กร',
        iconName: 'Users',
        tags: ['Shared Projects', 'แชร์โฟลเดอร์กลาง', 'โควตาทีม', 'Zero Data Retention']
      }
    ]
  },
  {
    id: 'usageFrequency',
    stepNumber: 5,
    title: 'ความถี่และปริมาณการใช้งานต่อวัน (Usage Frequency & Workload)',
    subtitle: 'ประเมินเพื่อป้องกันการเจอปัญหา Rate Limit หรือจ่ายค่าบริการใบอนุญาตเกินความจำเป็น',
    options: [
      {
        id: 'ad_hoc',
        label: 'ใช้งานเป็นครั้งคราว (Ad-hoc / นานๆ ครั้ง)',
        description: 'สัปดาห์ละ 1-2 ครั้ง หรือเฉพาะเวลามีงานโปรเจกต์พิเศษ ไม่ได้เปิดใช้งานตลอดวันทำงาน',
        badge: 'ใช้ไม่บ่อย (Standard เพียงพอ)',
        iconName: 'Clock',
        tags: ['สัปดาห์ละ 1-2 ครั้ง', 'ไม่ต้องใช้โควตาสูง']
      },
      {
        id: 'daily_standard',
        label: 'ใช้งานประจำทุกวันในเวลาทำงาน (Daily Standard 2-4 ชม./วัน)',
        description: 'ใช้เปิดควบคู่การทำงานปกติ ร่างอีเมล ตอบแชต ค้นหาข้อมูล และช่วยตรวจงานเป็นประจำ',
        badge: 'มาตรฐานสมดุล (Standard Seat)',
        iconName: 'CalendarCheck',
        tags: ['วันละ 2-4 ชม.', 'โควตากำลังดี', 'ทำงานลื่นไหล']
      },
      {
        id: 'heavy_all_day',
        label: 'ใช้งานเข้มข้นตลอดทั้งวัน (Heavy Power User / 5+ ชม./วัน)',
        description: 'เป็น Co-pilot หลักในการเขียนโค้ด วิเคราะห์งบต่อเนื่องทั้งวัน ต้องการโควตาสูงสุดและประมวลผลเร็ว',
        badge: 'โควตาสูงสุด (Power Co-pilot)',
        iconName: 'Zap',
        tags: ['วันละ 5+ ชม.', 'ต้องการ 5x Capacity', 'Plan Mode / Claude Code']
      }
    ]
  }
];

/**
 * Maps the questionnaire answers to one of the two Claude Team seats employees can request:
 * Standard (everyday work) or Premium (heavy, all-day or coding use). Highly restricted data gets no seat.
 */
export function evaluateAiNeeds(answers: WizardAnswers): AssessmentResult {
  const { primaryGoal, dataSensitivity, specialNeeds, collaborationMode, usageFrequency } = answers;
  const seatsFor = (teamSize: number) => (collaborationMode === 'solo_pro' ? 1 : teamSize);

  // Rule 1: the most restricted data must not go to a cloud AI service at all
  if (dataSensitivity === 'restricted') {
    return {
      matchedRouteId: 'subscription_team',
      recommendedProvider: 'ยังไม่แนะนำให้ใช้ Claude Team',
      primaryModel: 'ไม่มี (รอผู้ดูแลข้อมูลพิจารณา)',
      secondaryModel: '-',
      estimatedCost: '-',
      recommendedSeats: 0,
      summaryTitle: '🔒 ข้อมูลระดับลับที่สุด: ยังไม่ควรนำเข้า Claude Team',
      matchReason:
        'ข้อมูลที่จัดเป็นความลับสูงสุด (รหัสผ่าน กุญแจ API สูตรลับทางการค้า ข้อมูลอ่อนไหวตาม PDPA) ต้องไม่ถูกส่งไปยังบริการ AI บนคลาวด์ หากงานของคุณมีข้อมูลส่วนอื่นที่ไม่ลับ ให้แยกเฉพาะส่วนนั้นมาใช้ AI และขอ Claude Team Standard ได้',
      keyFeatures: [
        'ปรึกษา DPO / IT Security ก่อนนำข้อมูลกลุ่มนี้เข้าระบบใดๆ',
        'แยกเฉพาะงานที่ไม่มีข้อมูลลับออกมาให้ AI ช่วย เช่น ร่างโครงเอกสาร หรือสรุปเนื้อหาทั่วไป',
        'ปกปิดชื่อ เลขบัญชี และข้อมูลระบุตัวตนก่อนอัปโหลดเสมอ',
      ],
      complianceNotice:
        '⚠️ ห้ามนำข้อมูล Restricted ไปกรอกลง AI ใดๆ ตามระเบียบ WI-PI-AI-001 ฝ่าฝืนมีบทลงโทษทางวินัย',
      multiDeviceRule: 'ไม่มีการจัดสรรสิทธิ์ให้จนกว่าจะได้รับอนุมัติจากผู้ดูแลข้อมูล',
    };
  }

  // Rule 2: coding / automation or all-day heavy use needs the larger Premium allowance
  if (primaryGoal === 'coding_automation' || usageFrequency === 'heavy_all_day') {
    const coding = primaryGoal === 'coding_automation';
    return {
      matchedRouteId: 'subscription_premium',
      recommendedProvider: 'Anthropic Claude',
      primaryModel: coding ? 'Claude Sonnet (Coding & Plan Mode)' : 'Claude Sonnet (High Capacity)',
      secondaryModel: 'Claude Haiku (งานสั้นเพื่อประหยัดโควตา)',
      estimatedCost: '$100 - $125 / ที่นั่ง / เดือน (~3,500 - 4,375 บาท)',
      recommendedSeats: seatsFor(3),
      summaryTitle: coding ? '⚡ Claude Team Premium สำหรับวิศวกรรมระบบและระบบอัตโนมัติ' : '🚀 Claude Team Premium สำหรับงานหนักต่อเนื่องทั้งวัน',
      matchReason: coding
        ? 'งานเขียนโปรแกรม สคริปต์ และระบบอัตโนมัติใช้โควตามาก Premium ให้ปริมาณการใช้งานมากกว่า Standard ประมาณ 5 เท่า จึงไม่ติดข้อจำกัดกลางงาน'
        : 'การใช้งานหนักหลายชั่วโมงต่อวันจะใช้โควตา Standard หมดเร็ว Premium ให้ปริมาณการใช้งานมากกว่าประมาณ 5 เท่า ทำงานต่อเนื่องได้ทั้งวัน',
      keyFeatures: [
        'ปริมาณการใช้งานมากกว่า Standard ประมาณ 5 เท่า',
        'เหมาะกับงานโค้ด วิเคราะห์ข้อมูล และเอกสารขนาดใหญ่ที่ต้องทำซ้ำหลายรอบ',
        'ทุกคำขอต้องระบุหน้าที่ของ AI (AI JD) และค่าบริการสูงกว่า Standard ประมาณ 5 เท่า',
      ],
      complianceNotice: coding
        ? 'ห้ามส่ง API Keys, Passwords หรือข้อมูลลับของฐานข้อมูลขึ้นโมเดล ตรวจสอบโค้ดที่ AI สร้างก่อนนำไปใช้เสมอ'
        : 'ปฏิบัติตามมาตรฐาน WI-PI-AI-001 และปกปิดข้อมูลส่วนบุคคลก่อนอัปโหลด',
      multiDeviceRule: '1 ผู้ใช้ล็อกอินได้ทั้งคอมพิวเตอร์และมือถือ ห้ามแชร์บัญชีร่วมกัน',
      suggestedDepartmentId: 'digital_innovation_it',
    };
  }

  // Rule 3: numbers, long documents, research or confidential business data -> Standard, analysis flavour
  if (
    primaryGoal === 'numbers_accounting' ||
    primaryGoal === 'research_analysis' ||
    dataSensitivity === 'confidential' ||
    specialNeeds === 'long_docs'
  ) {
    let deptId = 'accounting_finance';
    if (primaryGoal === 'research_analysis') deptId = 'legal_compliance';
    else if (specialNeeds === 'long_docs' && primaryGoal !== 'numbers_accounting') deptId = 'process_improvement_audit';
    return {
      matchedRouteId: 'subscription_team',
      recommendedProvider: 'Anthropic Claude',
      primaryModel: 'Claude Sonnet (งานตัวเลข งบการเงิน และเอกสารยาว)',
      secondaryModel: 'Claude Haiku (งานร่างเมลและสรุปย่อเพื่อประหยัดโควตา)',
      estimatedCost: '$20 - $25 / ที่นั่ง / เดือน (~700 - 875 บาท)',
      recommendedSeats: seatsFor(3),
      summaryTitle: '📊 Claude Team Standard สำหรับงานวิเคราะห์และเอกสาร',
      matchReason:
        'Standard เพียงพอสำหรับอ่านตาราง Excel งบการเงิน และเอกสารยาว พร้อมการคุ้มครองข้อมูลธุรกิจภายใต้ Team Plan ข้อมูลองค์กรไม่ถูกนำไปเทรนโมเดล',
      keyFeatures: [
        'อ่านและวิเคราะห์งบดุล กระทบยอดบัญชี และสูตรคำนวณ Excel',
        'รองรับเอกสารขนาดยาว (สัญญา, TOR, รายงานประจำปี)',
        'สร้าง Shared Project กลางให้ทีมดึงใช้ได้ทันที',
        'ข้อมูลองค์กรไม่ถูกนำไปใช้เทรน AI',
      ],
      complianceNotice: 'ปกปิดชื่อบุคคลภายนอก เลขที่บัญชี หรือเลขบัตรประชาชนก่อนอัปโหลดเสมอ',
      multiDeviceRule: '1 ผู้ใช้ล็อกอินได้ทั้งคอมพิวเตอร์และมือถือ ห้ามแชร์บัญชีร่วมกัน หากต้องแบ่งปันข้อมูลให้ใช้ Shared Projects',
      suggestedDepartmentId: deptId,
    };
  }

  // Rule 4: creative / content work -> Standard (Claude drafts copy and briefs; it does not generate images)
  if (specialNeeds === 'image_gen' || primaryGoal === 'creative_media') {
    return {
      matchedRouteId: 'subscription_team',
      recommendedProvider: 'Anthropic Claude',
      primaryModel: 'Claude Sonnet (คอนเทนต์และบรีฟงานออกแบบ)',
      secondaryModel: 'Claude Haiku',
      estimatedCost: '$20 - $25 / ที่นั่ง / เดือน (~700 - 875 บาท)',
      recommendedSeats: seatsFor(2),
      summaryTitle: '🎨 Claude Team Standard สำหรับงานคอนเทนต์และสื่อการตลาด',
      matchReason:
        'Claude ช่วยคิดคอนเซ็ปต์ เขียนบรีฟ สคริปต์ แคปชัน และข้อความโฆษณาได้ดี แต่ไม่สร้างรูปภาพให้โดยตรง หากต้องใช้เครื่องมือสร้างภาพให้ปรึกษาฝ่าย IT แยกต่างหาก',
      keyFeatures: [
        'ร่างคอนเซ็ปต์แคมเปญ สคริปต์ และแคปชันหลายรูปแบบ',
        'เขียนบรีฟงานออกแบบให้ทีมกราฟิกใช้ต่อได้ทันที',
        'ปรับน้ำเสียงและแปลภาษา',
      ],
      complianceNotice: 'ตรวจสอบลิขสิทธิ์และห้ามนำข้อมูลลูกค้าแบบไม่ปกปิดขึ้นประมวลผล',
      multiDeviceRule: '1 ผู้ใช้ล็อกอินได้ทั้งคอมพิวเตอร์และมือถือ ห้ามแชร์บัญชีร่วมกัน',
      suggestedDepartmentId: 'business_development_commercial',
    };
  }

  // Default: everyday writing, communication and light analysis -> Standard
  return {
    matchedRouteId: 'subscription_team',
    recommendedProvider: 'Anthropic Claude',
    primaryModel: 'Claude Sonnet',
    secondaryModel: 'Claude Haiku',
    estimatedCost: '$20 - $25 / ที่นั่ง / เดือน (~700 - 875 บาท)',
    recommendedSeats: seatsFor(2),
    summaryTitle: '💼 Claude Team Standard สำหรับงานประจำวัน',
    matchReason:
      'สมดุลระหว่างความสามารถ การทำงานร่วมกันในทีม และความปลอดภัย เหมาะกับงานร่างเอกสาร สื่อสาร แปลภาษา และวิเคราะห์ประจำวัน รวมถึงผู้ที่ใช้งานไม่บ่อย',
    keyFeatures: [
      'ร่างหนังสือ อีเมล และเอกสารนำเสนอ',
      'แปลภาษาและปรับระดับภาษาทางการ',
      'สร้าง Shared Projects สำหรับงานในฝ่าย',
      'ข้อมูลองค์กรไม่ถูกนำไปใช้เทรน AI',
    ],
    complianceNotice: 'รักษาความปลอดภัยข้อมูลตามระเบียบ WI-PI-AI-001 ห้ามนำข้อมูลลูกค้าหรือพนักงานแบบไม่ปกปิดขึ้นประมวลผล',
    multiDeviceRule: 'ล็อกอินอุปกรณ์ส่วนตัวได้ แต่ห้ามแชร์รหัสผ่านร่วมกันในแผนก',
    suggestedDepartmentId: 'human_resources',
  };
}

/**
 * ดึงข้อมูล Department Preset จาก ID ที่แนะนำ
 */
export function getSuggestedDepartmentPreset(departmentId?: string): DepartmentAiPreset | undefined {
  if (!departmentId) return undefined;
  return DEPARTMENT_AI_PRESETS.find((p) => p.id === departmentId);
}
