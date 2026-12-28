import React, { useCallback, useMemo, useState } from "react";
import { NegativeProgressIcon, PositiveProgressIcon } from "@/assets/icons";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  ScrollView,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { AchivementArrowIcon } from "@/assets/icons/AchivementArrowIcon";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  applySadaqahAnalyticsView,
  formatSadaqahAmountLabel,
  getSadaqahPastAchievement,
  type SadaqahAnalyticsView,
} from "@/src/screens/private/goalprogressloggingscreen/sadaqahPastAchievementData";
import type { PastAchievementPeriod } from "@/src/screens/private/goalprogressloggingscreen/quranHoursPastAchievementData";
import { QuranHoursPastAchievementChartBlock } from "../QuranHoursPastAchievements/QuranHoursPastAchievementChartBlock";
import { getGoalById, type GoalId } from "@/src/screens/private/home/components/goalsData";
import { PastAchievementStudyMaterial } from "@/components/molecules/PastAchievementStudyMaterial";
import { formatTotalTime } from "@/src/screens/private/home/timeSpentData";
import {
  PAST_ACHIEVEMENT_NO_DATA,
  PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
  isPastAchievementBarEmpty,
} from "@/src/utils/pastAchievementNoData";
import { InsightCard } from "../InsightCard";
import { SADAQAH_INSIGHT_CARDS } from "./insightCardsData";
import { useGetSadaqahGoalAchievements } from "@/src/api/queries/useGetSadaqahGoalAchievements";
import { resolveSadaqahTypeFromGoalId } from "@/src/utils/sadaqahGoalMap";
import { sadaqahUiCategoryToCauseCategory } from "@/src/utils/sadaqahGoalFrameMap";
import { SADAQAH_JARIYAH_CATEGORIES } from "@/src/screens/private/goalprogressloggingscreen/sadaqahJariyahCategories";
import { LILLAH_CATEGORIES } from "@/src/screens/private/goalprogressloggingscreen/lillahCategories";
import {
  createEmptySadaqahPastAchievement,
  mapSadaqahApiKeyInsightsToCards,
  mapSadaqahGoalAchievementsToUi,
  shiftSadaqahAchievementsPeriodStart,
} from "@/src/utils/sadaqahGoalAchievementsMap";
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

const PERIOD_PHRASE: Record<PastAchievementPeriod, string> = {
  monthly: "Last month",
  threeMonths: "Over the past 3 months",
  sixMonths: "Over the past 6 months",
};

// Category tabs per goal
/** Past-achievement graph filter chips (design + API `filter` codes). */
const VOLUNTEERING_FILTER_CHIPS: { code: string; label: string }[] = [
  { code: "DISTRIBUTING_FOOD", label: "Distributing Food" },
  { code: "SHAPING_FUTURES", label: "Shaping Futures" },
  { code: "OFFERING_COMPASSION", label: "Offering Compassion" },
];
const ZAKAT_TABS = [
  "All",
  "Zakah al-Mal",
  "Zakah al-Fitr",
];
const KAFFARAH_TABS = [
  "All",
  "Breaking Fast",
  "Breaking Oath",
  "Zihar",
];
const FIDYA_TABS = [
  "All",
  "Missed Fasts",
  "Elderly Exemption",
];

/** Figma chip widths (All 92, Meals 92, Clothing Items 124), used as flex ratios. */
const KAFFARAH_CHIP_WIDTH_RATIO: Record<string, number> = {
  ALL: 92,
  MEALS: 92,
  CLOTHING_ITEMS: 124,
};

