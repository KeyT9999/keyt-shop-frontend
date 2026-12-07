import type {
  GymCyclePhase,
  GymCycleTrackingState,
  GymExerciseDefinition,
  GymExerciseUserLog,
  GymFemaleBodyProfile,
  GymGenderMode,
  GymPrimaryGoal,
  GymSetDetailItem,
  GymSymptomCode,
} from '../types/gym';

import { getWorkoutGoal } from './gymWorkoutProgress';

export interface ResolvedCycleStatus {
  phase: GymCyclePhase;
  phaseTitleVi: string;
  phaseShortVi: string;
  dayOfCycle: number;
  daysUntilNextPeriod: number;
  energyPercent: number;
  loadMultiplier: number;
  coachingBannerVi: string;
  nutritionTipVi: string;
  isDeloadRecommended: boolean;
  isHighSpinalLoadWarning: boolean;
  isMaleMode?: boolean;
}

export interface SmartSetRecommendation {
  recommendedWeightKg: number;
  baseWeightKg: number;
  adjustmentCause: 'progression' | 'deload' | 'repeat';
  badgeTextVi: string;
  reasonVi: string;
  targetRepHintVi?: string;
}

export interface RirLevelMeta {
  rir: 0 | 1 | 2 | 3 | 4;
  rpe: 10 | 9 | 8 | 7 | 6;
  shortVi: string;
  descVi: string;
  toneClass: string;
}

