import { useCallback, useEffect, useRef, useState } from 'react';
import { gymSyncService } from '../services/gymSyncService';
import type {
  GymAiChatMessage,
  GymBodyMetricEntry,
  GymClientPersistedState,
  GymCycleTrackingState,
  GymExerciseUserLog,
  GymFemaleBodyProfile,
  GymGenderMode,
  GymRestrictionKind,
  GymSessionExerciseRecord,
  GymSetDetailItem,
  GymSplitDayConfig,
  GymUserPreferences,
  GymWorkoutHistoryEntry,
  GymWorkoutSummary,
} from '../types/gym';
import { GYM_EXERCISE_MAP } from '../data/defaultGymCatalog';
import { sharesGymStation } from '../utils/gymExerciseSubstitutionUtils';
import { mergeWorkoutSetDrafts, selectWorkoutSetDrafts } from '../utils/gymWorkoutProgress';
import { computeEstimated1RM } from '../utils/gymCycleAndProgressionUtils';
import type { GymImportPreviewResult } from '../utils/gymDataPortability';
import {
  advanceToNextGymSplitDay,
  cloneDefaultSplitDays,
  computeSmartWorkoutStreak,
  createDefaultGymPreferences,
  createInitialGymState,
  getTodayLocalDateKey,
  mergeGymClientAndServerState,
  normalizeDailySessionRollover,
  recomputeStreakFromHistory,
  serializeGymStateForServer,
} from '../utils/gymStateUtils';

const STORAGE_KEY = 'keyt_gym_coach_state_v1';

export type GymCloudSyncStatus = 'local-only' | 'syncing' | 'synced' | 'offline-saved';

function readPersistedLocalState(): GymClientPersistedState {
  const todayKey = getTodayLocalDateKey();
  if (typeof window === 'undefined') {
    return createInitialGymState(todayKey);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGymState(todayKey);
    const parsed = JSON.parse(raw) as GymClientPersistedState;
    return normalizeDailySessionRollover(parsed, todayKey);
  } catch {
    return createInitialGymState(todayKey);
  }
}

function writePersistedLocalState(next: GymClientPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    console.warn('⚠️ [GymCoach] Failed to write localStorage:', err);
  }
}

