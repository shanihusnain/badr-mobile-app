import React, { useId, useMemo } from "react";
import { View, Text, StyleSheet, Platform, type ViewStyle } from "react-native";
import Svg, {
  Path,
  Circle,
  Defs,
  Filter,
  FeGaussianBlur,
  G,
} from "react-native-svg";
import {
  Blur,
  Canvas,
  Path as SkiaPath,
  Skia,
} from "@shopify/react-native-skia";
import { Colors } from "@/constants/theme";
import { ms } from "@/src/utils/responsive";
import { fonts } from "@/assets/fonts";
import { GoldenTickIcon } from "@/assets/icons/GoldenTickIcon";
import {
  getProgressGlow,
  PROGRESS_GLOW_LAYERS,
} from "@/src/utils/progressGlow";

export type RingSegment = {
  value: number;
  color: string;
};

interface TaperedCircleBorderProps {
  percentage?: string;
  size?: number;
  borderColor?: string;
  progressColor?: string;
  segments?: RingSegment[];
  children?: React.ReactNode;
  /**
   * - default: core + glow use `progressColor` (home cards, habit rings, etc.)
   * - golden: full white ring with golden bloom
   * - illuminated: white tapered core + GoalProgressCard neon glow
   */
  variant?: "default" | "golden" | "illuminated";
  /** When set with `illuminated`, bloom tint stays this color (e.g. loading = golden). */
  glowColorOverride?: string;
  /**
   * When false, 100% illuminated rings stay a closed circle (no tick at the join).
   * Default true preserves goal progress rings.
   */
  showCompleteCheckIcon?: boolean;
  /** Replaces GoldenTickIcon at 100% (e.g. streak bolt / thumbs badges). */
  completeIcon?: React.ReactNode;
  /**
   * When true with `completeIcon`, show the badge on compact rings (size < 80)
   * where the default tick is normally suppressed.
   */
  allowCompactCompleteIcon?: boolean;
  /**
   * Always-visible 12 o'clock badge (streak bolt / thumbs). Receives the
   * same glow color as the illuminated ring. Overlays the arc start — does
   * not open a tick gap (track + taper stay continuous under the badge).
   */
  ringBadge?: (ctx: {
    size: number;
    glowColor: string;
    percent: number;
  }) => React.ReactNode;
  /** Overrides default center % label size (when no `children`). */
  percentageFontSize?: number;
  style?: ViewStyle;
}

const CX = 40;
const CY = 40;
const RADIUS = 33;
const TRACK_WIDTH = 2;
const CORE_WIDTH = 2.4;
/**
 * Core width for the logging hero ring. Measured from the exported Figma
 * arc: max core ≈ 0.046 × ring radius — a delicate thin line; the wide
 * soft glow is what gives the ring its weight.
 */
const ILLUMINATED_CORE_WIDTH = 0.9;

const FIGMA_GOLDEN = Colors.light.golden;
const GLOW_PAD = 16;
const ILLUMINATED_GLOW_PAD = 36;

/** Soft, generous colored bloom (blurred) — Figma neon look. */
const GLOW_LAYERS = [
  { widthAdd: 3, opacity: 0.1 },
  { widthAdd: 1, opacity: 0.15 },
  { widthAdd: 0.5, opacity: 0.3 },
] as const;
const GLOW_BLUR_STD = 2;

/**
 * Figma taper, measured from the Saving/Saved design:
 * the arc starts as a ~1px line at 12 o'clock (~20% of max width) and
 * thickens linearly with the ABSOLUTE angle traveled, reaching full width
 * around 3 o'clock. It then holds full width to the head, which ends in a
 * rounded cap. Short arcs therefore stay thin along their length.
 *
 * The ramp is mirrored on both sides of 12 o'clock: thin at the top on
 * either side, full width across the bottom. Near-complete arcs (74%+) taper
 * their head back down as it approaches the top, so 99% and 100% match.
 */
const ILLUMINATED_RAMP_DEG = 95;
const ILLUMINATED_MIN_SCALE = 0.2;
/** Outline samples along the ribbon (per edge). */
const RIBBON_SAMPLES = 64;
/** Samples for the rounded head cap. */
const CAP_SAMPLES = 10;

