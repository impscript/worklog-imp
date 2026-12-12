import { useState } from 'react';
import {
  FileText,
  CheckCircle2,
  KeyRound,
  BarChart3,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import {
  COE_RUBRIC_DIMENSIONS,
  LIFECYCLE_STAGES,
  type LifecycleStage,
} from './aiProposalData';

const STAGE_ICONS: Record<LifecycleStage['id'], typeof FileText> = {
  intake: FileText,
  evaluation: CheckCircle2,
  execution: KeyRound,
  review: BarChart3,
};

export default function ProposalLifecycleInteractive() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = LIFECYCLE_STAGES[activeIndex] ?? LIFECYCLE_STAGES[0];
  const CurrentIcon = STAGE_ICONS[current.id];

  return (
    <div className="space-y-8">
      {/* 4-Step Connected Stepper */}
      <div
        role="tablist"
        aria-label="ขั้นตอนการใช้งาน AI ในองค์กร"
        className="relative grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-[12.5%] right-[12.5%] h-0.5 bg-slate-200"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute top-11 left-[12.5%] h-0.5 bg-blue-600 transition-all duration-300"
          style={{ width: `${(activeIndex / (LIFECYCLE_STAGES.length - 1)) * 75}%` }}
        />

        {LIFECYCLE_STAGES.map((stage, idx) => {
          const Icon = STAGE_ICONS[stage.id];
          const isActive = idx === activeIndex;
          const isDone = idx < activeIndex;
          return (
            <button
              key={stage.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIndex(idx)}
              className={`group relative z-10 flex flex-col items-center text-center p-4 rounded-2xl border transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#EFF6FF] border-blue-600/50 shadow-sm ring-1 ring-blue-600/15'
                  : 'bg-white border-slate-200/80 hover:border-blue-300 hover:bg-[#F8FAFC]'
              }`}
            >
              <div className="relative mb-3">
                <span
                  className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-blue-700 text-white shadow-md shadow-blue-700/25 scale-105'
                      : isDone
                        ? 'bg-blue-600 text-white'
                        : 'bg-[#0B245B] text-white group-hover:bg-blue-700'
                  }`}
                >
                  <Icon size={22} />
                </span>
                <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-sky-400 text-[#0B245B] text-xs font-extrabold flex items-center justify-center border-2 border-white">
                  {stage.step}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900">{stage.title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {stage.shortDesc}
              </p>
              <span
                className={`mt-3 inline-flex items-center px-3 py-1 rounded-full text-[11px] font-semibold ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-blue-50 text-blue-700'
                }`}
              >
                {stage.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Stage Detail + CoE Rubric Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div
          role="tabpanel"
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 shadow-xs flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <CurrentIcon size={20} />
                </span>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                    ขั้นตอนที่ {current.step} จาก {LIFECYCLE_STAGES.length}
                  </span>
                  <h4 className="text-lg font-bold text-slate-900">{current.title}</h4>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                <UserCheck size={14} className="text-blue-600" />
                {current.owner}
              </span>
            </div>

            <p className="mt-4 text-sm text-slate-700 leading-relaxed">
              {current.summary}
            </p>

            <ul className="mt-4 space-y-2.5">
              {current.bullets.map((bullet) => (
                <li
                  key={bullet}
                  className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed"
                >
                  <span className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>คลิกที่การ์ดขั้นตอนด้านบนเพื่อดูรายละเอียดแต่ละช่วง</span>
            {activeIndex < LIFECYCLE_STAGES.length - 1 ? (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => Math.min(LIFECYCLE_STAGES.length - 1, i + 1))}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                ขั้นถัดไป <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveIndex(0)}
                className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                กลับไปขั้นที่ 1 <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>

        {/* CoE 100-Point Scoring Rubric */}
        <div className="lg:col-span-5 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-[#F4F8FF] to-white p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                เกณฑ์พิจารณา CoE (100 คะแนน)
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                ผ่านที่ ≥ 70 คะแนน
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              คณะกรรมการให้คะแนนตามน้ำหนัก 4 ด้านทุกวันที่ 15 ของเดือน เพื่อคัดเฉพาะงานที่คุ้มค่าและปลอดภัยเข้าใช้งาน
            </p>

            <div className="mt-5 space-y-4">
              {COE_RUBRIC_DIMENSIONS.map((dim) => (
                <div key={dim.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="font-medium text-slate-800">{dim.label}</span>
                    <span className="font-bold text-slate-900 tabular-nums shrink-0">
                      {dim.max} คะแนน
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${dim.color}`}
                      style={{ width: `${dim.max}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 rounded-xl bg-white border border-slate-200/80 p-3.5 text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">กติกา Seat Roaming:</strong>{' '}
            หากครบ 30 วันแล้วไม่ได้ใช้งานเลย สิทธิ์จะถูกระงับและโอนให้ทีมที่รอในคิวทันที
          </div>
        </div>
      </div>
    </div>
  );
}
