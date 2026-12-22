import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  useWindowDimensions,
  ScrollView,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  applyPrayerAnalyticsView,
  formatPrayerCountLabel,
  formatPrayerTimeSpentLabel,
  getPrayerPastAchievement,
  type PrayerAnalyticsView,
  type PrayerPastAchievement,
} from "@/src/screens/private/goalprogressloggingscreen/prayerPastAchievementData";
import type { PastAchievementPeriod } from "@/src/screens/private/goalprogressloggingscreen/quranHoursPastAchievementData";
/** Figma: qadha / incomplete is #E0A739 (theme `yellow`) on every prayer goal. */
const PRAYER_INCOMPLETE_COLOR = Colors.light.yellow;
/** Figma: Five Daily in-mosque segment — cyan gradient, top → bottom. */
const IN_MOSQUE_GRADIENT: [string, string] = ["#00EAD2", "#00BBE4"];
const IN_MOSQUE_COLOR = "#01D6D9";
import { QuranHoursPastAchievementChartBlock } from "../QuranHoursPastAchievements/QuranHoursPastAchievementChartBlock";
import { InsightCard } from "../InsightCard";
import { PastAchievementLearnMore } from "../PastAchievementStudyMaterial";
import { PRAYER_INSIGHT_CARDS, type InsightCardData } from "./insightCardsData";
import {
  type GoalId,
} from "@/src/screens/private/home/components/goalsData";
import {
  useGetPrayerGoalAchievements,
  type PrayerGoalAchievementsData,
} from "@/src/api/queries/useGetPrayerGoalAchievements";
import {
  createEmptyPrayerPastAchievement,
  mapPrayerGoalAchievementsToUi,
  type QiyamAchievementsMapOptions,
  shiftPrayerAchievementsPeriodStart,
} from "@/src/utils/prayerGoalAchievementsMap";
import { resolvePrayerTypeFromGoalId } from "@/src/utils/prayerGoalMap";
import {
  PAST_ACHIEVEMENT_NO_DATA,
  PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
  isPastAchievementBarEmpty,
} from "@/src/utils/pastAchievementNoData";
import { AchivementArrowIcon } from "@/assets/icons";
import { ms } from "@/src/utils/responsive";
import {
  PROGRESS_DATE_NAV_ARROW_SIZE,
  progressDateRangeText,
  progressSectionHeadingText,
} from "@/src/screens/private/goalprogressloggingscreen/progressSectionHeading";
import {
  PastAchievementNarrativeText,
  PAST_ACHIEVEMENT_NARRATIVE_BOLD_STYLE,
  PAST_ACHIEVEMENT_NARRATIVE_TEXT_STYLE,
} from "@/components/molecules/PastAchievementNarrativeText";

type Props = {
  goalId: GoalId;
  isDetailed?: boolean;
};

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

const PERIOD_DELTA_LABEL_KEYS: Record<PastAchievementPeriod, string> = {
  monthly: "progressLogging.previousMonth",
  threeMonths: "progressLogging.previousThreeMonthsShort",
  sixMonths: "progressLogging.previousSixMonthsShort",
};

const FIVE_DAILY_GOAL_ID = "prayer-fiveDailyPrayers";
const QIYAM_GOAL_ID = "prayer-qiyam";
/** Figma: Qiyam NIGHTS value uses the line colour. */
const QIYAM_NIGHTS_COLOR = Colors.light.barlinecolor;

/** Qiyam chip → mapper keys (category tab has no "All"). */
function qiyamMapOptions(tab: string): QiyamAchievementsMapOptions {
  return {
    qiyamCategoryKey: tab === "Tahajjud" ? "TAHAJJUD" : "AFTER_ISHA",
    qiyamTimeKey:
      tab === "After Isha"
        ? "afterIsha"
        : tab === "Tahajjud"
          ? "tahajjud"
          : "all",
  };
}

const ANALYTICS_VIEWS: PrayerAnalyticsView[] = [
  "completedVsIncomplete",
  "inMosqueVsOutOfMosque",
  "completedByCategory",
  "completedVsTimeSpent",
];

const ANALYTICS_VIEW_LABEL_KEYS: Record<PrayerAnalyticsView, string> = {
  completedVsIncomplete: "progressLogging.analyticsCompletedVsIncomplete",
  completedVsTimeSpent: "progressLogging.analyticsCompletedVsTimeSpent",
  inMosqueVsOutOfMosque: "progressLogging.analyticsInMosqueVsOutOfMosque",
  completedByCategory: "Completed by Category",
};

const MISSED_PRAYER_TABS = ["All", "Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const SUNNAH_RAWATIB_TABS = [
  "All",
  "Before Fajr",
  "Before Dhuhr",
  "After Dhuhr",
  "Before Asr",
  "After Maghrib",
  "After Isha",
];
const QIYAM_TABS = ["All", "After Isha", "Tahajjud"];

