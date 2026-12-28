import { Colors } from "@/constants/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { TouchableOpacity, View } from "react-native";
import { styles } from "../styles";
import { FastingPlannedLegend } from "./FastingPlannedLegend";
import { FastingProgressLegend } from "./FastingProgressLegend";
import type { FastingLegendEntry } from "../fastingLegend";

type FastingLegendCardProps = {
  onClose?: () => void;
  variant?: "planned" | "progress";
  legendEntries?: FastingLegendEntry[];
  /** Backend legend `MENSTRUATION` label; no row when omitted. */
  menstruationLabel?: string;
};

export function FastingLegendCard({
  onClose,
  variant = "progress",
  legendEntries,
  menstruationLabel,
}: FastingLegendCardProps) {
  return (
    <View style={styles.fastingLegendCard}>
      <TouchableOpacity
        style={styles.fastingLegendCardClose}
        onPress={onClose}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        activeOpacity={0.7}
      >
        <Ionicons
          name="close"
          size={18}
          color={Colors.light.white}
          style={{ fontWeight: "900" }}
        />
      </TouchableOpacity>
      {variant === "planned" ? (
        <FastingPlannedLegend
          entries={legendEntries}
          menstruationLabel={menstruationLabel}
        />
      ) : (
        <FastingProgressLegend
          entries={legendEntries}
          menstruationLabel={menstruationLabel}
        />
      )}
    </View>
  );
}
