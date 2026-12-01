import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { BinIcon, PrayerMatIcon } from "@/assets/icons";
import { WeeklyProgressStatsFooterSection } from "@/components/molecules/PrayerWeeklyProgressFooter/WeeklyProgressStatsFooterSection";
import { useDeletePrayerLog } from "@/src/api/mutations/useDeletePrayerLog";
import { useOptionalPrayerGoalFrameContext } from "@/src/screens/private/goalprogressloggingscreen/prayerGoalFrameContext";
import { PrayerWeeklyProgressHeader } from "./PrayerWeeklyProgressHeader";
import { SinglePrayerDayRing } from "./SinglePrayerDayRing";
import {
  CARD_HORIZONTAL_PADDING,
  RING_SIZE_MAX,
  WRAPPER_WIDTH_RATIO,
  type SinglePrayerWeeklyProgressDashboardProps,
} from "./types";

import { TopSpace } from "@/components/atoms/TopSpace";
import { PrayerWeeklyDashboardBody } from "@/components/molecules/PrayerWeeklyDashboardBody";
import { ms } from "@/src/utils/responsive";

/** Keep short ayah ranges inline; only split long ranges for narrow day columns. */
function formatDayDurationLabel(label: string): string {
  const match = label.trim().match(/^(\d+)\s*[-–—]\s*(\d+)$/);
  if (!match) return label;

  const start = Number(match[1]);
  const end = Number(match[2]);
  const rangeText = `${start}-${end}`;
  const inlineThreshold = match[1].length + match[2].length;

  if (inlineThreshold > 4) {
    return `${start}-\n${end}`;
  }

  return rangeText;
}

/** `$10`, `USD 10`, `AED 5.5` — money captions under day rings. */
function isCurrencyDurationLabel(label: string): boolean {
  const trimmed = label.trim();
  return /^\$\s*\d/.test(trimmed) || /^[A-Z]{3}\s+\d/.test(trimmed);
}

export type {
  SinglePrayerDayProgress,
  SinglePrayerDayRingRenderArgs,
  SinglePrayerWeeklyProgressDashboardProps,
} from "./types";

