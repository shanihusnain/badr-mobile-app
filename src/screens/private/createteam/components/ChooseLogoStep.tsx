import PrimaryButton from "@/components/atoms/Primary-button";
import { Colors } from "@/constants/theme";
import { ms, s } from "@/src/utils/responsive";
import { Image } from "expo-image";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Carousel from "react-native-reanimated-carousel";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TeamLogo } from "../teamLogoMockData";
import {
  CREATE_TEAM_SWIPE_HINT_TOP,
  CreateTeamSwipeControls,
  useCreateTeamSwipeSelect,
} from "./CreateTeamSwipeSelect";

/** Figma "Create Team - Choose your logo": one 114pt circle, top 125. */
const LOGO_SIZE = s(114);
const LOGO_TOP = s(125);
const LOGO_UPLOAD_ASPECT: [number, number] = [1, 1];

type ChooseLogoStepProps = {
  items: TeamLogo[];
  /** Previously chosen item — restored when navigating back. */
  selected?: TeamLogo | null;
  onNext: (logoUri: string, logoKey?: string) => void;
};

export function ChooseLogoStep({
  items: initialItems,
  selected = null,
  onNext,
}: ChooseLogoStepProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { items, activeIndex, setActiveIndex, selectedItem, handleUpload } =
    useCreateTeamSwipeSelect(initialItems, LOGO_UPLOAD_ASPECT, selected);

  return (
    <View style={styles.screen}>
      {/* Full-width swipe area; only the centred logo is visible. */}
      <View style={[styles.logoCarousel, { height: LOGO_SIZE }]}>
        {items.length > 0 ? (
          <Carousel
            key={items[0]?.id}
            width={windowWidth}
            height={LOGO_SIZE}
            data={items}
            loop={items.length > 1}
            defaultIndex={activeIndex}
            pagingEnabled
            snapEnabled
            onSnapToItem={setActiveIndex}
            renderItem={({ item }) => (
              <View style={[styles.logoSlot, { width: windowWidth }]}>
                <View style={styles.logoCircle}>
                  <Image
                    source={{ uri: item.uri }}
                    style={styles.logoImage}
                    contentFit="cover"
                  />
                </View>
              </View>
            )}
          />
        ) : null}
      </View>

      <View
        style={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.body} pointerEvents="box-none">
          <CreateTeamSwipeControls
            hintLabel="Swipe to select a logo"
            onUpload={handleUpload}
          />
        </View>

        <PrimaryButton
          text="NEXT"
          disabled={!selectedItem?.uri}
          onPress={() => {
            if (!selectedItem?.uri) return;
            onNext(selectedItem.uri, selectedItem.id);
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.light.blackBackground,
  },
  logoCarousel: {
    position: "absolute",
    top: LOGO_TOP,
    left: 0,
    right: 0,
  },
  logoSlot: {
    height: LOGO_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  logoCircle: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    overflow: "hidden",
    backgroundColor: Colors.light.darkgrey,
  },
  logoImage: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
    paddingTop: CREATE_TEAM_SWIPE_HINT_TOP,
    paddingHorizontal: ms(16),
  },
  body: {
    flex: 1,
  },
});
