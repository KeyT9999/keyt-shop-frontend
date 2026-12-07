/**
 * Pure Muscle Volume, Fatigue/Recovery Decay (24-72h) & Untrained Muscle Analytics.
 * Decision: Keep recovery and heatmap calculations pure and deterministic so both the
 * 2D anatomical body map and the AI Coach snapshot consume one Single Source of Truth.
 */
import { GYM_EXERCISE_MAP } from '../data/defaultGymCatalog';
import type {
  GymMuscleRegion,
  GymSplitDayConfig,
  GymWorkoutHistoryEntry,
  GymWorkoutSetDraft,
} from '../types/gym';

export interface GymMuscleMetadata {
  region: GymMuscleRegion;
  labelVi: string;
  recoveryHours: number;
  weeklyTargetSets: number;
  viewSide: 'front' | 'back' | 'both';
}

export const GYM_MUSCLE_REGIONS_META: Record<GymMuscleRegion, GymMuscleMetadata> = {
  chest: { region: 'chest', labelVi: 'Ngực', recoveryHours: 60, weeklyTargetSets: 12, viewSide: 'front' },
  shoulders: { region: 'shoulders', labelVi: 'Vai', recoveryHours: 48, weeklyTargetSets: 12, viewSide: 'both' },
  biceps: { region: 'biceps', labelVi: 'Tay trước', recoveryHours: 36, weeklyTargetSets: 10, viewSide: 'front' },
  forearms: { region: 'forearms', labelVi: 'Cẳng tay', recoveryHours: 36, weeklyTargetSets: 6, viewSide: 'both' },
  core: { region: 'core', labelVi: 'Bụng / Core', recoveryHours: 36, weeklyTargetSets: 8, viewSide: 'front' },
  quads: { region: 'quads', labelVi: 'Đùi trước', recoveryHours: 72, weeklyTargetSets: 12, viewSide: 'front' },
  back: { region: 'back', labelVi: 'Lưng / Xô', recoveryHours: 60, weeklyTargetSets: 14, viewSide: 'back' },
  triceps: { region: 'triceps', labelVi: 'Tay sau', recoveryHours: 42, weeklyTargetSets: 10, viewSide: 'back' },
  glutes: { region: 'glutes', labelVi: 'Mông', recoveryHours: 60, weeklyTargetSets: 14, viewSide: 'back' },
  hamstrings: { region: 'hamstrings', labelVi: 'Đùi sau', recoveryHours: 60, weeklyTargetSets: 10, viewSide: 'back' },
  calves: { region: 'calves', labelVi: 'Bắp chân', recoveryHours: 36, weeklyTargetSets: 8, viewSide: 'back' },
};

export const ALL_GYM_MUSCLE_REGIONS = Object.keys(GYM_MUSCLE_REGIONS_META) as GymMuscleRegion[];

export type MuscleRecoveryState = 'fresh' | 'recovering' | 'fatigued';

export interface GymMuscleRegionStatus {
  region: GymMuscleRegion;
  labelVi: string;
  weeklySets: number;
  weeklyVolumeKg: number;
  /** 0..100 where 100 = fully recovered / fresh, 0 = heavily fatigued */
  recoveryPercent: number;
  recoveryState: MuscleRecoveryState;
  hoursUntilFresh: number;
  daysSinceLastTrained: number | null;
  isUntrained: boolean;
}

export interface GymMuscleAnalyticsSummary {
  byRegion: Record<GymMuscleRegion, GymMuscleRegionStatus>;
  fatiguedRegions: GymMuscleRegionStatus[];
  untrainedRegions: GymMuscleRegionStatus[];
  topVolumeRegions: GymMuscleRegionStatus[];
}

function resolveSessionExerciseEntries(
  session: GymWorkoutHistoryEntry,
  splitLookup: Map<string, string[]>
): Array<{ exerciseId: string; workingSets: number; volumeKg: number; avgRir: number | null }> {
  if (Array.isArray(session.exercises) && session.exercises.length > 0) {
    return session.exercises.map((item) => {
      const doneWorking = (item.sets || []).filter(
        (s) => s.completed && !s.isWarmup && s.setType !== 'warmup'
      );
      const rirs = doneWorking
        .map((s) => s.rir)
        .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
      return {
        exerciseId: item.exerciseId,
        workingSets: Math.max(1, doneWorking.length || 3),
        volumeKg: item.volumeKg || 0,
        avgRir: rirs.length > 0 ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null,
      };
    });
  }

  // Fallback for legacy history entries saved before v3 per-exercise snapshots
  const mappedIds = splitLookup.get(session.dayId) || [];
  if (mappedIds.length === 0) return [];
  const count = Math.min(
    mappedIds.length,
    Math.max(1, session.completedExercisesCount || mappedIds.length)
  );
  const volEach = count > 0 ? (session.totalVolumeKg || 0) / count : 0;
  return mappedIds.slice(0, count).map((exerciseId) => ({
    exerciseId,
    workingSets: 3,
    volumeKg: volEach,
    avgRir: null,
  }));
}

