export type LifecycleStepId = 'intake' | 'evaluation' | 'execution' | 'review';

export interface StepDetail {
  id: LifecycleStepId;
  stepNumber: number;
  title: string;
  subtitle: string;
  role: string;
  timeline: string;
  /** Optional shortcut shown under the step; the request step has none (the form opens from the page header). */
  tabTarget?: 'dashboard' | 'status' | 'usage' | 'governance';
  actionLabel?: string;
  what: string;
  who: string;
  when: string;
  how: string[];
  sampleMetric: {
    label: string;
    value: string;
    delta: string;
    subtext: string;
  };
}

export const LIFECYCLE_STEPS: StepDetail[] = [
  {
    id: 'intake',
    stepNumber: 1,
    title: 'เลือกแพ็กเกจ & ยื่นขอใช้งาน AI',
    subtitle: 'เลือก Standard / Premium และขอจัดสรรสิทธิ์',
    role: 'ผู้ขอใช้งาน (Requester)',
    timeline: 'ยื่นได้ตลอดเวลา (พิจารณารอบถัดไป)',
    what: 'ระบุโจทย์งาน กระบวนการทำงานเดิม (As-Is) และเลือกประเภทสิทธิ์ที่ต้องการใช้งานให้ตรงกับเนื้องาน',
    who: 'พนักงานทุกระดับ หรือหัวหน้าทีม (Department Lead / Project Owner)',
    when: 'ยื่นคำขอได้ตลอดทั้งเดือน โดย CoE จะนำเข้าประชุมพิจารณาตัดรอบทุกวันที่ 15',
    how: [
      'เลือกแพ็กเกจ: Claude Team Standard สำหรับงานประจำวัน หรือ Claude Team Premium หากใช้งานหนักต่อเนื่องทั้งวัน',
      'เขียนคำบรรยายหน้าที่ของ AI (AI JD) ให้ชัดเจนว่าจะให้ Claude ช่วยงานอะไร (ต้องระบุทุกแพ็กเกจ)',
      'ประเมินเวลาที่ใช้ปัจจุบัน (ชม./สัปดาห์) และคาดการณ์เวลาที่จะประหยัดได้จริง',
      'ยืนยันการประเมินความปลอดภัยข้อมูล: ปกปิด (Masking) ข้อมูลส่วนบุคคลก่อนส่งเสมอ และไม่ป้อน PII / Customer Secrets (Claude Team ไม่นำข้อมูลองค์กรไปเทรนโมเดล)'
    ],
    sampleMetric: {
      label: 'แพ็กเกจที่เลือกได้',
      value: 'Standard / Premium',
      delta: 'ทุกคำขอต้องมี AI JD',
      subtext: 'ความต้องการระบบวิเคราะห์เอกสารและเขียนโค้ดสูงสุด'
    }
  },
  {
    id: 'evaluation',
    stepNumber: 2,
    title: 'CoE ประเมินความคุ้มค่า',
    subtitle: 'Rubric 100 คะแนน (เกณฑ์ผ่าน ≥ 70)',
    role: 'คณะกรรมการ AI CoE (PI + DIT/IT + HR)',
    timeline: 'ตัดรอบพิจารณาทุกวันที่ 15',
    what: 'คณะกรรมการพิจารณาความคุ้มค่าตาม 4 มิติเชิงลึก เพื่อจัดสรรสิทธิ์ที่มีจำกัดให้เกิดผลลัพธ์สูงสุดต่อองค์กร',
    who: 'คณะกรรมการ AI Center of Excellence (CoE): ฝ่าย Process Improvement (รวมทีม DIT/IT) และฝ่าย HR',
    when: 'ประชุมพิจารณาทุกวันที่ 15 ของเดือนตามรอบวางบิล Supplier เพื่อส่งมอบสิทธิ์เริ่มสัญญาในรอบเดือนถัดไป',
    how: [
      'มิติที่ 1: ความชัดเจนของปัญหาและ As-Is Process (เต็ม 25 คะแนน)',
      'มิติที่ 2: ความคุ้มค่าทางธุรกิจและเป้าหมายชั่วโมงที่ประหยัดได้ (เต็ม 35 คะแนน)',
      'มิติที่ 3: ความพร้อมของข้อมูลและ Process Readiness (เต็ม 20 คะแนน)',
      'มิติที่ 4: ความปลอดภัยข้อมูลและความตระหนักด้าน PDPA (เต็ม 20 คะแนน)',
      'เกณฑ์การตัดสิน: ≥ 70 คะแนน อนุมัติสิทธิ์ Sandbox 30 วัน (ต่อรอบได้ทีละ 30 วัน) / < 70 ส่งกลับปรับแก้โจทย์'
    ],
    sampleMetric: {
      label: 'เกณฑ์มาตรฐานการอนุมัติ (Pass Benchmark)',
      value: '70 / 100',
      delta: 'Min Pass Score',
      subtext: 'พิจารณา 4 มิติ ครอบคลุมทั้ง ROI และ Data Safety'
    }
  },
  {
    id: 'execution',
    stepNumber: 3,
    title: 'ออกบัญชี & ลุยงานจริง',
    subtitle: 'ผู้ดูแลออกบัญชี แล้วเริ่มนับอายุสิทธิ์',
    role: 'ผู้ใช้งานจริง (Active Licensee)',
    timeline: 'สัญญาทดลอง 30 วัน (ต่อรอบได้ทีละ 30 วัน)',
    tabTarget: 'status',
    actionLabel: 'ดูสถานะและอายุสิทธิ์ของฉัน',
    what: 'รับ Account เข้าใช้งาน ร่วมกับคีย์ข้อมูลการประหยัดเวลาและ Prompt ใน Daily Worklog ทุกวัน',
    who: 'พนักงานที่ได้รับสิทธิ์ Claude Team Standard หรือ Premium',
    when: 'ปฏิบัติงานต่อเนื่องทุกวันทำการ ตลอดระยะเวลาสัญญาที่ได้รับการจัดสรร',
    how: [
      'ผู้ดูแลออกบัญชีในทะเบียนและเชิญเข้า Team ใน Claude วันที่ออกบัญชีคือวันเริ่มนับอายุสิทธิ์ ดูได้ที่หน้า "สถานะของฉัน"',
      'ระบบอัตโนมัติสร้าง Project "[AI] ..." ในระบบ Worklog ให้ทันที',
      'พนักงานบันทึกชั่วโมงที่ประหยัดได้จริงและภารกิจที่ทำร่วมกับ AI ใน Daily Worklog',
      'รักษาหลักการ Human-in-the-loop: ตรวจสอบความถูกต้องของผลลัพธ์จาก AI ทุกครั้งก่อนส่งมอบงานจริง'
    ],
    sampleMetric: {
      label: 'เวลาที่ประหยัดได้จริงเฉลี่ยต่อคน',
      value: '8.4 ชม./สัปดาห์',
      delta: '+35% vs Target',
      subtext: 'วัดผลจริงจากการบันทึก Daily Worklog'
    }
  },
  {
    id: 'review',
    stepNumber: 4,
    title: 'รายงานผลการใช้งานแผนก & ทบทวนสิทธิ์',
    subtitle: 'รายงานรายแผนกรายเดือน & Seat Roaming',
    role: 'ผู้ใช้ Claude / หัวหน้าแผนก & ผู้ดูแล',
    timeline: 'ส่งรายงานภายในวันที่ 25 ของทุกเดือน',
    tabTarget: 'usage',
    actionLabel: 'รายงานผลการใช้งานแผนก',
    what: 'แผนกส่งรายงานเดือนละครั้ง ระบุวันที่ใช้งานจริงและชั่วโมงที่ประหยัดของแต่ละคน หากเดือนที่ผ่านมาไม่ได้ใช้งานเลย ผู้ดูแลอาจระงับสิทธิ์และหมุนเวียนให้ทีมอื่นใน Waiting List',
    who: 'ผู้ใช้ Claude คนใดก็ได้ในแผนก หรือหัวหน้าแผนก และผู้ดูแลที่ตรวจสอบ',
    when: 'ส่งภายในวันที่ 25 ของทุกเดือน เพื่อพิจารณาต่ออายุสิทธิ์ในรอบเดือนถัดไป',
    how: [
      'เลือกแผนกและเดือนที่หน้า "ผลการใช้งานแผนก" (ที่เดียวที่ส่งรายงานผล) แล้วกรอกวันที่ใช้งานจริงและชั่วโมงที่ประหยัดของแต่ละคน หรือกดดึงจาก Worklog ให้ระบบนับให้ก่อนแล้วตรวจแก้',
      'ระบุชิ้นงานสำคัญที่สำเร็จโดยมี AI ช่วย (ต้องกรอก) พร้อมความเร็วในการส่งมอบ การลดข้อผิดพลาด และปัญหาที่พบ (ไม่บังคับ)',
      'CoE ทบทวนผลงาน: อัตราการใช้งานสม่ำเสมอ -> คงสิทธิ์ / สร้างผลงานโดดเด่น -> ขยายผล Scale',
      'พิจารณาเป็นรายเดือน: หากเดือนที่ผ่านมาไม่ได้ใช้งานเลย สิทธิ์จะถูกระงับและโอนให้ทีมใน Waiting List'
    ],
    sampleMetric: {
      label: 'อัตราการหมุนเวียนสิทธิ์คุ้มค่า (Seat Health)',
      value: '91.8%',
      delta: 'Active Utilization',
      subtext: 'หมุนเวียนสิทธิ์ว่างให้ผู้รอใน Waiting List ทันที'
    }
  }
];