export const GYM_RIR_LEVELS: RirLevelMeta[] = [
  {
    rir: 0,
    rpe: 10,
    shortVi: 'Cực đại',
    descVi: 'Hết sức, không thể thêm 1 lần nào nữa',
    toneClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    rir: 1,
    rpe: 9,
    shortVi: 'Dư 1 lần',
    descVi: 'Rất nặng, chỉ làm cố thêm được 1 cái',
    toneClass: 'bg-orange-50 text-[#F05A28] border-orange-200',
  },
  {
    rir: 2,
    rpe: 8,
    shortVi: 'Dư 2 lần',
    descVi: 'Vùng tối ưu tăng cơ, còn sức thêm ~2 cái',
    toneClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    rir: 3,
    rpe: 7,
    shortVi: 'Dư 3 lần',
    descVi: 'Vừa sức, kiểm soát form tốt, còn dư ~3 cái',
    toneClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    rir: 4,
    rpe: 6,
    shortVi: 'Nhẹ',
    descVi: 'Nhẹ nhàng / khởi động, còn dư 4+ cái',
    toneClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
];

export function formatEffortBadge(
  rir: number | undefined,
  scale: 'rir' | 'rpe' | 'off' = 'rir'
): { label: string; meta: RirLevelMeta } | null {
  if (scale === 'off' || rir === undefined || !Number.isFinite(rir)) return null;
  const clamped = Math.max(0, Math.min(4, Math.round(rir))) as 0 | 1 | 2 | 3 | 4;
  const meta = GYM_RIR_LEVELS.find((item) => item.rir === clamped) ?? GYM_RIR_LEVELS[2];
  return {
    label: scale === 'rpe' ? `RPE ${meta.rpe}` : `RIR ${meta.rir}`,
    meta,
  };
}

export function parseRepRange(goalOrReps: string): { minReps: number; maxReps: number } {
  const nums = (goalOrReps.split('×').at(-1) || goalOrReps).match(/\d+/g);
  if (!nums || nums.length === 0) return { minReps: 8, maxReps: 12 };
  const first = Math.max(1, Number(nums[0]) || 8);
  const last = Math.max(first, Number(nums.at(-1)) || first);
  return { minReps: first, maxReps: last };
}

export interface SessionEnergyStats {
  estimatedMinutes: number;
  trainedMinutesToday: number;
  estimatedTotalKcal: number;
  burnedKcalToday: number;
  completionPercent: number;
  funEquivalenceVi: string;
}

export interface PlateBreakdownResult {
  targetPerSideKg: number;
  achievedKg: number;
  remainderKg: number;
  plates: Array<{ weightKg: number; count: number }>;
  summaryVi: string;
}

export const GYM_PRIMARY_GOAL_META: Record<
  GymPrimaryGoal,
  { labelVi: string; shortVi: string; descVi: string }
> = {
  glute_sculpt: {
    labelVi: 'Độ Mông Đào • Hạn Chế To Đùi Trước',
    shortVi: 'Glute Sculpt',
    descVi: 'Tập trung làm đầy cơ mông trên & mông lớn, cô lập hông, giảm tải cơ đùi trước.',
  },
  fat_loss: {
    labelVi: 'Đốt Mỡ Siết Eo • Săn Chắc Toàn Thân',
    shortVi: 'Fat Loss & Core',
    descVi: 'Tăng mật độ vận động, đốt Calo cao, kết hợp siết cơ bụng sâu và mở vai.',
  },
  toned_curves: {
    labelVi: 'Đường Cong S-Line & Chống Gù Lưng',
    shortVi: 'S-Line Curves',
    descVi: 'Cân bằng lưng V-taper, vai thon mắc áo và vòng 3 săn chắc tự nhiên.',
  },
  strength_health: {
    labelVi: 'Tăng Thể Lực & Cân Bằng Nội Tiết',
    shortVi: 'Strength & Flow',
    descVi: 'Rèn luyện sức mạnh nền tảng, bảo vệ xương khớp và cải thiện giấc ngủ.',
  },
};

export const GYM_SYMPTOM_META: Record<GymSymptomCode, { labelVi: string }> = {
  cramps: { labelVi: 'Đau bụng dưới' },
  back_pain: { labelVi: 'Mỏi lưng dưới' },
  bloating: { labelVi: 'Đầy hơi / Giữ nước' },
  fatigue: { labelVi: 'Uể oải / Nhanh mệt' },
  headache: { labelVi: 'Đau đầu nhẹ' },
  cravings: { labelVi: 'Thèm đồ ngọt' },
  low_mood: { labelVi: 'Tụt mood / Nhạy cảm' },
};

const HIGH_AXIAL_OR_ABDOMINAL_EXERCISE_IDS = new Set([
  'super_squat_machine',
  'barbell_squat',
  'leg_press_45',
  'romanian_deadlift',
  'back_extension_45',
]);

const HIGH_SHOULDER_STRESS_EXERCISE_IDS = new Set([
  'barbell_bench_press',
  'assisted_chest_dip',
  'assisted_tricep_dip',
  'smith_shoulder_press',
  'bench_dips',
]);

/**
 * Rounds weight cleanly to real gym equipment increments:
 * - Dumbbells (`kg / quả`): 1kg steps up to 10kg, 2kg steps above 10kg
 * - Cables / Plates / Machines: 2.5kg steps (or exercise.equipmentStepKg)
 */
export function roundToEquipmentStep(
  val: number,
  exercise?: GymExerciseDefinition
): number {
  if (!Number.isFinite(val) || val <= 0) return 0;

  if (exercise && /quả/i.test(exercise.weightUnitLabel)) {
    if (val <= 10) {
      return Math.max(1, Math.round(val));
    }
    return Math.max(10, Math.round(val / 2) * 2);
  }

  const step = exercise?.equipmentStepKg && exercise.equipmentStepKg > 0
    ? Math.min(2.5, exercise.equipmentStepKg)
    : 2.5;
  return Math.max(step, Math.round(val / step) * step);
}

/**
 * Returns the realistic default starting weight for a given exercise & gender.
 */
export function getGenderDefaultWeightKg(
  exercise: GymExerciseDefinition,
  gender: GymGenderMode
): number {
  if (exercise.defaultWeightKg <= 0) return 0;
  if (gender === 'female') {
    return (
      exercise.defaultFemaleWeightKg ??
      roundToEquipmentStep(exercise.defaultWeightKg * 0.45, exercise)
    );
  }
  return exercise.defaultWeightKg;
}

/**
 * Epley 1-Rep Max estimator (accurate for 1–15 rep hypertrophy sets).
 */
export function computeEstimated1RM(weightKg: number, reps = 10): number {
  const w = Number(weightKg) || 0;
  if (w <= 0) return 0;
  const r = Math.max(1, Math.min(20, Number(reps) || 10));
  if (r <= 1) return Math.round(w * 10) / 10;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

/**
 * Computes optimal plate stack for 1 side of a barbell / plate-loaded BRTW machine
 * using standard or custom commercial gym plates (sorted descending).
 */
export function computePlateBreakdownPerSide(
  targetPerSideKg: number,
  customPlatesKg?: number[]
): PlateBreakdownResult {
  const cleanTarget = Math.max(0, Math.round(targetPerSideKg * 100) / 100);
  if (cleanTarget <= 0) {
    return {
      targetPerSideKg: 0,
      achievedKg: 0,
      remainderKg: 0,
      plates: [],
      summaryVi: 'Chưa lắp tạ bánh',
    };
  }

  const parsedPlates = Array.isArray(customPlatesKg)
    ? Array.from(
        new Set(customPlatesKg.filter((v) => Number.isFinite(v) && v >= 0.5 && v <= 50))
      ).sort((a, b) => b - a)
    : [];
  const denominations = parsedPlates.length > 0 ? parsedPlates : [20, 10, 5, 2.5, 1.25];
  let remaining = cleanTarget;
  const plates: Array<{ weightKg: number; count: number }> = [];

  for (const denom of denominations) {
    if (remaining + 0.001 >= denom) {
      const count = Math.floor((remaining + 0.001) / denom);
      if (count > 0) {
        plates.push({ weightKg: denom, count });
        remaining = Math.max(0, Math.round((remaining - count * denom) * 100) / 100);
      }
    }
  }

  const achievedKg = Math.round((cleanTarget - remaining) * 100) / 100;
  const smallest = denominations[denominations.length - 1] ?? 1.25;
  const summaryVi =
    plates.length > 0
      ? plates.map((p) => `${p.count}×${p.weightKg}kg`).join(' + ')
      : `Tạ nhẹ < ${smallest}kg`;

  return {
    targetPerSideKg: cleanTarget,
    achievedKg,
    remainderKg: remaining,
    plates,
    summaryVi,
  };
}

/**
 * Generates multi-step progressive warm-up ramp sets rounded cleanly to gym equipment step:
 * - Working load >= 45kg: 2 ramp sets (~45% x 10 reps, ~70% x 5 reps)
 * - Working load 25–44.5kg: 1 ramp set (~50% x 12 reps)
 * - Working load < 25kg: 0 ramp sets
 */
export function buildWarmupRampSets(
  exercise: GymExerciseDefinition,
  workingWeightKg: number
): GymSetDetailItem[] {
  if (!Number.isFinite(workingWeightKg) || workingWeightKg < 25) return [];

  if (workingWeightKg >= 45) {
    const w1 = roundToEquipmentStep(workingWeightKg * 0.45, exercise);
    const w2 = roundToEquipmentStep(workingWeightKg * 0.7, exercise);
    const list: GymSetDetailItem[] = [
      {
        setNumber: 0,
        weightKg: w1,
        reps: 10,
        isWarmup: true,
        setType: 'warmup',
        completed: false,
      },
    ];
    if (w2 > w1 && w2 < workingWeightKg) {
      list.push({
        setNumber: 0,
        weightKg: w2,
        reps: 5,
        isWarmup: true,
        setType: 'warmup',
        completed: false,
      });
    }
    return list;
  }

  return [
    {
      setNumber: 0,
      weightKg: roundToEquipmentStep(workingWeightKg * 0.5, exercise),
      reps: 12,
      isWarmup: true,
      setType: 'warmup',
      completed: false,
    },
  ];
}

/**
 * Builds interactive Set-by-Set tracking items (optional Warm-up Ramp + Working Sets)
 * for 1-handed checkoff at the gym.
 */
export function buildDefaultSetsForExercise(
  exercise: GymExerciseDefinition,
  workingWeightKg: number,
  includeWarmup = false,
  goalLabel = exercise.sets + ' × ' + exercise.reps
): GymSetDetailItem[] {
  const { workingSets, defaultAmount } = getWorkoutGoal(goalLabel);

  const list: GymSetDetailItem[] = [];
  if (includeWarmup && workingWeightKg > 0) {
    const ramp = buildWarmupRampSets(exercise, workingWeightKg);
    if (ramp.length > 0) {
      list.push(...ramp);
    } else {
      const warmupWeight = roundToEquipmentStep(workingWeightKg * 0.5, exercise);
      list.push({
        setNumber: 0,
        weightKg: warmupWeight,
        reps: 12,
        isWarmup: true,
        setType: 'warmup',
        completed: false,
      });
    }
  }

  for (let i = 1; i <= workingSets; i++) {
    list.push({
      setNumber: i,
      weightKg: workingWeightKg,
      reps: defaultAmount,
      isWarmup: false,
      setType: 'normal',
      completed: false,
    });
  }

  return list;
}

/**
 * Resolves Male Readiness & Joint Safety status WITHOUT any menstrual cycle logic!
 */
export function resolveMaleReadinessStatus(
  profile: Partial<GymFemaleBodyProfile>,
  currentExercise?: GymExerciseDefinition
): ResolvedCycleStatus {
  const energy = Math.max(1, Math.min(5, Number(profile.maleEnergyLevel) || 4));
  const isLowEnergy = energy <= 2;

  const isBackWarning = Boolean(
    currentExercise &&
      profile.protectLowerBackKnee &&
      HIGH_AXIAL_OR_ABDOMINAL_EXERCISE_IDS.has(currentExercise.id)
  );
  const isShoulderWarning = Boolean(
    currentExercise &&
      profile.shoulderSafe &&
      HIGH_SHOULDER_STRESS_EXERCISE_IDS.has(currentExercise.id)
  );
  const isHighSpinalLoadWarning = isBackWarning || isShoulderWarning;

  if (isLowEnergy) {
    return {
      phase: 'luteal',
      phaseTitleVi: 'Điều Tiết Tải (Thiếu Ngủ / Hơi Mỏi)',
      phaseShortVi: 'Giảm Tải 10% • Giữ Khớp',
      dayOfCycle: 0,
      daysUntilNextPeriod: 0,
      energyPercent: energy * 22,
      loadMultiplier: 0.9,
      coachingBannerVi:
        'Hôm nay mức sung sức thấp: Hệ thống tự động giảm ~10% mức tạ gợi ý, giữ 2 reps dự trữ (RIR 2) và ưu tiên máy dẫn hướng an toàn khớp.',
      nutritionTipVi:
        'Uống 300ml nước + 1 quả chuối trước tập 30 phút; tối nay ưu tiên ngủ đủ 7.5–8 tiếng để phục hồi Testosterone.',
      isDeloadRecommended: true,
      isHighSpinalLoadWarning,
      isMaleMode: true,
    };
  }

  if (energy === 5) {
    return {
      phase: 'ovulatory',
      phaseTitleVi: 'Đỉnh Phong Độ • Sẵn Sàng Phá PR',
      phaseShortVi: 'Đỉnh Sung Sức • PR',
      dayOfCycle: 0,
      daysUntilNextPeriod: 0,
      energyPercent: 100,
      loadMultiplier: 1.05,
      coachingBannerVi:
        'Thể lực đạt 5/5! Hãy khởi động kỹ 1–2 hiệp nhẹ ở bài đầu rồi tự tin tăng +2kg đến +2.5kg để bứt phá kỷ lục cá nhân (PR).',
      nutritionTipVi:
        'Nạp đủ Tinh bột hấp thu nhanh + 35–40g Protein ngay sau tập để tối đa hóa tổng hợp cơ bắp.',
      isDeloadRecommended: false,
      isHighSpinalLoadWarning,
      isMaleMode: true,
    };
  }

  return {
    phase: 'follicular',
    phaseTitleVi: 'Phong Độ Ổn Định • Tăng Tiến Đều',
    phaseShortVi: 'Sẵn Sàng Tập Nặng',
    dayOfCycle: 0,
    daysUntilNextPeriod: 0,
    energyPercent: energy === 4 ? 88 : 74,
    loadMultiplier: energy === 4 ? 1.02 : 1.0,
    coachingBannerVi:
      'Thể trạng tốt: Tập trung kiểm soát nhịp hạ tạ chậm 2–3 giây, siết đỉnh 1 giây và nghỉ 75–90 giây giữa các hiệp.',
    nutritionTipVi:
      'Chia đều lượng Đạm (Protein) thành 4 bữa và uống đủ 2.5–3 lít nước xuyên suốt ngày.',
    isDeloadRecommended: false,
    isHighSpinalLoadWarning,
    isMaleMode: true,
  };
}

/**
 * Resolves the female user's current menstrual cycle phase, day of cycle, deload multiplier,
 * and coaching guidance.
 */
export function resolveCycleStatus(
  cycle: GymCycleTrackingState,
  currentExercise?: GymExerciseDefinition,
  todayIso = new Date().toISOString().slice(0, 10)
): ResolvedCycleStatus {
  const cycleLen = Math.max(15, Math.min(60, cycle.cycleLengthDays || 28));
  const periodLen = Math.max(2, Math.min(12, cycle.periodDurationDays || 5));

  let dayOfCycle = 10;
  if (cycle.lastPeriodStartDate) {
    const startMs = Date.parse(`${cycle.lastPeriodStartDate}T00:00:00`);
    const todayMs = Date.parse(`${todayIso}T00:00:00`);
    if (Number.isFinite(startMs) && Number.isFinite(todayMs) && todayMs >= startMs) {
      const diffDays = Math.floor((todayMs - startMs) / (1000 * 60 * 60 * 24));
      dayOfCycle = (diffDays % cycleLen) + 1;
    }
  }

  let phase: GymCyclePhase = 'follicular';
  if (cycle.manualPhaseOverride && cycle.manualPhaseOverride !== 'auto') {
    phase = cycle.manualPhaseOverride;
    if (phase === 'menstrual') dayOfCycle = Math.min(dayOfCycle, periodLen);
    if (phase === 'ovulatory') dayOfCycle = Math.round(cycleLen - 14);
    if (phase === 'luteal') dayOfCycle = Math.max(cycleLen - 7, 21);
  } else {
    const ovulationCenter = Math.max(periodLen + 3, cycleLen - 14);
    if (dayOfCycle <= periodLen) {
      phase = 'menstrual';
    } else if (dayOfCycle < ovulationCenter - 1) {
      phase = 'follicular';
    } else if (dayOfCycle <= ovulationCenter + 1) {
      phase = 'ovulatory';
    } else {
      phase = 'luteal';
    }
  }

  const daysUntilNextPeriod = Math.max(1, cycleLen - dayOfCycle + 1);
  const hasPainSymptom =
    cycle.todaySymptoms.includes('cramps') ||
    cycle.todaySymptoms.includes('back_pain') ||
    cycle.todaySymptoms.includes('fatigue');

  const isLowEnergy = cycle.todayEnergyLevel <= 2;
  const isDeloadRecommended =
    phase === 'menstrual' || isLowEnergy || hasPainSymptom;

  const isHighSpinalLoadWarning = Boolean(
    currentExercise &&
      isDeloadRecommended &&
      HIGH_AXIAL_OR_ABDOMINAL_EXERCISE_IDS.has(currentExercise.id)
  );

  if (phase === 'menstrual') {
    return {
      phase,
      phaseTitleVi: 'Pha Hành Kinh (Kỳ Dâu)',
      phaseShortVi: 'Kỳ Dâu • Deload',
      dayOfCycle,
      daysUntilNextPeriod,
      energyPercent: Math.min(65, cycle.todayEnergyLevel * 15),
      loadMultiplier: 0.82,
      coachingBannerVi:
        'Cơ thể đang trong Kỳ Dâu: Tự động giảm ~15–20% mức tạ gợi ý. Ưu tiên cô lập cơ mông nhẹ nhàng (Hip Abductor / Hip Thrust nhẹ) và tránh gồng nén bụng quá gắt.',
      nutritionTipVi:
        'Bổ sung thực phẩm giàu Sắt & Magie (thịt bò nạc, rau bina, socola đen 70%) và uống nước ấm.',
      isDeloadRecommended: true,
      isHighSpinalLoadWarning,
    };
  }

  if (phase === 'ovulatory') {
    return {
      phase,
      phaseTitleVi: 'Pha Rụng Trứng (Đỉnh Sức Mạnh)',
      phaseShortVi: 'Đỉnh Sức Mạnh',
      dayOfCycle,
      daysUntilNextPeriod,
      energyPercent: isLowEnergy ? 70 : 100,
      loadMultiplier: isDeloadRecommended ? 0.9 : 1.05,
      coachingBannerVi: isDeloadRecommended
        ? 'Đang ở pha Rụng trứng nhưng hôm nay cơ thể hơi mỏi: Giữ mức tạ vừa sức và tập trung cảm nhận cơ.'
        : 'Estrogen đạt đỉnh giúp bạn khỏe nhất tháng! Hãy tự tin tăng nhẹ +2.5kg ở bài chủ lực nhưng nhớ khởi động kỹ khớp gối.',
      nutritionTipVi:
        'Tăng cường Protein (ức gà, cá hồi, trứng) và chất chống oxy hóa để phục hồi cơ nhanh.',
      isDeloadRecommended,
      isHighSpinalLoadWarning,
    };
  }

  if (phase === 'luteal') {
    return {
      phase,
      phaseTitleVi: 'Pha Hoàng Thể (Trước Kỳ / PMS)',
      phaseShortVi: 'Pha Hoàng Thể',
      dayOfCycle,
      daysUntilNextPeriod,
      energyPercent: isLowEnergy ? 55 : 78,
      loadMultiplier: isDeloadRecommended ? 0.85 : 0.95,
      coachingBannerVi:
        'Giai đoạn gần kỳ kinh cơ thể dễ giữ nước và nhanh mỏi hơn: Hãy duy trì mức tạ vừa phải (12–15 reps), nghỉ đủ 90s và không cần ép tạ quá nặng.',
      nutritionTipVi:
        'Giảm ăn mặn để đỡ tích nước, chia nhỏ bữa ăn với tinh bột hấp thu chậm (khoai lang, yến mạch) để giảm thèm ngọt.',
      isDeloadRecommended,
      isHighSpinalLoadWarning,
    };
  }

  return {
    phase: 'follicular',
    phaseTitleVi: 'Pha Nang Trứng (Năng Lượng Cao)',
    phaseShortVi: 'Nang Trứng • Sung Sức',
    dayOfCycle,
    daysUntilNextPeriod,
    energyPercent: isLowEnergy ? 68 : 92,
    loadMultiplier: isDeloadRecommended ? 0.88 : 1.05,
    coachingBannerVi: isDeloadRecommended
      ? 'Hôm nay năng lượng hơi thấp: Tập chậm rãi đúng kỹ thuật, ưu tiên kết nối thần kinh - cơ.'
      : 'Thời điểm vàng của chu kỳ để độ mông & tăng cơ! Cơ thể nhạy Insulin và phục hồi cực tốt.',
    nutritionTipVi:
      'Nạp đủ Carb tốt + Protein trước và sau buổi tập 60 phút để tối ưu phát triển vòng 3.',
    isDeloadRecommended,
    isHighSpinalLoadWarning,
  };
}

/**
 * Gender-aware dispatcher: returns Male Readiness status on `/gym/nam`
 * and Menstrual Cycle status on `/gym/nu`.
 */
export function resolveGenderReadinessStatus(
  gender: GymGenderMode,
  profile: Partial<GymFemaleBodyProfile>,
  cycle: GymCycleTrackingState,
  currentExercise?: GymExerciseDefinition
): ResolvedCycleStatus {
  if (gender === 'male') {
    return resolveMaleReadinessStatus(profile, currentExercise);
  }
  return resolveCycleStatus(cycle, currentExercise);
}

/**
 * Computes smart weight progression / deload / repeat recommendation for an exercise
 * combining Double Progression (actual rep completion + RIR + stall detection)
 * with readiness/cycle status. Backward-compatible when lastSessionSets is absent.
 */
export function computeSmartSetRecommendation(
  exercise: GymExerciseDefinition,
  savedLog: GymExerciseUserLog | undefined,
  cycleStatus: ResolvedCycleStatus,
  gender: GymGenderMode = cycleStatus.isMaleMode ? 'male' : 'female',
  options?: {
    goalLabel?: string;
    progressionMode?: 'double' | 'linear';
  }
): SmartSetRecommendation {
  const baseWeightKg =
    savedLog?.weightKg ?? getGenderDefaultWeightKg(exercise, gender);

  if (baseWeightKg <= 0) {
    return {
      recommendedWeightKg: 0,
      baseWeightKg: 0,
      adjustmentCause: 'repeat',
      badgeTextVi: 'Trọng lượng cơ thể',
      reasonVi: 'Tập trung nhịp thở và biên độ giãn cơ tối đa.',
    };
  }

  const isDumbbell = /quả/i.test(exercise.weightUnitLabel);
  const step = isDumbbell
    ? baseWeightKg < 10
      ? 1
      : 2
    : exercise.equipmentStepKg && exercise.equipmentStepKg > 0
      ? Math.min(2.5, exercise.equipmentStepKg)
      : 2.5;

  if (cycleStatus.isDeloadRecommended) {
    const deloaded = roundToEquipmentStep(
      baseWeightKg * cycleStatus.loadMultiplier,
      exercise
    );
    const reasonLabel = cycleStatus.isMaleMode
      ? `Giảm nhẹ từ ${baseWeightKg}kg xuống ${deloaded}kg để bảo vệ khớp khi năng lượng thấp.`
      : `Giảm nhẹ từ ${baseWeightKg}kg xuống ${deloaded}kg để phù hợp thể trạng & chu kỳ hôm nay.`;
    return {
      recommendedWeightKg: deloaded,
      baseWeightKg,
      adjustmentCause: 'deload',
      badgeTextVi: `Deload gợi ý: ${deloaded}kg`,
      reasonVi: reasonLabel,
    };
  }

  const mode = options?.progressionMode ?? 'double';
  const prevWorkingSets = (savedLog?.lastSessionSets || []).filter(
    (s) => s.completed && !s.isWarmup && s.setType !== 'warmup'
  );

  // Stall-triggered tactical deload (3+ consecutive stalled sessions)
  if ((savedLog?.stalledSessionsCount || 0) >= 3) {
    const resetWeight = roundToEquipmentStep(baseWeightKg * 0.9, exercise);
    return {
      recommendedWeightKg: resetWeight,
      baseWeightKg,
      adjustmentCause: 'deload',
      badgeTextVi: `Phá chững: ${resetWeight}kg`,
      reasonVi: `Bạn đã chững tạ ${savedLog?.stalledSessionsCount} buổi liên tiếp ở ${baseWeightKg}kg → giảm nhịp xuống ${resetWeight}kg (Deload -10%) để tích đà bật PR tuần sau.`,
    };
  }

  // Real Double Progression when last session working sets exist
  if (mode === 'double' && prevWorkingSets.length > 0) {
    const { minReps, maxReps } = parseRepRange(options?.goalLabel || exercise.reps);
    const minAchieved = Math.min(...prevWorkingSets.map((s) => s.reps || 0));
    const allHitTop = prevWorkingSets.every((s) => (s.reps || 0) >= maxReps);
    const anyMissedMin = prevWorkingSets.some((s) => (s.reps || 0) < minReps);

    const rirSamples = prevWorkingSets
      .map((s) => s.rir)
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
    const avgRir =
      rirSamples.length > 0
        ? rirSamples.reduce((acc, v) => acc + v, 0) / rirSamples.length
        : null;

    if (anyMissedMin) {
      return {
        recommendedWeightKg: baseWeightKg,
        baseWeightKg,
        adjustmentCause: 'repeat',
        badgeTextVi: `Giữ vững: ${baseWeightKg}kg`,
        reasonVi: `Buổi trước có hiệp hụt mục tiêu (${minAchieved}/${minReps} lần) → tuyệt đối không lên tạ vội, giữ ${baseWeightKg}kg để chinh phục đủ ${minReps}–${maxReps} lần.`,
        targetRepHintVi: `Mục tiêu: đạt tối thiểu ${minReps} lần ở mọi hiệp`,
      };
    }

    if (allHitTop && (avgRir === null || avgRir >= 1)) {
      const progressed = roundToEquipmentStep(baseWeightKg + step, exercise);
      return {
        recommendedWeightKg: progressed,
        baseWeightKg,
        adjustmentCause: 'progression',
        badgeTextVi: `Lên tạ: ${progressed}kg`,
        reasonVi:
          avgRir !== null
            ? `Double Progression: Buổi trước chạm đỉnh ${maxReps} lần (còn dư trung bình RIR ${avgRir.toFixed(1)}) → tăng lên ${progressed}kg và quay về ${minReps} lần!`
            : `Double Progression: Buổi trước đạt đủ đỉnh ${maxReps} lần ở cả ${prevWorkingSets.length} hiệp → tăng lên ${progressed}kg và tập từ ${minReps} lần!`,
        targetRepHintVi: `Mục tiêu mức tạ mới: ${minReps}–${Math.min(maxReps, minReps + 2)} lần`,
      };
    }

    if (allHitTop && avgRir !== null && avgRir < 1) {
      return {
        recommendedWeightKg: baseWeightKg,
        baseWeightKg,
        adjustmentCause: 'repeat',
        badgeTextVi: `Củng cố: ${baseWeightKg}kg`,
        reasonVi: `Buổi trước chạm ${maxReps} lần nhưng đã kéo sát ngưỡng kiệt sức (RIR ${avgRir.toFixed(1)}) → giữ ${baseWeightKg}kg thêm 1 buổi cho chắc khớp trước khi lên tạ.`,
        targetRepHintVi: `Mục tiêu: giữ ${maxReps} lần nhưng nhẹ hơn (RIR 1–2)`,
      };
    }

    const nextTargetRep = Math.min(maxReps, minAchieved + 1);
    return {
      recommendedWeightKg: baseWeightKg,
      baseWeightKg,
      adjustmentCause: 'repeat',
      badgeTextVi: `Giữ ${baseWeightKg}kg • +1 lần`,
      reasonVi: `Double Progression: Giữ mức ${baseWeightKg}kg và cố gắng nâng từ ${minAchieved} lên ${nextTargetRep} lần mỗi hiệp (chạm đủ ${maxReps} lần sẽ tự động báo lên tạ).`,
      targetRepHintVi: `Mục tiêu hôm nay: ${nextTargetRep}–${maxReps} lần`,
    };
  }

  if (savedLog && cycleStatus.loadMultiplier > 1) {
    const progressed = roundToEquipmentStep(baseWeightKg + step, exercise);
    const reasonVi = cycleStatus.isMaleMode
      ? `Buổi trước đã tập ${baseWeightKg}kg tốt • Hôm nay sung sức, hãy thử lên ${progressed}kg!`
      : `Buổi trước đã tập ${baseWeightKg}kg tốt • Pha ${cycleStatus.phaseShortVi} thuận lợi để tăng nhẹ mức tạ.`;

    return {
      recommendedWeightKg: progressed,
      baseWeightKg,
      adjustmentCause: 'progression',
      badgeTextVi: `Thử lên: ${progressed}kg`,
      reasonVi,
    };
  }

  return {
    recommendedWeightKg: baseWeightKg,
    baseWeightKg,
    adjustmentCause: 'repeat',
    badgeTextVi: `Duy trì: ${baseWeightKg}kg`,
    reasonVi: `Giữ mức tạ chuẩn ${baseWeightKg}kg, kiểm soát nhịp hạ tạ 2–3 giây để ăn sâu vào cơ mục tiêu.`,
  };
}

/**
 * Estimates workout duration (minutes) and calories burned based on user's body weight
 * and completed exercises in the active split day.
 */
export function computeSessionEnergyStats(
  dayExercises: GymExerciseDefinition[],
  completedIdsToday: string[],
  profile: GymFemaleBodyProfile
): SessionEnergyStats {
  const totalCount = Math.max(1, dayExercises.length);
  const doneCount = dayExercises.filter((e) =>
    completedIdsToday.includes(e.id)
  ).length;

  const weightFactor = Math.max(40, Math.min(115, profile.weightKg || 50)) / 52;
  const estimatedMinutes = totalCount * 6;
  const trainedMinutesToday =
    doneCount > 0 ? doneCount * 6 : Math.min(12, estimatedMinutes);

  const kcalPerExercise = Math.round(38 * weightFactor);
  const estimatedTotalKcal = totalCount * kcalPerExercise;
  const burnedKcalToday = doneCount * kcalPerExercise;
  const completionPercent = Math.round((doneCount / totalCount) * 100);

  const activeKcal = burnedKcalToday > 0 ? burnedKcalToday : estimatedTotalKcal;
  const isMale = profile.gender === 'male';

  let funEquivalenceVi = isMale
    ? '≈ 2 quả trứng gà & 1 quả chuối'
    : '≈ 1 quả táo & 1 hộp sữa chua Hy Lạp';
  if (activeKcal >= 260) {
    funEquivalenceVi = isMale
      ? '≈ 1.5 chén cơm trắng đầy hoặc 1 tô phở nhỏ'
      : '≈ 1 ly trà sữa ít đường size M';
  } else if (activeKcal >= 160) {
    funEquivalenceVi = isMale
      ? '≈ 1 ổ bánh mì thịt nướng vừa'
      : '≈ 1 chiếc bánh croissant bơ';
  }

  return {
    estimatedMinutes,
    trainedMinutesToday,
    estimatedTotalKcal,
    burnedKcalToday,
    completionPercent,
    funEquivalenceVi,
  };
}
