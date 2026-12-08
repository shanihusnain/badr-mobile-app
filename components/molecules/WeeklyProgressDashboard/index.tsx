import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Pressable,
} from "react-native";
import moment from "moment-hijri";
import { Colors } from "@/constants/theme";
import { PrayerStatus } from "@/components/molecules/PrayerProgressTrackerRing";
import { useTranslation } from "react-i18next";
import { BinIcon, PrayerMatIcon } from "@/assets/icons";
import { fonts } from "@/assets/fonts";
import { WeeklyProgressStatsFooterSection } from "@/components/molecules/PrayerWeeklyProgressFooter/WeeklyProgressStatsFooterSection";
import { PrayerWeeklyProgressHeader } from "@/components/molecules/SinglePrayerWeeklyProgressDashboard/PrayerWeeklyProgressHeader";
import { useDeletePrayerLog } from "@/src/api/mutations/useDeletePrayerLog";
import { useOptionalPrayerGoalFrameContext } from "@/src/screens/private/goalprogressloggingscreen/prayerGoalFrameContext";
import { TopSpace } from "@/components/atoms/TopSpace";
import { PrayerWeeklyDashboardBody } from "@/components/molecules/PrayerWeeklyDashboardBody";
import { ms } from "@/src/utils/responsive";

// Layout spacing matches SinglePrayerWeeklyProgressDashboard.
// Arc rings need a larger size than the solid 24px single-prayer circles.
const TOTAL_HORIZONTAL_PADDING = ms(24);
const FIVE_DAILY_RING_SCALE = 0.75;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DayProgress {
  /** Short day label: Sun, Mon … Sat */
  day: string;
  /** YYYY-MM-DD — used for delete log */
  date?: string;
  /** Five prayer statuses for the day */
  statuses: PrayerStatus[];
  /**
   * True when the user has logged at least one slot (not auto-qadha alone).
   * Used to gate long-press delete.
   */
  hasUserLog?: boolean;
  /** True when all 5 prayers are in menstruation cycle */
  isMenstruating?: boolean;
  isToday?: boolean;
  isFuture?: boolean;
}

function isFutureDayProgress(day: DayProgress): boolean {
  if (day.isToday) return false;
  if (day.isFuture) return true;
  if (!day.date) return false;
  const date = moment(day.date, "YYYY-MM-DD");
  return date.isValid() && date.isAfter(moment(), "day");
}

/** Delete only when the user has logged (auto-qadha alone does not count). */
function dayAllowsDelete(day: DayProgress): boolean {
  if (typeof day.hasUserLog === "boolean") return day.hasUserLog;
  // Fallback without frame flag: on-time / congregation only (not missed/auto-qadha).
  return day.statuses.some(
    (status) => status === "onTime" || status === "congregation",
  );
}

export interface WeeklyProgressDashboardProps {
  /** Data for each day of the currently-visible week (7 items) */
  weekDays?: DayProgress[];
  /** e.g. "Nov 29 — Dec 5" */
  weekRangeLabel?: string;
  /** e.g. "1/4" */
  weekFraction?: string;
  /** Total on-time prayers this week */
  onTimePrayersCount?: number;
  /** Streak count in days */
  streakDays?: number;
  /**
   * On-time prayer delta vs the previous week.
   * `null` / omitted on week 1 (no comparison slot). Present from week 2 onward.
   */
  vsLastWeek?: number | null;
  /** Motivational quote shown at the bottom */
  motivationalQuote?: string;
  /** Index (0-6) of the currently highlighted/selected day */
  selectedDayIndex?: number;
  /** Called when user taps a day */
  onDayPress?: (index: number) => void;
  /** Called when user navigates to prev week */
  onPrevWeek?: () => void;
  /** Called when user navigates to next week */
  onNextWeek?: () => void;
  /**
   * Render prop: receives day data + size so the parent can inject
   * <PrayerProgressTrackerRing /> without coupling this component to it.
   */
  renderRing: (day: DayProgress, size: number) => React.ReactNode;
  /** Show "---" placeholders until the prayer-goal frame API responds. */
  loading?: boolean;
}

// ─── Dummy data (used when no props are supplied) ─────────────────────────────

