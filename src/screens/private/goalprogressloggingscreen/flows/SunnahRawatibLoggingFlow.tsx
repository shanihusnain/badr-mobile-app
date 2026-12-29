import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import {
  CalendarFlippingIcon,
  WhiteClockIcon,
  WhitePrayerMatIcon,
  WhiteTimerIcon,
} from "@/assets/icons";
import { SunnahRawatibDetailedIbadhasIcon } from "@/assets/icons/SunnahRawatibDetailedIbadhasIcon";
import { GoalData } from "../../home/components/goalsData";
import { DateStep } from "../components/DateStep";
import { formatProgressLoggingDateLabel } from "../progressLoggingConfig";
import {
  StartTimeStep,
  DurationStep,
  getCurrentStartTimeParts,
  getPrayerWindowFromTimeline,
  isDurationEntered,
  type StartTimeParts,
} from "../components/TimePickerSteps";
import { OptionSelectStep } from "../components/OptionSelectStep";
import { FlowCard } from "../components/FlowCard";
import {
  SunnahRawatibPrayerSelectStep,
  type SunnahPrayerId,
} from "../components/SunnahRawatibPrayerSelectStep";
import {
  styles as commonStyles,
  FLOW_CARD_HEIGHT,
} from "../components/DailyProgressLogging.styles";
import type { ProgressLogEntry } from "../types";
import { useOptionalPrayerGoalFrameContext } from "../prayerGoalFrameContext";
import {
  getSunnahAfterDhuhrPrayersPerDay,
  getSunnahBeforeAsrPrayersPerDay,
  getPrayerFrameAchievementLabel,
  prayerFrameShowsInsights,
} from "@/src/utils/prayerGoalFrameMap";
import { resolvePrayerTypeFromGoalId } from "@/src/utils/prayerGoalMap";
import { useGetDashboardDataForDate } from "@/src/api/queries/useGetDashboardDataForDate";
import { useGetPrayerGoalFrame } from "@/src/api/queries/useGetPrayerGoalFrame";
import type { PrayerGoalFrameData } from "@/src/api/queries/useGetPrayerGoalFrame";
import {
  isFiveDailyDayDetail,
  isMissedPastPrayerDayDetail,
  isPrayerGoalDayDetailForDate,
  isSunnahRawatibSlotInGoal,
  isSunnahRawatibSlotPartiallyLogged,
  isSunnahRawatibSlotSelectable,
  readSunnahRawatibSlotDailyTarget,
  readSunnahRawatibSlotRemaining,
  readSunnahRawatibSlotUserLoggedCount,
  useGetPrayerGoalDayDetail,
  type SunnahRawatibDayDetail,
} from "@/src/api/queries/useGetPrayerGoalDayDetail";
import {
  useLogSunnahRawatibGoal,
  type LogSunnahRawatibPayload,
  type SunnahRawatibSlot,
} from "@/src/api/mutations/useLogSunnahRawatibGoal";
import { getApiErrorMessage } from "@/src/config/toastConfig";
import { AddLoggingFlowIcon } from "@/assets/icons";
import { LoggingBackdrop } from "../components/LoggingBackdrop";
import { ms } from "@/src/utils/responsive";
import { useSyncBrowseWeekToDate } from "../weeklyBrowseFrameContext";

// ─── Types ────────────────────────────────────────────────────────────────────

type SunnahPrayerStepId =
  | "date"
  | "select-prayer"
  | "rakahs-quantity"
  | "start-time"
  | "time-spent";

type PrayerCountOption = "1" | "2";

type FlowMode = "collapsed" | "active";

