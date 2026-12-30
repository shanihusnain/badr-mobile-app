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
import {
  BinIcon,
  PrayerMatIcon,
  QiyamAfterIshaIcon,
  QiyamFemaleBothIshaAndTahajudIcon,
  QiyamFemaleUserIcon,
  QiyamMaleBothIshaAndTahajudIcon,
  QiyamMaleUserIcon,
} from "@/assets/icons";
import { TopSpace } from "@/components/atoms/TopSpace";
import { WeeklyProgressStatsFooterSection } from "@/components/molecules/PrayerWeeklyProgressFooter/WeeklyProgressStatsFooterSection";
import { PrayerWeeklyProgressHeader } from "@/components/molecules/SinglePrayerWeeklyProgressDashboard/PrayerWeeklyProgressHeader";
import {
  CARD_HORIZONTAL_PADDING,
  RING_SIZE_MAX,
  WRAPPER_WIDTH_RATIO,
} from "@/components/molecules/SinglePrayerWeeklyProgressDashboard/types";
import { useDeletePrayerLog } from "@/src/api/mutations/useDeletePrayerLog";
import { useOptionalPrayerGoalFrameContext } from "@/src/screens/private/goalprogressloggingscreen/prayerGoalFrameContext";
import { PrayerWeeklyDashboardBody } from "@/components/molecules/PrayerWeeklyDashboardBody";
import { ms } from "@/src/utils/responsive";

export type QiyamDayProgress = {
  day: string;
  isLogged?: boolean;
  prayersLogged: number;
  isBestDay?: boolean;
  isMenstruation?: boolean;
  isFuture?: boolean;
  isToday?: boolean;
  date?: string;
  isMissedStrict?: boolean;
  isMissedFlexible?: boolean;
  loggedTime?: "after-isha" | "before-fajr" | "both";
  gender?: "male" | "female";
  isWitrPending?: boolean;
};

export type QiyamWeeklyProgressDashboardProps = {
  weekDays: QiyamDayProgress[];
  weekRangeLabel?: string;
  weekFraction?: string;
  totalPrayersThisWeek?: number;
  streakDays?: number;
  vsLastWeek?: number | null;
  motivationalQuote?: string;
  defaultMotivationalQuote?: string;
  selectedDayIndex?: number;
  onDayPress?: (index: number) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  loading?: boolean;
  isGoalCompleted?: boolean;
};

const BEST_DAY_SIZE_BOOST = ms(4);
/** Ring box is `size + BEST_DAY_SIZE_BOOST + ms(5)`: this much around the circle. */
const QIYAM_RING_BOX_INSET = (BEST_DAY_SIZE_BOOST + ms(5)) / 2;

function resolveHasLog(day: QiyamDayProgress): boolean {
  return (
    day.prayersLogged > 0 || Boolean(day.isLogged) || Boolean(day.loggedTime)
  );
}

type DayIconProps = {
  day: QiyamDayProgress;
  size: number;
  isBestDayVisible: boolean;
  isGoalCompleted: boolean;
  isToday?: boolean;
};

function QiyamDayIcon({
  day,
  size,
  isBestDayVisible,
  isGoalCompleted,
  isToday = false,
}: DayIconProps) {
  const isBlurredFuture = Boolean(day.isFuture && isGoalCompleted);
  const circleSize = isBestDayVisible ? size + BEST_DAY_SIZE_BOOST : size;
  const iconSize = Math.max(18, Math.round(circleSize * 0.52));
  const hasLog = resolveHasLog(day);
  const innerSizeStyle = {
    width: circleSize,
    height: circleSize,
    borderRadius: circleSize / 2,
    justifyContent: "center" as const,
    alignItems: "center" as const,
  };

  let ringStyle = styles.ringEmpty;

  if (day.isMenstruation) {
    ringStyle = styles.ringMenstruation;
  } else if (isBlurredFuture) {
    ringStyle = styles.ringBlurred;
  } else if (day.isFuture) {
    ringStyle = styles.ringFuture;
  } else if (day.isMissedStrict) {
    ringStyle = styles.ringMissedStrict;
  } else if (day.isMissedFlexible) {
    ringStyle = styles.ringMissedFlexible;
  } else if (hasLog || day.loggedTime) {
    ringStyle = day.isWitrPending ? styles.ringWitrPending : styles.ringLogged;
  } else if (isToday) {
    // Today with no activity — darker circle inside the selected chip (Figma Sat).
    ringStyle = styles.ringTodayEmpty;
  }

  return (
    <View
      style={[
        styles.ringOuter,
        {
          width: size + BEST_DAY_SIZE_BOOST + ms(5),
          height: size + BEST_DAY_SIZE_BOOST + ms(5),
          borderRadius: ms(8),
        },
        isBlurredFuture && styles.blurredDayIconWrap,
      ]}
    >
      <View style={[innerSizeStyle, ringStyle]}>
        {hasLog &&
        !day.isMenstruation &&
        !day.isFuture &&
        !day.isMissedStrict &&
        !day.isMissedFlexible
          ? renderLoggedIcon(day, iconSize, isBestDayVisible)
          : null}
      </View>
    </View>
  );
}

