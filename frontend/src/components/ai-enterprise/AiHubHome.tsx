import {
  ClipboardList, ListChecks, BookOpen, Bot, ChevronRight, Compass, ArrowRight,
  Sparkles, ShieldAlert, HelpCircle, AlertTriangle, KeyRound, type LucideIcon
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '../../lib/utils';
import type { AiRequest } from '../../pages/AiEnterprisePage';
import type { AiHubTab } from './aiHubTabs';
import { statusMeta } from './aiRequestStatus';
import type { HistoryStatusFilter } from './AiRequestHistory';
import { AI_PLANS, AI_PLAN_IDS, normalizePlan, type AiPlanId } from './aiPlans';
import { SEAT_STATUS_META, seatAge, seatRemaining, type AiSeat } from './aiSeats';

interface AiHubHomeProps {
  userName: string;
  myRequests: AiRequest[];
  /** Accounts issued to the signed-in user */
  mySeats: AiSeat[];
  now: Date;
  /** The user's own department has not sent this month's usage report */
  deptReportDue: boolean;
  isAdmin: boolean;
  pendingCount: number;
  /** Approved requests still waiting for the admin to issue accounts */
  awaitingAccountCount: number;
  /** Accounts that look unused */
  idleSeatCount: number;
  loading: boolean;
  onNavigate: (tab: AiHubTab) => void;
  /** Opens the request form with the chosen package already selected. */
  onRequest: (plan: AiPlanId) => void;
  /** Opens the request history page, optionally with a status filter already applied. */
  onOpenHistory: (status?: HistoryStatusFilter) => void;
}

const STEPS = [
  { title: 'เลือกแพ็กเกจ', desc: 'Claude Team Standard หรือ Premium' },
  { title: 'กรอกคำขอ', desc: 'บอกว่าจะใช้ AI ช่วยงานอะไร ประหยัดเวลาเท่าไร' },
  { title: 'รอผลพิจารณา & ออกบัญชี', desc: 'ผู้ดูแลตรวจคำขอและออกบัญชีให้' },
  { title: 'ใช้งาน & รายงานผลแผนก', desc: 'แผนกสรุปผลการใช้งานให้ผู้ดูแลทุกเดือน' },
];

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
}

interface ActionCardProps {
  icon: LucideIcon;
  title: string;
  desc: string;
  tone: string;
  onClick?: () => void;
  to?: string;
  disabledNote?: string;
}

