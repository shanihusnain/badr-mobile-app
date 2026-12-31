import React from "react";
import { View, Text, Pressable } from "react-native";
import { myAccountStyles as styles } from "../style";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";

type MyAccountListItemProps = {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  iconOpacity?: number;
  onPress: () => void;
};

export default function MyAccountListItem({
  title,
  subtitle,
  icon,
  iconOpacity,
  onPress,
}: MyAccountListItemProps) {
  return (
    <Pressable style={styles.listCard} onPress={onPress}>
      <View
        style={[
          styles.listIconContainer,
          iconOpacity !== undefined ? { opacity: iconOpacity } : null,
        ]}
      >
        {icon}
      </View>
      <View style={styles.listItemInfo}>
        <Text style={styles.listItemTitle}>
          {prepareFigmaForcedSmallCapsText(title)}
        </Text>
        {subtitle ? <Text style={styles.listItemSubtitle}>{subtitle}</Text> : null}
      </View>
    </Pressable>
  );
}