/** Figma: both (non–best day) → white; today + normal log → white; past / best day → gold. */
function resolveQiyamLoggedIconColor(
  day: QiyamDayProgress,
  isBestDayVisible: boolean,
): string {
  const timing = day.loggedTime ?? "after-isha";
  const isAfterIshaOnly = timing === "after-isha";

  // Figma case 1: After Isha today, Witr pending.
  const isAfterIshaWitrPendingToday =
    Boolean(day.isWitrPending) && Boolean(day.isToday) && isAfterIshaOnly;

  // Figma case 2: After Isha on a past day (before today), Witr pending.
  const isAfterIshaWitrPendingPast =
    Boolean(day.isWitrPending) &&
    !day.isToday &&
    !day.isFuture &&
    isAfterIshaOnly;

  if (
    !isBestDayVisible &&
    (isAfterIshaWitrPendingToday || isAfterIshaWitrPendingPast)
  ) {
    return Colors.light.white;
  }

  // Figma: After Isha on a past day, Witr logged — white icon in green ring.
  const isAfterIshaPastWitrLogged =
    isAfterIshaOnly && !day.isToday && !day.isFuture && !day.isWitrPending;

  if (!isBestDayVisible && isAfterIshaPastWitrLogged) {
    return Colors.light.white;
  }

  // Figma: female user, before Fajr (Tahajjud), past day — white icon in green ring.
  const isFemaleBeforeFajrPast =
    day.gender === "female" &&
    timing === "before-fajr" &&
    !day.isToday &&
    !day.isFuture;

  if (!isBestDayVisible && isFemaleBeforeFajrPast) {
    return Colors.light.white;
  }

  if (timing === "both") {
    return isBestDayVisible ? Colors.light.qiyamIconGold : Colors.light.white;
  }

  if (isBestDayVisible || !day.isToday) {
    return Colors.light.qiyamIconGold;
  }

  return Colors.light.white;
}

function renderLoggedIcon(
  day: QiyamDayProgress,
  iconSize: number,
  isBestDayVisible: boolean,
) {
  const isFemale = day.gender === "female";
  const timing = day.loggedTime ?? "after-isha";
  const iconColor = resolveQiyamLoggedIconColor(day, isBestDayVisible);

  if (timing === "both") {
    return isFemale ? (
      <QiyamFemaleBothIshaAndTahajudIcon size={iconSize} color={iconColor} />
    ) : (
      <QiyamMaleBothIshaAndTahajudIcon size={iconSize} color={iconColor} />
    );
  }

  if (timing === "before-fajr") {
    return isFemale ? (
      <QiyamFemaleUserIcon size={iconSize} color={iconColor} />
    ) : (
      <QiyamMaleUserIcon size={iconSize} color={iconColor} />
    );
  }

  return <QiyamAfterIshaIcon size={iconSize} color={iconColor} />;
}

function getDayLabelColor(options: {
  loading: boolean;
  isBlurredFuture: boolean;
  isFuture: boolean;
  isBestDayVisible: boolean;
  isToday: boolean;
  isMenstruation: boolean;
}): string {
  if (options.loading) return Colors.light.subtext;
  if (options.isBlurredFuture) return "rgba(255, 255, 255, 0.22)";
  if (options.isFuture) return "rgba(255, 255, 255, 0.45)";
  if (options.isBestDayVisible) return Colors.light.green;
  if (options.isToday) return Colors.light.white;
  if (options.isMenstruation) return Colors.light.subtext;
  return Colors.light.subtext;
}

