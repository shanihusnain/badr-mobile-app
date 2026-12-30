import { Colors } from "@/constants/theme";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet } from "react-native";
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
  SharedValue,
} from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import { ms } from "@/src/utils/responsive";

// ── Types ─────────────────────────────────────────────────────────────────────

type SwitchSize = "default" | "small";

interface SwitchProps {
  value: SharedValue<boolean>;
  onPress: () => void;
  style?: object;
  duration?: number;
  trackColors?: { on: string; off: string };
  thumbColors?: { on: string; off: string };
  /**
   * Track border per state. Defaults to the design (green ON, white OFF) when
   * the caller keeps the default track colours; callers with their own
   * `trackColors` get no border unless they pass this.
   */
  borderColors?: { on: string; off: string };
  size?: SwitchSize;
  isLoading?: boolean;
}

const SWITCH_DIMENSIONS: Record<
  SwitchSize,
  {
    trackWidth: number;
    trackHeight: number;
    thumbSize: number;
    borderWidth: number;
  }
> = {
  default: {
    trackWidth: ms(50),
    trackHeight: ms(20),
    thumbSize: ms(28),
    borderWidth: ms(1.5),
  },
  small: {
    trackWidth: ms(38),
    trackHeight: ms(14),
    thumbSize: ms(20),
    borderWidth: ms(1),
  },
};

// Figma toggle: dark grey track in both states, green border + thumb when ON,
// white border + thumb when OFF.
const DESIGN_TRACK_COLOR = "#535353";
const DESIGN_TRACK_COLORS = { on: DESIGN_TRACK_COLOR, off: DESIGN_TRACK_COLOR };
const DESIGN_BORDER_COLORS = { on: Colors.light.green, off: Colors.light.white };

// ── Component ─────────────────────────────────────────────────────────────────

export const SwitchButton = ({
  value,
  onPress,
  style,
  duration = 300,
  trackColors: trackColorsProp,
  borderColors: borderColorsProp,
  thumbColors = {
    on: Colors.light.green,
    off: Colors.light.white,
  },
  size = "default",
  isLoading = false,
}: SwitchProps) => {
  const { i18n } = useTranslation();
  const isRtl = i18n.language === "ar";
  const trackColors = trackColorsProp ?? DESIGN_TRACK_COLORS;
  const borderColors =
    borderColorsProp ?? (trackColorsProp ? undefined : DESIGN_BORDER_COLORS);
  const { trackWidth, trackHeight, thumbSize, borderWidth: designBorder } =
    SWITCH_DIMENSIONS[size];
  const borderWidth = borderColors ? designBorder : 0;
  const thumbOffset = (thumbSize - trackHeight) / 2;
  const travel = trackWidth - thumbSize;

  // Smooth 0 → 1 progress driven by the boolean shared value
  const progress = useDerivedValue(() =>
    withTiming(value.value ? 1 : 0, { duration }),
  );

  const trackAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [trackColors.off, trackColors.on],
    ),
    ...(borderColors
      ? {
          borderColor: interpolateColor(
            progress.value,
            [0, 1],
            [borderColors.off, borderColors.on],
          ),
        }
      : null),
  }));

  const thumbAnimatedStyle = useAnimatedStyle(() => {
    // In RTL, the track's default layout places the thumb on the physical right (start).
    // A negative translateX moves it to the left (ON state).
    const translateAmount = isRtl ? -travel : travel;
    return {
      transform: [
        {
          translateX: interpolate(progress.value, [0, 1], [0, translateAmount]),
        },
      ],
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        [thumbColors.off, thumbColors.on],
      ),
    };
  });

  return (
    <Pressable onPress={isLoading ? undefined : onPress}>
      <Animated.View
        style={[
          styles.track,
          {
            width: trackWidth,
            height: trackHeight,
            borderRadius: trackHeight / 2,
            borderWidth,
          },
          style,
          trackAnimatedStyle,
        ]}
      >
        <Animated.View
          style={[
            styles.thumb,
            {
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              // Absolute children sit inside the border; offset by it so the
              // thumb stays centred on the track's outer edge.
              top: -thumbOffset - borderWidth,
              start: -borderWidth,
            },
            thumbAnimatedStyle,
          ]}
        />
        {isLoading && (
          <ActivityIndicator size="small" color={Colors.light.white} />
        )}
      </Animated.View>
    </Pressable>
  );
};

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  track: {
    justifyContent: "center",
    overflow: "visible",
  },
  thumb: {
    position: "absolute",
    shadowColor: Colors.light.blackBackground,
    shadowOffset: { width: 0, height: ms(2) },
    shadowOpacity: 0.25,
    shadowRadius: ms(3),
    elevation: 3,
  },
});
