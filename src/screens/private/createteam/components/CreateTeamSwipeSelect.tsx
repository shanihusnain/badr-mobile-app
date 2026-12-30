import { fonts } from "@/assets/fonts";
import {
  SwipeAngleLeftIcon,
  SwipeArrowLeftIcon,
} from "@/assets/icons/CreateTeamSwipeHintIcons";
import { createTeamSwipeHandImage } from "@/assets/images";
import SecondaryButton from "@/components/atoms/Secondary-button";
import { Colors } from "@/constants/theme";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { ms, s } from "@/src/utils/responsive";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { TeamBanner } from "../teamBannerMockData";

/** Figma: the swipe hint starts 283pt from the top of the 375-wide frame (steps 02/03). */
export const CREATE_TEAM_SWIPE_HINT_TOP = s(283);

/** Chevrons nearest the hand are brightest (Figma: 1 / 0.6 / 0.2). */
const CHEVRON_OPACITIES = [0.2, 0.6, 1] as const;

type SwipeSelectItem = TeamBanner;

/**
 * Item list + "Upload your own" for the swipe pickers (banner / logo).
 * Uploaded images are prepended and selected. `initialSelected` restores the
 * previous pick when navigating back (an earlier upload is re-added).
 * With `addSelectedToList: false` the list stays exactly the backend options;
 * `initialSelected` only preselects a matching option (by key or URL).
 */
export function useCreateTeamSwipeSelect(
  initialItems: SwipeSelectItem[],
  uploadAspect: [number, number],
  initialSelected?: SwipeSelectItem | null,
  onPermissionDenied?: () => void,
  addSelectedToList = true,
) {
  const matchesSelected = (item: SwipeSelectItem) =>
    !!initialSelected &&
    (item.id === initialSelected.id || item.uri === initialSelected.uri);
  const withSelected = (list: SwipeSelectItem[]) =>
    addSelectedToList && initialSelected && !list.some(matchesSelected)
      ? [initialSelected, ...list]
      : list;
  const selectedIndexIn = (list: SwipeSelectItem[]) =>
    Math.max(0, list.findIndex(matchesSelected));

  const [items, setItems] = useState<SwipeSelectItem[]>(() =>
    withSelected(initialItems),
  );
  const [activeIndex, setActiveIndex] = useState(() =>
    selectedIndexIn(withSelected(initialItems)),
  );

  // Reset when the API list changes (render-time adjustment, not an effect).
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (prevInitialItems !== initialItems) {
    const next = withSelected(initialItems);
    setPrevInitialItems(initialItems);
    setItems(next);
    setActiveIndex(selectedIndexIn(next));
  }

  const [aspectX, aspectY] = uploadAspect;
  const handleUpload = useCallback(async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      onPermissionDenied?.();
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [aspectX, aspectY],
      // Keep uploads well under the backend's 5 MB limit.
      quality: 0.7,
    });

    if (result.canceled || !result.assets[0]?.uri) return;

    const uploaded: SwipeSelectItem = {
      id: `upload-${Date.now()}`,
      uri: result.assets[0].uri,
    };

    setItems((current) => [uploaded, ...current]);
    setActiveIndex(0);
  }, [aspectX, aspectY, onPermissionDenied]);

  return {
    items,
    activeIndex,
    setActiveIndex,
    selectedItem: items[activeIndex] ?? items[0],
    handleUpload,
  };
}

/** Figma swipe hint: fading chevrons either side of the hand + arrows. */
export function CreateTeamSwipeHint({ handOffset = 0 }: { handOffset?: number }) {
  return (
    // Often sits over a swipeable carousel: let gestures pass through.
    <View style={styles.swipeHintRow} pointerEvents="none">
      <View style={styles.chevronGroup}>
        {CHEVRON_OPACITIES.map((opacity) => (
          <View key={`left-${opacity}`} style={styles.chevronSlot}>
            <SwipeAngleLeftIcon size={ms(24)} opacity={opacity} />
          </View>
        ))}
      </View>

      <View style={[styles.handGroup, { transform: [{ translateY: handOffset }] }]}>
        <View style={styles.handArrows}>
          <SwipeArrowLeftIcon size={ms(16)} />
          <View style={styles.flipped}>
            <SwipeArrowLeftIcon size={ms(16)} />
          </View>
        </View>
        <Image
          source={createTeamSwipeHandImage}
          style={styles.hand}
          tintColor={Colors.light.white}
          contentFit="contain"
        />
      </View>

      {/* Mirrored, so the brightest chevron is again nearest the hand. */}
      <View style={[styles.chevronGroup, styles.flipped]}>
        {CHEVRON_OPACITIES.map((opacity) => (
          <View key={`right-${opacity}`} style={styles.chevronSlot}>
            <SwipeAngleLeftIcon size={ms(24)} opacity={opacity} />
          </View>
        ))}
      </View>
    </View>
  );
}

type CreateTeamSwipeControlsProps = {
  /** e.g. "Swipe to select a banner" (rendered in forced small caps). */
  hintLabel: string;
  onUpload: () => void;
  handOffset?: number;
};

/** Swipe hint, label, OR divider and "Upload your own" (Figma steps 02/03). */
export function CreateTeamSwipeControls({
  hintLabel,
  onUpload,
  handOffset = 0,
}: CreateTeamSwipeControlsProps) {
  return (
    <View pointerEvents="box-none">
      <CreateTeamSwipeHint handOffset={handOffset} />

      <Text style={styles.swipeHintText}>
        {prepareFigmaForcedSmallCapsText(hintLabel)}
      </Text>

      <View style={styles.orRow}>
        <View style={styles.orLine} />
        <Text style={styles.orText}>OR</Text>
        <View style={styles.orLine} />
      </View>

      <SecondaryButton
        text={prepareFigmaForcedSmallCapsText("Upload your own")}
        onPress={onUpload}
        variant="green"
        textStyle={styles.uploadText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  swipeHintRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: ms(53),
  },
  chevronGroup: {
    flexDirection: "row",
    marginTop: ms(7),
    width: ms(54),
    height: ms(24),
  },
  // Figma overlaps the three 24pt chevrons on a 15pt step.
  chevronSlot: {
    width: ms(15),
    overflow: "visible",
  },
  flipped: {
    transform: [{ scaleX: -1 }],
  },
  handGroup: {
    width: ms(38),
    alignItems: "center",
  },
  handArrows: {
    flexDirection: "row",
    gap: ms(6),
  },
  hand: {
    width: ms(30),
    height: ms(30),
    marginTop: ms(-8),
  },
  swipeHintText: {
    marginTop: ms(35),
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(18),
      color: Colors.light.white,
      textAlign: "center",
    }),
    fontWeight: "500",
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(19),
    marginTop: ms(29),
    marginBottom: ms(15),
  },
  orLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.light.graylightshade,
  },
  orText: {
    color: Colors.light.graylightshade,
    fontFamily: fonts.primary.regular,
    fontSize: ms(14),
  },
  uploadText: {
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(18),
      color: Colors.light.green,
    }),
    fontWeight: "500",
  },
});
