import { Colors } from "@/constants/theme";
import { formatHoursToTimeLabel } from "@/src/screens/private/home/timeSpentData";
import type { QuranPastChartItem } from "@/src/screens/private/goalprogressloggingscreen/quranHoursPastAchievementData";
import {
  useFont,
  Canvas,
  Path,
  Skia,
  Circle,
  LinearGradient,
  vec,
} from "@shopify/react-native-skia";
import SecondaryButton from "@/components/atoms/Secondary-button";
import { useCallback, useRef, useState } from "react";
import { View, Text, Pressable } from "react-native";
import {
  CartesianChart,
  StackedBar,
  type ChartBounds,
  type PointsArray,
} from "victory-native";
import { pastAchievementStyles as styles } from "./pastAchievementStyles";
import { ms } from "@/src/utils/responsive";

const DIMMED_BAR_OPACITY = 0.3;
const BAR_HIT_WIDTH = ms(44);
const BAR_CORNER_RADIUS = ms(2);

function getInnerPadding(barCount: number): number {
  if (barCount <= 3) return 0.48;
  if (barCount <= 4) return 0.52;
  return 0.58;
}

function getLabelWidth(barCount: number): number {
  if (barCount <= 3) return ms(76);
  if (barCount <= 4) return ms(62);
  if (barCount <= 6) return ms(52);
  return ms(48);
}

function getClampedLabelLeft(
  x: number,
  labelWidth: number,
  plotLeft: number,
  plotRight: number,
): number {
  return Math.max(
    plotLeft,
    Math.min(x - labelWidth / 2, plotRight - labelWidth),
  );
}

function getBarOpacity(
  barIndex: number,
  selectedBarIndex: number | null,
): number {
  if (selectedBarIndex === null) {
    return 1;
  }

  return selectedBarIndex === barIndex ? 1 : DIMMED_BAR_OPACITY;
}

function getBarRoundedCorners(isBottom: boolean, isTop: boolean) {
  if (isBottom && isTop) {
    return {
      topLeft: BAR_CORNER_RADIUS,
      topRight: BAR_CORNER_RADIUS,
      bottomLeft: BAR_CORNER_RADIUS,
      bottomRight: BAR_CORNER_RADIUS,
    };
  }

  if (isTop) {
    return {
      topLeft: BAR_CORNER_RADIUS,
      topRight: BAR_CORNER_RADIUS,
      bottomLeft: 0,
      bottomRight: 0,
    };
  }

  if (isBottom) {
    return {
      topLeft: 0,
      topRight: 0,
      bottomLeft: BAR_CORNER_RADIUS,
      bottomRight: BAR_CORNER_RADIUS,
    };
  }

  return undefined;
}

type XAxisLabelsProps = {
  barCenterXs: number[];
  chartData: QuranPastChartItem[];
  selectedBarIndex: number | null;
  plotLeft: number;
  plotRight: number;
};