export function computeMuscleAnalytics(params: {
  workoutHistory: GymWorkoutHistoryEntry[];
  workoutSetDrafts?: GymWorkoutSetDraft[];
  splitDays?: GymSplitDayConfig[];
  nowMs?: number;
}): GymMuscleAnalyticsSummary {
  const nowMs = params.nowMs ?? Date.now();
  const msPerHour = 60 * 60 * 1000;
  const sevenDaysMs = 7 * 24 * msPerHour;
  const fourteenDaysMs = 14 * 24 * msPerHour;

  const splitLookup = new Map<string, string[]>();
  for (const day of params.splitDays || []) {
    splitLookup.set(day.id, day.exerciseIds || []);
  }

  const weeklySets = Object.fromEntries(ALL_GYM_MUSCLE_REGIONS.map((r) => [r, 0])) as Record<GymMuscleRegion, number>;
  const weeklyVol = Object.fromEntries(ALL_GYM_MUSCLE_REGIONS.map((r) => [r, 0])) as Record<GymMuscleRegion, number>;
  const fatigueLoad = Object.fromEntries(ALL_GYM_MUSCLE_REGIONS.map((r) => [r, 0])) as Record<GymMuscleRegion, number>;
  const lastTrainedMs = Object.fromEntries(ALL_GYM_MUSCLE_REGIONS.map((r) => [r, 0])) as Record<GymMuscleRegion, number>;

  const applyExerciseLoad = (
    exerciseId: string,
    workingSets: number,
    volumeKg: number,
    timestampMs: number,
    avgRir: number | null
  ) => {
    const def = GYM_EXERCISE_MAP[exerciseId];
    if (!def) return;
    const ageMs = Math.max(0, nowMs - timestampMs);
    const ageHours = ageMs / msPerHour;
    const effortFactor = avgRir === null ? 1 : avgRir <= 1 ? 1.2 : avgRir >= 3 ? 0.85 : 1;

    const addMuscle = (region: GymMuscleRegion, weight: number) => {
      if (timestampMs > lastTrainedMs[region]) {
        lastTrainedMs[region] = timestampMs;
      }
      if (ageMs <= sevenDaysMs) {
        weeklySets[region] += workingSets * weight;
        weeklyVol[region] += volumeKg * weight;
      }
      const recHours = GYM_MUSCLE_REGIONS_META[region].recoveryHours;
      if (ageHours < recHours) {
        // Linear-smooth decay proportional to sets & effort
        const decay = 1 - ageHours / recHours;
        const stimulus = Math.min(1, (workingSets * weight * effortFactor) / 6);
        fatigueLoad[region] = Math.min(1, fatigueLoad[region] + stimulus * decay);
      }
    };

    for (const primary of def.primaryMuscles) addMuscle(primary, 1);
    for (const secondary of def.secondaryMuscles) addMuscle(secondary, 0.5);
  };

  for (const session of params.workoutHistory || []) {
    const ts = session.createdAtMs || Date.parse(`${session.dateKey}T12:00:00`) || 0;
    if (!ts || nowMs - ts > fourteenDaysMs) continue;
    for (const item of resolveSessionExerciseEntries(session, splitLookup)) {
      applyExerciseLoad(item.exerciseId, item.workingSets, item.volumeKg, ts, item.avgRir);
    }
  }

  // Include active today drafts so the heatmap updates live mid-workout
  for (const draft of params.workoutSetDrafts || []) {
    const done = (draft.sets || []).filter(
      (s) => s.completed && !s.isWarmup && s.setType !== 'warmup'
    );
    if (done.length === 0) continue;
    const vol = done.reduce((sum, s) => sum + (s.weightKg || 0) * (s.reps || 0), 0);
    const rirs = done
      .map((s) => s.rir)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const avgRir = rirs.length > 0 ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;
    applyExerciseLoad(draft.exerciseId, done.length, vol, draft.updatedAtMs || nowMs, avgRir);
  }

  const byRegion = {} as Record<GymMuscleRegion, GymMuscleRegionStatus>;
  for (const region of ALL_GYM_MUSCLE_REGIONS) {
    const meta = GYM_MUSCLE_REGIONS_META[region];
    const recoveryPercent = Math.round((1 - Math.min(1, fatigueLoad[region])) * 100);
    const recoveryState: MuscleRecoveryState =
      recoveryPercent < 55 ? 'fatigued' : recoveryPercent < 85 ? 'recovering' : 'fresh';
    const lastMs = lastTrainedMs[region];
    const daysSinceLastTrained =
      lastMs > 0 ? Math.floor(Math.max(0, nowMs - lastMs) / (24 * msPerHour)) : null;
    const hoursUntilFresh =
      recoveryPercent >= 95
        ? 0
        : Math.max(1, Math.round(((100 - recoveryPercent) / 100) * meta.recoveryHours));

    byRegion[region] = {
      region,
      labelVi: meta.labelVi,
      weeklySets: Number(weeklySets[region].toFixed(1)),
      weeklyVolumeKg: Math.round(weeklyVol[region]),
      recoveryPercent,
      recoveryState,
      hoursUntilFresh,
      daysSinceLastTrained,
      isUntrained: weeklySets[region] < 1,
    };
  }

  const allStatuses = Object.values(byRegion);
  return {
    byRegion,
    fatiguedRegions: allStatuses
      .filter((item) => item.recoveryPercent < 85)
      .sort((a, b) => a.recoveryPercent - b.recoveryPercent),
    untrainedRegions: allStatuses.filter((item) => item.isUntrained),
    topVolumeRegions: [...allStatuses]
      .filter((item) => item.weeklySets > 0)
      .sort((a, b) => b.weeklySets - a.weeklySets),
  };
}

/**
 * Computes primary & secondary muscles targeted by a list of exercises (for Mini Body Map).
 */
export function computeSessionMuscleHighlights(exerciseIds: string[]): {
  primary: Set<GymMuscleRegion>;
  secondary: Set<GymMuscleRegion>;
} {
  const primary = new Set<GymMuscleRegion>();
  const secondary = new Set<GymMuscleRegion>();
  for (const id of exerciseIds) {
    const ex = GYM_EXERCISE_MAP[id];
    if (!ex) continue;
    for (const m of ex.primaryMuscles) primary.add(m);
    for (const m of ex.secondaryMuscles) {
      if (!primary.has(m)) secondary.add(m);
    }
  }
  return { primary, secondary };
}
