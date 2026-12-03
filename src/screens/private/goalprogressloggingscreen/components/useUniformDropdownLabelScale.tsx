import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type TextStyle,
} from "react-native";

/** Never shrink below this; past it the label ellipsizes instead. */
const MIN_SCALE = 0.7;
/** Guard against sub-pixel rounding between measure pass and real render. */
const FIT_SAFETY_PX = 2;

type Variants<K extends string> = Record<K, TextStyle>;

/**
 * One shared font scale for every label in a dropdown, so all options (and the
 * trigger) render at the same size. The scale is driven by the longest label:
 * if it fits at the design size nothing changes; otherwise every label shrinks
 * by the same factor (instead of per-label `adjustsFontSizeToFit`, which made
 * long options visibly smaller than short ones).
 *
 * - `variants`: each text style labels are shown in (e.g. trigger + menu item).
 * - Render `measureLayer` once inside the component (invisible).
 * - Attach `onSlotLayout(key)` to the real label `<Text>` (it must have `flex: 1`)
 *   so we know the width actually available for that variant.
 * - Apply `fontStyle(key)` on top of the base style.
 */
export function useUniformDropdownLabelScale<K extends string>(
  labels: string[],
  variants: Variants<K>,
) {
  const keys = Object.keys(variants) as K[];
  const textWidths = useRef<Record<string, number>>({});
  const [maxTextWidth, setMaxTextWidth] = useState<Partial<Record<K, number>>>(
    {},
  );
  const [slotWidth, setSlotWidth] = useState<Partial<Record<K, number>>>({});

  const onMeasureText = useCallback(
    (key: K, label: string) => (e: LayoutChangeEvent) => {
      textWidths.current[`${key}::${label}`] = e.nativeEvent.layout.width;
      const widest = Math.max(
        0,
        ...Object.entries(textWidths.current)
          .filter(([id]) => id.startsWith(`${key}::`))
          .map(([, w]) => w),
      );
      setMaxTextWidth((prev) =>
        prev[key] === widest ? prev : { ...prev, [key]: widest },
      );
    },
    [],
  );

  const onSlotLayout = useCallback(
    (key: K) => (e: LayoutChangeEvent) => {
      const w = Math.floor(e.nativeEvent.layout.width);
      setSlotWidth((prev) => (prev[key] === w ? prev : { ...prev, [key]: w }));
    },
    [],
  );

  /** Smallest fit ratio across variants, so trigger and menu stay in proportion. */
  const scale = useMemo(() => {
    let s = 1;
    for (const key of keys) {
      const text = maxTextWidth[key];
      const slot = slotWidth[key];
      if (!text || !slot) continue;
      s = Math.min(s, (slot - FIT_SAFETY_PX) / text);
    }
    return Math.max(MIN_SCALE, Math.min(1, s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxTextWidth, slotWidth]);

  const fontStyle = useCallback(
    (key: K): TextStyle => {
      const base = StyleSheet.flatten(variants[key]);
      if (scale === 1 || base.fontSize == null) return {};
      return {
        fontSize: base.fontSize * scale,
        ...(base.letterSpacing != null
          ? { letterSpacing: base.letterSpacing * scale }
          : null),
      };
    },
    [scale, variants],
  );

  /** True once a variant's available width is known (menu can render final size). */
  const isSlotMeasured = useCallback(
    (key: K) => slotWidth[key] != null,
    [slotWidth],
  );

  const measureLayer = (
    <View style={measureStyles.layer} pointerEvents="none">
      {keys.map((key) =>
        labels.map((label) => (
          <Text
            key={`${key}::${label}`}
            style={[variants[key], measureStyles.intrinsic]}
            numberOfLines={1}
            onLayout={onMeasureText(key, label)}
          >
            {label}
          </Text>
        )),
      )}
    </View>
  );

  return { scale, fontStyle, onSlotLayout, isSlotMeasured, measureLayer };
}

const measureStyles = StyleSheet.create({
  layer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 2000,
    opacity: 0,
    alignItems: "flex-start",
  },
  // Intrinsic width: override `flex: 1` from the real label styles.
  intrinsic: {
    flex: 0,
    flexGrow: 0,
    flexShrink: 0,
    alignSelf: "flex-start",
  },
});
