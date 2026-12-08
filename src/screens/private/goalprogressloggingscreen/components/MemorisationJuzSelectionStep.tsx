import React from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { useLocaleNumber } from "@/hooks/useLocaleNumber";
import type { QuranMemorisationLoggingItem } from "@/src/api/queries/useGetQuranLoggingState";
import { ms } from "@/src/utils/responsive";

type Props = {
  /** Items from the backend logging state; finished ones are hidden. */
  items: QuranMemorisationLoggingItem[];
  selectedItemNumber: number | null;
  onSelectItem: (itemNumber: number) => void;
  styles: any;
};

export function MemorisationJuzSelectionStep({
  items,
  selectedItemNumber,
  onSelectItem,
  styles,
}: Props) {
  const { t } = useTranslation();
  const formatNumber = useLocaleNumber();
  const availableItems = items.filter((item) => !item.isComplete);

  return (
    <View style={{ gap: ms(10) }}>
      <Text style={styles.recitationMaxLabel}>
        {t("progressLogging.memorisationSelectJuz")}
      </Text>
      {availableItems.map((item) => {
        const isSelected = selectedItemNumber === item.itemNumber;
        return (
          <TouchableOpacity
            key={item.itemNumber}
            onPress={() => onSelectItem(item.itemNumber)}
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
                  juz: item.name,
                  range: item.subtitle ?? "",
                })}
              </Text>
              <Text style={{ color: Colors.light.grey, fontSize: ms(12) }}>
                {t("progressLogging.memorisationJuzTotalVerses", {
                  count: formatNumber(item.totalAyahs),
                })}
              </Text>
              <Text style={{ color: Colors.light.grey, fontSize: ms(12) }}>
                {t("progressLogging.memorisationProgressLabel", {
                  memorized: formatNumber(item.memorizedAyahs),
                  total: formatNumber(item.totalAyahs),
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
