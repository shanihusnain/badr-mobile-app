import moment from "moment-hijri";
import type {
  PrayerGoalAchievementsData,
  FiveDailyOnTimeVsQadhaItem,
  FiveDailyMosqueVsHomeItem,
  FiveDailyTimeSpentItem,
  PrayerAchievementsChartItem,
  PrayerAchievementsTimeItem,
  QiyamTimeData,
} from "@/src/api/queries/useGetPrayerGoalAchievements";
import type {
  PrayerAnalyticsView,
  PrayerPastAchievement,
  PastAchievementPeriod,
} from "@/src/screens/private/goalprogressloggingscreen/prayerPastAchievementData";
import { buildChartYAxis } from "@/src/utils/chartYAxis";

export type QiyamAchievementsMapOptions = {
  qiyamCategoryKey?: "AFTER_ISHA" | "TAHAJJUD";
  qiyamTimeKey?: "all" | "afterIsha" | "tahajjud";
};

function isQiyamTimeData(
  timeData: PrayerGoalAchievementsData["timeData"],
): timeData is QiyamTimeData {
  return (
    !!timeData &&
    !Array.isArray(timeData) &&
    ("all" in timeData || "afterIsha" in timeData || "tahajjud" in timeData)
  );
}

function resolveQiyamTimeSeries(
  data: PrayerGoalAchievementsData,
  timeKey: QiyamAchievementsMapOptions["qiyamTimeKey"] = "all",
): PrayerAchievementsTimeItem[] {
  const timeData = data.timeData;
  if (!timeData) return [];
  if (Array.isArray(timeData)) return timeData;
  if (!isQiyamTimeData(timeData)) return [];
  if (timeKey === "afterIsha") return timeData.afterIsha ?? timeData.all ?? [];
  if (timeKey === "tahajjud") return timeData.tahajjud ?? timeData.all ?? [];
  return timeData.all ?? [];
}

function isQiyamAchievementsData(data: PrayerGoalAchievementsData): boolean {
  return data.completedByCategoryData != null;
}

function computeYAxis(stackTotals: number[], lineValues: number[] = []) {
  return buildChartYAxis([...stackTotals, ...lineValues]);
}

export function formatPrayerAchievementsDateRange(
  periodStart: string | null | undefined,
  periodEnd: string | null | undefined,
): string {
  // API may send null/0 for empty periods — moment(0) becomes "Jan 1, 00".
  if (
    periodStart == null ||
    periodEnd == null ||
    periodStart === "" ||
    periodEnd === "" ||
    typeof periodStart === "number" ||
    typeof periodEnd === "number"
  ) {
    return "";
  }

  const start = moment(String(periodStart), "YYYY-MM-DD", true);
  const end = moment(String(periodEnd), "YYYY-MM-DD", true);
  if (!start.isValid() || !end.isValid()) return "";

  // Same year → no year shown; only a range crossing years carries it.
  if (start.month() === end.month() && start.year() === end.year()) {
    return `${start.format("MMM D")} — ${end.format("D")}`;
  }
  if (start.year() === end.year()) {
    return `${start.format("MMM D")} — ${end.format("MMM D")}`;
  }
  return `${start.format("MMM D, YY")} — ${end.format("MMM D, YY")}`;
}

/** Fixed prayer / fasting goal cycle length (not Gregorian calendar months). */
const PAST_ACHIEVEMENT_CYCLE_DAYS = 28;
const PAST_ACHIEVEMENT_WEEK_DAYS = 7;

function resolvePastAchievementPeriodAnchor(
  period: "monthly" | "threeMonths" | "sixMonths",
  periodStart?: string | null,
): moment.Moment {
  if (periodStart != null && periodStart !== "") {
    const parsed = moment(String(periodStart), "YYYY-MM-DD", true);
    if (parsed.isValid()) return parsed.startOf("day");
  }

  const today = moment().startOf("day");
  if (period === "monthly") {
    return today.clone().subtract(PAST_ACHIEVEMENT_CYCLE_DAYS - 1, "days");
  }
  if (period === "threeMonths") {
    return today.clone().subtract(PAST_ACHIEVEMENT_CYCLE_DAYS * 3 - 1, "days");
  }
  return today.clone().subtract(PAST_ACHIEVEMENT_CYCLE_DAYS * 6 - 1, "days");
}

