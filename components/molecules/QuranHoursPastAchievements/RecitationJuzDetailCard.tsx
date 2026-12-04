import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import type { JuzAnalyticsView } from "@/src/screens/private/goalprogressloggingscreen/quranRecitationJuzPastAchievementData";
import type { JuzProgressRailRow } from "@/src/screens/private/goalprogressloggingscreen/quranRecitationJuzPastAchievementData";
import { ms } from "@/src/utils/responsive";

type RecitationJuzDetailCardProps = {
  row: JuzProgressRailRow;
  analyticsView: JuzAnalyticsView;
  formatTimeChip: (minutes: number) => string;
};

export function RecitationJuzDetailCard({
  row,
  analyticsView,
  formatTimeChip,
}: RecitationJuzDetailCardProps) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const isTimeSpentView = analyticsView === "completedVsTimeSpent";
  const incompleteVerses = Math.max(0, row.totalVerses - row.completedVerses);
  const title =
    row.juzNumber === null
      ? t("progressLogging.juzFilterAll")
      : t("progressLogging.juzRowTitle", {
          number: formatNumber(row.juzNumber),
        });

  return (
    <View style={styles.card}>
      <View style={styles.metaRow}>
        <Text style={styles.metaTitle} numberOfLines={2}>
          {title}
          {row.rangeLabel ? (
            <Text style={styles.metaTitle}> | {row.rangeLabel}</Text>
          ) : null}
        </Text>
        <View style={styles.activeBadge}>
          {isTimeSpentView ? (
            <Text style={[styles.activeBadgeText, styles.activeBadgeTimeSpent]}>
              {formatTimeChip(row.timeSpentMinutes)}
            </Text>
          ) : (
            <Text
              style={[
                styles.activeBadgeText,
                {
                  color: row.isCompleted
                    ? Colors.light.green
                    : Colors.light.warning,
                },
              ]}
            >
              {row.isCompleted
                ? t("progressLogging.completed")
                : t("progressLogging.incomplete")}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.progressTrack}>
        {row.completedVerses > 0 ? (
          <View
            style={[
              styles.progressFill,
              styles.progressCompleted,
              { flex: row.completedVerses },
            ]}
          />
        ) : null}
        {incompleteVerses > 0 ? (
          <View
            style={[
              styles.progressFill,
              isTimeSpentView
                ? styles.progressTimeSpent
                : styles.progressIncomplete,
              { flex: incompleteVerses },
            ]}
          />
        ) : null}
      </View>

      <Text style={styles.verseCount}>
        <Text style={styles.verseCountCompleted}>
          {formatNumber(row.completedVerses)}
        </Text>
        {` / ${formatNumber(row.totalVerses)} ${t("progressLogging.juzVerseProgressUnit")}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: ms(12),
    borderRadius: ms(12),
    paddingHorizontal: ms(14),
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: ms(10),
    marginTop: ms(4),
  },
  metaTitle: {
    flex: 1,
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  metaRange: {
    color: Colors.light.subtext,
    fontSize: ms(12),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  activeBadge: {
    borderRadius: ms(6),
    backgroundColor: Colors.light.white,
    paddingHorizontal: ms(10),
    paddingVertical: ms(4),
  },
  activeBadgeText: {
    fontSize: ms(10),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  activeBadgeTimeSpent: {
    color: Colors.light.green,
    textTransform: "none",
    letterSpacing: 0,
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
  verseCount: {
    color: Colors.light.white,
    fontSize: ms(12),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  verseCountCompleted: {
    color: Colors.light.green,
  },
});
