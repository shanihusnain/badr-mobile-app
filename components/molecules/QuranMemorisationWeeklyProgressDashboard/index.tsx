import React, { useCallback, useMemo } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { QuranBlueIcon } from "@/assets/icons";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import {
  SinglePrayerWeeklyProgressDashboard,
  type SinglePrayerDayProgress,
} from "@/components/molecules/SinglePrayerWeeklyProgressDashboard";
import type { MemorisationDayProgress } from "@/src/screens/private/goalprogressloggingscreen/quranMemorisationWeeklyData";
import { useDeleteQuranHoursLog } from "@/src/api/mutations/useDeleteQuranHoursLog";
import { ms } from "@/src/utils/responsive";

export type QuranMemorisationWeeklyProgressDashboardProps = {
  weekDays: MemorisationDayProgress[];
  weekRangeLabel?: string;
  weekFraction?: string;
  surahName?: string;
  totalAyahsThisWeek?: number;
  memorizedAyahs?: number;
  totalAyahs?: number;
  remainingAyahs?: number;
  progressPercent?: number;
  completed?: boolean;
  streakDays?: number;
  vsLastWeek?: number | null;
  motivationalQuote?: string;
  selectedDayIndex?: number;
  onDayPress?: (index: number) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  currentWeek?: number;
  totalWeeks?: number;
  loading?: boolean;
  /** Backend type e.g. MEMORIZATION_SURAH — enables long-press delete when set. */
  quranGoalType?: string | null;
  /**
   * Active carousel item (surah / juz / hizb number).
   * Scoped into delete so only this card’s day is cleared.
   */
  itemNumber?: number | null;
  itemType?: "SURAH" | "JUZ" | "HIZB" | string | null;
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

function mapMemorisationDayToSinglePrayerDay(
  day: MemorisationDayProgress,
  formatNumber: (value: number) => string,
  useRangeLabelOnly = false,
): SinglePrayerDayProgress {
  const dateKey = normalizeDayDate(day.date);
  const isToday = dateKey ? dateKey === getLocalTodayString() : !!day.isToday;
  // Same as single-prayer: today with no progress → solid dark ring
  // (`ringInnerSelectedEmpty`), not green and not a future outline.
  const hasProgress = !!day.isLogged && day.ayahsLogged > 0;

  // Surah memorisation dashboards should prefer the backend ayah range label
  // (e.g. "1-4" / "5-15") over the plain total count when it is available.
  // Skip captions like "0/1" when nothing was logged (matches single prayer).
  const ayatLabel = hasProgress
    ? day.countLabel?.trim() ||
      (useRangeLabelOnly ? undefined : formatNumber(day.ayahsLogged))
    : undefined;

  return {
    day: day.day,
    date: dateKey ?? day.date,
    prayersLogged: hasProgress ? day.ayahsLogged : 0,
    isLogged: hasProgress,
    // Memorisation never surfaces BEST DAY — ignore backend flag.
    isBestDay: false,
    isToday,
    isFuture: isToday ? false : !!day.isFuture,
    canDelete: day.canDelete,
    durationLabel: ayatLabel,
  };
}

export function QuranMemorisationWeeklyProgressDashboard({
  weekDays,
  weekRangeLabel = "---",
  weekFraction,
  totalAyahsThisWeek = 0,
  completed = false,
  streakDays = 0,
  vsLastWeek = null,
  motivationalQuote = "",
  selectedDayIndex = 6,
  onDayPress,
  onPrevWeek,
  onNextWeek,
  currentWeek = 1,
  totalWeeks = 4,
  loading = false,
  quranGoalType = null,
  itemNumber = null,
  itemType = null,
}: QuranMemorisationWeeklyProgressDashboardProps) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const { mutateAsync: deleteQuranLog, isPending: isDeletingLog } =
    useDeleteQuranHoursLog();

  const allowLogDeletion = !!quranGoalType;

  const handleDeleteLog = useCallback(
    async (date: string) => {
      if (!quranGoalType) return;
      await deleteQuranLog({
        quranGoalType,
        date,
        itemNumber,
        itemType,
      });
    },
    [deleteQuranLog, itemNumber, itemType, quranGoalType],
  );

  const mappedWeekDays = useMemo(
    () =>
      weekDays.map((day) =>
        mapMemorisationDayToSinglePrayerDay(
          day,
          formatNumber,
          quranGoalType === "MEMORIZATION_SURAH",
        ),
      ),
    [weekDays, formatNumber, quranGoalType],
  );

  const resolvedWeekFraction =
    weekFraction?.replace(/\s+/g, "") || `${currentWeek}/${totalWeeks}`;

  return (
    <SinglePrayerWeeklyProgressDashboard
      weekDays={mappedWeekDays}
      weekRangeLabel={weekRangeLabel}
      weekFraction={resolvedWeekFraction}
      streakDays={streakDays}
      vsLastWeek={vsLastWeek}
      motivationalQuote={motivationalQuote}
      selectedDayIndex={selectedDayIndex}
      onDayPress={onDayPress}
      onPrevWeek={onPrevWeek}
      onNextWeek={onNextWeek}
      loading={loading}
      isGoalCompleted={completed}
      allowLogDeletion={allowLogDeletion}
      onDeleteLog={allowLogDeletion ? handleDeleteLog : undefined}
      isDeletingLog={isDeletingLog}
      comparisonVariant="quranMemorizations"
      statsRow={
        <View style={styles.statsRow}>
          <QuranBlueIcon size={ms(23)} />
          <Text style={styles.statsText} numberOfLines={1}>
            <Text style={styles.statsCount}>
              {loading ? "---" : formatNumber(totalAyahsThisWeek)}
            </Text>
            {loading ? "" : " " + t("progressLogging.totalAyahsThisWeek")}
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
    fontFamily: fonts.primary.semiBold,
    letterSpacing: 0.12,
  },
});
