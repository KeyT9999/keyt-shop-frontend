/**
 * Data Portability Engine for KeyT Gym:
 * - Export full KeyT Gym JSON backup (schemaVersion: 3)
 * - Export UTF-8 BOM CSV for Excel / Google Sheets
 * - Import KeyT JSON, Strong CSV, or Hevy CSV with fuzzy exercise matching & preview
 */
import { GYM_EXERCISE_CATALOG } from '../data/defaultGymCatalog';
import type {
  GymClientPersistedState,
  GymExerciseUserLog,
  GymGenderMode,
  GymSetDetailItem,
  GymWorkoutHistoryEntry,
} from '../types/gym';
import { computeEstimated1RM } from './gymCycleAndProgressionUtils';

export interface GymExportBackupEnvelope {
  app: 'keyt-gym-coach';
  schemaVersion: 3;
  exportedAtIso: string;
  state: GymClientPersistedState;
}

export type GymImportSourceFormat = 'keyt_json' | 'strong_csv' | 'hevy_csv';

export interface GymImportPreviewResult {
  format: GymImportSourceFormat;
  sessions: GymWorkoutHistoryEntry[];
  exerciseLogsPatch: Record<string, GymExerciseUserLog>;
  fullState?: GymClientPersistedState;
  matchedExercisesCount: number;
  totalSetsCount: number;
  dateRangeLabel: string;
  warnings: string[];
}

