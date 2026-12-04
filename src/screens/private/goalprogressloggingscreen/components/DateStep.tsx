import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Colors } from "@/constants/theme";
import { useTranslation } from "react-i18next";
import { ms } from "@/src/utils/responsive";

interface DateStepProps {
  dateLabel: string;
  selectedDate: string;
  todayString: string;
  /** Earliest selectable date (e.g. cycle start). Back is disabled at/below this. */
  minSelectableDate?: string;
  /** Latest selectable date. Defaults to todayString. */
  maxSelectableDate?: string;
  onShiftDate: (direction: -1 | 1) => void;
  styles: any;
}

export const DateStep: React.FC<DateStepProps> = ({
  dateLabel,
  selectedDate,
  todayString,
  minSelectableDate,
  maxSelectableDate,
  onShiftDate,
  styles,
}) => {
  const { i18n } = useTranslation();
  const maxDate = maxSelectableDate ?? todayString;
  const canGoPrev = !minSelectableDate || selectedDate > minSelectableDate;
  const canGoNext = selectedDate < maxDate;
  const isTodayLabel = selectedDate === todayString;
  const disabledChevronColor = "rgba(255, 255, 255, 0.35)";

  const handleShiftPrev = React.useCallback(() => {
    if (!canGoPrev) return;
    onShiftDate(-1);
  }, [canGoPrev, onShiftDate]);

  const handleShiftNext = React.useCallback(() => {
    if (!canGoNext) return;
    onShiftDate(1);
  }, [canGoNext, onShiftDate]);

  return (
    <View style={[styles.dateRow, isTodayLabel && styles.dateRowCompact]}>
      <TouchableOpacity
        style={[styles.dateChevronHit, !canGoPrev && { opacity: 0.55 }]}
        onPress={handleShiftPrev}
        disabled={!canGoPrev}
        hitSlop={{ top: ms(12), bottom: ms(12), left: ms(12), right: ms(12) }}
      >
        <Ionicons
          name={i18n.language === "ar" ? "chevron-forward" : "chevron-back"}
          size={ms(32)}
          color={canGoPrev ? Colors.light.white : disabledChevronColor}
        />
      </TouchableOpacity>
      <View
        style={[
          styles.dateLabelCenter,
          isTodayLabel && styles.dateLabelCenterCompact,
        ]}
      >
        <Text style={styles.dateMainText} numberOfLines={1}>
          {dateLabel}
        </Text>
      </View>
      <TouchableOpacity
        style={[styles.dateChevronHit, !canGoNext && { opacity: 0.55 }]}
        onPress={handleShiftNext}
        disabled={!canGoNext}
        hitSlop={{ top: ms(12), bottom: ms(12), left: ms(12), right: ms(12) }}
      >
        <Ionicons
          name={i18n.language === "ar" ? "chevron-back" : "chevron-forward"}
          size={ms(32)}
          color={canGoNext ? Colors.light.white : disabledChevronColor}
        />
      </TouchableOpacity>
    </View>
  );
};