import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import {
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { Pressable } from "react-native-gesture-handler";

export const Tabs = ({
  label,
  onPress,
  selectedTab,
  bgColor,
  tabStyle,
  textStyle,
  inactiveTextColor,
  singleLine = false,
}: {
  label: string;
  onPress: () => void;
  selectedTab: string;
  bgColor?: string;
  tabStyle?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  inactiveTextColor?: string;
  /** Keep the label on one line (never wraps). */
  singleLine?: boolean;
}) => {
  const isSelected = selectedTab === label;

  return (
    <Pressable
      key={label}
      style={[
        label === "All"
          ? styles.categoryFilterItem
          : styles.categoryFilterItemWide,
        isSelected && styles.categoryFilterItemActive,
        {
          backgroundColor: isSelected
            ? Colors.light.green
            : (bgColor ?? Colors.light.greybuttonBackground),
        },
        tabStyle,
      ]}
      onPress={onPress}
    >
      <Text
        numberOfLines={singleLine ? 1 : undefined}
        style={[
          styles.categoryFilterText,
          isSelected && styles.categoryFilterTextActive,
          textStyle,
          !isSelected && inactiveTextColor
            ? { color: inactiveTextColor }
            : null,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
};
const styles = StyleSheet.create({
  categoryFilterItem: {
    borderRadius: 6,
    backgroundColor: Colors.light.greybuttonBackground,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexShrink: 0,
  },
  categoryFilterItemWide: {
    borderRadius: 6,
    backgroundColor: Colors.light.greybuttonBackground,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexShrink: 0,
  },
  categoryFilterItemActive: {
    backgroundColor: Colors.light.green,
  },
  categoryFilterText: {
    fontFamily: fonts.primary.medium || "SF Pro Text",
    fontWeight: "500",
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
    color: Colors.light.white,
    textAlign: "center",
  },
  categoryFilterTextActive: {
    color: Colors.light.white,
  },
});
