import { fonts } from "@/assets/fonts";
import PrimaryButton from "@/components/atoms/Primary-button";
import { Colors } from "@/constants/theme";
import { useGetConnectTeamOptions } from "@/src/api/queries/useGetConnectTeamOptions";
import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { ms, s } from "@/src/utils/responsive";
import { Ionicons } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { forwardRef, useCallback, useMemo } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Carousel from "react-native-reanimated-carousel";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CREATE_TEAM_SWIPE_HINT_TOP,
  CreateTeamSwipeControls,
  useCreateTeamSwipeSelect,
} from "../../createteam/components/CreateTeamSwipeSelect";
import type { TeamBanner } from "../../createteam/teamBannerMockData";

const BANNER_HEIGHT = s(355);
const UPLOAD_ASPECT: [number, number] = [375, 355];
const LOGO_SIZE = s(114);
const LOGO_UPLOAD_ASPECT: [number, number] = [1, 1];

type EditBannerSheetProps = {
  currentBanner: TeamBanner;
  variant?: "banner" | "logo";
  isSaving: boolean;
  onClose: () => void;
  onSave: (banner: TeamBanner) => void;
};

function EditBannerContent({
  currentBanner,
  variant = "banner",
  isSaving,
  onClose,
  onSave,
}: EditBannerSheetProps) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { data, isLoading, isError } = useGetConnectTeamOptions();
  const isLogo = variant === "logo";
  const mediaOptions = isLogo ? data?.logos : data?.banners;
  const bannerOptions = useMemo<TeamBanner[]>(
    () => (mediaOptions ?? []).map(({ key, url }) => ({ id: key, uri: url })),
    [mediaOptions],
  );
  const onPermissionDenied = useCallback(() => {
    showToast("error", `Photo library permission is required to upload a ${variant}`);
  }, [variant]);
  const { items, activeIndex, setActiveIndex, selectedItem, handleUpload } =
    useCreateTeamSwipeSelect(
      bannerOptions,
      isLogo ? LOGO_UPLOAD_ASPECT : UPLOAD_ASPECT,
      currentBanner,
      onPermissionDenied,
      // Only backend options are offered; the current image just preselects.
      false,
    );
  const canSave = Boolean(selectedItem?.uri && selectedItem.uri !== currentBanner.uri);

  return (
    <BottomSheetView style={styles.screen}>
      <View
        style={isLogo ? styles.logoCarousel : styles.bannerWrap}
        pointerEvents={isSaving || isLoading ? "none" : "auto"}
      >
        <Carousel
          key={items[0]?.id}
          width={width}
          height={isLogo ? LOGO_SIZE : BANNER_HEIGHT}
          data={items}
          loop={items.length > 1}
          defaultIndex={activeIndex}
          pagingEnabled
          snapEnabled
          onSnapToItem={setActiveIndex}
          renderItem={({ item }) => (
            isLogo ? (
              <View style={[styles.logoSlot, { width }]}>
                <Image
                  source={{ uri: item.uri }}
                  style={styles.logoImage}
                  contentFit="cover"
                />
              </View>
            ) : (
              <Image
                source={{ uri: item.uri }}
                style={{ width, height: BANNER_HEIGHT }}
                contentFit="cover"
              />
            )
          )}
        />
        {!isLogo && <View style={styles.bannerDim} pointerEvents="none" />}
      </View>
      {!isLogo && (
        <LinearGradient
          colors={["rgba(8, 26, 47, 0)", Colors.light.blackBackground]}
          locations={[0, 2 / 3]}
          style={styles.bannerShade}
          pointerEvents="none"
        />
      )}
      <View style={styles.header} pointerEvents="box-none">
        <View style={styles.handle} />
        <View style={styles.titleRow}>
          <Pressable
            onPress={onClose}
            disabled={isSaving}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`Close ${variant} editor`}
            style={[styles.close, isLogo && styles.closeLogo]}
          >
            <Ionicons name="close" size={22} color={Colors.light.white} />
          </Pressable>
          <Text style={styles.title}>{isLogo ? "EDIT LOGO" : "EDIT YOUR BANNER"}</Text>
        </View>
      </View>
      <View
        style={[styles.content, { paddingBottom: Math.max(insets.bottom, ms(8)) }]}
        pointerEvents="box-none"
      >
        <View style={styles.body} pointerEvents="box-none">
          <View pointerEvents={isSaving || isLoading ? "none" : "box-none"}>
            <CreateTeamSwipeControls
              hintLabel={isLogo ? "Swipe to select a logo" : "Swipe to select a banner"}
              handOffset={ms(0)}
              onUpload={() => {
                handleUpload().catch((error: unknown) => {
                  showToast("error", getApiErrorMessage(error, "Unable to choose an image"));
                });
              }}
            />
          </View>
          {isLoading ? (
            <ActivityIndicator style={styles.status} color={Colors.light.white} />
          ) : isError ? (
            <Text style={styles.statusText}>
              Unable to load {isLogo ? "logos" : "banners"}. You can still upload your own.
            </Text>
          ) : null}
        </View>
        <PrimaryButton
          text="SAVE"
          disabled={!canSave || isSaving}
          disabledStyle={styles.disabledSaveButton}
          style={styles.saveButton}
          isLoading={isSaving}
          onPress={() => {
            if (selectedItem && canSave) onSave(selectedItem);
          }}
        />
      </View>
    </BottomSheetView>
  );
}

