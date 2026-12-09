import PrimaryButton from "@/components/atoms/Primary-button";
import { Colors } from "@/constants/theme";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { ms, s } from "@/src/utils/responsive";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Carousel from "react-native-reanimated-carousel";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { TeamBanner } from "../teamBannerMockData";
import {
  CREATE_TEAM_SWIPE_HINT_TOP,
  CreateTeamSwipeControls,
  useCreateTeamSwipeSelect,
} from "./CreateTeamSwipeSelect";

/** Figma "Create Team - Choose your banner" (375 wide frame). */
const BANNER_HEIGHT = s(355);
const SHADE_TOP = s(160);
const SHADE_HEIGHT = s(273);
const TEAM_NAME_TOP = s(172);
const BANNER_UPLOAD_ASPECT: [number, number] = [375, 355];

type ChooseBannerStepProps = {
  items: TeamBanner[];
  /** Previously chosen item — restored when navigating back. */
  selected?: TeamBanner | null;
  teamName: string;
  onNext: (bannerUri: string, bannerKey?: string) => void;
};

export function ChooseBannerStep({
  items: initialItems,
  selected = null,
  teamName,
  onNext,
}: ChooseBannerStepProps) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { items, activeIndex, setActiveIndex, selectedItem, handleUpload } =
    useCreateTeamSwipeSelect(initialItems, BANNER_UPLOAD_ASPECT, selected);

  return (
    <View style={styles.screen}>
      {/* Full-width banner carousel behind the transparent header. */}
      <View style={[styles.bannerWrap, { height: BANNER_HEIGHT }]}>
        {items.length > 0 ? (
          <Carousel
            key={items[0]?.id}
            width={windowWidth}
            height={BANNER_HEIGHT}
            data={items}
            loop={items.length > 1}
            defaultIndex={activeIndex}
            pagingEnabled
            snapEnabled
            onSnapToItem={setActiveIndex}
            renderItem={({ item }) => (
              <Image
                source={{ uri: item.uri }}
                style={{ width: windowWidth, height: BANNER_HEIGHT }}
                contentFit="cover"
              />
            )}
          />
        ) : null}
        <View style={styles.bannerDim} pointerEvents="none" />
      </View>

      <LinearGradient
        colors={["rgba(8, 26, 47, 0)", Colors.light.blackBackground]}
        locations={[0, 2 / 3]}
        style={styles.bannerShade}
        pointerEvents="none"
      />

      {teamName.trim() ? (
        <Text
          style={styles.teamName}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          pointerEvents="none"
        >
          {prepareFigmaForcedSmallCapsText(teamName.trim())}
        </Text>
      ) : null}

      <View
        style={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 8 },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.body} pointerEvents="box-none">
          <CreateTeamSwipeControls
            hintLabel="Swipe to select a banner"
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
  bannerWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.light.darkgrey,
    overflow: "hidden",
  },
  // Figma stacks four rgba(0,0,0,0.2) fills: 1 - 0.8^4 ≈ 0.59.
  bannerDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.59)",
  },
  bannerShade: {
    position: "absolute",
    top: SHADE_TOP,
    left: 0,
    right: 0,
    height: SHADE_HEIGHT,
  },
  teamName: {
    position: "absolute",
    top: TEAM_NAME_TOP,
    left: ms(16),
    right: ms(16),
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(22),
      color: Colors.light.white,
      textAlign: "center",
    }),
    fontWeight: "700",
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
