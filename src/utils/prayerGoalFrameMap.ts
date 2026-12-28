import moment from "moment-hijri";
import type {
  FiveDailyPrayerSlot,
  FiveDailyPrayerSlotKey,
  PrayerGoalFrameData,
  PrayerGoalFrameDay,
  SunnahRawatibSlotConfig,
} from "@/src/api/queries/useGetPrayerGoalFrame";
import type { TahiyatUlWudhuDayProgress } from "@/components/molecules/TahiyatUlWudhuWeeklyProgressDashboard";
import type { DayProgress } from "@/components/molecules/WeeklyProgressDashboard";
import type { PrayerStatus } from "@/components/molecules/PrayerProgressTrackerRing";
import type {
  SunnahPrayerConfig,
  SunnahPrayerId,
} from "@/components/molecules/SunnahRawatibDayRing";
import type { SunnahRawatibDayProgress } from "@/components/molecules/SunnahRawatibWeeklyProgressDashboard";
import type { QiyamDayProgress } from "@/components/molecules/QiyamWeeklyProgressDashboard";

const FIVE_DAILY_SLOT_ORDER: FiveDailyPrayerSlotKey[] = [
  "FAJR",
  "DHUHR",
  "ASR",
  "MAGHRIB",
  "ISHA",
];

export function formatPrayerFrameWeekRange(weekStart: string, weekEnd: string) {
  const start = moment(weekStart, "YYYY-MM-DD");
  const end = moment(weekEnd, "YYYY-MM-DD");
  if (!start.isValid() || !end.isValid()) return "";
  if (start.month() === end.month()) {
    return `${start.format("MMM D")} — ${end.format("D")}`;
  }
  return `${start.format("MMM D")} — ${end.format("MMM D")}`;
}

/** True when the viewed week includes today or is entirely in the future. */
export function isPrayerFrameWeekCurrentOrFuture(
  frame: PrayerGoalFrameData,
): boolean {
  const today = moment().format("YYYY-MM-DD");
  const weekEnd = String(frame.cycle.weekEnd ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(weekEnd) && weekEnd >= today) return true;
  const weekStart = String(frame.cycle.weekStart ?? "").slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(weekStart) && weekStart > today) return true;
  return frame.week.days.some((day) => Boolean(day.isToday));
}

/**
 * Forward week chevron: never advance past the calendar current week.
 */
export function canNavigatePrayerFrameWeekNext(
  frame: PrayerGoalFrameData,
): boolean {
  if (isPrayerFrameWeekCurrentOrFuture(frame)) return false;
  return frame.cycle.weekNumber < frame.cycle.totalWeeks;
}

/**
 * Flow-card titles from the API often include "2-Rak'ah". Strip that so cards
 * read e.g. "50 Prayers + Witr..." instead of "50 2-Rak'ah Prayers + Witr...".
 */
export function formatPrayerGoalFlowCardLabel(label: string): string {
  if (!label) return label;
  return label
    .replace(/\b2[\s-]*[Rr]ak['’]?ahs?\b/g, "")
    .replace(/\b2[\s-]*[Rr]akahs?\b/g, "")
    .replace(/\bركعتين\b/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,+])/g, " $1")
    .trim();
}

/** Prefer calendar date so past empty days are never treated as future. */
function resolveIsFutureDay(day: PrayerGoalFrameDay): boolean {
  if (day.isToday) return false;
  if (day.date) {
    const date = moment(day.date, "YYYY-MM-DD");
    if (date.isValid()) return date.isAfter(moment(), "day");
  }
  return Boolean(day.isFuture || day.isFutureDay);
}

export function mapPrayerFrameWeekDays(
  frame: PrayerGoalFrameData,
): TahiyatUlWudhuDayProgress[] {
  return frame.week.days.map((day) => {
    const count = day.count ?? day.totalLogged ?? 0;
    const isFuture = resolveIsFutureDay(day);
    return {
      day: day.dayLabel,
      prayersLogged: count,
      isLogged: !isFuture && count > 0,
      isBestDay: Boolean(day.isBestDay),
      // Backend can flag future days of an open period; never show those, so
      // future days use the normal future colours like every other goal.
      isMenstruation: !isFuture && Boolean(day.isMenstruationDay),
      isFuture,
      isToday: day.isToday,
      date: day.date,
    };
  });
}

