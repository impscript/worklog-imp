import { useMemo, useState } from 'react';
import {
  Briefcase,
  Calculator,
  Code2,
  FileSignature,
  Scale,
  Settings,
  ShieldCheck,
  Users,
  Clock,
  CheckCircle2,
  Shield,
} from 'lucide-react';
import { DEPARTMENT_AI_PRESETS, type DepartmentAiPreset } from '../ai-enterprise/aiDepartmentPresets';

const DEPT_ICONS: Record<DepartmentAiPreset['iconName'], typeof Calculator> = {
  Calculator,
  Scale,
  Users,
  FileSignature,
  Code2,
  Settings,
  Briefcase,
  ShieldCheck,
};

const DEPT_SHORT_LABELS: Record<string, string> = {
  digital_innovation_it: 'IT & นวัตกรรม (DIT)',
  accounting_finance: 'บัญชีและการเงิน',
  legal_compliance: 'กฎหมายและกำกับดูแล',
  process_improvement_audit: 'ปรับปรุงระบบ & Audit',
  human_resources: 'ทรัพยากรบุคคล (HR)',
  business_development_commercial: 'พัฒนาธุรกิจและการตลาด',
  procurement_vendor: 'จัดซื้อและบริหารสัญญา',
  plant_operations_safety: 'วิศวกรรมโรงงาน (SHO)',
};

