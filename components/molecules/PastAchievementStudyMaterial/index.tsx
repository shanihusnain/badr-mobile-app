import { fonts } from "@/assets/fonts";
import { TopSpace } from "@/components/atoms/TopSpace";
import { Colors } from "@/constants/theme";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { ms } from "@/src/utils/responsive";
import {
  getGoalById,
  type GoalId,
} from "@/src/screens/private/home/components/goalsData";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
} from "react-native";

export type StudyMaterialItem = {
  id: number;
  thumbnail: string;
  type: "video" | "podcast" | "article";
  description: string;
};

export type PastAchievementStudyMaterialProps = {
  items: StudyMaterialItem[];
  isDetailed?: boolean;
  showSeeAll?: boolean;
  onSeeAllPress?: () => void;
  title?: string;
  seeAllLabel?: string;
  /** Overrides for the section title / see-all label (screen-specific specs). */
  titleStyle?: StyleProp<TextStyle>;
  seeAllTextStyle?: StyleProp<TextStyle>;
  /** Size of the chevron next to the see-all label. */
  seeAllChevronSize?: number;
  /** "feather": thin chevron + 5 gap, matching PlanSectionHeader (Plan tab). */
  seeAllChevronVariant?: "material" | "feather";
  /** Stretch every card to the tallest one (Figma: equal-size cards). */
  equalCardHeights?: boolean;
  /** Space above the section header. */
  topSpacing?: number;
};

const STUDY_CARD_WIDTH_RATIO = 0.42;
const STUDY_CARD_GAP = 10;

function getStudyTypeLabel(type: StudyMaterialItem["type"]): string {
  if (type === "video") return "VIDEO";
  if (type === "podcast") return "PODCAST";
  return "ARTICLE";
}

type StudyMaterialCardProps = {
  item: StudyMaterialItem;
  width: number;
};

function StudyMaterialCard({ item, width }: StudyMaterialCardProps) {
  return (
    <View style={[styles.studyCard, { width }]}>
      <View style={styles.studyThumbnailWrap}>
        <Image
          source={{ uri: item.thumbnail }}
          style={styles.studyThumbnail}
          contentFit="cover"
        />
        <View style={styles.studyTypeBadge}>
          <Text style={styles.studyTypeBadgeText}>
            {getStudyTypeLabel(item.type)}
          </Text>
        </View>
      </View>
      <Text style={styles.studyDescription} numberOfLines={3}>
        {item.description}
      </Text>
    </View>
  );
}

export function PastAchievementLearnMore({
  goalId,
  isDetailed = false,
}: {
  goalId: GoalId;
  isDetailed?: boolean;
}) {
  const items = getGoalById(goalId)?.studyMaterial ?? [];
  return (
    <PastAchievementStudyMaterial items={items} isDetailed={isDetailed} />
  );
}

export function PastAchievementStudyMaterial({
  items,
  isDetailed = false,
  showSeeAll = true,
  onSeeAllPress,
  title,
  seeAllLabel = "See All",
  titleStyle,
  seeAllTextStyle,
  seeAllChevronSize = 16,
  seeAllChevronVariant = "material",
  equalCardHeights = false,
  topSpacing = 16,
}: PastAchievementStudyMaterialProps) {
  const { t } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const studyCardWidth = screenWidth * STUDY_CARD_WIDTH_RATIO;
  const sectionTitle = title ?? t("progressLogging.studyMaterial");

  if (isDetailed || items.length === 0) {
    return null;
  }
  const handleSeeAllPress = () => {
    router.push("/(tabs)/(connect)/learnmorescreen");
  };
  return (
    <View style={styles.container}>
      <TopSpace top={topSpacing} />
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, titleStyle]}>{sectionTitle}</Text>
        {showSeeAll ? (
          <TouchableOpacity
            style={[
              styles.seeAllRow,
              seeAllChevronVariant === "feather" && { gap: ms(5) },
            ]}
            onPress={onSeeAllPress ?? handleSeeAllPress}
            activeOpacity={onSeeAllPress ? 0.7 : 1}
            disabled={!onSeeAllPress}
          >
            <Text style={[styles.title, seeAllTextStyle]}>{seeAllLabel}</Text>
            {seeAllChevronVariant === "feather" ? (
              <Feather
                name="chevron-right"
                size={seeAllChevronSize}
                color={Colors.light.white}
              />
            ) : (
              <MaterialCommunityIcons
                name="chevron-right"
                size={seeAllChevronSize}
                color={Colors.light.white}
              />
            )}
          </TouchableOpacity>
        ) : null}
      </View>
      <TopSpace top={16} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.list}
        contentContainerStyle={[
          styles.listContent,
          { gap: STUDY_CARD_GAP },
          equalCardHeights && { alignItems: "stretch" },
        ]}
        decelerationRate="fast"
        snapToInterval={studyCardWidth + STUDY_CARD_GAP}
        snapToAlignment="start"
        nestedScrollEnabled
      >
        {items.map((item) => (
          <StudyMaterialCard
            key={String(item.id)}
            item={item}
            width={studyCardWidth}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 0,
    flexShrink: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  seeAllRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sectionTitle: {
    color: Colors.light.white,
    fontWeight: "500",
    fontSize: ms(16),
    lineHeight: ms(20),
    fontFamily: fonts.primary.medium,
    letterSpacing: 0,
    textTransform: "uppercase",
  },
  title: {
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    lineHeight: ms(18),
    letterSpacing: 0,
    textAlign: "right",
    textTransform: "uppercase",
  },
  list: {
    flexGrow: 0,
    flexShrink: 0,
  },
  listContent: {
    paddingRight: 4,
    alignItems: "flex-start",
  },
  studyCard: {
    padding: 8,
    paddingBottom: 12,
    backgroundColor: Colors.light.greybuttonBackground,
    borderRadius: 8,
    gap: 8,
  },
  studyThumbnailWrap: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 6,
    overflow: "hidden",
    position: "relative",
  },
  studyThumbnail: {
    width: "100%",
    height: "100%",
  },
  studyTypeBadge: {
    position: "absolute",
    // Figma: chip inset from the thumbnail's top/right edges, small radius.
    right: 5,
    top: 5,
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
    backgroundColor: Colors.light.greybuttonBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  studyTypeBadgeText: {
    color: Colors.light.white,
    fontSize: 10,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  studyDescription: {
    color: Colors.light.white,
    fontSize: 12,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    lineHeight: 16,
  },
});