type Props = {
  goalData: GoalData;
  onLogComplete?: (entry: ProgressLogEntry) => void;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const toDateString = (date: Date) => moment(date).format("YYYY-MM-DD");

/** API 400 when startTime is outside the allowed prayer window. */
function isSunnahStartTimeOutsideWindowError(error: unknown): boolean {
  const message = getApiErrorMessage(error, "").toLowerCase();
  return (
    message.includes("falls outside") ||
    message.includes("outside the") ||
    message.includes("only be logged within") ||
    message.includes("only be logged between") ||
    message.includes("has not begun yet") ||
    message.includes("wait until") ||
    (message.includes("starttime") &&
      (message.includes("window") ||
        message.includes("before") ||
        message.includes("after") ||
        message.includes("between")))
  );
}

const SUNNAH_OPTION_IDS: SunnahPrayerId[] = [
  "before_fajr",
  "before_dhuhr",
  "after_dhuhr",
  "before_asr",
  "after_maghrib",
  "after_isha",
];

const SUNNAH_UI_TO_API_SLOT: Record<SunnahPrayerId, SunnahRawatibSlot> = {
  before_fajr: "BEFORE_FAJR",
  before_dhuhr: "BEFORE_DHUHR",
  after_dhuhr: "AFTER_DHUHR",
  before_asr: "BEFORE_ASR",
  after_maghrib: "AFTER_MAGHRIB",
  after_isha: "AFTER_ISHA",
};

/**
 * AM/PM limits by sunnah slot (aligned with Five Daily):
 * Fajr → AM; Dhuhr → AM|PM; Asr → PM; Maghrib → PM; Isha → AM|PM.
 */
function getSunnahAllowedPeriods(
  prayer: SunnahPrayerId | null,
): ReadonlyArray<"am" | "pm"> {
  if (!prayer) return ["am", "pm"];
  if (prayer === "before_fajr") return ["am"];
  if (
    prayer === "before_dhuhr" ||
    prayer === "after_dhuhr" ||
    prayer === "after_isha"
  ) {
    return ["am", "pm"];
  }
  // before_asr, after_maghrib
  return ["pm"];
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function SunnahRawatibLoggingFlow({
  goalData,
  onLogComplete,
}: Props) {
  const { t } = useTranslation();
  const [flowMode, setFlowMode] = useState<FlowMode>("collapsed");
  const [stepIndex, setStepIndex] = useState(0);

  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  useSyncBrowseWeekToDate(selectedDate);
  const [selectedPrayer, setSelectedPrayer] = useState<SunnahPrayerId | null>(
    null,
  );
  const [prayerCount, setPrayerCount] = useState<PrayerCountOption>("1");

  const initialStart = getCurrentStartTimeParts();
  const [startHour, setStartHour] = useState(initialStart.hour);
  const [startMinute, setStartMinute] = useState(initialStart.minute);
  const [startPeriod, setStartPeriod] = useState<"am" | "pm">(
    initialStart.period,
  );
  const [isPeriodDropdownOpen, setIsPeriodDropdownOpen] = useState(false);

  const [durationHours, setDurationHours] = useState("0");
  const [durationMinutes, setDurationMinutes] = useState("0");
  const [startTimeInvalid, setStartTimeInvalid] = useState(false);

  const clearStartTimeInvalid = useCallback(() => {
    setStartTimeInvalid(false);
  }, []);

  const applyStartTimeParts = useCallback((parts: StartTimeParts) => {
    setStartHour(parts.hour);
    setStartMinute(parts.minute);
    setStartPeriod(parts.period);
  }, []);

  const { data: dashboardForDate } = useGetDashboardDataForDate(
    flowMode === "active" ? selectedDate : "",
  );

  const getSunnahPrayerTimelineKey = useCallback(
    (prayer: SunnahPrayerId | null): string | null => {
      switch (prayer) {
        case "before_fajr":
          return "fajr";
        case "before_dhuhr":
        case "after_dhuhr":
          return "dhuhr";
        case "before_asr":
          return "asr";
        case "after_maghrib":
          return "maghrib";
        case "after_isha":
          return "isha";
        default:
          return null;
      }
    },
    [],
  );

  const onTimePrayerWindow = useMemo(() => {
    if (!selectedPrayer) return null;
    const key = getSunnahPrayerTimelineKey(selectedPrayer);
    if (!key) return null;
    return getPrayerWindowFromTimeline(
      dashboardForDate?.prayerTimesCard?.timeline,
      key,
    );
  }, [
    dashboardForDate?.prayerTimesCard?.timeline,
    getSunnahPrayerTimelineKey,
    selectedPrayer,
  ]);

  const applyOnTimeWindowStart = useCallback(
    (prayer: SunnahPrayerId) => {
      const key = getSunnahPrayerTimelineKey(prayer);
      const window = key
        ? getPrayerWindowFromTimeline(
            dashboardForDate?.prayerTimesCard?.timeline,
            key,
          )
        : null;
      if (window) {
        applyStartTimeParts(window.startParts);
        setStartTimeInvalid(false);
        return;
      }
      const now = getCurrentStartTimeParts();
      applyStartTimeParts(now);
    },
    [
      applyStartTimeParts,
      dashboardForDate?.prayerTimesCard?.timeline,
      getSunnahPrayerTimelineKey,
    ],
  );

  useEffect(() => {
    if (!selectedPrayer) return;
    applyOnTimeWindowStart(selectedPrayer);
  }, [applyOnTimeWindowStart, selectedPrayer]);

  const handleSetStartHour = useCallback(
    (h: string) => {
      clearStartTimeInvalid();
      setStartHour(h);
    },
    [clearStartTimeInvalid],
  );
  const handleSetStartMinute = useCallback(
    (m: string) => {
      clearStartTimeInvalid();
      setStartMinute(m);
    },
    [clearStartTimeInvalid],
  );
  const handleSetStartPeriod = useCallback(
    (p: "am" | "pm") => {
      clearStartTimeInvalid();
      setStartPeriod(p);
    },
    [clearStartTimeInvalid],
  );

  const allowedStartPeriods = useMemo(
    () => getSunnahAllowedPeriods(selectedPrayer),
    [selectedPrayer],
  );

  useEffect(() => {
    if (!allowedStartPeriods.includes(startPeriod)) {
      setStartPeriod(allowedStartPeriods[0] ?? "am");
      setIsPeriodDropdownOpen(false);
    }
  }, [allowedStartPeriods, startPeriod]);

  const { mutateAsync: logSunnah, isPending: isLogging } =
    useLogSunnahRawatibGoal();

  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const frame = prayerFrame?.frame;
  const slotConfig = frame?.slotConfig;

  const prayerType =
    resolvePrayerTypeFromGoalId(goalData.id) ?? "SUNNAH_RAWATIB";

  // Frame slotConfig: after Dhuhr 1|2, before Asr 0|1|2 prayers/day.
  const afterDhuhrPrayersPerDay = getSunnahAfterDhuhrPrayersPerDay(slotConfig);
  const beforeAsrPrayersPerDay = getSunnahBeforeAsrPrayersPerDay(slotConfig);
  const beforeAsrInGoal = beforeAsrPrayersPerDay > 0;

  const frameAvailableSunnahOptions = useMemo(
    () =>
      SUNNAH_OPTION_IDS.filter((id) => {
        if (id === "before_asr" && !beforeAsrInGoal) return false;
        return true;
      }),
    [beforeAsrInGoal],
  );

  /** Fixed / max prayer count for a slot (frame fallback before day-detail loads). */
  const getSlotTargetCount = useCallback(
    (prayerId: SunnahPrayerId): number => {
      switch (prayerId) {
        case "before_dhuhr":
          return 2;
        case "after_dhuhr":
          return afterDhuhrPrayersPerDay;
        case "before_asr":
          return beforeAsrPrayersPerDay > 0 ? beforeAsrPrayersPerDay : 1;
        default:
          return 1;
      }
    },
    [afterDhuhrPrayersPerDay, beforeAsrPrayersPerDay],
  );

  const goalLabelParts = useMemo(() => {
    return {
      title: frame?.goal.label ?? t("progressLogging.sunnahRawatibPrayers"),
    };
  }, [frame?.goal.label, t]);

  const badgeStatus = useMemo(() => {
    if (!frame) {
      return {
        text: "---",
        type: "in-progress" as const,
      };
    }
    return getPrayerFrameAchievementLabel(frame, t);
  }, [frame, t]);

  const showInsights = frame ? prayerFrameShowsInsights(frame) : false;
  const isFullyAchieved = (frame?.goal.achievementPct ?? 0) >= 100;

  const todayString = toDateString(new Date());
  const cycleStart = frame?.cycle?.cycleStart?.slice(0, 10);
  const cycleEnd = frame?.cycle?.cycleEnd?.slice(0, 10);
  const maxSelectableDate =
    cycleEnd && cycleEnd < todayString ? cycleEnd : todayString;

  const selectedDateWeekNumber = useMemo(() => {
    const start = frame?.cycle?.cycleStart;
    const totalWeeks = frame?.cycle?.totalWeeks;
    if (!start) return undefined;
    const week =
      Math.floor(
        moment(selectedDate, "YYYY-MM-DD").diff(
          moment(start, "YYYY-MM-DD"),
          "days",
        ) / 7,
      ) + 1;
    if (totalWeeks != null) return Math.min(Math.max(1, week), totalWeeks);
    return Math.max(1, week);
  }, [frame?.cycle?.cycleStart, frame?.cycle?.totalWeeks, selectedDate]);

  const { data: selectedDateWeekFrame, refetch: refetchSelectedDateWeek } =
    useGetPrayerGoalFrame(prayerType, {
      weekNumber: selectedDateWeekNumber,
      enabled: selectedDateWeekNumber != null,
    });

  const {
    data: dayDetailRaw,
    isLoading: dayDetailLoading,
    isFetching: dayDetailFetching,
    refetch: refetchDayDetail,
  } = useGetPrayerGoalDayDetail(prayerType, selectedDate, {
    enabled: flowMode === "active" && !!selectedDate,
  });

  const dayDetail = useMemo((): SunnahRawatibDayDetail | null => {
    if (!isPrayerGoalDayDetailForDate(dayDetailRaw, selectedDate)) return null;
    if (
      isFiveDailyDayDetail(dayDetailRaw) ||
      isMissedPastPrayerDayDetail(dayDetailRaw)
    ) {
      return null;
    }
    return dayDetailRaw as SunnahRawatibDayDetail;
  }, [dayDetailRaw, selectedDate]);

  /** Goal slots for this date — from day-detail `enabled` + `dailyTarget`. */
  const availableSunnahOptions = useMemo(() => {
    if (dayDetail?.slots) {
      return SUNNAH_OPTION_IDS.filter((id) =>
        isSunnahRawatibSlotInGoal(dayDetail.slots[SUNNAH_UI_TO_API_SLOT[id]]),
      );
    }
    return frameAvailableSunnahOptions;
  }, [dayDetail, frameAvailableSunnahOptions]);

  /** Prefer week query; fall back to dashboard frame when it already has this date. */
  const frameForSelectedDate = useMemo(() => {
    const dateIn = (candidate?: PrayerGoalFrameData | null) =>
      candidate?.week.days.some(
        (d) => d.date === selectedDate || d.date.startsWith(`${selectedDate}`),
      );

    if (dateIn(selectedDateWeekFrame)) return selectedDateWeekFrame;
    if (dateIn(frame)) return frame;
    return selectedDateWeekFrame ?? frame;
  }, [selectedDateWeekFrame, frame, selectedDate]);

  const isSunnahSlotMenstruationFromFrame = useCallback(
    (prayerId: SunnahPrayerId) => {
      const day = frameForSelectedDate?.week.days.find(
        (d) => d.date === selectedDate || d.date.startsWith(`${selectedDate}`),
      );
      if (!day) return false;
      if (day.slots) {
        const raw = day.slots[SUNNAH_UI_TO_API_SLOT[prayerId]];
        if (raw && typeof raw === "object") {
          const flagged = (raw as { isMenstruationSlot?: boolean })
            .isMenstruationSlot;
          if (typeof flagged === "boolean") return flagged;
        }
        const hasAnySlotFlag = Object.values(day.slots).some(
          (value) =>
            value != null &&
            typeof value === "object" &&
            typeof (value as { isMenstruationSlot?: boolean })
              .isMenstruationSlot === "boolean",
        );
        if (hasAnySlotFlag) return false;
      }
      // Older Sunnah payloads: whole-day flag, no per-slot menstruation.
      return Boolean(day.isMenstruationDay);
    },
    [frameForSelectedDate, selectedDate],
  );

  /** Slot targets for the selected date (day-detail `dailyTarget`, then frame config). */
  const slotTargetsForSelectedDate = useMemo(() => {
    const targets: Partial<Record<SunnahPrayerId, number>> = {};
    for (const id of availableSunnahOptions) {
      const apiKey = SUNNAH_UI_TO_API_SLOT[id];
      const fromDetail = readSunnahRawatibSlotDailyTarget(
        dayDetail?.slots?.[apiKey],
      );
      targets[id] = fromDetail > 0 ? fromDetail : getSlotTargetCount(id);
    }
    return targets;
  }, [availableSunnahOptions, dayDetail, getSlotTargetCount]);

  /** User-logged units per slot for the selected date (excludes auto-qadha). */
  const slotLoggedCountsForSelectedDate = useMemo(() => {
    const counts: Partial<Record<SunnahPrayerId, number>> = {};
    const optionIds = dayDetail?.slots
      ? SUNNAH_OPTION_IDS.filter((id) =>
          isSunnahRawatibSlotInGoal(dayDetail.slots[SUNNAH_UI_TO_API_SLOT[id]]),
        )
      : availableSunnahOptions;

    if (dayDetail?.slots) {
      for (const id of optionIds) {
        const apiKey = SUNNAH_UI_TO_API_SLOT[id];
        counts[id] = readSunnahRawatibSlotUserLoggedCount(
          dayDetail.slots[apiKey],
        );
      }
      return counts;
    }

    const day = frameForSelectedDate?.week.days.find(
      (d) => d.date === selectedDate || d.date.startsWith(`${selectedDate}`),
    );
    if (!day?.slots) return counts;

    for (const id of optionIds) {
      const raw = (day.slots as Record<string, unknown>)[
        SUNNAH_UI_TO_API_SLOT[id]
      ];
      if (typeof raw === "number" && Number.isFinite(raw)) {
        counts[id] = Math.max(0, raw);
      }
    }
    return counts;
  }, [dayDetail, frameForSelectedDate, selectedDate, availableSunnahOptions]);

  const isPrayerFullyLogged = useCallback(
    (prayerId: SunnahPrayerId) => {
      const logged = slotLoggedCountsForSelectedDate[prayerId] ?? 0;
      const target =
        slotTargetsForSelectedDate[prayerId] ?? getSlotTargetCount(prayerId);
      return logged >= target && target > 0;
    },
    [
      slotLoggedCountsForSelectedDate,
      slotTargetsForSelectedDate,
      getSlotTargetCount,
    ],
  );

  const isPrayerPartiallyLogged = useCallback(
    (prayerId: SunnahPrayerId) => {
      const slot = dayDetail?.slots?.[SUNNAH_UI_TO_API_SLOT[prayerId]];
      if (slot) return isSunnahRawatibSlotPartiallyLogged(slot);
      const logged = slotLoggedCountsForSelectedDate[prayerId] ?? 0;
      const target =
        slotTargetsForSelectedDate[prayerId] ?? getSlotTargetCount(prayerId);
      return logged > 0 && target > 0 && logged < target;
    },
    [
      dayDetail,
      slotLoggedCountsForSelectedDate,
      slotTargetsForSelectedDate,
      getSlotTargetCount,
    ],
  );

  const lockedPrayersForSelectedDate = useMemo(() => {
    if (!dayDetail?.slots) return [];
    return availableSunnahOptions.filter((id) => {
      const apiKey = SUNNAH_UI_TO_API_SLOT[id];
      const slot = dayDetail.slots?.[apiKey];
      if (isPrayerFullyLogged(id)) return false;
      return !isSunnahRawatibSlotSelectable(slot, {
        isMenstruationSlot: isSunnahSlotMenstruationFromFrame(id),
      });
    });
  }, [
    dayDetail,
    availableSunnahOptions,
    isPrayerFullyLogged,
    isSunnahSlotMenstruationFromFrame,
  ]);

  /** Wait for day-detail before prayer select / forward (same as Five Daily). */
  const dayDetailLoadingState =
    flowMode === "active" &&
    (dayDetailLoading || dayDetailFetching || dayDetail == null);

  /** Forward from select-prayer: slot in goal and not fully user-logged. */
  const canProceedFromPrayerSelect = useMemo(() => {
    if (!selectedPrayer) return false;
    if (dayDetailLoadingState) return false;
    if (!availableSunnahOptions.includes(selectedPrayer)) return false;
    if (isPrayerFullyLogged(selectedPrayer)) return false;
    const slot = dayDetail?.slots?.[SUNNAH_UI_TO_API_SLOT[selectedPrayer]];
    if (
      slot &&
      !isSunnahRawatibSlotSelectable(slot, {
        isMenstruationSlot: isSunnahSlotMenstruationFromFrame(selectedPrayer),
      })
    ) {
      return false;
    }
    return true;
  }, [
    dayDetailLoadingState,
    availableSunnahOptions,
    selectedPrayer,
    isPrayerFullyLogged,
    dayDetail,
    isSunnahSlotMenstruationFromFrame,
  ]);

  /** Slots fully completed by the user for this date — green tick on prayer select. */
  const fullyLoggedPrayers = useMemo(
    () => availableSunnahOptions.filter((id) => isPrayerFullyLogged(id)),
    [availableSunnahOptions, isPrayerFullyLogged],
  );

  /** Slots with user partial progress — green icon, still selectable. */
  const partiallyLoggedPrayers = useMemo(
    () => availableSunnahOptions.filter((id) => isPrayerPartiallyLogged(id)),
    [availableSunnahOptions, isPrayerPartiallyLogged],
  );

  /** Logged slots excluded from goal totals (menstruation window). */
  const notCountedPrayers = useMemo(() => {
    if (!dayDetail?.slots) return [] as SunnahPrayerId[];
    return availableSunnahOptions.filter((id) => {
      const slot = dayDetail.slots?.[SUNNAH_UI_TO_API_SLOT[id]];
      const userLogged = readSunnahRawatibSlotUserLoggedCount(slot);
      return userLogged > 0 && slot?.countsTowardGoal === false;
    });
  }, [availableSunnahOptions, dayDetail]);

  const remainingCountForSelected = useMemo(() => {
    if (!selectedPrayer) return 0;
    const slot = dayDetail?.slots?.[SUNNAH_UI_TO_API_SLOT[selectedPrayer]];
    if (slot) return readSunnahRawatibSlotRemaining(slot);
    const target =
      slotTargetsForSelectedDate[selectedPrayer] ??
      getSlotTargetCount(selectedPrayer);
    const logged = slotLoggedCountsForSelectedDate[selectedPrayer] ?? 0;
    return Math.max(0, target - logged);
  }, [
    dayDetail,
    slotTargetsForSelectedDate,
    getSlotTargetCount,
    selectedPrayer,
    slotLoggedCountsForSelectedDate,
  ]);

  /**
   * Count step only for dual-capacity slots the user can choose 1|2 on
   * (after Dhuhr / before Asr). Before Dhuhr is always 2 — skip the question.
   */
  const requiresPrayerCountStep = useMemo(() => {
    if (!selectedPrayer) return false;
    if (selectedPrayer === "before_dhuhr") return false;
    const target =
      slotTargetsForSelectedDate[selectedPrayer] ??
      getSlotTargetCount(selectedPrayer);
    const logged = slotLoggedCountsForSelectedDate[selectedPrayer] ?? 0;
    return target >= 2 && logged === 0;
  }, [
    slotTargetsForSelectedDate,
    getSlotTargetCount,
    selectedPrayer,
    slotLoggedCountsForSelectedDate,
  ]);

  const STEPS: SunnahPrayerStepId[] = useMemo(
    () =>
      requiresPrayerCountStep
        ? [
            "date",
            "select-prayer",
            "rakahs-quantity",
            "start-time",
            "time-spent",
          ]
        : ["date", "select-prayer", "start-time", "time-spent"],
    [requiresPrayerCountStep],
  );

  const currentStep = STEPS[Math.min(stepIndex, STEPS.length - 1)];
  const isLastStep = stepIndex === STEPS.length - 1;

  useEffect(() => {
    if (stepIndex > STEPS.length - 1) {
      setStepIndex(STEPS.length - 1);
    }
  }, [STEPS.length, stepIndex]);

  useEffect(() => {
    setSelectedDate((current) => {
      if (cycleStart && current < cycleStart) return cycleStart;
      if (maxSelectableDate && current > maxSelectableDate)
        return maxSelectableDate;
      return current;
    });
  }, [cycleStart, maxSelectableDate]);

  // Drop invalid selection; do not auto-pick another slot (same as Five Daily).
  useEffect(() => {
    setSelectedPrayer((current) => {
      if (!current) return null;
      if (!availableSunnahOptions.includes(current)) return null;
      if (isPrayerFullyLogged(current)) return null;
      // Keep the choice while day-detail is still loading.
      if (!dayDetail?.slots) return current;
      const currentSlot = dayDetail.slots[SUNNAH_UI_TO_API_SLOT[current]];
      if (
        !isSunnahRawatibSlotSelectable(currentSlot, {
          isMenstruationSlot: isSunnahSlotMenstruationFromFrame(current),
        })
      ) {
        return null;
      }
      return current;
    });
  }, [
    availableSunnahOptions,
    dayDetail,
    isPrayerFullyLogged,
    isSunnahSlotMenstruationFromFrame,
  ]);

  // Changing the log date should not keep a prior prayer highlighted.
  useEffect(() => {
    setSelectedPrayer(null);
  }, [selectedDate]);

  const dateLabel = formatProgressLoggingDateLabel(
    selectedDate,
    todayString,
    t("progressLogging.today"),
  );

  const shiftDate = (direction: -1 | 1) => {
    const next = moment(selectedDate, "YYYY-MM-DD")
      .add(direction, "days")
      .format("YYYY-MM-DD");
    if (cycleStart && direction === -1 && next < cycleStart) return;
    if (direction === 1 && next > maxSelectableDate) return;
    setStartTimeInvalid(false);
    setSelectedDate(next);
  };

  // ─── Flow handlers ─────────────────────────────────────────────────────────

  const resetFlow = useCallback(() => {
    const now = getCurrentStartTimeParts();
    setFlowMode("collapsed");
    setStepIndex(0);
    setSelectedDate(toDateString(new Date()));
    setSelectedPrayer(null);
    setPrayerCount("1");
    setStartHour(now.hour);
    setStartMinute(now.minute);
    setStartPeriod(now.period);
    setDurationHours("0");
    setDurationMinutes("0");
    setIsPeriodDropdownOpen(false);
    setStartTimeInvalid(false);
  }, []);

  const goToStartTimeStepWithError = useCallback(() => {
    const startTimeIndex = STEPS.indexOf("start-time");
    if (startTimeIndex >= 0) {
      setStepIndex(startTimeIndex);
    }
    setStartTimeInvalid(true);
    setIsPeriodDropdownOpen(false);
  }, [STEPS]);

  const handleOpenFlow = useCallback(() => {
    if (isFullyAchieved) return;
    setSelectedPrayer(null);
    setFlowMode("active");
  }, [isFullyAchieved]);

  useEffect(() => {
    if (flowMode !== "active" || !selectedDate) return;
    void refetchDayDetail();
  }, [flowMode, selectedDate, refetchDayDetail]);

  const handleBack = () => {
    if (stepIndex === 0) {
      resetFlow();
      return;
    }
    setStepIndex((i) => i - 1);
  };

  const handleForward = () => {
    if (currentStep === "date") {
      setSelectedPrayer(null);
    }
    if (currentStep === "select-prayer" && !canProceedFromPrayerSelect) return;
    if (!isLastStep) setStepIndex((i) => i + 1);
  };

  const handleSelectPrayer = (id: SunnahPrayerId) => {
    if (isPrayerFullyLogged(id)) return;
    if (lockedPrayersForSelectedDate.includes(id)) return;
    setStartTimeInvalid(false);
    setSelectedPrayer((current) => (current === id ? null : id));
    setPrayerCount("1");
  };

  const formatStartTimeForApi = () => {
    const hourNum = parseInt(startHour || "0", 10) || 0;
    const minuteNum = parseInt(startMinute || "0", 10) || 0;
    let hour24 = hourNum % 12;
    if (startPeriod === "pm") hour24 += 12;
    const hh = String(Math.max(0, hour24)).padStart(2, "0");
    const mm = String(Math.max(0, minuteNum)).padStart(2, "0");
    return `${hh}:${mm}`;
  };

  const buildDurationMinutesForApi = () => {
    const h = parseInt(durationHours || "0", 10) || 0;
    const m = parseInt(durationMinutes || "0", 10) || 0;
    return h * 60 + m;
  };

  const getCountToLog = () => {
    if (!selectedPrayer) return 0;
    if (requiresPrayerCountStep) return Number(prayerCount);
    const target =
      slotTargetsForSelectedDate[selectedPrayer] ??
      getSlotTargetCount(selectedPrayer);
    // Partial dual slot: only log remaining; otherwise log the slot target.
    if (remainingCountForSelected > 0 && remainingCountForSelected < target) {
      return remainingCountForSelected;
    }
    return target;
  };

  const handleConfirm = () => {
    if (isLogging) return;
    if (!selectedPrayer) return;
    if (isPrayerFullyLogged(selectedPrayer)) return;

    const payload: LogSunnahRawatibPayload = {
      date: selectedDate,
      sunnahSlot: SUNNAH_UI_TO_API_SLOT[selectedPrayer],
      startTime: formatStartTimeForApi(),
      durationMinutes: buildDurationMinutesForApi(),
      count: getCountToLog(),
    };

    void (async () => {
      try {
        await logSunnah(payload);
        await Promise.all([
          prayerFrame?.refetch(),
          refetchSelectedDateWeek(),
          refetchDayDetail(),
        ]);
        onLogComplete?.({
          type: "sunnah-rawatib",
          goalId: goalData.id,
          date: selectedDate,
          prayer: selectedPrayer,
          rakahsQuantity: payload.count === 2 ? "Two" : "One",
          startTime: payload.startTime,
          durationMinutes: payload.durationMinutes,
        } as any);
        resetFlow();
      } catch (error) {
        // Toast handled in mutation onError
        if (isSunnahStartTimeOutsideWindowError(error)) {
          goToStartTimeStepWithError();
        }
      }
    })();
  };

  // ─── Step header (Figma / shared prayer-flow icons) ────────────────────────

  const getStepHeader = (step: SunnahPrayerStepId) => {
    switch (step) {
      case "date":
        return {
          icon: <CalendarFlippingIcon size={ms(24)} />,
          label: t("progressLogging.whichDay"),
        };
      case "select-prayer":
        return {
          icon: <WhitePrayerMatIcon size={ms(26)} />,
          label: t("progressLogging.selectPrayer"),
        };
      case "rakahs-quantity": {
        const prayerNameKey =
          selectedPrayer === "before_asr"
            ? "progressLogging.sunnahPrayerBeforeAsr"
            : "progressLogging.sunnahPrayerAfterDhuhr";
        return {
          icon: <WhitePrayerMatIcon size={ms(26)} />,
          label: t("progressLogging.sunnahDidYouPray1Or2", {
            prayer: t(prayerNameKey),
          }),
        };
      }
      case "start-time":
        return {
          icon: <WhiteClockIcon size={ms(26)} />,
          label: t("progressLogging.enterStartTime"),
        };
      case "time-spent":
        return {
          icon: <WhiteTimerIcon size={ms(26)} />,
          label: t("progressLogging.enterTimeSpent"),
        };
    }
  };

  // ─── Step content ──────────────────────────────────────────────────────────

  const renderStepContent = (step: SunnahPrayerStepId) => {
    switch (step) {
      case "date":
        return (
          <DateStep
            dateLabel={dateLabel}
            selectedDate={selectedDate}
            todayString={todayString}
            minSelectableDate={cycleStart}
            maxSelectableDate={maxSelectableDate}
            onShiftDate={shiftDate}
            styles={commonStyles}
          />
        );
      case "select-prayer":
        return (
          <SunnahRawatibPrayerSelectStep
            options={availableSunnahOptions}
            selectedPrayer={selectedPrayer}
            onSelectPrayer={handleSelectPrayer}
            categoryColor={Colors.light.green}
            fullyLoggedPrayers={fullyLoggedPrayers}
            partiallyLoggedPrayers={partiallyLoggedPrayers}
            lockedPrayers={lockedPrayersForSelectedDate}
            notCountedPrayers={notCountedPrayers}
            t={t}
            styles={commonStyles}
          />
        );
      case "rakahs-quantity":
        return (
          <OptionSelectStep<PrayerCountOption>
            options={["1", "2"]}
            selectedValue={prayerCount}
            onSelectValue={setPrayerCount}
            getLabel={(val) =>
              val === "1"
                ? t("progressLogging.sunnahPrayerCount1")
                : t("progressLogging.sunnahPrayerCount2")
            }
            radioInnerColor={Colors.light.white}
            styles={commonStyles}
          />
        );
      case "start-time":
        return (
          <StartTimeStep
            startHour={startHour}
            setStartHour={handleSetStartHour}
            startMinute={startMinute}
            setStartMinute={handleSetStartMinute}
            startPeriod={startPeriod}
            setStartPeriod={handleSetStartPeriod}
            isPeriodDropdownOpen={isPeriodDropdownOpen}
            setIsPeriodDropdownOpen={setIsPeriodDropdownOpen}
            styles={commonStyles}
            hasError={startTimeInvalid}
            allowedPeriods={allowedStartPeriods}
          />
        );
      case "time-spent":
        return (
          <DurationStep
            durationHours={durationHours}
            setDurationHours={setDurationHours}
            durationMinutes={durationMinutes}
            setDurationMinutes={setDurationMinutes}
            styles={commonStyles}
          />
        );
    }
  };

  const stepHeader = getStepHeader(currentStep);

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <>
      {flowMode === "active" && <LoggingBackdrop />}
      {flowMode === "active" && (
        <TouchableOpacity
          style={commonStyles.cancelButton}
          onPress={resetFlow}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={ms(20)} color={Colors.light.white} />
        </TouchableOpacity>
      )}

      <View style={commonStyles.section}>
        <Text
          style={[
            commonStyles.sectionTitle,
            flowMode === "active" && commonStyles.sectionTitleAboveOverlay,
          ]}
        >
          {t("progressLogging.myProgress")}
        </Text>

        <View style={commonStyles.cardAnchor}>
          {flowMode === "collapsed" ? (
            <View style={localStyles.summaryCard}>
              <View style={localStyles.summaryBody}>
                <View style={localStyles.summaryColumn}>
                  <View
                    style={[
                      localStyles.badge,
                      badgeStatus.type === "completed"
                        ? localStyles.badgeCompleted
                        : badgeStatus.type === "not-started"
                          ? localStyles.badgeNotStarted
                          : localStyles.badgeInProgress,
                      localStyles.badgeAlignedWithTitle,
                    ]}
                  >
                    <Text
                      style={[
                        localStyles.badgeText,
                        badgeStatus.type === "completed"
                          ? localStyles.badgeTextCompleted
                          : badgeStatus.type === "not-started"
                            ? localStyles.badgeTextNotStarted
                            : localStyles.badgeTextInProgress,
                      ]}
                    >
                      {badgeStatus.text}
                    </Text>
                  </View>
                  <View style={localStyles.summaryTitleRow}>
                    <View style={localStyles.summaryIconCircle}>
                      <SunnahRawatibDetailedIbadhasIcon
                        color={Colors.light.white}
                        size={ms(22)}
                      />
                    </View>
                    <View style={localStyles.summaryTitleBlock}>
                      <Text style={localStyles.summaryTitle} numberOfLines={2}>
                        {goalLabelParts.title}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <View style={localStyles.footerRow}>
                {showInsights ? (
                  <TouchableOpacity
                    style={localStyles.insightsBtn}
                    onPress={prayerFrame?.openInsights}
                    activeOpacity={0.8}
                  >
                    <Text style={localStyles.insightsText}>VIEW INSIGHTS</Text>
                    <Ionicons
                      name="chevron-forward"
                      size={ms(22)}
                      color={Colors.light.white}
                    />
                  </TouchableOpacity>
                ) : null}
              </View>

              <TouchableOpacity
                style={[
                  localStyles.addButton,
                  isFullyAchieved && localStyles.addButtonDisabled,
                ]}
                onPress={handleOpenFlow}
                activeOpacity={0.8}
                disabled={isFullyAchieved}
              >
                <AddLoggingFlowIcon size={ms(31)} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={commonStyles.flowCardLayer}>
              <FlowCard
                headerIcon={stepHeader.icon}
                headerLabel={stepHeader.label}
                onBack={handleBack}
                onForward={handleForward}
                onConfirm={handleConfirm}
                canGoForward={
                  !isLastStep &&
                  !(
                    currentStep === "select-prayer" &&
                    !canProceedFromPrayerSelect
                  )
                }
                canGoBack={stepIndex > 0}
                canConfirm={
                  isLastStep &&
                  !!selectedPrayer &&
                  !isLogging &&
                  !isPrayerFullyLogged(selectedPrayer) &&
                  isDurationEntered(durationHours, durationMinutes)
                }
                isConfirmLoading={isLogging}
                styles={commonStyles}
                style={commonStyles.inPlaceFlowCard}
              >
                {renderStepContent(currentStep)}
              </FlowCard>
            </View>
          )}
        </View>
      </View>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const localStyles = StyleSheet.create({
  summaryCard: {
    backgroundColor: Colors.light.green,
    borderRadius: ms(8),
    padding: ms(16),
    gap: ms(12),
    height: FLOW_CARD_HEIGHT,
    width: "100%",
    justifyContent: "space-between",
    position: "relative",
  },
  badge: {
    paddingHorizontal: ms(8),
    paddingVertical: ms(4),
    borderRadius: ms(4),
  },
  badgeInProgress: {
    backgroundColor: Colors.light.lightpurple,
  },
  badgeCompleted: {
    backgroundColor: Colors.light.lightgreenbadgecolor,
  },
  badgeNotStarted: {
    backgroundColor: Colors.light.paginationInactiveDot,
  },
  badgeText: {
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    fontWeight: "500",
    lineHeight: ms(12.5),
  },
  badgeTextInProgress: {
    color: Colors.light.darkblue,
  },
  badgeTextCompleted: {
    color: Colors.light.green,
  },
  badgeTextNotStarted: {
    color: Colors.light.notStartedTextColor,
  },
  summaryBody: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  /** One column: badge above, then icon + title row. */
  summaryColumn: {
    flex: 1,
    gap: ms(6),
    minWidth: 0,
  },
  /** Icon circle (38) + gap (6) so badge left-aligns with title text. */
  badgeAlignedWithTitle: {
    alignSelf: "flex-start",
    marginLeft: ms(44),
  },
  summaryTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
    minWidth: 0,
  },
  summaryIconCircle: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    backgroundColor: Colors.light.selectcategory,
    alignItems: "center",
    justifyContent: "center",
  },
  summaryTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(14),
    fontWeight: "600",
    lineHeight: ms(18),
    letterSpacing: 0,
    flexWrap: "wrap",
  },
  summaryTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: ms(2),
  },
  summaryTotalLine: {
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontSize: ms(12),
    fontWeight: "400",
    lineHeight: ms(14),
    marginTop: ms(4),
  },
  summaryTotalCount: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(12),
    fontWeight: "600",
    lineHeight: ms(14),
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: ms(4),
  },
  insightsBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(2),
    paddingBottom: ms(2),
  },
  insightsText: {
    color: Colors.light.white,
    fontFamily: fonts.primary.bold,
    fontSize: ms(14),
    fontWeight: "700",
  },
  spacer: {
    flex: 1,
  },
  addButton: {
    position: "absolute",
    right: ms(16),
    bottom: ms(15),
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonDisabled: {
    opacity: 0.35,
  },
});
