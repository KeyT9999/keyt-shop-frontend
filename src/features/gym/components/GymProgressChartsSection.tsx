import { useMemo, useState } from 'react';
import { CalendarDays, Scale, TrendingUp } from 'lucide-react';
import { GYM_EXERCISE_MAP } from '../data/defaultGymCatalog';
import type {
  GymBodyMetricEntry,
  GymExerciseUserLog,
  GymGenderMode,
  GymWorkoutHistoryEntry,
} from '../types/gym';
import { computeEstimated1RM } from '../utils/gymCycleAndProgressionUtils';

interface GymProgressChartsSectionProps {
  gender: GymGenderMode;
  exerciseLogs: Record<string, GymExerciseUserLog>;
  workoutHistory: GymWorkoutHistoryEntry[];
  bodyMetricsHistory: GymBodyMetricEntry[];
}

function buildHeatmapDays(weeks = 16): Array<{ dateKey: string; label: string }> {
  const total = weeks * 7;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const list: Array<{ dateKey: string; label: string }> = [];
  for (let offset = total - 1; offset >= 0; offset--) {
    const d = new Date(today.getTime() - offset * 24 * 60 * 60 * 1000);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    list.push({ dateKey: `${y}-${m}-${day}`, label: `${day}/${m}` });
  }
  return list;
}

interface SimpleLinePoint {
  label: string;
  value: number;
  subLabel?: string;
}

