import { Colors } from "@/constants/theme";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { Pressable, StyleSheet, Text, View } from "react-native";

export type RankMetricOption = {
  id: string;
  label: string;
};

type RankMetricDropdownProps = {
  metrics: RankMetricOption[];
  selectedMetricId: string;
  onSelect: (metricId: string) => void;
};

/**
 * Figma "Display Rank" dropdown: #213144 card, radius 10, padding 14,
 * rows 8 apart, 16pt radio (white ring, green 10pt dot when selected),
 * 14pt forced small caps, 10% white divider under every row.
 */
export function RankMetricDropdown({
  metrics,
  selectedMetricId,
  onSelect,
}: RankMetricDropdownProps) {
  return (
    <View style={styles.menu}>
      {metrics.map((metric) => {
        const selected = metric.id === selectedMetricId;
        return (
          <Pressable
            key={metric.id}
            style={styles.row}
            onPress={() => onSelect(metric.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
          >
            <View style={styles.radioOuter}>
              {selected ? <View style={styles.radioInner} /> : null}
            </View>
            <Text style={styles.label}>
              {prepareFigmaForcedSmallCapsText(metric.label)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: {
    backgroundColor: Colors.light.ibadahProgressCardBg,
    borderRadius: 10,
    padding: 14,
    gap: 8,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    // Divider sits 26pt below the row top (Figma Line 28).
    minHeight: 26,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  radioOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.light.white,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.light.green,
  },
  label: {
    flex: 1,
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: 14,
      color: Colors.light.white,
    }),
    fontWeight: "500",
  },
});
