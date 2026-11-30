/**
 * The two Claude Team seat types employees can request.
 * Names and prices follow Anthropic's Team plan page (claude.com/pricing): "Standard seat" and "Premium seat".
 * Prices are USD per seat per month, excluding tax; they can change at Anthropic's discretion.
 */
export type AiPlanId = 'team_standard' | 'team_premium';

export const AI_PLAN_IDS: AiPlanId[] = ['team_standard', 'team_premium'];

export interface AiPlanMeta {
  id: AiPlanId;
  /** Full product name shown to employees */
  name: string;
  shortName: string;
  /** USD per seat per month when billed annually / monthly */
  priceAnnualUsd: number;
  priceMonthlyUsd: number;
  /** Relative usage allowance versus the other seat type */
  usageNote: string;
  tagline: string;
  bestFor: string;
  /** Every request must describe the AI's job (AI JD), whichever package is chosen. */
  requiresAiJd: boolean;
  accent: 'indigo' | 'violet';
}

export const AI_PLANS: Record<AiPlanId, AiPlanMeta> = {
  team_standard: {
    id: 'team_standard',
    name: 'Claude Team Standard',
    shortName: 'Standard',
    priceAnnualUsd: 20,
    priceMonthlyUsd: 25,
    usageNote: 'ปริมาณการใช้งานมาตรฐานของ Team',
    tagline: 'ผู้ช่วย AI สำหรับงานประจำวัน',
    bestFor: 'สรุปและวิเคราะห์เอกสาร ร่างอีเมลและรายงาน แปลภาษา งานค้นคว้าทั่วไป',
    requiresAiJd: true,
    accent: 'indigo',
  },
  team_premium: {
    id: 'team_premium',
    name: 'Claude Team Premium',
    shortName: 'Premium',
    priceAnnualUsd: 100,
    priceMonthlyUsd: 125,
    usageNote: 'ปริมาณการใช้งานมากกว่า Standard ประมาณ 5 เท่า',
    tagline: 'สำหรับงานหนักที่ใช้ AI ต่อเนื่องทั้งวัน',
    bestFor: 'เขียนโค้ดและงานวิศวกรรม วิเคราะห์ข้อมูลหรือเอกสารขนาดใหญ่ งานที่ต้องการ AI ช่วยแบบเต็มเวลา',
    requiresAiJd: true,
    accent: 'violet',
  },
};

/** Team plans need at least this many seats in the organisation. */
export const TEAM_MIN_SEATS = 2;

/**
 * Normalise a stored/legacy value to a plan id.
 * Rows saved before the two-package decision use 'virtual_employee' (the Premium seat) and 'general_web'.
 * 'general_web' had no seat of its own, so it maps to the entry-level Standard seat.
 */
export function normalizePlan(value: unknown): AiPlanId {
  if (value === 'team_premium' || value === 'virtual_employee') return 'team_premium';
  return 'team_standard';
}

export function planName(value: unknown): string {
  return AI_PLANS[normalizePlan(value)].name;
}

export function formatUsd(amount: number): string {
  return `$${amount.toLocaleString('en-US')}`;
}

/** Rough exchange rate used for budget estimates only (the same figure as the package calculator). */
export const AI_BAHT_PER_USD = 35;
