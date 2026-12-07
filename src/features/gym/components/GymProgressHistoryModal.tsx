import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  CalendarCheck2,
  Check,
  Dumbbell,
  Flame,
  Pencil,
  PlusCircle,
  Scale,
  Sparkles,
  Trash2,
  TrendingUp,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import { IS_GYM_PRO_V3_ENABLED } from '../../../config/features';
import { GYM_EXERCISE_MAP } from '../data/defaultGymCatalog';
import type {
  GymBodyMetricEntry,
  GymClientPersistedState,
  GymExerciseUserLog,
  GymFemaleBodyProfile,
  GymGenderMode,
  GymSplitDayConfig,
  GymWorkoutHistoryEntry,
  GymWorkoutSetDraft,
} from '../types/gym';
import { computeEstimated1RM } from '../utils/gymCycleAndProgressionUtils';
import type { GymImportPreviewResult } from '../utils/gymDataPortability';
import GymDataBackupCard from './GymDataBackupCard';
import GymMuscleHeatmapCard from './GymMuscleHeatmapCard';
import GymProgressChartsSection from './GymProgressChartsSection';

interface GymProgressHistoryModalProps {
  open: boolean;
  mode?: 'modal' | 'inline';
  gender: GymGenderMode;
  workoutStreak: number;
  userProfile: GymFemaleBodyProfile;
  exerciseLogs: Record<string, GymExerciseUserLog>;
  workoutHistory?: GymWorkoutHistoryEntry[];
  workoutSetDrafts?: GymWorkoutSetDraft[];
  splitDays?: GymSplitDayConfig[];
  bodyMetricsHistory?: GymBodyMetricEntry[];
  celebrationSession?: GymWorkoutHistoryEntry | null;
  persistedState?: GymClientPersistedState;
  onRecordTodayBodyMetrics: () => void;
  onUpdateWorkoutSession?: (
    sessionId: string,
    patch: {
      dayTitle?: string;
      dateKey?: string;
      durationMinutes?: number;
      totalVolumeKg?: number;
      notes?: string;
    }
  ) => void;
  onDeleteWorkoutSession?: (sessionId: string) => void;
  onImportData?: (preview: GymImportPreviewResult) => void;
  onClose?: () => void;
}

