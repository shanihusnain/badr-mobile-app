import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import type { JuzMemorisationGoal } from "../quranMemorisationJuzGoals";
import { ms } from "@/src/utils/responsive";

type Props = {
  goals: JuzMemorisationGoal[];
  selectedJuzId: string;
  onSelectJuz: (juzId: string) => void;
  styles: any;
};

export function MemorisationJuzSelectionStep({
  goals,
  selectedJuzId,
  onSelectJuz,
  styles,
}: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const availableGoals = goals.filter((goal) => !goal.completed);

  return (
    <View style={{ gap: ms(10) }}>
      <Text style={styles.recitationMaxLabel}>
        {t("progressLogging.memorisationSelectJuz")}
      </Text>
      {availableGoals.map((goal) => {
        const isSelected = selectedJuzId === goal.id;
        return (
          <TouchableOpacity
            key={goal.id}
            onPress={() => onSelectJuz(goal.id)}
            activeOpacity={0.8}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderRadius: ms(12),
              borderWidth: 1,
              borderColor: isSelected ? Colors.light.green : Colors.light.white,
              paddingHorizontal: ms(14),
              paddingVertical: ms(12),
              backgroundColor: isSelected
                ? "rgba(46, 204, 113, 0.12)"
                : "transparent",
            }}
          >
            <View style={{ flex: 1, gap: ms(4) }}>
              <Text style={{ color: Colors.light.white, fontSize: ms(15) }} numberOfLines={2}>
                {t("progressLogging.memorisationJuzCardTitle", {
                  juz: goal.juzName,
                  range: goal.rangeLabel,
                })}
              </Text>
              <Text style={{ color: Colors.light.grey, fontSize: ms(12) }}>
                {t("progressLogging.memorisationJuzTotalVerses", {
                  count: formatNumber(goal.totalAyahs),
                })}
              </Text>
              <Text style={{ color: Colors.light.grey, fontSize: ms(12) }}>
                {t("progressLogging.memorisationProgressLabel", {
                  memorized: formatNumber(goal.memorizedAyahs),
                  total: formatNumber(goal.totalAyahs),
                })}
              </Text>
            </View>
            {isSelected ? (
              <Ionicons
                name="checkmark-circle"
                size={ms(22)}
                color={Colors.light.green}
              />
            ) : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