function formatCycleWeekAxisLabel(
  weekStart: moment.Moment,
  weekEnd: moment.Moment,
): string {
  if (
    weekStart.month() === weekEnd.month() &&
    weekStart.year() === weekEnd.year()
  ) {
    return `${weekStart.format("MMM D")}–${weekEnd.format("D")}`;
  }
  return `${weekStart.format("MMM D")}–${weekEnd.format("MMM D")}`;
}

function formatCycleMonthAxisLabel(
  cycleStart: moment.Moment,
  cycleEnd: moment.Moment,
  multiline: boolean,
): string {
  const sameMonth =
    cycleStart.month() === cycleEnd.month() &&
    cycleStart.year() === cycleEnd.year();
  if (multiline) {
    if (sameMonth) {
      return `${cycleStart.format("MMM D")}—\n${cycleEnd.format("D")}`;
    }
    return `${cycleStart.format("MMM D")}—\n${cycleEnd.format("MMM D")}`;
  }
  if (sameMonth) {
    return `${cycleStart.format("MMM D")}—${cycleEnd.format("D")}`;
  }
  return `${cycleStart.format("MMM D")}—${cycleEnd.format("MMM D")}`;
}

/**
 * Client-side date range + empty x-axis slots for M / 3M / 6M when the API
 * has not returned period dates or chart buckets yet.
 * Uses fixed 28-day cycles (4×7-day weeks for monthly).
 */
export function buildPastAchievementSlotDateLabel(
  period: "monthly" | "threeMonths" | "sixMonths",
  index: number,
  periodStart?: string | null,
): string {
  const anchor = resolvePastAchievementPeriodAnchor(period, periodStart);

  if (period === "monthly") {
    const weekStart = anchor
      .clone()
      .add(index * PAST_ACHIEVEMENT_WEEK_DAYS, "days");
    const weekEnd = weekStart.clone().add(PAST_ACHIEVEMENT_WEEK_DAYS - 1, "days");
    return formatCycleWeekAxisLabel(weekStart, weekEnd);
  }

  const cycleStart = anchor
    .clone()
    .add(index * PAST_ACHIEVEMENT_CYCLE_DAYS, "days");
  const cycleEnd = cycleStart
    .clone()
    .add(PAST_ACHIEVEMENT_CYCLE_DAYS - 1, "days");
  return formatCycleMonthAxisLabel(
    cycleStart,
    cycleEnd,
    period === "sixMonths",
  );
}

export function buildEmptyPastAchievementPeriodScaffold(
  period: "monthly" | "threeMonths" | "sixMonths",
): {
  dateRangeLabel: string;
  chartData: Array<{
    xLabel: string;
    dateLabel: string;
    completedHours: number;
    incompleteHours: number;
    hours: number;
    stackTotalHours: number;
    completedMinutes: number;
    incompleteMinutes: number;
  }>;
} {
  const start = resolvePastAchievementPeriodAnchor(period, null);
  const bucketCount =
    period === "monthly" ? 4 : period === "threeMonths" ? 3 : 6;
  const end = start
    .clone()
    .add(
      period === "monthly"
        ? PAST_ACHIEVEMENT_CYCLE_DAYS - 1
        : PAST_ACHIEVEMENT_CYCLE_DAYS * bucketCount - 1,
      "days",
    );
  const dateRangeLabel = formatPrayerAchievementsDateRange(
    start.format("YYYY-MM-DD"),
    end.format("YYYY-MM-DD"),
  );
  const chartData = Array.from({ length: bucketCount }, (_, index) => ({
    xLabel: period === "monthly" ? `w${index + 1}` : `m${index + 1}`,
    dateLabel: buildPastAchievementSlotDateLabel(
      period,
      index,
      start.format("YYYY-MM-DD"),
    ),
    completedHours: 0,
    incompleteHours: 0,
    hours: 0,
    stackTotalHours: 0,
    completedMinutes: 0,
    incompleteMinutes: 0,
  }));
  return { dateRangeLabel, chartData };
}

/** Two-line x-axis labels for 6M bars, e.g. "Jun 14—" / "Jul 11" or "Nov 1—" / "28". */
export function formatSixMonthChartBarDateLabel(
  weekLabel: string | null | undefined,
): string {
  const raw = String(weekLabel ?? "")
    .trim()
    .replace(/\r\n/g, "\n");
  if (!raw || raw.includes("\n")) return raw;

  const parts = raw.split(/\s*[—–−-]\s*/).filter(Boolean);
  if (parts.length < 2) return raw;

  return `${parts[0].trim()}—\n${parts.slice(1).join("—").trim()}`;
}