export default function GymProgressHistoryModal({
  open,
  mode = 'modal',
  gender,
  workoutStreak,
  userProfile,
  exerciseLogs,
  workoutHistory = [],
  workoutSetDrafts = [],
  splitDays = [],
  bodyMetricsHistory = [],
  celebrationSession = null,
  persistedState,
  onRecordTodayBodyMetrics,
  onUpdateWorkoutSession,
  onDeleteWorkoutSession,
  onImportData,
  onClose,
}: GymProgressHistoryModalProps) {
  const [recordedJustNow, setRecordedJustNow] = useState<boolean>(false);
  const [editingSession, setEditingSession] = useState<GymWorkoutHistoryEntry | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editDate, setEditDate] = useState<string>('');
  const [editDuration, setEditDuration] = useState<number>(45);
  const [editVolume, setEditVolume] = useState<number>(0);
  const [editNotes, setEditNotes] = useState<string>('');
  const [deletingSession, setDeletingSession] = useState<GymWorkoutHistoryEntry | null>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = editDialogRef.current;
    if (!dialog) return;
    if (editingSession) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (dialog.open) {
      dialog.close();
    }
  }, [editingSession]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (!dialog) return;
    if (deletingSession) {
      if (dialog.showModal) dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (dialog.open) {
      dialog.close();
    }
  }, [deletingSession]);

  const startEditSession = (session: GymWorkoutHistoryEntry) => {
    setEditingSession(session);
    setEditTitle(session.dayTitle);
    setEditDate(session.dateKey);
    setEditDuration(session.durationMinutes || 0);
    setEditVolume(session.totalVolumeKg || 0);
    setEditNotes(session.notes || '');
  };

  const handleSaveEditedSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSession || !onUpdateWorkoutSession) return;
    onUpdateWorkoutSession(editingSession.id, {
      dayTitle: editTitle.trim() || editingSession.dayTitle,
      dateKey: /^\d{4}-\d{2}-\d{2}$/.test(editDate) ? editDate : editingSession.dateKey,
      durationMinutes: Math.max(0, Math.min(360, Number(editDuration) || 0)),
      totalVolumeKg: Math.max(0, Number(editVolume) || 0),
      notes: editNotes.trim().slice(0, 300),
    });
    setEditingSession(null);
  };

  const isMale = gender === 'male';

  const prItems = useMemo(() => {
    return Object.values(exerciseLogs)
      .map((log) => {
        const prKg = log.usesWorkoutSets ? log.personalRecordKg || 0 : Math.max(log.personalRecordKg || 0, log.weightKg || 0);
        const est1RM = log.estimated1RM || computeEstimated1RM(prKg, 10);
        const ex = GYM_EXERCISE_MAP[log.exerciseId];
        return {
          exerciseId: log.exerciseId,
          vietnameseName: ex?.vietnameseName || log.exerciseId,
          machineName: ex?.machineName || '',
          prKg,
          est1RM,
          seatPin: log.seatPinNote || log.personalTip || '',
        };
      })
      .filter((item) => item.prKg > 0)
      .sort((a, b) => b.prKg - a.prKg);
  }, [exerciseLogs]);

  const totalVolumeAllTime = useMemo(
    () =>
      workoutHistory.reduce((sum, item) => sum + (item.totalVolumeKg || 0), 0),
    [workoutHistory]
  );

  const genderMetricsHistory = useMemo(
    () =>
      bodyMetricsHistory
        .filter((m) => m.gender === gender)
        .slice()
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [bodyMetricsHistory, gender]
  );

  if (mode === 'modal' && !open) return null;

  const handleRecordMetrics = () => {
    onRecordTodayBodyMetrics();
    setRecordedJustNow(true);
    window.setTimeout(() => setRecordedJustNow(false), 1800);
  };

  const progressBodyContent = (
    <div className="space-y-4">
      {/* Celebration Banner after completing a workout session */}
      {celebrationSession && (
        <div className="rounded-3xl bg-emerald-50/90 border border-emerald-200 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award size={20} className="text-emerald-600 shrink-0" />
              <span className="text-sm sm:text-base font-extrabold text-emerald-900">
                {celebrationSession.status === 'partial' ? 'Đã lưu buổi dở' : 'Hoàn Thành Xuất Sắc'}: {celebrationSession.dayTitle}
              </span>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-extrabold tabular-nums">
              +{celebrationSession.totalVolumeKg.toLocaleString('vi-VN')} kg Volume
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div className="rounded-2xl bg-white p-3 border border-emerald-200/80">
              <div className="text-slate-500 font-semibold">Thời lượng ước tính</div>
              <div className="text-sm sm:text-base font-black text-slate-900 tabular-nums">
                {celebrationSession.durationMinutes > 0 ? celebrationSession.durationMinutes + ' phút' : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 border border-emerald-200/80">
              <div className="text-slate-500 font-semibold">Tiêu hao ước tính</div>
              <div className="text-sm sm:text-base font-black text-[#F05A28] tabular-nums">
                {celebrationSession.caloriesBurned > 0 ? celebrationSession.caloriesBurned + ' kcal' : '—'}
              </div>
            </div>
            <div className="rounded-2xl bg-white p-3 border border-emerald-200/80">
              <div className="text-slate-500 font-semibold">Số bài xong</div>
              <div className="text-sm sm:text-base font-black text-emerald-700 tabular-nums">
                {celebrationSession.completedExercisesCount}
                {celebrationSession.plannedExercisesCount ? '/' + celebrationSession.plannedExercisesCount : ''} bài
              </div>
            </div>
          </div>

          {celebrationSession.prHighlights.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-extrabold text-emerald-800 flex items-center gap-1">
                <Sparkles size={13} /> Kỷ lục hôm nay:
              </span>
              {celebrationSession.prHighlights.map((pr, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-0.5 rounded-lg bg-white border border-emerald-300 text-xs font-bold text-emerald-800"
                >
                  {pr}
                </span>
              ))}
            </div>
          )}

          {celebrationSession.status !== 'partial' && <div className="rounded-2xl bg-white border border-emerald-200/80 px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
            <Utensils size={15} className="text-emerald-600 shrink-0 mt-0.5" />
            <span>
              <strong className="text-slate-900">Bữa phục hồi sau tập 45–60 phút:</strong>{' '}
              {isMale
                ? 'Nạp 35–40g Protein + Carb sạch (VD: 180g ức gà/thăn bò + 1.5 chén cơm trắng hoặc phở bò tái nạc).'
                : 'Nạp 25–30g Protein + Carb phức (VD: 130g cá hồi/ức gà + 1/2 củ khoai lang + rau xanh để phục hồi vòng 3 không tích mỡ eo).'}
            </span>
          </div>}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Flame size={14} className="text-[#F05A28]" /> Chuỗi tập (Streak)
          </div>
          <div className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {workoutStreak} buổi
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <CalendarCheck2 size={14} className="text-emerald-600" /> Đã hoàn thành
          </div>
          <div className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {workoutHistory.filter((session) => session.status !== 'partial').length} buổi
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Dumbbell size={14} className="text-sky-600" /> Tổng Volume
          </div>
          <div className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {totalVolumeAllTime.toLocaleString('vi-VN')} kg
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-2xs">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Trophy size={14} className="text-amber-500" /> Bài có PR
          </div>
          <div className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {prItems.length} bài
          </div>
        </div>
      </div>

      {/* 2D Muscle Heatmap & Recovery Model (24-72h) */}
      {IS_GYM_PRO_V3_ENABLED && (
        <GymMuscleHeatmapCard
          workoutHistory={workoutHistory}
          workoutSetDrafts={workoutSetDrafts}
          splitDays={splitDays}
        />
      )}

      {/* Activity Heatmap & 1RM / Body Trend Line Charts */}
      {IS_GYM_PRO_V3_ENABLED && (
        <GymProgressChartsSection
          gender={gender}
          exerciseLogs={exerciseLogs}
          workoutHistory={workoutHistory}
          bodyMetricsHistory={bodyMetricsHistory}
        />
      )}

      {/* Personal Records & 1RM Section */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <TrendingUp size={16} className="text-[#F05A28]" />
          <span>Kỷ lục cá nhân (PR &amp; Sức tối đa 1RM ước tính)</span>
        </div>

        {prItems.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-600 leading-relaxed">
            Chưa có mức tạ nào được lưu. Khi tập ở tab <strong className="text-slate-900">Tập Hôm Nay</strong>, hãy bấm <strong className="text-slate-900">+ / - kg</strong> hoặc tích vào từng <strong className="text-slate-900">Hiệp 1, 2, 3</strong> để hệ thống tự động ghi kỷ lục PR!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {prItems.slice(0, 8).map((item) => (
              <div
                key={item.exerciseId}
                className="rounded-2xl bg-slate-50/80 border border-slate-200/80 px-3.5 py-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {item.vietnameseName}
                  </div>
                  <div className="text-xs text-slate-500 truncate mt-0.5">
                    {item.seatPin
                      ? `Ghi nhớ máy: ${item.seatPin}`
                      : item.machineName}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs sm:text-sm font-extrabold text-[#F05A28] tabular-nums">
                    PR {item.prKg}kg
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    1RM ~{item.est1RM}kg
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Body Metrics Timeline */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Scale size={16} className="text-[#F05A28]" />
            <span>Nhật ký số đo cơ thể theo tuần</span>
          </div>
          <button
            type="button"
            onClick={handleRecordMetrics}
            className="px-3.5 py-2 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {recordedJustNow ? <Check size={14} /> : <PlusCircle size={14} />}
            <span>
              {recordedJustNow
                ? 'Đã lưu mốc hôm nay!'
                : 'Lưu mốc cân đo hôm nay'}
            </span>
          </button>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2.5">
          <div className="text-xs text-slate-700 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-500">Số đo hiện tại:</span>
            <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
              Cân nặng: {userProfile.weightKg}kg
            </span>
            {isMale ? (
              <>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
                  Ngực: {userProfile.chestCm ?? 96}cm
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
                  Bụng: {userProfile.waistCm}cm
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
                  Tay: {userProfile.armCm ?? 35}cm
                </span>
              </>
            ) : (
              <>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
                  Eo V2: {userProfile.waistCm}cm
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900">
                  Mông V3: {userProfile.hipCm}cm
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 font-bold text-emerald-700">
                  WHR:{' '}
                  {(
                    (userProfile.waistCm || 63) /
                    Math.max(55, userProfile.hipCm || 92)
                  ).toFixed(2)}
                </span>
              </>
            )}
          </div>

          {genderMetricsHistory.length > 0 && (
            <div className="pt-2.5 border-t border-slate-200/80 space-y-1.5">
              {genderMetricsHistory.slice(0, 5).map((entry) => (
                <div
                  key={`${entry.dateKey}_${entry.gender}`}
                  className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 bg-white border border-slate-200/70 px-3 py-2 rounded-xl"
                >
                  <span className="font-semibold text-slate-500">
                    {entry.dateKey}
                  </span>
                  <span className="font-bold text-slate-900">
                    {isMale
                      ? `${entry.weightKg}kg • Ngực ${entry.chestCm}cm • Bụng ${entry.waistCm}cm • Tay ${entry.armCm}cm`
                      : `${entry.weightKg}kg • Eo ${entry.waistCm}cm • Mông ${entry.hipCm}cm`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Workout Session History */}
      <div className="rounded-3xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
          <Activity size={16} className="text-emerald-600" />
          <span>Lịch sử buổi tập gần đây</span>
        </div>

        {workoutHistory.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-xs text-slate-600">
            Kết thúc buổi tập để lưu các bài và hiệp đã ghi vào lịch sử.
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {workoutHistory.slice(0, 12).map((session) => (
              <div
                key={session.id}
                className="rounded-2xl bg-slate-50/80 border border-slate-200/80 px-3.5 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                    <span>{session.dayTitle}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        session.gender === 'male'
                          ? 'bg-sky-50 text-sky-700 border-sky-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {session.gender === 'male' ? 'Nam' : 'Nữ'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {session.dateKey} • {session.completedExercisesCount}
                    {session.plannedExercisesCount ? '/' + session.plannedExercisesCount : ''} bài
                    {session.status === 'partial'
                      ? ' • Tập dở'
                      : ' • Ước tính ' + session.durationMinutes + ' phút, ' + session.caloriesBurned + ' kcal'}
                  </div>
                  {session.notes && (
                    <div className="text-[11px] text-slate-600 mt-0.5 italic">
                      {session.notes}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs sm:text-sm font-extrabold text-emerald-700 tabular-nums">
                      {session.totalVolumeKg.toLocaleString('vi-VN')} kg
                    </div>
                    {session.prCount > 0 && (
                      <div className="text-[11px] font-bold text-[#F05A28]">
                        {session.prCount} kỷ lục PR
                      </div>
                    )}
                  </div>

                  {IS_GYM_PRO_V3_ENABLED && onUpdateWorkoutSession && (
                    <button
                      type="button"
                      onClick={() => startEditSession(session)}
                      aria-label={`Chỉnh sửa buổi tập ${session.dayTitle}`}
                      title="Sửa thông tin buổi tập"
                      className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Pencil size={13} />
                    </button>
                  )}

                  {IS_GYM_PRO_V3_ENABLED && onDeleteWorkoutSession && (
                    <button
                      type="button"
                      onClick={() => setDeletingSession(session)}
                      aria-label={`Xóa buổi tập ${session.dayTitle}`}
                      title="Xóa buổi tập"
                      className="w-8 h-8 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Export / Import Backup Card */}
      {IS_GYM_PRO_V3_ENABLED && persistedState && onImportData && (
        <GymDataBackupCard
          gender={gender}
          state={persistedState}
          onApplyImport={onImportData}
        />
      )}

      {/* Native <dialog> Edit Saved Session */}
      <dialog
        ref={editDialogRef}
        aria-labelledby="gym-edit-session-title"
        onCancel={(event) => {
          event.preventDefault();
          setEditingSession(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      >
        {editingSession && (
          <form onSubmit={handleSaveEditedSession} className="space-y-3">
            <h1 id="gym-edit-session-title" className="text-base font-black text-slate-900">
              Chỉnh sửa buổi tập đã lưu
            </h1>
            <div>
              <label htmlFor="editSessionTitle" className="block text-xs font-semibold text-slate-600 mb-1">
                Tên buổi tập
              </label>
              <input
                id="editSessionTitle"
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="editSessionDate" className="block text-xs font-semibold text-slate-600 mb-1">
                  Ngày tập
                </label>
                <input
                  id="editSessionDate"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="w-full h-10 px-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="editSessionDur" className="block text-xs font-semibold text-slate-600 mb-1">
                  Phút tập
                </label>
                <input
                  id="editSessionDur"
                  type="number"
                  min={0}
                  max={360}
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value) || 0)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="editSessionVol" className="block text-xs font-semibold text-slate-600 mb-1">
                  Volume (kg)
                </label>
                <input
                  id="editSessionVol"
                  type="number"
                  min={0}
                  step="0.5"
                  value={editVolume}
                  onChange={(e) => setEditVolume(Number(e.target.value) || 0)}
                  className="w-full h-10 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="editSessionNotes" className="block text-xs font-semibold text-slate-600 mb-1">
                Ghi chú buổi tập
              </label>
              <textarea
                id="editSessionNotes"
                rows={2}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="VD: Tập sung, cảm nhận cơ mông rất rõ..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-[#F05A28]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSession(null)}
                className="min-h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="min-h-10 px-4 rounded-xl bg-[#1E293B] hover:bg-slate-800 text-xs font-bold text-white cursor-pointer"
              >
                Lưu thay đổi
              </button>
            </div>
          </form>
        )}
      </dialog>

      {/* Native <dialog> Confirm Delete Session */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="gym-delete-session-title"
        onCancel={(event) => {
          event.preventDefault();
          setDeletingSession(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-slate-900/60"
      >
        {deletingSession && (
          <div className="space-y-3">
            <h1 id="gym-delete-session-title" className="text-base font-black text-slate-900">
              Xóa buổi tập khỏi lịch sử?
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Buổi <strong className="text-slate-900">{deletingSession.dayTitle}</strong> ngày{' '}
              <strong className="text-slate-900">{deletingSession.dateKey}</strong> sẽ bị xóa và chuỗi Streak sẽ tự tính lại.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                autoFocus
                onClick={() => setDeletingSession(null)}
                className="min-h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteWorkoutSession?.(deletingSession.id);
                  setDeletingSession(null);
                }}
                className="min-h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white cursor-pointer"
              >
                Xóa buổi tập
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );

  if (mode === 'inline') {
    return progressBodyContent;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Tiến độ tập luyện, kỷ lục PR và lịch sử số đo"
    >
      <div className="bg-slate-50 border border-slate-200 rounded-3xl text-slate-900 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-orange-50 border border-orange-200 text-[#F05A28] flex items-center justify-center shrink-0">
              <Trophy size={18} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Tiến Độ &amp; Kỷ Lục PR ({isMale ? 'Gym Nam' : 'Gym Nữ'})
              </h2>
              <p className="text-xs text-slate-500">
                Smart Streak giữ chuỗi thông minh cả khi nghỉ phục hồi cơ 1–3 ngày
              </p>
            </div>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng tiến độ"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {progressBodyContent}
        </div>

        {/* Footer */}
        {onClose && (
          <div className="px-5 py-3 bg-white border-t border-slate-200 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
