import { fonts } from "@/assets/fonts";
import { Colors } from "@/constants/theme";
import { Image } from "expo-image";
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";

type InitialsAvatarProps = {
  uri?: string | null;
  name?: string | null;
  size: number;
  style?: StyleProp<ViewStyle>;
};

/** "Layla Najia" → "LN", "layla" → "L", "" → "?". */
export function getNameInitials(name?: string | null): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/** Profile photo when uploaded; otherwise the name's initials in a circle. */
export function InitialsAvatar({ uri, name, size, style }: InitialsAvatarProps) {
  const circle = { width: size, height: size, borderRadius: size / 2 };
  const trimmedUri = uri?.trim();

  if (trimmedUri) {
    return (
      <Image
        source={{ uri: trimmedUri }}
        style={[styles.base, circle, style as object]}
        contentFit="cover"
      />
    );
  }

  return (
    <View style={[styles.base, styles.initialsWrap, circle, style]}>
      <Text
        style={[styles.initials, { fontSize: Math.round(size * 0.4) }]}
        numberOfLines={1}
        allowFontScaling={false}
      >
        {getNameInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: Colors.light.darkgrey,
  },
  initialsWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
  },
});