function CleanSvgLineChart({
  title,
  unit,
  color,
  points,
}: {
  title: string;
  unit: string;
  color: string;
  points: SimpleLinePoint[];
}) {
  if (points.length === 0) return null;
  const width = 360;
  const height = 140;
  const padX = 30;
  const padY = 18;
  const values = points.map((p) => p.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = Math.max(1, maxVal - minVal);
  const yMin = Math.max(0, minVal - span * 0.15);
  const yMax = maxVal + span * 0.15;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((pt.value - yMin) / Math.max(0.1, yMax - yMin)) * (height - padY * 2);
    return { x, y, pt };
  });

  const polylinePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length >= 2
      ? `M ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords
          .map((c) => `${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';

  const latest = points[points.length - 1];
  const delta = points.length >= 2 ? Number((latest.value - points[0].value).toFixed(1)) : 0;

  return (
    <figure className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-bold text-slate-700">{title}</span>
        <span className="font-extrabold text-slate-900 tabular-nums">
          {latest.value}
          {unit}{' '}
          {points.length >= 2 && (
            <span className={delta >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
              ({delta >= 0 ? '+' : ''}
              {delta}
              {unit})
            </span>
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title}: hiện tại ${latest.value}${unit}`}
        className="w-full h-36 rounded-2xl bg-slate-50 border border-slate-200/80"
      >
        <title>{title}</title>
        {/* Horizontal guide lines */}
        {[0.25, 0.5, 0.75].map((ratio) => {
          const y = padY + ratio * (height - padY * 2);
          return (
            <line
              key={ratio}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill={color} fillOpacity="0.14" />}
        {coords.length >= 2 && (
          <polyline
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {coords.map(({ x, y, pt }, idx) => (
          <g key={`${pt.label}_${idx}`}>
            <circle cx={x} cy={y} r="4" fill="#FFFFFF" stroke={color} strokeWidth="2.2">
              <title>{`${pt.label}: ${pt.value}${unit}${pt.subLabel ? ` (${pt.subLabel})` : ''}`}</title>
            </circle>
            {(idx === 0 || idx === coords.length - 1) && (
              <text
                x={x}
                y={height - 4}
                textAnchor={idx === 0 ? 'start' : 'end'}
                fontSize="9"
                fill="#64748B"
                fontWeight="600"
              >
                {pt.label}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="sr-only">
        {title}: {points.map((p) => `${p.label} đạt ${p.value}${unit}`).join(', ')}
      </figcaption>
    </figure>
  );
}

export default function GymProgressChartsSection({
  gender,
  exerciseLogs,
  workoutHistory,
  bodyMetricsHistory,
}: GymProgressChartsSectionProps) {
  const heatmapDays = useMemo(() => buildHeatmapDays(16), []);
  const volumeByDate = useMemo(() => {
    const map = new Map<string, { sessions: number; volumeKg: number }>();
    for (const s of workoutHistory) {
      if (!s.dateKey) continue;
      const prev = map.get(s.dateKey) || { sessions: 0, volumeKg: 0 };
      map.set(s.dateKey, {
        sessions: prev.sessions + 1,
        volumeKg: prev.volumeKg + (s.totalVolumeKg || 0),
      });
    }
    return map;
  }, [workoutHistory]);

  const exercisesWithHistory = useMemo(() => {
    return Object.values(exerciseLogs)
      .map((log) => {
        const def = GYM_EXERCISE_MAP[log.exerciseId];
        const pts: SimpleLinePoint[] =
          log.oneRmHistory && log.oneRmHistory.length > 0
            ? log.oneRmHistory.map((p) => ({
                label: p.dateKey.slice(5),
                value: p.est1RM,
                subLabel: `${p.weightKg}kg × ${p.reps}`,
              }))
            : log.estimated1RM && log.estimated1RM > 0
              ? [
                  {
                    label: (log.setsCompletedDateKey || 'PR').slice(5) || 'PR',
                    value: log.estimated1RM,
                    subLabel: `${log.personalRecordKg || log.weightKg}kg`,
                  },
                ]
              : log.weightKg > 0
                ? [
                    {
                      label: 'Hiện tại',
                      value: computeEstimated1RM(log.weightKg, 10),
                      subLabel: `${log.weightKg}kg`,
                    },
                  ]
                : [];
        return {
          exerciseId: log.exerciseId,
          label: def?.vietnameseName || log.exerciseId,
          points: pts,
        };
      })
      .filter((item) => item.points.length > 0)
      .sort((a, b) => b.points.length - a.points.length);
  }, [exerciseLogs]);

  const [selectedExId, setSelectedExId] = useState<string>('');
  const activeExSeries =
    exercisesWithHistory.find((e) => e.exerciseId === selectedExId) ||
    exercisesWithHistory[0];

  const sortedBodyMetrics = useMemo(
    () =>
      bodyMetricsHistory
        .filter((m) => m.gender === gender)
        .slice()
        .sort((a, b) => a.dateKey.localeCompare(b.dateKey)),
    [bodyMetricsHistory, gender]
  );

  const weightPoints: SimpleLinePoint[] = sortedBodyMetrics.map((m) => ({
    label: m.dateKey.slice(5),
    value: m.weightKg,
  }));

  const activeDaysCount = heatmapDays.filter((d) => volumeByDate.has(d.dateKey)).length;

  return (
    <div className="space-y-4">
      {/* 1. Activity Heatmap (16 weeks rolling calendar) */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <CalendarDays size={16} className="text-[#F05A28]" aria-hidden="true" />
            <span>Nhiệt độ chuyên cần (16 tuần gần nhất)</span>
          </h3>
          <span className="text-xs font-bold text-slate-600 tabular-nums">
            {activeDaysCount} ngày đã tập
          </span>
        </div>

        <div className="overflow-x-auto pb-1">
          <div
            role="img"
            aria-label={`Lưới chuyên cần 16 tuần qua với ${activeDaysCount} ngày tập`}
            className="grid grid-flow-col grid-rows-7 gap-1 min-w-[280px]"
          >
            {heatmapDays.map((day) => {
              const rec = volumeByDate.get(day.dateKey);
              const vol = rec?.volumeKg || 0;
              const cellClass = !rec
                ? 'bg-slate-100 border-slate-200/60'
                : vol >= 5000
                  ? 'bg-[#F05A28] border-[#F05A28]'
                  : vol >= 2500
                    ? 'bg-orange-400 border-orange-400'
                    : 'bg-orange-200 border-orange-300';
              return (
                <div
                  key={day.dateKey}
                  title={
                    rec
                      ? `${day.dateKey}: ${rec.sessions} buổi • ${Math.round(vol).toLocaleString('vi-VN')} kg`
                      : `${day.dateKey}: Nghỉ`
                  }
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-[4px] border ${cellClass}`}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
          <span>Ít</span>
          <span className="w-3 h-3 rounded-[3px] bg-slate-100 border border-slate-200" />
          <span className="w-3 h-3 rounded-[3px] bg-orange-200" />
          <span className="w-3 h-3 rounded-[3px] bg-orange-400" />
          <span className="w-3 h-3 rounded-[3px] bg-[#F05A28]" />
          <span>Cao</span>
        </div>
      </div>

      {/* 2. 1RM Progression & Body Metrics Line Charts */}
      {(activeExSeries || weightPoints.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeExSeries && (
            <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <TrendingUp size={16} className="text-[#F05A28]" aria-hidden="true" />
                  <span>Biểu đồ sức mạnh 1RM</span>
                </h3>
                <select
                  aria-label="Chọn bài tập xem biểu đồ 1RM"
                  value={activeExSeries.exerciseId}
                  onChange={(e) => setSelectedExId(e.target.value)}
                  className="max-w-48 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                >
                  {exercisesWithHistory.map((item) => (
                    <option key={item.exerciseId} value={item.exerciseId}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <CleanSvgLineChart
                title={`1RM ước tính • ${activeExSeries.label}`}
                unit="kg"
                color="#F05A28"
                points={activeExSeries.points}
              />
            </div>
          )}

          {weightPoints.length > 0 && (
            <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <Scale size={16} className="text-sky-600" aria-hidden="true" />
                <span>Xu hướng cân nặng ({gender === 'male' ? 'Nam' : 'Nữ'})</span>
              </h3>
              <CleanSvgLineChart
                title="Cân nặng theo các mốc đã lưu"
                unit="kg"
                color="#0284C7"
                points={weightPoints}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