const LOADING_DASH = "---";

function trendFromDelta(
  delta: number | null | undefined,
  formatUnit: (abs: number) => string,
): Pick<InsightCardData, "trendValue" | "trendDirection"> {
  if (delta == null || delta === 0) return {};
  const abs = Math.abs(delta);
  return {
    trendValue: formatUnit(abs),
    trendDirection: delta > 0 ? "up" : "down",
  };
}

function firstNumber(
  ...values: Array<number | null | undefined>
): number | null {
  for (const value of values) {
    if (typeof value === "number" && !Number.isNaN(value)) return value;
  }
  return null;
}

function formatInsightDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  return `${Math.floor(safe / 60)}h ${safe % 60}m`;
}

function metricCard({
  title,
  iconFamily,
  iconName,
  value,
  subValue,
  delta,
  formatDelta,
  noData,
  noDataLabel,
  zeroDeltaFooter,
}: {
  title: string;
  iconFamily: InsightCardData["iconFamily"];
  iconName: string;
  value: number | null;
  subValue?: string;
  delta?: number | null;
  formatDelta: (abs: number) => string;
  noData: boolean;
  noDataLabel: string;
  zeroDeltaFooter?: string;
}): InsightCardData {
  if (noData || value == null || value === 0) {
    return {
      iconFamily,
      iconName,
      title,
      value: "-- --",
      noData: true,
      footerText: noDataLabel,
    };
  }

  const trend = trendFromDelta(delta, formatDelta);
  return {
    iconFamily,
    iconName,
    title,
    value: String(value),
    subValue,
    ...trend,
    ...(!trend.trendValue && zeroDeltaFooter
      ? { footerText: zeroDeltaFooter, footerNeutral: true }
      : {}),
  };
}

function mapApiKeyInsightsToCards(
  data: PrayerGoalAchievementsData | null | undefined,
  period: PastAchievementPeriod,
  t: (key: string, options?: Record<string, string | number>) => string,
  isLoading = false,
): InsightCardData[] {
  const insights = data?.keyInsights ?? {};
  const noDataLabel = t("progressLogging.insightNoData");
  const dayTrendLabel = (abs: number) =>
    t("progressLogging.insightsDayCount", { count: abs });
  const prayerTrendLabel = (abs: number) =>
    `${abs} ${t("progressLogging.insightPrayer", { count: abs })}`;
  const monthTrendLabel = (abs: number) =>
    `${abs} ${t("progressLogging.recitationInsightMonths")}`;

  const cards: InsightCardData[] = [];

  if (period !== "monthly") {
    const months = firstNumber(insights.goalTrackedMonths) ?? 0;
    cards.push(
      metricCard({
        title: t("progressLogging.recitationInsightGoalTracked"),
        iconFamily: "Ionicons",
        iconName: "calendar-outline",
        value: months,
        subValue: t("progressLogging.recitationInsightMonths"),
        delta: insights.goalTrackedDelta,
        formatDelta: monthTrendLabel,
        noData: isLoading,
        noDataLabel,
        zeroDeltaFooter: `${months} ${t("progressLogging.recitationInsightMonths")}`,
      }),
    );
  }

  cards.push(
    metricCard({
      title: t("progressLogging.completedIn"),
      iconFamily: "Ionicons",
      iconName: "checkmark-circle-outline",
      value: firstNumber(insights.activeDaysCount) ?? 0,
      subValue: t("progressLogging.recitationInsightActiveDays"),
      delta: insights.activeDaysDelta,
      formatDelta: dayTrendLabel,
      noData: isLoading,
      noDataLabel,
    }),
  );

  cards.push(
    metricCard({
      title: t("progressLogging.longestStreak"),
      iconFamily: "Ionicons",
      iconName: "flash",
      value: firstNumber(insights.longestStreak) ?? 0,
      subValue: t("progressLogging.daysLabel"),
      delta: insights.longestStreakDelta,
      formatDelta: dayTrendLabel,
      noData: isLoading,
      noDataLabel,
    }),
  );

  cards.push(
    metricCard({
      title: t("progressLogging.insightBestDay"),
      iconFamily: "Ionicons",
      iconName: "sparkles",
      value:
        firstNumber(
          insights.bestDayCount,
          insights.personalBest,
          insights.bestDay,
        ) ?? 0,
      subValue: t("progressLogging.insightPrayer", { count: 2 }),
      delta: firstNumber(insights.bestDayDelta, insights.personalBestDelta),
      formatDelta: prayerTrendLabel,
      noData: isLoading,
      noDataLabel,
    }),
  );

  if (period === "monthly") {
    cards.push(
      metricCard({
        title: t("progressLogging.insightWeeklyAverage"),
        iconFamily: "MaterialCommunityIcons",
        iconName: "scale-balance",
        value: firstNumber(insights.weeklyAverage) ?? 0,
        subValue: t("progressLogging.insightPrayer", { count: 2 }),
        delta: insights.weeklyAverageDelta,
        formatDelta: prayerTrendLabel,
        noData: isLoading,
        noDataLabel,
      }),
    );
  } else {
    cards.push(
      metricCard({
        title: t("progressLogging.insightMonthlyAverage"),
        iconFamily: "MaterialCommunityIcons",
        iconName: "scale-balance",
        value: firstNumber(insights.monthlyAverage) ?? 0,
        subValue: t("progressLogging.insightPrayer", { count: 2 }),
        delta: insights.monthlyAverageDelta,
        formatDelta: prayerTrendLabel,
        noData: isLoading,
        noDataLabel,
      }),
    );
  }

  const timeSpent =
    firstNumber(insights.timeSpentMinutes, data?.totalMinutesSpent) ?? 0;
  const timeDelta = firstNumber(
    insights.timeSpentDeltaMinutes,
    insights.timeSpentDelta,
  );
  cards.push({
    ...metricCard({
      title: t("progressLogging.timeSpentLabel").toUpperCase(),
      iconFamily: "Ionicons",
      iconName: "time-outline",
      value: timeSpent,
      delta: timeDelta,
      formatDelta: (abs) => formatInsightDuration(abs),
      noData: isLoading,
      noDataLabel,
    }),
    ...(!isLoading && timeSpent > 0
      ? { value: formatInsightDuration(timeSpent) }
      : {}),
  });

  return cards;
}