export const EditBannerSheet = forwardRef<BottomSheetModal, EditBannerSheetProps>(
  function EditBannerSheet(props, ref) {
    const renderBackdrop = useCallback(
      (backdropProps: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...backdropProps}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          pressBehavior={props.isSaving ? "none" : "close"}
        />
      ),
      [props.isSaving],
    );

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={["87%"]}
        enableDynamicSizing={false}
        enablePanDownToClose={!props.isSaving}
        enableContentPanningGesture={false}
        handleComponent={null}
        backdropComponent={renderBackdrop}
        backgroundStyle={styles.background}
      >
        <EditBannerContent {...props} />
      </BottomSheetModal>
    );
  },
);

const styles = StyleSheet.create({
  background: {
    backgroundColor: Colors.light.blackBackground,
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
  },
  screen: {
    flex: 1,
    overflow: "hidden",
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
  },
  bannerWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: BANNER_HEIGHT,
    backgroundColor: Colors.light.darkgrey,
  },
  logoCarousel: {
    position: "absolute",
    top: s(110),
    left: 0,
    right: 0,
    height: LOGO_SIZE,
  },
  logoSlot: {
    height: LOGO_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: LOGO_SIZE / 2,
    backgroundColor: Colors.light.darkgrey,
  },
  bannerDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.2)",
  },
  bannerShade: {
    position: "absolute",
    top: s(179),
    left: 0,
    right: 0,
    height: s(273),
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  handle: {
    marginTop: ms(14),
    width: ms(102),
    height: ms(4),
    borderRadius: ms(2),
    backgroundColor: Colors.light.grey,
  },
  titleRow: {
    height: ms(50),
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  close: {
    position: "absolute",
    left: ms(20),
    padding: ms(4),
  },
  closeLogo: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  title: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(16),
  },
  content: {
    flex: 1,
    paddingTop: CREATE_TEAM_SWIPE_HINT_TOP,
    paddingHorizontal: ms(16),
  },
  body: {
    flex: 1,
  },
  disabledSaveButton: {
    backgroundColor: Colors.light.green,
    opacity: 0.9,
  },
  saveButton: {
    width: "95%",
    alignSelf: "center",
    marginTop: ms(120),
    marginBottom: ms(26),
  },
  status: {
    marginTop: ms(12),
  },
  statusText: {
    marginTop: ms(12),
    color: Colors.light.white,
    textAlign: "center",
  },
});
