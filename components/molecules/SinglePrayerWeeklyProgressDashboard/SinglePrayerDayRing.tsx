import React from "react";
import { View, StyleSheet } from "react-native";
import { Colors } from "@/constants/theme";
import { BestdayStarIcon } from "@/assets/icons";
import { ms } from "@/src/utils/responsive";

type SinglePrayerDayRingProps = {
  size: number;
  hasLog: boolean;
  isBestDay: boolean;
  isSelected: boolean;
  isFuture: boolean;
  isMenstruation: boolean;
  showEmptyOutline: boolean;
};

/** Best day is a little larger than a normal day circle. */
const BEST_DAY_SIZE_BOOST = ms(6);
/** Selected logged-today stroke — applied outside the solid fill. */
const LOGGED_TODAY_BORDER = 1.5;

export function SinglePrayerDayRing({
  size,
  hasLog,
  isBestDay,
  isSelected,
  isFuture,
  isMenstruation,
  showEmptyOutline,
}: SinglePrayerDayRingProps) {
  const showBestDayStar =
    isBestDay && hasLog && !isFuture && !showEmptyOutline && !isMenstruation;
  const circleSize = showBestDayStar ? size + BEST_DAY_SIZE_BOOST : size;
  const starSize = Math.max(10, Math.round(circleSize * 0.62));
  // Keep the solid disc at `circleSize` (same as empty). Draw the selected
  // stroke as an outer ring so RN border-box does not shrink or shift the fill.
  const isLoggedToday =
    hasLog && isSelected && !isFuture && !showEmptyOutline && !isMenstruation;

  return (
    <View
      style={[
        styles.ringOuter,
        {
          width: size + BEST_DAY_SIZE_BOOST + ms(5),
          height: size + BEST_DAY_SIZE_BOOST + ms(5),
          borderRadius: ms(8),
        },
      ]}
    >
      <View
        style={[
          styles.ringInner,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
          },
          isMenstruation
            ? styles.ringInnerMenstruation
            : showEmptyOutline
              ? isSelected
                ? styles.ringInnerSelectedEmpty
                : styles.ringInnerDimOutline
              : isFuture
                ? styles.ringInnerFuture
                : hasLog
                  ? styles.ringInnerLogged
                  : isSelected
                    ? styles.ringInnerSelectedEmpty
                    : styles.ringInnerEmpty,
        ]}
      >
        {isLoggedToday ? (
          <View
            pointerEvents="none"
            style={[
              styles.loggedTodayStroke,
              {
                top: -LOGGED_TODAY_BORDER,
                left: -LOGGED_TODAY_BORDER,
                right: -LOGGED_TODAY_BORDER,
                bottom: -LOGGED_TODAY_BORDER,
                borderRadius: circleSize / 2 + LOGGED_TODAY_BORDER,
                borderWidth: LOGGED_TODAY_BORDER,
              },
            ]}
          />
        ) : null}
        {showBestDayStar ? (
          <View
            pointerEvents="none"
            style={styles.starWrap}
            collapsable={false}
          >
            <BestdayStarIcon Size={starSize} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ringOuter: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "transparent",
  },
  ringInner: {
    alignItems: "center",
    justifyContent: "center",
    // Keep visible so the star isn't clipped when there is no selected border.
    overflow: "visible",
  },
  starWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  ringInnerLogged: {
    backgroundColor: Colors.light.green,
  },
  /** Drawn outside the solid disc so fill size/center match an empty day. */
  loggedTodayStroke: {
    position: "absolute",
    borderColor: Colors.light.bordercolortodayselectedring,
    backgroundColor: "transparent",
  },
  ringInnerMenstruation: {
    backgroundColor: Colors.light.red,
  },
  ringInnerEmpty: {
    // Past day with no activity — solid muted grey fill
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  ringInnerSelectedEmpty: {
    // Same stroke as upcoming days so today doesn't look larger.
    backgroundColor: Colors.light.greybuttonBackground,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  ringInnerFuture: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  ringInnerDimOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
});
