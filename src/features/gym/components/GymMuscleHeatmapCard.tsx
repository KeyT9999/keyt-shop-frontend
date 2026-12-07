import { useMemo, useState } from 'react';
import { Activity, AlertCircle, BatteryCharging, Flame } from 'lucide-react';
import { GYM_EXERCISE_CATALOG } from '../data/defaultGymCatalog';
import type {
  GymMuscleRegion,
  GymSplitDayConfig,
  GymWorkoutHistoryEntry,
  GymWorkoutSetDraft,
} from '../types/gym';
import {
  ALL_GYM_MUSCLE_REGIONS,
  computeMuscleAnalytics,
  computeSessionMuscleHighlights,
  type GymMuscleRegionStatus,
} from '../utils/gymMuscleAnalytics';

type HeatmapMode = 'volume' | 'recovery' | 'untrained';

interface GymMuscleHeatmapCardProps {
  workoutHistory: GymWorkoutHistoryEntry[];
  workoutSetDrafts?: GymWorkoutSetDraft[];
  splitDays?: GymSplitDayConfig[];
}

function resolveMuscleFill(status: GymMuscleRegionStatus, mode: HeatmapMode): string {
  if (mode === 'volume') {
    if (status.weeklySets <= 0) return '#E2E8F0';
    if (status.weeklySets < 4) return '#FED7AA';
    if (status.weeklySets < 9) return '#FB923C';
    return '#F05A28';
  }
  if (mode === 'recovery') {
    if (status.recoveryPercent < 55) return '#EF4444';
    if (status.recoveryPercent < 85) return '#F59E0B';
    return '#10B981';
  }
  // untrained mode
  return status.isUntrained ? '#F05A28' : '#CBD5E1';
}

interface BodySvgProps {
  side: 'front' | 'back';
  getFill: (region: GymMuscleRegion) => string;
  selectedRegion?: GymMuscleRegion;
  onSelectRegion?: (region: GymMuscleRegion) => void;
  compact?: boolean;
}