/** Shift a period window by one full window length (back = -1, forward = +1). */
export function shiftPrayerAchievementsPeriodStart(
  periodStart: string,
  periodEnd: string,
  direction: -1 | 1,
): string {
  const start = moment(periodStart, "YYYY-MM-DD");
  const end = moment(periodEnd, "YYYY-MM-DD");
  const days = Math.max(end.diff(start, "days") + 1, 1);
  return start.add(direction * days, "days").format("YYYY-MM-DD");
}

function weekDateLabel(
  weekLabel: string | null | undefined,
  period: string,
): string {
  const label = weekLabel ?? "";
  return period === "6M" || period === "sixMonths"
    ? formatSixMonthChartBarDateLabel(label)
    : label;
}

function resolveUiPeriod(
  period: string | null | undefined,
): PastAchievementPeriod {
  const raw = String(period ?? "").toUpperCase();
  if (raw === "3M" || raw === "THREEMONTHS") return "threeMonths";
  if (raw === "6M" || raw === "SIXMONTHS") return "sixMonths";
  return "monthly";
}

function scaffoldChartItems(period: PastAchievementPeriod) {
  return buildEmptyPastAchievementPeriodScaffold(period).chartData.map(
    (item) => ({
      ...item,
      completedPrayers: 0,
      incompletePrayers: 0,
      timeSpentMinutes: 0,
      stackTotalPrayers: 0,
    }),
  );
}

/** Empty prayer past-achievement shell with period dates + x-axis slots. */
export function createEmptyPrayerPastAchievement(
  period: PastAchievementPeriod = "monthly",
): PrayerPastAchievement {
  const scaffold = buildEmptyPastAchievementPeriodScaffold(period);
  return {
    dateRangeLabel: scaffold.dateRangeLabel,
    achievementPercent: 0,
    previousPeriodDeltaPercent: 0,
    chartData: scaffoldChartItems(period),
    goalPrayers: 0,
    periodGoalPrayers: 0,
    completedPrayers: 0,
    incompletePrayers: 0,
    totalTimeSpentMinutes: 0,
    summaryText: null,
    yMax: 1,
    yTicks: [0, 1],
    pageCount: 1,
    activePageIndex: 0,
  };
}

function withEmptyPeriodScaffold(
  achievement: PrayerPastAchievement,
  period: string | null | undefined,
): PrayerPastAchievement {
  const uiPeriod = resolveUiPeriod(period);
  const scaffold = buildEmptyPastAchievementPeriodScaffold(uiPeriod);
  const chartData =
    achievement.chartData.length > 0
      ? achievement.chartData
      : scaffoldChartItems(uiPeriod);
  const dateRangeLabel =
    achievement.dateRangeLabel?.trim() || scaffold.dateRangeLabel;

  return {
    ...achievement,
    chartData,
    dateRangeLabel,
    pageCount:
      achievement.chartData.length > 0
        ? achievement.pageCount
        : chartData.length > 0
          ? 1
          : 0,
    yMax: achievement.chartData.length > 0 ? achievement.yMax : 1,
    yTicks: achievement.chartData.length > 0 ? achievement.yTicks : [0, 1],
  };
}

function finalizeAchievement(
  data: PrayerGoalAchievementsData,
  chartData: PrayerPastAchievement["chartData"],
  completedPrayers: number,
  incompletePrayers: number,
  summaryText?: string | null,
): PrayerPastAchievement {
  const barCount = Math.max(chartData.length, 1);
  const lineValues = chartData.map(
    (item) => (item as { lineValue?: number }).lineValue ?? 0,
  );
  const { yMax, yTicks } = computeYAxis(
    chartData.map((item) => item.stackTotalHours),
    lineValues,
  );

  return withEmptyPeriodScaffold(
    {
      dateRangeLabel: formatPrayerAchievementsDateRange(
        data.periodStart,
        data.periodEnd,
      ),
      achievementPercent: data.achievementPct ?? 0,
      previousPeriodDeltaPercent: data.delta ?? null,
      chartData,
      goalPrayers: data.goal ?? 0,
      periodGoalPrayers: (data.goal ?? 0) / barCount,
      completedPrayers,
      incompletePrayers,
      totalTimeSpentMinutes: data.totalMinutesSpent ?? 0,
      summaryText: summaryText ?? null,
      yMax,
      yTicks,
      pageCount: chartData.length,
      activePageIndex: Math.max(chartData.length - 1, 0),
    },
    data.period,
  );
}