function normalizeQiyamDayGender(
  day: PrayerGoalFrameDay,
  fallback: "male" | "female",
): "male" | "female" {
  const raw = day.gender;
  if (!raw) return fallback;
  return String(raw).toUpperCase() === "FEMALE" ? "female" : "male";
}

function normalizeQiyamLoggedTime(
  day: PrayerGoalFrameDay,
): QiyamDayProgress["loggedTime"] | undefined {
  if (day.afterIsha !== undefined || day.beforeFajr !== undefined) {
    const prayedAfterIsha = Boolean(day.afterIsha);
    const prayedBeforeFajr = Boolean(day.beforeFajr);
    if (prayedAfterIsha || prayedBeforeFajr) {
      if (prayedAfterIsha && prayedBeforeFajr) return "both";
      if (prayedBeforeFajr) return "before-fajr";
      return "after-isha";
    }
  }

  const raw = day.prayerTiming ?? day.loggedTiming ?? day.timing;
  if (raw) {
    const normalized = String(raw).toUpperCase().replace(/-/g, "_");
    if (normalized === "BOTH" || normalized.includes("BOTH")) return "both";
    if (
      normalized.includes("BEFORE") ||
      normalized.includes("FAJR") ||
      normalized.includes("TAHAJJUD")
    ) {
      return "before-fajr";
    }
    if (normalized.includes("ISHA") || normalized.includes("AFTER")) {
      return "after-isha";
    }
  }

  const slots = day.slots as Record<string, unknown> | undefined;
  const prayedAfterIsha = Boolean(slots?.AFTER_ISHA ?? slots?.afterIsha);
  const prayedBeforeFajr = Boolean(
    slots?.BEFORE_FAJR ?? slots?.beforeFajr ?? slots?.TAHAJJUD,
  );
  if (prayedAfterIsha && prayedBeforeFajr) return "both";
  if (prayedBeforeFajr) return "before-fajr";
  if (prayedAfterIsha) return "after-isha";
  return undefined;
}

function resolveQiyamWitrPending(day: PrayerGoalFrameDay, hasLog: boolean) {
  if (!hasLog) return false;
  if (day.witrLogged === true) return false;
  if (day.witrLogged === false) return true;
  if (day.isWitrPending === true || day.witrPending === true) return true;
  if (day.concludedWithWitr === false) return true;
  return false;
}

function resolveQiyamMissedFlags(
  day: PrayerGoalFrameDay,
  isFlexibleGoal: boolean,
  isFuture: boolean,
  hasLog: boolean,
): { isMissedStrict: boolean; isMissedFlexible: boolean } {
  if (isFuture || hasLog || day.isMenstruationDay) {
    return { isMissedStrict: false, isMissedFlexible: false };
  }

  if (day.isMissedStrict === true || day.isMissedCommitted === true) {
    return { isMissedStrict: true, isMissedFlexible: false };
  }
  if (day.isMissedFlexible === true) {
    return { isMissedStrict: false, isMissedFlexible: true };
  }

  const status = (day.status ?? "").toUpperCase().replace(/-/g, "_");
  if (status === "MISSED_STRICT" || status === "MISSED_COMMITTED") {
    return { isMissedStrict: true, isMissedFlexible: false };
  }
  if (status === "MISSED_FLEXIBLE") {
    return { isMissedStrict: false, isMissedFlexible: true };
  }

  if (!day.isToday && !isFuture && countIsZero(day) && !day.isMenstruationDay) {
    return isFlexibleGoal
      ? { isMissedStrict: false, isMissedFlexible: true }
      : { isMissedStrict: true, isMissedFlexible: false };
  }

  return { isMissedStrict: false, isMissedFlexible: false };
}

