import {
  DEFAULT_USER_5DAY_SPLIT,
  GYM_EXERCISE_MAP,
  LEGACY_V1_DEFAULT_SPLIT_IDS,
  LEGACY_V2_INTERIM_SPLIT_IDS,
} from '../data/defaultGymCatalog';
import type {
  GymBodyMetricEntry,
  GymClientPersistedState,
  GymCycleTrackingState,
  GymExerciseDefinition,
  GymExerciseUserLog,
  GymFemaleBodyProfile,
  GymGenderMode,
  GymOneRmPoint,
  GymServerProfilePayload,
  GymSplitDayConfig,
  GymUserPreferences,
  GymWorkoutHistoryEntry,
  GymWorkoutSetDraft,
} from '../types/gym';
import { computeEstimated1RM } from './gymCycleAndProgressionUtils';

import { buildDefaultSetsForExercise } from './gymCycleAndProgressionUtils';
import { buildSessionsFromSavedSplitDays, generateGenderWorkoutAndNutritionPlan } from './gymGenderAdvisorUtils';
import { mergeWorkoutSetDrafts } from './gymWorkoutProgress';

export function getTodayLocalDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultFemaleBodyProfile(): GymFemaleBodyProfile {
  return {
    gender: 'female',
    nickname: 'Challenger',
    age: 23,
    heightCm: 160,
    weightKg: 50,
    waistCm: 63,
    hipCm: 92,
    chestCm: 96,
    armCm: 34,
    workoutsPerWeek: 4,
    primaryGoal: 'glute_sculpt',
    maleGoal: 'chest_shoulder_3d',
    experienceLevel: 'beginner',
    avoidHeavyQuads: true,
    protectLowerBackKnee: false,
    shoulderSafe: false,
    maleEnergyLevel: 4,
    waterIntakeMlToday: 0,
    waterDateKey: '',
    personalNotes: '',
    updatedAtMs: 0,
  };
}

export function createDefaultGymPreferences(): GymUserPreferences {
  return {
    effortScale: 'rir',
    progressionMode: 'double',
    scheduleMode: 'rotation',
    barWeightKg: 20,
    availablePlatesKg: [20, 10, 5, 2.5, 1.25],
    restFlashEnabled: true,
    autoWakeLock: false,
    warmupRampEnabled: true,
    updatedAtMs: 0,
  };
}

export function createDefaultCycleTracking(): GymCycleTrackingState {
  return {
    enabled: true,
    lastPeriodStartDate: '',
    cycleLengthDays: 28,
    periodDurationDays: 5,
    manualPhaseOverride: 'auto',
    todayEnergyLevel: 4,
    todaySymptoms: [],
    updatedAtMs: 0,
  };
}

export function cloneDefaultSplitDays(): GymSplitDayConfig[] {
  return DEFAULT_USER_5DAY_SPLIT.map((day) => ({
    ...day,
    exerciseIds: [...day.exerciseIds],
  }));
}

export function createInitialGymState(todayKey = getTodayLocalDateKey()): GymClientPersistedState {
  return {
    activeDayId: DEFAULT_USER_5DAY_SPLIT[0].id,
    activeMaleDayId: 'm_session_1',
    activeFemaleDayId: 'f_session_1',
    completedExerciseIdsToday: [],
    sessionDateKey: todayKey,
    workoutStreak: 0,
    lastCompletedSessionDate: '',
    customDays: cloneDefaultSplitDays(),
    maleCustomDays: [],
    femaleCustomDays: [],
    exerciseLogs: {},
    workoutHistory: [],
    bodyMetricsHistory: [],
    userProfile: {
      ...createDefaultFemaleBodyProfile(),
      waterDateKey: todayKey,
    },
    cycleTracking: createDefaultCycleTracking(),
    exerciseRestrictions: [],
    aiChatHistory: [],
    gymPreferences: createDefaultGymPreferences(),
    deletedWorkoutIds: [],
    syncRevision: 0,
    clientUpdatedAt: 0,
  };
}

