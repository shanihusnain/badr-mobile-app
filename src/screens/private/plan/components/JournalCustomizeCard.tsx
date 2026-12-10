import { FilterIcon } from "@/assets/icons";
import { JournalCustomizeCardImage } from "@/assets/images";
import PrimaryButton from "@/components/atoms/Primary-button";
import { TopSpace } from "@/components/atoms/TopSpace";
import { Colors } from "@/constants/theme";
import { Image } from "expo-image";
import { Text, View, type StyleProp, type ViewStyle } from "react-native";
import { planStyles as styles } from "../styles";
import { ms } from "@/src/utils/responsive";

const CUSTOMIZE_TITLE = "Customize Your Journal";
const CUSTOMIZE_DESCRIPTION =
  "Choose from over 100 behaviors to track daily, fostering growth in your character and helping you become your best self.";
const CUSTOMIZE_CTA = "Get Started";

type JournalCustomizeCardProps = {
  onGetStartedPress?: () => void;
  title?: string | null;
  description?: string | null;
  buttonLabel?: string | null;
  style?: StyleProp<ViewStyle>;
};

export function JournalCustomizeCard({
  onGetStartedPress,
  title,
  description,
  buttonLabel,
  style,
}: JournalCustomizeCardProps) {
  return (
    <View style={[styles.journalCustomizeCard, style]}>
      <Image
        source={JournalCustomizeCardImage}
        style={styles.journalCustomizeImage}
        contentFit="cover"
      />
      <TopSpace top={ms(22)} />
      <Text style={styles.journalCustomizeTitle}>
        {title?.trim() || CUSTOMIZE_TITLE}
      </Text>
      {/* title → description row 8 */}
      <TopSpace top={ms(8)} />
      <View style={styles.journalCustomizeDescriptionRow}>
        <View style={styles.journalCustomizeIconWrap}>
          <FilterIcon size={ms(35)} color={Colors.light.white} />
        </View>
        <View style={styles.proposedPlanTextBlock}>
          <Text style={styles.journalCustomizeDescription}>
            {description?.trim() || CUSTOMIZE_DESCRIPTION}
          </Text>
        </View>
      </View>
      <TopSpace top={ms(30)} />
      <PrimaryButton
        text={buttonLabel?.trim() || CUSTOMIZE_CTA}
        onPress={onGetStartedPress ?? (() => {})}
        style={styles.journalCustomizeButton}
      />
    </View>
  );
}
