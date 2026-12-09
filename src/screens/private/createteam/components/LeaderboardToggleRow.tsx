import { Colors } from "@/constants/theme";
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

type LeaderboardToggleRowProps = {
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
      <Text style={styles.label}>{displayLabel}</Text>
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
  label: {
    flex: 1,
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: 14,
      letterSpacing: 0,
      color: Colors.light.white,
    }),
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
