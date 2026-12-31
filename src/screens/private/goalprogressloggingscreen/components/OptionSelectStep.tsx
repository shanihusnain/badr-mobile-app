import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Colors } from "@/constants/theme";
import { ms } from "@/src/utils/responsive";

interface OptionSelectStepProps<T extends string> {
  options: T[];
  selectedValue: T;
  onSelectValue: (value: T) => void;
  getLabel: (option: T) => string;
  radioInnerColor?: string;
  /** Shown dimmed and not pressable. */
  disabledOptions?: readonly T[];
  styles: any;
}

interface OptionItemProps<T extends string> {
  option: T;
  isSelected: boolean;
  isDisabled: boolean;
  compact: boolean;
  onSelectValue: (value: T) => void;
  getLabel: (option: T) => string;
  radioInnerColor: string;
  styles: any;
}

const OptionItem = React.memo(function OptionItem<T extends string>({
  option,
  isSelected,
  isDisabled,
  compact,
  onSelectValue,
  getLabel,
  radioInnerColor,
  styles,
}: OptionItemProps<T>) {
  const handlePress = React.useCallback(() => {
    onSelectValue(option);
  }, [onSelectValue, option]);

  return (
    <TouchableOpacity
      style={[
        styles.timingOption,
        compact && styles.timingOptionCompact,
        isDisabled && { opacity: 0.4 },
      ]}
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityState={{ disabled: isDisabled, selected: isSelected }}
      activeOpacity={0.8}
      hitSlop={{ top: ms(10), bottom: ms(10), left: ms(6), right: ms(6) }}
    >
      <View
        style={[
          styles.radioOuter,
          isSelected && styles.radioOuterSelected,
        ]}
      >
        {isSelected && (
          <View
            style={[
              styles.radioInner,
              { backgroundColor: radioInnerColor },
            ]}
          />
        )}
      </View>
      <Text style={styles.timingLabel} numberOfLines={1}>
        {getLabel(option)}
      </Text>
    </TouchableOpacity>
  );
}) as <T extends string>(props: OptionItemProps<T>) => React.ReactElement;

export function OptionSelectStep<T extends string>({
  options,
  selectedValue,
  onSelectValue,
  getLabel,
  radioInnerColor = Colors.light.white,
  disabledOptions,
  styles,
}: OptionSelectStepProps<T>) {
  const compact = options.length >= 3;

  return (
    <View style={[styles.timingRow, compact && styles.timingRowCompact]}>
      {options.map((option) => (
        <OptionItem
          key={option}
          option={option}
          isSelected={selectedValue === option}
          isDisabled={disabledOptions?.includes(option) ?? false}
          compact={compact}
          onSelectValue={onSelectValue}
          getLabel={getLabel}
          radioInnerColor={radioInnerColor}
          styles={styles}
        />
      ))}
    </View>
  );
}
