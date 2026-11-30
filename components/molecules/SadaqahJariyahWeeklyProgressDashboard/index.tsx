import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { DashBoardHandHeartIcon } from "@/assets/icons/DashBoardHandHeartIcon";
import {
  SinglePrayerWeeklyProgressDashboard,
  type SinglePrayerDayProgress,
  type SinglePrayerDayRingRenderArgs,
} from "@/components/molecules/SinglePrayerWeeklyProgressDashboard";
import { useDeleteSadaqahLog } from "@/src/api/mutations/useDeleteSadaqahLog";
import type { SadaqahJariyahCategoryId } from "@/src/screens/private/goalprogressloggingscreen/sadaqahJariyahCategories";
import { SadaqahJariyahDayRing } from "./SadaqahJariyahDayRing";
import { ms } from "@/src/utils/responsive";

export type SadaqahJariyahDayProgress = {
  day: string;
  /** YYYY-MM-DD — required for delete API. */
  date?: string;
  category: SadaqahJariyahCategoryId | null;
  /** Dollar amount donated on this day */
  amount: number;
  isBestDay?: boolean;
  isToday?: boolean;
  isFuture?: boolean;
  /**
   * Blur day: days after the user achieves 100% of their goal.
   */
  isBlurDay?: boolean;
  canDelete?: boolean;
};

export type SadaqahJariyahWeeklyProgressDashboardProps = {
  weekDays: SadaqahJariyahDayProgress[];
  weekRangeLabel?: string;
  weekFraction?: string;
  totalThisWeek?: number;
  streakDays?: number;
  /** `null` on week 1 / no comparison. */
  vsLastWeek?: number | null;
  vsLastWeekDisplay?: string | null;
  motivationalQuote?: string;
  selectedDayIndex?: number;
  onDayPress?: (index: number) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  /** Frame / week-fetch loading — match Missed Zakat placeholders. */
  loading?: boolean;
  /** Bump parent refresh after a successful delete. */
  onDeleted?: () => void;
  allowLogDeletion?: boolean;
  sadaqahType?: string;
  /** ISO currency code from the goal frame (`USD`, `SAR`, …). */
  currencyCode?: string;
};

function getLocalTodayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function normalizeDayDate(value?: string): string | null {
  if (!value) return null;
  const slice = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(slice) ? slice : null;
}

function formatDayAmount(value: number, currencyCode: string): string {
  const currency = String(currencyCode || "USD")
    .trim()
    .toUpperCase();
  if (currency === "USD") return `$${value}`;
  return `${currency} ${value}`;
}

function ensureSingleBestDay(
  days: SadaqahJariyahDayProgress[],
): SadaqahJariyahDayProgress[] {
  const flaggedIndexes = days
    .map((day, index) =>
      day.amount > 0 && day.category !== null && day.isBestDay ? index : -1,
    )
    .filter((index) => index >= 0);

  if (flaggedIndexes.length <= 1) return days;

  const winner = flaggedIndexes[flaggedIndexes.length - 1];
  return days.map((day, index) => ({
    ...day,
    isBestDay: index === winner,
  }));
}

function mapJariyahDayToSinglePrayerDay(
  day: SadaqahJariyahDayProgress,
  currencyCode: string,
): SinglePrayerDayProgress {
  const hasLog = day.amount > 0 && day.category !== null;
  const dateKey = normalizeDayDate(day.date);
  const isToday = dateKey ? dateKey === getLocalTodayString() : !!day.isToday;

  return {
    day: day.day,
    date: dateKey ?? day.date,
    prayersLogged: hasLog ? Math.max(1, day.amount) : 0,
    isLogged: hasLog,
    isBestDay: !!day.isBestDay && hasLog,
    isToday,
    // Blur / post-completion days stay non-interactive like future days.
    isFuture: isToday ? false : !!day.isFuture || !!day.isBlurDay,
    canDelete: day.canDelete,
    durationLabel: hasLog
      ? formatDayAmount(day.amount, currencyCode)
      : undefined,
  };
}

