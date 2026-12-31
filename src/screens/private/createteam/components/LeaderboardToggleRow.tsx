import { fonts } from "@/assets/fonts";
import { CongregationalPrayerIcon } from "@/assets/icons";
import { Colors } from "@/constants/theme";
import { getDetailedIbadahIcon } from "@/src/screens/private/home/components/DetailedIbadahsProgressCards";
import type { GoalId } from "@/src/screens/private/home/components/goalsData";
import { ms } from "@/src/utils/responsive";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { useEffect, useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

/**
 * Backend team metric (TEAM_METRICS) → the goal whose detailed-ibadah icon
 * represents it. Unknown metrics fall back to the default praying icon.
 */
const METRIC_ICON_GOAL: Record<string, GoalId> = {
  PRAYER_SUNNAH_RAWATIB: "prayer-sunnah",
  PRAYER_WUDHU: "prayer-tahiyyat",
  PRAYER_MOSQUE: "prayer-fiveDailyPrayers",
  PRAYER_DUHA: "prayer-duha",
  PRAYER_QIYAM: "prayer-qiyam",
  PRAYER_MISSED_PAST: "prayer-missed",
  PRAYER_MASJID: "prayer-tahiyyatMasjid",
  PRAYER_TAWBAH: "prayer-tawbah",
  PRAYER_ISTIKHARA: "prayer-istikhara",
  PRAYER_SHUKR: "prayer-shukr",
  QURAN_JUZ_RECITED: "quran-recitationByJuz",
  QURAN_COMPLETIONS: "quran-recitationByCompletion",
  QURAN_SURAHS_RECITED: "quran-recitationBySurah-daily",
  QURAN_SURAHS_MEMORIZED: "quran-memorisationBySurah",
  QURAN_HIZB_MEMORIZED: "quran-memorisationByHizb",
  QURAN_JUZ_MEMORIZED: "quran-memorisationByJuz",
  QURAN_LISTENING: "quran-listening",
  QURAN_TAJWEED: "quran-Tajweed",
  FASTING_MISSED_RAMADAN: "fasting-ramadan",
  FASTING_MONDAY_THURSDAY: "fasting-mondayThursday",
  FASTING_WHITE_DAYS: "fasting-whiteDays",
  FASTING_DAWOOD: "fasting-Dawwod",
  SADAQAH_MISSED_ZAKAT: "sadaqah-zakat",
  SADAQAH_PARENTS: "sadaqah-jariyah",
  SADAQAH_VOLUNTEERING: "sadaqah-volunteering",
  SADAQAH_WATER_WELLS: "sadaqah-jariyah",
  SADAQAH_MOSQUES: "sadaqah-jariyah",
  SADAQAH_KAFFARAH: "sadaqah-kafarah",
  SADAQAH_FIDYA: "sadaqah-fidya",
  SADAQAH_LILLAH: "sadaqah-Lillah",
};

/** Congregational prayer has its own artwork rather than a goal icon. */
function isCongregationalMetric(metric: string | undefined, label: string) {
  return (
    metric === "PRAYER_MOSQUE" ||
    !!metric?.includes("CONGREGATION") ||
    /congregation/i.test(label)
  );
}

/** Not sent by the backend; fixed copy from the design. */
const CONGREGATIONAL_SUBTEXT = "Based on your Five Daily Prayers goal data.";

type LeaderboardToggleRowProps = {
  /** Backend metric key (e.g. PRAYER_DUHA) — picks the icon. */
  metric?: string;
  label: string;
  enabled: boolean;
  canEnable?: boolean;
  onToggle: () => void;
};

/**
 * Figma switch (node 4496:2433 / 2437): 34×14 track at 80% opacity,
 * 20px thumb. Off: grey track + white thumb flush left. On: muted green
 * track + green thumb overhanging the track's right edge by 3px.
 */
const TRACK_WIDTH = 34;
const TRACK_HEIGHT = 14;
const THUMB_SIZE = 20;
const THUMB_OVERHANG_ON = 3;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE + THUMB_OVERHANG_ON;

export function LeaderboardToggleRow({
  metric,
  label,
  enabled,
  canEnable = true,
  onToggle,
}: LeaderboardToggleRowProps) {
  const progress = useSharedValue(enabled ? 1 : 0);
  const displayLabel = useMemo(
    () => prepareFigmaForcedSmallCapsText(label),
    [label],
  );

  useEffect(() => {
    progress.value = withTiming(enabled ? 1 : 0, { duration: 200 });
  }, [enabled, progress]);

  const isCongregational = isCongregationalMetric(metric, label);
  const iconGoal = metric ? METRIC_ICON_GOAL[metric] : undefined;

  const handlePress = () => {
    if (!enabled && !canEnable) return;
    onToggle();
  };

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [Colors.light.unselectedSwtchTrack, Colors.light.switchOnTrackColor],
    ),
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [Colors.light.white, Colors.light.green],
    ),
    transform: [
      {
        translateX: interpolate(progress.value, [0, 1], [0, THUMB_TRAVEL]),
      },
    ],
  }));

  return (
    <Pressable style={styles.row} onPress={handlePress}>
      <View style={styles.labelGroup}>
        <View
          style={[
            styles.iconWrapper,
            iconGoal === "prayer-istikhara" && styles.iconNudgeIstikhara,
            iconGoal === "sadaqah-zakat" && styles.iconNudgeZakat,
          ]}
        >
          {isCongregational ? (
            <CongregationalPrayerIcon size={ms(23)} color={Colors.light.white} />
          ) : (
            getDetailedIbadahIcon(
              iconGoal as GoalId,
              Colors.light.white,
              // A touch larger than the default ms(19) so icons fill the circle.
              ms(22),
            )
          )}
        </View>
        <View style={styles.textGroup}>
          <Text style={styles.label}>{displayLabel}</Text>
          {isCongregational ? (
            <Text style={styles.subtext}>{CONGREGATIONAL_SUBTEXT}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.switchHitArea} pointerEvents="none">
        <View style={styles.switchBox}>
          {/* Sibling (not parent) so the 80% track opacity doesn't fade the thumb. */}
          <Animated.View style={[styles.track, trackStyle]} />
          <Animated.View style={[styles.thumb, thumbStyle]} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.darkgrey,
    borderRadius: 8,
    paddingVertical: 15.5,
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 12,
  },
  labelGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
  },
  /** Same icon circle as DetailedIbadahsProgressCard. */
  iconWrapper: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(16),
    alignItems: "center",
    justifyContent: "center",
    marginRight: ms(12),
    backgroundColor: Colors.light.ibadahIconCircleBg,
  },
  textGroup: {
    flex: 1,
    minWidth: 0,
  },
  // Optical centring, same nudges as DetailedIbadahsProgressCard: these
  // glyphs sit slightly off-centre inside their own artwork.
  iconNudgeIstikhara: {
    paddingTop: 3,
    paddingLeft: 2,
  },
  iconNudgeZakat: {
    paddingRight: 3,
  },
  /** Same title style as DetailedIbadahsProgressCard (15 / 20, forced small caps). */
  label: {
    flexShrink: 1,
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(15),
      lineHeight: ms(20),
      letterSpacing: 0,
      color: Colors.light.white,
    }),
  },
  /** SF Pro Text Medium 10, line-height 100% (design spec). */
  subtext: {
    color: Colors.light.subtext,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 10,
    lineHeight: 10,
    letterSpacing: 0,
    marginTop: 4,
  },
  switchHitArea: {
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  switchBox: {
    width: TRACK_WIDTH + THUMB_OVERHANG_ON,
    height: THUMB_SIZE,
    justifyContent: "center",
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    opacity: 0.8,
  },
  thumb: {
    position: "absolute",
    left: 0,
    top: 0,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    // Figma z1: #919EAB @ 24%, y 1, blur 2.
    shadowColor: Colors.light.unselectedSwtchTrack,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.24,
    shadowRadius: 2,
    elevation: 2,
  },
});