export function SinglePrayerWeeklyProgressDashboard({
  weekDays,
  weekRangeLabel = "Nov 29 — Dec 5",
  weekFraction = "1/4",
  totalPrayersThisWeek = 0,
  streakDays = 0,
  streakLabelText = null,
  vsLastWeek = null,
  vsLastWeekDisplay = null,
  motivationalQuote = "",
  defaultMotivationalQuote = "",
  selectedDayIndex = 6,
  onDayPress,
  onPrevWeek,
  onNextWeek,
  loading = false,
  isGoalCompleted = false,
  statsRow,
  renderDayRing,
  allowLogDeletion = true,
  onDeleteLog,
  isDeletingLog: isDeletingLogProp,
  comparisonVariant = "prayers",
  greenActivityCaptions = false,
  boldStatDigitsOnly = false,
  activityCaptionsMatchDayLabel = false,
  recitationCountFontSize = 9,
  compactWeekOneQuote = false,
  showTodayChip = true,
}: SinglePrayerWeeklyProgressDashboardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const { mutate: deletePrayerLog, isPending: isDeletingPrayerLog } =
    useDeletePrayerLog();
  const isDeletingLog = isDeletingLogProp ?? isDeletingPrayerLog;
  const [selectForDeletion, setSelectForDeletion] = useState("");
  const displayWeekDays = weekDays;
  const [activeDayIndex, setActiveDayIndex] = useState(selectedDayIndex);

  useEffect(() => {
    setActiveDayIndex(selectedDayIndex);
  }, [selectedDayIndex]);

  const availableWidth =
    screenWidth * WRAPPER_WIDTH_RATIO - CARD_HORIZONTAL_PADDING;
  const ringSize = Math.min(
    RING_SIZE_MAX,
    Math.floor((availableWidth / 7) * 0.62),
  );

  return (
    <Pressable
      style={styles.card}
      onPress={() => {
        if (selectForDeletion) setSelectForDeletion("");
      }}
    >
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
              {displayWeekDays.map((day, index) => {
                const isSelected = day?.isToday === true;
                const hasLog = day.prayersLogged > 0 || !!day.isLogged;
                const isFuture = !!day.isFuture;
                const isMenstruation = !!day.isMenstruation;
                // Past empty days stay filled grey; only remaining (future) days
                // become dim outlines once the goal is already completed.
                const showEmptyOutline =
                  !loading &&
                  isGoalCompleted &&
                  !hasLog &&
                  !isMenstruation &&
                  isFuture;
                const isInactiveOutline = isFuture || showEmptyOutline;
                const isMarkedForDeletion =
                  !!day.date && selectForDeletion === day.date;
                const isBestDayVisible =
                  !!day.isBestDay && !isInactiveOutline && !loading;
                const isRatioCountLabel =
                  comparisonVariant === "quranRecitations" &&
                  typeof day.durationLabel === "string" &&
                  day.durationLabel.includes("/");
                const isCurrencyLabel =
                  typeof day.durationLabel === "string" &&
                  isCurrencyDurationLabel(day.durationLabel);
                const durationDisplay =
                  day.durationLabel == null
                    ? null
                    : isBestDayVisible
                      ? day.durationLabel
                      : formatDayDurationLabel(day.durationLabel);
                // Best-day label is clipped/scaled to the column; deletion chrome
                // stays on the inner wrapper for best day, column for other days.
                const showColumnDeletion =
                  isMarkedForDeletion && !isBestDayVisible;
                const showWrapperDeletion =
                  isMarkedForDeletion && isBestDayVisible;

                const deleteButton = isMarkedForDeletion ? (
                  <Pressable
                    style={styles.deleteButton}
                    disabled={
                      isDeletingLog ||
                      (!onDeleteLog && !prayerFrame?.frame?.prayerType)
                    }
                    onPress={(event) => {
                      event.stopPropagation();
                      if (!day.date || isDeletingLog) return;

                      if (onDeleteLog) {
                        void (async () => {
                          try {
                            await Promise.resolve(onDeleteLog(day.date!));
                            setSelectForDeletion("");
                          } catch {
                            // Keep delete chrome open on failure so user can retry.
                          }
                        })();
                        return;
                      }

                      const prayerType = prayerFrame?.frame?.prayerType;
                      if (!prayerType) return;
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
                    {isDeletingLog ? (
                      <ActivityIndicator
                        size="small"
                        color={Colors.light.white}
                        style={styles.deleteLoading}
                      />
                    ) : (
                      <BinIcon />
                    )}
                  </Pressable>
                ) : null;

                return (
                  <TouchableOpacity
                    key={`${day.day}-${index}`}
                    style={[
                      styles.dayColumn,
                      (isBestDayVisible || isMarkedForDeletion) && {
                        zIndex: 2,
                      },
                      showColumnDeletion && styles.dayColumnMarkedForDeletion,
                    ]}
                    onLongPress={() => {
                      console.log("onLongPress", day.date);
                      if (!allowLogDeletion || loading || isFuture || !day.date)
                        return;
                      if (day.canDelete === false) return;

                      if (day.prayersLogged > 0 || !!day.isLogged) {
                        setSelectForDeletion((prev) =>
                          prev === day.date ? "" : (day.date ?? ""),
                        );
                      }
                    }}
                    onPress={() => {
                      if (loading || isFuture) return;
                      if (selectForDeletion) {
                        setSelectForDeletion("");
                        return;
                      }
                      setActiveDayIndex(index);
                      onDayPress?.(index);
                    }}
                    activeOpacity={loading || isFuture ? 1 : 0.75}
                    disabled={loading || isFuture}
                  >
                    <View
                      style={[
                        styles.dayItemWrapper,
                        showTodayChip &&
                          isSelected &&
                          !isMarkedForDeletion &&
                          styles.dayItemSelected,
                        showTodayChip &&
                        isSelected &&
                        !isMarkedForDeletion &&
                        day.todayChipBorderColor
                          ? {
                              borderWidth: 1.5,
                              borderColor: day.todayChipBorderColor,
                            }
                          : null,
                        isBestDayVisible && styles.dayItemBestDay,
                        showWrapperDeletion && styles.deletingBestDay,
                      ]}
                    >
                      {renderDayRing ? (
                        renderDayRing({
                          day,
                          index,
                          size: ringSize,
                          isSelected,
                          hasLog,
                          isFuture,
                          isMenstruation,
                          showEmptyOutline,
                        })
                      ) : (
                        <SinglePrayerDayRing
                          size={ringSize}
                          hasLog={hasLog}
                          isBestDay={!!day.isBestDay}
                          isSelected={isSelected}
                          isFuture={isFuture}
                          isMenstruation={isMenstruation}
                          showEmptyOutline={showEmptyOutline}
                        />
                      )}
                      {/* Slightly less gap on best day so label aligns with other days */}
                      <TopSpace top={isBestDayVisible ? 6.5 : 10} />
                      <Text
                        style={[
                          isBestDayVisible
                            ? styles.bestDayLabel
                            : styles.dayLabel,
                          {
                            color: loading
                              ? Colors.light.subtext
                              : showEmptyOutline
                                ? "rgba(255, 255, 255, 0.12)"
                                : isFuture
                                  ? "rgba(255, 255, 255, 0.45)"
                                  : isBestDayVisible
                                    ? Colors.light.green
                                    : isSelected
                                      ? Colors.light.white
                                      : Colors.light.subtext,
                          },
                        ]}
                        {...(isBestDayVisible
                          ? {
                              numberOfLines: 1 as const,
                              adjustsFontSizeToFit: true,
                              minimumFontScale: 0.8,
                            }
                          : {
                              numberOfLines: 1 as const,
                              adjustsFontSizeToFit: true,
                              minimumFontScale: 0.9,
                            })}
                      >
                        {loading
                          ? "---"
                          : isBestDayVisible
                            ? "BEST DAY!"
                            : day.day}
                      </Text>

                      <View style={styles.durationSlot}>
                        <Text
                          style={[
                            {
                              color: loading
                                ? Colors.light.grey
                                : isInactiveOutline
                                  ? "transparent"
                                  : isBestDayVisible
                                    ? Colors.light.green
                                    : activityCaptionsMatchDayLabel
                                      ? isSelected
                                        ? Colors.light.white
                                        : Colors.light.subtext
                                      : greenActivityCaptions && hasLog
                                        ? isSelected
                                          ? Colors.light.white
                                          : Colors.light.dashboardAmountMuted
                                        : isSelected
                                          ? Colors.light.white
                                          : Colors.light.grey,
                              ...(isCurrencyLabel
                                ? {}
                                : {
                                    fontFamily: isSelected
                                      ? fonts.primary.bold
                                      : fonts.primary.medium,
                                    fontWeight: isSelected ? "700" : "500",
                                  }),
                            },
                            styles.durationText,
                            // Currency: same type metrics as BEST DAY! (not color).
                            isCurrencyLabel && styles.currencyDurationText,
                            isRatioCountLabel && {
                              fontSize: recitationCountFontSize,
                              lineHeight: recitationCountFontSize + 1,
                              fontFamily: fonts.primary.semiBold,
                              fontWeight: "600",
                            },
                          ]}
                          numberOfLines={isCurrencyLabel ? 1 : 2}
                          {...(isCurrencyLabel
                            ? {
                                adjustsFontSizeToFit: true,
                                minimumFontScale: 0.8,
                              }
                            : {})}
                        >
                          {loading
                            ? "---"
                            : isInactiveOutline
                              ? ""
                              : durationDisplay != null
                                ? durationDisplay
                                : day.prayersLogged > 0
                                  ? day.prayersLogged.toString()
                                  : ""}
                        </Text>
                      </View>
                      {/* Keep trash centered on the chrome box (84% / 118% wrapper). */}
                      {showWrapperDeletion ? deleteButton : null}
                    </View>
                    {showColumnDeletion ? deleteButton : null}
                  </TouchableOpacity>
                );
              })}
            </View>

            <WeeklyProgressStatsFooterSection
              vsLastWeek={vsLastWeek}
              vsLastWeekDisplay={vsLastWeekDisplay}
              statsRow={
                statsRow ?? (
                  <View style={styles.statsRow}>
                    <PrayerMatIcon />
                    <Text style={styles.statsText} numberOfLines={1}>
                      <Text style={styles.statsCount}>
                        {loading ? "---" : totalPrayersThisWeek}
                      </Text>
                      {loading
                        ? ""
                        : totalPrayersThisWeek === 1
                          ? " total prayer this week"
                          : " total prayers this week"}
                    </Text>
                  </View>
                )
              }
              footerProps={{
                loading: false,
                streakDays,
                streakLabelText,
                motivationalQuote,
                defaultMotivationalQuote,
                comparisonVariant,
                compactWeekOneQuote,
                boldStatDigitsOnly,
              }}
            />
          </>
        ) : null}
      </PrayerWeeklyDashboardBody>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: ms(14),
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: ms(4),
    paddingVertical: ms(16),
    // Keep day→stats gap tight; daysRow paddingBottom reserves delete bin space.
    gap: ms(4),
    zIndex: 150,
  },
  daysRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    overflow: "visible",
    // Always reserve space for the delete bin so long-press doesn't push stats down.
    paddingBottom: ms(1),
    paddingTop: ms(24),
    paddingHorizontal: ms(4),
  },
  dayColumn: {
    flex: 1,
    alignItems: "center",
    overflow: "visible",
    // Match deletion chrome border width so toggling red doesn't grow the column.
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: ms(6),
    paddingBottom: ms(4),
  },
  dayColumnMarkedForDeletion: {
    borderColor: Colors.light.red,
    backgroundColor: Colors.light.dullRed,
    zIndex: 99999,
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
    // Sit in the reserved daysRow padding — never extend layout further.
    bottom: ms(-10),
  },
  deleteLoading: {
    transform: [{ scale: 0.65 }],
  },
  dayItemWrapper: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: ms(4),
    paddingTop: ms(3),
    // Shorter selected grey chrome under multi-line captions (C2 / j26-30).
    paddingBottom: ms(8),
    borderRadius: ms(8),
    width: "100%",
    overflow: "visible",
  },
  dayItemSelected: {
    backgroundColor: Colors.light.dayProgressCardBg,
    borderRadius: ms(6),
  },
  dayItemBestDay: {
    width: "118%",
    paddingTop: ms(3),
    paddingBottom: ms(8),
    // Reserve border box so delete chrome doesn't reflow / shrink the label.
    borderWidth: 1,
    borderColor: "transparent",
  },
  deletingBestDay: {
    borderColor: Colors.light.red,
    borderRadius: ms(6),
    backgroundColor: Colors.light.dullRed,
    zIndex: 99999,
  },
  bestDayLabel: {
    color: Colors.light.green,
    fontSize: ms(11.5),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
    marginTop: ms(5.5),
    letterSpacing: -0.3,
    width: "100%",
  },
  dayLabel: {
    color: Colors.light.subtext,
    fontSize: ms(10.5),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
    marginTop: ms(2),
    textAlign: "center",
  },
  durationSlot: {
    minHeight: ms(18),
    height: ms(28),
    justifyContent: "flex-start",
    alignItems: "center",
    width: "100%",
    marginTop: ms(6),
  },
  durationText: {
    fontSize: ms(11),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
    lineHeight: ms(11),
  },
  /** Match `bestDayLabel` font metrics for money captions (`AED 10`, `$5`). */
  currencyDurationText: {
    fontSize: ms(10),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    letterSpacing: -0.3,
    lineHeight: ms(13),
    textAlign: "center",
    width: "100%",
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