export function parsePercent(value?: string | number): number {
  const n = Number.parseFloat(String(value ?? "0").replace("%", ""));
  if (Number.isNaN(n)) return 0;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function getGlowSlab(percent: number): 0 | 1 | 2 | 3 {
  if (percent <= 0) return 0;
  if (percent <= 33) return 1;
  if (percent <= 66) return 2;
  return 3;
}

export function getIlluminationGlowColor(percent: number): string {
  return getProgressGlow(percent).glow;
}

function polarToCartesian(r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

/** Arc stroke path clockwise from `startDeg` for `sweepDeg` degrees. */
function arcPath(r: number, startDeg: number, sweepDeg: number): string {
  const clamped = Math.min(Math.max(sweepDeg, 0.01), 359.999);
  const start = polarToCartesian(r, startDeg);
  const end = polarToCartesian(r, startDeg + clamped);
  const largeArc = clamped > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

/**
 * Stroke width at `angleDeg` (clockwise from 12 o'clock), ramped by the
 * distance from 12 o'clock on either side. Comet arcs thicken from the tail
 * and, past ~74%, thin again as the head returns toward the top — matching
 * the mirrored track and the 100% ring (no blunt full-width head at 90%+).
 */
function illuminatedWidthAt(
  angleDeg: number,
  maxWidth: number,
  minScale: number,
): number {
  const fromTop = Math.min(angleDeg, 360 - angleDeg);
  const ramp = Math.min(1, Math.max(0, fromTop) / ILLUMINATED_RAMP_DEG);
  return maxWidth * (minScale + (1 - minScale) * ramp);
}

/**
 * Single closed path outlining the tapered arc: outer edge out,
 * rounded head cap, inner edge back. Being ONE filled shape (per layer),
 * it can never self-overlap — no beading at any percentage.
 */
function taperedRibbonPath(
  sweepDeg: number,
  maxWidth: number,
  startDeg = 0,
  capTail = false,
  fullRing = false,
): string {
  const sweep = Math.min(Math.max(sweepDeg, 0.01), 359.99);
  const n = Math.max(24, Math.min(RIBBON_SAMPLES, Math.ceil(sweep / 3) + 8));
  const toRad = Math.PI / 180;
  // Short badge arcs keep a thicker tail so they stay visible past the badge.
  const minScale =
    capTail && !fullRing ? 0.75 : ILLUMINATED_MIN_SCALE;
  const widthAt = (angleDeg: number) =>
    illuminatedWidthAt(angleDeg, maxWidth, minScale);

  // Angle measured clockwise from 12 o'clock.
  const point = (angleDeg: number, radialOffset: number) => {
    const a = angleDeg * toRad;
    const r = RADIUS + radialOffset;
    return { x: CX + r * Math.sin(a), y: CY - r * Math.cos(a) };
  };

  const outer: { x: number; y: number }[] = [];
  const inner: { x: number; y: number }[] = [];
  for (let i = 0; i <= n; i += 1) {
    const t = i / n;
    const angle = startDeg + t * sweep;
    const half = widthAt(angle) / 2;
    outer.push(point(angle, half));
    inner.push(point(angle, -half));
  }

  const headAngle = startDeg + sweep;
  const headRad = headAngle * toRad;
  const sinH = Math.sin(headRad);
  const cosH = Math.cos(headRad);
  const head = { x: CX + RADIUS * sinH, y: CY - RADIUS * cosH };
  const headRadial = { x: sinH, y: -cosH };
  const headTangent = { x: cosH, y: sinH };
  const capHalf = widthAt(headAngle) / 2;
  const headCap: { x: number; y: number }[] = [];
  for (let i = 1; i < CAP_SAMPLES; i += 1) {
    const a = (i / CAP_SAMPLES) * Math.PI;
    headCap.push({
      x:
        head.x +
        capHalf * (headRadial.x * Math.cos(a) + headTangent.x * Math.sin(a)),
      y:
        head.y +
        capHalf * (headRadial.y * Math.cos(a) + headTangent.y * Math.sin(a)),
    });
  }

  const tailCap: { x: number; y: number }[] = [];
  if (capTail) {
    const startRad = startDeg * toRad;
    const sinS = Math.sin(startRad);
    const cosS = Math.cos(startRad);
    const tail = { x: CX + RADIUS * sinS, y: CY - RADIUS * cosS };
    const tailRadial = { x: sinS, y: -cosS };
    const tailTangent = { x: cosS, y: sinS };
    const tailHalf = widthAt(startDeg) / 2;
    for (let i = 1; i < CAP_SAMPLES; i += 1) {
      const a = (i / CAP_SAMPLES) * Math.PI;
      // Inner → counter-clockwise → outer, to close the ribbon.
      tailCap.push({
        x:
          tail.x +
          tailHalf *
            (-tailRadial.x * Math.cos(a) - tailTangent.x * Math.sin(a)),
        y:
          tail.y +
          tailHalf *
            (-tailRadial.y * Math.cos(a) - tailTangent.y * Math.sin(a)),
      });
    }
  }

  const pts = [...outer, ...headCap, ...inner.reverse(), ...tailCap];
  return `M ${pts
    .map((p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
    .join(" L ")} Z`;
}

/** Path glyph sits inset in the 22×22 viewBox (drawn ~4–18). */
const TICK_PATH_INSET = 14 / 22;

function useScaledPath(d: string | undefined, scale: number, translate = 0) {
  return useMemo(() => {
    if (!d) return null;
    const path = Skia.Path.MakeFromSVGString(d);
    if (!path) return null;
    const builder = Skia.PathBuilder.MakeFromPath(path).transform(
      Skia.Matrix().scale(scale, scale),
    );
    if (translate) {
      builder.offset(translate, translate);
    }
    return builder.build();
  }, [d, scale, translate]);
}

function NeonFill({
  path,
  color,
  opacity,
  blur,
}: {
  path: ReturnType<typeof Skia.Path.MakeFromSVGString>;
  color: string;
  opacity?: number;
  blur?: number;
}) {
  if (!path) return null;
  if (blur) {
    return (
      <SkiaPath path={path} color={color} opacity={opacity ?? 1} style="fill">
        <Blur blur={blur} mode="decal" />
      </SkiaPath>
    );
  }
  return (
    <SkiaPath path={path} color={color} opacity={opacity ?? 1} style="fill" />
  );
}

/** Same 3-blur + white core stack as GoalProgressCard, on the Figma comet path. */
function IlluminatedProgressGlow({
  sweep,
  percent,
  canvasSize,
  canvasOffset,
  contentSize,
  openAtTop = false,
  topGapDeg = 0,
  blurScale = 1,
  coreWidthScale = 1,
  glowColorOverride,
}: {
  sweep: number;
  percent: number;
  canvasSize: number;
  canvasOffset: number;
  contentSize?: number;
  openAtTop?: boolean;
  topGapDeg?: number;
  blurScale?: number;
  /** Thickens the illuminated ribbon (useful for short streak arcs). */
  coreWidthScale?: number;
  glowColorOverride?: string;
}) {
  const gapDeg = openAtTop ? Math.max(8, topGapDeg) : 0;
  const startDeg = gapDeg / 2;
  const arcSweep = openAtTop
    ? Math.min(Math.max(sweep - gapDeg, 0.01), 360 - gapDeg)
    : sweep;
  const fullRing = sweep >= 359.5;
  const ringSize = contentSize ?? canvasSize;
  const origin = (canvasSize - ringSize) / 2;
  const scale = ringSize / 80;
  const progressGlow = getProgressGlow(percent);
  const glow = glowColorOverride ?? progressGlow.glow;
  const radius = progressGlow.radius;
  const coreWidth = ILLUMINATED_CORE_WIDTH * coreWidthScale;
  const capTail = openAtTop || fullRing;
  const glowD =
    arcSweep <= 0
      ? undefined
      : taperedRibbonPath(
          arcSweep,
          coreWidth * 3.4,
          startDeg,
          capTail,
          fullRing,
        );
  const coreD =
    arcSweep <= 0
      ? undefined
      : taperedRibbonPath(arcSweep, coreWidth, startDeg, capTail, fullRing);
  const glowPath = useScaledPath(glowD, scale, origin);
  const corePath = useScaledPath(coreD, scale, origin);
  const blur = (mul: number) => radius * mul * blurScale;

  return (
    <Canvas
      opaque={false}
      pointerEvents="none"
      style={[
        styles.svg,
        {
          width: canvasSize,
          height: canvasSize,
          top: canvasOffset,
          left: canvasOffset,
          zIndex: 1,
        },
      ]}
    >
      {PROGRESS_GLOW_LAYERS.map((layer) => (
        <NeonFill
          key={`glow-arc-${layer.blurMul}`}
          path={glowPath}
          color={glow}
          opacity={layer.opacity}
          blur={blur(layer.blurMul)}
        />
      ))}
      <NeonFill path={corePath} color={Colors.light.white} />
    </Canvas>
  );
}

function GoldenNativeGlow({ size }: { size: number }) {
  if (Platform.OS !== "ios") return null;

  return (
    <>
      {[5, 15, 25].map((radius) => (
        <View
          key={`native-glow-${radius}`}
          pointerEvents="none"
          style={[
            styles.nativeGlowDisc,
            {
              top: size / 2 - 1,
              left: size / 2 - 1,
              shadowColor: FIGMA_GOLDEN,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 1,
              shadowRadius: radius,
            },
          ]}
        />
      ))}
    </>
  );
}

function renderSegmentArc({
  arcD,
  color,
  blurId,
  glowStrength,
  withGlow,
  withHighlight,
}: {
  arcD: string;
  color: string;
  blurId: string;
  glowStrength: number;
  withGlow: boolean;
  withHighlight: boolean;
}) {
  return (
    <>
      {withGlow ? (
        <G filter={`url(#${blurId})`}>
          {GLOW_LAYERS.map((layer, index) => (
            <Path
              key={`glow-${index}`}
              d={arcD}
              stroke={color}
              strokeWidth={CORE_WIDTH + layer.widthAdd}
              strokeLinecap="round"
              fill="none"
              opacity={Math.min(1, layer.opacity * glowStrength)}
            />
          ))}
        </G>
      ) : null}

      <Path
        d={arcD}
        stroke={color}
        strokeWidth={CORE_WIDTH}
        strokeLinecap="round"
        fill="none"
      />

      {withHighlight ? (
        <Path
          d={arcD}
          stroke={Colors.light.white}
          strokeWidth={CORE_WIDTH * 0.45}
          strokeLinecap="round"
          fill="none"
          opacity={0.65}
        />
      ) : null}
    </>
  );
}

function buildSegmentArcs(segments: RingSegment[], segmentTotal: number) {
  let priorSweep = 0;

  return segments.flatMap((segment) => {
    const segmentSweep = (segment.value / segmentTotal) * 360;
    if (segmentSweep <= 0) return [];

    const arc = {
      arcD: arcPath(RADIUS, priorSweep, segmentSweep),
      color: segment.color,
      withGlow: segment.color === Colors.light.green && segment.value > 0,
      withHighlight: segment.color === Colors.light.green && segment.value > 0,
    };
    priorSweep += segmentSweep;
    return [arc];
  });
}

export const TaperedCircleBorder: React.FC<TaperedCircleBorderProps> = ({
  percentage,
  size = 70,
  borderColor = Colors.light.inactiveTaperedBorder,
  progressColor,
  segments,
  children,
  variant = "default",
  glowColorOverride,
  showCompleteCheckIcon = true,
  completeIcon,
  allowCompactCompleteIcon = false,
  ringBadge,
  percentageFontSize,
  style,
}) => {
  const isGolden = variant === "golden";
  const isIlluminated = variant === "illuminated";
  const percent = parsePercent(percentage);
  const segmentTotal =
    segments?.reduce((sum, segment) => sum + segment.value, 0) ?? 0;
  // Segments keep the existing multi-color path; illuminated is for solid arcs only.
  const useSegments = !isGolden && !isIlluminated && segmentTotal > 0;
  const slab = isGolden ? 3 : getGlowSlab(percent);
  const progressGlow = getProgressGlow(percent);

  const glowColor = isGolden
    ? FIGMA_GOLDEN
    : isIlluminated
      ? (glowColorOverride ?? progressGlow.glow)
      : progressColor;
  const coreColor = isGolden ? Colors.light.white : progressColor;
  const showArc = isGolden || isIlluminated || (percent > 0 && !!progressColor);
  const hasGlow = !!glowColor && slab > 0;

  // Higher percentage → stronger bloom (non-illuminated only).
  const glowStrength = isGolden ? 1 : 0.6 + (slab / 3) * 0.4;
  const sweep = isGolden ? 360 : (percent / 100) * 360;

  const uid = useId().replace(/:/g, "");
  const blurId = `glowBlur-${uid}`;

  // Compact rings get softer Skia neon + smaller glow pad.
  // Home category rings scale with screen width (~70 on SE, ~82 on Pro Max);
  // keep the cutoff above Pro Max home size so they don't suddenly switch to
  // full hero bloom (blurScale 1 / pad 36), which looks overblown on device.
  // Hero rings (logging 110+, overview 160+) stay on the full illuminated path.
  const compactIlluminated = isIlluminated && size < 100;
  const glowPad = isIlluminated
    ? compactIlluminated
      ? Math.max(10, Math.round(size * 0.32))
      : ILLUMINATED_GLOW_PAD
    : GLOW_PAD;
  const svgSize = size + glowPad * 2;
  const svgOffset = -glowPad;
  const trackSize = compactIlluminated ? size : svgSize;
  const trackOffset = compactIlluminated ? 0 : svgOffset;
  const useSvgGlowFilter = !isIlluminated && hasGlow;
  const radiusPx = (RADIUS / 80) * (compactIlluminated ? size : svgSize);
  const arcD = arcPath(RADIUS, 0, sweep);
  const segmentArcs =
    useSegments && segments ? buildSegmentArcs(segments, segmentTotal) : [];
  const showRingBadge = typeof ringBadge === "function";
  // Check + top gap: 100% illuminated rings only. Never at 99% or below.
  const allowCompactBadge = allowCompactCompleteIcon && completeIcon != null;
  const showCompleteCheck =
    !showRingBadge &&
    showCompleteCheckIcon &&
    isIlluminated &&
    (!compactIlluminated || allowCompactBadge) &&
    percent === 100;
  // Leave a gap at 12 o'clock so ring ends meet the streak badge edges.
  const openAtTop = showCompleteCheck || showRingBadge;
  // Keep badge small enough that short (1/7) tapers remain visible past it.
  const checkSize = showRingBadge
    ? Math.max(24, Math.round(size * 0.34))
    : Math.max(28, Math.round(size * (34 / 174)));
  const visualTickPx = checkSize * TICK_PATH_INSET;
  // Arc gap slightly smaller than the glyph so both ends tuck into the icon.
  const checkGapDeg = ((visualTickPx * 1.2) / (2 * Math.PI * radiusPx)) * 360;
  const checkTop = size / 2 - radiusPx - checkSize / 2;
  const badgeGlowColor = glowColor ?? Colors.light.white;
  const showTrack = !isGolden && !useSegments && !showCompleteCheck;

  return (
    <View style={[styles.wrapper, { width: size, height: size }, style]}>
      {isGolden && <GoldenNativeGlow size={size} />}

      <Svg
        width={trackSize}
        height={trackSize}
        viewBox="0 0 80 80"
        style={[styles.svg, { top: trackOffset, left: trackOffset, zIndex: 0 }]}
      >
        {useSvgGlowFilter ? (
          <Defs>
            <Filter id={blurId} x="-20%" y="-20%" width="140%" height="140%">
              <FeGaussianBlur in="SourceGraphic" stdDeviation={GLOW_BLUR_STD} />
            </Filter>
          </Defs>
        ) : null}

        {showTrack ? (
          isIlluminated ? (
            <Path
              d={taperedRibbonPath(
                showRingBadge ? 360 - checkGapDeg : 359.99,
                ILLUMINATED_CORE_WIDTH * (showRingBadge ? 2.2 : 1),
                showRingBadge ? checkGapDeg / 2 : 0,
                true,
                true,
              )}
              fill={borderColor}
            />
          ) : showRingBadge ? (
            <Path
              d={arcPath(RADIUS, checkGapDeg / 2, 360 - checkGapDeg)}
              stroke={borderColor}
              strokeWidth={TRACK_WIDTH}
              fill="none"
            />
          ) : (
            <Circle
              cx={CX}
              cy={CY}
              r={RADIUS}
              stroke={borderColor}
              strokeWidth={TRACK_WIDTH}
              fill="none"
            />
          )
        ) : null}

        {useSegments
          ? segmentArcs.map((segment, index) => (
              <G key={`segment-${index}`}>
                {renderSegmentArc({
                  arcD: segment.arcD,
                  color: segment.color,
                  blurId,
                  glowStrength,
                  withGlow: segment.withGlow && hasGlow,
                  withHighlight: segment.withHighlight,
                })}
              </G>
            ))
          : null}

        {!isIlluminated && !useSegments && hasGlow ? (
          <G filter={`url(#${blurId})`}>
            {GLOW_LAYERS.map((layer, index) => (
              <Path
                key={`glow-${index}`}
                d={arcD}
                stroke={glowColor}
                strokeWidth={CORE_WIDTH + layer.widthAdd}
                strokeLinecap="round"
                fill="none"
                opacity={Math.min(1, layer.opacity * glowStrength)}
              />
            ))}
          </G>
        ) : null}

        {!isIlluminated && !useSegments && showArc ? (
          <Path
            d={arcD}
            stroke={coreColor}
            strokeWidth={CORE_WIDTH}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}

        {!isIlluminated && !useSegments && showArc && !isGolden ? (
          <Path
            d={arcD}
            stroke={Colors.light.white}
            strokeWidth={CORE_WIDTH * 0.45}
            strokeLinecap="round"
            fill="none"
            opacity={0.65}
          />
        ) : null}
      </Svg>

      {isIlluminated && showArc && hasGlow && glowColor ? (
        <IlluminatedProgressGlow
          sweep={sweep}
          percent={percent}
          canvasSize={svgSize}
          canvasOffset={svgOffset}
          contentSize={compactIlluminated ? size : svgSize}
          openAtTop={openAtTop}
          topGapDeg={checkGapDeg}
          blurScale={
            showRingBadge ? 0.9 : compactIlluminated ? 0.5 : 1
          }
          coreWidthScale={showRingBadge ? 2.2 : 1}
          glowColorOverride={glowColorOverride ?? badgeGlowColor}
        />
      ) : null}

      {showRingBadge ? (
        <View
          style={[styles.completeCheck, { top: checkTop }]}
          pointerEvents="none"
        >
          {ringBadge({
            size: checkSize,
            glowColor: badgeGlowColor,
            percent,
          })}
        </View>
      ) : showCompleteCheck ? (
        <View
          style={[styles.completeCheck, { top: checkTop }]}
          pointerEvents="none"
        >
          {completeIcon ?? <GoldenTickIcon size={checkSize} />}
        </View>
      ) : null}

      <View
        style={[styles.textContainer, { width: size, height: size }]}
        pointerEvents="box-none"
      >
        {children ? (
          children
        ) : (
          <View style={styles.percentageRow}>
            <Text
              style={[
                styles.percentageText,
                percentageFontSize != null && { fontSize: percentageFontSize },
              ]}
            >
              {percent}
            </Text>
            <Text
              style={[
                styles.percentageSymbol,
                percentageFontSize != null && {
                  fontSize: Math.max(8, Math.round(percentageFontSize * 0.55)),
                },
              ]}
            >
              %
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    justifyContent: "center",
    alignItems: "center",
    overflow: "visible",
  },
  completeCheck: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 4,
  },
  svg: {
    position: "absolute",
  },
  nativeGlowDisc: {
    position: "absolute",
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: FIGMA_GOLDEN,
  },
  textContainer: {
    position: "absolute",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  percentageRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
  },
  percentageText: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontFamily: fonts.primary.bold,
  },
  percentageSymbol: {
    color: Colors.light.white,
    fontSize: ms(9),
    fontFamily: fonts.primary.bold,
    marginLeft: 0.5,
  },
});
