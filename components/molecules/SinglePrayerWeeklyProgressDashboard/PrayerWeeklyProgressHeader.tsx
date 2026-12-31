import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { DashBoardCalenderIcon } from "@/assets/icons";
import { ms } from "@/src/utils/responsive";
import {
  PROGRESS_DATE_NAV_ARROW_SIZE,
  progressDateRangeText,
  progressSectionHeadingText,
} from "@/src/screens/private/goalprogressloggingscreen/progressSectionHeading";

type PrayerWeeklyProgressHeaderProps = {
  weekFraction: string;
  weekRangeLabel: string;
  loading?: boolean;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
};

export function PrayerWeeklyProgressHeader({
  weekFraction,
  weekRangeLabel,
  loading = false,
  onPrevWeek,
  onNextWeek,
}: PrayerWeeklyProgressHeaderProps) {
  const { t } = useTranslation();
  const twoMonthRangePattern =
    /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d+\s*(?:-|–|—)\s*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d+/i;
  const isLongRangeLabel = twoMonthRangePattern.test(weekRangeLabel);

  return (
    <View style={styles.headerRow}>
      <View style={styles.headerLeft}>
        <DashBoardCalenderIcon size={ms(24)} color={Colors.light.graylightshade} />
        {!loading ? (
          <Text style={styles.weekFractionText} numberOfLines={1}>
            {`${weekFraction} ${t("homeScreen.weeklyProgress_weeks")}`}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.headerNav,
          isLongRangeLabel && styles.headerNavLongRange,
        ]}
      >
        <TouchableOpacity
          onPress={onPrevWeek}
          disabled={!onPrevWeek || loading}
          activeOpacity={onPrevWeek && !loading ? 0.7 : 1}
          style={styles.navBtn}
        >
          <Ionicons
            name="chevron-back"
            size={PROGRESS_DATE_NAV_ARROW_SIZE}
            color={
              onPrevWeek && !loading
                ? Colors.light.dullWhite
                : Colors.light.subtext
            }
          />
        </TouchableOpacity>
        <View
          style={[
            styles.weekRangeTextWrap,
            loading && styles.weekRangeTextWrapLongRange,
          ]}
        >
          {!loading ? (
            <Text
              style={styles.weekRangeText}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {weekRangeLabel}
            </Text>
          ) : null}
        </View>
        <TouchableOpacity
          onPress={onNextWeek}
          disabled={!onNextWeek || loading}
          activeOpacity={onNextWeek && !loading ? 0.7 : 1}
          style={styles.navBtn}
        >
          <Ionicons
            name="chevron-forward"
            size={PROGRESS_DATE_NAV_ARROW_SIZE}
            color={
              onNextWeek && !loading
                ? Colors.light.dullWhite
                : Colors.light.subtext
            }
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    gap: ms(6),
    paddingHorizontal: ms(10),
    minWidth: 0,
    // width: "100%",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(12),
    flexShrink: 0,
    flex: 1,
  },
  weekFractionText: {
    ...progressSectionHeadingText,
  },
  headerNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(14),
    flexShrink: 0,
    alignSelf: "flex-end",
    minWidth: 0,
  },
  headerNavLongRange: {
    gap: ms(8),
  },
  navBtn: {
    width: PROGRESS_DATE_NAV_ARROW_SIZE,
    height: PROGRESS_DATE_NAV_ARROW_SIZE,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  weekRangeTextWrap: {
    flexShrink: 0,
    minWidth: 0,
    // width: 92,
    justifyContent: "center",
    alignItems: "center",
  },
  weekRangeTextWrapLongRange: {
    width: ms(80),
    paddingHorizontal: ms(8),
  },
  loadingCircleWrap: {
    width: ms(26),
    height: ms(26),
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.7,
  },
  loadingRangeWrap: {
    width: ms(92),
    height: ms(20),
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.7,
  },
  loadingCircle: {
    width: ms(18),
    height: ms(18),
  },
  // Figma 7-day dashboards: SF Pro Text Medium 16 / 20, letter spacing 0,
  // centred (past achievements keep the shared 14pt style).
  weekRangeText: {
    ...progressDateRangeText,
    fontSize: ms(16),
    lineHeight: ms(20),
    letterSpacing: 0,
    textAlign: "center",
  },
});