const DUMMY_WEEK: DayProgress[] = [
  {
    day: "Sun",
    statuses: ["onTime", "onTime", "congregation", "missed", "none"],
  },
  {
    day: "Mon",
    statuses: ["onTime", "congregation", "onTime", "onTime", "none"],
  },
  {
    day: "Tue",
    statuses: ["missed", "onTime", "onTime", "congregation", "missed"],
  },
  { day: "Wed", statuses: ["onTime", "onTime", "onTime", "onTime", "onTime"] },
  {
    day: "Thu",
    statuses: ["congregation", "onTime", "missed", "onTime", "none"],
  },
  {
    day: "Fri",
    statuses: ["onTime", "congregation", "congregation", "onTime", "onTime"],
  },
  { day: "Sat", statuses: ["none", "none", "none", "none", "none"] },
];

const DAY_TRANSLATION_KEYS: Record<string, string> = {
  Sun: "homeScreen.weeklyProgress_daySun",
  Mon: "homeScreen.weeklyProgress_dayMon",
  Tue: "homeScreen.weeklyProgress_dayTue",
  Wed: "homeScreen.weeklyProgress_dayWed",
  Thu: "homeScreen.weeklyProgress_dayThu",
  Fri: "homeScreen.weeklyProgress_dayFri",
  Sat: "homeScreen.weeklyProgress_daySat",
};

export const WeeklyProgressDashboard: React.FC<
  WeeklyProgressDashboardProps