export function recomputeStreakFromHistory(
  history: GymWorkoutHistoryEntry[] = []
): { workoutStreak: number; lastCompletedSessionDate: string } {
  const completedDates = Array.from(
    new Set(
      history
        .filter((item) => item && item.status !== 'partial' && item.dateKey)
        .map((item) => item.dateKey)
    )
  ).sort();
  if (completedDates.length === 0) {
    return { workoutStreak: 0, lastCompletedSessionDate: '' };
  }
  let streak = 0;
  let prevDate = '';
  for (const dateKey of completedDates) {
    streak = computeSmartWorkoutStreak(streak, prevDate, dateKey);
    prevDate = dateKey;
  }
  return { workoutStreak: streak, lastCompletedSessionDate: prevDate };
}

export function resolveExercisesForDay(day: GymSplitDayConfig): GymExerciseDefinition[] {
  return day.exerciseIds
    .map((id) => GYM_EXERCISE_MAP[id])
    .filter((item): item is GymExerciseDefinition => Boolean(item));
}

function isSameIdList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((val, idx) => val === b[idx]);
}

/**
 * Smart streak updater:
 * - Same dateKey: preserves current streak (at least 1) without double incrementing
 * - Gap 1..3 days: increments streak + 1 (respects recovery rest days)
 * - Gap > 3 days: starts fresh at 1
 */