function mapOnTimeVsQadha(
  data: PrayerGoalAchievementsData,
  items: FiveDailyOnTimeVsQadhaItem[],
): PrayerPastAchievement {
  const chartData = items.map((item, index) => {
    const onTime = item.onTime ?? 0;
    const qadha = item.qadha ?? 0;
    const stack = onTime + qadha;
    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      completedHours: onTime,
      incompleteHours: qadha,
      hours: onTime,
      stackTotalHours: stack,
      completedPrayers: onTime,
      incompletePrayers: qadha,
      timeSpentMinutes: 0,
      stackTotalPrayers: stack,
      completedDeltaPct: item.completedDeltaPct ?? null,
      bucketPct: item.bucketPct ?? null,
      bucketGoal: item.bucketGoal ?? null,
      bucketSummaryText: item.bucketSummaryText ?? null,
    } as PrayerPastAchievement["chartData"][number];
  });

  return finalizeAchievement(
    data,
    chartData,
    data.completedCount ?? 0,
    data.qadhaCount ?? data.incompleteCount ?? 0,
    data.summaryText,
  );
}

function mapMosqueVsHome(
  data: PrayerGoalAchievementsData,
  items: FiveDailyMosqueVsHomeItem[],
): PrayerPastAchievement {
  const chartData = items.map((item, index) => {
    const mosque = item.mosque ?? 0;
    const home = item.home ?? 0;
    const stack = mosque + home;
    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      completedHours: mosque,
      incompleteHours: home,
      hours: mosque,
      stackTotalHours: stack,
      completedPrayers: mosque,
      incompletePrayers: home,
      timeSpentMinutes: 0,
      stackTotalPrayers: stack,
      completedDeltaPct: null,
      bucketSummaryText: item.bucketSummaryText ?? null,
    } as PrayerPastAchievement["chartData"][number];
  });

  return finalizeAchievement(
    data,
    chartData,
    data.mosqueCount ?? 0,
    data.homeCount ?? 0,
    data.mosqueSummaryText,
  );
}

function mapTimeSpentView(
  data: PrayerGoalAchievementsData,
  items: FiveDailyTimeSpentItem[],
): PrayerPastAchievement {
  const chartData = items.map((item, index) => {
    const onTime = item.onTime ?? 0;
    const qadha = item.qadha ?? 0;
    const stack = onTime + qadha;
    const minutes = item.minutesSpent ?? 0;
    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      // Figma: on-time (green) + qadha (yellow) stacked, time spent above the bar.
      completedHours: onTime,
      incompleteHours: qadha,
      hours: minutes / 60,
      stackTotalHours: stack,
      completedPrayers: onTime,
      incompletePrayers: qadha,
      timeSpentMinutes: minutes,
      stackTotalPrayers: stack,
      timeViewStacked: true,
      // Time view: header % / delta chip read the bar's time figures.
      completedDeltaPct: item.timeSpentDeltaPct ?? null,
      timeSpentDeltaPct: item.timeSpentDeltaPct ?? null,
      bucketPct: item.bucketTimeSpentPct ?? null,
      bucketSummaryText: item.bucketTimeSpentSummaryText ?? null,
    } as PrayerPastAchievement["chartData"][number];
  });

  return withTimeSpentHeader(
    data,
    finalizeAchievement(
      data,
      chartData,
      data.completedCount ?? 0,
      data.qadhaCount ?? 0,
      data.timeSpentSummaryText,
    ),
  );
}

