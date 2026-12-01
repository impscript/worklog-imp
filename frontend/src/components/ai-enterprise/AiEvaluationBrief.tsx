import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';
import type { AiEvaluation, AiRequest } from '../../pages/AiEnterprisePage';
import type { AiTeamMember } from './AiTeamMemberPicker';
import { AI_FUNCTION_OPTIONS, OTHER_FUNCTION_ID } from './aiFunctionOptions';
import { AI_PLANS, normalizePlan } from './aiPlans';
import { asArray } from './aiRequestStatus';
import {
  BASIS_OPTIONS,
  basisFactor,
  describeTiming,
  hoursSavedPerWeek,
  memberKey,
  round2,
  warnUseCase,
  type AiUseCase,
} from './aiRequestForm';

interface AiEvaluationBriefProps {
  request: AiRequest;
  /** The committee's earlier decision on this request, if any. */
  evaluation?: Pick<AiEvaluation, 'total_score' | 'decision' | 'evaluated_at'> | null;
}

const SUPERVISOR_STATUS: Record<string, { label: string; tone: string }> = {
  // Every request starts as 'pending' and the app has no step where a manager confirms, so this is not a warning
  pending: { label: 'ยังไม่มีขั้นตอนยืนยันในระบบ', tone: 'font-normal text-theme-text-muted' },
  confirmed: { label: 'ยืนยันแล้ว', tone: 'font-semibold text-emerald-700 dark:text-emerald-300' },
  declined: { label: 'ปฏิเสธ', tone: 'font-semibold text-rose-600 dark:text-rose-400' },
};

const DECISION: Record<string, { label: string; tone: string }> = {
  approve_sandbox: { label: 'อนุมัติสิทธิ์ทดลองใช้ 90 วัน', tone: 'text-emerald-700 dark:text-emerald-300' },
  waiting_list: { label: 'อยู่ในรายชื่อรอ', tone: 'text-amber-700 dark:text-amber-300' },
  revision_needed: { label: 'ส่งกลับปรับแก้', tone: 'text-rose-600 dark:text-rose-400' },
  reject: { label: 'ไม่อนุมัติ', tone: 'text-rose-600 dark:text-rose-400' },
};

const FUNCTION_LABEL = new Map(AI_FUNCTION_OPTIONS.map((o) => [o.id, o.label]));

/** Older rows have no `mode`, and every number comes back from JSON, so normalise before computing. */
function normaliseTask(raw: Partial<AiUseCase>): AiUseCase {
  return {
    id: String(raw.id ?? Math.random()),
    mode: raw.mode === 'allday' ? 'allday' : 'occasion',
    title: String(raw.title ?? ''),
    owner_key: String(raw.owner_key ?? ''),
    as_is_process: String(raw.as_is_process ?? ''),
    ai_functions: asArray<string>(raw.ai_functions),
    ai_function_other: String(raw.ai_function_other ?? ''),
    frequency_count: Number(raw.frequency_count) || 0,
    frequency_unit: raw.frequency_unit === 'day' || raw.frequency_unit === 'month' ? raw.frequency_unit : 'week',
    minutes_before: Number(raw.minutes_before) || 0,
    minutes_after: Number(raw.minutes_after) || 0,
    basis: raw.basis === 'measured' || raw.basis === 'sandbox' ? raw.basis : 'experience',
  };
}

interface PersonGroup {
  key: string;
  member: AiTeamMember | null; // null = tasks whose owner is not on the list
  tasks: AiUseCase[];
}

/** One heading with its detail beside it (stacked on a phone). */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[11rem_minmax(0,1fr)] gap-x-6 gap-y-1 py-3">
      <dt className="text-xs font-semibold text-theme-text-muted md:pt-0.5">{label}</dt>
      <dd className="text-sm text-theme-text leading-relaxed">{children}</dd>
    </div>
  );
}

/**
 * What the committee reads before scoring. Everything is a heading followed by its detail, in reading order:
 * the request first, then the project in detail, person by person.
 */
