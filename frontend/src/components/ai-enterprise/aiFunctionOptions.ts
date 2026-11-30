/** What a requester can ask AI to help with. Stored as ids in `ai_functions`; ids already saved in the database must not change. */
export interface AiFunctionOption {
  id: string;
  label: string;
  desc: string;
  group: string;
}

/** Selecting this id reveals a free-text field; the text lives in `AiUseCase.ai_function_other`. */
export const OTHER_FUNCTION_ID = 'other';
export const OTHER_FUNCTION_MAX_LENGTH = 200;

export const AI_FUNCTION_GROUPS = [
  'งานทั่วไปทุกแผนก',
  'การเงิน & บัญชี',
  'จัดซื้อ สัญญา & กฎหมาย',
  'ทรัพยากรบุคคล',
  'การตลาด ขาย & บริการลูกค้า',
  'ปฏิบัติการ ผลิต คุณภาพ & ความปลอดภัย',
  'IT ดิจิทัล & ข้อมูล',
  'วางแผน บริหาร & ปรับปรุงกระบวนการ',
] as const;

/** Short tab names for the picker. */
export const AI_FUNCTION_GROUP_SHORT: Record<string, string> = {
  'งานทั่วไปทุกแผนก': 'ทั่วไป',
  'การเงิน & บัญชี': 'การเงิน/บัญชี',
  'จัดซื้อ สัญญา & กฎหมาย': 'จัดซื้อ/กฎหมาย',
  'ทรัพยากรบุคคล': 'HR',
  'การตลาด ขาย & บริการลูกค้า': 'ตลาด/ขาย/ลูกค้า',
  'ปฏิบัติการ ผลิต คุณภาพ & ความปลอดภัย': 'ปฏิบัติการ/คุณภาพ',
  'IT ดิจิทัล & ข้อมูล': 'IT/ข้อมูล',
  'วางแผน บริหาร & ปรับปรุงกระบวนการ': 'วางแผน/บริหาร',
};

const G = AI_FUNCTION_GROUPS;