function mapQiyamChartBuckets(
  data: PrayerGoalAchievementsData,
  items: PrayerAchievementsChartItem[],
  timeSeries: PrayerAchievementsTimeItem[],
  completedTotal: number,
  incompleteTotal: number,
  summaryText?: string | null,
): PrayerPastAchievement {
  const timeByLabel = new Map(timeSeries.map((item) => [item.weekLabel, item]));

  const chartData = items.map((item, index) => {
    const completed = item.completed ?? 0;
    const incomplete = item.incomplete ?? 0;
    const nights = item.nights ?? 0;
    const timeItem = timeByLabel.get(item.weekLabel);
    const timeSpentMinutes = timeItem?.minutesSpent ?? 0;
    const stackTotalPrayers = completed + incomplete;

    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      completedHours: completed,
      incompleteHours: incomplete,
      hours: completed,
      stackTotalHours: stackTotalPrayers,
      completedPrayers: completed,
      incompletePrayers: incomplete,
      nights,
      lineValue: nights,
      timeSpentMinutes,
      stackTotalPrayers,
      completedDeltaPct: item.completedDeltaPct ?? null,
      timeSpentDeltaPct: timeItem?.timeSpentDeltaPct ?? null,
      bucketPct: item.bucketPct ?? null,
      bucketGoal: item.bucketGoal ?? null,
      bucketSummaryText: item.bucketSummaryText ?? null,
    } as PrayerPastAchievement["chartData"][number];
  });

  return finalizeAchievement(
    data,
    chartData,
    completedTotal,
    incompleteTotal,
    summaryText,
  );
}

/** Time views: header shows the period's time-spent % and its delta. */
function withTimeSpentHeader(
  data: PrayerGoalAchievementsData,
  achievement: PrayerPastAchievement,
): PrayerPastAchievement {
  return {
    ...achievement,
    achievementPercent: data.timeSpentPct ?? 0,
    previousPeriodDeltaPercent: data.timeSpentDelta ?? null,
  };
}

/**
 * Figma (Qiyam, Completed by Category): green bars of that category only,
 * NIGHTS as the second stat, the category's own %, delta and sentence.
 */
function mapQiyamCategoryView(
  data: PrayerGoalAchievementsData,
  categoryKey: "AFTER_ISHA" | "TAHAJJUD",
): PrayerPastAchievement {
  const category = data.completedByCategoryData?.[categoryKey];
  const mapped = mapQiyamChartBuckets(
    data,
    category?.chartData ?? [],
    [],
    category?.completed ?? 0,
    category?.nights ?? 0,
    category?.summaryText ?? null,
  );
  const chartData = mapped.chartData.map((item) => ({
    ...item,
    incompleteHours: 0,
    stackTotalHours: item.completedHours,
    // Second stat in this view is NIGHTS.
    incompletePrayers: item.nights ?? 0,
    timeViewStacked: true,
  }));
  return {
    ...mapped,
    chartData,
    achievementPercent: category?.achievementPct ?? 0,
    previousPeriodDeltaPercent: category?.delta ?? null,
    ...computeYAxis(
      chartData.map((item) => item.stackTotalHours),
      chartData.map((item) => item.lineValue ?? 0),
    ),
  };
}

/**
 * Figma (Qiyam, Completed vs. Time Spent): green completed bars of the chosen
 * chip (All / After Isha / Tahajjud), the bar's time spent above it.
 */
function mapQiyamTimeSpentView(
  data: PrayerGoalAchievementsData,
  timeKey: QiyamAchievementsMapOptions["qiyamTimeKey"] = "all",
): PrayerPastAchievement {
  const timeSeries = resolveQiyamTimeSeries(data, timeKey);
  const category =
    timeKey === "afterIsha"
      ? data.completedByCategoryData?.AFTER_ISHA
      : timeKey === "tahajjud"
        ? data.completedByCategoryData?.TAHAJJUD
        : null;
  const chartItems = category ? category.chartData ?? [] : data.chartData ?? [];

  const chartData = chartItems.map((item, index) => {
    const completed = item.completed ?? 0;
    const nights = item.nights ?? 0;
    const timeItem = timeSeries.find((t) => t.weekLabel === item.weekLabel);
    const minutes = timeItem?.minutesSpent ?? 0;

    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      completedHours: completed,
      incompleteHours: 0,
      // Bar label = time spent.
      hours: minutes / 60,
      stackTotalHours: completed,
      completedPrayers: completed,
      incompletePrayers: 0,
      nights,
      lineValue: nights,
      timeSpentMinutes: minutes,
      stackTotalPrayers: completed,
      completedDeltaPct: timeItem?.timeSpentDeltaPct ?? null,
      timeSpentDeltaPct: timeItem?.timeSpentDeltaPct ?? null,
      bucketPct: timeItem?.bucketTimeSpentPct ?? null,
      bucketGoal: item.bucketGoal ?? null,
      bucketSummaryText: timeItem?.bucketTimeSpentSummaryText ?? null,
      timeViewStacked: true,
    } as PrayerPastAchievement["chartData"][number];
  });

  const achievement = finalizeAchievement(
    data,
    chartData,
    category ? category.completed ?? 0 : data.completedCount ?? 0,
    0,
    // Backend has a period time sentence for "All" only.
    category ? null : data.timeSpentSummaryText,
  );

  if (!category) return withTimeSpentHeader(data, achievement);

  // Backend sends no period time % / delta / total per category yet:
  // total = the category's own time buckets; % and delta stay empty.
  return {
    ...achievement,
    totalTimeSpentMinutes: timeSeries.reduce(
      (sum, item) => sum + (item.minutesSpent ?? 0),
      0,
    ),
    achievementPercent: 0,
    previousPeriodDeltaPercent: null,
    periodPercentUnavailable: true,
  };
}

