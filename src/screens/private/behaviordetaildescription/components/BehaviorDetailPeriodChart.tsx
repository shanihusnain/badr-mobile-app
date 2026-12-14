import { Text, View } from "react-native";
import type { BehaviorDetailChartBar } from "../behaviorDetailMockData";
import { behaviorDetailStyles as styles } from "../styles";
import { buildChartYAxis } from "@/src/utils/chartYAxis";

type BehaviorDetailPeriodChartProps = {
  bars: BehaviorDetailChartBar[];
  yMax: number;
};

export function BehaviorDetailPeriodChart({
  bars,
  yMax,
}: BehaviorDetailPeriodChartProps) {
  const chartHeight = 160;
  const { yMax: chartYMax, yTicks } = buildChartYAxis([
    yMax,
    ...bars.map((bar) => bar.value),
  ]);
  const ticksTopDown = [...yTicks].reverse();

  return (
    <View style={styles.chartSection}>
      <View style={styles.chartPlotRow}>
        <View style={[styles.chartYAxis, { height: chartHeight }]}>
          {ticksTopDown.map((tick) => (
            <View
              key={tick}
              style={[
                styles.chartYAxisTick,
                { top: `${((chartYMax - tick) / chartYMax) * 100}%` },
              ]}
            >
              <Text style={styles.chartYAxisLabel}>{tick}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.chartBarsArea, { height: chartHeight }]}>
          {ticksTopDown.map((tick) => (
            <View
              key={`grid-${tick}`}
              style={[
                styles.chartGridLine,
                { top: `${((chartYMax - tick) / chartYMax) * 100}%` },
              ]}
            />
          ))}
          {bars.map((bar) => {
            const barHeight = Math.max(
              4,
              (Math.min(bar.value, chartYMax) / chartYMax) * chartHeight,
            );

            return (
              <View key={bar.label} style={styles.chartBarColumn}>
                <View style={styles.chartBarTrack}>
                  <View
                    style={[
                      styles.chartBarFill,
                      {
                        height: barHeight,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.chartXAxisRow}>
        <View style={styles.chartXAxisSpacer} />
        {bars.map((bar) => (
          <View key={`${bar.label}-label`} style={styles.chartXAxisItem}>
            <Text style={styles.chartXAxisLabel} numberOfLines={2}>
              {bar.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