export function useGymCoachState(token: string | null) {
  const [state, setState] = useState<GymClientPersistedState>(readPersistedLocalState);
  const [cloudStatus, setCloudStatus] = useState<Exclude<GymCloudSyncStatus, 'local-only'>>(
    'syncing'
  );
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  const debounceRef = useRef<number | null>(null);
  const hydratedTokenRef = useRef<string | null>(null);
  const latestStateRef = useRef<GymClientPersistedState>(state);

  const pushToCloudWithConflictRetry = useCallback(
    async (authToken: string, stateToPush: GymClientPersistedState) => {
      const result = await gymSyncService.saveProfile(
        authToken,
        serializeGymStateForServer(stateToPush)
      );

      if (result.conflict) {
        // Multi-device 409 Conflict Retry: field-by-field merge with latest server doc & retry once
        const merged = mergeGymClientAndServerState(
          latestStateRef.current,
          result.serverProfile,
          getTodayLocalDateKey()
        );
        const bumped: GymClientPersistedState = {
          ...merged,
          syncRevision: result.serverProfile.syncRevision ?? merged.syncRevision,
          clientUpdatedAt: Math.max(Date.now(), (merged.clientUpdatedAt || 0) + 1),
        };
        latestStateRef.current = bumped;
        writePersistedLocalState(bumped);
        setState(bumped);

        const retryResult = await gymSyncService.saveProfile(
          authToken,
          serializeGymStateForServer(bumped)
        );
        if (!retryResult.conflict && retryResult.data?.syncRevision) {
          const syncedState = {
            ...latestStateRef.current,
            syncRevision: retryResult.data.syncRevision,
          };
          latestStateRef.current = syncedState;
          writePersistedLocalState(syncedState);
          setState(syncedState);
        }
        return;
      }

      if (result.data?.syncRevision && result.data.syncRevision !== latestStateRef.current.syncRevision) {
        const syncedState = {
          ...latestStateRef.current,
          syncRevision: result.data.syncRevision,
        };
        latestStateRef.current = syncedState;
        writePersistedLocalState(syncedState);
        setState(syncedState);
      }
    },
    []
  );

  const scheduleCloudSave = useCallback(
    (_nextState?: GymClientPersistedState) => {
      if (!token) return;
      if (_nextState) {
        latestStateRef.current = _nextState;
      }
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setCloudStatus('offline-saved');
        return;
      }
      setCloudStatus('syncing');
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      debounceRef.current = window.setTimeout(async () => {
        try {
          await pushToCloudWithConflictRetry(token, latestStateRef.current);
          setCloudStatus('synced');
        } catch (err) {
          console.warn('⚠️ [GymCoach] Cloud sync deferred (kept in localStorage):', err);
          setCloudStatus('offline-saved');
        }
      }, 1000);
    },
    [token, pushToCloudWithConflictRetry]
  );

  const retryCloudSync = useCallback(() => {
    if (!token) return;
    scheduleCloudSave(latestStateRef.current);
  }, [token, scheduleCloudSave]);

  // Network online/offline listeners: never lose edits offline, auto-flush on reconnect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      setIsOnline(true);
      if (token) {
        scheduleCloudSave(latestStateRef.current);
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      if (token) setCloudStatus('offline-saved');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [token, scheduleCloudSave]);

  // Initial pull & merge when user logs in
  useEffect(() => {
    if (!token) {
      hydratedTokenRef.current = null;
      return;
    }
    if (hydratedTokenRef.current === token) return;
    hydratedTokenRef.current = token;

    let cancelled = false;

    gymSyncService
      .fetchProfile(token)
      .then(async (remote) => {
        if (cancelled) return;
        const merged = mergeGymClientAndServerState(
          latestStateRef.current,
          remote,
          getTodayLocalDateKey()
        );
        latestStateRef.current = merged;
        writePersistedLocalState(merged);
        setState(merged);

        if (!remote || (merged.clientUpdatedAt || 0) > (remote.clientUpdatedAt || 0)) {
          await pushToCloudWithConflictRetry(token, merged);
        }
        if (!cancelled) setCloudStatus('synced');
      })
      .catch((err) => {
        console.warn('⚠️ [GymCoach] Initial cloud fetch failed, using offline state:', err);
        if (!cancelled) setCloudStatus('offline-saved');
      });

    return () => {
      cancelled = true;
    };
  }, [token, pushToCloudWithConflictRetry]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const commitUpdate = useCallback(
    (updater: (prev: GymClientPersistedState) => GymClientPersistedState) => {
      const prev = latestStateRef.current;
      const updated = updater(prev);
      if (updated === prev) return false;
      const next = { ...updated, clientUpdatedAt: Math.max(updated.clientUpdatedAt || 0, (prev.clientUpdatedAt || 0) + 1) };
      latestStateRef.current = next;
      writePersistedLocalState(next);
      setState(next);
      scheduleCloudSave(next);
      return true;
    },
    [scheduleCloudSave]
  );

  const selectDay = useCallback(
    (dayId: string, gender?: GymGenderMode) => {
      commitUpdate((prev) => ({
        ...prev,
        activeDayId: dayId,
        activeMaleDayId: gender === 'male' ? dayId : prev.activeMaleDayId,
        activeFemaleDayId: gender === 'female' ? dayId : prev.activeFemaleDayId,
        clientUpdatedAt: Date.now(),
      }));
    },
    [commitUpdate]
  );

  const toggleExerciseDone = useCallback(
    (exerciseId: string) => {
      commitUpdate((prev) => {
        const exists = prev.completedExerciseIdsToday.includes(exerciseId);
        const nextCompleted = exists
          ? prev.completedExerciseIdsToday.filter((id) => id !== exerciseId)
          : [...prev.completedExerciseIdsToday, exerciseId];
        return {
          ...prev,
          completedExerciseIdsToday: nextCompleted,
          sessionDateKey: getTodayLocalDateKey(),
          clientUpdatedAt: Date.now(),
        };
      });
    },
    [commitUpdate]
  );

  const completeDayAndAdvance = useCallback(() => {
    commitUpdate((prev) => advanceToNextGymSplitDay(prev, Date.now(), getTodayLocalDateKey()));
  }, [commitUpdate]);

  const saveExerciseLog = useCallback(
    (
      exerciseId: string,
      weightKg: number,
      repsNote: string,
      personalTip: string,
      extra?: {
        seatPinNote?: string;
        setsDetail?: GymSetDetailItem[];
        setsCompletedToday?: number[];
        autoMarkCompleted?: boolean;
        workout?: { gender: GymGenderMode; dayId: string; goalLabel: string };
      }
    ) => {
      const now = Date.now();
      const todayKey = getTodayLocalDateKey();
      commitUpdate((prev) => {
        const prevLog: GymExerciseUserLog | undefined = prev.exerciseLogs[exerciseId];
        const cleanWeight = Math.max(0, Number(weightKg) || 0);
        const workout = extra?.workout;
        const nextSetsDetail = extra?.setsDetail ?? prevLog?.setsDetail;
        const updatedAtMs = Math.max(now, (prev.clientUpdatedAt || 0) + 1);
        const workoutSetDrafts = workout && extra.setsDetail
          ? mergeWorkoutSetDrafts(prev.workoutSetDrafts, [{
              dateKey: todayKey,
              gender: workout.gender,
              dayId: workout.dayId,
              exerciseId,
              goalLabel: workout.goalLabel,
              sets: extra.setsDetail,
              startingPrKg: selectWorkoutSetDrafts(prev.workoutSetDrafts, todayKey, workout.gender, workout.dayId)
                .find((draft) => draft.exerciseId === exerciseId)?.startingPrKg ?? prevLog?.personalRecordKg ?? 0,
              updatedAtMs,
            }], prev.workoutHistory ?? [], todayKey)
          : prev.workoutSetDrafts;
        const nextCompletedSets =
          extra?.setsCompletedToday ??
          (nextSetsDetail
            ? nextSetsDetail.filter((s) => s.completed && !s.isWarmup).map((s) => s.setNumber)
            : prevLog?.setsCompletedToday || []);

        let maxSetW = 0;
        let maxSet1RM = 0;
        if (nextSetsDetail) {
          for (const s of nextSetsDetail) {
            if (s.completed && !s.isWarmup && s.weightKg > 0) {
              if (s.weightKg > maxSetW) maxSetW = s.weightKg;
              const e1 = computeEstimated1RM(s.weightKg, s.reps || 10);
              if (e1 > maxSet1RM) maxSet1RM = e1;
            }
          }
        }

        const personalRecordKg = Math.max(
          prevLog?.personalRecordKg || 0,
          workout ? 0 : Math.max(prevLog?.weightKg || 0, cleanWeight),
          maxSetW
        );
        const estimated1RM = Math.max(
          prevLog?.estimated1RM || 0,
          workout ? 0 : computeEstimated1RM(cleanWeight, 10),
          maxSet1RM
        );

        const nextCompletedExIds =
          !workout && extra?.autoMarkCompleted && !prev.completedExerciseIdsToday.includes(exerciseId)
            ? [...prev.completedExerciseIdsToday, exerciseId]
            : prev.completedExerciseIdsToday;

        return {
          ...prev,
          completedExerciseIdsToday: nextCompletedExIds,
          sessionDateKey: todayKey,
          clientUpdatedAt: updatedAtMs,
          workoutSetDrafts,
          exerciseLogs: {
            ...prev.exerciseLogs,
            [exerciseId]: {
              exerciseId,
              weightKg: cleanWeight,
              repsNote: repsNote.trim().slice(0, 60),
              personalTip: personalTip.trim().slice(0, 200),
              seatPinNote: (extra?.seatPinNote ?? prevLog?.seatPinNote ?? '').trim().slice(0, 120),
              personalRecordKg,
              usesWorkoutSets: workout ? true : prevLog?.usesWorkoutSets,
              estimated1RM,
              setsCompletedToday: workout ? [] : nextCompletedSets,
              setsCompletedDateKey: todayKey,
              setsDetail: workout ? [] : nextSetsDetail,
              updatedAtMs,
            },
          },
        };
      });
    },
    [commitUpdate]
  );

  const saveCustomSplitDays = useCallback(
    (nextDays: GymSplitDayConfig[], gender?: GymGenderMode) => {
      const safeDays = nextDays.length > 0 ? nextDays : cloneDefaultSplitDays();
      commitUpdate((prev) => {
        if (gender === 'male') {
          const validMale = safeDays.some((d) => d.id === prev.activeMaleDayId);
          return {
            ...prev,
            activeMaleDayId: validMale ? prev.activeMaleDayId : safeDays[0].id,
            maleCustomDays: safeDays,
            clientUpdatedAt: Date.now(),
          };
        }
        if (gender === 'female') {
          const validFemale = safeDays.some((d) => d.id === prev.activeFemaleDayId);
          return {
            ...prev,
            activeFemaleDayId: validFemale ? prev.activeFemaleDayId : safeDays[0].id,
            femaleCustomDays: safeDays,
            clientUpdatedAt: Date.now(),
          };
        }
        const stillValidActive = safeDays.some((d) => d.id === prev.activeDayId);
        return {
          ...prev,
          activeDayId: stillValidActive ? prev.activeDayId : safeDays[0].id,
          customDays: safeDays,
          clientUpdatedAt: Date.now(),
        };
      });
    },
    [commitUpdate]
  );

  const saveUserProfile = useCallback(
    (patch: Partial<GymFemaleBodyProfile>, alsoRecordBodyMetrics = false) => {
      const now = Date.now();
      const todayKey = getTodayLocalDateKey();
      commitUpdate((prev) => {
        const mergedProfile: GymFemaleBodyProfile = {
          ...prev.userProfile,
          ...patch,
          updatedAtMs: now,
        };

        let nextMetrics = prev.bodyMetricsHistory || [];
        if (alsoRecordBodyMetrics) {
          const gender: GymGenderMode =
            mergedProfile.gender === 'male' ? 'male' : 'female';
          const entry: GymBodyMetricEntry = {
            dateKey: todayKey,
            gender,
            weightKg: mergedProfile.weightKg || 50,
            waistCm: mergedProfile.waistCm || 63,
            hipCm: mergedProfile.hipCm || 92,
            chestCm: mergedProfile.chestCm || 96,
            armCm: mergedProfile.armCm || 34,
            createdAtMs: now,
          };
          const filtered = nextMetrics.filter(
            (m) => !(m.dateKey === todayKey && m.gender === gender)
          );
          nextMetrics = [...filtered, entry]
            .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
            .slice(-24);
        }

        return {
          ...prev,
          clientUpdatedAt: now,
          userProfile: mergedProfile,
          bodyMetricsHistory: nextMetrics,
        };
      });
    },
    [commitUpdate]
  );

  const addWaterIntakeMl = useCallback(
    (deltaMl: number) => {
      const now = Date.now();
      const todayKey = getTodayLocalDateKey();
      commitUpdate((prev) => {
        const baseMl =
          prev.userProfile.waterDateKey === todayKey
            ? prev.userProfile.waterIntakeMlToday || 0
            : 0;
        const nextMl = Math.max(0, Math.min(8000, baseMl + deltaMl));
        return {
          ...prev,
          clientUpdatedAt: now,
          userProfile: {
            ...prev.userProfile,
            waterIntakeMlToday: nextMl,
            waterDateKey: todayKey,
            updatedAtMs: now,
          },
        };
      });
    },
    [commitUpdate]
  );

  const saveCycleTracking = useCallback(
    (patch: Partial<GymCycleTrackingState>) => {
      const now = Date.now();
      commitUpdate((prev) => ({
        ...prev,
        clientUpdatedAt: now,
        cycleTracking: {
          ...prev.cycleTracking,
          ...patch,
          updatedAtMs: now,
        },
      }));
    },
    [commitUpdate]
  );

  const replaceExerciseInActiveDay = useCallback(
    (
      oldExerciseId: string,
      newExerciseId: string,
      options?: {
        gender?: GymGenderMode;
        dayId?: string;
        fallbackDays?: GymSplitDayConfig[];
      }
    ) => {
      return commitUpdate((prev) => {
        const source = GYM_EXERCISE_MAP[oldExerciseId];
        const replacement = GYM_EXERCISE_MAP[newExerciseId];
        if (!source || !replacement || oldExerciseId === newExerciseId) return prev;
        if (prev.exerciseRestrictions.some(({ exerciseId, kind }) =>
          (kind === 'busy' && (exerciseId === newExerciseId ||
            (GYM_EXERCISE_MAP[exerciseId] && sharesGymStation(GYM_EXERCISE_MAP[exerciseId], replacement)))) ||
          (kind === 'injury' && exerciseId === newExerciseId))) return prev;

        const gender = options?.gender;
        const key = gender === 'male' ? 'maleCustomDays' : gender === 'female' ? 'femaleCustomDays' : 'customDays';
        const dayId = options?.dayId ||
          (gender === 'male' ? prev.activeMaleDayId : gender === 'female' ? prev.activeFemaleDayId : prev.activeDayId);
        const days = prev[key]?.length ? prev[key] : options?.fallbackDays;
        const target = days?.find((day) => day.id === dayId);
        if (!target || !target.exerciseIds.includes(oldExerciseId) || target.exerciseIds.includes(newExerciseId)) return prev;
        if (prev.workoutSetDrafts?.some((draft) =>
          draft.dateKey === getTodayLocalDateKey() && draft.gender === gender && draft.dayId === dayId &&
          draft.exerciseId === oldExerciseId && draft.sets.some((set) => set.completed))) return prev;

        const exerciseIds = target.exerciseIds.map((id) => id === oldExerciseId ? newExerciseId : id);
        return {
          ...prev,
          clientUpdatedAt: Math.max(Date.now(), (prev.clientUpdatedAt || 0) + 1),
          [key]: days?.map((day) => day === target ? { ...day, exerciseIds } : day),
        };
      });
    },
    [commitUpdate]
  );

  const completeGenderWorkoutSession = useCallback(
    (params: GymWorkoutSummary & { gender: GymGenderMode }): GymWorkoutHistoryEntry | null => {
      const prev = latestStateRef.current;
      const todayKey = getTodayLocalDateKey();
      const drafts = selectWorkoutSetDrafts(prev.workoutSetDrafts, todayKey, params.gender, params.dayId);
      if (!drafts.some((draft) => draft.sets.some((set) => set.completed && !set.isWarmup))) return null;
      const now = Math.max(Date.now(), (prev.clientUpdatedAt || 0) + 1);
      const isComplete = params.status === 'completed';
      const nextDayId = isComplete ? params.nextDayId : params.dayId;
      const sessionExercisesSnapshot: GymSessionExerciseRecord[] =
        params.exercises && params.exercises.length > 0
          ? params.exercises
          : drafts
              .map((draft) => {
                const doneSets = draft.sets.filter((s) => s.completed);
                const workingDone = doneSets.filter((s) => !s.isWarmup && s.setType !== 'warmup');
                const vol = workingDone.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
                return {
                  exerciseId: draft.exerciseId,
                  vietnameseName: GYM_EXERCISE_MAP[draft.exerciseId]?.vietnameseName,
                  sets: doneSets,
                  volumeKg: Number(vol.toFixed(2)),
                };
              })
              .filter((rec) => rec.sets.length > 0);

      // Update per-exercise Double Progression snapshot (lastSessionSets, stalledSessionsCount, oneRmHistory)
      const nextExerciseLogs: Record<string, GymExerciseUserLog> = { ...prev.exerciseLogs };
      for (const rec of sessionExercisesSnapshot) {
        const workingSets = rec.sets.filter((s) => s.completed && !s.isWarmup && s.setType !== 'warmup');
        if (workingSets.length === 0) continue;
        const existingLog = nextExerciseLogs[rec.exerciseId];
        const prevWorking = (existingLog?.lastSessionSets || []).filter((s) => s.completed && !s.isWarmup);
        const prevBestVol = prevWorking.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
        const currVol = workingSets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
        const improved = prevWorking.length === 0 || currVol > prevBestVol;

        let bestW = 0;
        let best1Rm = 0;
        let bestReps = 10;
        for (const s of workingSets) {
          if (s.weightKg > bestW) bestW = s.weightKg;
          const e1 = computeEstimated1RM(s.weightKg, s.reps || 10);
          if (e1 > best1Rm) {
            best1Rm = e1;
            bestReps = s.reps || 10;
          }
        }

        const existingHistory = (existingLog?.oneRmHistory || []).filter((p) => p.dateKey !== todayKey);
        const nextOneRmHistory =
          best1Rm > 0
            ? [
                ...existingHistory,
                { dateKey: todayKey, est1RM: best1Rm, weightKg: bestW, reps: bestReps },
              ].slice(-20)
            : existingLog?.oneRmHistory || [];

        if (existingLog) {
          nextExerciseLogs[rec.exerciseId] = {
            ...existingLog,
            lastSessionSets: workingSets,
            stalledSessionsCount: improved ? 0 : Math.min(10, (existingLog.stalledSessionsCount || 0) + 1),
            oneRmHistory: nextOneRmHistory,
            updatedAtMs: now,
          };
        }
      }

      const entry: GymWorkoutHistoryEntry = {
        id: 'wh_' + todayKey + '_' + params.gender + '_' + now,
        dateKey: todayKey,
        gender: params.gender,
        dayId: params.dayId,
        dayTitle: params.dayTitle,
        status: params.status,
        plannedExercisesCount: params.plannedExercisesCount,
        durationMinutes: isComplete ? Math.round(params.durationMinutes) : 0,
        totalVolumeKg: params.totalVolumeKg,
        completedExercisesCount: params.completedExercisesCount,
        caloriesBurned: isComplete ? Math.round(params.caloriesBurned) : 0,
        prCount: params.prHighlights.length,
        prHighlights: params.prHighlights.slice(0, 10),
        exercises: sessionExercisesSnapshot,
        notes: params.notes,
        updatedAtMs: now,
        createdAtMs: now,
      };

      const workoutHistory = [entry, ...(prev.workoutHistory || [])].slice(0, 90);
      const nextState: GymClientPersistedState = {
        ...prev,
        activeDayId: nextDayId,
        activeMaleDayId: params.gender === 'male' ? nextDayId : prev.activeMaleDayId,
        activeFemaleDayId: params.gender === 'female' ? nextDayId : prev.activeFemaleDayId,
        completedExerciseIdsToday: [],
        sessionDateKey: todayKey,
        workoutStreak: isComplete
          ? computeSmartWorkoutStreak(prev.workoutStreak, prev.lastCompletedSessionDate, todayKey)
          : prev.workoutStreak,
        lastCompletedSessionDate: isComplete ? todayKey : prev.lastCompletedSessionDate,
        exerciseLogs: nextExerciseLogs,
        workoutHistory,
        workoutSetDrafts: mergeWorkoutSetDrafts(prev.workoutSetDrafts, [], workoutHistory, todayKey),
        clientUpdatedAt: now,
      };
      latestStateRef.current = nextState;
      writePersistedLocalState(nextState);
      setState(nextState);

      if (token) {
        if (debounceRef.current) window.clearTimeout(debounceRef.current);
        setCloudStatus('syncing');
        const exerciseLogs = drafts.flatMap(({ exerciseId }) =>
          nextState.exerciseLogs[exerciseId] ? [nextState.exerciseLogs[exerciseId]] : []
        );
        const syncProfileAfterSession = () => scheduleCloudSave(latestStateRef.current);
        void gymSyncService.completeSession(token, { ...entry, nextDayId, exerciseLogs })
          .catch(() => undefined)
          .then(syncProfileAfterSession);
      }
      return entry;
    },
    [token, scheduleCloudSave]
  );

  const setExerciseRestriction = useCallback(
    (exerciseId: string, kind: GymRestrictionKind | null) => {
      const now = Date.now();
      commitUpdate((prev) => {
        const filtered = prev.exerciseRestrictions.filter(
          (r) => r.exerciseId !== exerciseId
        );
        return {
          ...prev,
          clientUpdatedAt: now,
          exerciseRestrictions: kind
            ? [...filtered, { exerciseId, kind, updatedAtMs: now }]
            : filtered,
        };
      });
    },
    [commitUpdate]
  );

  const appendAiChatMessages = useCallback(
    (messages: GymAiChatMessage[]) => {
      const now = Date.now();
      commitUpdate((prev) => ({
        ...prev,
        clientUpdatedAt: now,
        aiChatHistory: [...prev.aiChatHistory, ...messages].slice(-20),
      }));
    },
    [commitUpdate]
  );

  const clearAiChatHistory = useCallback(() => {
    commitUpdate((prev) => ({
      ...prev,
      clientUpdatedAt: Date.now(),
      aiChatHistory: [],
    }));
  }, [commitUpdate]);

  const saveGymPreferences = useCallback(
    (patch: Partial<GymUserPreferences>) => {
      const now = Date.now();
      commitUpdate((prev) => ({
        ...prev,
        clientUpdatedAt: now,
        gymPreferences: {
          ...createDefaultGymPreferences(),
          ...(prev.gymPreferences || {}),
          ...patch,
          updatedAtMs: now,
        },
      }));
    },
    [commitUpdate]
  );

  const updateWorkoutSession = useCallback(
    (
      sessionId: string,
      patch: {
        dayTitle?: string;
        dateKey?: string;
        durationMinutes?: number;
        totalVolumeKg?: number;
        notes?: string;
      }
    ) => {
      const now = Date.now();
      commitUpdate((prev) => {
        const nextHistory = (prev.workoutHistory || []).map((item) =>
          item.id === sessionId
            ? {
                ...item,
                ...patch,
                updatedAtMs: now,
              }
            : item
        );
        const { workoutStreak, lastCompletedSessionDate } = recomputeStreakFromHistory(nextHistory);
        return {
          ...prev,
          workoutHistory: nextHistory,
          workoutStreak,
          lastCompletedSessionDate,
          clientUpdatedAt: now,
        };
      });
      if (token) {
        void gymSyncService.updateSession(token, sessionId, patch).catch(() => undefined);
      }
    },
    [commitUpdate, token]
  );

  const deleteWorkoutSession = useCallback(
    (sessionId: string) => {
      const now = Date.now();
      commitUpdate((prev) => {
        const nextHistory = (prev.workoutHistory || []).filter((item) => item.id !== sessionId);
        const nextDeleted = Array.from(
          new Set([...(prev.deletedWorkoutIds || []), sessionId])
        ).slice(-90);
        const { workoutStreak, lastCompletedSessionDate } = recomputeStreakFromHistory(nextHistory);
        return {
          ...prev,
          workoutHistory: nextHistory,
          deletedWorkoutIds: nextDeleted,
          workoutStreak,
          lastCompletedSessionDate,
          clientUpdatedAt: now,
        };
      });
      if (token) {
        void gymSyncService.deleteSession(token, sessionId).catch(() => undefined);
      }
    },
    [commitUpdate, token]
  );

  const importGymData = useCallback(
    (preview: GymImportPreviewResult) => {
      const now = Date.now();
      commitUpdate((prev) => {
        const mergedLogs: Record<string, GymExerciseUserLog> = { ...prev.exerciseLogs };
        for (const [exId, importedLog] of Object.entries(preview.exerciseLogsPatch || {})) {
          const cur = mergedLogs[exId];
          const bestPr = Math.max(cur?.personalRecordKg || 0, importedLog.personalRecordKg || 0);
          const best1Rm = Math.max(cur?.estimated1RM || 0, importedLog.estimated1RM || 0);
          const combined1RmHistory = [
            ...(cur?.oneRmHistory || []),
            ...(importedLog.oneRmHistory || []),
          ]
            .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
            .slice(-20);

          mergedLogs[exId] = {
            ...(cur || importedLog),
            ...(importedLog.updatedAtMs > (cur?.updatedAtMs || 0) ? importedLog : {}),
            personalRecordKg: bestPr,
            estimated1RM: best1Rm,
            oneRmHistory: combined1RmHistory,
            updatedAtMs: Math.max(cur?.updatedAtMs || 0, importedLog.updatedAtMs || now),
          };
        }

        const existingMap = new Map<string, GymWorkoutHistoryEntry>();
        for (const item of [...(prev.workoutHistory || []), ...(preview.sessions || [])]) {
          if (!item?.id) continue;
          existingMap.set(item.id, item);
        }
        const mergedHistory = Array.from(existingMap.values())
          .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
          .slice(0, 90);
        const { workoutStreak, lastCompletedSessionDate } = recomputeStreakFromHistory(mergedHistory);

        return {
          ...prev,
          ...(preview.fullState?.userProfile ? { userProfile: preview.fullState.userProfile } : {}),
          ...(preview.fullState?.gymPreferences
            ? { gymPreferences: preview.fullState.gymPreferences }
            : {}),
          exerciseLogs: mergedLogs,
          workoutHistory: mergedHistory,
          workoutStreak: Math.max(prev.workoutStreak, workoutStreak),
          lastCompletedSessionDate: lastCompletedSessionDate || prev.lastCompletedSessionDate,
          clientUpdatedAt: now,
        };
      });
    },
    [commitUpdate]
  );

  const syncStatus: GymCloudSyncStatus = token ? cloudStatus : 'local-only';

  return {
    state,
    syncStatus,
    isOnline,
    retryCloudSync,
    selectDay,
    toggleExerciseDone,
    completeDayAndAdvance,
    completeGenderWorkoutSession,
    saveExerciseLog,
    saveCustomSplitDays,
    saveUserProfile,
    saveGymPreferences,
    updateWorkoutSession,
    deleteWorkoutSession,
    importGymData,
    addWaterIntakeMl,
    saveCycleTracking,
    replaceExerciseInActiveDay,
    setExerciseRestriction,
    appendAiChatMessages,
    clearAiChatHistory,
  };
}
