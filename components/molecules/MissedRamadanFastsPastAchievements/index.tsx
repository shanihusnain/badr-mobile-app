import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { CalendarGrid } from "@/components/molecules/CalendarGrid";
import { Colors } from "@/constants/theme";
import { INCOMPLETE_BAR_COLOR } from "../QuranHoursPastAchievements/pastAchievementStyles";
import { fonts } from "@/assets/fonts";
import { AchivementArrowIcon } from "@/assets/icons/AchivementArrowIcon";
import {
  InsightCardFlashIcon,
  InsightCardGoalTrackedIcon,
  InsightCardTickIcon,
  InsightCardTimeSpentIcon,
  InsightCardWeeklyAverageIcon,
  NegativeProgressIcon,
  PositiveProgressIcon,
} from "@/assets/icons";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  applyMissedRamadanAnalyticsView,
  formatMissedRamadanChartHoursLabel,
  formatMissedRamadanFastCountLabel,
  formatMissedRamadanFastTimeLabel,
  getMissedRamadanFastsPastAchievementSlice,
  getMissedRamadanTimeSpentByPeriod,
  getMissedRamadanGoalTrackedMonths,
  getTotalMissedRamadanFastsCompleted,
  getTotalMissedRamadanTimeSpentMinutes,
  type MissedRamadanAnalyticsView,
} from "@/src/screens/private/goalprogressloggingscreen/missedRamadanFastsPastAchievementData";
import {
  PAST_ACHIEVEMENT_NO_DATA,
  PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
  isPastAchievementBarEmpty,
} from "@/src/utils/pastAchievementNoData";
import { applyTimeSpentOnlyGreenChart } from "@/src/screens/private/goalprogressloggingscreen/quranRecitationPastAchievementData";
import type { PastAchievementPeriod } from "@/src/screens/private/goalprogressloggingscreen/quranHoursPastAchievementData";
import { QuranHoursPastAchievementChartBlock } from "../QuranHoursPastAchievements/QuranHoursPastAchievementChartBlock";
import { GraphBarSelectionFooter } from "../QuranHoursPastAchievements/GraphBarSelectionFooter";
import {
  applyProphetDawoodAnalyticsView,
  formatDawoodAchievementHijriFooter,
  formatProphetDawoodChartHoursLabel,
  formatProphetDawoodFastCountLabel,
  formatProphetDawoodFastTimeLabel,
  getProphetDawoodGoalTrackedMonths,
  getProphetDawoodTimeSpentByPeriod,
  getTotalProphetDawoodFastsCompleted,
  getTotalProphetDawoodTimeSpentMinutes,
  type ProphetDawoodAnalyticsView,
  type ProphetDawoodPeriodSlice,
} from "@/src/screens/private/goalprogressloggingscreen/prophetDawoodFastsPastAchievementData";
import { TopSpace } from "@/components/atoms/TopSpace";
import { FontAwesome } from "@expo/vector-icons";
import Feather from "@expo/vector-icons/Feather";
import { InsightCard } from "../InsightCard";
import type { InsightCardData } from "../PrayerPastAchievements/insightCardsData";
import { getGoalById } from "@/src/screens/private/home/components/goalsData";
import { PastAchievementStudyMaterial } from "@/components/molecules/PastAchievementStudyMaterial";
import { PastAchievementNarrativeText } from "@/components/molecules/PastAchievementNarrativeText";
import {
  useGetFastingGoalAchievements,
  type FastingAchievementsCalendarDay,
} from "@/src/api/queries/useGetFastingGoalAchievements";
import {
  createEmptyMissedRamadanAchievements,
  mapFastingApiKeyInsightsToCards,
  mapFastingGoalAchievementsToMissedRamadan,
  shiftFastingAchievementsPeriodStart,
} from "@/src/utils/fastingGoalAchievementsMap";
import { ms } from "@/src/utils/responsive";
import {
  PROGRESS_DATE_NAV_ARROW_SIZE,
  progressDateRangeText,
  progressSectionHeadingText,
} from "@/src/screens/private/goalprogressloggingscreen/progressSectionHeading";

function toProphetDawoodSliceFromApi(
  slice: ReturnType<typeof mapFastingGoalAchievementsToMissedRamadan>["slice"],
  calendar?: FastingAchievementsCalendarDay[] | null,
): ProphetDawoodPeriodSlice {
  const cycleRestartDate =
    (calendar ?? [])
      .find((day) => day.isRunStart)
      ?.date?.slice(0, 10) ?? null;

  return {
    chartPeriods: slice.chartPeriods,
    targetFasts: slice.targetFasts,
    completedFasts: slice.completedFasts,
    incompleteFasts: slice.incompleteFasts,
    achievementPercent: slice.achievementPercent,
    previousPeriodDeltaPercent: slice.previousPeriodDeltaPercent,
    dateRangeLabel: slice.dateRangeLabel,
    periodStartDate: slice.periodStartDate,
    periodEndDate: slice.periodEndDate,
    pageCount: slice.pageCount,
    activePageIndex: slice.activePageIndex,
    completedDates: slice.completedDates,
    missedDates: slice.skippedDates,
    upcomingDates: slice.upcomingDates,
    calendarMonthDate: slice.calendarMonthDate,
    cycleRestartDate,
    hasCycleReset: cycleRestartDate != null,
    trackedMonths: 0,
    cycleCount: 0,
  };
}

type Props = {
  refreshKey?: number;
  variant?: "missedRamadan" | "prophetDawood";
  isDetailed?: boolean;
  initialPeriod?: PastAchievementPeriod;
  initialAnalyticsView?:
  | MissedRamadanAnalyticsView
  | ProphetDawoodAnalyticsView;
};

const FASTING_INSIGHT_ICON_SIZE = ms(14);

function getMissedRamadanInsightIcon(card: InsightCardData) {
  const title = card.title.toUpperCase();
  const name = card.iconName;
  if (name === "calendar-outline" || title.includes("GOAL TRACKED")) {
    return <InsightCardGoalTrackedIcon size={FASTING_INSIGHT_ICON_SIZE} />;
  }
  if (name === "checkmark-circle-outline" || title.includes("COMPLETED")) {
    return <InsightCardTickIcon size={FASTING_INSIGHT_ICON_SIZE} />;
  }
  if (name === "flash" || title.includes("STREAK")) {
    return <InsightCardFlashIcon size={FASTING_INSIGHT_ICON_SIZE} />;
  }
  if (name === "scale-balance" || title.includes("AVERAGE")) {
    return <InsightCardWeeklyAverageIcon size={FASTING_INSIGHT_ICON_SIZE} />;
  }
  if (name === "time-outline" || title.includes("TIME")) {
    return <InsightCardTimeSpentIcon size={FASTING_INSIGHT_ICON_SIZE} />;
  }
  return undefined;
}