function countIsZero(day: PrayerGoalFrameDay) {
  const count = day.count ?? day.totalLogged ?? 0;
  return count <= 0;
}

/** Flexible Qiyam goal: `goal.isFlexible` (frame API) with legacy `qiyamConfig` fallback. */
export function resolveQiyamFrameIsFlexible(
  frame: Pick<PrayerGoalFrameData, "goal" | "qiyamConfig">,
): boolean {
  return Boolean(frame.goal.isFlexible ?? frame.qiyamConfig?.isFlexible);
}

/** Map prayer frame week days for the Qiyam al Layl dashboard. */
export function mapQiyamFrameWeekDays(
  frame: PrayerGoalFrameData,
  options?: { gender?: "male" | "female" },
): QiyamDayProgress[] {
  const isFlexibleGoal = resolveQiyamFrameIsFlexible(frame);
  const gender = options?.gender ?? "male";

  return frame.week.days.map((day) => {
    const count = day.count ?? day.totalLogged ?? 0;
    const isFuture = resolveIsFutureDay(day);
    const hasActivity =
      count > 0 ||
      Boolean(day.afterIsha) ||
      Boolean(day.beforeFajr) ||
      Boolean(day.witrLogged);
    const hasLog = !isFuture && hasActivity;
    let loggedTime = hasLog
      ? (normalizeQiyamLoggedTime(day) ?? undefined)
      : undefined;
    if (hasLog && !loggedTime) {
      loggedTime = "after-isha";
    }
    const missed = resolveQiyamMissedFlags(
      day,
      isFlexibleGoal,
      isFuture,
      hasLog,
    );

    return {
      day: day.dayLabel,
      date: day.date,
      prayersLogged: count,
      isLogged: hasLog,
      isBestDay: Boolean(day.isBestDay),
      isMenstruation: Boolean(day.isMenstruationDay),
      isFuture,
      isToday: Boolean(day.isToday),
      loggedTime,
      gender: normalizeQiyamDayGender(day, gender),
      isWitrPending: resolveQiyamWitrPending(day, hasLog),
      isMissedStrict: missed.isMissedStrict,
      isMissedFlexible: missed.isMissedFlexible,
    };
  });
}

function clampSlotCount(value: number | undefined): number {
  if (typeof value !== "number" || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(5, Math.round(value)));
}

function mapFiveDailySlotToStatus(
  slot: FiveDailyPrayerSlot | undefined,
): PrayerStatus {
  if (!slot) return "none";
  if (slot.isMenstruationSlot) return "menstruation";
  // Auto-qadha often arrives with logged:false + wasQadha/isAutoQadha:true.
  // Treat those as missed (orange) before the logged gate.
  if (slot.wasQadha || slot.isAutoQadha) return "missed";
  if (!slot.logged) return "none";
  if (slot.wasCongregational) return "congregation";
  if (slot.prayedOnTime) return "onTime";
  return "missed";
}

function mapFiveDailyStatusesFromCounts(
  day: PrayerGoalFrameDay,
): PrayerStatus[] {
  if (day.allFiveOnTime) {
    return ["onTime", "onTime", "onTime", "onTime", "onTime"];
  }

  const onTime = clampSlotCount(day.slotsOnTime);
  const qadha = Math.min(
    5 - onTime,
    Math.max(
      clampSlotCount(day.slotsQadha),
      clampSlotCount(day.slotsAutoQadha),
    ),
  );
  const statuses: PrayerStatus[] = [];
  for (let i = 0; i < onTime; i += 1) statuses.push("onTime");
  for (let i = 0; i < qadha; i += 1) statuses.push("missed");
  while (statuses.length < 5) statuses.push("none");
  return statuses;
}

/**
 * Map one Five Daily frame/home day → weekly ring progress.
 * Colors (Figma):
 * - menstruation → red (only when `slot.isMenstruationSlot` is true)
 * - qadha → orange (missed)
 * - congregational → teal
 * - on-time → white today / green past (ring chooses via isToday)
 * - empty → dim arc
 */