const EMPTY_PRAYER_ACHIEVEMENT: PrayerPastAchievement = {
  dateRangeLabel: LOADING_DASH,
  achievementPercent: 0,
  previousPeriodDeltaPercent: 0,
  chartData: [],
  goalPrayers: 0,
  periodGoalPrayers: 0,
  completedPrayers: 0,
  incompletePrayers: 0,
  totalTimeSpentMinutes: 0,
  yMax: 10,
  yTicks: [0, 5, 10],
  pageCount: 0,
  activePageIndex: 0,
};

export function PrayerPastAchievements({ goalId, isDetailed = false }: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [selectedPrayerTab, setSelectedPrayerTab] = useState<string>("All");
  const [period, setPeriod] = useState<PastAchievementPeriod>("monthly");
  const [periodStartParam, setPeriodStartParam] = useState<string | null>(null);
  const [analyticsView, setAnalyticsView] = useState<PrayerAnalyticsView>(
    "completedVsIncomplete",
  );
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [hintDismissed, setHintDismissed] = useState(false);
  const prayerType = resolvePrayerTypeFromGoalId(goalId);
  /** All prayer goals with a backend type use achievements API (same as fasting). */
  const usesAchievementsApi = !!prayerType;

  const { data: achievementsApiData, isLoading: isAchievementsLoading } =
    useGetPrayerGoalAchievements(prayerType, {
      period,
      periodStart: periodStartParam,
      enabled: usesAchievementsApi,
    });
  const showPlaceholders =
    usesAchievementsApi &&
    (isAchievementsLoading || !achievementsApiData);

  useEffect(() => {
    if (
      goalId === "prayer-qiyam" &&
      analyticsView === "completedByCategory" &&
      selectedPrayerTab === "All"
    ) {
      setSelectedPrayerTab("After Isha");
    }
  }, [goalId, analyticsView, selectedPrayerTab]);

  useEffect(() => {
    setPeriodStartParam(null);
  }, [period, goalId]);

  const baseAchievementRaw = useMemo((): PrayerPastAchievement | null => {
    if (usesAchievementsApi) {
      if (!achievementsApiData) {
        return createEmptyPrayerPastAchievement(period);
      }
      // Each tab maps its own backend series (Qiyam also by its chip).
      return mapPrayerGoalAchievementsToUi(
        achievementsApiData,
        analyticsView,
        goalId === QIYAM_GOAL_ID
          ? qiyamMapOptions(selectedPrayerTab)
          : undefined,
      );
    }
    return getPrayerPastAchievement(goalId, period);
  }, [
    usesAchievementsApi,
    achievementsApiData,
    goalId,
    period,
    analyticsView,
    selectedPrayerTab,
  ]);

  const baseAchievement = useMemo(() => {
    if (!baseAchievementRaw) return null;
    // API drives real per-slot stats; skip mock tab multipliers.
    if (usesAchievementsApi) return baseAchievementRaw;

    let data = { ...baseAchievementRaw };
    const isMissed = goalId === "prayer-missed";
    const isSunnah = goalId === "prayer-sunnah";
    const isQiyam = goalId === "prayer-qiyam";

    if ((isMissed || isSunnah || isQiyam) && selectedPrayerTab !== "All") {
      const multipliers: Record<string, number> = {
        Fajr: 0.25,
        Dhuhr: 0.35,
        Asr: 0.15,
        Maghrib: 0.2,
        Isha: 0.1,
        "Before Fajr": 0.2,
        "Before Dhuhr": 0.2,
        "After Dhuhr": 0.15,
        "Before Asr": 0.15,
        "After Maghrib": 0.1,
        "After Isha": 0.35,
        Tahajjud: 0.65,
      };
      const multiplier = multipliers[selectedPrayerTab] || 0.4;

      data = {
        ...data,
        achievementPercent: Math.min(
          100,
          Math.round(data.achievementPercent * multiplier * 1.5),
        ),
        completedPrayers: Math.round(data.completedPrayers * multiplier),
        incompletePrayers: Math.round(data.incompletePrayers * multiplier),
        totalTimeSpentMinutes: Math.round(
          data.totalTimeSpentMinutes * multiplier,
        ),
        chartData: data.chartData.map((item, idx) => {
          const variation =
            0.5 + ((idx * 7 + selectedPrayerTab.length * 3) % 10) / 10;
          const barMultiplier = multiplier * variation;

          return {
            ...item,
            completedPrayers: Math.round(
              (item.completedPrayers ?? item.completedHours ?? 0) *
                barMultiplier,
            ),
            incompletePrayers: Math.round(
              (item.incompletePrayers ?? item.incompleteHours ?? 0) *
                barMultiplier,
            ),
            timeSpentMinutes: Math.round(
              (item.timeSpentMinutes ?? 0) * barMultiplier,
            ),
          };
        }),
      };
    }
    return data;
  }, [
    baseAchievementRaw,
    goalId,
    selectedPrayerTab,
    usesAchievementsApi,
  ]);

  const achievement = useMemo(
    () =>
      baseAchievement
        ? applyPrayerAnalyticsView(baseAchievement, analyticsView)
        : null,
    [baseAchievement, analyticsView],
  );

  useEffect(() => {
    setSelectedBarIndex(null);
    setHintDismissed(false);
  }, [period, goalId, analyticsView, periodStartParam, selectedPrayerTab]);

  const handleBarPress = useCallback((index: number | null) => {
    setHintDismissed(true);
    setSelectedBarIndex((prev) => (prev === index ? null : index));
  }, []);

  const handlePeriodChange = useCallback((next: PastAchievementPeriod) => {
    setPeriod(next);
    setPeriodStartParam(null);
  }, []);

  const handleNavigateBack = useCallback(() => {
    if (!usesAchievementsApi || !achievementsApiData?.canNavigateBack) return;
    const nextStart = shiftPrayerAchievementsPeriodStart(
      achievementsApiData.periodStart,
      achievementsApiData.periodEnd,
      -1,
    );
    setPeriodStartParam(nextStart);
  }, [usesAchievementsApi, achievementsApiData]);

  const handleNavigateForward = useCallback(() => {
    if (!usesAchievementsApi || !achievementsApiData?.canNavigateForward)
      return;
    const nextStart = shiftPrayerAchievementsPeriodStart(
      achievementsApiData.periodStart,
      achievementsApiData.periodEnd,
      1,
    );
    setPeriodStartParam(nextStart);
  }, [usesAchievementsApi, achievementsApiData]);

  const canNavigateBack =
    usesAchievementsApi &&
    !showPlaceholders &&
    !!achievementsApiData?.canNavigateBack;
  const canNavigateForward =
    usesAchievementsApi &&
    !showPlaceholders &&
    !!achievementsApiData?.canNavigateForward;

  const selectedBaseWeek =
    !showPlaceholders && selectedBarIndex !== null && baseAchievement
      ? baseAchievement.chartData[selectedBarIndex]
      : null;

  const displayBaseCompleted =
    selectedBaseWeek?.completedPrayers ??
    selectedBaseWeek?.completedHours ??
    baseAchievement?.completedPrayers ??
    0;
  const displayBaseIncomplete =
    selectedBaseWeek?.incompletePrayers ??
    selectedBaseWeek?.incompleteHours ??
    baseAchievement?.incompletePrayers ??
    0;
  /** Figma: Five Daily time view reads "ON TIME / QADHA" only when there is qadha. */
  const showFiveDailyTimeQadha =
    goalId === FIVE_DAILY_GOAL_ID &&
    analyticsView === "completedVsTimeSpent" &&
    displayBaseIncomplete > 0;

  const displayTimeSpent =
    selectedBaseWeek?.timeSpentMinutes ??
    baseAchievement?.totalTimeSpentMinutes ??
    0;

  const resolvedBaseAchievement = baseAchievement ?? EMPTY_PRAYER_ACHIEVEMENT;
  const resolvedAchievement =
    achievement ??
    applyPrayerAnalyticsView(EMPTY_PRAYER_ACHIEVEMENT, analyticsView);

  /** Same gate as fasting: hide detail chevron / dashes when period has no activity. */
  const hasLogs = useMemo(() => {
    if (showPlaceholders || !baseAchievement) return false;
    if (
      !isPastAchievementBarEmpty(
        baseAchievement.completedPrayers,
        baseAchievement.incompletePrayers,
      )
    ) {
      return true;
    }
    return baseAchievement.chartData.some(
      (item) =>
        !isPastAchievementBarEmpty(
          item.completedPrayers ?? item.completedHours ?? 0,
          item.incompletePrayers ?? item.incompleteHours ?? 0,
        ),
    );
  }, [baseAchievement, showPlaceholders]);

  const showNoDataDash =
    showPlaceholders ||
    !hasLogs ||
    // Period-level emptiness only: a selected empty bar shows its 0 values.
    isPastAchievementBarEmpty(
      baseAchievement?.completedPrayers ?? 0,
      baseAchievement?.incompletePrayers ?? 0,
    );

  const showDetailedStatsChevron = !isDetailed && hasLogs && !showNoDataDash;

  /** Empty 28-day-cycle x-axis slots when loading / no activity (match fasting gate). */
  const emptyCycleChartData = useMemo(
    () => createEmptyPrayerPastAchievement(period).chartData,
    [period],
  );

  const barDeltaPct = selectedBaseWeek?.completedDeltaPct as
    | number
    | null
    | undefined;
  const displayedDeltaPct = showNoDataDash
    ? null
    : selectedBarIndex !== null && selectedBaseWeek
      ? barDeltaPct === undefined
        ? resolvedBaseAchievement.previousPeriodDeltaPercent
        : barDeltaPct
      : resolvedBaseAchievement.previousPeriodDeltaPercent;
  // Match fasting: hide delta when no data or 0% (no “0% previous month”).
  const showDeltaChip =
    !showPlaceholders &&
    !showNoDataDash &&
    displayedDeltaPct !== null &&
    Math.abs(displayedDeltaPct) > 0;
  const deltaIsPositive = (displayedDeltaPct ?? 0) > 0;
  // Figma: a tapped week compares to the previous week, a tapped month
  // (3M / 6M) to the previous month.
  const deltaPeriodLabel = t(
    selectedBarIndex !== null
      ? period === "monthly"
        ? "progressLogging.previousWeek"
        : "progressLogging.previousMonth"
      : PERIOD_DELTA_LABEL_KEYS[period],
  );

  /** Figma: a tapped bar shows its own %, else the period's. */
  const selectedBarPct = selectedBaseWeek?.bucketPct;
  const headerPercent: number | null =
    selectedBaseWeek && typeof selectedBarPct === "number"
      ? selectedBarPct
      : selectedBaseWeek
        ? resolvedAchievement.achievementPercent
        : resolvedAchievement.periodPercentUnavailable
          ? null
          : resolvedAchievement.achievementPercent;

  /** Figma: a tapped bar shows the goal it counts toward (null → --). */
  const headerGoal: number | null =
    selectedBaseWeek && selectedBaseWeek.bucketGoal !== undefined
      ? selectedBaseWeek.bucketGoal
      : resolvedBaseAchievement.goalPrayers;
  const isTimeView = analyticsView === "completedVsTimeSpent";

  if (!usesAchievementsApi && (!baseAchievement || !achievement)) {
    return null;
  }

  const renderInsights = () => {
    if (!isDetailed) return null;

    const cards = usesAchievementsApi
      ? mapApiKeyInsightsToCards(
          achievementsApiData,
          period,
          t,
          showPlaceholders,
        )
      : PRAYER_INSIGHT_CARDS[goalId]?.[
          period as "monthly" | "threeMonths" | "sixMonths"
        ];

    if (!cards || cards.length === 0) return null;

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
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.insightsScrollContent}
        >
          {cards.map((c, i) => (
            <InsightCard key={i} {...c} style={styles.insightCardFixed} />
          ))}
        </ScrollView>
      </View>
    );
  };

  const showChartHint =
    isDetailed && !hintDismissed && selectedBarIndex === null;

  return (
    <View style={styles.section}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <AchivementArrowIcon />
          <Text style={styles.sectionTitle}>
            {t("progressLogging.pastGoalAchievements")}
          </Text>
          {showDetailedStatsChevron ? (
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: "/(private)/pastachievementdetailedstatistics",
                  params: { goalId },
                })
              }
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

        {/* Match fasting: row1 = % + M/3M/6M, row2 = delta + date cycle */}
        <View style={styles.achievementPeriodRow}>
          <View style={styles.achievementBlock}>
            <Text style={styles.achievementCaption}>
              {analyticsView === "completedVsTimeSpent"
                ? t("progressLogging.timeSpentLabel").toUpperCase()
                : t("progressLogging.achievementsLabel").toUpperCase()}
            </Text>
            <View style={styles.achievementPercentRow}>
              <Text style={styles.achievementPercent}>
                {showPlaceholders
                  ? LOADING_DASH
                  : showNoDataDash || headerPercent === null
                    ? PAST_ACHIEVEMENT_NO_DATA
                    : formatNumber(headerPercent)}
              </Text>
              <Text style={styles.achievementPercentSymbol}>%</Text>
            </View>
          </View>
          <View style={styles.periodToggle}>
            {PERIODS.map((item) => {
              const isActive = period === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => handlePeriodChange(item)}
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

        <View style={styles.deltaDateRow}>
          <View style={styles.deltaSlot}>
            {showDeltaChip ? (
              <View style={styles.deltaBadge}>
                <Ionicons
                  name={deltaIsPositive ? "arrow-up" : "arrow-down"}
                  size={ms(11)}
                  color={
                    deltaIsPositive ? Colors.light.green : Colors.light.subtext
                  }
                />
                <Text style={styles.deltaText} numberOfLines={1}>
                  {`${formatNumber(Math.abs(displayedDeltaPct ?? 0))}% ${deltaPeriodLabel}`}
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
                onPress={handleNavigateBack}
                disabled={!canNavigateBack}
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
                {showPlaceholders
                  ? LOADING_DASH
                  : resolvedAchievement.dateRangeLabel || LOADING_DASH}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.navBtn}
                onPress={handleNavigateForward}
                disabled={!canNavigateForward}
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

        {isDetailed && !showPlaceholders && (
          <>
            {/* Backend sentence: the selected bar's, else the period's (per view). */}
            <PastAchievementNarrativeText
              narrative={
                selectedBaseWeek
                  ? selectedBaseWeek.bucketSummaryText
                  : resolvedBaseAchievement.summaryText
              }
            />

            {(goalId === "prayer-missed" || goalId === "prayer-sunnah") && (
              <View style={styles.missedPrayerTabsWrapper}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.missedPrayerTabsContainer}
                >
                  {(goalId === "prayer-missed"
                    ? MISSED_PRAYER_TABS
                    : SUNNAH_RAWATIB_TABS
                  ).map((prayer) => {
                    const isActive = selectedPrayerTab === prayer;
                    return (
                      <TouchableOpacity
                        key={prayer}
                        onPress={() => setSelectedPrayerTab(prayer)}
                        style={[
                          styles.missedPrayerTab,
                          isActive
                            ? styles.missedPrayerTabActive
                            : styles.missedPrayerTabInactive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.missedPrayerTabText,
                            isActive
                              ? styles.missedPrayerTabTextActive
                              : styles.missedPrayerTabTextInactive,
                          ]}
                        >
                          {prayer}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}
          </>
        )}

        <View style={styles.goalHeader}>
          <Text style={styles.goalLabel}>{t("progressLogging.goal")}</Text>
          <View style={styles.goalValueRow}>
            <Text style={styles.goalPillValue}>
              {showPlaceholders
                ? LOADING_DASH
                : showNoDataDash || headerGoal === null
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : formatNumber(headerGoal)}{" "}
            </Text>
            <View style={styles.goalPill}>
              <Text style={styles.goalPillText}>prayers</Text>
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
          {ANALYTICS_VIEWS.filter((v) => {
            if (goalId === "prayer-fiveDailyPrayers")
              return v !== "completedByCategory";
            if (goalId === "prayer-qiyam") return v !== "inMosqueVsOutOfMosque";
            return (
              v === "completedVsIncomplete" || v === "completedVsTimeSpent"
            );
          }).map((view) => {
            const isActive = analyticsView === view;

            let label =
              view === "completedByCategory"
                ? "Completed by Category"
                : t(ANALYTICS_VIEW_LABEL_KEYS[view]);
            if (goalId === "prayer-fiveDailyPrayers") {
              if (view === "completedVsIncomplete") label = "On-Time vs. Qadha";
              else if (view === "inMosqueVsOutOfMosque")
                label = "On-Time: In-Mosque vs. Out-of-Mosque";
              else if (view === "completedVsTimeSpent")
                label = "On-Time & Qadha vs. Time Spent";
            }

            return (
              <Pressable
                key={view}
                onPress={() => setAnalyticsView(view)}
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
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {goalId === "prayer-qiyam" &&
          analyticsView !== "completedVsIncomplete" && (
            <View style={[styles.missedPrayerTabsWrapper, { marginTop: ms(12) }]}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.missedPrayerTabsContainer}
              >
                {(analyticsView === "completedByCategory"
                  ? QIYAM_TABS.filter((t) => t !== "All")
                  : QIYAM_TABS
                ).map((prayer) => {
                  const isActive = selectedPrayerTab === prayer;
                  return (
                    <TouchableOpacity
                      key={prayer}
                      onPress={() => setSelectedPrayerTab(prayer)}
                      style={[
                        styles.missedPrayerTab,
                        isActive
                          ? styles.missedPrayerTabActive
                          : styles.missedPrayerTabInactive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.missedPrayerTabText,
                          isActive
                            ? styles.missedPrayerTabTextActive
                            : styles.missedPrayerTabTextInactive,
                        ]}
                      >
                        {prayer}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

        <View style={styles.statsRow}>
          <View style={styles.statColumn}>
            <Text style={styles.statLabel}>
              {goalId === FIVE_DAILY_GOAL_ID
                ? analyticsView === "inMosqueVsOutOfMosque"
                  ? "IN-MOSQUE"
                  : showFiveDailyTimeQadha
                    ? "ON TIME / QADHA"
                    : "ON TIME"
                : t("progressLogging.completed")}
            </Text>
            <Text
              style={[
                styles.statValueCompleted,
                analyticsView === "inMosqueVsOutOfMosque" && {
                  color: IN_MOSQUE_COLOR,
                },
                showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
              ]}
            >
              {showPlaceholders
                ? LOADING_DASH
                : showNoDataDash
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : formatPrayerCountLabel(displayBaseCompleted)}
              {showFiveDailyTimeQadha && !showPlaceholders && !showNoDataDash ? (
                <>
                  <Text style={styles.statValueSeparator}> / </Text>
                  <Text style={styles.statValueIncomplete}>
                    {formatPrayerCountLabel(displayBaseIncomplete)}
                  </Text>
                </>
              ) : null}
            </Text>
          </View>
          <View style={styles.statColumn}>
            <Text style={styles.statLabel}>
              {analyticsView === "completedVsTimeSpent"
                ? t("progressLogging.timeSpentLabel")
                : goalId === "prayer-fiveDailyPrayers"
                  ? analyticsView === "inMosqueVsOutOfMosque"
                    ? "OUT-OF-MOSQUE"
                    : "QADHA"
                  : analyticsView === "completedByCategory"
                    ? "NIGHTS"
                    : t("progressLogging.incomplete")}
            </Text>
            <Text
              style={[
                analyticsView === "completedVsTimeSpent" ||
                    analyticsView === "completedByCategory"
                    ? styles.statValueTimeSpent
                    : styles.statValueIncomplete,
                // Figma: Five Daily / Qiyam time spent and out-of-mosque read green.
                (goalId === FIVE_DAILY_GOAL_ID || goalId === QIYAM_GOAL_ID) &&
                  (analyticsView === "completedVsTimeSpent" ||
                    analyticsView === "inMosqueVsOutOfMosque") && {
                    color: Colors.light.green,
                  },
                // Figma: Qiyam NIGHTS uses the line colour.
                goalId === QIYAM_GOAL_ID &&
                  analyticsView === "completedByCategory" && {
                    color: QIYAM_NIGHTS_COLOR,
                  },
                showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
              ]}
            >
              {showPlaceholders
                ? LOADING_DASH
                : showNoDataDash
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : analyticsView === "completedVsTimeSpent"
                    ? formatPrayerTimeSpentLabel(displayTimeSpent)
                    : formatPrayerCountLabel(displayBaseIncomplete)}
            </Text>
          </View>
        </View>

        <View
          onStartShouldSetResponder={() => isDetailed}
          onMoveShouldSetResponder={() => false}
        >
          <QuranHoursPastAchievementChartBlock
            chartData={
              showPlaceholders || showNoDataDash
                ? emptyCycleChartData
                : resolvedAchievement.chartData
            }
            selectedBarIndex={
              isDetailed && !showPlaceholders && !showNoDataDash
                ? selectedBarIndex
                : null
            }
            onBarPress={
              isDetailed && !showPlaceholders && !showNoDataDash
                ? handleBarPress
                : () => {}
            }
            chartKey={`${goalId}-${period}-${analyticsView}-${selectedPrayerTab}-${showPlaceholders ? "loading" : showNoDataDash ? "empty" : "ready"}`}
            // Bars use the colours of the values below the chart.
            barColors={
              analyticsView === "completedVsIncomplete"
                ? [Colors.light.green, PRAYER_INCOMPLETE_COLOR]
                : analyticsView === "inMosqueVsOutOfMosque"
                  ? // Out-of-mosque (bottom) green, in-mosque (top) cyan.
                    [Colors.light.green, IN_MOSQUE_COLOR]
                  : analyticsView === "completedVsTimeSpent"
                    ? goalId === FIVE_DAILY_GOAL_ID
                      ? [Colors.light.green, PRAYER_INCOMPLETE_COLOR]
                      : goalId === QIYAM_GOAL_ID
                        ? [Colors.light.green, Colors.light.green]
                        : [Colors.light.green, Colors.light.white]
                    : analyticsView === "completedByCategory"
                      ? [Colors.light.green, Colors.light.green]
                      : undefined
            }
            secondSeriesGradient={
              analyticsView === "inMosqueVsOutOfMosque"
                ? IN_MOSQUE_GRADIENT
                : undefined
            }
            yMax={resolvedAchievement.yMax}
            yTicks={resolvedAchievement.yTicks}
            showHint={
              isDetailed &&
              !showPlaceholders &&
              !showNoDataDash &&
              showChartHint
            }
            onDismissHint={() => setHintDismissed(true)}
            hintText={t("progressLogging.chartTapHint")}
            hintActionText={t("progressLogging.okGotIt")}
            pageCount={resolvedAchievement.pageCount}
            activePageIndex={
              selectedBarIndex ?? resolvedAchievement.activePageIndex
            }
            // Figma: only the time view labels bars (time spent, all bars,
            // hidden once a bar is tapped).
            showBarValueLabels={
              (goalId === FIVE_DAILY_GOAL_ID || goalId === QIYAM_GOAL_ID)
                ? isTimeView && selectedBarIndex === null
                : true
            }
            showAllBarValueLabels={
              (goalId === FIVE_DAILY_GOAL_ID || goalId === QIYAM_GOAL_ID) &&
              isTimeView
            }
            formatBarValue={
              (goalId === FIVE_DAILY_GOAL_ID || goalId === QIYAM_GOAL_ID) &&
              isTimeView
                ? undefined
                : formatPrayerCountLabel
            }
            isPrayerGoal={true}
            showPagination={
              isDetailed && !showPlaceholders && !showNoDataDash
            }
            showBarLine={goalId === "prayer-qiyam"}
          />
        </View>
      </View>

      {renderInsights()}
      <PastAchievementLearnMore goalId={goalId} isDetailed={isDetailed} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: ms(20),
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
    letterSpacing: 0.4,
    textTransform: "uppercase",
    flexShrink: 1,
  },
  achievementPeriodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  deltaDateRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  achievementBlock: {
    alignItems: "flex-start",
  },
  achievementCaption: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    fontFamily: fonts.primary.heavy,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  achievementPercentRow: {
    flexDirection: "row",
    alignItems: "flex-end",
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
    fontSize: ms(12),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  periodButtonTextActive: {
    color: Colors.light.green,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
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
  // Shared Figma narrative style (all Past Achievements).
  summaryText: { ...PAST_ACHIEVEMENT_NARRATIVE_TEXT_STYLE },
  summaryBold: { ...PAST_ACHIEVEMENT_NARRATIVE_BOLD_STYLE },
  missedPrayerTabsWrapper: {
    // 2 = this row's share of the 16 gap under the narrative.
    marginTop: ms(2),
    marginBottom: ms(6),
    marginHorizontal: ms(-16), // to allow scroll bleeding if container has padding
  },
  missedPrayerTabsContainer: {
    paddingHorizontal: ms(16),
    gap: ms(8),
  },
  missedPrayerTab: {
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(6),
    alignItems: "center",
    justifyContent: "center",
  },
  missedPrayerTabActive: {
    backgroundColor: Colors.light.green,
  },
  missedPrayerTabInactive: {
    backgroundColor: Colors.light.blackBackground,
  },
  missedPrayerTabText: {
    fontSize: ms(12),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  missedPrayerTabTextActive: {
    color: Colors.light.background,
    fontWeight: "600",
  },
  missedPrayerTabTextInactive: {
    color: Colors.light.grey,
  },
  goalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: ms(2),
    backgroundColor: Colors.light.blackBackground,
    paddingHorizontal: ms(10),
    paddingVertical: ms(10),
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
  statValueSeparator: {
    color: Colors.light.dullWhite,
  },
  statValueIncomplete: {
    color: PRAYER_INCOMPLETE_COLOR,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statValueTimeSpent: {
    color: Colors.light.white,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  insightsSection: {
    marginTop: ms(8),
  },
  insightsDottedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: Colors.light.dullestWhite,
    borderStyle: "dashed",
    width: "100%",
    marginBottom: ms(16),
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
  },
  insightsSubtitleLabel: {
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.5,
  },
  insightsScrollContent: {
    flexDirection: "row",
    gap: ms(10),
    paddingRight: ms(20), // Add some padding to the end of the scroll
  },
  insightCardFixed: {
    width: ms(176),
    flex: 0,
    minWidth: "auto",
  },
});
