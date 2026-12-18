import React, { useCallback, useMemo, useState } from "react";
import {
  Dimensions,
  type LayoutChangeEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  type TextLayoutEventData,
  View,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { ms, s } from "@/src/utils/responsive";
import { CategoryRingChevronIcon } from "@/assets/icons";

/** Figma: visible ring is 76 tall on an 812 tall artboard. */
const DESIGN_RING_VISIBLE = 76;
const DESIGN_SCREEN_HEIGHT = 812;
/** TaperedCircleBorder draws its circle at 66/80 of the `size` box. */
const RING_VISIBLE_RATIO = 66 / 80;
const heightScale = Math.min(
  1.15,
  Math.max(0.9, Dimensions.get("window").height / DESIGN_SCREEN_HEIGHT),
);
/** Figma: 13.8 between neighbouring visible rings, scaled like the ring. */
const RING_GAP = 13.8 * heightScale;
const RING_COUNT = 4;
/** Home content width (same as CARD_WIDTH in home styles). */
const ROW_CONTENT_WIDTH = Dimensions.get("window").width - ms(32);
/** Breathing room each side used to cap ring size so four rings + gaps fit. */
const ROW_EDGE_INSET = ms(6);
/** Shifts the large ring group left of center. */
const ROW_SHIFT_X = ms(6);
/** Home scroll view's side padding; the backdrop bleeds into it. */
const SCREEN_GUTTER = 16;
const MAX_VISIBLE_FOR_WIDTH =
  (ROW_CONTENT_WIDTH - ROW_EDGE_INSET * 2 - RING_GAP * (RING_COUNT - 1)) /
  RING_COUNT;
/** Capped below TaperedCircleBorder's compact-glow cutoff (size < 100). */
export const HOME_RING_SIZE_LARGE = Math.min(
  99,
  Math.floor(
    Math.min(DESIGN_RING_VISIBLE * heightScale, MAX_VISIBLE_FOR_WIDTH) /
      RING_VISIBLE_RATIO,
  ),
);
export const HOME_RING_SIZE_SMALL = s(32);
/** Scroll distance (after the row pins) over which rings shrink to the bar. */
export const HOME_RING_COLLAPSE_RANGE = 140;

const RING_VISIBLE = HOME_RING_SIZE_LARGE * RING_VISIBLE_RATIO;
const RING_PITCH = RING_VISIBLE + RING_GAP;
const UNDER_LABEL_GAP = ms(3);
const UNDER_LABEL_H = ms(20);
/** Fixed row height — sized for the large state so layout never changes. */
const LARGE_ROW_H = HOME_RING_SIZE_LARGE + UNDER_LABEL_GAP + UNDER_LABEL_H;
const COMPACT_PAD_V = ms(8);
const COMPACT_PAD_H = ms(10);
const COMPACT_BAR_H = HOME_RING_SIZE_SMALL + COMPACT_PAD_V * 2;
const SIDE_LABEL_GAP = ms(6);
const COMPACT_MIN_SPACING = ms(4);
const COMPACT_MIN_LABEL_SCALE = 0.75;
/** Precomputed — `ms` cannot run inside Reanimated worklets. */
const LABEL_SHIFT = ms(8);
const SIDE_LABEL_FALLBACK_W = ms(56);
const SIDE_LABEL_FALLBACK_H = ms(14);
const SMALL_TO_LARGE = HOME_RING_SIZE_SMALL / HOME_RING_SIZE_LARGE;
/** Crossfade window from the scaled large ring to a native small ring. */
const CROSSFADE_START = 0.75;

export type HomeCategoryRingItem = {
  title: string;
  apiCategory: string;
  percentage: string;
  progressColor: string;
  tier: string;
};

type Props = {
  categories: HomeCategoryRingItem[];
  scrollY: SharedValue<number>;
  /** Content Y where the row sits in the scroll view (its sticky point). */
  pinY: SharedValue<number>;
  language: string;
  labelFor: (title: string) => string;
  onPressCategory: (apiCategory: string) => void;
};

type ItemGeometry = {
  /** Large ring center X within the row. */
  largeCx: number;
  /** Compact ring left X within the row. */
  compactX: number;
  slotLeft: number;
  slotWidth: number;
  /** Under-label row, kept inside the row so the scroll view doesn't clip it. */
  underLabelLeft: number;
  underLabelWidth: number;
  /** Side label width after `labelScale`. */
  labelWidth: number;
  rawLabelWidth: number;
  labelScale: number;
  labelHeight: number;
};

/** Source icon is 6×9; keep its proportions when sizing by height. */
const CHEVRON_ASPECT = 6 / 9;
const CHEVRON_FALLBACK_HEIGHT = ms(9);

function collapseProgress(y: number, pin: number) {
  "worklet";
  if (pin <= 0 || y <= pin) return 0;
  return Math.min(1, (y - pin) / HOME_RING_COLLAPSE_RANGE);
}

function MorphRingItem({
  category,
  label,
  language,
  geometry,
  scrollY,
  pinY,
  collapsed,
  onPress,
}: {
  category: HomeCategoryRingItem;
  label: string;
  language: string;
  geometry: ItemGeometry;
  scrollY: SharedValue<number>;
  pinY: SharedValue<number>;
  collapsed: boolean;
  onPress: () => void;
}) {
  const {
    largeCx,
    compactX,
    slotLeft,
    slotWidth,
    underLabelLeft,
    underLabelWidth,
    labelWidth,
    rawLabelWidth,
    labelScale,
    labelHeight,
  } = geometry;
  const compactCx = compactX + HOME_RING_SIZE_SMALL / 2;
  const compactCy = COMPACT_BAR_H / 2;
  const largeCy = HOME_RING_SIZE_LARGE / 2;

  // Chevron height = the label's rendered small-caps letter height (x-height
  // of the font actually used), measured so it matches on iOS and Android.
  const [chevronHeight, setChevronHeight] = useState(CHEVRON_FALLBACK_HEIGHT);
  const handleLabelTextLayout = useCallback(
    (event: NativeSyntheticEvent<TextLayoutEventData>) => {
      const xHeight = event.nativeEvent.lines[0]?.xHeight ?? 0;
      if (xHeight > 0) setChevronHeight(xHeight);
    },
    [],
  );

  const percentLabel = useMemo(() => {
    const n = Number.parseFloat(String(category.percentage).replace("%", ""));
    return Number.isFinite(n) ? `${Math.round(n)}` : "0";
  }, [category.percentage]);

  const largeRingStyle = useAnimatedStyle(() => {
    const p = collapseProgress(scrollY.value, pinY.value);
    return {
      opacity: interpolate(
        p,
        [CROSSFADE_START, 1],
        [1, 0],
        Extrapolation.CLAMP,
      ),
      transform: [
        { translateX: (compactCx - largeCx) * p },
        { translateY: (compactCy - largeCy) * p },
        { scale: interpolate(p, [0, 1], [1, SMALL_TO_LARGE]) },
      ],
    };
  });

  const smallRingStyle = useAnimatedStyle(() => {
    const p = collapseProgress(scrollY.value, pinY.value);
    // Tracks the large ring's exact center and size so the crossfade is seamless.
    const size = interpolate(
      p,
      [0, 1],
      [HOME_RING_SIZE_LARGE, HOME_RING_SIZE_SMALL],
    );
    return {
      opacity: interpolate(
        p,
        [CROSSFADE_START, 1],
        [0, 1],
        Extrapolation.CLAMP,
      ),
      transform: [
        { translateX: (compactCx - largeCx) * p },
        { translateY: (compactCy - largeCy) * p },
        { scale: size / HOME_RING_SIZE_SMALL },
      ],
    };
  });

  const percentStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      collapseProgress(scrollY.value, pinY.value),
      [0, 0.3],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const underLabelStyle = useAnimatedStyle(() => {
    const p = collapseProgress(scrollY.value, pinY.value);
    return {
      opacity: interpolate(p, [0, 0.35], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(
            p,
            [0, 0.35],
            [0, -LABEL_SHIFT],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const sideLabelStyle = useAnimatedStyle(() => {
    const p = collapseProgress(scrollY.value, pinY.value);
    return {
      opacity: interpolate(p, [0.5, 1], [0, 1], Extrapolation.CLAMP),
      transform: [
        {
          translateX: interpolate(
            p,
            [0.5, 1],
            [LABEL_SHIFT, 0],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const ringLeft = largeCx - HOME_RING_SIZE_LARGE / 2;
  const smallLeft = largeCx - HOME_RING_SIZE_SMALL / 2;
  const smallTop = largeCy - HOME_RING_SIZE_SMALL / 2;

  return (
    <>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          {
            left: ringLeft,
            top: 0,
            width: HOME_RING_SIZE_LARGE,
            height: HOME_RING_SIZE_LARGE,
          },
          largeRingStyle,
        ]}
      >
        <TaperedCircleBorder
          percentage={category.percentage}
          borderColor={Colors.light.grey}
          size={HOME_RING_SIZE_LARGE}
          percentageFontSize={ms(17)}
          variant="illuminated"
        >
          <Animated.View style={[styles.percentRow, percentStyle]}>
            <Text style={styles.percentText}>{percentLabel}</Text>
            <Text style={styles.percentSymbol}>%</Text>
          </Animated.View>
        </TaperedCircleBorder>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          {
            left: smallLeft,
            top: smallTop,
            width: HOME_RING_SIZE_SMALL,
            height: HOME_RING_SIZE_SMALL,
          },
          smallRingStyle,
        ]}
      >
        <TaperedCircleBorder
          percentage={category.percentage}
          borderColor={Colors.light.grey}
          size={HOME_RING_SIZE_SMALL}
          variant="illuminated"
        >
          <View />
        </TaperedCircleBorder>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          styles.underLabelRow,
          {
            left: underLabelLeft,
            width: underLabelWidth,
            top: HOME_RING_SIZE_LARGE + UNDER_LABEL_GAP,
          },
          underLabelStyle,
        ]}
      >
        {/* Text is centered under the ring; the chevron hangs off its end. */}
        <View>
          <Text
            style={styles.underLabel}
            numberOfLines={1}
            onTextLayout={handleLabelTextLayout}
          >
            {prepareFigmaForcedSmallCapsText(label)}
          </Text>
          <View
            style={[
              styles.chevronSlot,
              styles.chevronTrailing,
              language === "ar"
                ? { right: "100%", marginRight: ms(1) }
                : { left: "100%", marginLeft: ms(1) },
            ]}
          >
            <View style={language === "ar" ? styles.chevronIconRtl : undefined}>
              <CategoryRingChevronIcon height={ms(10)} width={ms(8)} />
            </View>
          </View>
        </View>
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          {
            left: compactX + HOME_RING_SIZE_SMALL + SIDE_LABEL_GAP,
            top: compactCy - labelHeight / 2,
            width: labelWidth + 2,
          },
          sideLabelStyle,
        ]}
      >
        {/* Laid out at full width, then scaled, so the text never ellipsizes. */}
        <View
          style={{
            width: rawLabelWidth + 2,
            transformOrigin: "left center",
            transform: [{ scale: labelScale }],
          }}
        >
          <Text style={styles.sideLabel} numberOfLines={1}>
            {prepareFigmaForcedSmallCapsText(label)}
          </Text>
        </View>
      </Animated.View>

      {/* Touch target matches whichever state is showing. */}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={[
          styles.abs,
          collapsed
            ? {
                left: compactX,
                top: 0,
                width: HOME_RING_SIZE_SMALL + SIDE_LABEL_GAP + labelWidth,
                height: COMPACT_BAR_H,
              }
            : { left: slotLeft, top: 0, width: slotWidth, height: LARGE_ROW_H },
        ]}
      />
    </>
  );
}

/**
 * The single home category ring row. Lives inside the home ScrollView as a
 * sticky header child; the scroll view pins it, and scroll progress after the
 * pin morphs it from large rings into the compact bar (transform/opacity only).
 */
export function HomeCategoryRingsMorph({
  categories,
  scrollY,
  pinY,
  language,
  labelFor,
  onPressCategory,
}: Props) {
  const [rowWidth, setRowWidth] = useState(0);
  const [labelSizes, setLabelSizes] = useState<
    Record<string, { w: number; h: number }>
  >({});
  const [collapsed, setCollapsed] = useState(false);

  useAnimatedReaction(
    () => collapseProgress(scrollY.value, pinY.value) > 0.5,
    (current, previous) => {
      if (current !== previous) scheduleOnRN(setCollapsed, current);
    },
  );

  const handleRowLayout = useCallback((e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    setRowWidth((prev) => (prev === w ? prev : w));
  }, []);

  const handleLabelMeasure = useCallback(
    (key: string, e: LayoutChangeEvent) => {
      const { width, height } = e.nativeEvent.layout;
      setLabelSizes((prev) => {
        const cur = prev[key];
        if (
          cur &&
          Math.abs(cur.w - width) < 0.5 &&
          Math.abs(cur.h - height) < 0.5
        ) {
          return prev;
        }
        return { ...prev, [key]: { w: width, h: height } };
      });
    },
    [],
  );

  const geometries = useMemo((): ItemGeometry[] => {
    const count = categories.length;
    if (count === 0 || rowWidth <= 0) return [];
    // Large state: fixed pitch, group centered in the row then nudged left.
    const slotWidth = RING_PITCH;
    const groupWidth = RING_VISIBLE * count + RING_GAP * (count - 1);
    const groupStart = (rowWidth - groupWidth) / 2 - ROW_SHIFT_X;
    const sizes = categories.map((c) => {
      const m = labelSizes[c.apiCategory];
      return {
        w: m?.w ?? SIDE_LABEL_FALLBACK_W,
        h: m?.h ?? SIDE_LABEL_FALLBACK_H,
      };
    });
    // Compact bar: ring + label groups spread edge to edge (space-between).
    // Narrow phones: first bleed into the screen gutters, then shrink labels.
    const ringsWidth = (HOME_RING_SIZE_SMALL + SIDE_LABEL_GAP) * count;
    const labelsWidth = sizes.reduce((a, sz) => a + sz.w, 0);
    const minSpacingTotal = COMPACT_MIN_SPACING * Math.max(0, count - 1);
    const fits = (inner: number) =>
      ringsWidth + labelsWidth + minSpacingTotal <= inner;
    const contentInner = rowWidth - COMPACT_PAD_H * 2;
    const bleed = fits(contentInner) ? 0 : SCREEN_GUTTER;
    const inner = contentInner + bleed * 2;
    const labelScale =
      labelsWidth > 0
        ? Math.max(
            COMPACT_MIN_LABEL_SCALE,
            Math.min(1, (inner - ringsWidth - minSpacingTotal) / labelsWidth),
          )
        : 1;
    const contentWidths = sizes.map(
      (sz) => HOME_RING_SIZE_SMALL + SIDE_LABEL_GAP + sz.w * labelScale,
    );
    const total = contentWidths.reduce((a, b) => a + b, 0);
    const spacing =
      count > 1
        ? Math.max(COMPACT_MIN_SPACING, (inner - total) / (count - 1))
        : 0;
    let x = COMPACT_PAD_H - bleed;
    return categories.map((_, i) => {
      const largeCx = groupStart + RING_PITCH * i + RING_VISIBLE / 2;
      const geometry: ItemGeometry = {
        largeCx,
        compactX: x,
        slotLeft: largeCx - slotWidth / 2,
        slotWidth,
        underLabelLeft: largeCx - slotWidth / 2,
        underLabelWidth: slotWidth,
        labelWidth: sizes[i].w * labelScale,
        rawLabelWidth: sizes[i].w,
        labelScale,
        labelHeight: sizes[i].h,
      };
      x += contentWidths[i] + spacing;
      return geometry;
    });
  }, [categories, labelSizes, rowWidth]);

  const backdropStyle = useAnimatedStyle(() => {
    const p = collapseProgress(scrollY.value, pinY.value);
    // Solid strip that shrinks from the full row to the compact bar height.
    return {
      transform: [{ translateY: -(LARGE_ROW_H - COMPACT_BAR_H) * p }],
    };
  });

  return (
    <View
      style={styles.row}
      onLayout={handleRowLayout}
      pointerEvents="box-none"
    >
      {/* Touchable on purpose (no pointerEvents="none"): it is translated to
          exactly the visible bar, so it blocks taps on content hidden behind
          the bar while the transparent area below passes taps through. */}
      <Animated.View style={[styles.backdrop, backdropStyle]} />

      {/* Hidden measure pass for side-label widths (compact layout). */}
      <View style={styles.measureLayer} pointerEvents="none">
        {categories.map((category) => (
          <Text
            key={`measure-${category.apiCategory}`}
            style={styles.sideLabel}
            numberOfLines={1}
            onLayout={(e) => handleLabelMeasure(category.apiCategory, e)}
          >
            {prepareFigmaForcedSmallCapsText(labelFor(category.title))}
          </Text>
        ))}
      </View>

      {geometries.map((geometry, i) => {
        const category = categories[i];
        return (
          <MorphRingItem
            key={`ring-${category.apiCategory}`}
            category={category}
            label={labelFor(category.title)}
            language={language}
            geometry={geometry}
            scrollY={scrollY}
            pinY={pinY}
            collapsed={collapsed}
            onPress={() => onPressCategory(category.apiCategory)}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: "100%",
    height: LARGE_ROW_H,
  },
  abs: {
    position: "absolute",
  },
  backdrop: {
    position: "absolute",
    left: -SCREEN_GUTTER,
    right: -SCREEN_GUTTER,
    top: 0,
    height: LARGE_ROW_H,
    backgroundColor: Colors.light.blackBackground,
  },
  measureLayer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 2000,
    flexDirection: "row",
    alignItems: "flex-start",
    opacity: 0,
  },
  percentRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  percentText: {
    color: Colors.light.white,
    fontSize: ms(18),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
  percentSymbol: {
    color: Colors.light.white,
    fontSize: ms(12),
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  underLabelRow: {
    height: UNDER_LABEL_H,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: ms(2),
  },
  underLabel: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(14),
      lineHeight: ms(18),
      letterSpacing: ms(0.4),
      color: Colors.light.white,
      textAlign: "center",
    }),
  },
  chevronSlot: {
    width: ms(17.2),
    height: ms(17.2),
    alignItems: "center",
    justifyContent: "center",
  },
  chevronTrailing: {
    position: "absolute",
    top: "50%",
    transform: [{ translateY: ms(-9) }],
  },
  chevronIconRtl: {
    transform: [{ scaleX: -1 }],
  },
  sideLabel: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(12),
      letterSpacing: ms(0.4),
      color: Colors.light.white,
      textAlign: "left",
    }),
  },
});
