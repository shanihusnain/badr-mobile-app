import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { TaperedCircleBorder } from "../atoms/TaperedCircleBorder";
import {
  widthPercentageToDP as wp,
  heightPercentageToDP as hp,
} from "react-native-responsive-screen";
import { useTranslation } from "react-i18next";
import { localizeNumber } from "@/src/utils/localizeNumbers";

interface GoalDetailsCardProps {
  title: string;
  icon?: React.ReactNode;
  percentage: string;
  /** Unused for illuminated glow — kept optional for callers that still pass a brand color. */
  progressColor?: string;
  goalsCount?: string;
  notStarted?: string;
  inProgress?: string;
  completed?: string;
  onPress?: () => void;
}

export const GoalDetailsCard: React.FC<GoalDetailsCardProps> = ({
  title,
  icon,
  percentage,
  goalsCount,
  notStarted = "11",
  inProgress = "0",
  completed = "0",
  onPress,
}) => {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;

  // Localize statistic numbers
  const localizedNotStarted = localizeNumber(notStarted, lng);
  const localizedInProgress = localizeNumber(inProgress, lng);
  const localizedCompleted = localizeNumber(completed, lng);

  // Localize percentage numbers (e.g., "0%" -> "٠%")
  const localizedPercentage = percentage.replace(/[0-9]+/g, (match) =>
    localizeNumber(match, lng),
  );

  // Determine goalsCount text (e.g., "11 Goals" -> "١١ أهداف")
  let displayGoalsCount = "";
  if (goalsCount) {
    displayGoalsCount = goalsCount.replace(/[0-9]+/g, (match) =>
      localizeNumber(match, lng),
    );
  } else {
    displayGoalsCount = t("namazGoalBottomSheet.goalsCount", {
      count: localizeNumber("11", lng),
    });
  }

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.headerRow}>
        {icon ? <View style={styles.headerIcon}>{icon}</View> : null}
        <Text style={styles.headerText}>{title}</Text>
      </View>

      {/* Center Visual: Scaled-up Tapered Progress Circle */}
      <View style={styles.circleContainer}>
        <TaperedCircleBorder
          size={220}
          percentage={percentage}
          borderColor={Colors.light.ringTrackEmpty}
          variant="illuminated"
        >
          <View style={styles.stackedTextContainer}>
            <Text style={styles.topText}>{displayGoalsCount}</Text>
            <Text style={styles.bottomText}>{localizedPercentage}</Text>
          </View>
        </TaperedCircleBorder>
      </View>

      {/* Grid Statistics Footer */}
      <View style={styles.footerRow}>
        {/* Column 1: Left */}
        <View style={[styles.column, styles.firstColumn]}>
          <View style={styles.columnContent}>
            <Text style={styles.columnLabel}>
              {t("namazGoalBottomSheet.notStarted")}
            </Text>
            <Text style={styles.columnValue}>{localizedNotStarted}</Text>
          </View>
        </View>

        {/* Column 2: Center */}
        <View style={[styles.column, styles.middleColumn]}>
          <View style={styles.columnContent}>
            <Text style={styles.columnLabel}>
              {t("namazGoalBottomSheet.inProgress")}
            </Text>
            <Text
              style={[styles.columnValue, { color: Colors.light.ringMonThu }]}
            >
              {localizedInProgress}
            </Text>
          </View>
        </View>

        {/* Column 3: Right */}
        <View style={[styles.column, styles.lastColumn]}>
          <View style={styles.columnContent}>
            <Text style={styles.columnLabel}>
              {t("namazGoalBottomSheet.completed")}
            </Text>
            <Text style={[styles.columnValue, { color: Colors.light.green }]}>
              {localizedCompleted}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.greybuttonBackground,
    borderRadius: 16,
    padding: wp(5),
    width: "100%",
    marginTop: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: hp(2),
  },
  headerIcon: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0,
    textTransform: "uppercase",
    color: Colors.light.white,
    alignSelf: "flex-start",
  },
  circleContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: hp(2),
  },
  stackedTextContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  topText: {
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.1,
    color: Colors.light.white,
    textAlign: "center",
    marginBottom: 4,
  },
  bottomText: {
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: 40,
    lineHeight: 40,
    color: Colors.light.white,
    textAlign: "center",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginTop: hp(5),
  },
  column: {
    flexBasis: "33.333%",
    maxWidth: "33.333%",
  },
  firstColumn: {
    alignItems: "flex-start",
  },
  middleColumn: {
    alignItems: "center",
  },
  lastColumn: {
    alignItems: "flex-end",
  },
  columnContent: {
    alignItems: "flex-start",
  },
  columnLabel: {
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    fontSize: 10,
    lineHeight: 10,
    color: Colors.light.grey,
    textTransform: "uppercase",
    marginBottom: 6,
    textAlign: "left",
  },
  columnValue: {
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    fontSize: 22,
    lineHeight: 22,
    color: Colors.light.white,
    textTransform: "uppercase",
    textAlign: "left",
  },
});