function mapQiyamAchievements(
  data: PrayerGoalAchievementsData,
  analyticsView: PrayerAnalyticsView,
  options?: QiyamAchievementsMapOptions,
): PrayerPastAchievement {
  if (analyticsView === "completedByCategory" && options?.qiyamCategoryKey) {
    return mapQiyamCategoryView(data, options.qiyamCategoryKey);
  }
  if (analyticsView === "completedVsTimeSpent") {
    return mapQiyamTimeSpentView(data, options?.qiyamTimeKey ?? "all");
  }

  return mapQiyamChartBuckets(
    data,
    data.chartData ?? [],
    resolveQiyamTimeSeries(data, options?.qiyamTimeKey ?? "all"),
    data.completedCount ?? 0,
    data.incompleteCount ?? 0,
    data.summaryText,
  );
}

function mapLegacyChartData(
  data: PrayerGoalAchievementsData,
): PrayerPastAchievement {
  const timeData = data.timeData;
  const timeSeries = Array.isArray(timeData)
    ? timeData
    : isQiyamTimeData(timeData)
      ? timeData.all ?? []
      : [];

  const timeByLabel = new Map(timeSeries.map((item) => [item.weekLabel, item]));

  const chartData = (data.chartData ?? []).map((item, index) => {
    const completed = item.completed ?? 0;
    const incomplete = item.incomplete ?? 0;
    const timeItem = timeByLabel.get(item.weekLabel);
    const timeSpentMinutes = timeItem?.minutesSpent ?? 0;
    const stackTotalPrayers = completed + incomplete;

    return {
      xLabel: `w${index + 1}`,
      dateLabel: weekDateLabel(item.weekLabel, data.period),
      completedHours: completed,
      incompleteHours: incomplete,
      hours: completed,
      stackTotalHours: stackTotalPrayers,
      completedPrayers: completed,
      incompletePrayers: incomplete,
      timeSpentMinutes,
      stackTotalPrayers,
      completedDeltaPct: item.completedDeltaPct ?? null,
      timeSpentDeltaPct: timeItem?.timeSpentDeltaPct ?? null,
      bucketSummaryText: item.bucketSummaryText ?? null,
    } as PrayerPastAchievement["chartData"][number];
  });

  return finalizeAchievement(
    data,
    chartData,
    data.completedCount ?? 0,
    data.incompleteCount ?? 0,
    data.summaryText,
  );
}

/**
 * Maps achievements API → UI chart/stats.
 * When `chartViews` is present (five-daily), picks the series for `analyticsView`.
 */
export function mapPrayerGoalAchievementsToUi(
  data: PrayerGoalAchievementsData,
  analyticsView: PrayerAnalyticsView = "completedVsIncomplete",
  options?: QiyamAchievementsMapOptions,
): PrayerPastAchievement {
  if (isQiyamAchievementsData(data)) {
    return mapQiyamAchievements(data, analyticsView, options);
  }

  const views = data.chartViews;
  if (views) {
    if (
      analyticsView === "inMosqueVsOutOfMosque" &&
      views.inMosqueVsHome?.length
    ) {
      return mapMosqueVsHome(data, views.inMosqueVsHome);
    }
    if (analyticsView === "completedVsTimeSpent" && views.timeSpent?.length) {
      return mapTimeSpentView(data, views.timeSpent);
    }
    if (views.onTimeVsQadha?.length) {
      return mapOnTimeVsQadha(data, views.onTimeVsQadha);
    }
  }

  return mapLegacyChartData(data);
}