export default function AiEvaluationBrief({ request, evaluation }: AiEvaluationBriefProps) {
  const members = useMemo<AiTeamMember[]>(() => {
    const listed = asArray<AiTeamMember>(request.team_members);
    return listed.length > 0
      ? listed
      : [{ emp_id: '', name: request.requester_name, department: request.department, position: request.position, email: request.email, is_lead: true }];
  }, [request]);

  const tasks = useMemo(() => asArray<Partial<AiUseCase>>(request.use_cases).map(normaliseTask), [request]);

  const groups = useMemo<PersonGroup[]>(() => {
    const known = new Set(members.map(memberKey));
    const list: PersonGroup[] = members.map((m) => ({ key: memberKey(m), member: m, tasks: [] }));
    const orphan: PersonGroup = { key: '__none__', member: null, tasks: [] };
    tasks.forEach((t) => {
      const target = known.has(t.owner_key) ? list.find((g) => g.key === t.owner_key)! : orphan;
      target.tasks.push(t);
    });
    return orphan.tasks.length > 0 ? [...list, orphan] : list;
  }, [members, tasks]);

  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const toggle = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const totalSaved = tasks.reduce((s, t) => s + hoursSavedPerWeek(t), 0);
  const adjustedSaved = tasks.reduce((s, t) => s + hoursSavedPerWeek(t) * basisFactor(t.basis), 0);
  const plan = AI_PLANS[normalizePlan(request.tier)];
  const supervisor = request.supervisor_status ? SUPERVISOR_STATUS[request.supervisor_status] : undefined;
  const hasTasks = tasks.length > 0;
  const decision = evaluation ? DECISION[evaluation.decision] : undefined;

  return (
    <div className="mb-8">
      {/* Title on the left; the one thing that needs attention, in red, on the right */}
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-theme-text">{request.title}</h3>
          <p className="text-xs text-theme-text-muted mt-0.5">
            ผู้ยื่นคำขอ: {request.requester_name} ({request.department})
          </p>
        </div>
        {evaluation ? (
          <p className={cn('text-xs font-semibold text-right', decision?.tone)}>
            ประเมินแล้ว {evaluation.total_score}/100 คะแนน · {decision?.label ?? evaluation.decision}
            <span className="block font-normal text-theme-text-muted">เมื่อ {new Date(evaluation.evaluated_at).toLocaleDateString('th-TH')}</span>
          </p>
        ) : (
          <p className="text-xs font-semibold text-right text-rose-600 dark:text-rose-400">ยังไม่ได้ประเมินคะแนน (รอพิจารณารอบแรก)</p>
        )}
      </header>

      <dl className="mt-3 divide-y divide-theme-border/50 border-y border-theme-border/50">
        <Row label="แพ็กเกจที่ขอ">{plan.name}</Row>
        <Row label="จำนวนสิทธิ์และระยะเวลา">
          {request.requested_seats} สิทธิ์ · {request.contract_months ?? 3} เดือน
        </Row>
        <Row label="หัวหน้างานผู้รับรอง">
          {request.supervisor_name || '—'}
          {supervisor && <span className={cn('ml-2 text-xs', supervisor.tone)}>{supervisor.label}</span>}
        </Row>
        {request.ai_jd && <Row label="หน้าที่ของ AI (AI JD)">{request.ai_jd}</Row>}
        <Row label="ความปลอดภัยของข้อมูล">
          <span className={cn('font-semibold', request.data_safety_certified ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-400')}>
            {request.data_safety_certified ? 'ผู้ขอยืนยันแล้ว' : 'ผู้ขอยังไม่ยืนยัน'}
          </span>
        </Row>
        {hasTasks ? (
          <>
            <Row label="ผู้ใช้สิทธิ์และงาน">
              {members.length} คน · {tasks.length} งาน
            </Row>
            <Row label="ประหยัดเวลารวม">
              <span className="font-semibold">{round2(totalSaved)} ชม./สัปดาห์</span>
              <span className="block text-xs text-theme-text-muted mt-0.5">
                เมื่อปรับตามความน่าเชื่อถือของตัวเลข (ตัวเลขที่ประมาณจากประสบการณ์นับ 70%) จะเป็น {round2(adjustedSaved)} ชม./สัปดาห์
              </span>
            </Row>
          </>
        ) : (
          <Row label="เป้าหมายประหยัดเวลา">{request.target_hours_saved_per_week} ชม./สัปดาห์</Row>
        )}
      </dl>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-base font-bold text-theme-text">รายละเอียดโปรเจ็กที่ขออนุมัติ</h4>
          {hasTasks && groups.length > 1 && (
            <button
              type="button"
              onClick={() => setCollapsed(collapsed.size === 0 ? new Set(groups.map((g) => g.key)) : new Set())}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              {collapsed.size === 0 ? 'ยุบทั้งหมด' : 'ขยายทั้งหมด'}
            </button>
          )}
        </div>

        {hasTasks ? (
          <ol className="mt-3 divide-y divide-theme-border/60 border-y border-theme-border/60">
            {groups.map((g, gi) => {
              const open = !collapsed.has(g.key);
              const name = g.member?.name ?? 'งานที่ยังไม่ระบุผู้รับผิดชอบ';
              const noTasks = g.member && g.tasks.length === 0;
              return (
                <li key={g.key} className="py-4">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => toggle(g.key)}
                    className="w-full flex items-start gap-3 text-left cursor-pointer"
                  >
                    <ChevronDown size={16} className={cn('mt-1 shrink-0 text-theme-text-muted transition-transform', !open && '-rotate-90')} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-theme-text">
                        {g.member ? `คนที่ ${gi + 1}: ${name}` : name}
                        {g.member?.is_lead && <span className="ml-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">ผู้ขอหลัก</span>}
                      </span>
                      {g.member && (
                        <span className="block text-xs text-theme-text-muted mt-0.5">
                          {[g.member.emp_id, g.member.department, g.member.position].filter(Boolean).join(' · ')}
                          {g.member.claude_email && <> · Gmail {g.member.claude_email}</>}
                        </span>
                      )}
                    </span>
                    <span className={cn('text-xs font-semibold text-right shrink-0', noTasks || !g.member ? 'text-rose-600 dark:text-rose-400' : 'text-theme-text-muted')}>
                      {noTasks ? 'ยังไม่มีงานที่มอบหมาย' : !g.member ? 'ตรวจผู้รับผิดชอบ' : `${g.tasks.length} งาน`}
                    </span>
                  </button>

                  {open && g.tasks.length > 0 && (
                    <ol className="mt-3 ml-7 space-y-5 border-l-2 border-theme-border/70 pl-5">
                      {g.tasks.map((t, ti) => {
                        const warnings = warnUseCase(t, ti);
                        const basis = BASIS_OPTIONS.find((b) => b.value === t.basis);
                        return (
                          <li key={t.id}>
                            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-0.5">
                              <h5 className="text-sm font-semibold text-theme-text">
                                งานที่ {ti + 1}: {t.title || 'ไม่ระบุชื่องาน'}
                              </h5>
                              {warnings.length > 0 && (
                                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 text-right">
                                  {warnings.map((w) => w.message.replace(/^งานที่ \d+ "[^"]*": |^งานที่ \d+: /, '')).join(' · ')}
                                </p>
                              )}
                            </div>
                            <dl className="mt-1 divide-y divide-theme-border/40">
                              {t.as_is_process && (
                                <Row label="วิธีทำงานตอนนี้">
                                  <span className="whitespace-pre-line">{t.as_is_process}</span>
                                </Row>
                              )}
                              {t.ai_functions.length > 0 && (
                                <Row label="ให้ AI ช่วย">
                                  {t.ai_functions
                                    .map((id) => (id === OTHER_FUNCTION_ID ? `อื่นๆ: ${t.ai_function_other || '—'}` : FUNCTION_LABEL.get(id) ?? id))
                                    .join(' · ')}
                                </Row>
                              )}
                              <Row label={t.mode === 'allday' ? 'ใช้ต่อเนื่องทั้งวัน' : 'ความถี่และเวลา'}>{describeTiming(t)}</Row>
                              <Row label="เวลาที่ประหยัดได้">
                                <span className="font-semibold text-emerald-700 dark:text-emerald-300">{round2(hoursSavedPerWeek(t))} ชม./สัปดาห์</span>
                                {basis && <span className="text-xs text-theme-text-muted"> · ที่มาของตัวเลข: {basis.label}</span>}
                              </Row>
                            </dl>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="mt-3 border-y border-theme-border/60">
            <dl>
              <Row label="วิธีทำงานตอนนี้ (As-Is)">
                <span className="whitespace-pre-line">{request.as_is_process}</span>
              </Row>
            </dl>
            <p className="pb-3 text-xs text-theme-text-muted">คำขอนี้ยื่นก่อนมีการแยกงานรายคน จึงแสดงเป็นข้อความรวม</p>
          </div>
        )}
      </section>
    </div>
  );
}
