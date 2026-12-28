/**
 * CalendarGrid — shared calendar grid used by all calendar screens.
 *
 * Handles per-mode day-cell rendering:
 *   dob        — full month, tap to select a date
 *   ramadan    — 28-day window, orange ring on markedDates (missed fasts)
 *   dawood     — 28-day window, #439CB8 ring on every-other-day based on dawoodStartDay
 *   mon_thu    — 28-day window, seagreen ring on Mon/Thu; orange ring on markedDates
 *   white_days    — 28-day window, white ring on Hijri 13/14/15; other days optionally dimmed
 *   planned_all      — 28-day window, all planned fast types at full opacity (dashboard)
 *   planned_progress — 28-day window, completed/missed/planned states per fast day
 *
 * The parent screen owns the surrounding chrome (legend, nav row, buttons etc.)
 * and passes `currentDate` (the month to display as "YYYY-MM-DD").
 */

import { Colors } from "@/constants/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import type { ReactNode } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
  TextStyle,
} from "react-native";
import moment from "moment-hijri";
import { fonts } from "@/assets/fonts";
import { FontAwesome } from "@expo/vector-icons";
import Feather from "@expo/vector-icons/Feather";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import { CalendarWarning } from "@/assets/icons";
import { ms, s } from "@/src/utils/responsive";

const RING_SIZE = ms(24);
const COMPLETED_DOT_SIZE = ms(18);
/**
 * Shared day footprint for cycle-window calendars (fasting goals).
 * Matches cycle_start cell size so grids stay visually consistent.
 * cycle_start still uses its own style overrides and never reads RING_SIZE.
 */
const DAY_CELL_WIDTH = ms(36);
const DAY_CELL_HEIGHT = ms(48);
/**
 * Marker slot for Gregorian digit + ring/dot.
 * Independent of RING_SIZE so ring scaling does not shift day/Hijri layout.
 */
const DAY_MARKER_SLOT_WIDTH = ms(28);
const DAY_MARKER_SLOT_HEIGHT = ms(24);

const ringStyle: ViewStyle = {
  width: RING_SIZE,
  height: RING_SIZE,
  minWidth: RING_SIZE,
  minHeight: RING_SIZE,
  maxWidth: RING_SIZE,
  maxHeight: RING_SIZE,
  borderRadius: RING_SIZE / 2,
  aspectRatio: 1,
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
  flexGrow: 0,
  overflow: "hidden",
};

export type PlannedFastMarker = {
  date: string;
  color: string;
  state: "completed" | "missed" | "planned";
};

/**
 * Figma completed: number is a dark cutout matching the calendar card bg
 * (same on teal / gold / white fills).
 */
function getCompletedDayNumberColor(): string {
  return Colors.light.greybuttonBackground;
}

// ── Types ────────────────────────────────────────────────────────────────────

export type CalendarMode =
  | "dob"
  | "cycle_start"
  | "ramadan"
  | "dawood"
  | "mon_thu"
  | "white_days"
  | "planned_all"
  | "planned_progress"
  | "missed_ramadan_achievement"
  | "monday_thursday_achievement"
  | "white_days_achievement"
  | "dawood_achievement";

export type CalendarGridProps = {
  mode: CalendarMode;
  borderBottomLeftRadius?: number;
  borderBottomRightRadius?: number;
  /**
   * Controls which month to display — "YYYY-MM-DD" (usually the 1st of the month).
   * For non-dob modes this is also used as the start of the 28-day window.
   */
  currentDate: string;
  /** Optional cycle start for the 28-day window (defaults to currentDate). */
  windowStartDate?: string;
  /** Optional cycle end for the 28-day window (defaults to start + 27 days). */
  windowEndDate?: string;
  /** Dates to highlight as missed Ramadan fasts (used in ramadan / mon_thu / white_days). */
  markedDates?: string[];
  /** Missed Ramadan achievement: solid markers for completed fasts. */
  completedFastDates?: string[];
  /** Missed Ramadan achievement: outlined markers for incomplete planned fasts. */
  incompletePlannedFastDates?: string[];
  /** Monday & Thursday achievement: outlined markers for missed selected fasts. */
  missedFastDates?: string[];
  /**
   * Menstruation overlay dates (e.g. White Days past-achievement calendar).
   * White Days: white ring + red fill; other days: solid red.
   */
  menstruationDates?: string[];
  /** Planned Mon/Thu fast dates (planned_all / mon_thu modes). */
  monThuDates?: string[];
  /** Planned White Day fast dates (planned_all / white_days / mon_thu overlay). */
  whiteDayDates?: string[];
  /** Overlay Prophet Dawood fast dates (mon_thu / white_days selection calendars). */
  dawoodDates?: string[];
  /** Dates that overlap another fasting goal — selected days use the bright accent. */
  conflictDates?: string[];
  /** Multi-select highlight (e.g. chosen Mon/Thu dates while editing). */
  selectedDates?: string[];
  /** Planned vs. progress markers (planned_progress mode). */
  plannedFastMarkers?: PlannedFastMarker[];
  /** Dawood mode: 1 = fast on days 1,3,5… | 2 = fast on days 2,4,6… */
  dawoodStartDay?: 1 | 2;
  /** White-days / mon_thu: dim inactive days when true (default true). */
  dimInactiveDays?: boolean;
  /** Called when the user taps a day cell. */
  onDayPress?: (dateString: string) => void;
  /** DOB / cycle mode: the currently selected (start) date string. */
  selectedDate?: string;
  /** Cycle mode: the end date of the 28-day range (highlighted with a green ring). */
  endDate?: string;
  /** DOB / cycle_start: earliest selectable date (YYYY-MM-DD). */
  minDate?: string;
  /** DOB and cycle_start: latest selectable date (YYYY-MM-DD). */
  maxDate?: string;
  /** Prophet Dawood achievement: show cycle restart marker on this date. */
  cycleRestartDate?: string | null;
  bgColor?: string;
  /** Optional footer rendered inside the calendar card (e.g. cycle start summary). */
  footer?: ReactNode;
  /** Give this calendar's columns more horizontal room without affecting other grids. */
  expandColumns?: boolean;
  /** cycle_start: draw the outline around the selected day chip. */
  showSelectedBorder?: boolean;
  /** cycle_start: optional style override for the selected day chip. */
  selectedCycleStartMarkerStyle?: ViewStyle;
  /** cycle_start: optional style override for the selected Hijri date. */
  selectedCycleStartHijriStyle?: TextStyle;
  /** Home cycle calendar: optional top offset and row spacing overrides. */
  cycleStartTopPadding?: number;
  /** Space under the last row in `cycle_start` mode (no footer). */
  cycleStartBottomPadding?: number;
  cycleStartRowGap?: number;
};

