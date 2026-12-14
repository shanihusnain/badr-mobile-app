import { Colors } from "@/constants/theme";
import {
  View,
  Text,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { fonts } from "@/assets/fonts";
import { ms, s } from "@/src/utils/responsive";

export type ContainerCardData = {
  id: number;
  title: string;
  content: string;
  highlightedTexts: string[];
};

type Props = {
  item: ContainerCardData;
  cardWidth: number;
  renderTextWithHighlight: (
    text: string,
    highlightedTexts: string[],
  ) => Array<{ text: string; highlighted: boolean }>;
  style?: StyleProp<ViewStyle>;
};

/** Shared with SwipeCardDeck so the dim overlay matches the card corners. */
export const CONTAINER_CARD_RADIUS = ms(16);

export const ContainerCard = ({
  item,
  cardWidth,
  renderTextWithHighlight,
  style,
}: Props) => {
  const textParts = renderTextWithHighlight(
    item.content,
    item.highlightedTexts,
  );

  return (
    <View style={[styles.card, { width: cardWidth }, style]}>
      {/* Title */}
      <Text style={styles.title}>{item.title}</Text>

      {/* Nested Text so highlights wrap like one paragraph (not flex chunks). */}
      <Text style={styles.content}>
        {textParts.map((part, index) => (
          <Text
            key={index}
            style={part.highlighted ? styles.highlightedText : undefined}
          >
            {part.text}
          </Text>
        ))}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.light.welcomeCardHome,
    borderRadius: CONTAINER_CARD_RADIUS,
    padding: ms(12),
    justifyContent: "center",
    minHeight: s(160),
  },
  title: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    marginBottom: ms(10),
    lineHeight: ms(20),
  },
  content: {
    color: Colors.light.white,
    opacity: 0.8,
    fontSize: ms(14),
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    lineHeight: ms(20),
    letterSpacing: 0.1,
  },
  highlightedText: {
    color: Colors.light.white,
    opacity: 0.8,
    fontFamily: fonts.primary.bold,
    fontWeight: "700",
  },
});