export function computeSmartWorkoutStreak(
  prevStreak: number,
  prevDateKey: string,
  nextDateKey: string
): number {
  const current = Math.max(0, Number(prevStreak) || 0);
  if (!nextDateKey) return Math.max(1, current);
  if (!prevDateKey) return Math.max(1, current + 1);
  if (prevDateKey === nextDateKey) return Math.max(1, current);

  const prevMs = Date.parse(`${prevDateKey}T00:00:00Z`);
  const nextMs = Date.parse(`${nextDateKey}T00:00:00Z`);
  if (!Number.isFinite(prevMs) || !Number.isFinite(nextMs)) {
    return current + 1;
  }
  const diffDays = Math.round((nextMs - prevMs) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return Math.max(1, current);
  if (diffDays <= 3) return current + 1;
  return 1;
}

/**
 * Seamlessly upgrades untouched v1 4-exercise default days to the full BRTW/Impulse
 * real-gym machine split while preserving any user-customized days and weight logs.
 */
export function upgradeLegacyDefaultSplitDays(days: GymSplitDayConfig[]): {
  days: GymSplitDayConfig[];
  upgraded: boolean;
} {
  if (!Array.isArray(days) || days.length === 0) {
    return { days: cloneDefaultSplitDays(), upgraded: true };
  }

  let upgraded = false;
  const nextDays = days.map((day) => {
    const legacyV1 = LEGACY_V1_DEFAULT_SPLIT_IDS[day.id];
    const legacyV2 = LEGACY_V2_INTERIM_SPLIT_IDS[day.id];
    const v2Default = DEFAULT_USER_5DAY_SPLIT.find((d) => d.id === day.id);
    const cur = day.exerciseIds || [];
    const matchesOldDefault =
      (legacyV1 && isSameIdList(cur, legacyV1)) ||
      (legacyV2 && isSameIdList(cur, legacyV2));

    if (v2Default && matchesOldDefault) {
      upgraded = true;
      return {
        ...day,
        subtitle: v2Default.subtitle,
        exerciseIds: [...v2Default.exerciseIds],
      };
    }
    return day;
  });

  return { days: nextDays, upgraded };
}

function restoreLegacyWorkoutSets(
  state: GymClientPersistedState,
  todayKey: string,
  userProfile: GymFemaleBodyProfile,
  cycleTracking: GymCycleTrackingState,
): GymWorkoutSetDraft[] | undefined {
  if (state.sessionDateKey !== todayKey) return undefined;
  const loggedToday = Object.values(state.exerciseLogs ?? {}).filter((log) =>
    log.setsCompletedDateKey === todayKey && log.setsDetail?.some((set) => set.completed)
  );
  if (loggedToday.length === 0) return undefined;
  const gender = userProfile.gender === 'male' ? 'male' : 'female';
  if (state.workoutHistory?.some((entry) => entry.gender === gender && entry.dateKey === todayKey)) return undefined;
  const dayId = gender === 'male' ? state.activeMaleDayId : state.activeFemaleDayId;
  if (!dayId) return undefined;

  const fallbackSessions = generateGenderWorkoutAndNutritionPlan({ gender, userProfile, cycleTracking }).sessions;
  const savedDays = gender === 'male' ? state.maleCustomDays : state.femaleCustomDays;
  const session = buildSessionsFromSavedSplitDays({ savedDays, fallbackSessions, gender, userProfile, cycleTracking })
    .find(({ id }) => id === dayId);
  return session?.exercises.flatMap(({ exercise, suggestedSetsReps: goalLabel }) => {
    const log = loggedToday.find(({ exerciseId }) => exerciseId === exercise.id);
    if (!log) return [];
    const defaultSets = buildDefaultSetsForExercise(exercise, log.weightKg,
      log.setsDetail?.some((set) => set.isWarmup) === true, goalLabel);
    const savedSets = log.setsDetail ?? [];
    return [{
      dateKey: todayKey, gender, dayId, exerciseId: exercise.id, goalLabel,
      startingPrKg: log.personalRecordKg ?? log.weightKg,
      sets: [
        ...defaultSets.map((set) => savedSets.find((saved) => saved.setNumber === set.setNumber) ?? set),
        ...savedSets.filter((saved) => saved.completed && !defaultSets.some((set) => set.setNumber === saved.setNumber)),
      ],
      updatedAtMs: log.updatedAtMs,
    }];
  });
}

export function normalizeDailySessionRollover(
  state: GymClientPersistedState,
  todayKey = getTodayLocalDateKey()
): GymClientPersistedState {
  const { days, upgraded } = upgradeLegacyDefaultSplitDays(state.customDays);
  const nextClientTs = upgraded
    ? Math.max((state.clientUpdatedAt || 0) + 1, Date.now())
    : state.clientUpdatedAt;

  const rawProfile = {
    ...createDefaultFemaleBodyProfile(),
    ...(state.userProfile || {}),
  };

  // Reset daily water counter cleanly on calendar rollover
  const safeUserProfile: GymFemaleBodyProfile =
    rawProfile.waterDateKey && rawProfile.waterDateKey !== todayKey
      ? { ...rawProfile, waterIntakeMlToday: 0, waterDateKey: todayKey }
      : { ...rawProfile, waterDateKey: rawProfile.waterDateKey || todayKey };

  const safeCycleTracking: GymCycleTrackingState = {
    ...createDefaultCycleTracking(),
    ...(state.cycleTracking || {}),
  };
  const safeRestrictions = Array.isArray(state.exerciseRestrictions)
    ? state.exerciseRestrictions
    : [];
  const safeChatHistory = Array.isArray(state.aiChatHistory)
    ? state.aiChatHistory
    : [];
  const safeMaleDays = Array.isArray(state.maleCustomDays) ? state.maleCustomDays : [];
  const safeFemaleDays = Array.isArray(state.femaleCustomDays) ? state.femaleCustomDays : [];
  const safeWorkoutHistory = Array.isArray(state.workoutHistory) ? state.workoutHistory : [];
  const safeBodyMetrics = Array.isArray(state.bodyMetricsHistory) ? state.bodyMetricsHistory : [];
  const safePreferences: GymUserPreferences = {
    ...createDefaultGymPreferences(),
    ...(state.gymPreferences || {}),
  };
  const safeDeletedIds = Array.isArray(state.deletedWorkoutIds) ? state.deletedWorkoutIds : [];

  if (!state.sessionDateKey || state.sessionDateKey === todayKey) {
    return {
      ...state,
      activeMaleDayId: state.activeMaleDayId || 'm_session_1',
      activeFemaleDayId: state.activeFemaleDayId || 'f_session_1',
      sessionDateKey: todayKey,
      customDays: days,
      maleCustomDays: safeMaleDays,
      femaleCustomDays: safeFemaleDays,
      workoutHistory: safeWorkoutHistory,
      workoutSetDrafts: state.workoutSetDrafts
        ? mergeWorkoutSetDrafts(state.workoutSetDrafts, [], safeWorkoutHistory, todayKey)
        : restoreLegacyWorkoutSets(state, todayKey, safeUserProfile, safeCycleTracking),
      bodyMetricsHistory: safeBodyMetrics,
      userProfile: safeUserProfile,
      cycleTracking: safeCycleTracking,
      exerciseRestrictions: safeRestrictions,
      aiChatHistory: safeChatHistory,
      gymPreferences: safePreferences,
      deletedWorkoutIds: safeDeletedIds,
      syncRevision: state.syncRevision ?? 0,
      clientUpdatedAt: nextClientTs,
    };
  }

  // If user already checked off at least 1 exercise on a previous calendar day, auto-advance to next day!
  const hadProgressYesterday = state.completedExerciseIdsToday.length > 0;

  const currentIdx = Math.max(
    0,
    days.findIndex((d) => d.id === state.activeDayId)
  );
  const nextIdx = hadProgressYesterday ? (currentIdx + 1) % days.length : currentIdx;

  // Reset per-exercise `setsCompletedToday` on calendar rollover while preserving weights & PRs
  const rolledLogs: Record<string, GymExerciseUserLog> = {};
  for (const [exId, log] of Object.entries(state.exerciseLogs || {})) {
    rolledLogs[exId] = {
      ...log,
      setsCompletedToday: [],
      setsDetail: Array.isArray(log.setsDetail)
        ? log.setsDetail.map((s) => ({ ...s, completed: false }))
        : undefined,
    };
  }

  return {
    ...state,
    activeDayId: days[nextIdx]?.id || days[0].id,
    activeMaleDayId: state.activeMaleDayId || 'm_session_1',
    activeFemaleDayId: state.activeFemaleDayId || 'f_session_1',
    completedExerciseIdsToday: [],
    sessionDateKey: todayKey,
    customDays: days,
    maleCustomDays: safeMaleDays,
    femaleCustomDays: safeFemaleDays,
    exerciseLogs: rolledLogs,
    workoutHistory: safeWorkoutHistory,
    workoutSetDrafts: [],
    bodyMetricsHistory: safeBodyMetrics,
    userProfile: safeUserProfile,
    cycleTracking: safeCycleTracking,
    exerciseRestrictions: safeRestrictions,
    aiChatHistory: safeChatHistory,
    gymPreferences: safePreferences,
    deletedWorkoutIds: safeDeletedIds,
    syncRevision: state.syncRevision ?? 0,
    clientUpdatedAt: nextClientTs,
  };
}

export function advanceToNextGymSplitDay(
  state: GymClientPersistedState,
  nowMs = Date.now(),
  todayKey = getTodayLocalDateKey()
): GymClientPersistedState {
  const days = state.customDays.length > 0 ? state.customDays : cloneDefaultSplitDays();
  const idx = Math.max(
    0,
    days.findIndex((d) => d.id === state.activeDayId)
  );
  const nextDay = days[(idx + 1) % days.length] || days[0];
  const nextStreak = computeSmartWorkoutStreak(
    state.workoutStreak,
    state.lastCompletedSessionDate,
    todayKey
  );

  return {
    ...state,
    activeDayId: nextDay.id,
    completedExerciseIdsToday: [],
    sessionDateKey: todayKey,
    workoutStreak: nextStreak,
    lastCompletedSessionDate: todayKey,
    clientUpdatedAt: nowMs,
  };
}

export function serializeGymStateForServer(
  state: GymClientPersistedState
): Omit<GymServerProfilePayload, 'updatedAt'> {
  return {
    activeDayId: state.activeDayId,
    activeMaleDayId: state.activeMaleDayId || 'm_session_1',
    activeFemaleDayId: state.activeFemaleDayId || 'f_session_1',
    completedExerciseIdsToday: state.completedExerciseIdsToday,
    sessionDateKey: state.sessionDateKey,
    workoutStreak: state.workoutStreak,
    lastCompletedSessionDate: state.lastCompletedSessionDate,
    customDays: state.customDays,
    maleCustomDays: state.maleCustomDays || [],
    femaleCustomDays: state.femaleCustomDays || [],
    exerciseLogs: Object.values(state.exerciseLogs),
    workoutHistory: state.workoutHistory || [],
    workoutSetDrafts: state.workoutSetDrafts,
    bodyMetricsHistory: state.bodyMetricsHistory || [],
    userProfile: state.userProfile,
    cycleTracking: state.cycleTracking,
    exerciseRestrictions: state.exerciseRestrictions,
    aiChatHistory: state.aiChatHistory,
    gymPreferences: state.gymPreferences ?? createDefaultGymPreferences(),
    deletedWorkoutIds: state.deletedWorkoutIds ?? [],
    expectedRevision: state.syncRevision && state.syncRevision > 0 ? state.syncRevision : undefined,
    clientUpdatedAt: state.clientUpdatedAt || Date.now(),
  };
}

function mergeOneRmHistories(a: GymOneRmPoint[] = [], b: GymOneRmPoint[] = []): GymOneRmPoint[] {
  const byDate = new Map<string, GymOneRmPoint>();
  for (const pt of [...a, ...b]) {
    if (!pt?.dateKey || !pt.est1RM) continue;
    const prev = byDate.get(pt.dateKey);
    if (!prev || pt.est1RM >= prev.est1RM) {
      byDate.set(pt.dateKey, pt);
    }
  }
  return Array.from(byDate.values())
    .sort((x, y) => x.dateKey.localeCompare(y.dateKey))
    .slice(-20);
}

function mergeWorkoutHistoryLists(
  a: GymWorkoutHistoryEntry[] = [],
  b: GymWorkoutHistoryEntry[] = [],
  deletedIds: string[] = []
): GymWorkoutHistoryEntry[] {
  const deletedSet = new Set(deletedIds);
  const map = new Map<string, GymWorkoutHistoryEntry>();
  for (const item of [...a, ...b]) {
    if (!item?.id || deletedSet.has(item.id)) continue;
    const prev = map.get(item.id);
    const itemStamp = item.updatedAtMs || item.createdAtMs || 0;
    const prevStamp = prev ? (prev.updatedAtMs || prev.createdAtMs || 0) : -1;
    if (!prev || itemStamp >= prevStamp) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values())
    .sort((x, y) => (y.createdAtMs || 0) - (x.createdAtMs || 0))
    .slice(0, 90);
}

function mergeBodyMetricLists(
  a: GymBodyMetricEntry[] = [],
  b: GymBodyMetricEntry[] = []
): GymBodyMetricEntry[] {
  const map = new Map<string, GymBodyMetricEntry>();
  for (const item of [...a, ...b]) {
    if (!item?.dateKey) continue;
    const gender: GymGenderMode = item.gender === 'male' ? 'male' : 'female';
    const key = `${item.dateKey}_${gender}`;
    const prev = map.get(key);
    if (!prev || (item.createdAtMs || 0) >= (prev.createdAtMs || 0)) {
      map.set(key, { ...item, gender });
    }
  }
  return Array.from(map.values())
    .sort((x, y) => x.dateKey.localeCompare(y.dateKey))
    .slice(-24);
}

/**
 * Merges LocalStorage state with MongoDB profile using per-exercise `updatedAtMs`,
 * preserving lifetime PRs, workoutHistory, bodyMetricsHistory, and gender splits.
 */
export function mergeGymClientAndServerState(
  local: GymClientPersistedState,
  remote: GymServerProfilePayload | null,
  todayKey = getTodayLocalDateKey()
): GymClientPersistedState {
  if (!remote) return normalizeDailySessionRollover(local, todayKey);

  const mergedLogs: Record<string, GymExerciseUserLog> = { ...local.exerciseLogs };

  for (const item of remote.exerciseLogs || []) {
    if (!item?.exerciseId) continue;
    const localLog = mergedLogs[item.exerciseId];
    const usesWorkoutSets = localLog?.usesWorkoutSets || item.usesWorkoutSets;
    const bestPr = Math.max(
      localLog?.personalRecordKg || 0,
      localLog?.usesWorkoutSets ? 0 : localLog?.weightKg || 0,
      item.personalRecordKg || 0,
      item.usesWorkoutSets ? 0 : item.weightKg || 0
    );
    const best1RM = Math.max(
      localLog?.estimated1RM || 0,
      item.estimated1RM || 0,
      computeEstimated1RM(bestPr, 10)
    );

    const mergedOneRm = mergeOneRmHistories(localLog?.oneRmHistory, item.oneRmHistory);

    if (!localLog || (item.updatedAtMs || 0) > (localLog.updatedAtMs || 0)) {
      mergedLogs[item.exerciseId] = {
        exerciseId: item.exerciseId,
        weightKg: item.weightKg ?? 0,
        repsNote: item.repsNote ?? '',
        personalTip: item.personalTip ?? '',
        seatPinNote: item.seatPinNote || localLog?.seatPinNote || '',
        personalRecordKg: bestPr,
        usesWorkoutSets,
        estimated1RM: best1RM,
        setsCompletedToday: item.setsCompletedToday || [],
        setsCompletedDateKey: item.setsCompletedDateKey || '',
        setsDetail: item.setsDetail || localLog?.setsDetail,
        lastSessionSets:
          item.lastSessionSets && item.lastSessionSets.length > 0
            ? item.lastSessionSets
            : localLog?.lastSessionSets,
        stalledSessionsCount: item.stalledSessionsCount ?? localLog?.stalledSessionsCount ?? 0,
        oneRmHistory: mergedOneRm,
        updatedAtMs: item.updatedAtMs ?? 0,
      };
    } else if (localLog) {
      mergedLogs[item.exerciseId] = {
        ...localLog,
        personalRecordKg: bestPr,
        usesWorkoutSets,
        estimated1RM: best1RM,
        oneRmHistory: mergedOneRm,
      };
    }
  }

  const mergedDeletedIds = Array.from(
    new Set([...(local.deletedWorkoutIds || []), ...(remote.deletedWorkoutIds || [])])
  ).slice(-90);
  const mergedHistory = mergeWorkoutHistoryLists(
    local.workoutHistory || [],
    remote.workoutHistory || [],
    mergedDeletedIds
  );
  const mergedMetrics = mergeBodyMetricLists(
    local.bodyMetricsHistory || [],
    remote.bodyMetricsHistory || []
  );

  // Per-subdocument field-level timestamp merge (prevents device A profile edit overwriting device B cycle/prefs edit)
  const localProfileTs = local.userProfile?.updatedAtMs || 0;
  const remoteProfileTs = remote.userProfile?.updatedAtMs || 0;
  const mergedUserProfile: GymFemaleBodyProfile =
    remote.userProfile && remoteProfileTs > localProfileTs
      ? { ...createDefaultFemaleBodyProfile(), ...local.userProfile, ...remote.userProfile }
      : { ...createDefaultFemaleBodyProfile(), ...(remote.userProfile || {}), ...local.userProfile };

  const localCycleTs = local.cycleTracking?.updatedAtMs || 0;
  const remoteCycleTs = remote.cycleTracking?.updatedAtMs || 0;
  const mergedCycleTracking: GymCycleTrackingState =
    remote.cycleTracking && remoteCycleTs > localCycleTs
      ? { ...createDefaultCycleTracking(), ...local.cycleTracking, ...remote.cycleTracking }
      : { ...createDefaultCycleTracking(), ...(remote.cycleTracking || {}), ...local.cycleTracking };

  const localPrefsTs = local.gymPreferences?.updatedAtMs || 0;
  const remotePrefsTs = remote.gymPreferences?.updatedAtMs || 0;
  const mergedPreferences: GymUserPreferences =
    remote.gymPreferences && remotePrefsTs > localPrefsTs
      ? { ...createDefaultGymPreferences(), ...local.gymPreferences, ...remote.gymPreferences }
      : { ...createDefaultGymPreferences(), ...(remote.gymPreferences || {}), ...(local.gymPreferences || {}) };

  const nextRevision = Math.max(local.syncRevision || 0, remote.syncRevision || 0);

  const remoteIsNewer = (remote.clientUpdatedAt || 0) > (local.clientUpdatedAt || 0);
  const winnerBase: GymClientPersistedState = remoteIsNewer
    ? {
        activeDayId: remote.activeDayId || local.activeDayId,
        activeMaleDayId: remote.activeMaleDayId || local.activeMaleDayId || 'm_session_1',
        activeFemaleDayId:
          remote.activeFemaleDayId || local.activeFemaleDayId || 'f_session_1',
        completedExerciseIdsToday: remote.completedExerciseIdsToday || [],
        sessionDateKey: remote.sessionDateKey || todayKey,
        workoutStreak: Math.max(local.workoutStreak, remote.workoutStreak || 0),
        lastCompletedSessionDate:
          remote.lastCompletedSessionDate || local.lastCompletedSessionDate,
        customDays:
          Array.isArray(remote.customDays) && remote.customDays.length > 0
            ? remote.customDays
            : local.customDays,
        maleCustomDays:
          Array.isArray(remote.maleCustomDays) && remote.maleCustomDays.length > 0
            ? remote.maleCustomDays
            : local.maleCustomDays || [],
        femaleCustomDays:
          Array.isArray(remote.femaleCustomDays) && remote.femaleCustomDays.length > 0
            ? remote.femaleCustomDays
            : local.femaleCustomDays || [],
        exerciseLogs: mergedLogs,
        workoutHistory: mergedHistory,
        bodyMetricsHistory: mergedMetrics,
        userProfile: mergedUserProfile,
        cycleTracking: mergedCycleTracking,
        gymPreferences: mergedPreferences,
        deletedWorkoutIds: mergedDeletedIds,
        syncRevision: nextRevision,
        exerciseRestrictions:
          Array.isArray(remote.exerciseRestrictions) &&
          remote.exerciseRestrictions.length > 0
            ? remote.exerciseRestrictions
            : local.exerciseRestrictions,
        aiChatHistory:
          Array.isArray(remote.aiChatHistory) && remote.aiChatHistory.length > 0
            ? remote.aiChatHistory
            : local.aiChatHistory,
        clientUpdatedAt: remote.clientUpdatedAt || local.clientUpdatedAt,
      }
    : {
        ...local,
        workoutStreak: Math.max(local.workoutStreak, remote.workoutStreak || 0),
        maleCustomDays:
          local.maleCustomDays && local.maleCustomDays.length > 0
            ? local.maleCustomDays
            : remote.maleCustomDays || [],
        femaleCustomDays:
          local.femaleCustomDays && local.femaleCustomDays.length > 0
            ? local.femaleCustomDays
            : remote.femaleCustomDays || [],
        exerciseLogs: mergedLogs,
        workoutHistory: mergedHistory,
        bodyMetricsHistory: mergedMetrics,
        userProfile: mergedUserProfile,
        cycleTracking: mergedCycleTracking,
        gymPreferences: mergedPreferences,
        deletedWorkoutIds: mergedDeletedIds,
        syncRevision: nextRevision,
      };

  return normalizeDailySessionRollover({
    ...winnerBase,
    workoutSetDrafts: local.workoutSetDrafts || remote.workoutSetDrafts
      ? mergeWorkoutSetDrafts(local.workoutSetDrafts, remote.workoutSetDrafts, mergedHistory, todayKey)
      : undefined,
  }, todayKey);
}