// ── Ring colour constants are defined in constants/theme.ts ──────────────────

const WEEKDAY_KEYS = [
  "homeScreen.calendar_weekday_mon",
  "homeScreen.calendar_weekday_tue",
  "homeScreen.calendar_weekday_wed",
  "homeScreen.calendar_weekday_thu",
  "homeScreen.calendar_weekday_fri",
  "homeScreen.calendar_weekday_sat",
  "homeScreen.calendar_weekday_sun",
] as const;

function buildCycleWeeks(
  windowStart: moment.Moment,
  windowEnd: moment.Moment,
): (string | null)[][] {
  const weeks: (string | null)[][] = [];
  // isoWeek starts on Monday so columns match WEEKDAY_KEYS.
  const cursor = windowStart.clone().startOf("isoWeek");
  const gridEnd = windowEnd.clone().endOf("isoWeek");

  while (cursor.isSameOrBefore(gridEnd, "day")) {
    const week: (string | null)[] = [];
    for (let i = 0; i < 7; i++) {
      const ds = cursor.format("YYYY-MM-DD");
      if (
        cursor.isBefore(windowStart, "day") ||
        cursor.isAfter(windowEnd, "day")
      ) {
        week.push(null);
      } else {
        week.push(ds);
      }
      cursor.add(1, "day");
    }
    weeks.push(week);
  }

  return weeks;
}

function buildMonthWeeks(
  monthDate: string,
  options?: { hideOutsideMonth?: boolean },
): (string | null)[][] {
  const monthStart = moment(monthDate, "YYYY-MM-DD").startOf("month");
  const monthEnd = monthStart.clone().endOf("month");
  // isoWeek starts on Monday so columns match WEEKDAY_KEYS.
  const cursor = monthStart.clone().startOf("isoWeek");
  const gridEnd = monthEnd.clone().endOf("isoWeek");
  const weeks: (string | null)[][] = [];

  while (cursor.isSameOrBefore(gridEnd, "day")) {
    const week: (string | null)[] = [];
    for (let i = 0; i < 7; i++) {
      if (options?.hideOutsideMonth && !cursor.isSame(monthStart, "month")) {
        week.push(null);
      } else {
        week.push(cursor.format("YYYY-MM-DD"));
      }
      cursor.add(1, "day");
    }
    weeks.push(week);
  }

  return weeks;
}

// ── Component ─────────────────────────────────────────────────────────────────

