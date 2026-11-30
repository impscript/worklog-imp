import { Sprout, Handshake, ShieldCheck } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Colour roles for this block, in one place. The tones below are a blue placeholder until the official
 * Double A brand colours are confirmed; replace the class strings here to re-theme the whole block.
 */
const PALETTE = {
  frame: 'border-blue-600/25 bg-gradient-to-br from-blue-600/10 via-sky-500/5 to-transparent',
  label: 'text-blue-700 dark:text-blue-400',
  badge: 'bg-blue-700 text-white',
  cards: [
    { icon: 'bg-blue-600 text-white', title: 'text-blue-700 dark:text-blue-400', rule: 'border-t-blue-600' },
    { icon: 'bg-sky-600 text-white', title: 'text-sky-700 dark:text-sky-400', rule: 'border-t-sky-500' },
    { icon: 'bg-blue-900 text-white dark:bg-blue-500', title: 'text-blue-900 dark:text-blue-300', rule: 'border-t-blue-900 dark:border-t-blue-400' },
  ],
} as const;

const CARDS = [
  {
    icon: Sprout,
    name: 'Transform Me',
    headline: 'ยกระดับศักยภาพตนเอง (Self-Empowerment)',
    body: 'เปิดโอกาสให้พนักงานทุกคนฝึกใช้ AI ในการทำงานจริง เพิ่มขีดความสามารถเฉพาะทาง (Upskilling) และลดเวลาทำงานประจำซ้ำซ้อน',
  },
  {
    icon: Handshake,
    name: 'Transform Us',
    headline: 'แบ่งปันข้ามหน่วยธุรกิจ (BU Sharing & KM Days)',
    body: 'การเรียนรู้ร่วมกันทั้งองค์กร แต่ละ BU นำ Use Case จริงมาถ่ายทอดข้ามแผนก เพื่อสร้างวัฒนธรรม Continuous Improvement & Self-Learning ที่ยั่งยืน',
  },
  {
    icon: ShieldCheck,
    name: '3Ts Foundation',
    headline: 'Trust • Transparency • Transformation',
    body: null,
  },
] as const;

export default function AiCorporatePhilosophy() {
  return (
    <section aria-labelledby="philosophy-heading" className={cn('p-6 rounded-2xl border space-y-4', PALETTE.frame)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className={cn('text-[10px] font-mono font-bold uppercase tracking-wider', PALETTE.label)}>
            Corporate Philosophy & Best Practices
          </span>
          <h4 id="philosophy-heading" className="text-sm font-bold text-theme-text mt-0.5">
            กรอบขับเคลื่อนคุณค่าองค์กร: Transform Me • Transform Us • 3Ts
          </h4>
        </div>
        <span className={cn('px-2.5 py-1 rounded-md text-[10px] font-bold', PALETTE.badge)}>SOP Best Practices</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {CARDS.map((card, i) => {
          const look = PALETTE.cards[i];
          const Icon = card.icon;
          return (
            <div key={card.name} className={cn('p-4 rounded-xl bg-theme-surface border border-theme-border/60 border-t-4 space-y-2', look.rule)}>
              <div className={cn('flex items-center gap-2 text-xs font-bold', look.title)}>
                <span className={cn('w-7 h-7 rounded-lg flex items-center justify-center shrink-0', look.icon)}>
                  <Icon size={15} />
                </span>
                <span>{card.name}</span>
              </div>
              <div className="text-[11px] font-semibold text-theme-text">{card.headline}</div>
              {card.body ? (
                <p className="text-[11px] text-theme-text-muted leading-relaxed">{card.body}</p>
              ) : (
                <p className="text-[11px] text-theme-text-muted leading-relaxed">
                  <strong>Trust:</strong> ปลอดภัย ไร้กังวลข้อมูลรั่วไหล • <strong>Transparency:</strong> ตรวจสอบสิทธิ์และเวลาที่ลดได้จริง •{' '}
                  <strong>Transformation:</strong> ยกระดับกระบวนการทำงานทั้งองค์กร
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
