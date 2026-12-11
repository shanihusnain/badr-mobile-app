import { Colors } from "@/constants/theme";
import { Feather } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import { teamProfileStyles as styles } from "../styles";

type TeamTab = "info" | "rank" | "chat";

type TeamProfileTabsProps = {
  activeTab: TeamTab;
  middleTabLabel: string;
  /** Highlight VIEW RANK while the metric dropdown is open over INFO. */
  rankHighlighted?: boolean;
  onInfoPress: () => void;
  onRankPress: () => void;
  onChatPress: () => void;
};

export function TeamProfileTabs({
  activeTab,
  middleTabLabel,
  rankHighlighted = false,
  onInfoPress,
  onRankPress,
  onChatPress,
}: TeamProfileTabsProps) {
  const rankActive = activeTab === "rank" || rankHighlighted;

  return (
    <View style={styles.tabsRow}>
      <Pressable
        style={[
          styles.tab,
          activeTab === "info" && !rankHighlighted && styles.tabActive,
        ]}
        onPress={onInfoPress}
      >
        <Text
          style={[
            styles.tabText,
            (activeTab !== "info" || rankHighlighted) && styles.tabTextInactive,
          ]}
        >
          INFO
        </Text>
      </Pressable>

      <Pressable
        style={[
          styles.tab,
          styles.tabWithChevron,
          rankActive && styles.tabActive,
          rankActive && styles.tabRankActiveColor,
          rankActive && activeTab === "rank" && styles.tabRankActive,
        ]}
        onPress={onRankPress}
      >
        <Text
          style={[
            styles.tabText,
            styles.tabRankText,
            !rankActive && styles.tabTextInactiveGrey,
            activeTab === "rank" && !rankHighlighted && styles.tabTextRank,
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          {middleTabLabel}
        </Text>
        <Feather
          name={rankHighlighted ? "chevron-up" : "chevron-down"}
          size={14}
          color={rankActive ? Colors.light.white : Colors.light.grey}
        />
      </Pressable>

      <Pressable
        style={[
          styles.tab,
          activeTab === "chat" && !rankHighlighted && styles.tabActive,
        ]}
        onPress={onChatPress}
      >
        <Text
          style={[
            styles.tabText,
            (activeTab !== "chat" || rankHighlighted) &&
              styles.tabTextInactiveGrey,
            rankHighlighted && styles.tabTextInactive,
          ]}
        >
          CHAT
        </Text>
      </Pressable>
    </View>
  );
}