export const CalendarGrid = ({
  mode,
  borderBottomLeftRadius,
  borderBottomRightRadius,
  currentDate,
  windowStartDate,
  windowEndDate,
  expandColumns = false,
  markedDates = [],
  completedFastDates = [],
  incompletePlannedFastDates = [],
  missedFastDates = [],
  menstruationDates = [],
  monThuDates = [],
  whiteDayDates = [],
  dawoodDates = [],
  conflictDates: _conflictDates = [],
  plannedFastMarkers = [],
  dawoodStartDay = 1,
  dimInactiveDays = true,
  onDayPress,
  selectedDate,
  selectedDates = [],
  endDate,
  minDate,
  maxDate,
  cycleRestartDate = null,
  bgColor,
  footer,
  showSelectedBorder = true,
  selectedCycleStartMarkerStyle,
  selectedCycleStartHijriStyle,
  cycleStartTopPadding,
  cycleStartBottomPadding,
  cycleStartRowGap,
}: CalendarGridProps) => {
  const { t } = useTypedTranslation();
  const markedSet = new Set(markedDates);
  const completedFastSet = new Set(completedFastDates);
  const incompletePlannedFastSet = new Set(incompletePlannedFastDates);
  const missedFastSet = new Set(missedFastDates);
  const menstruationSet = new Set(menstruationDates);
  const monThuSet = new Set(monThuDates);
  const whiteDaySet = new Set(whiteDayDates);
  const dawoodSet = new Set(dawoodDates);
  const selectedDatesSet = new Set(selectedDates);
  const plannedFastMarkerMap = new Map(
    plannedFastMarkers.map((marker) => [marker.date, marker]),
  );

  // 28-day window bounds (only used for non-dob modes)
  const windowStart =
    mode !== "dob"
      ? moment(windowStartDate ?? currentDate, "YYYY-MM-DD")
      : null;
  const windowEnd = windowStart
    ? moment(
        windowEndDate ??
          windowStart.clone().add(27, "days").format("YYYY-MM-DD"),
        "YYYY-MM-DD",
      )
    : null;

  const cycleWeeks =
    windowStart && windowEnd ? buildCycleWeeks(windowStart, windowEnd) : null;
  const isMonthAchievementMode =
    mode === "dawood_achievement" ||
    mode === "monday_thursday_achievement" ||
    mode === "missed_ramadan_achievement";
  // Achievement calendars follow the backend period (periodStart–periodEnd),
  // which can span two months; fall back to a month grid only without one.
  const useAchievementWindow =
    isMonthAchievementMode && Boolean(windowStartDate && windowEndDate);
  const monthWeeks =
    mode === "dob"
      ? buildMonthWeeks(currentDate, { hideOutsideMonth: true })
      : isMonthAchievementMode && !useAchievementWindow
        ? buildMonthWeeks(currentDate)
        : null;
  const gridWeeks: (string | null)[][] | null =
    monthWeeks ?? cycleWeeks ?? null;

  const displayedMonth = moment(currentDate, "YYYY-MM-DD");

  const isOutsideAchievementRange = (dayMoment: moment.Moment) =>
    useAchievementWindow && windowStart && windowEnd
      ? dayMoment.isBefore(windowStart, "day") ||
        dayMoment.isAfter(windowEnd, "day")
      : !dayMoment.isSame(displayedMonth, "month");

  const isDobDateDisabled = (ds: string) => {
    if (mode !== "dob") return false;
    const day = moment(ds, "YYYY-MM-DD");
    if (!day.isSame(displayedMonth, "month")) return true;
    if (minDate && day.isBefore(minDate, "day")) return true;
    if (maxDate && day.isAfter(maxDate, "day")) return true;
    return false;
  };

  /** Cycle start: block dates before minDate (defaults to today if omitted) and after maxDate when set. */
  const isCycleStartDateDisabled = (ds: string) => {
    if (mode !== "cycle_start") return false;
    const day = moment(ds, "YYYY-MM-DD");
    const earliest = minDate ?? moment().format("YYYY-MM-DD");
    if (day.isBefore(earliest, "day")) return true;
    if (maxDate && day.isAfter(maxDate, "day")) return true;
    return false;
  };

  const isInSelectedRange = (ds: string) => {
    if (!selectedDate || !endDate) return false;
    const day = moment(ds, "YYYY-MM-DD");
    return day.isAfter(selectedDate, "day") && day.isBefore(endDate, "day");
  };

  const renderDayCell = (ds: string, dayNumber: number) => {
    // ── Shared values ─────────────────────────────────────────────────
    const hijriDay = moment(ds, "YYYY-MM-DD").iDate();
    const hijriDayLabel = Number.isFinite(hijriDay) ? String(hijriDay) : "";
    const isToday = ds === moment().format("YYYY-MM-DD");
    const isSelected = ds === selectedDate;
    const isEndDate = !!endDate && ds === endDate;
    const dayOfWeek = new Date(ds + "T12:00:00").getDay(); // 0=Sun 1=Mon … 4=Thu
    const isDisabledDobDate = isDobDateDisabled(ds);
    const isDisabledCycleStartDate = isCycleStartDateDisabled(ds);
    const isInRange = isInSelectedRange(ds);

    // ── Per-mode styles ───────────────────────────────────────────────
    let cellBg: ViewStyle = {};
    let circleStyle: ViewStyle = {};
    let textStyle: TextStyle = {};
    let cellOpacity = 1;
    let showCompletedDot = false;
    let showCompletedDoubleRing = false;
    let showMissedWarning = false;
    let showMenstruationBadge = false;
    /** Menstruation on a day with no fast — no ring, so the dot sits closer in. */
    let menstruationWithoutFast = false;
    let markerColor: string | undefined;
    let hijriStyle: TextStyle = {};

    // Same selected chip as goal-selection cycle start calendar.
    const showPlannedProgressTodayBg = mode === "planned_progress" && isToday;

    switch (mode) {
      // ── Date of Birth ───────────────────────────────────────────────
      case "dob": {
        if (isDisabledDobDate) {
          cellOpacity = 0.35;
          textStyle = { color: Colors.light.grey };
        } else if (isSelected) {
          // Selection highlight is drawn on an inner marker (not full cell).
          textStyle = { color: Colors.light.white };
        } else if (isEndDate) {
          circleStyle = {
            borderColor: Colors.light.white,
          };
          textStyle = { color: Colors.light.white };
        } else if (isInRange) {
          cellBg = { backgroundColor: "transparent" };
          textStyle = { color: Colors.light.white };
        } else if (isToday) {
          textStyle = { color: Colors.light.green };
        }
        break;
      }

      // ── Cycle Start (28-day) — Figma: only start day highlighted ─────
      case "cycle_start": {
        if (isDisabledCycleStartDate) {
          cellOpacity = 0.35;
          textStyle = { color: Colors.light.grey };
        }
        break;
      }

      // ── Missed Ramadan Fasts ────────────────────────────────────────
      // Own selected days stay the light ramadan brown.
      // Other goals that land on this date show their BRIGHT color
      // so you can tell the day is already claimed elsewhere.
      case "ramadan": {
        const isUserSelected = markedSet.has(ds);
        const hasMonThu = monThuSet.has(ds);
        const hasWhiteDay = whiteDaySet.has(ds);
        const hasDawood = dawoodSet.has(ds);
        const claimedByOther = hasMonThu || hasWhiteDay || hasDawood;

        if (hasMonThu) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringMonThuBright,
          };
          textStyle = { color: Colors.light.ringMonThuBright };
        } else if (hasDawood) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawoodBright,
          };
          textStyle = { color: Colors.light.ringDawoodBright };
        } else if (hasWhiteDay) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringWhiteDaysBright,
          };
          textStyle = { color: Colors.light.ringWhiteDaysBright };
        } else if (isUserSelected) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          textStyle = { color: Colors.light.ringRamadan };
        }
        break;
      }

      // ── Prophet Dawood's Fast ───────────────────────────────────────
      case "dawood": {
        const diffDays = moment(ds, "YYYY-MM-DD").diff(windowStart, "days");
        const isFastDay =
          dawoodStartDay === 1 ? diffDays % 2 === 0 : diffDays % 2 === 1;
        if (isFastDay) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
          };
          textStyle = { color: Colors.light.ringDawood };
        }
        break;
      }

      // ── Monday & Thursday Fasts ─────────────────────────────────────
      // Own selected Mon/Thu stay light green.
      // A White Day / Ramadan / Dawood that falls on a Mon/Thu shows that
      // other goal's BRIGHT color so the clash is visible here.
      case "mon_thu": {
        const isMonThu =
          monThuSet.size > 0
            ? monThuSet.has(ds)
            : dayOfWeek === 1 || dayOfWeek === 4;
        const isUserSelected = selectedDatesSet.has(ds);
        const hasMissedRamadan = markedSet.has(ds);
        const hasWhiteDay = whiteDaySet.has(ds);
        const hasDawood = dawoodSet.has(ds);
        const collidesWithOtherGoal =
          isMonThu && (hasMissedRamadan || hasWhiteDay || hasDawood);

        if (collidesWithOtherGoal && hasMissedRamadan) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadanBright,
          };
          textStyle = { color: Colors.light.ringRamadanBright };
        } else if (collidesWithOtherGoal && hasDawood) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawoodBright,
          };
          textStyle = { color: Colors.light.ringDawoodBright };
        } else if (collidesWithOtherGoal && hasWhiteDay) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringWhiteDaysBright,
          };
          textStyle = { color: Colors.light.ringWhiteDaysBright };
        } else if (isUserSelected && isMonThu) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringMonThu,
          };
          textStyle = { color: Colors.light.ringMonThu };
        } else if (hasMissedRamadan) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          textStyle = { color: Colors.light.ringRamadan };
        } else if (hasDawood) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
          };
          textStyle = { color: Colors.light.ringDawood };
        } else if (hasWhiteDay) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          textStyle = { color: Colors.light.white };
        } else if (isMonThu) {
          cellOpacity = 1;
          textStyle = { color: Colors.light.white };
        } else {
          cellOpacity = dimInactiveDays ? 0.3 : 1;
          textStyle = { color: Colors.light.grey };
        }
        break;
      }

      // ── White Days (Hijri 13, 14, 15) ──────────────────────────────
      // Own selected White Days stay white.
      // A Mon/Thu (or Ramadan / Dawood) that falls on a White Day shows
      // that other goal's BRIGHT color so you can see it is already taken.
      case "white_days": {
        const isWhiteDay =
          whiteDaySet.size > 0
            ? whiteDaySet.has(ds)
            : hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
        const isUserSelected = selectedDatesSet.has(ds);
        const hasMissedRamadan = markedSet.has(ds);
        const hasMonThu = monThuSet.has(ds);
        const hasDawood = dawoodSet.has(ds);
        const collidesWithOtherGoal =
          isWhiteDay && (hasMissedRamadan || hasMonThu || hasDawood);

        if (collidesWithOtherGoal && hasMonThu) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringMonThuBright,
          };
          textStyle = { color: Colors.light.ringMonThuBright };
        } else if (collidesWithOtherGoal && hasMissedRamadan) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadanBright,
          };
          textStyle = { color: Colors.light.ringRamadanBright };
        } else if (collidesWithOtherGoal && hasDawood) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawoodBright,
          };
          textStyle = { color: Colors.light.ringDawoodBright };
        } else if (isUserSelected && isWhiteDay) {
          cellOpacity = 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          textStyle = { color: Colors.light.white };
        } else if (hasMissedRamadan) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          textStyle = { color: Colors.light.ringRamadan };
        } else if (hasDawood) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
          };
          textStyle = { color: Colors.light.ringDawood };
        } else if (hasMonThu) {
          cellOpacity = dimInactiveDays ? 0.35 : 1;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringMonThu,
          };
          textStyle = { color: Colors.light.ringMonThu };
        } else if (isWhiteDay) {
          cellOpacity = 1;
          textStyle = { color: Colors.light.white };
        } else {
          cellOpacity = dimInactiveDays ? 0.3 : 1;
          textStyle = { color: Colors.light.grey };
        }
        break;
      }

      // ── Dashboard: all planned fast types, no dimming ───────────────
      case "planned_all": {
        if (markedSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          textStyle = { color: Colors.light.ringRamadan };
        } else if (monThuSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringMonThu,
          };
          textStyle = { color: Colors.light.ringMonThu };
        } else if (whiteDaySet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          textStyle = { color: Colors.light.white };
        }
        break;
      }

      // ── Missed Ramadan past achievements ───────────────────────────────
      case "missed_ramadan_achievement": {
        const dayMoment = moment(ds, "YYYY-MM-DD");
        if (isOutsideAchievementRange(dayMoment)) {
          cellOpacity = 0.25;
          textStyle = { color: Colors.light.grey };
          break;
        }

        if (completedFastSet.has(ds)) {
          markerColor = Colors.light.ringRamadan;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          showCompletedDot = true;
          textStyle = { color: Colors.light.white };
          hijriStyle = { color: Colors.light.ringRamadan };
        } else if (missedFastSet.has(ds)) {
          // Legend: goal-colored ring + warning badge.
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
          };
          showMissedWarning = true;
          textStyle = { color: Colors.light.ringRamadan };
          hijriStyle = { color: Colors.light.ringRamadan };
        } else if (incompletePlannedFastSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringRamadan,
            backgroundColor: "transparent",
            opacity: 0.65,
          };
          textStyle = { color: Colors.light.white };
          hijriStyle = { color: Colors.light.ringRamadan };
        }
        break;
      }

      // ── Monday & Thursday past achievements ────────────────────────────
      case "monday_thursday_achievement": {
        const dayMoment = moment(ds, "YYYY-MM-DD");
        const isPlanned =
          completedFastSet.has(ds) ||
          missedFastSet.has(ds) ||
          incompletePlannedFastSet.has(ds);

        if (isOutsideAchievementRange(dayMoment)) {
          cellOpacity = 0.25;
          textStyle = { color: Colors.light.grey };
          break;
        }

        if (!isPlanned) {
          break;
        }

        if (completedFastSet.has(ds)) {
          markerColor = Colors.light.monThuGreen;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.monThuGreen,
          };
          showCompletedDot = true;
          textStyle = { color: Colors.light.white };
          hijriStyle = { color: Colors.light.monThuGreen };
        } else if (missedFastSet.has(ds)) {
          // Legend: goal-colored ring + warning badge.
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.monThuGreen,
          };
          showMissedWarning = true;
          textStyle = { color: Colors.light.monThuGreen };
          hijriStyle = { color: Colors.light.monThuGreen };
        } else if (incompletePlannedFastSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.monThuGreen,
            backgroundColor: "transparent",
          };
          cellOpacity = 0.65;
          textStyle = { color: Colors.light.monThuGreen };
          hijriStyle = { color: Colors.light.monThuGreen };
        }
        break;
      }

      // ── White Days past achievements (28-day cycle window) ───────────────
      case "white_days_achievement": {
        // A backend marker always wins over the local Hijri calculation
        // (moment-hijri can be a day off from the backend's hijriDay).
        const hasBackendMarker =
          completedFastSet.has(ds) ||
          missedFastSet.has(ds) ||
          incompletePlannedFastSet.has(ds);
        const isWhiteDay =
          hasBackendMarker ||
          hijriDay === 13 ||
          hijriDay === 14 ||
          hijriDay === 15;

        if (menstruationSet.has(ds)) {
          if (isWhiteDay) {
            // Planned White Day + menstruating: white ring + red fill
            circleStyle = {
              borderWidth: 1.2,
              borderColor: Colors.light.white,
            };
            markerColor = Colors.light.red;
            showCompletedDot = true;
            textStyle = { color: Colors.light.white };
          } else {
            // Non–White Day + menstruating: solid red
            markerColor = Colors.light.red;
            showCompletedDot = true;
            textStyle = { color: Colors.light.white };
            cellOpacity = 0.95;
          }
          break;
        }

        if (!isWhiteDay) {
          cellOpacity = 0.3;
          break;
        }

        if (completedFastSet.has(ds)) {
          // Legend: white ring + white dot.
          markerColor = Colors.light.white;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          showCompletedDot = true;
          textStyle = { color: Colors.light.blackBackground };
        } else if (missedFastSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          showMissedWarning = true;
          textStyle = { color: Colors.light.white };
        } else if (incompletePlannedFastSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.white,
          };
          textStyle = { color: Colors.light.white };
        }
        break;
      }

      case "dawood_achievement": {
        const dayMoment = moment(ds, "YYYY-MM-DD");
        const isTarget =
          completedFastSet.has(ds) ||
          missedFastSet.has(ds) ||
          incompletePlannedFastSet.has(ds);

        if (isOutsideAchievementRange(dayMoment)) {
          cellOpacity = 0.25;
          textStyle = { color: Colors.light.grey };
          break;
        }

        if (!isTarget) {
          break;
        }

        if (completedFastSet.has(ds)) {
          markerColor = Colors.light.ringDawood;
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
          };
          showCompletedDot = true;
          textStyle = { color: Colors.light.white };
        } else if (missedFastSet.has(ds)) {
          // Legend: goal-colored ring + warning badge.
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
          };
          showMissedWarning = true;
          textStyle = { color: Colors.light.ringDawood };
        } else if (incompletePlannedFastSet.has(ds)) {
          circleStyle = {
            borderWidth: 1,
            borderColor: Colors.light.ringDawood,
            backgroundColor: "transparent",
          };
          cellOpacity = 0.65;
          textStyle = { color: Colors.light.ringDawood };
        }
        break;
      }

      // ── Dashboard: planned vs. progress fast states (Figma) ────────
      // Planned = hollow category ring; Hijri = goal color
      // Completed = filled disc + outer ring + dark number; Hijri = goal color
      // Skipped = hollow ring + warning; Hijri = goal color
      case "planned_progress": {
        const marker = plannedFastMarkerMap.get(ds);
        if (marker) {
          markerColor = marker.color;
          if (marker.state === "completed") {
            showCompletedDoubleRing = true;
            circleStyle = {
              borderWidth: 0,
              overflow: "visible",
              backgroundColor: "transparent",
            };
            textStyle = {
              color: getCompletedDayNumberColor(),
            };
            hijriStyle = { color: marker.color };
          } else if (marker.state === "planned") {
            circleStyle = {
              borderWidth: 1,
              borderColor: marker.color,
              backgroundColor: "transparent",
            };
            textStyle = { color: marker.color };
            // Hijri follows the fast's colour, same as completed/skipped.
            hijriStyle = { color: marker.color };
          } else {
            // missed / skipped
            circleStyle = {
              borderWidth: 1,
              borderColor: marker.color,
            };
            showMissedWarning = true;
            textStyle = { color: marker.color };
            hijriStyle = { color: marker.color };
          }
        }
        // Figma: menstruation = 5pt red dot at the ring's bottom-right, for
        // every fast type; the day's own fast styling stays. It excuses a
        // skip, so it takes the warning's place rather than stacking on it.
        if (menstruationSet.has(ds)) {
          showMenstruationBadge = true;
          showMissedWarning = false;
          menstruationWithoutFast = !marker;
        }
        break;
      }
    }

    const isAchievementMode =
      mode === "missed_ramadan_achievement" ||
      mode === "monday_thursday_achievement" ||
      mode === "white_days_achievement" ||
      mode === "dawood_achievement";

    if (selectedDate && isAchievementMode && ds !== selectedDate) {
      cellOpacity = Math.min(cellOpacity, 0.3);
    }

    if (selectedDate && isAchievementMode && ds === selectedDate) {
      cellBg = { backgroundColor: Colors.light.calendarTodayBg };
    }

    if (showPlannedProgressTodayBg) {
      textStyle = { ...textStyle, ...styles.plannedProgressTodayGregorian };
    }

    const isMonThuDay =
      monThuSet.size > 0
        ? monThuSet.has(ds)
        : dayOfWeek === 1 || dayOfWeek === 4;

    const isWhiteDayCell =
      whiteDaySet.size > 0
        ? whiteDaySet.has(ds)
        : (() => {
            const hijri = moment(ds, "YYYY-MM-DD").iDate();
            return hijri === 13 || hijri === 14 || hijri === 15;
          })();

    const hasOtherFastingGoalOverlay =
      monThuSet.has(ds) || whiteDaySet.has(ds) || dawoodSet.has(ds);
    const isRamadanTappable =
      mode === "ramadan" && (markedSet.has(ds) || !hasOtherFastingGoalOverlay);

    // White Days: only Hijri 13–15, and not occupied by another goal
    const hasOtherGoalOnWhiteDay =
      markedSet.has(ds) || monThuSet.has(ds) || dawoodSet.has(ds);
    const isWhiteDayTappable =
      mode === "white_days" &&
      isWhiteDayCell &&
      (selectedDatesSet.has(ds) || !hasOtherGoalOnWhiteDay);

    // Mon/Thu: only Mon/Thu, and not occupied by another goal
    const hasOtherGoalOnMonThu =
      markedSet.has(ds) || whiteDaySet.has(ds) || dawoodSet.has(ds);
    const isMonThuTappable =
      mode === "mon_thu" &&
      isMonThuDay &&
      (selectedDatesSet.has(ds) || !hasOtherGoalOnMonThu);

    const isTappable =
      (mode === "dob" && !isDisabledDobDate) ||
      (mode === "cycle_start" && !isDisabledCycleStartDate) ||
      isRamadanTappable ||
      isMonThuTappable ||
      isWhiteDayTappable;
    const isAchievementTappable = isAchievementMode && Boolean(onDayPress);

    return (
      <TouchableOpacity
        onPress={() => onDayPress?.(ds)}
        activeOpacity={isTappable || isAchievementTappable ? 0.7 : 1}
        disabled={!isTappable && !isAchievementTappable}
        style={[
          styles.dayPressable,
          (mode === "cycle_start" || mode === "white_days_achievement") &&
            styles.cycleStartDayPressable,
        ]}
      >
        <View
          style={[
            styles.dayCell,
            (mode === "cycle_start" || mode === "white_days_achievement") &&
              styles.cycleStartDayCell,
            mode === "cycle_start" &&
              cycleStartRowGap != null && { marginBottom: cycleStartRowGap },
            mode === "dob" && styles.dobDayCell,
            mode === "planned_progress" && styles.plannedProgressDayCell,
            mode !== "cycle_start" ? cellBg : null,
            { opacity: cellOpacity },
          ]}
        >
          {mode === "cycle_start" ? (
            <View
              style={[
                styles.cycleStartMarker,
                isSelected &&
                  !isDisabledCycleStartDate &&
                  styles.cycleStartMarkerSelected,
                isSelected &&
                  !isDisabledCycleStartDate &&
                  !showSelectedBorder &&
                  styles.cycleStartMarkerSelectedNoBorder,
                isSelected &&
                  !isDisabledCycleStartDate &&
                  selectedCycleStartMarkerStyle,
              ]}
            >
              <Text
                style={[
                  styles.cycleStartDayGregorian,
                  isSelected &&
                    !isDisabledCycleStartDate &&
                    styles.cycleStartDayGregorianSelected,
                  textStyle,
                ]}
              >
                {dayNumber}
              </Text>
              <Text
                style={[
                  styles.cycleStartDayHijri,
                  isSelected &&
                    !isDisabledCycleStartDate &&
                    selectedCycleStartHijriStyle,
                ]}
              >
                {hijriDayLabel}
              </Text>
            </View>
          ) : (
            <View
              style={[
                mode === "dob" && isSelected
                  ? styles.dobSelectedMarker
                  : undefined,
                // Same pattern as cycle-start: shared marker chrome every day,
                // today only adds backgroundColor (no padding/spacing shifts).
                mode === "planned_progress"
                  ? styles.plannedProgressDayMarker
                  : undefined,
                showPlannedProgressTodayBg
                  ? [
                      styles.plannedProgressTodayMarker,
                      expandColumns && styles.expandedTodayMarker,
                    ]
                  : undefined,
              ]}
            >
              <View style={styles.dayMarkerWrap}>
                {showCompletedDoubleRing && markerColor ? (
                  <View
                    style={[
                      styles.completedOuterRing,
                      { borderColor: markerColor },
                      expandColumns && styles.compactCompletedOuterRing,
                    ]}
                  >
                    <View
                      style={[
                        styles.completedInnerFill,
                        { backgroundColor: markerColor },
                        expandColumns && styles.compactCompletedInnerFill,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayGregorian,
                          textStyle,
                          expandColumns && styles.compactDayGregorian,
                        ]}
                      >
                        {dayNumber}
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View
                    style={[
                      styles.circle,
                      ringStyle,
                      circleStyle,
                      expandColumns && styles.compactRing,
                    ]}
                  >
                    {showCompletedDot && markerColor ? (
                      <View
                        style={[
                          styles.completedDot,
                          { backgroundColor: markerColor },
                        ]}
                      />
                    ) : null}
                    <Text
                      style={[
                        styles.dayGregorian,
                        textStyle,
                        showCompletedDot && styles.dayGregorianAboveDot,
                        expandColumns && styles.compactDayGregorian,
                      ]}
                    >
                      {dayNumber}
                    </Text>
                  </View>
                )}
                {showMissedWarning && mode === "dawood_achievement" ? (
                  <CalendarWarning />
                ) : null}
                {showMissedWarning && mode !== "dawood_achievement" ? (
                  <View style={styles.missedWarningIcon}>
                    <CalendarWarning />
                  </View>
                ) : null}
                {showMenstruationBadge ? (
                  <View
                    style={[
                      showPlannedProgressTodayBg
                        ? styles.menstruationBadgeToday
                        : styles.menstruationBadgeSlot,
                      menstruationWithoutFast &&
                        styles.menstruationBadgeNoFastOffset,
                    ]}
                  >
                    <View style={styles.menstruationBadge} />
                  </View>
                ) : null}
                {mode === "dawood_achievement" &&
                cycleRestartDate &&
                ds === cycleRestartDate ? (
                  <Feather
                    name="refresh-ccw"
                    size={ms(12)}
                    color={Colors.light.ringDawood}
                    style={styles.cycleRestartIcon}
                  />
                ) : null}
              </View>
              <Text
                style={
                  mode === "white_days_achievement"
                    ? styles.cycleStartDayHijri
                    : mode === "planned_progress"
                      ? [
                          styles.dayHijri,
                          styles.plannedProgressDayHijri,
                          hijriStyle,
                          expandColumns && styles.compactDayHijri,
                        ]
                      : mode === "monday_thursday_achievement" ||
                          mode === "missed_ramadan_achievement"
                        ? [styles.dayHijri, hijriStyle]
                        : [styles.dayHijri, textStyle]
                }
              >
                {hijriDayLabel}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  const isCycleStartMode =
    mode === "cycle_start" || mode === "white_days_achievement";

  return (
    <View
      style={[
        styles.wrapper,
        {
          borderBottomLeftRadius: borderBottomLeftRadius
            ? borderBottomLeftRadius
            : mode === "dob"
              ? 0
              : 12,
          borderBottomRightRadius: borderBottomRightRadius
            ? borderBottomRightRadius
            : mode === "dob"
              ? 0
              : 12,
        },
      ]}
    >
      {gridWeeks ? (
        <View
          style={[
            isCycleStartMode ? styles.cycleStartGrid : styles.cycleGrid,
            mode === "planned_progress" && styles.plannedProgressGrid,
            expandColumns && styles.expandedColumnsGrid,
            mode === "cycle_start" &&
              cycleStartTopPadding != null && {
                paddingTop: cycleStartTopPadding,
              },
            mode === "cycle_start" &&
              cycleStartBottomPadding != null && {
                paddingBottom: cycleStartBottomPadding,
              },
            {
              backgroundColor: bgColor ?? Colors.light.calendarBg,
            },
          ]}
        >
          <View style={styles.weekdayHeader}>
            {WEEKDAY_KEYS.map((key, index) => (
              <Text
                key={`${key}-${index}`}
                style={[
                  styles.weekdayLabel,
                  isCycleStartMode && styles.cycleStartWeekdayLabel,
                  mode === "dob" && styles.dobWeekdayLabel,
                  mode === "planned_progress" &&
                    styles.plannedProgressWeekdayLabel,
                ]}
              >
                {t(key as any)}
              </Text>
            ))}
          </View>
          {gridWeeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={styles.weekRow}>
              {week.map((dateString, dayIndex) => (
                <View
                  key={`week-${weekIndex}-day-${dayIndex}`}
                  style={styles.daySlot}
                >
                  {dateString ? (
                    renderDayCell(
                      dateString,
                      moment(dateString, "YYYY-MM-DD").date(),
                    )
                  ) : (
                    <View
                      style={[
                        styles.paddingDayCell,
                        isCycleStartMode && styles.cycleStartPaddingDayCell,
                        mode === "dob" && styles.dobPaddingDayCell,
                        mode === "planned_progress" &&
                          styles.plannedProgressPaddingDayCell,
                      ]}
                    />
                  )}
                </View>
              ))}
            </View>
          ))}
          {footer ? (
            <View
              style={
                isCycleStartMode
                  ? styles.cycleStartFooter
                  : mode === "dob"
                    ? styles.dobFooter
                    : styles.calendarFooter
              }
            >
              {footer}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: "hidden",
  },
  cycleGrid: {
    // Match cycle_start padding so fasting goal grids share the same chrome.
    backgroundColor: Colors.light.calendarBg,
    paddingTop: ms(12),
    paddingBottom: 0,
    paddingHorizontal: ms(16),
  },
  // ── Cycle Start mode (Figma: Cycle Start Date frame) ────────────────
  // Intentionally replaces base cycleGrid padding (do not stack with paddingVertical).
  cycleStartGrid: {
    backgroundColor: Colors.light.calendarBg,
    paddingTop: ms(12),
    paddingBottom: 0,
    paddingHorizontal: ms(16),
  },
  calendarFooter: {
    paddingTop: ms(12),
    paddingBottom: ms(16),
  },
  dobFooter: {
    paddingTop: ms(24),
    paddingBottom: ms(16),
  },
  cycleStartFooter: {
    paddingTop: ms(12),
    paddingBottom: ms(20),
    paddingHorizontal: ms(4),
  },
  weekdayHeader: {
    flexDirection: "row",
    marginBottom: 0,
  },
  weekdayLabel: {
    flex: 1,
    textAlign: "center",
    fontSize: ms(12),
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    marginBottom: ms(8),
    fontWeight: "400",
  },
  weekRow: {
    flexDirection: "row",
    marginTop: 0,
    marginBottom: 0,
  },
  daySlot: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  paddingDayCell: {
    width: DAY_CELL_WIDTH,
    height: DAY_CELL_HEIGHT,
  },
  dayPressable: {
    alignSelf: "center",
    width: DAY_CELL_WIDTH,
  },
  dayCell: {
    alignItems: "center",
    justifyContent: "center",
    width: DAY_CELL_WIDTH,
    height: DAY_CELL_HEIGHT,
    paddingVertical: 0,
    borderRadius: 0,
    marginBottom: ms(7),
  },
  /** DOB: shorter rows (same width), tighter vertical gap */
  dobDayCell: {
    height: s(44),
    marginBottom: ms(2),
  },
  dobPaddingDayCell: {
    height: s(40),
  },
  dobWeekdayLabel: {
    marginBottom: ms(4),
  },
  dayMarkerWrap: {
    width: DAY_MARKER_SLOT_WIDTH,
    height: DAY_MARKER_SLOT_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    flexGrow: 0,
  },
  circle: {
    borderWidth: 0,
  },
  completedDot: {
    position: "absolute",
    width: COMPLETED_DOT_SIZE,
    height: COMPLETED_DOT_SIZE,
    minWidth: COMPLETED_DOT_SIZE,
    minHeight: COMPLETED_DOT_SIZE,
    borderRadius: COMPLETED_DOT_SIZE / 2,
  },
  /** Figma completed: outer stroke around filled disc. */
  completedOuterRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1.25,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  /** Figma completed: solid fill with dark cutout number. */
  completedInnerFill: {
    width: COMPLETED_DOT_SIZE,
    height: COMPLETED_DOT_SIZE,
    borderRadius: COMPLETED_DOT_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  compactRing: {
    width: ms(22),
    height: ms(22),
    minWidth: ms(22),
    minHeight: ms(22),
    maxWidth: ms(22),
    maxHeight: ms(22),
    borderRadius: ms(11),
  },
  compactCompletedOuterRing: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
  },
  compactCompletedInnerFill: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
  },
  /** Today: Figma tucks the dot inside the grey box at the ring's bottom-right. */
  menstruationBadgeToday: {
    // Figma: tucked against the ring's bottom-right, inside the 5pt-padded box.
    position: "absolute",
    right: ms(-1.5),
    bottom: ms(-1),
    zIndex: 3,
  },
  /** Non-today days: warning's corner, nudged left toward the ring. */
  menstruationBadgeSlot: {
    position: "absolute",
    bottom: 0,
    right: ms(-3.5),
    zIndex: 3,
  },
  /** No fast that day: shift the dot further left (no ring to clear). */
  menstruationBadgeNoFastOffset: {
    transform: [{ translateX: ms(-2) }],
  },
  /** Figma: 5pt menstruation dot, every day. */
  menstruationBadge: {
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: Colors.light.red,
  },
  missedWarningIcon: {
    position: "absolute",
    bottom: 0,
    right: ms(-6),
    zIndex: 3,
  },
  dawoodMissedWarningOutside: {
    position: "absolute",
    bottom: ms(-2),
    right: ms(-8),
    zIndex: 3,
  },
  cycleRestartIcon: {
    position: "absolute",
    bottom: ms(-4),
    right: ms(-14),
    zIndex: 4,
  },
  dayGregorian: {
    fontSize: ms(12),
    fontWeight: "500",
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    lineHeight: ms(14),
    textAlign: "center",
  },
  compactDayGregorian: {
    fontSize: ms(11),
    lineHeight: ms(13),
  },
  dayGregorianAboveDot: {
    zIndex: 2,
    elevation: 2,
  },
  dayHijri: {
    fontSize: ms(10),
    color: Colors.light.grey,
    marginTop: 0,
    lineHeight: ms(12),
    fontWeight: "400",
    fontFamily: fonts.primary.regular,
    textAlign: "center",
  },
  dobSelectedMarker: {
    backgroundColor: Colors.light.calendarTodayBg,
    borderRadius: ms(5),
    paddingHorizontal: ms(2),
    paddingVertical: ms(1),
    alignItems: "center",
    justifyContent: "center",
    minWidth: ms(20),
  },
  /** Same chrome every fasting day (mirrors cycleStartMarker). */
  plannedProgressDayMarker: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: ms(4),
    borderRadius: ms(4),
    minWidth: ms(15),
  },
  /** Today only — background, no size/spacing change (mirrors cycleStartMarkerSelected). */
  plannedProgressTodayMarker: {
    backgroundColor: Colors.light.calendarTodayBg,
  },
  expandedTodayMarker: {
    // 28 slot + 5 each side = 38: room for the red dot with a small gap
    // on both sides (ring | dot | box edge). Columns are wider than the cell.
    paddingHorizontal: ms(5),
    paddingTop: ms(6),
    paddingBottom: ms(9),
    position: "relative",
    // The cell centres this box, so the extra 3pt of bottom padding lifts the
    // content by half of it. Offsetting by that same half keeps today's
    // Gregorian/Hijri on the row's baseline; the box just extends below.
    top: ms(1.5),
  },
  plannedProgressTodayGregorian: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
  /** Figma: Hijri sits just under the ring (~18pt centre-to-centre with the Gregorian digit). */
  plannedProgressDayHijri: {
    marginTop: ms(2),
    lineHeight: ms(12),
  },
  compactDayHijri: {
    fontSize: ms(9),
    lineHeight: ms(11),
  },
  /**
   * Cell hugs its content (24 ring slot + 2 gap + 12 Hijri line = 38) so the
   * marginBottom is the exact visual gap between rows — Figma: 12.
   */
  plannedProgressDayCell: {
    height: ms(38),
    marginBottom: ms(12),
  },
  /**
   * No top padding: the parent fasting track's gap (HOME_SECTION_GAP = 24)
   * is the full Figma spacing between the legend card and the weekday names.
   */
  plannedProgressGrid: {
    paddingTop: 0,
  },
  expandedColumnsGrid: {
    paddingHorizontal: ms(4),
  },
  /** Figma: 16 between the weekday names and the first row of dates. */
  plannedProgressWeekdayLabel: {
    marginBottom: ms(16),
  },
  plannedProgressPaddingDayCell: {
    height: ms(38),
    marginBottom: ms(12),
  },
  cycleStartWeekdayLabel: {
    color: Colors.light.white,
    marginBottom: ms(8),
    fontSize: ms(12),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
  },
  cycleStartDayPressable: {
    width: ms(36),
  },
  cycleStartDayCell: {
    width: ms(36),
    height: s(52),
    paddingVertical: 0,
    borderRadius: 0,
    marginBottom: ms(7),
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  cycleStartMarker: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: ms(4),

    borderRadius: ms(4),
    minWidth: ms(15),
  },
  cycleStartMarkerSelected: {
    backgroundColor: Colors.light.calendarTodayBg,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.55)",
  },
  cycleStartMarkerSelectedNoBorder: {
    borderWidth: 0,
  },
  cycleStartDayGregorian: {
    fontSize: ms(12),
    lineHeight: ms(20),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    color: Colors.light.white,
    textAlign: "center",
  },
  cycleStartDayGregorianSelected: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
  cycleStartDayHijri: {
    fontSize: ms(10),
    marginTop: ms(2),
    lineHeight: ms(14),
    color: Colors.light.grey,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    textAlign: "center",
  },
  cycleStartPaddingDayCell: {
    width: ms(36),
    height: s(52),
  },
});
