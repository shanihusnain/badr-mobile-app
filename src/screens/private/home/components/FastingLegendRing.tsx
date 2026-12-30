import { StyleSheet, View, type ViewStyle } from "react-native";

const DEFAULT_RING_SIZE = 10;

type FastingLegendRingProps = {
  color: string;
  completed?: boolean;
  size?: number;
};

/** Figma completed: solid disc + same-color outer stroke with a clear gap. */
function getCompletedOuterStyle(size: number, color: string): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 1,
    borderColor: color,
    backgroundColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  };
}

function getCompletedInnerStyle(size: number, color: string): ViewStyle {
  // Match calendar COMPLETED_DOT / RING ratio (~18/24).
  // Keep the gap even on both sides (size - 2×border - inner) so the disc
  // sits exactly centred instead of half a pixel off.
  let inner = Math.max(4, Math.round(size * 0.7));
  if ((size - 2 - inner) % 2 !== 0) inner -= 1;
  return {
    width: inner,
    height: inner,
    borderRadius: inner / 2,
    backgroundColor: color,
  };
}

/** Figma planned legend: solid hollow ring (not dashed). */
function getPlannedRingStyle(size: number, color: string): ViewStyle {
  return {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor: "transparent",
    borderWidth: 1.25,
    borderColor: color,
  };
}

export function FastingLegendRing({
  color,
  completed = false,
  size = DEFAULT_RING_SIZE,
}: FastingLegendRingProps) {
  if (completed) {
    return (
      <View
        style={[styles.ring, getCompletedOuterStyle(size, color)]}
        accessibilityElementsHidden
        importantForAccessibility="no"
      >
        <View style={getCompletedInnerStyle(size, color)} />
      </View>
    );
  }

  return (
    <View
      style={[styles.ring, getPlannedRingStyle(size, color)]}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    flexShrink: 0,
  },
});
