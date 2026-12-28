import { Text, View } from "react-native";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import { Colors } from "@/constants/theme";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import {
  FASTING_LEGEND_ENTRIES,
  type FastingLegendEntry,
} from "../fastingLegend";
import { styles } from "../styles";
import {
  FastingLegendItem,
  FastingMenstruationLegendItem,
} from "./FastingLegendItem";

type Props = {
  entries?: FastingLegendEntry[];
  menstruationLabel?: string;
};

function ProgressLegendRow({ entry }: { entry: FastingLegendEntry }) {
  return (
    <View style={styles.fastingProgressLegendRow}>
      <View style={styles.fastingLegendHalf}>
        <FastingLegendItem entry={entry} />
      </View>
      <View style={styles.fastingLegendHalf}>
        <FastingLegendItem entry={entry} completed />
      </View>
    </View>
  );
}

export function FastingProgressLegend({
  entries = FASTING_LEGEND_ENTRIES,
  menstruationLabel,
}: Props) {
  const { t } = useTypedTranslation();

  if (entries.length === 0) return null;

  return (
    <View style={styles.fastingLegendLayout}>
      {entries.map((entry) => (
        <ProgressLegendRow key={entry.id} entry={entry} />
      ))}
      {menstruationLabel ? (
        // Figma: menstruation (left) + skipped (right) share the last row,
        // aligned with the planned/completed columns above.
        <View style={styles.fastingProgressLegendRow}>
          <View style={styles.fastingLegendHalf}>
            <FastingMenstruationLegendItem label={menstruationLabel} />
          </View>
          <View style={styles.fastingLegendHalf}>
            <View style={styles.fastingLegendItem}>
              <View style={styles.fastingLegendRingSlot}>
                <FontAwesome
                  name="warning"
                  size={11}
                  color={Colors.light.yellow}
                />
              </View>
              <View style={styles.fastingLegendTextCol}>
                <Text style={styles.fastingLegendText} numberOfLines={2}>
                  {t("homeScreen.fastingLegend_skippedPlannedFast")}
                </Text>
              </View>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.fastingLegendSkippedRow}>
          <FontAwesome name="warning" size={11} color={Colors.light.yellow} />
          <Text style={styles.fastingLegendSkippedText}>
            {t("homeScreen.fastingLegend_skippedPlannedFast")}
          </Text>
        </View>
      )}
    </View>
  );
}