export default function ProposalDepartmentExplorer() {
  const sortedDepts = useMemo(
    () =>
      [...DEPARTMENT_AI_PRESETS].sort(
        (a, b) => b.prefillForm.targetHoursSaved - a.prefillForm.targetHoursSaved
      ),
    []
  );

  const [selectedId, setSelectedId] = useState(sortedDepts[0]?.id ?? 'digital_innovation_it');
  const activeDept = sortedDepts.find((d) => d.id === selectedId) ?? sortedDepts[0];
  const maxHours = sortedDepts[0]?.prefillForm.targetHoursSaved ?? 16;

  if (!activeDept) return null;
  const ActiveIcon = DEPT_ICONS[activeDept.iconName];
  const isPremium = activeDept.prefillForm.tier === 'team_premium';
  const reductionPct = Math.round(
    (activeDept.prefillForm.targetHoursSaved / activeDept.prefillForm.asIsHours) * 100
  );

  return (
    <div className="space-y-4">
      {/* Mobile (<lg): Compact 2x4 Grid so all 8 depts + detail fit in one mobile screen */}
      <div className="lg:hidden rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-900">เลือกฝ่ายงาน (8 ฝ่าย)</span>
          <span className="font-bold text-blue-700 tabular-nums">รวม 87 ชม./สัปดาห์</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {sortedDepts.map((dept) => {
            const selected = dept.id === activeDept.id;
            const deptPremium = dept.prefillForm.tier === 'team_premium';
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedId(dept.id)}
                className={`text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0B245B] text-white border-[#0B245B] shadow-xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200/80'
                }`}
              >
                <div className="text-[11px] font-bold truncate">
                  {DEPT_SHORT_LABELS[dept.id] ?? dept.deptName}
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px]">
                  <span className={selected ? 'text-sky-300 font-bold' : 'text-blue-700 font-bold'}>
                    {dept.prefillForm.targetHoursSaved} ชม.
                  </span>
                  <span className={selected ? 'text-blue-100' : 'text-slate-500'}>
                    {deptPremium ? 'Prem' : 'Std'} · {dept.recommendedSeats}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      {/* Desktop (lg+): Unified Ranked 8-Department Bar Selector (no duplicate list) */}
      <div className="hidden lg:flex lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              เปรียบเทียบชั่วโมงที่ลดได้รายฝ่าย (ชม./สัปดาห์)
            </h3>
            <p className="text-[11px] text-slate-500">
              คลิกเลือกแถวเพื่อดูรายละเอียดฝั่งขวา
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold whitespace-nowrap tabular-nums">
            รวม 87 ชม./สัปดาห์
          </span>
        </div>

        <div className="space-y-1.5 flex-1 flex flex-col justify-center">
          {sortedDepts.map((dept) => {
            const Icon = DEPT_ICONS[dept.iconName];
            const selected = dept.id === activeDept.id;
            const deptPremium = dept.prefillForm.tier === 'team_premium';
            const barPct = Math.round((dept.prefillForm.targetHoursSaved / maxHours) * 100);
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setSelectedId(dept.id)}
                className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#0B245B] text-white border-[#0B245B] shadow-sm'
                    : 'bg-slate-50/60 text-slate-800 border-transparent hover:bg-blue-50/60 hover:border-blue-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        selected ? 'bg-white/15 text-sky-300' : 'bg-white text-blue-700 border border-slate-200/70'
                      }`}
                    >
                      <Icon size={14} />
                    </span>
                    <span className="text-xs sm:text-[13px] font-bold truncate">
                      {DEPT_SHORT_LABELS[dept.id] ?? dept.deptName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        deptPremium
                          ? selected
                            ? 'bg-white text-[#0B245B]'
                            : 'bg-indigo-100 text-indigo-800'
                          : selected
                            ? 'bg-sky-400 text-[#081C4A]'
                            : 'bg-sky-100/80 text-sky-800'
                      }`}
                    >
                      {deptPremium ? 'Premium' : 'Std'} · {dept.recommendedSeats}
                    </span>
                    <span
                      className={`text-xs font-extrabold tabular-nums w-12 text-right whitespace-nowrap ${
                        selected ? 'text-sky-300' : 'text-blue-700'
                      }`}
                    >
                      {dept.prefillForm.targetHoursSaved} ชม.
                    </span>
                  </div>
                </div>

                {/* Inline Bar Track */}
                <div
                  className={`mt-1.5 h-1.5 w-full rounded-full overflow-hidden ${
                    selected ? 'bg-white/15' : 'bg-slate-200/80'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      selected ? 'bg-sky-400' : 'bg-sky-500/75'
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Compact Single-Screen Spotlight Card */}
      <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <ActiveIcon size={22} />
            </span>
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 block truncate">
                {activeDept.deptCode} · กำลังคน {activeDept.headcountActual} คน
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                {activeDept.deptName}
              </h3>
            </div>
          </div>

          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
              isPremium
                ? 'bg-indigo-50 text-indigo-800 border-indigo-200'
                : 'bg-sky-50 text-sky-800 border-sky-200'
            }`}
          >
            {isPremium ? 'Claude Team Premium' : 'Claude Team Standard'} ·{' '}
            {activeDept.recommendedSeats} ที่นั่ง
          </span>
        </div>

        {/* 3 Compact Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
            <p className="text-[11px] text-slate-500">เวลาทำงานเดิม</p>
            <p className="text-base font-bold text-slate-900 tabular-nums whitespace-nowrap">
              {activeDept.prefillForm.asIsHours} ชม./สัปดาห์
            </p>
          </div>
          <div className="rounded-xl bg-blue-50/80 border border-blue-200/70 px-3.5 py-2.5">
            <p className="text-[11px] text-blue-700">เป้าหมายลดเวลา</p>
            <p className="text-base font-bold text-blue-800 tabular-nums flex items-center gap-1 whitespace-nowrap">
              <Clock size={14} />
              {activeDept.prefillForm.targetHoursSaved} ชม. ({reductionPct}%)
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5">
            <p className="text-[11px] text-slate-500">โมเดลหลักที่ใช้</p>
            <p className="text-sm font-bold text-slate-900 whitespace-nowrap">
              Sonnet / Haiku
            </p>
          </div>
        </div>

        {/* Use cases (concise 4 items) */}
        <div className="flex-1">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            ลักษณะงานที่นำ AI มาช่วย
          </h4>
          <ul className="space-y-2">
            {activeDept.workCharacteristics.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2 text-xs sm:text-[13px] text-slate-700 leading-snug text-pretty"
              >
                <CheckCircle2 size={15} className="text-blue-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Expected Benefit + Privacy Footer */}
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-3.5 py-2.5">
            <span className="text-xs font-bold text-emerald-800">ผลลัพธ์ที่คาดหวัง: </span>
            <span className="text-xs text-emerald-900/90 leading-relaxed text-pretty">
              {activeDept.prefillForm.expectedBenefits}
            </span>
          </div>
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-snug text-pretty">
            <Shield size={13} className="text-blue-600 shrink-0 mt-0.5" />
            <span>{activeDept.zdrAndPrivacyNote}</span>
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
