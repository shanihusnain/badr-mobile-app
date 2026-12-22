import React from "react";
import { View, Text, StyleSheet } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import type {
  RecitationAnalyticsView,
  RecitationSurahBreakdownRow,
} from "@/src/screens/private/goalprogressloggingscreen/quranRecitationPastAchievementData";
import { ms } from "@/src/utils/responsive";
import { InsightCardFlashIcon } from "@/assets/icons/InsightCardFlashIcon";

type RecitationSurahDetailCardProps = {
  row: RecitationSurahBreakdownRow;
  isActive: boolean;
  analyticsView: RecitationAnalyticsView;
  timeSpentMinutes: number;
  formatTimeChip: (minutes: number) => string;
};

function getFrequencySubtextKey(
  frequency: RecitationSurahBreakdownRow["frequency"],
  quantity: number,
): string {
  if (frequency === "weekly") {
    return quantity === 1
      ? "progressLogging.recitationFrequencyOnceWeekly"
      : "progressLogging.recitationFrequencyTimesWeekly";
  }

  return quantity === 1
    ? "progressLogging.recitationFrequencyOnceDaily"
    : "progressLogging.recitationFrequencyTimesDaily";
}

export function RecitationSurahDetailCard({
  row,
  isActive,
  analyticsView,
  timeSpentMinutes,
  formatTimeChip,
}: RecitationSurahDetailCardProps) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();

  const incomplete = Math.max(0, row.target - row.completed);
  const isTimeSpentView = analyticsView === "completedVsTimeSpent";

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <Text style={styles.surahMetaTitle}>
          {row.surahName}
          <Text style={styles.surahMetaFrequency}>
            {" "}
            (
            {t(getFrequencySubtextKey(row.frequency, row.quantity), {
              count: formatNumber(row.quantity),
            })}
            )
          </Text>
        </Text>
        {isActive ? (
          <View style={styles.activeBadge}>
            {isTimeSpentView ? (
              <Text
                style={[styles.activeBadgeText, styles.activeBadgeTimeSpent]}
              >
                {formatTimeChip(timeSpentMinutes)}
              </Text>
            ) : (
              <Text
                style={[
                  styles.activeBadgeText,
                  {
                    color: row.isCompleted
                      ? Colors.light.green
                      : Colors.light.yellow,
                  },
                ]}
              >
                {row.isCompleted
                  ? t("progressLogging.completed")
                  : t("progressLogging.incomplete")}
              </Text>
            )}
          </View>
        ) : null}
      </View>

      <View style={styles.progressTrack}>
        {row.completed > 0 ? (
          <View
            style={[
              styles.progressFill,
              styles.progressCompleted,
              { flex: row.completed },
            ]}
          />
        ) : null}
        {incomplete > 0 ? (
          <View
            style={[
              styles.progressFill,
              isTimeSpentView
                ? styles.progressTimeSpent
                : styles.progressIncomplete,
              { flex: incomplete },
            ]}
          />
        ) : null}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.recitationStat}>
          <Text style={styles.recitationCount}>
            <Text style={styles.recitationCountCompleted}>
              {formatNumber(row.completed)}
            </Text>
            {` / ${formatNumber(row.target)} ${t("progressLogging.unitRecitations")}`}
          </Text>
        </View>

        <View style={styles.streakCard}>
          <InsightCardFlashIcon size={ms(12)} color={Colors.light.green} />
          <Text style={styles.streakText}>
            {t("progressLogging.recitationLongestStreak", {
              count: formatNumber(row.longestStreak),
            })}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: ms(12),
    borderRadius: ms(12),
    paddingHorizontal: ms(14),
    paddingVertical: ms(14),
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ms(10),
    marginTop: ms(4),
  },
  surahMetaTitle: {
    flex: 1,
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  surahMetaFrequency: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  activeBadge: {
    borderRadius: ms(6),
    backgroundColor: Colors.light.white,
    paddingHorizontal: ms(10),
    paddingVertical: ms(4),
  },
  activeBadgeText: {
    color: Colors.light.green,
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  progressTrack: {
    width: "100%",
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: Colors.light.calendarBg,
    overflow: "hidden",
    flexDirection: "row",
  },
  progressFill: {
    height: "100%",
  },
  progressCompleted: {
    backgroundColor: Colors.light.ringSuccess,
  },
  progressIncomplete: {
    backgroundColor: Colors.light.warning,
  },
  progressTimeSpent: {
    backgroundColor: Colors.light.blackBackground,
  },
  activeBadgeTimeSpent: {
    color: Colors.light.green,
    textTransform: "none",
    letterSpacing: 0,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: ms(10),
  },
  recitationCountCompleted: {
    color: Colors.light.green,
    fontSize: ms(12),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  recitationStat: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
  },
  recitationCount: {
    color: Colors.light.white,
    fontSize: ms(12),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  streakCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(5),
    borderRadius: ms(8),
    paddingHorizontal: ms(10),
    paddingVertical: ms(6),
  },
  streakText: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontFamily: fonts.primary.regular,
  },
});