function XAxisLabels({
  barCenterXs,
  chartData,
  selectedBarIndex,
  plotLeft,
  plotRight,
}: XAxisLabelsProps) {
  const labelWidth = getLabelWidth(chartData.length);

  return (
    <View style={styles.xAxisContainer}>
      {chartData.map((item, index) => {
        const x = barCenterXs[index];
        if (x == null) return null;

        const isSelected = selectedBarIndex === index;
        const isDimmed =
          selectedBarIndex !== null && selectedBarIndex !== index;
        const left = getClampedLabelLeft(x, labelWidth, plotLeft, plotRight);

        return (
          <View
            key={`${item.xLabel}-${item.dateLabel}`}
            style={[
              styles.xAxisLabelPosition,
              {
                left,
                width: labelWidth,
              },
              isDimmed && styles.xAxisLabelDimmed,
            ]}
          >
            <Text
              style={[
                styles.xAxisDateLabel,
                isSelected && styles.xAxisDateLabelSelected,
              ]}
              numberOfLines={2}
            >
              {item.dateLabel}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

type ChartStackedBarsProps = {
  completedPoints: PointsArray;
  incompletePoints: PointsArray;
  chartBounds: ChartBounds;
  selectedBarIndex: number | null;
  barCount: number;
  chartKey?: string;
  colors?: [string, string];
  /** Top → bottom gradient for the second series (e.g. Five Daily in-mosque cyan). */
  secondSeriesGradient?: [string, string];
};

function ChartStackedBars({
  completedPoints,
  incompletePoints,
  chartBounds,
  selectedBarIndex,
  barCount,
  chartKey = "",
  colors,
  secondSeriesGradient,
}: ChartStackedBarsProps) {
  const isTimeSpentView = chartKey.includes("completedVsTimeSpent");
  const isInMosqueView = chartKey.includes("inMosqueVsOutOfMosque");
  const isCategoryView = chartKey.includes("completedByCategory");

  let barPoints = [completedPoints, incompletePoints];
  let barColors: [string, string] = colors ?? [
    Colors.light.white,
    "rgba(255, 255, 255, 0.4)",
  ];

  if ((isTimeSpentView || isCategoryView) && !colors) {
    barColors = [Colors.light.white, Colors.light.white];
  } else if (isInMosqueView) {
    barPoints = [incompletePoints, completedPoints];
  }

  return (
    <StackedBar
      points={barPoints}
      chartBounds={chartBounds}
      colors={barColors}
      barCount={barCount}
      innerPadding={getInnerPadding(barCount)}
      barWidth={ms(30)}
      barOptions={({ datumIndex, seriesIndex, isBottom, isTop }) => ({
        opacity: getBarOpacity(datumIndex, selectedBarIndex),
        roundedCorners: getBarRoundedCorners(isBottom, isTop),
        ...(secondSeriesGradient && seriesIndex === 1
          ? {
              children: (
                <LinearGradient
                  start={vec(0, chartBounds.top)}
                  end={vec(0, chartBounds.bottom)}
                  colors={secondSeriesGradient}
                />
              ),
            }
          : null),
      })}
    />
  );
}

type BarConnectorLineProps = {
  barCenterXs: number[];
  chartData: QuranPastChartItem[];
  chartBounds: ChartBounds;
  yMax: number;
  selectedBarIndex: number | null;
  canvasWidth: number;
  canvasHeight: number;
};

function BarConnectorLine({
  barCenterXs,
  chartData,
  chartBounds,
  yMax,
  selectedBarIndex,
  canvasWidth,
  canvasHeight,
}: BarConnectorLineProps) {
  if (barCenterXs.length < 1 || !chartBounds || canvasWidth <= 0) return null;

  const chartHeight = chartBounds.bottom - chartBounds.top;
  const LINE_COLOR = Colors.light.barlinecolor;
  const DOT_RADIUS = ms(4);

  // Collect (x, y) points — line tracks `lineValue` (nights) or completed bar level
  const points: { x: number; y: number; value: number }[] = barCenterXs.map(
    (x, i) => {
      const item = chartData[i] as QuranPastChartItem & { lineValue?: number };
      const lineValue = item?.lineValue;
      const value = lineValue != null ? lineValue : (item?.completedHours ?? 0);
      const normalized = lineValue != null ? value / yMax : value / 2 / yMax;
      const y = chartBounds.bottom - normalized * chartHeight;
      return { x, y, value };
    },
  );

  // No line when every point is empty (no nights / no completed data).
  if (!points.some((point) => point.value > 0)) return null;

  // Build a path connecting all points (Skia 2.14+: mutable ops via PathBuilder)
  const lineBuilder = Skia.PathBuilder.Make();
  points.forEach(({ x, y }, i) => {
    if (i === 0) lineBuilder.moveTo(x, y);
    else lineBuilder.lineTo(x, y);
  });
  const linePath = lineBuilder.build();

  return (
    <Canvas
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: canvasWidth,
        height: canvasHeight,
        zIndex: 10,
        pointerEvents: "none",
      }}
    >
      {/* The connecting line */}
      <Path
        path={linePath}
        color={LINE_COLOR}
        style="stroke"
        strokeWidth={ms(1.5)}
        strokeCap="round"
        strokeJoin="round"
        opacity={selectedBarIndex !== null ? DIMMED_BAR_OPACITY : 1}
      />
      {/* Dot markers at each bar center */}
      {points.map(({ x, y }, i) => (
        <Circle
          key={i}
          cx={x}
          cy={y}
          r={DOT_RADIUS}
          color={LINE_COLOR}
          opacity={
            selectedBarIndex === null || selectedBarIndex === i
              ? 1
              : DIMMED_BAR_OPACITY
          }
        />
      ))}
    </Canvas>
  );
}

type BarHitAreasProps = {
  barCenterXs: number[];
  onBarPress: (index: number) => void;
  selectedBarIndex: number | null;
};

function BarHitAreas({
  barCenterXs,
  onBarPress,
  selectedBarIndex,
}: BarHitAreasProps) {
  return (
    <>
      {barCenterXs.map((x, index) => (
        <Pressable
          key={`bar-hit-${index}`}
          style={[
            styles.barHitArea,
            {
              left: x - BAR_HIT_WIDTH / 2,
              width: BAR_HIT_WIDTH,
            },
          ]}
          onPress={() => {
            if (selectedBarIndex === index) {
              return;
            }
            onBarPress(index);
          }}
          accessibilityRole="button"
          accessibilityLabel={`Week ${index + 1}`}
        />
      ))}
    </>
  );
}

type BarValueLabelsProps = {
  barCenterXs: number[];
  chartData: QuranPastChartItem[];
  selectedBarIndex: number | null;
  chartBounds: ChartBounds;
  yMax: number;
  formatBarValue?: (value: number) => string;
  valueLabelColor?: string;
  showAllBarValueLabels?: boolean;
};

function BarValueLabels({
  barCenterXs,
  chartData,
  selectedBarIndex,
  chartBounds,
  yMax,
  formatBarValue = formatHoursToTimeLabel,
  valueLabelColor,
  showAllBarValueLabels = false,
}: BarValueLabelsProps) {
  if (!showAllBarValueLabels && selectedBarIndex === null) return null;

  const chartHeight = chartBounds.bottom - chartBounds.top;
  const indices = showAllBarValueLabels
    ? chartData.map((_, index) => index)
    : [selectedBarIndex as number];

  return (
    <>
      {indices.map((index) => {
        const item = chartData[index];
        const x = barCenterXs[index];
        if (!item || x == null || item.hours <= 0) return null;

        // Sit above the whole stacked bar (completed + incomplete), not at the
        // completed segment's height.
        const stackHeight = Math.min(
          Math.max(item.completedHours, 0) + Math.max(item.incompleteHours, 0),
          yMax,
        );
        const barTop =
          chartBounds.bottom - (stackHeight / yMax) * chartHeight - ms(20);
        const isSelected = selectedBarIndex === index;
        const isDimmed =
          selectedBarIndex !== null && selectedBarIndex !== index;

        return (
          <Text
            key={`bar-value-${index}`}
            style={[
              styles.barValueLabel,
              isSelected ? styles.barValueLabelSelected : null,
              isDimmed ? styles.barValueLabelDimmed : null,
              valueLabelColor ? { color: valueLabelColor } : null,
              {
                left: x,
                // The chart's top padding leaves room for a full bar's label.
                top: Math.max(0, barTop),
              },
            ]}
          >
            {formatBarValue(item.hours)}
          </Text>
        );
      })}
    </>
  );
}

type QuranHoursPastAchievementChartBlockProps = {
  chartData: QuranPastChartItem[];
  selectedBarIndex: number | null;
  onBarPress: (index: number | null) => void;
  chartKey: string;
  yMax: number;
  yTicks: number[];
  showHint: boolean;
  onDismissHint: () => void;
  hintText: string;
  hintActionText: string;
  pageCount?: number;
  activePageIndex?: number;
  formatBarValue?: (value: number) => string;
  isPrayerGoal?: boolean;
  showPagination?: boolean;
  showBarLine?: boolean;
  barColors?: [string, string];
  /** Top → bottom gradient for the second series of the stack. */
  secondSeriesGradient?: [string, string];
  valueLabelColor?: string;
  showAllBarValueLabels?: boolean;
  /** False hides the value labels above bars entirely. */
  showBarValueLabels?: boolean;
};

export function QuranHoursPastAchievementChartBlock({
  chartData,
  selectedBarIndex,
  onBarPress,
  chartKey,
  yMax,
  yTicks,
  showHint,
  onDismissHint,
  hintText,
  hintActionText,
  pageCount = 0,
  activePageIndex = 0,
  formatBarValue,
  isPrayerGoal = false,
  showPagination = true,
  showBarLine = false,
  barColors,
  secondSeriesGradient,
  valueLabelColor,
  showAllBarValueLabels = false,
  showBarValueLabels = true,
}: QuranHoursPastAchievementChartBlockProps) {
  const [barCenterXs, setBarCenterXs] = useState<number[]>([]);
  const [chartBounds, setChartBounds] = useState<ChartBounds | null>(null);
  const [chartContainerHeight, setChartContainerHeight] = useState(0);
  const [chartWrapperSize, setChartWrapperSize] = useState({
    width: 0,
    height: 0,
  });
  const barCenterXsRef = useRef<number[]>([]);

  const axisFont = useFont(
    require("@/assets/fonts/SF-Pro-Text-Regular.otf"),
    ms(10),
  );

  const syncBarLabelPositions = useCallback((xs: number[]) => {
    barCenterXsRef.current = xs;
    queueMicrotask(() => {
      setBarCenterXs((prev) => {
        if (
          prev.length === xs.length &&
          prev.every((value, index) => Math.abs(value - xs[index]) < 0.5)
        ) {
          return prev;
        }
        return xs;
      });
    });
  }, []);

  const plotLeft = chartBounds?.left ?? 48;
  const plotRight = chartBounds?.right ?? 280;

  // Keep x-axis date slots even when all bars are empty (0 completed/incomplete).
  const hasChartSlots = chartData.length > 0;
  const hasGraphData = chartData.some(
    (item) =>
      (Number(item.stackTotalHours) || 0) > 0 ||
      (Number(item.completedHours) || 0) > 0 ||
      (Number(item.incompleteHours) || 0) > 0,
  );
  const plotChartData = hasChartSlots ? chartData : [];
  // Qiyam nights line — only draw when at least one point has a real value.
  const hasBarLineData = chartData.some((item) => {
    const lineValue = (item as QuranPastChartItem & { lineValue?: number })
      .lineValue;
    if (lineValue != null) return Number(lineValue) > 0;
    return (Number(item.completedHours) || 0) > 0;
  });

  return (
    <View style={styles.chartSection}>
      <View
        style={styles.chartWrapper}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setChartWrapperSize((prev) =>
            prev.width === width && prev.height === height
              ? prev
              : { width, height },
          );
        }}
      >
        <View
          style={styles.chartContainer}
          onLayout={(e) => setChartContainerHeight(e.nativeEvent.layout.height)}
        >
          {hasChartSlots ? (
            <CartesianChart
              key={chartKey}
              data={plotChartData}
              xKey="xLabel"
              yKeys={["completedHours", "incompleteHours"]}
              orientation="vertical"
              domain={{ y: [0, yMax] }}
              padding={{ left: 0, right: ms(10), top: ms(22), bottom: ms(4) }}
              domainPadding={{ left: ms(48), right: ms(28), top: ms(10) }}
              xAxis={{
                font: axisFont,
                formatXLabel: () => "",
                lineColor: "transparent",
                labelColor: "transparent",
              }}
              yAxis={[
                {
                  font: axisFont,
                  tickValues: hasGraphData ? yTicks : [],
                  // Keep every tick (default tickCount 5 drops one).
                  tickCount: Math.max(yTicks.length, 5),
                  formatYLabel: (value) =>
                    hasGraphData ? String(value) : "",
                  labelColor: hasGraphData
                    ? Colors.light.grey
                    : "transparent",
                  lineColor: hasGraphData
                    ? "rgba(160, 160, 160, 0.25)"
                    : "transparent",
                  lineWidth: hasGraphData ? 1 : 0,
                },
              ]}
              frame={{ lineColor: "transparent" }}
            >
              {({ points, chartBounds: bounds }) => {
                syncBarLabelPositions(
                  points.completedHours.map((point) => point.x ?? 0),
                );
                queueMicrotask(() => {
                  setChartBounds((prev) =>
                    prev?.top === bounds.top &&
                    prev?.bottom === bounds.bottom &&
                    prev?.left === bounds.left &&
                    prev?.right === bounds.right
                      ? prev
                      : bounds,
                  );
                });

                return (
                  <ChartStackedBars
                    completedPoints={points.completedHours}
                    incompletePoints={points.incompleteHours}
                    chartBounds={bounds}
                    selectedBarIndex={selectedBarIndex}
                    barCount={plotChartData.length}
                    chartKey={chartKey}
                    colors={barColors}
                    secondSeriesGradient={secondSeriesGradient}
                  />
                );
              }}
            </CartesianChart>
          ) : null}

          {hasGraphData && barCenterXs.length > 0 ? (
            <BarHitAreas
              barCenterXs={barCenterXs}
              onBarPress={(index) => onBarPress(index)}
              selectedBarIndex={selectedBarIndex}
            />
          ) : null}

          {hasGraphData && chartBounds && showBarValueLabels ? (
            <BarValueLabels
              barCenterXs={barCenterXs}
              chartData={plotChartData}
              selectedBarIndex={selectedBarIndex}
              chartBounds={chartBounds}
              yMax={yMax}
              formatBarValue={formatBarValue}
              valueLabelColor={valueLabelColor}
              showAllBarValueLabels={showAllBarValueLabels}
            />
          ) : null}
        </View>

        {showBarLine &&
        hasGraphData &&
        hasBarLineData &&
        chartBounds &&
        barCenterXs.length > 0 ? (
          <BarConnectorLine
            barCenterXs={barCenterXs}
            chartData={plotChartData}
            chartBounds={chartBounds}
            yMax={yMax}
            selectedBarIndex={selectedBarIndex}
            canvasWidth={chartWrapperSize.width}
            canvasHeight={chartWrapperSize.height}
          />
        ) : null}

        {showHint ? (
          <View style={styles.chartHintOverlay} pointerEvents="box-none">
            <View style={styles.chartHintBubble} pointerEvents="auto">
              <Text style={styles.chartHintText}>{hintText}</Text>
              <Pressable onPress={onDismissHint} hitSlop={8}>
                <Text style={styles.chartHintAction}>{hintActionText}</Text>
              </Pressable>
            </View>
            <View
              style={styles.chartHintPointerRow}
              pointerEvents="none"
            ></View>
            <View style={styles.chartHintPointer} />
          </View>
        ) : null}
      </View>

      {hasChartSlots ? (
        <XAxisLabels
          barCenterXs={barCenterXs}
          chartData={plotChartData}
          selectedBarIndex={selectedBarIndex}
          plotLeft={plotLeft}
          plotRight={plotRight}
        />
      ) : null}

      {showPagination && isPrayerGoal && selectedBarIndex !== null ? (
        <View style={{ marginTop: ms(3), paddingHorizontal: ms(8) }}>
          <View
            style={[styles.paginationRow, { marginTop: 0, marginBottom: ms(24) }]}
          >
            {Array.from({ length: chartData.length }, (_, index) => (
              <View
                key={`page-dot-${index}`}
                style={[
                  styles.paginationDot,
                  index === selectedBarIndex && styles.paginationDotActive,
                ]}
              />
            ))}
          </View>
          <SecondaryButton
            text="CLOSE"
            variant="green"
            onPress={() => onBarPress(null)}
          />
        </View>
      ) : null}

      {showPagination && !isPrayerGoal && hasGraphData && pageCount > 0 ? (
        // Figma: dots sit ~30px below the x-axis labels.
        <View style={[styles.paginationRow, { marginTop: ms(24) }]}>
          {Array.from({ length: pageCount }, (_, index) => (
            <View
              key={`page-dot-${index}`}
              style={[
                styles.paginationDot,
                index === activePageIndex && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