function getCountLabelColor(options: {
  loading: boolean;
  hideCount: boolean;
  isBestDayVisible: boolean;
  isToday: boolean;
}): string {
  if (options.loading) return Colors.light.grey;
  if (options.hideCount) return "transparent";
  if (options.isBestDayVisible) return Colors.light.green;
  if (options.isToday) return Colors.light.white;
  return Colors.light.grey;
}

export function QiyamWeeklyProgressDashboard({
  weekDays,
  weekRangeLabel = "Nov 29 — Dec 5",
  weekFraction = "1/4",
  totalPrayersThisWeek = 0,
  streakDays = 0,
  vsLastWeek = null,
  motivationalQuote = "",
  defaultMotivationalQuote = "",
  selectedDayIndex,
  onDayPress,
  onPrevWeek,
  onNextWeek,
  loading = false,
  isGoalCompleted = false,
}: QiyamWeeklyProgressDashboardProps) {
  const { width: screenWidth } = useWindowDimensions();
  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const { mutate: deletePrayerLog, isPending: isDeletingLog } =
    useDeletePrayerLog();
  const [selectForDeletion, setSelectForDeletion] = useState("");
  const displayWeekDays = weekDays;

  useEffect(() => {
    setSelectForDeletion("");
  }, [weekDays]);

  const availableWidth =
    screenWidth * WRAPPER_WIDTH_RATIO - CARD_HORIZONTAL_PADDING;
  const ringSize = Math.min(
    RING_SIZE_MAX,
    Math.floor((availableWidth / 7) * 0.62),
  );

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
              {displayWeekDays.map((day, index) => {
                const isToday = day?.isToday === true;
                const hasLog = resolveHasLog(day);
                const isFuture = !!day.isFuture;
                const isBlurredFuture = isGoalCompleted && isFuture;
                const isMenstruation = !!day.isMenstruation;
                const showEmptyOutline =
                  !loading &&
                  isGoalCompleted &&
                  !hasLog &&
                  !isMenstruation &&
                  isFuture;
                const isInactiveOutline =
                  isFuture ||
                  !!day.isMissedStrict ||
                  !!day.isMissedFlexible ||
                  showEmptyOutline;
                const isBestDayVisible =
                  !!day.isBestDay &&
                  !isInactiveOutline &&
                  !loading &&
                  !isMenstruation;
                const isMarkedForDeletion =
                  !!day.date && selectForDeletion === day.date;
                const showColumnDeletion =
                  isMarkedForDeletion && !isBestDayVisible;
                const showWrapperDeletion =
                  isMarkedForDeletion && isBestDayVisible;
                const hideCount = isInactiveOutline || isMenstruation;
                const labelColor = getDayLabelColor({
                  loading,
                  isBlurredFuture,
                  isFuture,
                  isBestDayVisible,
                  isToday,
                  isMenstruation,
                });
                const countColor = getCountLabelColor({
                  loading,
                  hideCount,
                  isBestDayVisible,
                  isToday,
                });

                const deleteButton = isMarkedForDeletion ? (
                  <Pressable
                    style={styles.deleteButton}
                    disabled={
                      isDeletingLog || !prayerFrame?.frame?.prayerType
                    }
                    onPress={() => {
                      const prayerType = prayerFrame?.frame?.prayerType;
                      if (!prayerType || !day.date || isDeletingLog) return;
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
                      if (loading || isFuture || !day.date) return;
                      if (hasLog) {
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
                      onDayPress?.(index);
                    }}
                    activeOpacity={loading || isFuture ? 1 : 0.75}
                    disabled={loading || isFuture}
                  >
                    <View
                      style={[
                        styles.dayItemWrapper,
                        isToday &&
                          !isMarkedForDeletion &&
                          styles.dayItemSelected,
                        isBestDayVisible && styles.dayItemBestDay,
                        showWrapperDeletion && styles.deletingBestDay,
                      ]}
                    >
                      <QiyamDayIcon
                        day={day}
                        size={ringSize}
                        isBestDayVisible={isBestDayVisible}
                        isGoalCompleted={isGoalCompleted}
                        isToday={isToday}
                      />
                      {/* Figma: 16 from circle to day name; the ring box adds
                          QIYAM_RING_BOX_INSET around the circle. */}
                      <TopSpace top={ms(16) - QIYAM_RING_BOX_INSET} />
                      <Text
                        style={[
                          isBestDayVisible
                            ? styles.bestDayLabel
                            : styles.dayLabel,
                          { color: labelColor },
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
                          style={[styles.durationText, { color: countColor }]}
                          numberOfLines={1}
                        >
                          {loading
                            ? "---"
                            : hideCount
                              ? ""
                              : day.prayersLogged > 0
                                ? day.prayersLogged.toString()
                                : ""}
                        </Text>
                      </View>
                      {/* Inside the best-day box so the bin sits above its red border. */}
                      {showWrapperDeletion ? deleteButton : null}
                    </View>
                    {showColumnDeletion ? deleteButton : null}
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
                    <Text style={styles.statsCount}>
                      {totalPrayersThisWeek}
                    </Text>
                    {totalPrayersThisWeek === 1
                      ? " prayer this week"
                      : " total prayers this week"}
                  </Text>
                </View>
              }
              footerProps={{
                loading: false,
                streakDays,
                motivationalQuote,
                defaultMotivationalQuote,
              }}
            />
          </>
        ) : null}
      </PrayerWeeklyDashboardBody>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: ms(14),
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: ms(8),
    paddingVertical: ms(16),
    gap: ms(4),
    zIndex: 150,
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
    bottom: ms(-10),
  },
  deleteLoading: {
    transform: [{ scale: 0.65 }],
  },
  // Figma "Today" day component (same in Prayer + Quran files): 50×93,
  // padding 6/2, content top-aligned.
  dayItemWrapper: {
    alignItems: "center",
    justifyContent: "flex-start",
    paddingHorizontal: ms(2),
    paddingTop: Math.max(0, ms(6) - QIYAM_RING_BOX_INSET),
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
  dayItemBestDay: {
    width: "108%",
    // Reserve border box so delete chrome doesn't reflow / shrink the label.
    borderWidth: 1,
    borderColor: "transparent",
  },
  deletingBestDay: {
    borderWidth: 1,
    borderColor: Colors.light.red,
    borderRadius: ms(6),
    backgroundColor: Colors.light.dullRed,
    zIndex: 99999,
    width: "108%",
  },
  ringOuter: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "transparent",
  },
  ringMenstruation: {
    backgroundColor: Colors.light.red,
  },
  ringFuture: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  ringBlurred: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.14)",
  },
  ringMissedStrict: {
    backgroundColor: Colors.light.yellow,
  },
  ringMissedFlexible: {
    backgroundColor: Colors.light.selectcategory,
  },
  ringLogged: {
    backgroundColor: Colors.light.green,
  },
  ringWitrPending: {
    backgroundColor: Colors.light.green,
    borderWidth: 2,
    borderColor: Colors.light.yellow,
  },
  ringEmpty: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  ringTodayEmpty: {
    backgroundColor: Colors.light.greybuttonBackground,
    borderWidth: 1.2,
    borderColor: "rgba(255, 255, 255, 0.28)",
  },
  blurredDayIconWrap: {
    opacity: 0.28,
  },
  bestDayLabel: {
    color: Colors.light.green,
    fontSize: ms(11.5),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
    marginTop: ms(1),
    letterSpacing: -0.3,
    width: "100%",
  },
  // Figma: day name and caption both SF Pro Bold 11, 4 apart.
  dayLabel: {
    color: Colors.light.subtext,
    fontSize: ms(11),
    lineHeight: ms(13),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
  },
  durationSlot: {
    height: ms(13),
    justifyContent: "flex-start",
    alignItems: "center",
    width: "100%",
    marginTop: ms(4),
  },
  durationText: {
    fontSize: ms(11),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
    lineHeight: ms(13),
    includeFontPadding: false,
  },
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