/** `0:25` — Time Spent bar label (hours in). */
function formatClockLabel(hours: number): string {
  const total = Math.max(0, Math.round(hours * 60));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function getTabsForGoal(goalId: GoalId): string[] {
  if (goalId === "sadaqah-zakat") return ZAKAT_TABS;
  if (goalId === "sadaqah-kafarah") return KAFFARAH_TABS;
  if (goalId === "sadaqah-fidya") return FIDYA_TABS;
  return [];
}

export function SadaqahPastAchievements({ goalId, isDetailed = false }: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const router = useRouter();
  const [selectedTab, setSelectedTab] = useState<string>("All");
  const [period, setPeriod] = useState<PastAchievementPeriod>("monthly");
  const [apiPeriodStart, setApiPeriodStart] = useState<string | null>(null);

  const isVolunteering = goalId === "sadaqah-volunteering";
  const isFidya = goalId === "sadaqah-fidya";
  const isKaffarah = goalId === "sadaqah-kafarah";
  const isZakat = goalId === "sadaqah-zakat";
  const isLillah = goalId === "sadaqah-Lillah";
  const isJariyah = goalId === "sadaqah-jariyah";
  // For Fidya and Kaffarah: values are plain counts (meals / items), not dollars
  const isCountGoal = isFidya || isKaffarah;
  const sadaqahType = resolveSadaqahTypeFromGoalId(goalId);
  /** Missed Zakat + Kaffarah + Fidya + Lillah + Jariyah + Volunteering past achievements + key insights are API-backed. */
  const useAchievementsApi =
    (isZakat ||
      isKaffarah ||
      isFidya ||
      isLillah ||
      isJariyah ||
      isVolunteering) &&
    !!sadaqahType;

  const [analyticsView, setAnalyticsView] = useState<SadaqahAnalyticsView>(
    "completedVsIncomplete"
  );
  const [selectedBarIndex, setSelectedBarIndex] = useState<number | null>(null);
  const [hintDismissed, setHintDismissed] = useState(false);
  /** KAFFARAH API filter code: ALL | MEALS | CLOTHING_ITEMS */
  const [kaffarahFilter, setKaffarahFilter] = useState("ALL");
  /** VOLUNTEERING API filter code: ALL | DISTRIBUTING_FOOD | … */
  const [volunteeringFilter, setVolunteeringFilter] = useState("ALL");
  const [jariyahFilter, setJariyahFilter] = useState<string | null>(null);
  const [lillahFilter, setLillahFilter] = useState<string | null>(null);
  const goalData = getGoalById(goalId);
  const cleanGoalLabel = goalData?.title || "";

  const tabs = useMemo(() => getTabsForGoal(goalId), [goalId]);

  const resetChartSelection = useCallback(() => {
    setSelectedBarIndex(null);
    setHintDismissed(false);
  }, []);

  const achievementsFilter = isKaffarah
    ? kaffarahFilter
    : isVolunteering
      ? analyticsView === "completedByCategory"
        ? volunteeringFilter
        : "ALL"
      : isJariyah && analyticsView === "completedByCategory"
        ? jariyahFilter
        : isLillah && analyticsView === "completedByCategory"
          ? lillahFilter
          : undefined;

  const {
    data: achievementsApiData,
    isLoading: isAchievementsLoading,
    isFetching: isAchievementsFetching,
    isError: isAchievementsError,
  } = useGetSadaqahGoalAchievements(sadaqahType, {
    period,
    periodStart: apiPeriodStart,
    filter: achievementsFilter,
    enabled: useAchievementsApi,
  });

  /** Match prayer: never show mock/previous bars while the API is loading. */
  const showPlaceholders =
    useAchievementsApi &&
    (isAchievementsLoading ||
      isAchievementsFetching ||
      (!achievementsApiData && !isAchievementsError));

  const mappedApi = useMemo(() => {
    if (!useAchievementsApi || !achievementsApiData) return null;
    return mapSadaqahGoalAchievementsToUi(achievementsApiData, period);
  }, [achievementsApiData, period, useAchievementsApi]);

  const currencyCode = mappedApi?.currencyCode ?? null;
  const emptyAchievement = useMemo(
    () => createEmptySadaqahPastAchievement(period),
    [period],
  );

  const kaffarahFilters = useMemo(() => {
    const fromApi = achievementsApiData?.filters;
    if (Array.isArray(fromApi) && fromApi.length > 0) {
      return fromApi.map((item) => ({
        code: String(item.code ?? "")
          .trim()
          .toUpperCase(),
        label: String(item.label ?? item.code ?? "").trim() || "All",
      }));
    }
    return [
      { code: "ALL", label: "All" },
      { code: "MEALS", label: "Meals" },
      { code: "CLOTHING_ITEMS", label: "Clothing Items" },
    ];
  }, [achievementsApiData?.filters]);

  const volunteeringFilters = useMemo(() => {
    const fromApi = achievementsApiData?.filters;
    if (
      isVolunteering &&
      Array.isArray(fromApi) &&
      fromApi.length > 0
    ) {
      return fromApi
        .map((item) => ({
          code: String(item.code ?? "")
            .trim()
            .toUpperCase(),
          label: String(item.label ?? item.code ?? "").trim(),
        }))
        .filter(
          (item, index, list) =>
            Boolean(item.code) &&
            item.code !== "ALL" &&
            list.findIndex((candidate) => candidate.code === item.code) === index,
        );
    }
    return VOLUNTEERING_FILTER_CHIPS;
  }, [achievementsApiData?.filters, isVolunteering]);

  const isCauseCategoryGoal = isJariyah || isLillah;

  const backendCauseCategoryFilters =
    isCauseCategoryGoal && Array.isArray(achievementsApiData?.filters)
      ? achievementsApiData.filters
          .map((item) => ({
            code: String(item.code ?? "")
              .trim()
              .toUpperCase(),
            label: String(item.label ?? item.code ?? "").trim(),
          }))
          .filter(
            (item, index, list) =>
              Boolean(item.code) &&
              item.code !== "ALL" &&
              list.findIndex(
                (candidate) => candidate.code === item.code,
              ) === index,
          )
      : [];

  const fallbackCauseCategoryFilters = useMemo(
    () =>
      isJariyah
        ? SADAQAH_JARIYAH_CATEGORIES.map((category) => ({
            code: sadaqahUiCategoryToCauseCategory(category.id),
            label: category.label,
          }))
        : isLillah
          ? LILLAH_CATEGORIES.map((category) => ({
              code: sadaqahUiCategoryToCauseCategory(category.id),
              label: category.label,
            }))
          : [],
    [isJariyah, isLillah],
  );

  const causeCategoryFilters =
    backendCauseCategoryFilters.length > 0
      ? backendCauseCategoryFilters
      : fallbackCauseCategoryFilters;

  const analyticsTabs = useMemo(() => {
    const fromApi = achievementsApiData?.tabs;
    if (Array.isArray(fromApi) && fromApi.length > 0) {
      return fromApi
        .map((tab) => {
          const key = `${tab.key ?? ""} ${tab.label ?? ""}`
            .trim()
            .toUpperCase()
            .replace(/[\s-]+/g, "_");
          const view: SadaqahAnalyticsView =
            key.includes("CATEGORY")
              ? "completedByCategory"
              : key.includes("TIME")
                ? "completedVsTimeSpent"
                : "completedVsIncomplete";
          return {
            view,
            label: String(tab.label ?? "").trim() || tab.key,
          };
        })
        .filter(
          (tab, index, list) =>
            list.findIndex((item) => item.view === tab.view) === index,
        );
    }
    return [
      { view: "completedVsIncomplete" as const, label: "Completed vs. Incomplete" },
      { view: "completedVsTimeSpent" as const, label: "Completed vs. Time Spent" },
    ];
  }, [achievementsApiData?.tabs]);

  const categoryOptions = isCauseCategoryGoal
    ? causeCategoryFilters
    : isVolunteering
      ? volunteeringFilters
      : tabs.map((tab) => ({ code: tab, label: tab }));

  const selectAnalyticsView = (view: SadaqahAnalyticsView) => {
    setAnalyticsView(view);
    if (view === "completedByCategory" && isCauseCategoryGoal) {
      if (isJariyah) {
        setJariyahFilter(causeCategoryFilters[0]?.code ?? null);
      } else if (isLillah) {
        setLillahFilter(causeCategoryFilters[0]?.code ?? null);
      }
    } else if (view === "completedByCategory" && isVolunteering) {
      setVolunteeringFilter(volunteeringFilters[0]?.code ?? "ALL");
    }
    resetChartSelection();
  };

  const selectedCauseCategoryLabel =
    causeCategoryFilters.find(
      (item) =>
        item.code === (isJariyah ? jariyahFilter : lillahFilter),
    )?.label ??
    causeCategoryFilters[0]?.label ??
    "";
  const selectedVolunteeringLabel =
    volunteeringFilters.find((item) => item.code === volunteeringFilter)?.label ??
    volunteeringFilters[0]?.label ??
    "";
  const hasCategoryAnalyticsTab = analyticsTabs.some(
    (tab) => tab.view === "completedByCategory",
  );

  const studyMaterial = useMemo(() => getGoalById(goalId)?.studyMaterial ?? [], [goalId]);
  const mockKaffarahSubType =
    kaffarahFilter === "MEALS"
      ? "Meals"
      : kaffarahFilter === "CLOTHING_ITEMS"
        ? "Clothing Items"
        : "All";
  const mockAchievementRaw = useMemo(
    () =>
      getSadaqahPastAchievement(
        goalId,
        period,
        isVolunteering,
        isKaffarah ? mockKaffarahSubType : undefined,
      ),
    [goalId, period, isVolunteering, isKaffarah, mockKaffarahSubType],
  );

  // API goals: empty shell while loading — never fall back to mock dummy bars.
  const baseAchievementRaw = useAchievementsApi
    ? showPlaceholders
      ? emptyAchievement
      : (mappedApi?.achievement ?? emptyAchievement)
    : mockAchievementRaw;

  const baseAchievement = useMemo(() => {
    let data = { ...baseAchievementRaw };

    // Category tabs are mock-only until the achievements API supports filters.
    if (!useAchievementsApi && selectedTab !== "All") {
      const multiplier = 0.35 + (selectedTab.length % 5) * 0.1;
      data = {
        ...data,
        achievementPercent: Math.min(100, Math.round(data.achievementPercent * multiplier * 1.5)),
        completedAmount: Math.round(data.completedAmount * multiplier),
        incompleteAmount: Math.round(data.incompleteAmount * multiplier),
        totalTimeSpentMinutes: Math.round(data.totalTimeSpentMinutes * multiplier),
        chartData: data.chartData.map((item: any, idx: number) => {
          const variation = 0.5 + ((idx * 7 + selectedTab.length * 3) % 10) / 10;
          const barMultiplier = multiplier * variation;
          return {
            ...item,
            completedAmount: Math.round(item.completedAmount * barMultiplier),
            incompleteAmount: Math.round(item.incompleteAmount * barMultiplier),
            completedHours: Math.round(item.completedHours * barMultiplier),
            incompleteHours: Math.round(item.incompleteHours * barMultiplier),
            timeSpentMinutes: Math.round(item.timeSpentMinutes * barMultiplier),
          };
        }),
      };
    }
    return data;
  }, [baseAchievementRaw, selectedTab, useAchievementsApi]);

  const achievement = useMemo(
    () => applySadaqahAnalyticsView(baseAchievement, analyticsView, isVolunteering),
    [baseAchievement, analyticsView, isVolunteering]
  );

  const handleBarPress = useCallback((index: number | null) => {
    setHintDismissed(true);
    setSelectedBarIndex((prev) => (prev === index ? null : index));
  }, []);

  const canNavigateBack =
    useAchievementsApi &&
    Boolean(mappedApi?.canNavigateBack) &&
    !isAchievementsLoading &&
    !isAchievementsFetching;
  const canNavigateForward =
    useAchievementsApi &&
    Boolean(mappedApi?.canNavigateForward) &&
    !isAchievementsLoading &&
    !isAchievementsFetching;

  const handleNavigateBack = useCallback(() => {
    if (!canNavigateBack || !mappedApi) return;
    const next = shiftSadaqahAchievementsPeriodStart(
      mappedApi.periodStart,
      mappedApi.periodEnd,
      -1,
    );
    if (next) {
      resetChartSelection();
      setApiPeriodStart(next);
    }
  }, [canNavigateBack, mappedApi, resetChartSelection]);

  const handleNavigateForward = useCallback(() => {
    if (!canNavigateForward || !mappedApi) return;
    const next = shiftSadaqahAchievementsPeriodStart(
      mappedApi.periodStart,
      mappedApi.periodEnd,
      1,
    );
    if (next) {
      resetChartSelection();
      setApiPeriodStart(next);
    }
  }, [canNavigateForward, mappedApi, resetChartSelection]);

  const selectedBaseWeek =
    selectedBarIndex !== null
      ? (baseAchievement.chartData[selectedBarIndex] as any)
      : null;

  const displayBaseCompleted =
    selectedBaseWeek?.completedAmount ?? baseAchievement.completedAmount;
  const displayBaseIncomplete =
    selectedBaseWeek?.incompleteAmount ?? baseAchievement.incompleteAmount;
  const displayTimeSpentMinutes =
    selectedBaseWeek?.timeSpentMinutes ?? baseAchievement.totalTimeSpentMinutes;
  /** Figma: a tapped bar with nothing completed shows TIME SPENT as "--". */
  const tappedBarHasNoDonations =
    selectedBaseWeek != null && (selectedBaseWeek.completedAmount ?? 0) === 0;

  const hasLogs = useMemo(() => {
    if (showPlaceholders || !baseAchievement) return false;
    if (
      !isPastAchievementBarEmpty(
        baseAchievement.completedAmount,
        baseAchievement.incompleteAmount,
      )
    ) {
      return true;
    }
    return (baseAchievement.chartData ?? []).some(
      (item: any) =>
        !isPastAchievementBarEmpty(
          item.completedAmount ?? 0,
          item.incompleteAmount ?? 0,
        ),
    );
  }, [baseAchievement, showPlaceholders]);

  const showNoDataDash =
    showPlaceholders ||
    !hasLogs ||
    // `locked` only hides trends (backend nulls them); figures still show.
    (useAchievementsApi && isAchievementsError && !mappedApi) ||
    // Period-level emptiness only: a selected empty bar shows its 0 values.
    isPastAchievementBarEmpty(
      baseAchievement.completedAmount,
      baseAchievement.incompleteAmount,
    );

  const showDetailedStatsChevron = !isDetailed && hasLogs && !showNoDataDash;

  const apiInsightCards = useMemo(() => {
    if (!useAchievementsApi) return [];
    return mapSadaqahApiKeyInsightsToCards(achievementsApiData, {
      period,
      noDataLabel: t("progressLogging.insightNoData"),
      isLoading: showPlaceholders,
    });
  }, [
    achievementsApiData,
    period,
    showPlaceholders,
    t,
    useAchievementsApi,
  ]);

  const renderInsights = () => {
    if (!isDetailed) return null;

    const cards = useAchievementsApi
      ? apiInsightCards
      : SADAQAH_INSIGHT_CARDS[goalId]?.[
          period as "monthly" | "threeMonths" | "sixMonths"
        ];
    if (!cards || cards.length === 0) return null;

    const vsLabel =
      mappedApi?.keyInsightsHeader?.trim() ||
      (period === "monthly"
        ? "VS. LAST MONTH"
        : period === "threeMonths"
          ? "VS. LAST 3 MONTHS"
          : "VS. LAST 6 MONTHS");

    return (
      <View style={styles.insightsSection}>
        <View style={styles.insightsHeader}>
          <Text style={styles.insightsTitleLabel}>
            {t("progressLogging.keyInsights")}
          </Text>
          <Text style={styles.insightsSubtitleLabel}>{vsLabel}</Text>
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

  const formatAmount = useCallback(
    (amount: number) =>
      isCountGoal
        ? `${Math.round(amount)}`
        : formatSadaqahAmountLabel(amount, isVolunteering, currencyCode),
    [currencyCode, isCountGoal, isVolunteering],
  );

  const showChartHint =
    isDetailed && !hintDismissed && selectedBarIndex === null;
  const deltaIsPositive = baseAchievement.previousPeriodDeltaPercent > 0;
  const deltaIsZero = baseAchievement.previousPeriodDeltaPercent === 0;
  const deltaAbs = Math.abs(baseAchievement.previousPeriodDeltaPercent);

  // For "Completed vs. Time Spent" view
  const isTimeSpentView = analyticsView === "completedVsTimeSpent";
  // Approximate time % of the period (treat 720 hrs = 30 day month baseline)
  const timeSpentPercent =
    Math.round((baseAchievement.totalTimeSpentMinutes / (720 * 60)) * 100 * 10) / 10;

  // Top-left metric label switches in time-spent view
  const topMetricLabel = isTimeSpentView
    ? t("progressLogging.timeSpentLabel").toUpperCase()
    : t("progressLogging.achievementsLabel").toUpperCase();

  /**
   * Backend header (API goals): the tapped bar's figures, else the window's.
   * Time view reads the time %, time chip and time sentence instead.
   */
  const apiHeader = mappedApi
    ? selectedBaseWeek
      ? {
          percent: isTimeSpentView
            ? (selectedBaseWeek.bucketTimePct ?? null)
            : (selectedBaseWeek.bucketPct ?? null),
          delta: isTimeSpentView
            ? (selectedBaseWeek.bucketTimeDelta ?? null)
            : (selectedBaseWeek.bucketDelta ?? null),
          narrative: isTimeSpentView
            ? selectedBaseWeek.narrativeTime
            : selectedBaseWeek.narrativeCompletion,
          goal: selectedBaseWeek.bucketGoal ?? null,
          goalLabel: t("progressLogging.goal"),
        }
      : {
          percent: isTimeSpentView
            ? mappedApi.timeSpentPct
            : baseAchievement.achievementPercent,
          delta: isTimeSpentView ? mappedApi.timeSpentDelta : mappedApi.delta,
          narrative: isTimeSpentView
            ? mappedApi.timeSpentNarrative
            : mappedApi.narrative,
          goal: baseAchievement.goalAmount,
          goalLabel: mappedApi.goalLabel ?? t("progressLogging.goal"),
        }
    : null;

  const topMetricValue = apiHeader
    ? apiHeader.percent
    : isTimeSpentView
      ? timeSpentPercent
      : baseAchievement.achievementPercent;
  const headerGoalAmount = apiHeader ? apiHeader.goal : baseAchievement.goalAmount;
  /** Volunteering goal (hours): whole hours read "12 [hours]", else "2h 30m". */
  const volunteeringGoalIsWholeHours =
    headerGoalAmount != null &&
    Math.abs(headerGoalAmount - Math.round(headerGoalAmount)) < 1e-6;
  /** Figma: volunteering's category bars carry their hours ("1:30") like a time view. */
  const showClockBarLabels =
    isTimeSpentView ||
    (isVolunteering && analyticsView === "completedByCategory");

  /**
   * M: a week holds no shortfall except the last one (backend puts the month's
   * incomplete on it) — Figma dims INCOMPLETE and keeps the month's figure.
   */
  const dimIncompleteStat =
    period === "monthly" &&
    selectedBaseWeek != null &&
    (selectedBaseWeek.incompleteAmount ?? 0) === 0;

  const periodLabel =
    period === "monthly" ? "month" : period === "threeMonths" ? "3M period" : "6M period";

  // Summary sentence
  const renderSummaryText = () => {
    if (!isDetailed || showPlaceholders) return null;
    if (apiHeader) {
      return <PastAchievementNarrativeText narrative={apiHeader.narrative} />;
    }
    if (showNoDataDash) return null;

    if (analyticsView === "completedByCategory") {
      return (
        <Text style={styles.summaryText}>
          <Text>{PERIOD_PHRASE[period]}, </Text>
          <Text style={styles.summaryBold}>{formatNumber(baseAchievement.achievementPercent)}%</Text>
          <Text> of your {cleanGoalLabel} donations were toward </Text>
          <Text style={styles.summaryBold}>
            {(isCauseCategoryGoal
              ? selectedCauseCategoryLabel
              : isVolunteering
                ? selectedVolunteeringLabel
              : selectedTab === "All"
                ? "all categories"
                : selectedTab
            ).toLowerCase()}
          </Text>
          <Text> — </Text>
          <Text style={styles.summaryBold}>{deltaAbs}%</Text>
          <Text> {deltaIsPositive ? "more" : "less"} than the previous {periodLabel}.</Text>
        </Text>
      );
    }

    // Kaffarah-specific summary (mentions API filter)
    const kaffarahSubLabel =
      kaffarahFilter === "MEALS"
        ? "meal "
        : kaffarahFilter === "CLOTHING_ITEMS"
          ? "clothing "
          : "";

    if (isTimeSpentView) {
      const timeStr = formatTotalTime(baseAchievement.totalTimeSpentMinutes / 60);
      const deltaSuffix = deltaIsZero
        ? "— the same amount of time you spent last month."
        : `— ${deltaAbs}% ${deltaIsPositive ? "more" : "less"} time than the previous ${periodLabel}.`;

      let kaffarahGoalText = <Text style={styles.summaryBold}>{kaffarahSubLabel}Kaffarah goal</Text>;
      if (isKaffarah && kaffarahFilter === "MEALS") {
        kaffarahGoalText = <Text style={styles.summaryBold}>meal kaffarah goal not on your goal of donating meals as kaffarah</Text>;
      }

      return (
        <Text style={styles.summaryText}>
          <Text>{PERIOD_PHRASE[period]}, you spent </Text>
          <Text style={styles.summaryBold}>{timeStr}</Text>
          <Text> ({formatNumber(timeSpentPercent)}% of the month) on your </Text>
          {isKaffarah
            ? kaffarahGoalText
            : <Text style={styles.summaryBold}>{cleanGoalLabel}</Text>
          }
          <Text> {isKaffarah ? "" : "goal "}{isKaffarah ? deltaSuffix : deltaSuffix}</Text>
        </Text>
      );
    }

    // completedVsIncomplete (default)
    const deltaCompletedSuffix = deltaIsZero
      ? "— the same as the previous period."
      : `— ${deltaAbs}% ${deltaIsPositive ? "more" : "less"} than the previous ${periodLabel}.`;
    return (
      <Text style={styles.summaryText}>
        <Text>{PERIOD_PHRASE[period]}, you achieved </Text>
        <Text style={styles.summaryBold}>{formatNumber(baseAchievement.achievementPercent)}%</Text>
        {isKaffarah
          ? <Text> of your {kaffarahSubLabel}Kaffarah goal {deltaCompletedSuffix}</Text>
          : <Text> of your {cleanGoalLabel} goal {deltaCompletedSuffix}</Text>
        }
      </Text>
    );
  };

  // Second stat column (right side of stats row)
  const renderSecondStat = () => {
    if (analyticsView === "completedByCategory") return null;
    if (isTimeSpentView) {
      return (
        <View style={styles.statColumn}>
          <Text style={styles.statLabel}>TIME SPENT</Text>
          <Text
            style={[
              styles.statValueTimeSpent,
              (showNoDataDash || tappedBarHasNoDonations) &&
                PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
            ]}
          >
            {showNoDataDash || tappedBarHasNoDonations
              ? PAST_ACHIEVEMENT_NO_DATA
              : formatTotalTime(displayTimeSpentMinutes / 60)}
          </Text>
        </View>
      );
    }
    return (
      <View
        style={[styles.statColumn, dimIncompleteStat && styles.statDimmed]}
      >
        <Text style={styles.statLabel}>INCOMPLETE</Text>
        <Text
          style={[
            styles.statValueIncomplete,
            showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
          ]}
        >
          {showNoDataDash
            ? PAST_ACHIEVEMENT_NO_DATA
            : formatAmount(
                dimIncompleteStat
                  ? baseAchievement.incompleteAmount
                  : displayBaseIncomplete,
              )}
        </Text>
      </View>
    );
  };

  const renderDeltaChip = (
    direction: "UP" | "DOWN" | "NEUTRAL",
    label: string,
  ) =>
    direction === "NEUTRAL" ? (
      <View style={[styles.deltaBadge, styles.deltaBadgeNeutral]}>
        <Text style={styles.deltaText} numberOfLines={1}>
          ● {label}
        </Text>
      </View>
    ) : (
      <View
        style={[
          styles.deltaBadge,
          direction === "DOWN" && styles.deltaBadgeNegative,
        ]}
      >
        {direction === "UP" ? (
          <PositiveProgressIcon />
        ) : (
          <NegativeProgressIcon />
        )}
        <Text
          style={[
            styles.deltaText,
            direction === "DOWN" && styles.deltaTextNegative,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    );

  // Kaffarah GOAL row unit (from selected API filter)
  const kaffarahGoalUnit =
    kaffarahFilter === "MEALS"
      ? "meals"
      : kaffarahFilter === "CLOTHING_ITEMS"
        ? "clothing items"
        : "meals / clothing items";

  return (
    <>
    <View style={styles.section}>
      <View style={styles.card}>
        {/* ── Header row ── */}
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
              <Ionicons name="chevron-forward" size={ms(20)} color={Colors.light.white} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* ── Top: metric + period toggles (match prayer past achievements) ── */}
        <View style={styles.achievementPeriodRow}>
          <View style={styles.achievementBlock}>
            <Text style={styles.achievementCaption}>{topMetricLabel}</Text>
            <View style={styles.achievementPercentRow}>
              <Text style={styles.achievementPercent}>
                {showNoDataDash || topMetricValue == null
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : formatNumber(topMetricValue)}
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
                  onPress={() => {
                    if (item === period) return;
                    setPeriod(item);
                    setApiPeriodStart(null);
                    setKaffarahFilter("ALL");
                    setVolunteeringFilter(
                      isVolunteering &&
                        analyticsView === "completedByCategory"
                        ? (volunteeringFilters[0]?.code ?? "ALL")
                        : "ALL",
                    );
                    setJariyahFilter(
                      isJariyah &&
                        analyticsView === "completedByCategory"
                        ? (causeCategoryFilters[0]?.code ?? null)
                        : null,
                    );
                    setLillahFilter(
                      isLillah &&
                        analyticsView === "completedByCategory"
                        ? (causeCategoryFilters[0]?.code ?? null)
                        : null,
                    );
                    resetChartSelection();
                  }}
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
            {!showPlaceholders && !showNoDataDash && apiHeader?.delta ? (
              renderDeltaChip(
                apiHeader.delta.direction,
                formatNumber(apiHeader.delta.label),
              )
            ) : !showPlaceholders && !showNoDataDash && !apiHeader ? (
              renderDeltaChip(
                deltaIsZero ? "NEUTRAL" : deltaIsPositive ? "UP" : "DOWN",
                `${deltaAbs}% previous month`,
              )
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
                  ? PAST_ACHIEVEMENT_NO_DATA
                  : achievement.dateRangeLabel}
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

        {/* ── Summary sentence ── */}
        {renderSummaryText()}

        {/* ── Kaffarah filters from API (ALL / MEALS / CLOTHING_ITEMS) ── */}
        {isKaffarah && (
          <View
            style={{
              // Figma: 16 under the narrative, 16 above GOAL (card gap 12 + these).
              marginTop: ms(2),
              marginBottom: ms(2),
              flexDirection: "row",
              alignSelf: "stretch",
              gap: ms(8),
            }}
          >
            {kaffarahFilters.map((tab) => {
              const isActive = kaffarahFilter === tab.code;
              return (
                <TouchableOpacity
                  key={tab.code}
                  onPress={() => {
                    setKaffarahFilter(tab.code);
                    resetChartSelection();
                  }}
                  style={[
                    styles.categoryTab,
                    isActive
                      ? styles.categoryTabActive
                      : styles.categoryTabInactive,
                    // Figma widths 92 / 92 / 124 — same ratio at any screen width.
                    {
                      flexGrow: KAFFARAH_CHIP_WIDTH_RATIO[tab.code] ?? 92,
                      flexShrink: 1,
                      flexBasis: 0,
                      minWidth: 0,
                      paddingVertical: ms(8),
                      paddingHorizontal: ms(4),
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    style={[
                      styles.categoryTabText,
                      isActive
                        ? styles.categoryTabTextActive
                        : styles.categoryTabTextInactive,
                      { textAlign: "center", fontSize: ms(14) },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* ── GOAL row – full-width dark box ── */}
        <View
          style={styles.goalHeader}
        >
          <Text style={styles.goalLabel}>
            {apiHeader?.goalLabel ?? t("progressLogging.goal")}
          </Text>
          <View style={styles.goalValueRow}>
            <Text style={styles.goalValue}>
              {showNoDataDash || headerGoalAmount == null
                ? PAST_ACHIEVEMENT_NO_DATA
                : isVolunteering
                  ? volunteeringGoalIsWholeHours
                    ? formatNumber(headerGoalAmount)
                    : formatAmount(headerGoalAmount)
                  : formatAmount(headerGoalAmount)}
            </Text>
            {isVolunteering && volunteeringGoalIsWholeHours && !showNoDataDash && (
              // Figma: "12 [hours]"; a part-hour goal reads "2h 30m" with no pill.
              <View style={styles.goalUnitPill}>
                <Text style={styles.goalUnitPillText}>hours</Text>
              </View>
            )}
            {(isFidya || isKaffarah) && (
              <View style={styles.goalUnitPill}>
                <Text style={styles.goalUnitPillText}>
                  {mappedApi?.goalUnit ??
                    (isFidya ? "meals" : kaffarahGoalUnit)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Analytics view toggle (API `tabs` when present) ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          nestedScrollEnabled
          style={styles.analyticsToggleScroll}
          contentContainerStyle={styles.analyticsToggle}
        >
          {analyticsTabs.map((tab) => {
            const isActive = analyticsView === tab.view;
            return (
              <Pressable
                key={tab.view}
                onPress={() => selectAnalyticsView(tab.view)}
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
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}

          {/* "Completed by Category" — hidden for Fidya, Kaffarah, and Zakat */}
          {!isFidya && !isKaffarah && !isZakat && !hasCategoryAnalyticsTab && (
            <Pressable
              onPress={() => selectAnalyticsView("completedByCategory")}
              style={[
                styles.analyticsButton,
                analyticsView === "completedByCategory"
                  ? styles.analyticsButtonActive
                  : styles.analyticsButtonInactive,
              ]}
            >
              <Text
                style={[
                  styles.analyticsButtonText,
                  analyticsView === "completedByCategory" && styles.analyticsButtonTextActive,
                ]}
              >
                Completed by Category
              </Text>
            </Pressable>
          )}
        </ScrollView>

        {/* ── Category tabs (only when Completed by Category) ── */}
        {analyticsView === "completedByCategory" &&
          categoryOptions.length > 0 && (
          <View style={styles.categoryTabsWrapper}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryTabsContainer}
            >
              {categoryOptions.map((tab) => {
                const isActive = isCauseCategoryGoal
                  ? (isJariyah
                      ? jariyahFilter === tab.code
                      : lillahFilter === tab.code)
                  : isVolunteering
                    ? volunteeringFilter === tab.code
                    : selectedTab === tab.code;
                return (
                  <TouchableOpacity
                    key={tab.code}
                    onPress={() => {
                      if (isJariyah) {
                        setJariyahFilter(tab.code);
                      } else if (isLillah) {
                        setLillahFilter(tab.code);
                      } else if (isVolunteering) {
                        setVolunteeringFilter(tab.code);
                      } else {
                        setSelectedTab(tab.code);
                      }
                      resetChartSelection();
                    }}
                    style={[
                      styles.categoryTab,
                      isActive ? styles.categoryTabActive : styles.categoryTabInactive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryTabText,
                        isActive ? styles.categoryTabTextActive : styles.categoryTabTextInactive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* ── Stats row ── */}
        <View style={styles.statsRow}>
          <View style={styles.statColumn}>
            <Text style={styles.statLabel}>COMPLETED</Text>
            <Text
              style={[
                styles.statValueCompleted,
                showNoDataDash && PAST_ACHIEVEMENT_NO_DATA_TEXT_STYLE,
              ]}
            >
              {showNoDataDash
                ? PAST_ACHIEVEMENT_NO_DATA
                : formatAmount(displayBaseCompleted)}
            </Text>
          </View>
          {renderSecondStat()}
        </View>

        {/* ── Chart ── */}
        <View
          onStartShouldSetResponder={() => isDetailed}
          onMoveShouldSetResponder={() => false}
        >
          <QuranHoursPastAchievementChartBlock
            chartData={
              showPlaceholders || showNoDataDash
                ? emptyAchievement.chartData
                : achievement.chartData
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
            chartKey={`${goalId}-${period}-${analyticsView}-${selectedTab}-${kaffarahFilter}-${volunteeringFilter}-${jariyahFilter ?? "none"}-${lillahFilter ?? "none"}-${showPlaceholders ? "loading" : showNoDataDash ? "empty" : "ready"}`}
            // Bars use the colours of the values below the chart.
            barColors={
              analyticsView === "completedVsIncomplete"
                ? [Colors.light.green, Colors.light.yellow]
                : [Colors.light.green, Colors.light.green]
            }
            yMax={
              showPlaceholders || showNoDataDash
                ? emptyAchievement.yMax
                : achievement.yMax
            }
            yTicks={
              showPlaceholders || showNoDataDash
                ? emptyAchievement.yTicks
                : achievement.yTicks
            }
            showHint={
              isDetailed &&
              !showPlaceholders &&
              !showNoDataDash &&
              showChartHint
            }
            onDismissHint={() => setHintDismissed(true)}
            // Backend copy per period ("Tap and hold…" on 6M).
            hintText={
              achievementsApiData?.tapHint?.trim() ||
              t("progressLogging.chartTapHint")
            }
            hintActionText={t("progressLogging.okGotIt")}
            pageCount={
              showPlaceholders || showNoDataDash
                ? emptyAchievement.pageCount
                : achievement.pageCount
            }
            activePageIndex={
              selectedBarIndex ?? achievement.activePageIndex
            }
            // One dot per bar (prayer-style footer), the tapped bar's active.
            // Figma: time labels ("0:20") over every bar until one is tapped; none otherwise.
            formatBarValue={showClockBarLabels ? formatClockLabel : formatAmount}
            showBarValueLabels={showClockBarLabels && selectedBarIndex === null}
            showAllBarValueLabels={showClockBarLabels}
            isPrayerGoal={true}
            showPagination={
              isDetailed && !showPlaceholders && !showNoDataDash
            }
            showBarLine={false}
          />
        </View>
      </View>
      {renderInsights()}
    </View>

    <PastAchievementStudyMaterial items={studyMaterial} isDetailed={isDetailed} />
    </>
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
    marginTop: ms(15),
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
  deltaBadgeNegative: {
    backgroundColor: Colors.light.calendarBg,
  },
  deltaBadgeNeutral: {
    backgroundColor: Colors.light.calendarBg,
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
  deltaTextNegative: {
    color: Colors.light.subtext,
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
  // Full-width dark GOAL row
  goalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    // 2 = this row's share of the 16 gap under the narrative (as other goals).
    marginTop: ms(2),
    backgroundColor: Colors.light.blackBackground,
    paddingHorizontal: ms(14),
    paddingVertical: ms(6),
    borderRadius: ms(10),
  },
  goalLabel: {
    color: Colors.light.subtext,
    fontSize: ms(14),
    fontFamily: fonts.primary.bold,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  goalValue: {
    color: Colors.light.white,
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(22),
  },
  goalValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  goalUnitPill: {
    backgroundColor: Colors.light.calendarBg,
    borderRadius: ms(8),
    paddingHorizontal: ms(4),
    paddingVertical: ms(5),
  },
  goalUnitPillText: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    
  },
  // Analytics toggle — bleed to card edges like prayer past achievements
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
    fontSize: ms(13),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  analyticsButtonTextActive: {
    color: Colors.light.white,
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
  },
  // Category chips
  categoryTabsWrapper: {
    marginHorizontal: ms(-14),
  },
  categoryTabsContainer: {
    paddingHorizontal: ms(14),
    gap: ms(8),
  },
  categoryTab: {
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(6),
    alignItems: "center",
    justifyContent: "center",
  },
  categoryTabActive: {
    backgroundColor: Colors.light.green,
  },
  categoryTabInactive: {
    backgroundColor: Colors.light.blackBackground,
  },
  categoryTabText: {
    fontSize: ms(14),
    lineHeight: ms(18),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  categoryTabTextActive: {
    color: Colors.light.background,
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
  },
  categoryTabTextInactive: {
    color: Colors.light.white,
  },
  // Stats row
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
  statValueIncomplete: {
    color: Colors.light.yellow,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  statDimmed: {
    opacity: 0.3,
  },
  statValueTimeSpent: {
    color: Colors.light.green,
    fontSize: ms(22),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "700",
  },
  insightsSection: {
    marginTop: ms(8),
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
    paddingRight: ms(20),
  },
  /** Match PrayerPastAchievements insight card width. */
  insightCardFixed: {
    width: ms(176),
    flex: 0,
    minWidth: "auto",
  },
  learnMoreHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: ms(16),
  },
  learnMoreSeeAll: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
  },
});