export function mapFiveDailyFrameDayProgress(
  day: PrayerGoalFrameDay,
): DayProgress {
  const isFuture = resolveIsFutureDay(day);
  const isToday = Boolean(day.isToday);

  if (day.slots) {
    const statuses = FIVE_DAILY_SLOT_ORDER.map((key) =>
      mapFiveDailySlotToStatus(day.slots?.[key]),
    );
    const hasUserLog = FIVE_DAILY_SLOT_ORDER.some(
      (key) => day.slots?.[key]?.logged === true,
    );
    const hasMenstruationArc = statuses.some((s) => s === "menstruation");

    return {
      day: day.dayLabel,
      date: day.date,
      // Per-slot statuses only — never paint all 5 red from day.isMenstruationDay.
      statuses,
      hasUserLog,
      isToday,
      isFuture,
      isMenstruating: hasMenstruationArc,
    };
  }

  if (isFuture) {
    return {
      day: day.dayLabel,
      date: day.date,
      statuses: ["none", "none", "none", "none", "none"],
      hasUserLog: false,
      isToday: false,
      isFuture: true,
      isMenstruating: false,
    };
  }

  const onTime = clampSlotCount(day.slotsOnTime);
  const autoQadha = clampSlotCount(day.slotsAutoQadha);
  const qadha = clampSlotCount(day.slotsQadha);
  // User-logged qadha is typically slotsQadha beyond auto-qadha.
  const hasUserLog =
    Boolean(day.allFiveOnTime) || onTime > 0 || qadha > autoQadha;

  return {
    day: day.dayLabel,
    date: day.date,
    statuses: mapFiveDailyStatusesFromCounts(day),
    hasUserLog,
    isToday,
    isFuture: false,
    isMenstruating: false,
  };
}

/** Five Daily frame week: always 5 arcs from FAJR→ISHA slots. */
export function mapFiveDailyFrameWeekDays(
  frame: PrayerGoalFrameData,
): DayProgress[] {
  return frame.week.days.map(mapFiveDailyFrameDayProgress);
}

/** Home `obligatoryPrayers.card.days` — same shape as prayer frame days. */
export function mapFiveDailyDaysToWeekProgress(
  days: PrayerGoalFrameDay[],
): DayProgress[] {
  return days.map(mapFiveDailyFrameDayProgress);
}

function sunnahPrayersPerDayToWeight(prayersPerDay: number): 1 | 2 {
  return prayersPerDay === 2 ? 2 : 1;
}

/** After Dhuhr: 1 or 2 prayers/day from frame slotConfig. */
export function getSunnahAfterDhuhrPrayersPerDay(
  slotConfig?: SunnahRawatibSlotConfig | null,
): 1 | 2 {
  const raw =
    slotConfig?.afterDhuhrPrayersPerDay ?? slotConfig?.afterDhuhrRakahOption;
  return raw === 2 ? 2 : 1;
}

/**
 * Before Asr: 0 (off), 1, or 2 prayers/day from frame slotConfig.
 */
export function getSunnahBeforeAsrPrayersPerDay(
  slotConfig?: SunnahRawatibSlotConfig | null,
): 0 | 1 | 2 {
  if (slotConfig?.beforeAsrEnabled === false) return 0;
  if (slotConfig?.beforeAsrPrayersPerDay != null) {
    const v = slotConfig.beforeAsrPrayersPerDay;
    if (v <= 0) return 0;
    if (v >= 2) return 2;
    return 1;
  }
  // Legacy: enabled flag + rakah option
  if (
    slotConfig?.beforeAsrEnabled ||
    slotConfig?.beforeAsrRakahOption != null
  ) {
    return slotConfig.beforeAsrRakahOption === 2 ? 2 : 1;
  }
  return 0;
}

/**
 * Arc set for Sunnah Rawatib day rings from frame `slotConfig`.
 * `weight` = prayers/day (1 or 2) → proportional arc length + fill target.
 * Before Asr omitted when prayers/day is 0.
 * Order clockwise from ~1 o'clock: Before Fajr → After Isha.
 */
