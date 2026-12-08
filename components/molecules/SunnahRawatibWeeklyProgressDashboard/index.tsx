import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Pressable,
} from "react-native";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { BinIcon, PrayerMatIcon } from "@/assets/icons";
import { TopSpace } from "@/components/atoms/TopSpace";
import { WeeklyProgressStatsFooterSection } from "@/components/molecules/PrayerWeeklyProgressFooter/WeeklyProgressStatsFooterSection";
import { PrayerWeeklyProgressHeader } from "@/components/molecules/SinglePrayerWeeklyProgressDashboard/PrayerWeeklyProgressHeader";
import {
  SunnahRawatibDayRing,
  type SunnahDayData,
} from "../SunnahRawatibDayRing";
import { useDeletePrayerLog } from "@/src/api/mutations/useDeletePrayerLog";
import { useOptionalPrayerGoalFrameContext } from "@/src/screens/private/goalprogressloggingscreen/prayerGoalFrameContext";
import { PrayerWeeklyDashboardBody } from "@/components/molecules/PrayerWeeklyDashboardBody";
import { ms } from "@/src/utils/responsive";

export type SunnahRawatibDayProgress = {
  day: string;
  data: SunnahDayData;
  /** YYYY-MM-DD from frame */
  date?: string;
  isToday?: boolean;
  isFuture?: boolean;
  /** Day total from frame when per-slot logs are absent */
  count?: number;
};

export type SunnahRawatibWeeklyProgressDashboardProps = {
  weekDays: SunnahRawatibDayProgress[];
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
};

const CARD_HORIZONTAL_PADDING = ms(16);
const WRAPPER_WIDTH_RATIO = 0.92;
const RING_SIZE_MAX = ms(25);

function dayHasSunnahLog(day: SunnahRawatibDayProgress): boolean {
  if ((day.count ?? 0) > 0) return true;
  return Object.values(day.data.logged).some(
    (v) => typeof v === "number" && v > 0,
  );
}

function getDayTotal(day: SunnahRawatibDayProgress): number {
  if (typeof day.count === "number") return day.count;
  let total = 0;
  Object.values(day.data.logged).forEach((v) => {
    if (typeof v === "number") total += v;
  });
  return total;
}

export function SunnahRawatibWeeklyProgressDashboard({
  weekDays,
  weekRangeLabel = "Nov 29 — Dec 5",
  weekFraction = "1/4",
  totalPrayersThisWeek = 0,
  streakDays = 0,
  vsLastWeek = null,
  motivationalQuote = "",
  defaultMotivationalQuote = "",
  onDayPress,
  onPrevWeek,
  onNextWeek,
  loading = false,
}: SunnahRawatibWeeklyProgressDashboardProps) {
  const { t } = useTranslation();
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
          const isSelected = day?.isToday === true;
          const isFuture = !!day.isFuture;
          const hasLog = dayHasSunnahLog(day);
          const isInactiveOutline = isFuture;
          const dayTotal = getDayTotal(day);
          const isMarkedForDeletion =
            !!day.date && selectForDeletion === day.date;

          return (
            <TouchableOpacity
              key={`${day.day}-${index}`}
              style={[
                styles.dayColumn,
                isMarkedForDeletion && { zIndex: 2 },
                isMarkedForDeletion && styles.dayColumnMarkedForDeletion,
              ]}
              onLongPress={() => {
                if (isFuture || !day.date || !hasLog) return;
                setSelectForDeletion((prev) =>
                  prev === day.date ? "" : (day.date ?? ""),
                );
              }}
              onPress={() => {
                if (isFuture) return;
                if (selectForDeletion) {
                  setSelectForDeletion("");
                  return;
                }
                onDayPress?.(index);
              }}
              activeOpacity={isFuture ? 1 : 0.75}
              disabled={isFuture}
            >
              <View
                style={[
                  styles.dayItemWrapper,
                  isSelected && !isMarkedForDeletion && styles.dayItemSelected,
                ]}
              >
                {/* Ring box is 8 taller than the ring above it; pull it up so the
                    ring itself starts 6 from the top like Figma. */}
                <View style={styles.ringTopOffset}>
                  <SunnahRawatibDayRing
                    size={ringSize}
                    data={day.data}
                    isSelected={isSelected}
                  />
                </View>
                {/* Figma: 16 from ring to day name; SunnahRawatibDayRing's box
                    is 8 taller than the ring on top and bottom. */}
                <TopSpace top={ms(16) - SUNNAH_RING_BOX_INSET_V} />
                <Text
                  style={[
                    styles.dayLabel,
                    {
                      color: isFuture
                        ? "rgba(255, 255, 255, 0.45)"
                        : isSelected
                          ? Colors.light.white
                          : Colors.light.subtext,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {day.day}
                </Text>

                <View style={styles.durationSlot}>
                  <Text
                    style={[
                      styles.durationText,
                      {
                        color: isInactiveOutline
                          ? "transparent"
                          : isSelected
                            ? Colors.light.white
                            : Colors.light.grey,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {isInactiveOutline
                      ? ""
                      : dayTotal > 0
                        ? String(dayTotal)
                        : ""}
                  </Text>
                </View>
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
            <Text style={styles.statsText} numberOfLines={2}>
              <Text style={styles.statsCount}>{totalPrayersThisWeek}</Text>
              {totalPrayersThisWeek === 1
                ? t("homeScreen.weeklyProgress_sunnahTotalThisWeek_one")
                : t("homeScreen.weeklyProgress_sunnahTotalThisWeek")}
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


/** SunnahRawatibDayRing box is `size + 16` tall: 8 above and below the ring. */
const SUNNAH_RING_BOX_INSET_V = 8;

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
  dayItemWrapper: {
    alignItems: "center",
    justifyContent: "flex-start",
    // Figma "Today" day component (same in Prayer + Quran files): 50×93,
    // padding 6/2, content top-aligned.
    paddingHorizontal: ms(2),
    paddingTop: 0,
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
  // Figma: day name and caption both SF Pro Bold 11, 4 apart.
  ringTopOffset: {
    marginTop: ms(6) - SUNNAH_RING_BOX_INSET_V,
  },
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
    lineHeight: ms(13),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    textAlign: "center",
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