export function exportGymStateToJson(state: GymClientPersistedState): string {
  const envelope: GymExportBackupEnvelope = {
    app: 'keyt-gym-coach',
    schemaVersion: 3,
    exportedAtIso: new Date().toISOString(),
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportGymHistoryToCsv(history: GymWorkoutHistoryEntry[]): string {
  const header = [
    'Date',
    'Gender',
    'Workout',
    'Status',
    'DurationMin',
    'TotalVolumeKg',
    'Exercise',
    'SetNumber',
    'SetType',
    'WeightKg',
    'Reps',
    'RIR',
    'Notes',
  ];
  const rows: string[] = [header.join(',')];

  for (const session of history) {
    if (Array.isArray(session.exercises) && session.exercises.length > 0) {
      for (const ex of session.exercises) {
        const sets = ex.sets?.length ? ex.sets : [{ setNumber: 1, weightKg: 0, reps: 0, completed: true }];
        for (const s of sets) {
          rows.push(
            [
              session.dateKey,
              session.gender,
              session.dayTitle,
              session.status || 'completed',
              session.durationMinutes,
              session.totalVolumeKg,
              ex.vietnameseName || ex.exerciseId,
              s.setNumber,
              s.setType || (s.isWarmup ? 'warmup' : 'normal'),
              s.weightKg,
              s.reps,
              s.rir ?? '',
              session.notes ?? '',
            ]
              .map(escapeCsvCell)
              .join(',')
          );
        }
      }
    } else {
      rows.push(
        [
          session.dateKey,
          session.gender,
          session.dayTitle,
          session.status || 'completed',
          session.durationMinutes,
          session.totalVolumeKg,
          '',
          '',
          '',
          '',
          '',
          '',
          session.notes ?? '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  // UTF-8 BOM ensures Excel opens Vietnamese characters cleanly without garbling
  return '\uFEFF' + rows.join('\r\n');
}

export function parseCsvMatrix(rawText: string): string[][] {
  const clean = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',' || ch === ';') {
      currentRow.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      currentRow.push(cell.trim());
      if (currentRow.some((v) => v.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || currentRow.length > 0) {
    currentRow.push(cell.trim());
    if (currentRow.some((v) => v.length > 0)) rows.push(currentRow);
  }
  return rows;
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchExerciseCatalogId(rawExerciseName: string): {
  exerciseId: string;
  vietnameseName: string;
  matched: boolean;
} {
  const norm = normalizeToken(rawExerciseName);
  if (!norm) return { exerciseId: 'custom_exercise', vietnameseName: rawExerciseName, matched: false };

  for (const ex of GYM_EXERCISE_CATALOG) {
    if (
      ex.id === rawExerciseName ||
      normalizeToken(ex.name) === norm ||
      normalizeToken(ex.vietnameseName) === norm
    ) {
      return { exerciseId: ex.id, vietnameseName: ex.vietnameseName, matched: true };
    }
  }

  const words = new Set(norm.split(' ').filter((w) => w.length >= 3));
  let bestScore = 0;
  let bestEx = null;
  for (const ex of GYM_EXERCISE_CATALOG) {
    const candidateTokens = normalizeToken(`${ex.name} ${ex.vietnameseName} ${ex.machineName}`).split(' ');
    let overlap = 0;
    for (const token of candidateTokens) {
      if (words.has(token)) overlap++;
    }
    if (overlap > bestScore) {
      bestScore = overlap;
      bestEx = ex;
    }
  }

  if (bestEx && bestScore >= 2) {
    return { exerciseId: bestEx.id, vietnameseName: bestEx.vietnameseName, matched: true };
  }

  const slug = norm.replace(/\s+/g, '_').slice(0, 48) || 'imported_exercise';
  return { exerciseId: slug, vietnameseName: rawExerciseName.trim().slice(0, 90), matched: false };
}

function extractDateKey(rawDate: string): string {
  const isoMatch = rawDate.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  const parsed = Date.parse(rawDate);
  if (Number.isFinite(parsed)) {
    const d = new Date(parsed);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return new Date().toISOString().slice(0, 10);
}

export function parseGymImportPayload(
  rawText: string,
  defaultGender: GymGenderMode = 'male'
): GymImportPreviewResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('File tải lên trống, không có dữ liệu để nhập.');
  }

  // 1. KeyT JSON backup
  if (trimmed.startsWith('{')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('File JSON không hợp lệ hoặc bị lỗi cú pháp.');
    }
    const obj = parsed as Partial<GymExportBackupEnvelope> & Partial<GymClientPersistedState>;
    const candidateState =
      obj.app === 'keyt-gym-coach' && obj.state ? obj.state : (obj as GymClientPersistedState);

    if (!candidateState || typeof candidateState !== 'object' || !candidateState.exerciseLogs) {
      throw new Error('File JSON không đúng định dạng sao lưu KeyT Gym.');
    }

    const sessions = Array.isArray(candidateState.workoutHistory)
      ? candidateState.workoutHistory
      : [];
    const dates = sessions.map((s) => s.dateKey).filter(Boolean).sort();
    return {
      format: 'keyt_json',
      sessions,
      exerciseLogsPatch: candidateState.exerciseLogs || {},
      fullState: candidateState,
      matchedExercisesCount: Object.keys(candidateState.exerciseLogs || {}).length,
      totalSetsCount: sessions.reduce(
        (sum, s) =>
          sum +
          (s.exercises?.reduce((acc, ex) => acc + (ex.sets?.length || 0), 0) ||
            (s.completedExercisesCount || 0) * 3),
        0
      ),
      dateRangeLabel:
        dates.length > 0 ? `${dates[0]} → ${dates[dates.length - 1]}` : 'Dữ liệu hồ sơ & PR',
      warnings: [],
    };
  }

  // 2. Strong CSV or Hevy CSV
  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    throw new Error('File CSV không có đủ dòng dữ liệu (cần dòng tiêu đề và ít nhất 1 hiệp tập).');
  }

  const headers = matrix[0].map((h) => h.toLowerCase().trim());
  const isHevy = headers.includes('exercise_title') && headers.includes('start_time');
  const isStrong = headers.includes('workout name') && headers.includes('exercise name');

  if (!isHevy && !isStrong) {
    throw new Error(
      'Không nhận diện được định dạng CSV. Hiện hỗ trợ file sao lưu KeyT (.json), Strong CSV và Hevy CSV.'
    );
  }

  const format: GymImportSourceFormat = isHevy ? 'hevy_csv' : 'strong_csv';
  const col = (name: string) => headers.indexOf(name);

  const grouped = new Map<
    string,
    {
      dateKey: string;
      title: string;
      durationMinutes: number;
      exercises: Map<string, { exerciseId: string; vietnameseName: string; matched: boolean; sets: GymSetDetailItem[] }>;
    }
  >();

  let totalSetsCount = 0;
  const matchedIds = new Set<string>();
  const unmatchedNames = new Set<string>();

  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    const rawDate = isHevy ? row[col('start_time')] || '' : row[col('date')] || '';
    const dateKey = extractDateKey(rawDate);
    const title = (isHevy ? row[col('title')] : row[col('workout name')]) || 'Buổi tập đã nhập';
    const rawExName = (isHevy ? row[col('exercise_title')] : row[col('exercise name')]) || '';
    if (!rawExName) continue;

    const weightVal = Number(
      (isHevy ? row[col('weight_kg')] : row[col('weight')])?.replace(',', '.') || 0
    );
    const repsVal = Math.max(0, Math.round(Number(row[col('reps')] || 0)));
    const rpeRaw = row[col('rpe')];
    const rpeNum = rpeRaw ? Number(rpeRaw.replace(',', '.')) : NaN;
    const rir = Number.isFinite(rpeNum) && rpeNum >= 6 && rpeNum <= 10
      ? Math.max(0, Math.min(4, Math.round(10 - rpeNum)))
      : undefined;

    const setTypeRaw = (isHevy ? row[col('set_type')] : row[col('set order')])?.toLowerCase() || '';
    const isWarmup = setTypeRaw === 'warmup' || setTypeRaw === 'w';
    const setType = isWarmup
      ? 'warmup'
      : setTypeRaw === 'dropset' || setTypeRaw === 'd'
        ? 'dropset'
        : 'normal';

    const match = matchExerciseCatalogId(rawExName);
    if (match.matched) matchedIds.add(match.exerciseId);
    else unmatchedNames.add(rawExName);

    const sessionKey = `${dateKey}__${title}`;
    let bucket = grouped.get(sessionKey);
    if (!bucket) {
      let durationMinutes = 45;
      if (isStrong && col('duration') >= 0) {
        const durStr = row[col('duration')] || '';
        const minMatch = durStr.match(/(\d+)\s*m/i);
        const hrMatch = durStr.match(/(\d+)\s*h/i);
        if (minMatch || hrMatch) {
          durationMinutes = (Number(hrMatch?.[1] || 0) * 60) + Number(minMatch?.[1] || 0);
        }
      }
      bucket = { dateKey, title, durationMinutes, exercises: new Map() };
      grouped.set(sessionKey, bucket);
    }

    let exBucket = bucket.exercises.get(match.exerciseId);
    if (!exBucket) {
      exBucket = { ...match, sets: [] };
      bucket.exercises.set(match.exerciseId, exBucket);
    }

    const workingNumber = isWarmup
      ? 0
      : exBucket.sets.filter((s) => !s.isWarmup).length + 1;
    exBucket.sets.push({
      setNumber: workingNumber,
      weightKg: Number.isFinite(weightVal) ? Math.max(0, Number(weightVal.toFixed(2))) : 0,
      reps: repsVal || 10,
      isWarmup,
      setType,
      ...(rir !== undefined ? { rir } : {}),
      completed: true,
    });
    totalSetsCount++;
  }

  const sessions: GymWorkoutHistoryEntry[] = [];
  const exerciseLogsPatch: Record<string, GymExerciseUserLog> = {};

  let idx = 0;
  for (const bucket of grouped.values()) {
    const exerciseRecords = Array.from(bucket.exercises.values()).map((ex) => {
      const vol = ex.sets
        .filter((s) => !s.isWarmup)
        .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
      return {
        exerciseId: ex.exerciseId,
        vietnameseName: ex.vietnameseName,
        sets: ex.sets.slice(0, 12),
        volumeKg: Number(vol.toFixed(2)),
      };
    });
    const totalVolumeKg = Number(
      exerciseRecords.reduce((sum, item) => sum + item.volumeKg, 0).toFixed(2)
    );
    const createdAtMs = (Date.parse(`${bucket.dateKey}T18:00:00`) || Date.now()) + idx++;
    sessions.push({
      id: `wh_imp_${bucket.dateKey}_${idx}`,
      dateKey: bucket.dateKey,
      gender: defaultGender,
      dayId: 'imported',
      dayTitle: bucket.title.slice(0, 90),
      status: 'completed',
      plannedExercisesCount: exerciseRecords.length,
      completedExercisesCount: exerciseRecords.length,
      durationMinutes: Math.max(10, Math.min(240, bucket.durationMinutes)),
      totalVolumeKg,
      caloriesBurned: Math.round(exerciseRecords.length * 42),
      prCount: 0,
      prHighlights: [],
      exercises: exerciseRecords.slice(0, 15),
      notes: `Nhập từ ${format === 'hevy_csv' ? 'Hevy' : 'Strong'}`,
      updatedAtMs: createdAtMs,
      createdAtMs,
    });

    // Update exercise logs PRs & 1RM history for catalog-matched exercises
    for (const ex of exerciseRecords) {
      const workingSets = ex.sets.filter((s) => !s.isWarmup && s.weightKg > 0);
      if (workingSets.length === 0) continue;
      let maxW = 0;
      let best1Rm = 0;
      let bestReps = 10;
      for (const s of workingSets) {
        if (s.weightKg > maxW) maxW = s.weightKg;
        const e1 = computeEstimated1RM(s.weightKg, s.reps || 10);
        if (e1 > best1Rm) {
          best1Rm = e1;
          bestReps = s.reps || 10;
        }
      }
      const prev = exerciseLogsPatch[ex.exerciseId];
      const nextHistory = [
        ...(prev?.oneRmHistory || []),
        { dateKey: bucket.dateKey, est1RM: best1Rm, weightKg: maxW, reps: bestReps },
      ].slice(-20);

      exerciseLogsPatch[ex.exerciseId] = {
        exerciseId: ex.exerciseId,
        weightKg: createdAtMs >= (prev?.updatedAtMs || 0) ? maxW : prev?.weightKg || maxW,
        repsNote: `${workingSets.length} hiệp × ${workingSets[0]?.reps || 10}`,
        personalTip: prev?.personalTip || '',
        seatPinNote: prev?.seatPinNote || '',
        personalRecordKg: Math.max(prev?.personalRecordKg || 0, maxW),
        estimated1RM: Math.max(prev?.estimated1RM || 0, best1Rm),
        lastSessionSets:
          createdAtMs >= (prev?.updatedAtMs || 0) ? workingSets : prev?.lastSessionSets,
        oneRmHistory: nextHistory,
        updatedAtMs: Math.max(prev?.updatedAtMs || 0, createdAtMs),
      };
    }
  }

  sessions.sort((a, b) => b.createdAtMs - a.createdAtMs);
  const dates = sessions.map((s) => s.dateKey).sort();
  const warnings: string[] = [];
  if (unmatchedNames.size > 0) {
    warnings.push(
      `${unmatchedNames.size} bài tập ngoài danh mục máy BRTW vẫn được giữ nguyên trong lịch sử buổi tập.`
    );
  }

  return {
    format,
    sessions,
    exerciseLogsPatch,
    matchedExercisesCount: matchedIds.size,
    totalSetsCount,
    dateRangeLabel:
      dates.length > 0 ? `${dates[0]} → ${dates[dates.length - 1]}` : 'Không rõ ngày',
    warnings,
  };
}