function ActionCard({ icon: Icon, title, desc, tone, onClick, to, disabledNote }: ActionCardProps) {
  const inner = (
    <>
      <span className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', tone)}>
        <Icon size={20} />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-sm font-semibold text-theme-text">{title}</span>
        <span className="block text-xs text-theme-text-muted mt-0.5 leading-relaxed">{disabledNote || desc}</span>
      </span>
      <ChevronRight size={16} className="text-theme-text-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
    </>
  );
  const cls = 'group w-full flex items-center gap-3 p-4 rounded-xl border border-theme-border/80 bg-theme-surface hover:border-indigo-500/40 hover:shadow-sm transition-all cursor-pointer';

  if (to) {
    return <Link to={to} className={cls}>{inner}</Link>;
  }
  return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

export default function AiHubHome({
  userName, myRequests, mySeats, now, deptReportDue, isAdmin, pendingCount, awaitingAccountCount, idleSeatCount, loading,
  onNavigate, onRequest, onOpenHistory,
}: AiHubHomeProps) {
  const liveSeats = mySeats.filter((s) => s.status === 'active');
  const expiringSeats = liveSeats.filter((s) => {
    const r = seatRemaining(s, now).state;
    return r === 'expiring' || r === 'expired';
  });
  const firstName = (userName || '').trim().split(/\s+/)[0] || 'คุณ';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* 1. Start here */}
      <section className="rounded-2xl border border-theme-border/80 bg-theme-surface shadow-sm overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">เริ่มต้นที่นี่</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-theme-text mt-2">
              สวัสดี {firstName} อยากใช้ AI ช่วยงานของคุณไหม?
            </h2>
            <p className="text-sm text-theme-text-muted mt-2 leading-relaxed max-w-xl">
              เลือก Claude Team Standard หรือ Premium ยื่นคำขอได้ในไม่กี่นาที ผู้ดูแลจะพิจารณาและออกบัญชีให้ คุณติดตามสถานะและดูว่าใช้มานานเท่าไรได้ที่หน้า "สถานะของฉัน"
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => onNavigate('presets')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition-colors cursor-pointer"
              >
                <Compass size={16} />
                ไม่แน่ใจ? ดูแพ็กเกจที่เหมาะกับฝ่ายฉัน
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 p-6 sm:p-8 bg-theme-surface-secondary/50 border-t lg:border-t-0 lg:border-l border-theme-border/60">
            <p className="text-xs font-semibold text-theme-text-muted uppercase tracking-wider">ขั้นตอนทั้งหมด</p>
            <ol className="mt-4 space-y-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold inline-flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold text-theme-text">{s.title}</span>
                    <span className="block text-xs text-theme-text-muted leading-relaxed">{s.desc}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 2. Admin to-do (admins/managers only) */}
      {isAdmin && (pendingCount > 0 || awaitingAccountCount > 0 || idleSeatCount > 0) && (
        <section aria-label="งานของผู้ดูแล" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
            <ShieldAlert size={18} /> งานที่รอผู้ดูแล
          </span>
          {pendingCount > 0 && (
            <button type="button" onClick={() => onOpenHistory('pending_review')} className="inline-flex items-center gap-1.5 text-sm text-theme-text hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">
              <strong>{pendingCount}</strong> คำขอรอพิจารณา <ArrowRight size={14} />
            </button>
          )}
          {awaitingAccountCount > 0 && (
            <button type="button" onClick={() => onNavigate('accounts')} className="inline-flex items-center gap-1.5 text-sm text-theme-text hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">
              <strong>{awaitingAccountCount}</strong> คำขอที่อนุมัติแล้วรอออกบัญชี <ArrowRight size={14} />
            </button>
          )}
          {idleSeatCount > 0 && (
            <button type="button" onClick={() => onNavigate('accounts')} className="inline-flex items-center gap-1.5 text-sm text-theme-text hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer">
              <strong>{idleSeatCount}</strong> สิทธิ์ที่ไม่ถูกใช้ <ArrowRight size={14} />
            </button>
          )}
        </section>
      )}

      {/* 2b. Member reminders: expiring accounts and the department's monthly report */}
      {(expiringSeats.length > 0 || deptReportDue) && (
        <section aria-label="สิ่งที่ต้องทำ" className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-2">
          {expiringSeats.length > 0 && (
            <button type="button" onClick={() => onNavigate('status')} className="flex items-center gap-2 text-sm text-theme-text hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer text-left">
              <AlertTriangle size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
              สิทธิ์ของคุณ {expiringSeats.length} รายการใกล้สิ้นสุดหรือหมดอายุแล้ว <ArrowRight size={14} />
            </button>
          )}
          {deptReportDue && (
            <button type="button" onClick={() => onNavigate('usage')} className="flex items-center gap-2 text-sm text-theme-text hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer text-left">
              <ClipboardList size={16} className="text-amber-600 dark:text-amber-400 shrink-0" />
              แผนกของคุณยังไม่ส่งรายงานผลการใช้งานเดือนนี้ <ArrowRight size={14} />
            </button>
          )}
        </section>
      )}

      {/* 3. What can I do */}
      <section aria-labelledby="hub-actions">
        <h3 id="hub-actions" className="text-base font-semibold text-theme-text mb-3">คุณต้องการทำอะไร</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ActionCard
            icon={ListChecks}
            title="ดูสถานะคำขอและบัญชีของฉัน"
            desc="คำขออยู่ขั้นตอนไหน ใช้ Claude มาแล้วนานเท่าไร สิทธิ์เหลืออีกกี่วัน"
            tone="bg-sky-500/10 text-sky-600 dark:text-sky-400"
            onClick={() => onNavigate('status')}
          />
          <ActionCard
            icon={ClipboardList}
            title="รายงานผลการใช้งานของแผนก"
            desc="สรุปวันที่ใช้งานและเวลาที่ประหยัดของทุกคนในแผนก (สำหรับผู้ที่ได้รับบัญชีแล้วหรือหัวหน้าแผนก)"
            tone="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            onClick={() => onNavigate('usage')}
          />
          <ActionCard
            icon={BookOpen}
            title="อ่านคู่มือ & นโยบาย"
            desc="ข้อควรรู้เรื่องความปลอดภัยของข้อมูลและกติกาการใช้งาน"
            tone="bg-violet-500/10 text-violet-600 dark:text-violet-400"
            onClick={() => onNavigate('governance')}
          />
        </div>
      </section>

      {/* 4. My requests */}
      <section aria-labelledby="hub-my-requests">
        <div className="flex items-center justify-between mb-3">
          <h3 id="hub-my-requests" className="text-base font-semibold text-theme-text">คำขอของฉัน</h3>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onNavigate('status')} className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
              ดูสถานะทั้งหมด
            </button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-theme-border/80 bg-theme-surface p-6 text-sm text-theme-text-muted">กำลังโหลดข้อมูล…</div>
        ) : myRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-theme-border bg-theme-surface p-8 text-center">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Sparkles size={22} />
            </div>
            <p className="mt-3 text-sm font-semibold text-theme-text">คุณยังไม่มีคำขอ</p>
            <p className="mt-1 text-xs text-theme-text-muted">คำขอที่คุณยื่นและสถานะจะแสดงที่นี่</p>
          </div>
        ) : (
          <ul className="rounded-xl border border-theme-border/80 bg-theme-surface divide-y divide-theme-border/60 overflow-hidden">
            {myRequests.map((r) => {
              const meta = statusMeta(r.status);
              return (
                <li key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-theme-text truncate">{r.title}</p>
                    <p className="text-xs text-theme-text-muted mt-0.5">
                      {AI_PLANS[normalizePlan(r.tier)].name} · {r.department} · {r.requested_seats} สิทธิ์ · ยื่นเมื่อ {formatDate(r.created_at)}
                    </p>
                    <p className="text-xs text-theme-text-muted mt-1">{meta.hint}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold', meta.badge)}>
                      <meta.Icon size={13} />
                      {meta.label}
                    </span>
                    {r.status === 'approved_sandbox' && !mySeats.some((s) => s.request_id === r.id) && (
                      <span className="text-xs text-theme-text-muted">รอผู้ดูแลออกบัญชี</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 4b. My accounts */}
      {liveSeats.length > 0 && (
        <section aria-labelledby="hub-my-seats">
          <h3 id="hub-my-seats" className="text-base font-semibold text-theme-text mb-3">บัญชี Claude ของฉัน</h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {liveSeats.map((s) => {
              const remaining = seatRemaining(s, now);
              return (
                <li key={s.id} className="rounded-xl border border-theme-border/80 bg-theme-surface p-4 flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0"><KeyRound size={18} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-theme-text truncate">{AI_PLANS[normalizePlan(s.plan)].name}</p>
                    <p className="text-xs text-theme-text-muted">
                      ใช้มาแล้ว {seatAge(s, now).label}
                      {remaining.daysLeft !== null && (remaining.daysLeft >= 0 ? ` · เหลือ ${remaining.daysLeft} วัน` : ' · หมดอายุแล้ว')}
                    </p>
                  </div>
                  <span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-semibold shrink-0', SEAT_STATUS_META[s.status].badge)}>{SEAT_STATUS_META[s.status].label}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* 5. Choose a package */}
      <section aria-labelledby="hub-services">
        <h3 id="hub-services" className="text-base font-semibold text-theme-text mb-3">เลือกแพ็กเกจ Claude ที่เหมาะกับงาน</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {AI_PLAN_IDS.map((planId) => {
            const plan = AI_PLANS[planId];
            const violet = plan.accent === 'violet';
            return (
              <article key={planId} className="rounded-xl border border-theme-border/80 bg-theme-surface p-5 flex flex-col">
                <div className="flex items-center gap-2.5">
                  <span className={cn('w-9 h-9 rounded-lg flex items-center justify-center', violet ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400')}>
                    <Sparkles size={18} />
                  </span>
                  <div>
                    <h4 className="text-sm font-semibold text-theme-text">{plan.name}</h4>
                    <p className="text-xs text-theme-text-muted">${plan.priceAnnualUsd}-{plan.priceMonthlyUsd} / คน / เดือน · {plan.usageNote}</p>
                  </div>
                </div>
                <p className="text-sm font-medium text-theme-text mt-3">{plan.tagline}</p>
                <p className="text-sm text-theme-text-muted mt-1 leading-relaxed">เหมาะกับ: {plan.bestFor}</p>
                <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                  <span className="text-xs text-theme-text-muted">ต้องระบุหน้าที่ของ AI (AI JD) ในคำขอ</span>
                  <button
                    type="button"
                    onClick={() => onRequest(planId)}
                    className={cn('px-4 py-2 rounded-lg text-white text-sm font-semibold transition-colors cursor-pointer', violet ? 'bg-violet-600 hover:bg-violet-500' : 'bg-indigo-600 hover:bg-indigo-500')}
                  >
                    ขอ {plan.shortName}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-theme-text-muted flex flex-wrap items-center gap-1.5">
          <Bot size={13} /> ต้องการลองใช้ AI ก่อนยื่นคำขอ? ลองที่ AI Chat ของบริษัทได้เลย ไม่ต้องรออนุมัติ
          <Link to="/ai-chat" className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline">เปิด AI Chat</Link>
        </p>
      </section>

      {/* 6. Help */}
      <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-theme-border/60 text-sm text-theme-text-muted">
        <span className="inline-flex items-center gap-1.5"><HelpCircle size={15} /> ใช้งานครั้งแรกและยังไม่แน่ใจ?</span>
        <button type="button" onClick={() => onNavigate('governance')} className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer">
          อ่านคู่มือ & วงจรการทำงาน
        </button>
      </footer>
    </div>
  );
}