export function buildSunnahGoalFromSlotConfig(
  slotConfig?: SunnahRawatibSlotConfig | null,
): SunnahPrayerConfig[] {
  const afterDhuhr = getSunnahAfterDhuhrPrayersPerDay(slotConfig);
  const beforeAsr = getSunnahBeforeAsrPrayersPerDay(slotConfig);

  const goal: SunnahPrayerConfig[] = [
    { id: "before_fajr", weight: 1 },
    // Always two prayers/day in the monthly goal.
    { id: "before_dhuhr", weight: 2 },
    {
      id: "after_dhuhr",
      weight: sunnahPrayersPerDayToWeight(afterDhuhr),
    },
  ];

  if (beforeAsr > 0) {
    goal.push({
      id: "before_asr",
      weight: sunnahPrayersPerDayToWeight(beforeAsr),
    });
  }

  goal.push(
    { id: "after_maghrib", weight: 1 },
    { id: "after_isha", weight: 1 },
  );

  return goal;
}

const SUNNAH_UI_TO_API_SLOT: Record<SunnahPrayerId, string> = {
  before_fajr: "BEFORE_FAJR",
  before_dhuhr: "BEFORE_DHUHR",
  after_dhuhr: "AFTER_DHUHR",
  before_asr: "BEFORE_ASR",
  after_maghrib: "AFTER_MAGHRIB",
  after_isha: "AFTER_ISHA",
};

type SunnahSlotFrameRead = {
  /** User-logged prayer units when known (0 = none). */
  userUnits: number | undefined;
  /** System marked this window as missed/qadha. */
  isAutoQadha: boolean;
  isMenstruation: boolean;
};

function readSunnahSlotFrameState(
  slots: PrayerGoalFrameDay["slots"],
  prayerId: SunnahPrayerId,
): SunnahSlotFrameRead {
  if (!slots) {
    return { userUnits: undefined, isAutoQadha: false, isMenstruation: false };
  }
  const apiKey = SUNNAH_UI_TO_API_SLOT[prayerId];
  const raw = (slots as Record<string, unknown>)[apiKey];
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return {
      userUnits: Math.max(0, raw),
      isAutoQadha: false,
      isMenstruation: false,
    };
  }
  if (raw && typeof raw === "object") {
    const slot = raw as {
      logged?: boolean;
      loggedCount?: number;
      count?: number;
      completed?: number;
      wasQadha?: boolean;
      isAutoQadha?: boolean;
      isMenstruationSlot?: boolean;
    };
    if (slot.isMenstruationSlot) {
      return {
        userUnits: undefined,
        isAutoQadha: false,
        isMenstruation: true,
      };
    }
    let userUnits: number | undefined;
    if (
      typeof slot.loggedCount === "number" &&
      Number.isFinite(slot.loggedCount)
    ) {
      userUnits = Math.max(0, slot.loggedCount);
    } else if (typeof slot.count === "number" && Number.isFinite(slot.count)) {
      userUnits = Math.max(0, slot.count);
    } else if (
      typeof slot.completed === "number" &&
      Number.isFinite(slot.completed)
    ) {
      userUnits = Math.max(0, slot.completed);
    } else if (slot.logged === true) {
      userUnits = 1;
    } else if (slot.logged === false) {
      userUnits = 0;
    }
    return {
      userUnits,
      isAutoQadha: Boolean(slot.wasQadha || slot.isAutoQadha),
      isMenstruation: false,
    };
  }
  return { userUnits: undefined, isAutoQadha: false, isMenstruation: false };
}

function readSunnahIsMenstruationSlot(
  slots: PrayerGoalFrameDay["slots"],
  prayerId: SunnahPrayerId,
): boolean {
  return readSunnahSlotFrameState(slots, prayerId).isMenstruation;
}