const PERIODS: PastAchievementPeriod[] = [
  "monthly",
  "threeMonths",
  "sixMonths",
];

const PERIOD_LABEL_KEYS: Record<PastAchievementPeriod, string> = {
  monthly: "progressLogging.periodMonthly",
  threeMonths: "progressLogging.periodThreeMonths",
  sixMonths: "progressLogging.periodSixMonths",
};

const ANALYTICS_VIEWS: MissedRamadanAnalyticsView[] = [
  "completedVsIncomplete",
  "completedVsTime",
];

const DAWOOD_ANALYTICS_VIEWS: ProphetDawoodAnalyticsView[] = [
  "completedVsIncomplete",
  "completedVsTime",
];

const ANALYTICS_VIEW_LABEL_KEYS: Record<MissedRamadanAnalyticsView, string> = {
  completedVsIncomplete: "progressLogging.analyticsCompletedVsIncomplete",
  completedVsTime: "progressLogging.analyticsCompletedVsTimeSpent",
};

const PERIOD_DELTA_LABEL_KEYS: Record<PastAchievementPeriod, string> = {
  monthly: "progressLogging.previousMonth",
  threeMonths: "progressLogging.previousThreeMonthsShort",
  sixMonths: "progressLogging.previousSixMonthsShort",
};

