import type { InsightCardData } from "@/components/molecules/PrayerPastAchievements/insightCardsData";
import type {
  SadaqahAchievementsBucket,
  SadaqahGoalAchievementsData,
} from "@/src/api/queries/useGetSadaqahGoalAchievements";
import type {
  SadaqahDeltaChip,
  SadaqahPastAchievement,
  SadaqahPastChartItem,
} from "@/src/screens/private/goalprogressloggingscreen/sadaqahPastAchievementData";
import type { PastAchievementPeriod } from "@/src/screens/private/goalprogressloggingscreen/quranHoursPastAchievementData";
import {
  buildEmptyPastAchievementPeriodScaffold,
  formatPrayerAchievementsDateRange,
} from "@/src/utils/prayerGoalAchievementsMap";
import { buildChartYAxis } from "@/src/utils/chartYAxis";

/** Empty x-axis shell while achievements load (same gate as prayer). */
export function createEmptySadaqahPastAchievement(
  period: PastAchievementPeriod = "monthly",
): SadaqahPastAchievement {
  const scaffold = buildEmptyPastAchievementPeriodScaffold(period);
  const chartData: SadaqahPastChartItem[] = scaffold.chartData.map((item) => ({
    ...item,
    completedAmount: 0,
    incompleteAmount: 0,
    stackTotalAmount: 0,
    completedHours: 0,
    incompleteHours: 0,
    hours: 0,
    stackTotalHours: 0,
    timeSpentMinutes: 0,
  })) as SadaqahPastChartItem[];

  return {
    dateRangeLabel: scaffold.dateRangeLabel,
    achievementPercent: 0,
    previousPeriodDeltaPercent: 0,
    chartData,
    goalAmount: 0,
    periodGoalAmount: 0,
    completedAmount: 0,
    incompleteAmount: 0,
    totalTimeSpentMinutes: 0,
    yMax: 1,
    yTicks: [0, 1],
    pageCount: Math.max(1, chartData.length),
    activePageIndex: 0,
  };
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function normalizeDate(date: string | null | undefined): string {
  return String(date ?? "").slice(0, 10);
}

function getSignedDelta(delta: SadaqahGoalAchievementsData["delta"]): number {
  if (delta == null) return 0;
  const pct = toFiniteNumber(delta.pct) ?? 0;
  const direction = String(delta.direction ?? "").toUpperCase();
  if (direction === "DOWN") return -Math.abs(pct);
  if (direction === "UP") return Math.abs(pct);
  return pct;
}

/** Backend chip → signed % + label. Null when the backend sends none (first bar, no comparison, locked). */
export function toSadaqahDeltaChip(
  delta: SadaqahGoalAchievementsData["delta"] | undefined,
): SadaqahDeltaChip | null {
  if (delta == null) return null;
  const pct = Math.abs(toFiniteNumber(delta.pct) ?? 0);
  const raw = String(delta.direction ?? "").toUpperCase();
  const direction: SadaqahDeltaChip["direction"] =
    raw === "UP" || raw === "DOWN" ? raw : "NEUTRAL";
  const label = delta.label?.trim();
  if (!label) return null;
  return {
    signedPct: direction === "DOWN" ? -pct : direction === "UP" ? pct : 0,
    direction,
    label,
  };
}

function computeYAxis(chartData: SadaqahPastChartItem[]) {
  return buildChartYAxis(chartData.map((item) => item.stackTotalAmount));
}

function bucketHasNumericData(bucket: SadaqahAchievementsBucket): boolean {
  return (
    toFiniteNumber(bucket.completed) != null ||
    toFiniteNumber(bucket.incomplete) != null ||
    toFiniteNumber(bucket.minutes) != null ||
    toFiniteNumber(bucket.goal) != null ||
    Boolean(bucket.hasData) ||
    Boolean(normalizeDate(bucket.start)) ||
    Boolean(bucket.label?.trim())
  );
}

/**
 * Backend amounts are in the type's stored unit: volunteering sends MINUTES.
 * The chart, its axis and the figures read hours, so scale them once here.
 */
function amountScale(data: SadaqahGoalAchievementsData): number {
  return String(data.sadaqahType ?? "").toUpperCase() === "VOLUNTEERING"
    ? 1 / 60
    : 1;
}

function mapBucketsToChartData(
  buckets: SadaqahAchievementsBucket[],
  scale = 1,
): SadaqahPastChartItem[] {
  return buckets.map((bucket, index) => {
    const start = normalizeDate(bucket.start);
    const end = normalizeDate(bucket.end);
    const label = bucket.label?.trim() || `W${index + 1}`;
    const completedAmount =
      Math.max(0, toFiniteNumber(bucket.completed) ?? 0) * scale;
    const incompleteAmount =
      Math.max(0, toFiniteNumber(bucket.incomplete) ?? 0) * scale;
    const stackTotalAmount = completedAmount + incompleteAmount;
    const timeSpentMinutes = Math.max(0, toFiniteNumber(bucket.minutes) ?? 0);
    const dateLabel =
      start && end ? formatPrayerAchievementsDateRange(start, end) : label;

    return {
      xLabel: label,
      dateLabel,
      completedHours: completedAmount,
      incompleteHours: incompleteAmount,
      hours: completedAmount,
      stackTotalHours: stackTotalAmount,
      completedAmount,
      incompleteAmount,
      stackTotalAmount,
      timeSpentMinutes,
      bucketGoal:
        toFiniteNumber(bucket.goal) == null
          ? null
          : (toFiniteNumber(bucket.goal) as number) * scale,
      bucketPct: toFiniteNumber(bucket.achievementPct),
      bucketDelta: toSadaqahDeltaChip(bucket.achievementDelta),
      bucketTimePct: toFiniteNumber(bucket.timePct),
      bucketTimeDelta: toSadaqahDeltaChip(bucket.timeDelta),
      narrativeCompletion: bucket.narrative?.completion?.trim() || null,
      narrativeTime: bucket.narrative?.time?.trim() || null,
      timeLabel: bucket.timeLabel?.trim() || null,
    } as SadaqahPastChartItem;
  });
}

export type MappedSadaqahAchievements = {
  achievement: SadaqahPastAchievement;
  currencyCode: string;
  canNavigateBack: boolean;
  canNavigateForward: boolean;
  periodStart: string | null;
  periodEnd: string | null;
  keyInsightsHeader: string | null;
  /** Trends hidden by tenure; the graph, figures and dates still show. */
  locked: boolean;
  narrative: string | null;
  /** "GOAL" (M) / "GOAL TOTAL" (3M, 6M). */
  goalLabel: string | null;
  /** GOAL pill: "meals", "clothing items", "meals / clothing items"; null when none (money). */
  goalUnit: string | null;
  delta: SadaqahDeltaChip | null;
  timeSpentPct: number | null;
  timeSpentDelta: SadaqahDeltaChip | null;
  timeSpentNarrative: string | null;
};

export function mapSadaqahGoalAchievementsToUi(
  data: SadaqahGoalAchievementsData,
  period: PastAchievementPeriod,
): MappedSadaqahAchievements {
  const locked = Boolean(data.locked);
  const rawBuckets = Array.isArray(data.chart?.buckets)
    ? data.chart!.buckets!
    : [];
  const buckets = rawBuckets.filter(bucketHasNumericData);
  // Locked / all-null shell buckets must not become dummy bars.
  // `locked` only hides trends (backend hideTrends) — bars still show.
  const scale = amountScale(data);
  const chartData =
    buckets.length === 0 ? [] : mapBucketsToChartData(buckets, scale);

  const scaled = (v: unknown) => {
    const n = toFiniteNumber(v);
    return n == null ? null : n * scale;
  };
  const completedFromTotals = scaled(data.totals?.completed);
  const incompleteFromTotals = scaled(data.totals?.incomplete);
  const completedAmount =
    completedFromTotals ??
    chartData.reduce((sum, item) => sum + item.completedAmount, 0);
  const incompleteAmount =
    incompleteFromTotals ??
    chartData.reduce((sum, item) => sum + item.incompleteAmount, 0);
  const goalAmount = Math.max(
    0,
    scaled(data.goal?.value) ?? completedAmount + incompleteAmount,
  );
  const periodGoalAmount =
    chartData.length > 0 ? goalAmount / chartData.length : goalAmount;

  // Backend figure as sent (no app clamp/rounding).
  const achievementPercent = toFiniteNumber(data.achievementPct) ?? 0;
  const previousPeriodDeltaPercent = getSignedDelta(data.delta);

  const periodStart = normalizeDate(data.periodStart) || null;
  const periodEnd = normalizeDate(data.periodEnd) || null;
  // Prefer concrete 28-day cycle dates (same as prayer graphs) — never "This month".
  const dateRangeLabel =
    (periodStart && periodEnd
      ? formatPrayerAchievementsDateRange(periodStart, periodEnd)
      : "") || buildEmptyPastAchievementPeriodScaffold(period).dateRangeLabel;

  const totalTimeSpentMinutes = Math.max(
    0,
    toFiniteNumber(data.timeSpent?.totalMinutes) ??
      chartData.reduce(
        (sum, item) => sum + (Number((item as any).timeSpentMinutes) || 0),
        0,
      ),
  );

  const yAxis = computeYAxis(chartData);

  return {
    achievement: {
      dateRangeLabel,
      achievementPercent,
      previousPeriodDeltaPercent,
      chartData,
      goalAmount,
      periodGoalAmount,
      completedAmount,
      incompleteAmount,
      totalTimeSpentMinutes,
      yMax: yAxis.yMax,
      yTicks: yAxis.yTicks,
      pageCount: Math.max(1, chartData.length),
      activePageIndex: 0,
    },
    currencyCode: (data.currencyCode || "USD").trim().toUpperCase(),
    canNavigateBack: Boolean(
      data.canNavigateBack ?? data.hasPrevious ?? false,
    ),
    canNavigateForward: Boolean(
      data.canNavigateForward ?? data.hasNext ?? false,
    ),
    periodStart,
    periodEnd,
    keyInsightsHeader: data.keyInsightsHeader?.trim() || null,
    locked,
    narrative: data.narrative?.trim() || null,
    goalLabel: data.goal?.label?.trim() || null,
    // Figma spaces the slash: "meals / clothing items".
    goalUnit: data.goal?.unit?.trim().replace(/\s*\/\s*/g, " / ") || null,
    delta: toSadaqahDeltaChip(data.delta),
    timeSpentPct: toFiniteNumber(data.timeSpent?.pct),
    timeSpentDelta: toSadaqahDeltaChip(data.timeSpent?.delta),
    timeSpentNarrative: data.timeSpent?.narrative?.trim() || null,
  };
}

const SADAQAH_INSIGHT_META: Record<
  string,
  {
    iconFamily: InsightCardData["iconFamily"];
    iconName: string;
    fallbackTitle: string;
  }
> = {
  COMPLETED_IN: {
    iconFamily: "Ionicons",
    iconName: "checkmark-circle-outline",
    fallbackTitle: "COMPLETED IN",
  },
  ACTIVE_DAYS: {
    iconFamily: "Ionicons",
    iconName: "checkmark-circle-outline",
    fallbackTitle: "COMPLETED IN",
  },
  LONGEST_STREAK: {
    iconFamily: "Ionicons",
    iconName: "flash",
    fallbackTitle: "LONGEST STREAK",
  },
  PERSONAL_BEST: {
    iconFamily: "Ionicons",
    iconName: "sparkles",
    fallbackTitle: "PERSONAL BEST",
  },
  BEST_DAY: {
    iconFamily: "Ionicons",
    iconName: "sparkles",
    fallbackTitle: "BEST DAY",
  },
  WEEKLY_AVERAGE: {
    iconFamily: "MaterialCommunityIcons",
    iconName: "scale-balance",
    fallbackTitle: "WEEKLY AVERAGE",
  },
  MONTHLY_AVERAGE: {
    iconFamily: "MaterialCommunityIcons",
    iconName: "scale-balance",
    fallbackTitle: "MONTHLY AVERAGE",
  },
  TIME_SPENT: {
    iconFamily: "Ionicons",
    iconName: "time-outline",
    fallbackTitle: "TIME SPENT",
  },
  GOAL_TRACKED: {
    iconFamily: "Ionicons",
    iconName: "calendar-outline",
    fallbackTitle: "GOAL TRACKED",
  },
};

/** Skeleton keys while achievements (and keyInsights) are still loading. */
const DEFAULT_SADAQAH_INSIGHT_KEYS = [
  "GOAL_TRACKED",
  "COMPLETED_IN",
  "LONGEST_STREAK",
  "BEST_DAY",
  "WEEKLY_AVERAGE",
  "MONTHLY_AVERAGE",
  "TIME_SPENT",
] as const;

function isInsightNoDataValue(value: unknown): boolean {
  if (value == null) return true;
  const raw = String(value).trim();
  if (!raw) return true;
  return raw === "--" || raw === "—" || raw.toLowerCase() === "n/a";
}

function formatInsightDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const minutes = safe % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

function buildSadaqahInsightPlaceholderCards(
  period: PastAchievementPeriod,
  noDataLabel: string,
): InsightCardData[] {
  const keys =
    period === "monthly"
      ? DEFAULT_SADAQAH_INSIGHT_KEYS.filter(
          (key) => key !== "GOAL_TRACKED" && key !== "MONTHLY_AVERAGE",
        )
      : DEFAULT_SADAQAH_INSIGHT_KEYS.filter((key) => key !== "WEEKLY_AVERAGE");

  return keys.map((key) => {
    const meta = SADAQAH_INSIGHT_META[key];
    return {
      iconFamily: meta.iconFamily,
      iconName: meta.iconName,
      title: meta.fallbackTitle,
      value: "--",
      noData: true,
      footerText: noDataLabel,
      footerNeutral: true,
    } satisfies InsightCardData;
  });
}

export function mapSadaqahApiKeyInsightsToCards(
  data: SadaqahGoalAchievementsData | null | undefined,
  options: {
    period: PastAchievementPeriod;
    noDataLabel: string;
    isLoading?: boolean;
  },
): InsightCardData[] {
  const { period, noDataLabel, isLoading = false } = options;
  const insights = data?.keyInsights;
  const forceNoData = Boolean(data?.locked) || isLoading;

  if (!Array.isArray(insights) || insights.length === 0) {
    // Match Quran hours: keep insight row visible with -- placeholders while loading.
    return isLoading
      ? buildSadaqahInsightPlaceholderCards(period, noDataLabel)
      : [];
  }

  return insights
    .filter((insight) => {
      const key = String(insight.key ?? "").toUpperCase();
      if (period === "monthly" && key === "GOAL_TRACKED") return false;
      return true;
    })
    .map((insight) => {
      const key = String(insight.key ?? "").toUpperCase();
      const meta = SADAQAH_INSIGHT_META[key] ?? {
        iconFamily: "Ionicons" as const,
        iconName: "analytics-outline",
        fallbackTitle: key || "INSIGHT",
      };
      const title = insight.label?.trim() || meta.fallbackTitle;
      const unit = insight.unit?.trim() || undefined;
      const previousLabel = insight.previousLabel?.trim() || undefined;
      const direction = String(insight.direction ?? "").toUpperCase();
      const noData = forceNoData || isInsightNoDataValue(insight.value);

      if (noData) {
        return {
          iconFamily: meta.iconFamily,
          iconName: meta.iconName,
          title,
          value: "--",
          noData: true,
          footerText: previousLabel || noDataLabel,
          footerNeutral: true,
        } satisfies InsightCardData;
      }

      const numericValue = toFiniteNumber(insight.value);
      const displayValue =
        key === "TIME_SPENT" &&
        numericValue != null &&
        !String(insight.value).match(/[hm]/i)
          ? formatInsightDuration(numericValue)
          : String(insight.value);

      const card: InsightCardData = {
        iconFamily: meta.iconFamily,
        iconName: meta.iconName,
        title,
        value: displayValue,
        subValue: unit,
      };

      if (direction === "UP" || direction === "DOWN") {
        if (previousLabel) {
          card.trendValue = previousLabel;
          card.trendDirection = direction === "UP" ? "up" : "down";
        }
      } else if (previousLabel) {
        card.footerText = previousLabel;
        card.footerNeutral = true;
      }

      return card;
    });
}

export function shiftSadaqahAchievementsPeriodStart(
  periodStart: string | null | undefined,
  periodEnd: string | null | undefined,
  direction: -1 | 1,
): string | null {
  const start = normalizeDate(periodStart);
  const end = normalizeDate(periodEnd);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(end)
  ) {
    return null;
  }
  const startMs = Date.parse(`${start}T12:00:00`);
  const endMs = Date.parse(`${end}T12:00:00`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  const spanDays = Math.max(
    1,
    Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)) + 1,
  );
  const next = new Date(startMs);
  next.setDate(next.getDate() + direction * spanDays);
  return next.toISOString().slice(0, 10);
}