function readSunnahAutoQadhaUnits(
  autoQadhaSlots: PrayerGoalFrameDay["autoQadhaSlots"],
  prayerId: SunnahPrayerId,
): number | undefined {
  if (!autoQadhaSlots) return undefined;
  const apiKey = SUNNAH_UI_TO_API_SLOT[prayerId];
  const raw = autoQadhaSlots[apiKey as keyof typeof autoQadhaSlots];
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.max(0, raw);
  }
  return undefined;
}

/**
 * Map frame day `slots` + `autoQadhaSlots` → ring `logged` units (1 unit = one 2-rak'ah prayer).
 * - Future days: empty → dim arcs (menstruation handled separately)
 * - Menstruation day: no qadha fill (red arcs come from menstruationByPrayer)
 * - Today: logged → green; auto-qadha (window passed) → yellow; not-yet-due → bright white
 * - Past: logged → green; auto-qadha / unlogged → yellow (qadha)
 *
 * Important: `logged: false` / `count: 0` alone is NOT qadha on today —
 * future windows (e.g. Maghrib/Isha while it is still Asr) stay upcoming.
 */
function mapSunnahLoggedFromDay(
  day: PrayerGoalFrameDay,
  goal: SunnahPrayerConfig[],
): Partial<Record<SunnahPrayerId, number>> {
  const isFuture = resolveIsFutureDay(day);
  if (isFuture) return {};
  // Whole-day menstruation — do not paint missed/qadha yellow.
  if (day.isMenstruationDay) return {};

  const logged: Partial<Record<SunnahPrayerId, number>> = {};

  for (const prayer of goal) {
    const slotState = readSunnahSlotFrameState(day.slots, prayer.id);
    if (slotState.isMenstruation) {
      continue;
    }

    const autoQadhaUnits = readSunnahAutoQadhaUnits(
      day.autoQadhaSlots,
      prayer.id,
    );
    const isAutoQadha =
      slotState.isAutoQadha ||
      (autoQadhaUnits !== undefined && autoQadhaUnits > 0);
    const userUnits = slotState.userUnits;

    if (userUnits !== undefined && userUnits > 0) {
      logged[prayer.id] = Math.min(prayer.weight, userUnits);
    } else if (isAutoQadha) {
      // Window already passed / system miss — yellow qadha.
      logged[prayer.id] = 0;
    } else if (!day.isToday) {
      // Past day — unlogged slots use qadha color (including no-activity days).
      logged[prayer.id] = 0;
    }
    // Today + not logged + not auto-qadha → leave undefined (upcoming bright arc).
  }

  return logged;
}

/**
 * Menstruation arcs for Sunnah:
 * 1) Prefer per-slot `isMenstruationSlot` when present (same as five daily).
 * 2) Else if `isMenstruationDay` (current Sunnah payload — empty slots),
 *    mark every goal window red for that day.
 */
function mapSunnahMenstruationFromDay(
  day: PrayerGoalFrameDay,
  goal: SunnahPrayerConfig[],
): Partial<Record<SunnahPrayerId, boolean>> {
  const menstruation: Partial<Record<SunnahPrayerId, boolean>> = {};
  let hasSlotFlags = false;

  for (const prayer of goal) {
    if (readSunnahIsMenstruationSlot(day.slots, prayer.id)) {
      menstruation[prayer.id] = true;
      hasSlotFlags = true;
    }
  }

  if (hasSlotFlags) return menstruation;

  if (day.isMenstruationDay) {
    for (const prayer of goal) {
      menstruation[prayer.id] = true;
    }
  }

  return menstruation;
}

/**
 * Map frame week days for Sunnah Rawatib rings.
 * Arc geometry from `slotConfig`; fills from day.slots and day.autoQadhaSlots.
 * Day total prefers `count` / `totalLogged`.
 */