/** Figma: completed #B7977E (ringRamadan), incomplete #E0A739 (yellow). */
const RAMADAN_BAR_COLORS: [string, string] = [
  Colors.light.ringRamadan,
  Colors.light.yellow,
];
/** Figma: Completed vs. Time Spent bars use the Ramadan tan. */
const RAMADAN_TIME_BAR_COLORS: [string, string] = [
  Colors.light.ringRamadan,
  Colors.light.ringRamadan,
];
/** Figma: completed #439CB8 (ringDawood), incomplete #E0A739 (yellow). */
const DAWOOD_BAR_COLORS: [string, string] = [
  Colors.light.ringDawood,
  Colors.light.yellow,
];
/** Figma: Completed vs. Time Spent bars use the Dawood blue. */
const DAWOOD_TIME_BAR_COLORS: [string, string] = [
  Colors.light.ringDawood,
  Colors.light.ringDawood,
];
export function MissedRamadanFastsPastAchievements({
  refreshKey = 0,
  variant = "missedRamadan",
  isDetailed = false,
  initialPeriod = "monthly",
  initialAnalyticsView = "completedVsIncomplete",
}: Props) {
  const isDawood = variant === "prophetDawood";
  const router = useRouter();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const formatNumber = useLocaleNumber();
  const insightCardWidthStyle = useMemo(
    () => ({
      ...styles.insightCardFixed,
      width: width * 0.42,
      maxWidth: width * 0.42,
      minWidth: width * 0.42,
    }),
    [width],
  );
  const [period, setPeriod] = useState<PastAchievementPeriod>(initialPeriod);
  const [analyticsView, setAnalyticsView] =
    useState<MissedRamadanAnalyticsView>(initialAnalyticsView);
  const [dawoodAnalyticsView, setDawoodAnalyticsView] =
    useState<ProphetDawoodAnalyticsView>(
      isDawood
        ? ((initialAnalyticsView as ProphetDawoodAnalyticsView) ??
          "completedVsIncomplete")
        : "completedVsIncomplete",
    );
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<
    string | null
  >(null);
  const [hintDismissed, setHintDismissed] = useState(false);
  const [apiPeriodStart, setApiPeriodStart] = useState<string | null>(null);
  const goalData = getGoalById(isDawood ? "fasting-Dawwod" : "fasting-ramadan");
  const studyMaterial = goalData?.studyMaterial ?? [];

  const fastingType = isDawood ? "PROPHET_DAWOOD" : "MISSED_RAMADAN";
  const {
    data: achievementsApiData,
    isLoading: isAchievementsLoading,
    isFetching: isAchievementsFetching,
  } = useGetFastingGoalAchievements(fastingType, {
    period,
    periodStart: apiPeriodStart,
  });

  const mappedApi = useMemo(() => {
    if (!achievementsApiData) return null;
    return mapFastingGoalAchievementsToMissedRamadan(
      achievementsApiData,
      period,
    );
  }, [achievementsApiData, period]);

  const emptyApiMapped = useMemo(
    () => createEmptyMissedRamadanAchievements(period),
    [period],
  );

  const periodSlice = useMemo(() => {
    if (isDawood) {
      const source = mappedApi?.slice ?? emptyApiMapped.slice;
      return toProphetDawoodSliceFromApi(
        source,
        achievementsApiData?.calendar,
      );
    }
    if (mappedApi) return mappedApi.slice;
    return emptyApiMapped.slice;
  }, [
    achievementsApiData?.calendar,
    emptyApiMapped,
    isDawood,
    mappedApi,
    refreshKey,
  ]);

  const baseAchievement = useMemo(() => {
    if (mappedApi) return mappedApi.achievement;
    return emptyApiMapped.achievement;
  }, [emptyApiMapped, mappedApi, refreshKey]);

  const timeSpentByPeriod = useMemo(
    () =>
      isDawood
        ? getProphetDawoodTimeSpentByPeriod(
            periodSlice as ProphetDawoodPeriodSlice,
          )
        : getMissedRamadanTimeSpentByPeriod(
            periodSlice as ReturnType<
              typeof getMissedRamadanFastsPastAchievementSlice
            >,
          ),
    [isDawood, periodSlice],
  );

  const activeAnalyticsView = isDawood ? dawoodAnalyticsView : analyticsView;

  const achievement = useMemo(() => {
    if (isDawood) {
      return applyProphetDawoodAnalyticsView(
        baseAchievement,
        periodSlice as ProphetDawoodPeriodSlice,
        dawoodAnalyticsView,
      );
    }
    return applyMissedRamadanAnalyticsView(
      baseAchievement,
      periodSlice as ReturnType<
        typeof getMissedRamadanFastsPastAchievementSlice
      >,
      analyticsView,
    );
  }, [
    analyticsView,
    baseAchievement,
    dawoodAnalyticsView,
    isDawood,
    periodSlice,
  ]);

  const totalTimeSpentMinutes = useMemo(() => {
    if (mappedApi) return mappedApi.totalTimeSpentMinutes;
    if (isDawood) {
      return getTotalProphetDawoodTimeSpentMinutes(timeSpentByPeriod);
    }
    return getTotalMissedRamadanTimeSpentMinutes(timeSpentByPeriod);
  }, [isDawood, mappedApi, timeSpentByPeriod]);

  const dawoodPeriodSlice = isDawood
    ? (periodSlice as ProphetDawoodPeriodSlice)
    : null;

  const goalTrackedMonths = isDawood
    ? dawoodPeriodSlice?.trackedMonths ||
      getProphetDawoodGoalTrackedMonths(period)
    : getMissedRamadanGoalTrackedMonths(period);
  const totalFastsCompleted = isDawood
    ? dawoodPeriodSlice
      ? getTotalProphetDawoodFastsCompleted(dawoodPeriodSlice)
      : 0
    : getTotalMissedRamadanFastsCompleted(
        periodSlice as ReturnType<
          typeof getMissedRamadanFastsPastAchievementSlice
        >,
      );

  const apiInsightCards = useMemo(() => {
    return mapFastingApiKeyInsightsToCards(achievementsApiData, {
      period,
      noDataLabel: t("progressLogging.previousMonth"),
      isLoading: isAchievementsLoading || isAchievementsFetching,
    });
  }, [
    achievementsApiData,
    isAchievementsFetching,
    isAchievementsLoading,
    period,
    t,
  ]);

  const canNavigateBack =
    !!mappedApi?.canNavigateBack && !isAchievementsLoading;
  const canNavigateForward =
    !!mappedApi?.canNavigateForward && !isAchievementsLoading;

  const handlePrevPeriod = useCallback(() => {
    if (!canNavigateBack || !mappedApi) return;
    const next = shiftFastingAchievementsPeriodStart(
      mappedApi.periodStart,
      mappedApi.periodEnd,
      -1,
    );
    if (next) setApiPeriodStart(next);
  }, [canNavigateBack, mappedApi]);

  const handleNextPeriod = useCallback(() => {
    if (!canNavigateForward || !mappedApi) return;
    const next = shiftFastingAchievementsPeriodStart(
      mappedApi.periodStart,
      mappedApi.periodEnd,
      1,
    );
    if (next) setApiPeriodStart(next);
  }, [canNavigateForward, mappedApi]);

  useEffect(() => {
    setApiPeriodStart(null);
  }, [period]);

  useEffect(() => {
    setSelectedBarIndex(null);
    setSelectedCalendarDate(null);
    setHintDismissed(false);
  }, [period, analyticsView, dawoodAnalyticsView, refreshKey, apiPeriodStart]);

  const handleBarPressCompact = useCallback((index: number | null) => {
    setHintDismissed(true);
    setSelectedBarIndex((current) => (current === index ? null : index));
  }, []);

  const handleBarPressDetailed = useCallback((index: number | null) => {
    setHintDismissed(true);
    setSelectedBarIndex(index);
  }, []);

  const handleCloseBarSelection = useCallback(() => {
    setSelectedBarIndex(null);
  }, []);

  const handleCalendarDayPress = useCallback((date: string) => {
    setSelectedCalendarDate((current) => (current === date ? null : date));
  }, []);

  const handleCloseCalendarSelection = useCallback(() => {
    setSelectedCalendarDate(null);
  }, []);

  const handleNavigateToDetailed = useCallback(() => {
    router.push({
      pathname: "/(private)/pastachievementdetailedstatistics",
      params: {
        goalId: isDawood ? "fasting-Dawwod" : "fasting-ramadan",
        period,
        analyticsView:
          activeAnalyticsView === "completedVsTime"
            ? "completedVsTimeSpent"
            : "completedVsIncomplete",
        goalCategory: "fasting",
        goalType: isDawood ? "prophet_dawood_fasts" : "missed_ramadan_fasts",
      },
    });
  }, [activeAnalyticsView, isDawood, period, router]);

  const missedRamadanSliceForDates = !isDawood
    ? (periodSlice as ReturnType<
        typeof getMissedRamadanFastsPastAchievementSlice
      >)
    : null;

  const displayCompleted = selectedCalendarDate
    ? isDawood
      ? dawoodPeriodSlice?.completedDates.includes(selectedCalendarDate)
        ? 1
        : 0
      : missedRamadanSliceForDates?.completedDates.includes(selectedCalendarDate)
        ? 1
        : 0
    : selectedBarIndex !== null
      ? (periodSlice.chartPeriods[selectedBarIndex]?.completed ?? 0)
      : periodSlice.completedFasts;
  const displayIncomplete = selectedCalendarDate
    ? isDawood
      ? dawoodPeriodSlice?.missedDates.includes(selectedCalendarDate)
        ? 1
        : 0
      : missedRamadanSliceForDates?.skippedDates.includes(selectedCalendarDate) ||
          missedRamadanSliceForDates?.incompletePlannedDates.includes(
            selectedCalendarDate,
          )
        ? 1
        : 0
    : selectedBarIndex !== null
      ? (periodSlice.chartPeriods[selectedBarIndex]?.incomplete ?? 0)
      : periodSlice.incompleteFasts;

  // `locked` only hides the trend comparison (account too new) — never the data.
  const apiEmpty =
    (!isAchievementsLoading &&
      (mappedApi == null ||
        (mappedApi.slice.completedFasts === 0 &&
          mappedApi.slice.incompleteFasts === 0 &&
          mappedApi.slice.chartPeriods.every(
            (p) => p.completed === 0 && p.incomplete === 0,
          ))));

  /** Same as White Days: only treat period as having logs when there is real activity. */
  const hasLogs = useMemo(
    () => !isAchievementsLoading && !apiEmpty,
    [apiEmpty, isAchievementsLoading],
  );

  const showNoDataDash =
    isAchievementsLoading ||
    (selectedCalendarDate == null &&
      (!hasLogs ||
        // Period-level emptiness only: a selected empty bar shows its 0 values.
        isPastAchievementBarEmpty(
          periodSlice.completedFasts,
          periodSlice.incompleteFasts,
        )));

  const selectedPeriodTimeSpentMinutes = selectedCalendarDate
    ? 0
    : selectedBarIndex !== null
      ? (timeSpentByPeriod[selectedBarIndex] ?? 0)
      : totalTimeSpentMinutes;

  const showCalendar = isDetailed
    ? period === "monthly"
    : period === "monthly" && activeAnalyticsView === "completedVsIncomplete";
  const showChart = !showCalendar;
  /** Hide detail chevron / chart hint until there is logged data (match White Days). */
  const showDetailedStatsChevron = !isDetailed && hasLogs && !showNoDataDash;
  const showChartHint =
    isDetailed &&
    showChart &&
    hasLogs &&
    !showNoDataDash &&
    !hintDismissed &&
    selectedBarIndex === null;
  // Match Prayer/Quran: hide delta when no data or 0% (no “0% previous month”).
  // Figma: tapping a bar switches the header (%, narrative, goal) to that
  // bar's backend bucket and hides the period trend chip.
  const isTimeView = activeAnalyticsView === "completedVsTime";
  const selectedChartPeriod =
    selectedBarIndex !== null && selectedCalendarDate == null
      ? (periodSlice.chartPeriods[selectedBarIndex] ?? null)
      : null;
  const headerPercent = Math.round(
    selectedChartPeriod
      ? ((isTimeView
          ? selectedChartPeriod.timePct
          : selectedChartPeriod.achievementPct) ?? 0)
      : isTimeView
        ? (mappedApi?.timeSpentPct ?? 0)
        : baseAchievement.achievementPercent,
  );
  const headerNarrative = selectedChartPeriod
    ? isTimeView
      ? selectedChartPeriod.timeNarrative
      : selectedChartPeriod.completionNarrative
    : isTimeView
      ? (mappedApi?.timeSpentNarrative ?? null)
      : (mappedApi?.narrative ?? null);
  const headerGoal = selectedChartPeriod?.goal ?? periodSlice.targetFasts;
  const displayedDeltaPct =
    showNoDataDash || selectedChartPeriod
      ? null
      : isTimeView
        ? (mappedApi?.timeSpentDeltaPercent ?? null)
        : (baseAchievement.previousPeriodDeltaPercent ?? null);
  const showDeltaChip =
    !showNoDataDash &&
    displayedDeltaPct !== null &&
    Math.abs(displayedDeltaPct) > 0;
  const deltaIsPositive = (displayedDeltaPct ?? 0) > 0;

  const chartAchievement = useMemo(() => {
    if (!showChart) return null;
    if (activeAnalyticsView === "completedVsTime") {
      return applyTimeSpentOnlyGreenChart(baseAchievement, timeSpentByPeriod);
    }
    return baseAchievement;
  }, [activeAnalyticsView, baseAchievement, showChart, timeSpentByPeriod]);

  const selectedBarGoalTotal = useMemo(() => {
    if (selectedBarIndex === null) return 0;
    const selectedBar = baseAchievement.chartData[selectedBarIndex];
    if (!selectedBar) return periodSlice.targetFasts;
    return Math.max(
      selectedBar.stackTotalHours,
      displayCompleted + displayIncomplete,
      1,
    );
  }, [
    baseAchievement.chartData,
    displayCompleted,
    displayIncomplete,
    periodSlice.targetFasts,
    selectedBarIndex,
  ]);

  const missedRamadanSlice = !isDawood
    ? (periodSlice as ReturnType<
      typeof getMissedRamadanFastsPastAchievementSlice
    >)
    : null;

  const renderFastingInsights = () => {
    if (!isDetailed) return null;
    // Same integration as MondayThursday / Missed Ramadan:
    // GET .../fasting-goals/:type/achievements → keyInsights via mapFastingApiKeyInsightsToCards.
    // Dawood uses PROPHET_DAWOOD on that same endpoint.
    if (apiInsightCards.length > 0) {
      return (
        <View style={styles.insightsSection}>
          <View style={styles.insightsHeader}>
            <Text style={styles.insightsTitleLabel}>
              {t("progressLogging.keyInsights")}
            </Text>
            <Text style={styles.insightsSubtitleLabel}>
              {mappedApi?.keyInsightsHeader?.trim() ||
                (period === "monthly"
                  ? "VS. LAST MONTH"
                  : period === "threeMonths"
                    ? "VS. LAST 3 MONTHS"
                    : "VS. LAST 6 MONTHS")}
            </Text>
          </View>
          <ScrollView
            horizontal
            nestedScrollEnabled
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.insightsScrollContent}
          >
            {apiInsightCards.map((card, index) => (
              <InsightCard
                key={`${card.title}-${index}`}
                {...card}
                icon={getMissedRamadanInsightIcon(card)}
                style={insightCardWidthStyle}
              />
            ))}
          </ScrollView>
        </View>
      );
    }

    // Compact past-achievements: API only (matches Mon–Thu / Missed Ramadan).
    if (!isDetailed) return null;

    const totalCompletedTitle = isDawood
      ? t("progressLogging.dawoodInsightTotalCompleted")
      : t("progressLogging.missedRamadanInsightTotalCompleted");
    const totalCompletedSub = isDawood
      ? t("progressLogging.dawoodInsightFastsCompleted")
      : t("progressLogging.missedRamadanInsightFastsCompleted");

    const detailedCards: InsightCardData[] = [
      {
        iconFamily: "Ionicons",
        iconName: "calendar-outline",
        title: t("progressLogging.recitationInsightGoalTracked"),
        value: formatNumber(goalTrackedMonths),
        subValue: t("progressLogging.recitationInsightMonths"),
      },
      {
        iconFamily: "Ionicons",
        iconName: "checkmark-circle-outline",
        title: totalCompletedTitle,
        value: formatNumber(totalFastsCompleted),
        subValue: totalCompletedSub,
      },
    ];

    return (
      <View style={styles.insightsSection}>
        <View style={styles.insightsHeader}>
          <Text style={styles.insightsTitleLabel}>
            {t("progressLogging.keyInsights")}
          </Text>
          <Text style={styles.insightsSubtitleLabel}>
            {period === "monthly"
              ? "VS. LAST MONTH"
              : period === "threeMonths"
                ? "VS. LAST 3 MONTHS"
                : "VS. LAST 6 MONTHS"}
          </Text>
        </View>
        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.insightsScrollContent}
        >
          {detailedCards.map((card, index) => (
            <InsightCard
              key={`${card.title}-${index}`}
              {...card}
              icon={getMissedRamadanInsightIcon(card)}
              style={insightCardWidthStyle}
            />
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderDetailedSummary = () => {
    if (!isDetailed) return null;
    // Backend narrative only (period, or the selected bar's bucket narrative).
    if (showNoDataDash || !headerNarrative) return null;
    return <PastAchievementNarrativeText narrative={headerNarrative} />;
  };

  const chartFormatBarValue = isDawood
    ? activeAnalyticsView === "completedVsTime"
      ? formatProphetDawoodChartHoursLabel
      : formatProphetDawoodFastCountLabel
    : analyticsView === "completedVsTime"
      ? formatMissedRamadanChartHoursLabel
      : formatMissedRamadanFastCountLabel;

  return (
    <View style={[styles.section, isDetailed && styles.sectionDetailed]}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <AchivementArrowIcon size={ms(15)} color={Colors.light.subtext} />
          <Text
            style={[
              styles.sectionTitle,
              isDetailed && styles.sectionTitleDetailed,
            ]}
          >
            {t("progressLogging.pastGoalAchievements")}
          </Text>
          {showDetailedStatsChevron ? (
            <TouchableOpacity
              onPress={handleNavigateToDetailed}
              style={{ marginLeft: "auto", padding: ms(4) }}
            >
              <Ionicons
                name="chevron-forward"
                size={ms(20)}
                color={Colors.light.white}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={styles.achievementBlock}>
            <Text
              style={[
                styles.achievementCaption,
                isDetailed && styles.achievementCaptionDetailed,
              ]}
            >
              {activeAnalyticsView === "completedVsTime"
                ? t("progressLogging.timeSpentLabel").toUpperCase()
                : t("progressLogging.achievementsLabel").toUpperCase()}
            </Text>
            <View style={styles.achievementPercentRow}>
              <Text
                style={[
                  styles.achievementPercent,
                  isDetailed && styles.achievementPercentDetailed,
                ]}
              >
                {showNoDataDash
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : formatNumber(headerPercent)}
              </Text>
              <Text
                style={[
                  styles.achievementPercentSymbol,
                  isDetailed && styles.achievementPercentSymbolDetailed,
                ]}
              >
                %
              </Text>
            </View>
          </View>
          <View style={styles.periodToggle}>
            {PERIODS.map((item) => {
              const isActive = period === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setPeriod(item)}
                  style={[
                    styles.periodButton,
                    isActive
                      ? styles.periodButtonActive
                      : styles.periodButtonInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.periodButtonText,
                      isActive && styles.periodButtonTextActive,
                    ]}
                  >
                    {t(PERIOD_LABEL_KEYS[item])}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View style={styles.deltaSlot}>
            {showDeltaChip ? (
              <View style={styles.deltaBadge}>
                {deltaIsPositive ? (
                  <PositiveProgressIcon />
                ) : (
                  <NegativeProgressIcon />
                )}
                <Text style={styles.deltaText} numberOfLines={1}>
                  {`${formatNumber(Math.abs(displayedDeltaPct ?? 0))}% ${t(
                    PERIOD_DELTA_LABEL_KEYS[period],
                  )}`}
                </Text>
              </View>
            ) : (
              <View style={styles.deltaBadgePlaceholder} />
            )}
          </View>

          <View style={styles.periodNavRow}>
            <View style={styles.dateNavRow}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.navBtn}
                disabled={!canNavigateBack}
                onPress={handlePrevPeriod}
              >
                <Ionicons
                  name="chevron-back"
                  size={PROGRESS_DATE_NAV_ARROW_SIZE}
                  color={
                    canNavigateBack
                      ? Colors.light.dullWhite
                      : Colors.light.subtext
                  }
                />
              </TouchableOpacity>
              <Text
                style={styles.dateRange}
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {isAchievementsLoading
                  ? "---"
                  : baseAchievement.dateRangeLabel || "---"}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.navBtn}
                disabled={!canNavigateForward}
                onPress={handleNextPeriod}
              >
                <Ionicons
                  name="chevron-forward"
                  size={PROGRESS_DATE_NAV_ARROW_SIZE}
                  color={
                    canNavigateForward
                      ? Colors.light.dullWhite
                      : Colors.light.subtext
                  }
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {isDetailed ? renderDetailedSummary() : null}

        <View style={styles.goalHeader}>
          <Text style={styles.goalLabel}>{t("progressLogging.goal")}</Text>
          <View style={styles.goalValueRow}>
            <Text style={styles.goalPillValue}>
              {showNoDataDash
                ? PAST_ACHIEVEMENT_NO_DATA
                : formatNumber(headerGoal)}{" "}
            </Text>
            <View style={styles.goalPill}>
              <Text style={styles.goalPillText}>
                {t("progressLogging.unitFasts")}
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          horizontal
          nestedScrollEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.analyticsToggleScroll}
          contentContainerStyle={styles.analyticsToggle}
        >
          {(isDawood ? DAWOOD_ANALYTICS_VIEWS : ANALYTICS_VIEWS).map((view) => {
            const isActive = activeAnalyticsView === view;
            return (
              <Pressable
                key={view}
                onPress={() =>
                  isDawood
                    ? setDawoodAnalyticsView(view)
                    : setAnalyticsView(view)
                }
                style={[
                  styles.analyticsButton,
                  isActive
                    ? styles.analyticsButtonActive
                    : styles.analyticsButtonInactive,
                ]}
              >
                <Text
                  style={[
                    styles.analyticsButtonText,
                    isActive && styles.analyticsButtonTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {t(ANALYTICS_VIEW_LABEL_KEYS[view])}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.statsRow}>
          <View style={styles.statColumn}>
            <Text style={styles.statLabel}>
              {t("progressLogging.completed")}
            </Text>
            <Text
              style={[
                isDawood
                    ? styles.statValueCompletedDawood
                    : styles.statValueCompletedRamadan,
                showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
              ]}
            >
              {showNoDataDash
                ? PAST_ACHIEVEMENT_NO_DATA
                : isDawood
                  ? formatProphetDawoodFastCountLabel(displayCompleted)
                  : formatMissedRamadanFastCountLabel(displayCompleted)}
            </Text>
          </View>
          <View style={styles.statColumn}>
            <Text style={styles.statLabel}>
              {!isDawood && analyticsView === "completedVsTime"
                ? t("progressLogging.timeSpentLabel")
                : isDawood && dawoodAnalyticsView === "completedVsTime"
                  ? t("progressLogging.timeSpentLabel")
                  : t("progressLogging.incomplete")}
            </Text>
            <Text
              style={[
                !isDawood && analyticsView === "completedVsTime"
                  ? styles.statValueTimeSpentRamadan
                  : isDawood && dawoodAnalyticsView === "completedVsTime"
                    ? styles.statValueTimeSpentDawood
                    : styles.statValueIncompleteRamadan,
                showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
              ]}
            >
              {showNoDataDash
                ? PAST_ACHIEVEMENT_NO_DATA
                : !isDawood && analyticsView === "completedVsTime"
                  ? formatMissedRamadanFastTimeLabel(
                      selectedPeriodTimeSpentMinutes,
                    )
                  : isDawood && dawoodAnalyticsView === "completedVsTime"
                    ? formatProphetDawoodFastTimeLabel(
                        selectedPeriodTimeSpentMinutes,
                      )
                    : isDawood
                      ? formatProphetDawoodFastCountLabel(displayIncomplete)
                      : formatMissedRamadanFastCountLabel(displayIncomplete)}
            </Text>
          </View>
        </View>

        {showCalendar ? (
          <>
            {!showNoDataDash ? (
            <View style={styles.legendRow}>
              {isDawood ? (
                <View style={styles.legendDawoodWrap}>
                  <View style={styles.legendDawoodTopRow}>
                    <View style={styles.legendItem}>
                      <Feather
                        name="refresh-ccw"
                        size={ms(12)}
                        color={Colors.light.ringDawood}
                      />
                      <Text style={styles.legendText}>
                        {t("progressLogging.dawoodLegendNewCycleStart")}
                      </Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={styles.legendDotFilledDawoodOuter}>
                        <View style={styles.legendDotFilledDawoodInner} />
                      </View>
                      <Text style={styles.legendText}>
                        {t("progressLogging.dawoodLegendCompletedFast")}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.legendDawoodBottomRow}>
                    <View style={styles.legendItem}>
                      <View style={styles.legendIncompleteDawoodWrap}>
                        <View style={styles.legendDotOutlinedDawood} />
                        <View style={styles.legendDawoodWarningBadge}>
                          <FontAwesome
                            name="warning"
                            size={ms(7)}
                            color={Colors.light.golden}
                          />
                        </View>
                      </View>
                      <Text style={styles.legendText}>
                        {t(
                          "progressLogging.dawoodLegendIncompletePlannedFast",
                        )}
                      </Text>
                    </View>
                  </View>
                  {isDetailed ? (
                    <View style={styles.legendDawoodBottomRow}>
                      <View style={styles.legendItem}>
                        <View style={styles.legendDotUpcomingDawood} />
                        <Text style={styles.legendText}>
                          {t("progressLogging.dawoodLegendUpcomingFast")}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              ) : (
                <>
                  <View style={styles.legendItem}>
                    <View style={styles.legendDotFilled}>
                      <View style={styles.legendDotFilledInner} />
                    </View>
                    <Text style={styles.legendText}>
                      {t("progressLogging.missedRamadanLegendCompletedFast")}
                    </Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={styles.legendWarningWrap}>
                      <View style={styles.legendDotOutlined} />
                      <FontAwesome
                        name="warning"
                        size={ms(5)}
                        color={Colors.light.golden}
                      />
                    </View>
                    <Text style={styles.legendText}>
                      {t(
                        "progressLogging.missedRamadanLegendIncompletePlanned",
                      )}
                    </Text>
                  </View>
                  {isDetailed ? (
                    <View style={styles.legendItem}>
                      <View style={styles.legendDotUpcoming} />
                      <Text style={styles.legendText}>
                        {t("progressLogging.missedRamadanLegendUpcomingFast")}
                      </Text>
                    </View>
                  ) : null}
                </>
              )}
            </View>
            ) : null}
            <TopSpace top={ms(2)} />
            {isDawood && dawoodPeriodSlice ? (
              <CalendarGrid
                mode="dawood_achievement"
                currentDate={dawoodPeriodSlice.calendarMonthDate}
                windowStartDate={dawoodPeriodSlice.periodStartDate || undefined}
                windowEndDate={dawoodPeriodSlice.periodEndDate || undefined}
                completedFastDates={
                  hasLogs ? dawoodPeriodSlice.completedDates : []
                }
                missedFastDates={hasLogs ? dawoodPeriodSlice.missedDates : []}
                incompletePlannedFastDates={
                  hasLogs ? dawoodPeriodSlice.upcomingDates : []
                }
                cycleRestartDate={
                  hasLogs && dawoodPeriodSlice.hasCycleReset
                    ? dawoodPeriodSlice.cycleRestartDate
                    : null
                }
                onDayPress={
                  isDetailed && hasLogs ? handleCalendarDayPress : undefined
                }
                selectedDate={
                  hasLogs ? (selectedCalendarDate ?? undefined) : undefined
                }
                bgColor={Colors.light.greybuttonBackground}
              />
            ) : (
              <CalendarGrid
                mode="missed_ramadan_achievement"
                windowStartDate={periodSlice.periodStartDate || undefined}
                windowEndDate={periodSlice.periodEndDate || undefined}
                currentDate={
                  periodSlice.calendarMonthDate ||
                  periodSlice.periodStartDate ||
                  new Date().toISOString().slice(0, 8) + "01"
                }
                completedFastDates={
                  hasLogs ? (missedRamadanSlice?.completedDates ?? []) : []
                }
                missedFastDates={
                  hasLogs ? (missedRamadanSlice?.skippedDates ?? []) : []
                }
                incompletePlannedFastDates={
                  hasLogs ? (missedRamadanSlice?.upcomingDates ?? []) : []
                }
                onDayPress={
                  isDetailed && hasLogs ? handleCalendarDayPress : undefined
                }
                selectedDate={
                  hasLogs ? (selectedCalendarDate ?? undefined) : undefined
                }
                bgColor={Colors.light.greybuttonBackground}
              />
            )}
            {isDetailed && hasLogs && selectedCalendarDate ? (
              <GraphBarSelectionFooter
                visible={selectedCalendarDate !== null}
                completed={displayCompleted}
                incomplete={displayIncomplete}
                goalTotal={Math.max(displayCompleted + displayIncomplete, 1)}
                onClose={handleCloseCalendarSelection}
              />
            ) : null}
            {period === "monthly" &&
            achievementsApiData?.hijriFootnote?.trim() ? (
              <View style={styles.hijriFooterRow}>
                <Ionicons
                  name="information-circle-outline"
                  size={ms(14)}
                  color={Colors.light.subtext}
                />
                <Text style={styles.hijriFooterText}>
                  {achievementsApiData.hijriFootnote.trim()}
                </Text>
              </View>
            ) : isDawood &&
              dawoodPeriodSlice &&
              period === "monthly" &&
              !isDetailed ? (
              <View style={styles.hijriFooterRow}>
                <Ionicons
                  name="information-circle-outline"
                  size={ms(14)}
                  color={Colors.light.subtext}
                />
                <Text style={styles.hijriFooterText}>
                  {formatDawoodAchievementHijriFooter(
                    dawoodPeriodSlice.periodStartDate,
                    dawoodPeriodSlice.periodEndDate,
                  )}
                </Text>
              </View>
            ) : null}
          </>
        ) : (
          <View
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => false}
          >
            <QuranHoursPastAchievementChartBlock
              chartData={
                !hasLogs || showNoDataDash
                  ? []
                  : (chartAchievement?.chartData ?? achievement.chartData)
              }
              selectedBarIndex={
                isDetailed && hasLogs && !showNoDataDash
                  ? selectedBarIndex
                  : null
              }
              onBarPress={
                !hasLogs || showNoDataDash
                  ? () => {}
                  : isDetailed
                    ? handleBarPressDetailed
                    : handleBarPressCompact
              }
              chartKey={`${isDawood ? "prophet-dawood" : "missed-ramadan"}-${period}-${activeAnalyticsView}-${refreshKey}-${isDetailed ? "detailed" : "compact"}-${hasLogs ? "ready" : "empty"}`}
              yMax={chartAchievement?.yMax ?? achievement.yMax}
              yTicks={chartAchievement?.yTicks ?? achievement.yTicks}
              showHint={showChartHint}
              onDismissHint={() => setHintDismissed(true)}
              hintText={t("progressLogging.chartTapHint")}
              hintActionText={t("progressLogging.okGotIt")}
              pageCount={chartAchievement?.pageCount ?? achievement.pageCount}
              activePageIndex={
                selectedBarIndex ??
                chartAchievement?.activePageIndex ??
                achievement.activePageIndex
              }
              formatBarValue={chartFormatBarValue}
              barColors={
                isDawood
                  ? activeAnalyticsView === "completedVsTime"
                    ? DAWOOD_TIME_BAR_COLORS
                    : DAWOOD_BAR_COLORS
                  : activeAnalyticsView === "completedVsTime"
                    ? RAMADAN_TIME_BAR_COLORS
                    : RAMADAN_BAR_COLORS
              }
              valueLabelColor={
                // Figma: time labels above bars ("14:00") use the goal colour.
                activeAnalyticsView === "completedVsTime"
                  ? isDawood
                    ? Colors.light.ringDawood
                    : Colors.light.ringRamadan
                  : Colors.light.white
              }
              showPagination={isDetailed && hasLogs && !showNoDataDash}
            />
            {isDetailed ? (
              <GraphBarSelectionFooter
                visible={
                  selectedBarIndex !== null && hasLogs && !showNoDataDash
                }
                completed={displayCompleted}
                incomplete={displayIncomplete}
                goalTotal={selectedBarGoalTotal}
                onClose={handleCloseBarSelection}
              />
            ) : null}
          </View>
        )}
      </View>
      {renderFastingInsights()}
      <PastAchievementStudyMaterial
        items={studyMaterial}
        isDetailed={isDetailed}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: ms(20),
  },
  sectionDetailed: {
    marginTop: 0,
  },
  card: {
    borderRadius: ms(14),
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: ms(14),
    paddingTop: ms(16),
    paddingBottom: ms(16),
    gap: ms(12),
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  sectionTitle: {
    ...progressSectionHeadingText,
    letterSpacing: 0,
    textTransform: "uppercase",
    flexShrink: 1,
    marginLeft: ms(6),
  },
  sectionTitleDetailed: {
    ...progressSectionHeadingText,
  },
  achievementBlock: {
    gap: ms(6),
    marginTop: ms(10),
    marginBottom: ms(-2),
  },
  achievementCaption: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontFamily: fonts.primary.heavy,
    fontWeight: "800",
    marginTop: ms(10),
  },
  achievementCaptionDetailed: {
    fontSize: ms(11),
    fontFamily: fonts.primary.heavy,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  achievementPercentRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: ms(8),
    marginBottom: ms(6),
  },
  achievementPercent: {
    color: Colors.light.white,
    fontSize: ms(28),
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    lineHeight: ms(28),
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  achievementPercentSymbol: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    lineHeight: ms(16),
    marginBottom: ms(1),
    marginLeft: ms(2),
  },
  achievementPercentDetailed: {
    fontSize: ms(28),
    lineHeight: ms(28),
  },
  achievementPercentSymbolDetailed: {
    fontSize: ms(16),
    lineHeight: ms(16),
  },
  deltaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    backgroundColor: Colors.light.calendarBg,
    borderRadius: ms(2),
    paddingHorizontal: ms(2),
    paddingVertical: ms(4),
    height: ms(24),
  },
  deltaBadgePlaceholder: {
    height: ms(24),
  },
  deltaText: {
    color: Colors.light.white,
    fontSize: ms(11),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  deltaSlot: {
    minWidth: 0,
    marginRight: ms(8),
    justifyContent: "center",
    height: ms(24),
  },
  periodNavRow: {
    width: ms(185),
    height: ms(24),
    justifyContent: "center",
    alignItems: "stretch",
    flexShrink: 0,
    marginTop: ms(-26),
  },
  periodToggle: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: ms(2),
    backgroundColor: Colors.light.blackBackground,
    borderRadius: ms(6),
    maxWidth: "70%",
  },
  periodButton: {
    flex: 1,
    borderRadius: ms(5),
    paddingHorizontal: 0,
    paddingVertical: ms(8),
    alignItems: "center",
    justifyContent: "center",
  },
  periodButtonActive: {
    backgroundColor: Colors.light.greybuttonBackground,
  },
  periodButtonInactive: {
    backgroundColor: Colors.light.blackBackground,
  },
  periodButtonText: {
    color: Colors.light.grey,
    fontSize: ms(13),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  periodButtonTextActive: {
    color: Colors.light.green,
  },
  dateNavRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
  },
  navBtn: {
    width: PROGRESS_DATE_NAV_ARROW_SIZE,
    height: PROGRESS_DATE_NAV_ARROW_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  dateRange: {
    ...progressDateRangeText,
    flex: 1,
    minWidth: 0,
  },
  summaryText: {
    color: Colors.light.grey,
    fontSize: ms(12),
    fontFamily: fonts.primary.regular,
    lineHeight: ms(17),
    textAlign: "center",
  },
  summaryTextDetailed: {
    color: Colors.light.grey,
    fontSize: ms(12),
    fontFamily: fonts.primary.regular,
    lineHeight: ms(17),
    textAlign: "center",
  },
  goalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: ms(2),
    backgroundColor: Colors.light.blackBackground,
    paddingHorizontal: ms(10),
    paddingVertical: ms(7),
    borderRadius: ms(10),
  },
  goalLabel: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  goalValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  goalPill: {
    backgroundColor: Colors.light.calendarBg,
    borderRadius: ms(8),
    paddingHorizontal: ms(4),
    paddingVertical: ms(5),
  },
  goalPillText: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    opacity: 0.6,
  },
  goalPillValue: {
    color: Colors.light.white,
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(22),
  },
  analyticsToggleScroll: {
    marginHorizontal: ms(-14),
  },
  analyticsToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(8),
    paddingHorizontal: ms(14),
  },
  analyticsButton: {
    borderRadius: ms(6),
    paddingHorizontal: ms(8),
    paddingVertical: ms(6),
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  analyticsButtonActive: {
    backgroundColor: Colors.light.green,
  },
  analyticsButtonInactive: {
    backgroundColor: Colors.light.blackBackground,
  },
  analyticsButtonText: {
    color: Colors.light.dullWhite,
    fontSize: ms(14),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    textAlign: "center",
  },
  analyticsButtonTextActive: {
    color: Colors.light.white,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statColumn: {
    gap: ms(4),
  },
  statLabel: {
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  statValueCompleted: {
    color: Colors.light.green,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueCompletedRamadan: {
    color: Colors.light.ringRamadan,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueCompletedDawood: {
    color: Colors.light.ringDawood,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueIncomplete: {
    color: INCOMPLETE_BAR_COLOR,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueIncompleteRamadan: {
    color: Colors.light.yellow,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueTimeSpent: {
    color: Colors.light.green,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueTimeSpentRamadan: {
    color: Colors.light.green,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueTimeSpentDawood: {
    color: Colors.light.green,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  legendRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: ms(12),
    marginTop: ms(26),
    backgroundColor: Colors.light.calendarBg,
    padding: ms(12),
    borderRadius: ms(6),
    justifyContent: "space-between",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  legendWarningWrap: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: ms(2),
  },
  legendDotFilled: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    borderWidth: 1.2,
    borderColor: Colors.light.ringRamadan,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  legendDotFilledInner: {
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: Colors.light.ringRamadan,
  },
  legendDotOutlined: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    borderWidth: 1.2,
    borderColor: Colors.light.ringRamadan,
    backgroundColor: "transparent",
  },
  legendDotSkipped: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    borderWidth: 1.2,
    borderColor: Colors.light.warning,
    backgroundColor: "transparent",
  },
  legendDotUpcoming: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    borderWidth: 1.2,
    borderColor: Colors.light.ringRamadan,
    backgroundColor: "transparent",
    opacity: 0.65,
  },
  legendDawoodWrap: {
    width: "100%",
    gap: ms(10),
  },
  legendDawoodTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  legendDawoodBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  legendDotFilledDawoodOuter: {
    width: ms(14),
    height: ms(14),
    borderRadius: ms(7),
    borderWidth: 1.5,
    borderColor: Colors.light.ringDawood,
    alignItems: "center",
    justifyContent: "center",
  },
  legendDotFilledDawoodInner: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: Colors.light.ringDawood,
  },
  legendDotOutlinedDawood: {
    width: ms(14),
    height: ms(14),
    borderRadius: ms(7),
    borderWidth: 1.5,
    borderColor: Colors.light.ringDawood,
    backgroundColor: "transparent",
  },
  legendIncompleteDawoodWrap: {
    width: ms(18),
    height: ms(18),
    alignItems: "center",
    justifyContent: "center",
    overflow: "visible",
  },
  legendDawoodWarningBadge: {
    position: "absolute",
    right: ms(-4),
    bottom: ms(1),
    alignItems: "center",
    justifyContent: "center",
  },
  legendDotUpcomingDawood: {
    width: ms(14),
    height: ms(14),
    borderRadius: ms(7),
    borderWidth: 1.5,
    borderColor: Colors.light.ringDawood,
    backgroundColor: "transparent",
    opacity: 0.65,
  },
  legendText: {
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  hijriFooterRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ms(6),
    marginTop: ms(10),
  },
  hijriFooterText: {
    flex: 1,
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    lineHeight: ms(16),
  },
  insightsSection: {
    marginTop: ms(16),
  },
  insightsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: ms(12),
  },
  insightsTitleLabel: {
    color: Colors.light.white,
    fontSize: ms(11),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  insightsSubtitleLabel: {
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  insightsScrollContent: {
    flexDirection: "row",
    gap: ms(10),
    paddingRight: ms(20),
  },
  insightCardFixed: {
    flex: 0,
    flexGrow: 0,
    flexShrink: 0,
  },
  insightsTitle: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "500",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