export function SadaqahJariyahWeeklyProgressDashboard({
  weekDays,
  weekRangeLabel = "Nov 29 — Dec 5",
  weekFraction = "1/4",
  totalThisWeek = 420,
  streakDays = 7,
  vsLastWeek = null,
  vsLastWeekDisplay = null,
  motivationalQuote = "Masha'Allah, supporting Quran learning illuminates hearts—keep it up!",
  selectedDayIndex = 6,
  onDayPress,
  onPrevWeek,
  onNextWeek,
  loading = false,
  onDeleted,
  allowLogDeletion = true,
  sadaqahType = "SADAQAH_JARIYAH",
  currencyCode = "USD",
}: SadaqahJariyahWeeklyProgressDashboardProps) {
  const { mutateAsync: deleteSadaqahLog, isPending: isDeletingLog } =
    useDeleteSadaqahLog();

  const currency = String(currencyCode || "USD")
    .trim()
    .toUpperCase();

  const normalizedWeekDays = useMemo(
    () => ensureSingleBestDay(weekDays),
    [weekDays],
  );

  const mappedWeekDays = useMemo(
    () =>
      normalizedWeekDays.map((day) =>
        mapJariyahDayToSinglePrayerDay(day, currency),
      ),
    [normalizedWeekDays, currency],
  );

  const isGoalCompleted = useMemo(
    () => normalizedWeekDays.some((day) => day.isBlurDay),
    [normalizedWeekDays],
  );

  const handleDeleteLog = useCallback(
    async (date: string) => {
      await deleteSadaqahLog({ sadaqahType, logDate: date });
      onDeleted?.();
    },
    [deleteSadaqahLog, onDeleted, sadaqahType],
  );

  const renderDayRing = useCallback(
    (args: SinglePrayerDayRingRenderArgs) => {
      const jariyahDay = normalizedWeekDays[args.index];
      if (!jariyahDay) return null;

      const hasLog = jariyahDay.amount > 0 && jariyahDay.category !== null;

      return (
        <SadaqahJariyahDayRing
          size={args.size}
          category={jariyahDay.category}
          hasLog={hasLog}
          isBestDay={Boolean(jariyahDay.isBestDay && hasLog)}
          isToday={Boolean(args.day.isToday)}
          isFuture={Boolean(jariyahDay.isFuture)}
          isBlurDay={Boolean(jariyahDay.isBlurDay)}
          showEmptyOutline={args.showEmptyOutline}
        />
      );
    },
    [normalizedWeekDays],
  );

  return (
    <SinglePrayerWeeklyProgressDashboard
      weekDays={mappedWeekDays}
      weekRangeLabel={weekRangeLabel}
      weekFraction={weekFraction}
      streakDays={streakDays}
      vsLastWeek={vsLastWeek}
      vsLastWeekDisplay={vsLastWeekDisplay}
      comparisonVariant="hours"
      motivationalQuote={loading ? "---" : motivationalQuote}
      selectedDayIndex={selectedDayIndex}
      onDayPress={onDayPress}
      onPrevWeek={onPrevWeek}
      onNextWeek={onNextWeek}
      loading={loading}
      isGoalCompleted={isGoalCompleted}
      allowLogDeletion={allowLogDeletion}
      onDeleteLog={allowLogDeletion ? handleDeleteLog : undefined}
      isDeletingLog={isDeletingLog}
      renderDayRing={renderDayRing}
      showTodayChip
      greenActivityCaptions
      statsRow={
        <View style={styles.statsRow}>
          <DashBoardHandHeartIcon size={ms(24)} color={Colors.light.lightblue} />
          <Text style={styles.statsText} numberOfLines={1}>
            {loading ? (
              "---"
            ) : (
              <>
                <Text style={styles.statsCount}>
                  {formatDayAmount(totalThisWeek, currency)}
                </Text>
                {" spent in total this week"}
              </>
            )}
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: ms(8),
    flexWrap: "nowrap",
    paddingLeft: ms(7),
  },
  statsText: {
    color: Colors.light.white,
    fontSize: ms(13),
    fontFamily: fonts.primary.medium,
    flexShrink: 1,
    fontWeight: "500",
    letterSpacing: 0.1,
  },
  statsCount: {
    color: Colors.light.white,
    fontWeight: "600",
    fontSize: ms(20),
    fontFamily: fonts.primary.bold,
    letterSpacing: 0.12,
  },
});