export function mapSunnahFrameWeekDays(
  frame: PrayerGoalFrameData,
): SunnahRawatibDayProgress[] {
  const goal = buildSunnahGoalFromSlotConfig(frame.slotConfig);

  return frame.week.days.map((day) => {
    const count = day.count ?? day.totalLogged ?? 0;
    const isFuture = resolveIsFutureDay(day);
    const menstruationByPrayer = mapSunnahMenstruationFromDay(day, goal);

    return {
    day: day.dayLabel,
      date: day.date,
      isToday: Boolean(day.isToday),
      isFuture,
      count,
      data: {
        goal,
        logged: mapSunnahLoggedFromDay(day, goal),
        menstruationByPrayer,
        isToday: Boolean(day.isToday),
      },
    };
  });
}

export function getPrayerFrameTodayIndex(frame: PrayerGoalFrameData): number {
  const todayIndex = frame.week.days.findIndex((day) => day.isToday);
  return todayIndex >= 0 ? todayIndex : frame.week.days.length - 1;
}

export function getPrayerFrameWeekFraction(frame: PrayerGoalFrameData): string {
  return `${frame.cycle.weekNumber}/${frame.cycle.totalWeeks}`;
}

/**
 * Streak shown on the weekly dashboard for the viewed week.
 * Prefer `week.bestStreak` (that week's peak); fall back to `currentStreak`.
 */
export function getPrayerFrameWeekStreakDays(frame: PrayerGoalFrameData): number {
  const best = frame.week.bestStreak;
  if (typeof best === "number" && Number.isFinite(best)) {
    return Math.max(0, best);
  }
  return Math.max(0, frame.week.currentStreak ?? 0);
}

export type PrayerGoalFrameStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export type PrayerFrameBadge = {
  text: string;
  type: "in-progress" | "completed" | "not-started";
};

export function normalizePrayerGoalFrameStatus(
  status: string | undefined | null,
): PrayerGoalFrameStatus {
  const normalized = (status ?? "NOT_STARTED").toUpperCase().replace(/-/g, "_");
  if (normalized === "IN_PROGRESS") return "IN_PROGRESS";
  if (normalized === "COMPLETED") return "COMPLETED";
  return "NOT_STARTED";
}

type PrayerFrameTranslate = (
  key: string,
  options?: Record<string, string | number>,
) => string;

export function getPrayerFrameAchievementLabel(
  frame: PrayerGoalFrameData,
  t: PrayerFrameTranslate,
): PrayerFrameBadge {
  const status = normalizePrayerGoalFrameStatus(frame.goal.status);
  const pct = frame.goal.achievementPct ?? 0;
  const completed = frame.goal.completedCount ?? 0;

  if (status === "COMPLETED" || pct >= 100) {
        return {
          text: t("progressLogging.fullyAchieved"),
          type: "completed",
        };
      }

  if (completed > 0 || pct > 0) {
      return {
        text: t("progressLogging.inProgress"),
        type: "in-progress",
      };
  }

  return {
    text: t("progressLogging.notStarted"),
    type: "not-started",
  };
}

/**
 * Show VIEW INSIGHTS when:
 * 1) the goal ring is at 100% (goal completed), or
 * 2) today is on/after the last day of the 28-day cycle.
 */
export function prayerFrameShowsInsights(frame: PrayerGoalFrameData): boolean {
  const pct = frame.goal.achievementPct ?? 0;
  if (pct >= 100) return true;

  const status = normalizePrayerGoalFrameStatus(frame.goal.status);
  if (status === "COMPLETED") return true;

  const cycleEnd = frame.cycle?.cycleEnd;
  if (cycleEnd) {
    const today = moment().format("YYYY-MM-DD");
    const end = moment(cycleEnd).format("YYYY-MM-DD");
    if (end && today >= end) return true;
  }

  return false;
}

/** Compact ring inner label, e.g. "25 prayers" — pair with weeklyProgress_goalLabel i18n. */
export function getPrayerFrameRingGoalCountLabel(
  frame: PrayerGoalFrameData,
  unitLabel: string,
): string {
  const count = frame.goal.targetCount ?? 0;
  const label = count === 1 ? unitLabel.replace(/s$/, "") : unitLabel;
  return `${count} ${label}`;
}
