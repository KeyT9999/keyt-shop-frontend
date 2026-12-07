import {
  Calendar,
  Check,
  Disc,
  Download,
  Gauge,
  ListChecks,
  Ruler,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { IS_GYM_PRO_V3_ENABLED } from '../../../config/features';
import type {
  GymCycleTrackingState,
  GymExperienceLevel,
  GymFemaleBodyProfile,
  GymGenderMode,
  GymMaleGoal,
  GymManualPhaseOverride,
  GymPrimaryGoal,
  GymSymptomCode,
  GymUserPreferences,
} from '../types/gym';
import { createDefaultGymPreferences } from '../utils/gymStateUtils';
import { usePwaInstall } from '../hooks/usePwaInstall';
import {
  GYM_PRIMARY_GOAL_META,
  GYM_SYMPTOM_META,
} from '../utils/gymCycleAndProgressionUtils';
import { GYM_MALE_GOAL_META } from '../utils/gymGenderAdvisorUtils';

const FEMALE_PHASE_OPTIONS: {
  id: GymManualPhaseOverride;
  label: string;
}[] = [
  { id: 'auto', label: 'Tự động theo ngày' },
  { id: 'follicular', label: 'Nang Trứng (Sung sức)' },
  { id: 'ovulatory', label: 'Rụng Trứng (Đỉnh lực)' },
  { id: 'luteal', label: 'Hoàng Thể / PMS' },
  { id: 'menstrual', label: 'Kỳ Dâu (Giảm 20% tạ)' },
];

const MALE_ENERGY_OPTIONS: { level: 2 | 4 | 5; label: string }[] = [
  { level: 2, label: 'Hơi mỏi / Thiếu ngủ (-10% tạ)' },
  { level: 4, label: 'Phong độ chuẩn' },
  { level: 5, label: 'Đỉnh sung sức (Thử PR)' },
];

const EXPERIENCE_OPTIONS: { id: GymExperienceLevel; label: string }[] = [
  { id: 'beginner', label: 'Mới tập' },
  { id: 'intermediate', label: 'Trung cấp' },
  { id: 'advanced', label: 'Nâng cao' },
];

interface GymProfileSetupTabViewProps {
  gender: GymGenderMode;
  draftProfile: GymFemaleBodyProfile;
  draftCycle: GymCycleTrackingState;
  gymPreferences?: GymUserPreferences;
  onUpdateProfileLive: (patch: Partial<GymFemaleBodyProfile>) => void;
  onUpdateCycleLive: (patch: Partial<GymCycleTrackingState>) => void;
  onUpdatePreferences?: (patch: Partial<GymUserPreferences>) => void;
  onToggleSymptom: (code: GymSymptomCode) => void;
  onSubmitForm: (e: React.FormEvent) => void;
  onOpenCustomizerModal?: () => void;
}

const STANDARD_PLATE_OPTIONS = [25, 20, 15, 10, 5, 2.5, 1.25];

export default function GymProfileSetupTabView({
  gender,
  draftProfile,
  draftCycle,
  gymPreferences,
  onUpdateProfileLive,
  onUpdateCycleLive,
  onUpdatePreferences,
  onToggleSymptom,
  onSubmitForm,
  onOpenCustomizerModal,
}: GymProfileSetupTabViewProps) {
  const isMale = gender === 'male';
  const prefs = gymPreferences ?? createDefaultGymPreferences();
  const { canInstall, isInstalling, statusMessage: pwaStatus, triggerInstall } = usePwaInstall();

  const handleTogglePlate = (plateKg: number) => {
    if (!onUpdatePreferences) return;
    const exists = prefs.availablePlatesKg.includes(plateKg);
    const next = exists
      ? prefs.availablePlatesKg.filter((v) => v !== plateKg)
      : [...prefs.availablePlatesKg, plateKg].sort((a, b) => b - a);
    if (next.length === 0) return;
    onUpdatePreferences({ availablePlatesKg: next });
  };

  return (
    <form onSubmit={onSubmitForm} className="space-y-4">
      {/* 1. Body Measurements Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Ruler size={17} className="text-[#F05A28]" />
              <span>
                Chỉ số cơ thể ({isMale ? 'Nam giới' : 'Nữ giới'})
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hệ thống tự động tính mức tạ gợi ý và lượng Calo/Đạm theo đúng số đo của bạn
            </p>
          </div>

          {onOpenCustomizerModal && (
            <button
              type="button"
              onClick={onOpenCustomizerModal}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ListChecks size={14} />
              <span>Tùy chỉnh lịch tập</span>
            </button>
          )}
        </div>

        {isMale ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div>
              <label
                htmlFor="maleAge"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Tuổi
              </label>
              <input
                id="maleAge"
                type="number"
                min={14}
                max={80}
                value={draftProfile.age ?? 24}
                onChange={(e) =>
                  onUpdateProfileLive({ age: Number(e.target.value) || 24 })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="maleHeight"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Chiều cao (cm)
              </label>
              <input
                id="maleHeight"
                type="number"
                min={130}
                max={220}
                value={draftProfile.heightCm}
                onChange={(e) =>
                  onUpdateProfileLive({
                    heightCm: Number(e.target.value) || 172,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="maleWeight"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Cân nặng (kg)
              </label>
              <input
                id="maleWeight"
                type="number"
                min={40}
                max={160}
                step="0.5"
                value={draftProfile.weightKg}
                onChange={(e) =>
                  onUpdateProfileLive({
                    weightKg: Number(e.target.value) || 68,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="maleChest"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Vòng ngực (cm)
              </label>
              <input
                id="maleChest"
                type="number"
                min={65}
                max={150}
                value={draftProfile.chestCm ?? 96}
                onChange={(e) =>
                  onUpdateProfileLive({
                    chestCm: Number(e.target.value) || 96,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="maleWaist"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Vòng bụng (cm)
              </label>
              <input
                id="maleWaist"
                type="number"
                min={55}
                max={140}
                value={draftProfile.waistCm}
                onChange={(e) =>
                  onUpdateProfileLive({
                    waistCm: Number(e.target.value) || 78,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="maleArm"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Bắp tay (cm)
              </label>
              <input
                id="maleArm"
                type="number"
                min={20}
                max={60}
                value={draftProfile.armCm ?? 35}
                onChange={(e) =>
                  onUpdateProfileLive({
                    armCm: Number(e.target.value) || 35,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label
                htmlFor="maleWorkoutsPerWeek"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Số buổi/tuần
              </label>
              <select
                id="maleWorkoutsPerWeek"
                value={draftProfile.workoutsPerWeek ?? 4}
                onChange={(e) =>
                  onUpdateProfileLive({
                    workoutsPerWeek: Number(e.target.value) || 4,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28] cursor-pointer"
              >
                <option value={3}>3 buổi / tuần</option>
                <option value={4}>4 buổi / tuần</option>
                <option value={5}>5 buổi / tuần</option>
                <option value={6}>6 buổi / tuần</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div>
              <label
                htmlFor="femaleAge"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Tuổi
              </label>
              <input
                id="femaleAge"
                type="number"
                min={14}
                max={80}
                value={draftProfile.age ?? 24}
                onChange={(e) =>
                  onUpdateProfileLive({ age: Number(e.target.value) || 24 })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="femaleHeight"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Chiều cao (cm)
              </label>
              <input
                id="femaleHeight"
                type="number"
                min={120}
                max={200}
                value={draftProfile.heightCm}
                onChange={(e) =>
                  onUpdateProfileLive({
                    heightCm: Number(e.target.value) || 160,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="femaleWeight"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Cân nặng (kg)
              </label>
              <input
                id="femaleWeight"
                type="number"
                min={35}
                max={130}
                step="0.5"
                value={draftProfile.weightKg}
                onChange={(e) =>
                  onUpdateProfileLive({
                    weightKg: Number(e.target.value) || 50,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="femaleWaist"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Vòng eo V2 (cm)
              </label>
              <input
                id="femaleWaist"
                type="number"
                min={45}
                max={120}
                value={draftProfile.waistCm}
                onChange={(e) =>
                  onUpdateProfileLive({
                    waistCm: Number(e.target.value) || 63,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="femaleHip"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Vòng mông V3 (cm)
              </label>
              <input
                id="femaleHip"
                type="number"
                min={65}
                max={140}
                value={draftProfile.hipCm}
                onChange={(e) =>
                  onUpdateProfileLive({
                    hipCm: Number(e.target.value) || 92,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div>
              <label
                htmlFor="femaleWorkoutsPerWeek"
                className="block text-xs font-semibold text-slate-600 mb-1"
              >
                Số buổi/tuần
              </label>
              <select
                id="femaleWorkoutsPerWeek"
                value={draftProfile.workoutsPerWeek ?? 4}
                onChange={(e) =>
                  onUpdateProfileLive({
                    workoutsPerWeek: Number(e.target.value) || 4,
                  })
                }
                className="w-full h-11 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28] cursor-pointer"
              >
                <option value={3}>3 buổi / tuần</option>
                <option value={4}>4 buổi / tuần</option>
                <option value={5}>5 buổi / tuần</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* 2. Fitness Goal Selection Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Target size={16} className="text-[#F05A28]" />
          <span>Mục tiêu hình thể ưu tiên</span>
        </h3>

        {isMale ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(GYM_MALE_GOAL_META) as GymMaleGoal[]).map((goalKey) => {
              const meta = GYM_MALE_GOAL_META[goalKey];
              const selected = (draftProfile.maleGoal || 'chest_shoulder_3d') === goalKey;
              return (
                <button
                  key={goalKey}
                  type="button"
                  onClick={() => onUpdateProfileLive({ maleGoal: goalKey })}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                    selected
                      ? 'bg-orange-50/70 border-[#F05A28] ring-1 ring-[#F05A28]/30'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
                  }`}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {meta.labelVi}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                      {meta.descVi}
                    </div>
                  </div>
                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-[#F05A28] text-white flex items-center justify-center shrink-0">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(Object.keys(GYM_PRIMARY_GOAL_META) as GymPrimaryGoal[]).map((goalKey) => {
              const meta = GYM_PRIMARY_GOAL_META[goalKey];
              const selected = draftProfile.primaryGoal === goalKey;
              return (
                <button
                  key={goalKey}
                  type="button"
                  onClick={() => onUpdateProfileLive({ primaryGoal: goalKey })}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                    selected
                      ? 'bg-orange-50/70 border-[#F05A28] ring-1 ring-[#F05A28]/30'
                      : 'bg-slate-50/70 border-slate-200 hover:bg-slate-100/70'
                  }`}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {meta.labelVi}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5 leading-snug">
                      {meta.descVi}
                    </div>
                  </div>
                  {selected && (
                    <span className="w-6 h-6 rounded-full bg-[#F05A28] text-white flex items-center justify-center shrink-0">
                      <Check size={14} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Readiness / Cycle & Joint Safety Card */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
        <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Zap size={16} className="text-[#F05A28]" />
          <span>
            {isMale
              ? 'Thể lực hôm nay & Bảo vệ khớp'
              : 'Chu kỳ sinh lý & Bảo vệ vóc dáng nữ'}
          </span>
        </h3>

        {isMale ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {MALE_ENERGY_OPTIONS.map((opt) => {
                const selected = (draftProfile.maleEnergyLevel || 4) === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => onUpdateProfileLive({ maleEnergyLevel: opt.level })}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#1E293B] border-[#1E293B] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateProfileLive({ shoulderSafe: !draftProfile.shoulderSafe })
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  draftProfile.shoulderSafe
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck size={14} />
                <span>Bảo vệ khớp vai trước</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateProfileLive({
                    protectLowerBackKnee: !draftProfile.protectLowerBackKnee,
                  })
                }
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  draftProfile.protectLowerBackKnee
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck size={14} />
                <span>Bảo vệ lưng dưới &amp; gối</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="femaleLastPeriod"
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
              >
                <Calendar size={14} className="text-[#F05A28]" />
                <span>Ngày đầu kỳ:</span>
                <input
                  id="femaleLastPeriod"
                  type="date"
                  value={draftCycle.lastPeriodStartDate || ''}
                  onChange={(e) =>
                    onUpdateCycleLive({
                      lastPeriodStartDate: e.target.value,
                      manualPhaseOverride: 'auto',
                    })
                  }
                  className="bg-transparent text-slate-900 font-bold focus:outline-none cursor-pointer"
                />
              </label>

              {FEMALE_PHASE_OPTIONS.map((p) => {
                const selected = draftCycle.manualPhaseOverride === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateCycleLive({ manualPhaseOverride: p.id })}
                    className={`px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(Object.keys(GYM_SYMPTOM_META) as GymSymptomCode[]).map((code) => {
                const active = draftCycle.todaySymptoms.includes(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onToggleSymptom(code)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {GYM_SYMPTOM_META[code].labelVi}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  onUpdateProfileLive({
                    avoidHeavyQuads: !draftProfile.avoidHeavyQuads,
                  })
                }
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  draftProfile.avoidHeavyQuads
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck size={13} />
                <span>Hạn chế to đùi trước</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateProfileLive({
                    protectLowerBackKnee: !draftProfile.protectLowerBackKnee,
                  })
                }
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${
                  draftProfile.protectLowerBackKnee
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck size={13} />
                <span>Bảo vệ lưng &amp; gối</span>
              </button>
            </div>
          </div>
        )}

        {/* Experience Level + Submit CTA */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 mr-1">Kinh nghiệm:</span>
            {EXPERIENCE_OPTIONS.map((exp) => {
              const active = draftProfile.experienceLevel === exp.id;
              return (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => onUpdateProfileLive({ experienceLevel: exp.id })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E293B] text-white border-[#1E293B]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {exp.label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#F05A28] hover:bg-[#d94d1f] text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Sparkles size={16} />
            <span>Lưu Hồ Sơ &amp; Cập Nhật Lộ Trình</span>
          </button>
        </div>
      </div>

      {/* 3. Advanced Training Engine, Plate Inventory & PWA Install Settings */}
      {IS_GYM_PRO_V3_ENABLED && onUpdatePreferences && (
        <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Settings2 size={17} className="text-[#F05A28]" aria-hidden="true" />
                <span>Cài đặt Phòng Tập &amp; Engine Tăng Tiến</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tùy chỉnh thang đo RIR/RPE, luật tăng tạ Double Progression và bộ bánh tạ thực tế tại phòng
              </p>
            </div>

            {canInstall && (
              <button
                type="button"
                aria-disabled={isInstalling ? 'true' : undefined}
                onClick={() => void triggerInstall()}
                className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Smartphone size={14} aria-hidden="true" />
                <span>Cài ra màn hình chính</span>
              </button>
            )}
          </div>

          {pwaStatus && (
            <p role="status" className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              {pwaStatus}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Effort Scale */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
              <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Gauge size={14} className="text-[#F05A28]" aria-hidden="true" />
                <span>Thang chấm độ nặng hiệp</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'rir', label: 'RIR (0–4)' },
                    { id: 'rpe', label: 'RPE (6–10)' },
                    { id: 'off', label: 'Tắt' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ effortScale: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      prefs.effortScale === opt.id
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Progression Mode */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
              <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Download size={14} className="text-[#F05A28] rotate-180" aria-hidden="true" />
                <span>Luật gợi ý tăng tạ</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'double', label: 'Double Prog' },
                    { id: 'linear', label: 'Tuyến tính' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ progressionMode: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      prefs.progressionMode === opt.id
                        ? 'bg-[#F05A28] text-white border-[#F05A28]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Schedule Mode */}
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 space-y-2">
              <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Calendar size={14} className="text-[#F05A28]" aria-hidden="true" />
                <span>Kiểu lịch tập</span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'rotation', label: 'Xoay vòng A-B-C' },
                    { id: 'weekday', label: 'Theo thứ' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdatePreferences({ scheduleMode: opt.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      prefs.scheduleMode === opt.id
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Bar & Plate Inventory */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                <Disc size={14} className="text-[#F05A28]" aria-hidden="true" />
                <span>Cấu hình thanh đòn &amp; bánh tạ phòng tập</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-600 font-semibold">Thanh đòn:</span>
                {[20, 15, 10].map((barKg) => (
                  <button
                    key={barKg}
                    type="button"
                    onClick={() => onUpdatePreferences({ barWeightKg: barKg })}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      prefs.barWeightKg === barKg
                        ? 'bg-[#1E293B] text-white border-[#1E293B]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {barKg}kg
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-500 mr-1">Bánh tạ sẵn có:</span>
              {STANDARD_PLATE_OPTIONS.map((plateKg) => {
                const active = prefs.availablePlatesKg.includes(plateKg);
                return (
                  <button
                    key={plateKg}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleTogglePlate(plateKg)}
                    className={`px-2.5 py-1 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-orange-50 border-[#F05A28] text-[#F05A28]'
                        : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {plateKg}kg
                  </button>
                );
              })}
            </div>
          </div>

          {/* Floor UX Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { key: 'warmupRampEnabled', label: 'Tự tạo hiệp làm nóng theo mức tạ' },
                { key: 'restFlashEnabled', label: 'Nháy màn hình khi hết giờ nghỉ' },
                { key: 'autoWakeLock', label: 'Tự động giữ sáng màn hình lúc tập' },
              ] as const
            ).map((toggle) => {
              const active = prefs[toggle.key];
              return (
                <button
                  key={toggle.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdatePreferences({ [toggle.key]: !active })}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Check size={13} aria-hidden="true" />
                  <span>{toggle.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