function AnatomicalBodySvg({
  side,
  getFill,
  selectedRegion,
  onSelectRegion,
  compact = false,
}: BodySvgProps) {
  const interactive = Boolean(onSelectRegion);

  const regionProps = (region: GymMuscleRegion, label: string) => ({
    fill: getFill(region),
    stroke: selectedRegion === region ? '#0F172A' : '#FFFFFF',
    strokeWidth: selectedRegion === region ? 2.2 : 1.1,
    className: interactive
      ? 'transition-colors duration-200 cursor-pointer hover:opacity-85'
      : 'transition-colors duration-200',
    onClick: interactive ? () => onSelectRegion?.(region) : undefined,
    'aria-label': interactive ? label : undefined,
  });

  return (
    <svg
      viewBox="0 0 120 230"
      role="img"
      aria-label={side === 'front' ? 'Bản đồ nhóm cơ mặt trước' : 'Bản đồ nhóm cơ mặt sau'}
      className={compact ? 'h-16 w-9 shrink-0' : 'w-full max-w-[140px] h-auto mx-auto'}
    >
      <title>{side === 'front' ? 'Bản đồ cơ mặt trước' : 'Bản đồ cơ mặt sau'}</title>
      {/* Head & neck silhouette */}
      <circle cx="60" cy="20" r="12" fill="#CBD5E1" />
      <rect x="54" y="31" width="12" height="9" rx="4" fill="#CBD5E1" />

      {side === 'front' ? (
        <g>
          {/* Shoulders */}
          <path d="M35 42 C25 44 21 53 23 64 L34 62 L38 45 Z" {...regionProps('shoulders', 'Vai trái')} />
          <path d="M85 42 C95 44 99 53 97 64 L86 62 L82 45 Z" {...regionProps('shoulders', 'Vai phải')} />
          {/* Chest */}
          <path d="M39 44 L59 44 L59 69 C49 71 40 66 37 59 Z" {...regionProps('chest', 'Ngực trái')} />
          <path d="M81 44 L61 44 L61 69 C71 71 80 66 83 59 Z" {...regionProps('chest', 'Ngực phải')} />
          {/* Biceps */}
          <rect x="21" y="65" width="11" height="28" rx="5" {...regionProps('biceps', 'Tay trước trái')} />
          <rect x="88" y="65" width="11" height="28" rx="5" {...regionProps('biceps', 'Tay trước phải')} />
          {/* Forearms */}
          <rect x="18" y="95" width="9" height="29" rx="4" {...regionProps('forearms', 'Cẳng tay trái')} />
          <rect x="93" y="95" width="9" height="29" rx="4" {...regionProps('forearms', 'Cẳng tay phải')} />
          {/* Core / Abs */}
          <rect x="44" y="72" width="32" height="44" rx="8" {...regionProps('core', 'Bụng và Core')} />
          {/* Quads */}
          <path d="M39 119 L58 119 L56 171 L43 171 Z" {...regionProps('quads', 'Đùi trước trái')} />
          <path d="M62 119 L81 119 L77 171 L64 171 Z" {...regionProps('quads', 'Đùi trước phải')} />
          {/* Lower legs / Calves */}
          <path d="M44 175 L55 175 L53 218 L45 218 Z" {...regionProps('calves', 'Bắp chân trái')} />
          <path d="M65 175 L76 175 L75 218 L67 218 Z" {...regionProps('calves', 'Bắp chân phải')} />
        </g>
      ) : (
        <g>
          {/* Rear Shoulders */}
          <path d="M35 42 C25 44 21 53 23 64 L34 62 L38 45 Z" {...regionProps('shoulders', 'Vai sau trái')} />
          <path d="M85 42 C95 44 99 53 97 64 L86 62 L82 45 Z" {...regionProps('shoulders', 'Vai sau phải')} />
          {/* Upper & Mid Back / Lats */}
          <path d="M38 44 L82 44 L78 88 L60 96 L42 88 Z" {...regionProps('back', 'Lưng và Xô')} />
          {/* Triceps */}
          <rect x="21" y="65" width="11" height="28" rx="5" {...regionProps('triceps', 'Tay sau trái')} />
          <rect x="88" y="65" width="11" height="28" rx="5" {...regionProps('triceps', 'Tay sau phải')} />
          {/* Forearms */}
          <rect x="18" y="95" width="9" height="29" rx="4" {...regionProps('forearms', 'Cẳng tay trái')} />
          <rect x="93" y="95" width="9" height="29" rx="4" {...regionProps('forearms', 'Cẳng tay phải')} />
          {/* Glutes */}
          <path d="M39 98 L59 98 L59 128 C48 131 39 125 38 115 Z" {...regionProps('glutes', 'Mông trái')} />
          <path d="M61 98 L81 98 L82 115 C81 125 72 131 61 128 Z" {...regionProps('glutes', 'Mông phải')} />
          {/* Hamstrings */}
          <path d="M40 131 L58 131 L56 171 L43 171 Z" {...regionProps('hamstrings', 'Đùi sau trái')} />
          <path d="M62 131 L80 131 L77 171 L64 171 Z" {...regionProps('hamstrings', 'Đùi sau phải')} />
          {/* Calves */}
          <path d="M44 175 L55 175 L53 218 L45 218 Z" {...regionProps('calves', 'Bắp chân trái')} />
          <path d="M65 175 L76 175 L75 218 L67 218 Z" {...regionProps('calves', 'Bắp chân phải')} />
        </g>
      )}
    </svg>
  );
}

/**
 * Compact dual-silhouette mini body map for session cards (highlights muscles targeted today).
 */
export function GymMiniBodyMap({ exerciseIds }: { exerciseIds: string[] }) {
  const { primary, secondary } = useMemo(
    () => computeSessionMuscleHighlights(exerciseIds),
    [exerciseIds]
  );

  const getFill = (region: GymMuscleRegion) => {
    if (primary.has(region)) return '#F05A28';
    if (secondary.has(region)) return '#FDBA74';
    return '#E2E8F0';
  };

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-2xl bg-slate-50 border border-slate-200/80 px-2 py-1 shrink-0"
      title="Nhóm cơ chính (cam đậm) & nhóm cơ phụ (cam nhạt) trong buổi tập"
    >
      <AnatomicalBodySvg side="front" getFill={getFill} compact />
      <AnatomicalBodySvg side="back" getFill={getFill} compact />
    </div>
  );
}

