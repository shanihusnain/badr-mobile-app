import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import Ionicons from "@expo/vector-icons/Ionicons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { NegativeProgressIcon, PositiveProgressIcon } from "@/assets/icons";
import type { ReactNode } from "react";
import { ms } from "@/src/utils/responsive";

export type InsightCardProps = {
  iconFamily?: "Ionicons" | "MaterialCommunityIcons";
  iconName?: string;
  icon?: ReactNode;
  title: string;
  value: string | number;
  subValue?: string;
  trendValue?: string;
  trendDirection?: "up" | "down";
  footerText?: string;
  footerNeutral?: boolean;
  noData?: boolean;
  style?: ViewStyle;
};

export function InsightCard({
  iconFamily = "Ionicons",
  iconName,
  icon,
  title,
  value,
  subValue,
  trendValue,
  trendDirection,
  footerText,
  footerNeutral,
  noData,
  style,
}: InsightCardProps) {
  const isUp = trendDirection === "up";
  const showTrend = !noData && !!trendValue;
  const showNeutralFooter = noData || (!showTrend && (!!footerText || footerNeutral));

  return (
    <View style={[styles.card, style]}>
      <View style={styles.header}>
        {icon ? (
          icon
        ) : iconFamily === "Ionicons" ? (
          <Ionicons
            name={iconName as any}
            size={ms(14)}
            color={Colors.light.subtext}
          />
        ) : (
          <MaterialCommunityIcons
            name={iconName as any}
            size={ms(14)}
            color={Colors.light.subtext}
          />
        )}
        <Text style={styles.title}>{title}</Text>
      </View>

      <View style={styles.valueContainer}>
        <Text style={styles.value}>{noData ? "--" : value}</Text>
        {!noData && subValue ? (
          <Text style={styles.subValue}>{subValue}</Text>
        ) : null}
      </View>

      {showTrend ? (
        <View
          style={[styles.trendBadge, isUp ? styles.trendUp : styles.trendDown]}
        >
          {isUp ? <PositiveProgressIcon /> : <NegativeProgressIcon />}
          <Text
            style={[
              styles.trendText,
              isUp ? styles.trendTextUp : styles.trendTextDown,
            ]}
          >
            {trendValue}
          </Text>
        </View>
      ) : null}

      {showNeutralFooter ? (
        <View style={styles.footerBadge}>
          {(noData ||
            footerNeutral ||
            !String(footerText ?? "").trim().startsWith("•")) && (
            <View style={styles.footerDot} />
          )}
          <Text style={styles.footerText}>
            {noData ? footerText || "No data" : footerText}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.greybuttonBackground,
    borderRadius: ms(8),
    padding: ms(12),
    gap: ms(8),
    flex: 1,
    minWidth: "45%",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: ms(6),
    marginTop: ms(-3),
  },
  title: {
    flex: 1,
    flexShrink: 1,
    color: Colors.light.subtext,
    fontSize: ms(10),
    fontFamily: fonts.primary.heavy,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.1,
    lineHeight: ms(13),
  },
  valueContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: ms(4),
    marginTop: ms(2),
  },
  value: {
    color: Colors.light.white,
    fontSize: ms(24),
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
    lineHeight: ms(28),
  },
  subValue: {
    color: Colors.light.white,
    fontSize: ms(10),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    alignSelf: "flex-start",
    paddingHorizontal: ms(6),
    paddingVertical: ms(4),
    borderRadius: ms(4),
    marginTop: ms(4),
  },
  trendUp: {
    backgroundColor: Colors.light.lightgreen,
  },
  trendDown: {
    backgroundColor: Colors.light.calendarBg,
  },
  trendText: {
    fontSize: ms(10),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  trendTextUp: {
    color: Colors.light.greentextbutton,
  },
  trendTextDown: {
    color: Colors.light.subtext,
  },
  footerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(6),
    alignSelf: "flex-start",
    backgroundColor: Colors.light.calendarBg,
    paddingHorizontal: ms(6),
    paddingVertical: ms(3),
    borderRadius: ms(4),
    marginTop: ms(4),
  },
  footerDot: {
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: Colors.light.subtext,
  },
  footerText: {
    color: Colors.light.subtext,
    fontSize: ms(9),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
});