export const AI_FUNCTION_OPTIONS: AiFunctionOption[] = [
  // Ids below existed before the list was widened; keep them as they are.
  { id: 'synthesis', group: G[0], label: 'วิเคราะห์/สรุปเอกสารขนาดยาว (Document Synthesis)', desc: 'อ่านและสรุปรายงาน, สัญญา, TOR' },
  { id: 'coding', group: G[0], label: 'ร่างเนื้อหา/ช่วยเขียนโค้ด (Drafting & Coding)', desc: 'เขียนโปรแกรม, เขียนอีเมล, สรุปข่าว' },
  { id: 'translation', group: G[0], label: 'แปลภาษา & ปรับน้ำเสียง (Translation & Refinement)', desc: 'แปลเอกสารทางเทคนิค, เอกสารราชการ' },
  { id: 'data_analysis', group: G[0], label: 'สกัดข้อมูล & วิเคราะห์สถิติ (Data Extraction)', desc: 'แปลงไฟล์ PDF/ภาพเป็นตาราง, หาความผิดปกติ' },
  { id: 'automation', group: G[0], label: 'สร้าง Agent อัตโนมัติ (Autonomous Workflow)', desc: 'เชื่อมต่อ n8n, API, บ็อตตอบคำถาม' },

  { id: 'meeting_minutes', group: G[0], label: 'สรุปการประชุมและรายการติดตาม', desc: 'ถอดประเด็น มติ ผู้รับผิดชอบ และกำหนดส่ง' },
  { id: 'report_writing', group: G[0], label: 'ร่างรายงาน หนังสือ และอีเมล', desc: 'หนังสือภายใน/ภายนอก, บันทึกข้อความ, รายงานสรุป' },
  { id: 'presentation', group: G[0], label: 'จัดโครงและร่างสไลด์นำเสนอ', desc: 'วางเนื้อหา ลำดับเล่าเรื่อง และข้อความบนสไลด์' },
  { id: 'qa_knowledge', group: G[0], label: 'ถามตอบจากคู่มือ SOP และฐานความรู้', desc: 'ค้นคำตอบจากเอกสารภายในที่แนบให้' },

  { id: 'reconcile', group: G[1], label: 'กระทบยอดรายการและตรวจความผิดปกติ', desc: 'Bank Statement, ใบแจ้งหนี้, ตัวเลขที่ไม่ตรงกัน' },
  { id: 'variance', group: G[1], label: 'วิเคราะห์ผลต่างและสรุปผลการดำเนินงาน', desc: 'งบประมาณเทียบจริง, คำอธิบายผลต่าง' },
  { id: 'tax_check', group: G[1], label: 'ตรวจเงื่อนไขภาษีและเอกสารเบิกจ่าย', desc: 'หัก ณ ที่จ่าย, ความครบถ้วนของเอกสารประกอบ' },

  { id: 'contract_review', group: G[2], label: 'ตรวจร่างสัญญาและชี้จุดเสี่ยง', desc: 'ค่าปรับ เงื่อนไขชำระเงิน การยกเลิก' },
  { id: 'vendor_compare', group: G[2], label: 'เปรียบเทียบใบเสนอราคาและผู้ขาย', desc: 'ตารางเทียบสเปก ราคา และเงื่อนไข' },
  { id: 'compliance_check', group: G[2], label: 'ตรวจความสอดคล้องกับกฎระเบียบ', desc: 'PDPA, มาตรฐานองค์กร, ข้อกำหนดลูกค้า' },

  { id: 'jd_writing', group: G[3], label: 'ร่าง JD และคำถามสัมภาษณ์', desc: 'คุณสมบัติ หน้าที่ และเกณฑ์ประเมิน' },
  { id: 'candidate_summary', group: G[3], label: 'สรุปประวัติผู้สมัครเทียบเกณฑ์', desc: 'เป็นข้อมูลประกอบ ผู้พิจารณายังเป็นคน' },
  { id: 'training_content', group: G[3], label: 'ออกแบบสื่อและหลักสูตรอบรม', desc: 'เนื้อหา แบบทดสอบ และคู่มือการเรียน' },
  { id: 'hr_policy_qa', group: G[3], label: 'ตอบคำถามนโยบายและสวัสดิการ', desc: 'จากระเบียบและคู่มือพนักงานที่แนบให้' },

  { id: 'marketing_copy', group: G[4], label: 'ร่างคอนเทนต์ แคมเปญ และข้อความการตลาด', desc: 'โพสต์ อีเมลข่าว คำบรรยายสินค้า' },
  { id: 'proposal', group: G[4], label: 'จัดทำข้อเสนอและใบเสนอราคา', desc: 'ปรับเนื้อหาให้ตรงโจทย์ลูกค้าแต่ละราย' },
  { id: 'customer_reply', group: G[4], label: 'ร่างคำตอบลูกค้าและสรุปข้อร้องเรียน', desc: 'จัดหมวดเรื่อง ร่างตอบ และสรุปแนวโน้ม' },
  { id: 'market_research', group: G[4], label: 'สรุปข้อมูลตลาดและคู่แข่ง', desc: 'รวบรวมจากแหล่งข้อมูลที่ได้รับอนุญาต' },

  { id: 'sop_writing', group: G[5], label: 'จัดทำและปรับปรุง SOP / Work Instruction', desc: 'เรียบเรียงขั้นตอนงานให้ชัดและตรวจสอบได้' },
  { id: 'incident_analysis', group: G[5], label: 'สรุปเหตุการณ์และวิเคราะห์สาเหตุ', desc: 'อุบัติเหตุ ข้อบกพร่อง ของเสีย (Root Cause)' },
  { id: 'audit_checklist', group: G[5], label: 'จัดทำ Checklist และสรุปผลตรวจประเมิน', desc: 'Audit, ตรวจความปลอดภัย, ตรวจคุณภาพ' },
  { id: 'maintenance_planning', group: G[5], label: 'วิเคราะห์ประวัติซ่อมบำรุงและวางแผน', desc: 'หาเครื่องจักรที่เสียซ้ำ และจัดลำดับงาน' },

  { id: 'code_review', group: G[6], label: 'ทดสอบ ดีบัก และรีวิวโค้ด', desc: 'หาสาเหตุข้อผิดพลาด เขียน Test' },
  { id: 'query_dashboard', group: G[6], label: 'เขียน SQL / สูตร Excel และออกแบบ Dashboard', desc: 'ดึงและสรุปข้อมูลให้ผู้ใช้งาน' },
  { id: 'tech_docs', group: G[6], label: 'จัดทำเอกสารเทคนิคและคู่มือระบบ', desc: 'API, สถาปัตยกรรม, คู่มือผู้ใช้' },

  { id: 'process_mapping', group: G[7], label: 'วิเคราะห์ขั้นตอนงานและเสนอจุดปรับปรุง', desc: 'Process Mapping, หาคอขวดและงานซ้ำซ้อน' },
  { id: 'kpi_summary', group: G[7], label: 'สรุป KPI และเตรียมวาระประชุม', desc: 'รวมตัวเลข ประเด็นเด่น และข้อเสนอ' },
  { id: 'project_planning', group: G[7], label: 'วางแผนโครงการและติดตามความเสี่ยง', desc: 'แตกงาน กำหนดการ และรายการความเสี่ยง' },

  { id: OTHER_FUNCTION_ID, group: 'อื่นๆ', label: 'อื่นๆ (ระบุเอง)', desc: 'งานที่ไม่อยู่ในรายการด้านบน' },
];