> = ({
  weekDays = DUMMY_WEEK,
  weekRangeLabel = "Nov 29 — Dec 5",
  weekFraction = "1/4",
  onTimePrayersCount = 30,
  streakDays = 5,
  vsLastWeek = null,
  motivationalQuote = "",
  selectedDayIndex,
  onDayPress,
  onPrevWeek,
  onNextWeek,
  renderRing,
  loading = false,
}) => {
  const { width: screenWidth } = useWindowDimensions();
  const { t } = useTranslation();
  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const { mutate: deletePrayerLog, isPending: isDeletingLog } =
    useDeletePrayerLog();
  const [selectForDeletion, setSelectForDeletion] = useState("");
  const displayWeekDays = weekDays;

  const availableWidth = screenWidth - TOTAL_HORIZONTAL_PADDING;
  const ringSize = Math.floor((availableWidth / 7) * FIVE_DAILY_RING_SCALE);

  const todayIndex = new Date().getDay();
  const [internalSelected, setInternalSelected] = useState(todayIndex);

  return (
    <View style={styles.card}>
      <PrayerWeeklyProgressHeader
        weekFraction={weekFraction}
        weekRangeLabel={weekRangeLabel}
        loading={loading}
        onPrevWeek={onPrevWeek}
        onNextWeek={onNextWeek}
      />

      <PrayerWeeklyDashboardBody loading={loading}>
        {!loading ? (
          <>
            <View style={styles.daysRow}>
              {displayWeekDays.map((day, idx) => {
                const isSelected = day.isToday === true;
                const isFuture = isFutureDayProgress(day);
                const canDelete = dayAllowsDelete(day);
                const isMarkedForDeletion =
                  canDelete && !!day.date && selectForDeletion === day.date;
                const ringDay: DayProgress = { ...day, isFuture };

                return (
                  <TouchableOpacity
                    key={`${day.day}-${idx}`}
                    style={[
                      styles.dayColumn,
                      isMarkedForDeletion ? { zIndex: 2 } : null,
                      isMarkedForDeletion && styles.dayColumnMarkedForDeletion,
                    ]}
                    onLongPress={() => {
                      if (loading || isFuture || !day.date || !canDelete)
                        return;
                      setSelectForDeletion((prev) =>
                        prev === day.date ? "" : (day.date ?? ""),
                      );
                    }}
                    onPress={() => {
                      if (loading || isFuture) return;
                      if (selectForDeletion) {
                        setSelectForDeletion("");
                        return;
                      }
                      setInternalSelected(idx);
                      onDayPress?.(idx);
                    }}
                    activeOpacity={loading || isFuture ? 1 : 0.75}
                    disabled={loading || isFuture}
                  >
                    <View
                      style={[
                        styles.dayItemWrapper,
                        isSelected &&
                          !isMarkedForDeletion &&
                          styles.dayItemSelected,
                        isFuture && styles.dayItemFutureBlur,
                      ]}
                    >
                      <View
                        style={[
                          styles.ringWrapper,
                          { width: ringSize, height: ringSize },
                        ]}
                      >
                        {renderRing(ringDay, ringSize)}
                      </View>
                      {/* Figma: 16 from the ring to the day name. */}
                      <TopSpace top={ms(16)} />
                      <Text
                        style={[
                          styles.dayLabel,
                          {
                            color: isSelected
                              ? Colors.light.white
                              : Colors.light.subtext,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {t(
                          (DAY_TRANSLATION_KEYS[day.day] ??
                            "homeScreen.weeklyProgress_daySun") as any,
                        )}
                      </Text>
                      <View style={styles.durationSlot} />
                    </View>
                    {isMarkedForDeletion ? (
                      <Pressable
                        style={styles.deleteButton}
                        disabled={
                          isDeletingLog ||
                          (!prayerFrame?.openDeletePrayerLogOptions &&
                            !prayerFrame?.frame?.prayerType)
                        }
                        onPress={() => {
                          if (!day.date) return;
                          if (prayerFrame?.openDeletePrayerLogOptions) {
                            prayerFrame.openDeletePrayerLogOptions(day.date);
                            setSelectForDeletion("");
                            return;
                          }
                          const prayerType = prayerFrame?.frame?.prayerType;
                          if (!prayerType || isDeletingLog) return;
                          deletePrayerLog(
                            { prayerType, date: day.date },
                            {
                              onSuccess: () => {
                                setSelectForDeletion("");
                              },
                            },
                          );
                        }}
                      >
                        <BinIcon />
                      </Pressable>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <WeeklyProgressStatsFooterSection
              vsLastWeek={vsLastWeek}
              statsRow={
                <View style={styles.statsRow}>
                  <PrayerMatIcon />
                  <Text style={styles.statsText} numberOfLines={1}>
                    <Text style={styles.statsCount}>{onTimePrayersCount}</Text>
                    {onTimePrayersCount === 1
                      ? ` ${t("homeScreen.weeklyProgress_onTimePrayers_one")}`
                      : ` ${t("homeScreen.weeklyProgress_onTimePrayers")}`}
                  </Text>
                </View>
              }
              footerProps={{
                loading: false,
                streakDays,
                motivationalQuote,
                comparisonVariant: "onTime",
                streakVariant: "default",
              }}
            />
          </>
        ) : null}
      </PrayerWeeklyDashboardBody>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: ms(14),
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: ms(8),
    paddingVertical: ms(16),
    gap: ms(4),
    width: "100%",
    alignSelf: "stretch",
  },
  daysRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    overflow: "visible",
    paddingTop: ms(17),
  },
  dayColumn: {
    flex: 1,
    alignItems: "center",
    overflow: "visible",
  },
  dayColumnMarkedForDeletion: {
    borderWidth: 1,
    borderColor: Colors.light.red,
    borderRadius: ms(6),
    backgroundColor: Colors.light.dullRed,
  },
  deleteButton: {
    height: ms(20),
    width: ms(24),
    backgroundColor: Colors.light.red,
    borderRadius: ms(5),
    zIndex: 1000,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    bottom: ms(-10),
  },
  // Figma "Today" day component (same in Prayer + Quran files): 50×93,
  // padding 6/2, content top-aligned. minHeight so the larger five-daily ring
  // never clips.
  dayItemWrapper: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: ms(2),
    paddingTop: ms(6),
    paddingBottom: ms(6),
    minHeight: ms(93),
    borderRadius: ms(6),
    width: "100%",
    overflow: "visible",
  },
  dayItemSelected: {
    backgroundColor: Colors.light.dayProgressCardBg,
    borderRadius: ms(6),
  },
  dayItemFutureBlur: {
    opacity: 0.45,
  },
  ringWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  // Figma: SF Pro Bold 11 day name.
  dayLabel: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    lineHeight: ms(13),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
  },
  // Figma keeps an invisible one-line caption here (opacity 0) so the box
  // height matches goals that show a caption.
  durationSlot: {
    height: ms(13),
    justifyContent: "flex-start",
    alignItems: "center",
    width: "100%",
    marginTop: ms(4),
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: ms(8),
    flexWrap: "nowrap",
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
