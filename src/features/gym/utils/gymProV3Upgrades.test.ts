import { describe, expect, it } from 'vitest';
import { GYM_EXERCISE_MAP } from '../data/defaultGymCatalog';
import {
  buildWarmupRampSets,
  computePlateBreakdownPerSide,
  computeSmartSetRecommendation,
  formatEffortBadge,
  resolveMaleReadinessStatus,
} from './gymCycleAndProgressionUtils';
import {
  exportGymHistoryToCsv,
  exportGymStateToJson,
  parseGymImportPayload,
} from './gymDataPortability';
import {
  computeMuscleAnalytics,
  computeSessionMuscleHighlights,
} from './gymMuscleAnalytics';
import {
  createDefaultGymPreferences,
  createInitialGymState,
  mergeGymClientAndServerState,
  recomputeStreakFromHistory,
} from './gymStateUtils';

describe('KeyT Gym Pro v3 upgrades — Progression, Muscle Analytics, Portability & Field Sync', () => {
  it('applies real Double Progression rules (hit top reps, miss min reps, RIR 0 caution, and stall deload)', () => {
    const bench = GYM_EXERCISE_MAP.barbell_bench_press;
    const readyStatus = resolveMaleReadinessStatus({ maleEnergyLevel: 4 }, bench);

    // 1. All sets hit top of rep range (12) with RIR 2 -> progress +2.5kg
    const prog = computeSmartSetRecommendation(
      bench,
      {
        exerciseId: bench.id,
        weightKg: 60,
        repsNote: '3x12',
        personalTip: '',
        lastSessionSets: [
          { setNumber: 1, weightKg: 60, reps: 12, rir: 2, completed: true },
          { setNumber: 2, weightKg: 60, reps: 12, rir: 2, completed: true },
          { setNumber: 3, weightKg: 60, reps: 12, rir: 1, completed: true },
        ],
        updatedAtMs: 1000,
      },
      readyStatus,
      'male',
      { goalLabel: '3 hiệp × 8–12 lần', progressionMode: 'double' }
    );
    expect(prog.adjustmentCause).toBe('progression');
    expect(prog.recommendedWeightKg).toBe(62.5);

    // 2. Missed minimum rep target (6 < 8) -> NEVER adds load
    const missed = computeSmartSetRecommendation(
      bench,
      {
        exerciseId: bench.id,
        weightKg: 60,
        repsNote: '3x6',
        personalTip: '',
        lastSessionSets: [
          { setNumber: 1, weightKg: 60, reps: 8, rir: 1, completed: true },
          { setNumber: 2, weightKg: 60, reps: 6, rir: 0, completed: true },
        ],
        updatedAtMs: 1000,
      },
      readyStatus,
      'male',
      { goalLabel: '3 hiệp × 8–12 lần', progressionMode: 'double' }
    );
    expect(missed.adjustmentCause).toBe('repeat');
    expect(missed.recommendedWeightKg).toBe(60);

    // 3. Hit top reps but avg RIR < 1 (failure) -> consolidate first
    const tooHard = computeSmartSetRecommendation(
      bench,
      {
        exerciseId: bench.id,
        weightKg: 60,
        repsNote: '3x12',
        personalTip: '',
        lastSessionSets: [
          { setNumber: 1, weightKg: 60, reps: 12, rir: 0, completed: true },
          { setNumber: 2, weightKg: 60, reps: 12, rir: 0, completed: true },
        ],
        updatedAtMs: 1000,
      },
      readyStatus,
      'male',
      { goalLabel: '3 hiệp × 8–12 lần', progressionMode: 'double' }
    );
    expect(tooHard.adjustmentCause).toBe('repeat');
    expect(tooHard.recommendedWeightKg).toBe(60);

    // 4. Stalled 3 sessions -> tactical -10% deload
    const stalled = computeSmartSetRecommendation(
      bench,
      {
        exerciseId: bench.id,
        weightKg: 60,
        repsNote: '3x10',
        personalTip: '',
        stalledSessionsCount: 3,
        updatedAtMs: 1000,
      },
      readyStatus,
      'male',
      { goalLabel: '3 hiệp × 8–12 lần', progressionMode: 'double' }
    );
    expect(stalled.adjustmentCause).toBe('deload');
    expect(stalled.recommendedWeightKg).toBeLessThan(60);
  });

  it('builds multi-step warm-up ramp sets, custom gym plates, and RIR/RPE badges', () => {
    const squat = GYM_EXERCISE_MAP.barbell_squat;
    expect(buildWarmupRampSets(squat, 20)).toHaveLength(0);
    expect(buildWarmupRampSets(squat, 35)).toHaveLength(1);
    const heavyRamp = buildWarmupRampSets(squat, 80);
    expect(heavyRamp).toHaveLength(2);
    expect(heavyRamp[0].weightKg).toBeLessThan(heavyRamp[1].weightKg);
    expect(heavyRamp[1].weightKg).toBeLessThan(80);

    const customPlates = computePlateBreakdownPerSide(22.5, [15, 5, 2.5]);
    expect(customPlates.achievedKg).toBe(22.5);
    expect(customPlates.summaryVi).toBe('1×15kg + 1×5kg + 1×2.5kg');

    expect(formatEffortBadge(2, 'rir')?.label).toBe('RIR 2');
    expect(formatEffortBadge(2, 'rpe')?.label).toBe('RPE 8');
    expect(formatEffortBadge(2, 'off')).toBeNull();
  });

  it('computes 2D muscle volume, 24-72h recovery decay, untrained regions, and mini body highlights', () => {
    const nowMs = Date.parse('2026-12-07T12:00:00Z');
    const summary = computeMuscleAnalytics({
      nowMs,
      workoutHistory: [
        {
          id: 'wh_recent',
          dateKey: '2026-12-07',
          gender: 'female',
          dayId: 'f_session_1',
          dayTitle: 'Buổi 1: Mông',
          durationMinutes: 45,
          totalVolumeKg: 2400,
          completedExercisesCount: 1,
          caloriesBurned: 240,
          prCount: 0,
          prHighlights: [],
          exercises: [
            {
              exerciseId: 'machine_hip_thrust',
              volumeKg: 2400,
              sets: [
                { setNumber: 1, weightKg: 40, reps: 12, rir: 1, completed: true },
                { setNumber: 2, weightKg: 40, reps: 12, rir: 1, completed: true },
                { setNumber: 3, weightKg: 40, reps: 12, rir: 1, completed: true },
                { setNumber: 4, weightKg: 40, reps: 12, rir: 1, completed: true },
              ],
            },
          ],
          createdAtMs: nowMs - 2 * 60 * 60 * 1000, // 2 hours ago
        },
      ],
    });

    expect(summary.byRegion.glutes.weeklySets).toBe(4);
    expect(summary.byRegion.glutes.recoveryPercent).toBeLessThan(60);
    expect(summary.byRegion.glutes.hoursUntilFresh).toBeGreaterThan(0);
    expect(summary.byRegion.chest.isUntrained).toBe(true);

    const mini = computeSessionMuscleHighlights(['brtw_incline_chest_press']);
    expect(mini.primary.has('chest')).toBe(true);
  });

  it('exports/imports KeyT JSON, Strong CSV, and Hevy CSV cleanly', () => {
    const state = createInitialGymState('2026-12-07');
    const jsonText = exportGymStateToJson(state);
    const jsonPreview = parseGymImportPayload(jsonText, 'male');
    expect(jsonPreview.format).toBe('keyt_json');

    const hevyCsv = [
      'title,start_time,end_time,description,exercise_title,superset_id,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe',
      'Push Day,2026-12-05 09:00:00,2026-12-05 09:50:00,,Barbell Bench Press,,0,warmup,40,10,,,',
      'Push Day,2026-12-05 09:00:00,2026-12-05 09:50:00,,Barbell Bench Press,,1,normal,70,10,,,8',
    ].join('\n');

    const hevyPreview = parseGymImportPayload(hevyCsv, 'male');
    expect(hevyPreview.format).toBe('hevy_csv');
    expect(hevyPreview.sessions).toHaveLength(1);
    expect(hevyPreview.sessions[0].totalVolumeKg).toBe(700);
    expect(hevyPreview.sessions[0].exercises?.[0].sets[1].rir).toBe(2); // RPE 8 -> RIR 2
    expect(hevyPreview.matchedExercisesCount).toBe(1);

    const strongCsv = [
      'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,RPE',
      '2026-12-04 08:00:00,Leg Day,50m,Leg Press,1,100,12,8.5',
    ].join('\n');
    const strongPreview = parseGymImportPayload(strongCsv, 'male');
    expect(strongPreview.format).toBe('strong_csv');
    expect(strongPreview.sessions[0].durationMinutes).toBe(50);

    const exportedCsv = exportGymHistoryToCsv(hevyPreview.sessions);
    expect(exportedCsv.startsWith('\uFEFF')).toBe(true);
    expect(exportedCsv).toContain('Push Day');
  });

  it('preserves deleted workout tombstones and merges sub-documents field-by-field across devices', () => {
    const local = {
      ...createInitialGymState('2026-12-07'),
      syncRevision: 3,
      clientUpdatedAt: 5000,
      deletedWorkoutIds: ['wh_deleted_1'],
      userProfile: {
        ...createInitialGymState('2026-12-07').userProfile,
        weightKg: 72,
        updatedAtMs: 6000, // Newer profile edit on Device A
      },
      gymPreferences: {
        ...createDefaultGymPreferences(),
        effortScale: 'rir' as const,
        updatedAtMs: 1000,
      },
    };

    const remote = {
      activeDayId: 'day1',
      completedExerciseIdsToday: [],
      sessionDateKey: '2026-12-07',
      workoutStreak: 2,
      lastCompletedSessionDate: '2026-12-06',
      customDays: local.customDays,
      exerciseLogs: [],
      workoutHistory: [
        {
          id: 'wh_deleted_1',
          dateKey: '2026-12-05',
          gender: 'male' as const,
          dayId: 'm_session_1',
          dayTitle: 'Should stay deleted',
          durationMinutes: 45,
          totalVolumeKg: 1000,
          completedExercisesCount: 4,
          caloriesBurned: 200,
          prCount: 0,
          prHighlights: [],
          createdAtMs: 2000,
        },
        {
          id: 'wh_kept_2',
          dateKey: '2026-12-06',
          gender: 'male' as const,
          dayId: 'm_session_2',
          dayTitle: 'Kept session',
          durationMinutes: 45,
          totalVolumeKg: 2500,
          completedExercisesCount: 5,
          caloriesBurned: 260,
          prCount: 0,
          prHighlights: [],
          createdAtMs: 3000,
        },
      ],
      userProfile: {
        ...local.userProfile,
        weightKg: 70,
        updatedAtMs: 2000, // Older profile on Device B
      },
      gymPreferences: {
        ...createDefaultGymPreferences(),
        effortScale: 'rpe' as const,
        updatedAtMs: 7000, // Newer prefs edit on Device B
      },
      syncRevision: 4,
      clientUpdatedAt: 7000,
    };

    const merged = mergeGymClientAndServerState(local, remote, '2026-12-07');
    expect(merged.syncRevision).toBe(4);
    expect(merged.workoutHistory?.map((w) => w.id)).toEqual(['wh_kept_2']);
    expect(merged.userProfile.weightKg).toBe(72); // Device A profile preserved
    expect(merged.gymPreferences?.effortScale).toBe('rpe'); // Device B prefs preserved

    const streak = recomputeStreakFromHistory(merged.workoutHistory);
    expect(streak.workoutStreak).toBe(1);
    expect(streak.lastCompletedSessionDate).toBe('2026-12-06');
  });
});