export default function GymMuscleHeatmapCard({
  workoutHistory,
  workoutSetDrafts,
  splitDays,
}: GymMuscleHeatmapCardProps) {
  const [mode, setMode] = useState<HeatmapMode>('recovery');
  const [selectedRegion, setSelectedRegion] = useState<GymMuscleRegion>('glutes');

  const analytics = useMemo(
    () =>
      computeMuscleAnalytics({
        workoutHistory,
        workoutSetDrafts,
        splitDays,
      }),
    [workoutHistory, workoutSetDrafts, splitDays]
  );

  const activeStatus = analytics.byRegion[selectedRegion];

  const suggestedExercises = useMemo(
    () =>
      GYM_EXERCISE_CATALOG.filter((ex) => ex.primaryMuscles.includes(selectedRegion)).slice(0, 3),
    [selectedRegion]
  );

  const getFill = (region: GymMuscleRegion) =>
    resolveMuscleFill(analytics.byRegion[region], mode);

  return (
    <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Activity size={16} className="text-[#F05A28]" aria-hidden="true" />
            <span>Bản đồ cơ 2D &amp; Phục hồi (24–72h)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Chạm vào từng nhóm cơ để xem số hiệp tuần này và thời gian hồi phục
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Chế độ xem bản đồ cơ"
          className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80"
        >
          {(
            [
              { id: 'recovery', label: 'Phục hồi', icon: BatteryCharging },
              { id: 'volume', label: 'Volume 7d', icon: Flame },
              { id: 'untrained', label: 'Bỏ quên', icon: AlertCircle },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1E293B] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon size={12} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Front & Back SVGs */}
        <div className="md:col-span-6 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
          <div className="text-center space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Mặt trước
            </div>
            <AnatomicalBodySvg
              side="front"
              getFill={getFill}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
            />
          </div>
          <div className="text-center space-y-1">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Mặt sau
            </div>
            <AnatomicalBodySvg
              side="back"
              getFill={getFill}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
            />
          </div>
        </div>

        {/* Right Detail Inspector & Accessible Muscle Selector */}
        <div className="md:col-span-6 space-y-3">
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-black text-slate-900">
                Nhóm cơ: {activeStatus.labelVi}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                  activeStatus.recoveryState === 'fatigued'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : activeStatus.recoveryState === 'recovering'
                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                {activeStatus.recoveryState === 'fatigued'
                  ? `Đang mỏi (${activeStatus.recoveryPercent}%)`
                  : activeStatus.recoveryState === 'recovering'
                    ? `Đang hồi phục (${activeStatus.recoveryPercent}%)`
                    : `Sẵn sàng (${activeStatus.recoveryPercent}%)`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500 font-semibold">Hiệp 7 ngày</div>
                <div className="text-sm font-black text-slate-900 tabular-nums mt-0.5">
                  {activeStatus.weeklySets} hiệp
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500 font-semibold">Volume 7d</div>
                <div className="text-sm font-black text-[#F05A28] tabular-nums mt-0.5">
                  {activeStatus.weeklyVolumeKg.toLocaleString('vi-VN')} kg
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500 font-semibold">Hồi phục đủ</div>
                <div className="text-sm font-black text-slate-900 tabular-nums mt-0.5">
                  {activeStatus.hoursUntilFresh > 0 ? `~${activeStatus.hoursUntilFresh}h` : 'Sẵn sàng'}
                </div>
              </div>
            </div>

            {suggestedExercises.length > 0 && (
              <div className="text-xs text-slate-600 pt-1">
                <span className="font-bold text-slate-800">Máy gợi ý tại phòng:</span>{' '}
                {suggestedExercises.map((ex) => ex.vietnameseName).join(' • ')}
              </div>
            )}
          </div>

          {/* Accessible Keyboard-Navigable Muscle Pills */}
          <div className="flex flex-wrap gap-1.5">
            {ALL_GYM_MUSCLE_REGIONS.map((region) => {
              const st = analytics.byRegion[region];
              const isSelected = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setSelectedRegion(region)}
                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1E293B] border-[#1E293B] text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: resolveMuscleFill(st, mode) }}
                    aria-hidden="true"
                  />
                  <span>{st.labelVi}</span>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
            {mode === 'recovery' ? (
              <>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Sẵn sàng (&ge;85%)</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Đang hồi phục</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Đang mỏi (&lt;55%)</span>
              </>
            ) : mode === 'volume' ? (
              <>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-200" /> 0 hiệp</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-200" /> 1–3 hiệp</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-400" /> 4–8 hiệp</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#F05A28]" /> 9+ hiệp</span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-[#F05A28]" /> Chưa tập trong 7 ngày ({analytics.untrainedRegions.length} nhóm)</span>
                <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> Đã kích thích</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
