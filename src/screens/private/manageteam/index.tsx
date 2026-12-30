import { PencilIcon } from "@/assets/icons";
import { HeaderWithCrossTitleDynamicIcon } from "@/components/atoms/HeaderWithCrossTitleDynamicIcon";
import SecondaryButton from "@/components/atoms/Secondary-button";
import WarningModal from "@/components/atoms/WarningModal";
import { Colors } from "@/constants/theme";
import { useAddTeamDescription } from "@/src/api/mutations/useAddTeamDescription";
import { useLeaveConnectTeam } from "@/src/api/mutations/useLeaveConnectTeam";
import { useRemoveConnectTeamMember } from "@/src/api/mutations/useRemoveConnectTeamMember";
import { useTransferConnectTeamOwnership } from "@/src/api/mutations/useTransferConnectTeamOwnership";
import { useUpdateConnectTeamBanner } from "@/src/api/mutations/useUpdateConnectTeamBanner";
import { useUpdateConnectTeamLogo } from "@/src/api/mutations/useUpdateConnectTeamLogo";
import { isLocalImageUri, useUploadImage } from "@/src/api/mutations/useUploadImage";
import { useGetConnectTeam } from "@/src/api/queries/useGetConnectTeam";
import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import BottomSheet, { BottomSheetModal } from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  router,
  useLocalSearchParams,
  useNavigation,
  usePreventRemove,
} from "expo-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LeaderboardToggleRow } from "../createteam/components/LeaderboardToggleRow";
import { CreateTeamProgressModal } from "../createteam/components/CreateTeamProgressModal";
import type { TeamBanner } from "../createteam/teamBannerMockData";
import type { TeamMember } from "../teamprofile/mockData";
import { EditBannerSheet } from "./components/EditBannerSheet";
import { MemberPickerSheet } from "./components/MemberPickerSheet";
import { manageTeamStyles as styles } from "./styles";

const ABOUT_MAX = 150;
const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200";

function asParamString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return typeof value === "string" ? value.trim() : "";
}

export const ManageTeam = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    teamName?: string;
    bannerUri?: string;
    logoUri?: string;
    description?: string;
    teamChatEnabled?: string;
    teamId?: string;
  }>();

  const teamId = asParamString(params.teamId);
  const initialDescription = asParamString(params.description);
  const initialDescriptionRef = useRef(initialDescription);

  // Banner comes from the backend only; a just-saved pick shows until refetch.
  const [savedBannerUri, setBannerUri] = useState<string | null>(null);
  const [logoUri, setLogoUri] = useState(
    params.logoUri ??
      "https://images.unsplash.com/photo-1585036156171-3841649478f8?w=200",
  );
  const [teamName, setTeamName] = useState(params.teamName ?? "Badr's Team");
  const [description, setDescription] = useState(initialDescription);
  const [teamChatEnabled, setTeamChatEnabled] = useState(
    params.teamChatEnabled !== "0",
  );
  const { data: teamDetail } = useGetConnectTeam(teamId || null);
  const bannerUri =
    savedBannerUri ?? teamDetail?.banner?.url ?? params.bannerUri ?? "";
  const { mutateAsync: removeTeamMember } = useRemoveConnectTeamMember();
  const { mutateAsync: leaveTeam, isPending: isLeavingTeam } =
    useLeaveConnectTeam();
  const { mutateAsync: transferOwnership } = useTransferConnectTeamOwnership();
  const { mutateAsync: updateBanner } = useUpdateConnectTeamBanner();
  const { mutateAsync: updateLogo } = useUpdateConnectTeamLogo();
  const { mutateAsync: uploadImage } = useUploadImage();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isSavingLogo, setIsSavingLogo] = useState(false);
  const bannerSaveInProgress = useRef(false);
  const logoSaveInProgress = useRef(false);
  const bannerSheetRef = useRef<BottomSheetModal>(null);
  const logoSheetRef = useRef<BottomSheetModal>(null);
  const currentBanner = useMemo<TeamBanner>(
    () => ({
      id: teamDetail?.banner?.url === bannerUri ? teamDetail.banner.key : bannerUri,
      uri: bannerUri,
    }),
    [bannerUri, teamDetail?.banner?.key, teamDetail?.banner?.url],
  );
  const currentLogo = useMemo<TeamBanner>(
    () => ({
      id: teamDetail?.logo?.url === logoUri ? teamDetail.logo.key : logoUri,
      uri: logoUri,
    }),
    [logoUri, teamDetail?.logo?.key, teamDetail?.logo?.url],
  );

  // Backend member list is the source of truth; refetches after a removal.
  useEffect(() => {
    setMembers(
      (teamDetail?.members ?? []).map((member) => ({
        id: member.userId,
        name: member.name,
        handle: member.username ? `@${member.username}` : "",
        avatarUri: member.avatarUrl?.trim() || FALLBACK_AVATAR,
        isAdmin: member.isAdmin,
      })),
    );
  }, [teamDetail?.members]);

  const [pickerMode, setPickerMode] = useState<"transfer" | "remove">(
    "transfer",
  );
  const [pendingTransferMember, setPendingTransferMember] =
    useState<TeamMember | null>(null);
  const [transferModalVisible, setTransferModalVisible] = useState(false);
  const [leaveModalVisible, setLeaveModalVisible] = useState(false);
  const [saveChangesVisible, setSaveChangesVisible] = useState(false);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved"
  >("idle");
  const [allowLeave, setAllowLeave] = useState(false);
  const disableLeavePreventionRef = useRef<() => void>(() => {});

  const memberSheetRef = useRef<BottomSheet>(null);
  const saveCompletionTimeout = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(
    () => () => {
      if (saveCompletionTimeout.current) {
        clearTimeout(saveCompletionTimeout.current);
      }
    },
    [],
  );

  const isAboutOverLimit = description.length > ABOUT_MAX;
  const isDescriptionDirty =
    description.trim() !== initialDescriptionRef.current.trim();

  const otherMembers = useMemo(
    () => members.filter((member) => !member.isAdmin),
    [members],
  );

  const {
    mutateAsync: updateTeamAbout,
    isPending: isSavingDescription,
  } = useAddTeamDescription();

  const leaveScreen = useCallback(() => {
    setAllowLeave(true);
    setSaveChangesVisible(false);
    disableLeavePreventionRef.current();
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    router.back();
  }, [navigation]);

  const handleBackPress = useCallback(() => {
    if (isDescriptionDirty) {
      setSaveChangesVisible(true);
      return;
    }
    leaveScreen();
  }, [isDescriptionDirty, leaveScreen]);

  const handleSaveChanges = useCallback(async () => {
    if (isSavingDescription || saveStatus !== "idle") return;

    if (!teamId) {
      showToast("error", "Missing team id");
      return;
    }

    if (isAboutOverLimit) {
      showToast("error", `Description must be ${ABOUT_MAX} characters or less`);
      return;
    }

    setSaveChangesVisible(false);
    setSaveStatus("saving");

    try {
      await updateTeamAbout({
        teamId,
        about: description.trim(),
      });
      initialDescriptionRef.current = description.trim();
      setSaveStatus("saved");
      saveCompletionTimeout.current = setTimeout(leaveScreen, 700);
    } catch {
      setSaveStatus("idle");
      setSaveChangesVisible(true);
    }
  }, [
    description,
    isAboutOverLimit,
    isSavingDescription,
    leaveScreen,
    saveStatus,
    teamId,
    updateTeamAbout,
  ]);

  useLayoutEffect(() => {
    navigation.setOptions({
      header: ({ navigation: nav }: { navigation: typeof navigation }) => (
        <HeaderWithCrossTitleDynamicIcon
          title="MANAGE TEAM"
          navigation={nav}
          bgcolor="transparent"
          iconName="chevron-left"
          onBackPress={handleBackPress}
        />
      ),
    });
  }, [handleBackPress, navigation]);

  disableLeavePreventionRef.current = usePreventRemove(
    isDescriptionDirty && !allowLeave,
    () => {
      setSaveChangesVisible(true);
    },
  );

  const handleSaveBanner = useCallback(
    async (banner: TeamBanner) => {
      if (bannerSaveInProgress.current) return;
      if (!teamId) {
        showToast("error", "Missing team id");
        return;
      }

      bannerSaveInProgress.current = true;
      setIsSavingBanner(true);
      try {
        const bannerKey = isLocalImageUri(banner.uri)
          ? (await uploadImage(banner.uri)).key
          : banner.id;
        const savedBanner = await updateBanner({ teamId, bannerKey });
        setBannerUri(savedBanner.url);
        bannerSheetRef.current?.dismiss();
      } catch (error: unknown) {
        showToast("error", getApiErrorMessage(error, "Failed to update team banner"));
      } finally {
        bannerSaveInProgress.current = false;
        setIsSavingBanner(false);
      }
    },
    [teamId, updateBanner, uploadImage],
  );

  const handleSaveLogo = useCallback(
    async (logo: TeamBanner) => {
      if (logoSaveInProgress.current) return;
      if (!teamId) {
        showToast("error", "Missing team id");
        return;
      }

      logoSaveInProgress.current = true;
      setIsSavingLogo(true);
      try {
        const logoKey = isLocalImageUri(logo.uri)
          ? (await uploadImage(logo.uri)).key
          : logo.id;
        const savedLogo = await updateLogo({ teamId, logoKey });
        setLogoUri(savedLogo.url);
        logoSheetRef.current?.dismiss();
      } catch (error: unknown) {
        showToast("error", getApiErrorMessage(error, "Failed to update team logo"));
      } finally {
        logoSaveInProgress.current = false;
        setIsSavingLogo(false);
      }
    },
    [teamId, updateLogo, uploadImage],
  );

  const openMemberSheet = useCallback((mode: "transfer" | "remove") => {
    setPickerMode(mode);
    setPendingTransferMember(null);
    requestAnimationFrame(() => {
      memberSheetRef.current?.expand();
    });
  }, []);

  const isAdmin = teamDetail?.me?.isAdmin ?? true;
  const handleLeavePress = useCallback(() => {
    // Only an admin with other members must transfer ownership first.
    if (isAdmin && otherMembers.length > 0) {
      setTransferModalVisible(true);
      return;
    }
    setLeaveModalVisible(true);
  }, [isAdmin, otherMembers.length]);

  const handleSelectMember = useCallback(
    (member: TeamMember) => {
      if (pickerMode === "remove") {
        if (!teamId) return;
        memberSheetRef.current?.close();
        // Team query is invalidated on success → list updates from backend.
        removeTeamMember({ teamId, memberId: member.id }).catch(() => {
          // Error toast is shown by the mutation.
        });
        return;
      }
      setPendingTransferMember(member);
    },
    [pickerMode, removeTeamMember, teamId],
  );

  const handleConfirmTransfer = useCallback(async () => {
    if (!pendingTransferMember || !teamId) return;
    try {
      // Backend makes them admin and demotes us; team query refetches.
      await transferOwnership({
        teamId,
        adminUserId: pendingTransferMember.id,
      });
    } catch {
      return; // Error toast shown by the mutation.
    }
    setPendingTransferMember(null);
    memberSheetRef.current?.close();
    setLeaveModalVisible(true);
  }, [pendingTransferMember, teamId, transferOwnership]);

  const handleLeaveTeam = useCallback(async () => {
    if (!teamId || isLeavingTeam) return;
    try {
      // Last member (admin) leaving → backend deletes the team.
      await leaveTeam(teamId);
    } catch {
      return; // Error toast shown by the mutation; keep the modal open.
    }
    setLeaveModalVisible(false);
    setAllowLeave(true);
    disableLeavePreventionRef.current();
    router.replace("/(tabs)/(connect)");
  }, [isLeavingTeam, leaveTeam, teamId]);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 120 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View>
          <Image
            source={bannerUri ? { uri: bannerUri } : undefined}
            style={styles.banner}
            contentFit="cover"
          />
          <LinearGradient
            colors={[
              "transparent",
              "rgba(8, 26, 47, 0.15)",
              "rgba(8, 26, 47, 0.2)",
              "rgba(8, 26, 47, 0.40)",
              Colors.light.blackBackground,
            ]}
            locations={[0, 0.35, 0.58, 0.8, 1]}
            style={styles.bannerGradient}
            pointerEvents="none"
          />

          <Pressable
            style={styles.editBannerRow}
            onPress={() => bannerSheetRef.current?.present()}
          >
            <View style={styles.editIconCircle}>
              <PencilIcon size={18} color={Colors.light.white} />
            </View>
            <Text style={styles.editBannerText}>{"EDIT YOUR\nBANNER"}</Text>
          </Pressable>
        </View>

        <View style={styles.identityRow}>
          <Pressable style={styles.logoWrap} onPress={() => logoSheetRef.current?.present()}>
            <Image
              source={{ uri: logoUri }}
              style={styles.logo}
              contentFit="cover"
            />
            <View style={styles.logoEditBadge} pointerEvents="none">
              <View style={styles.logoEditCircle}>
                <PencilIcon color={Colors.light.white} size={20} />
              </View>
            </View>
          </Pressable>

          <View style={styles.nameCard}>
            <Text style={styles.nameLabel}>TEAM NAME</Text>
            <TextInput
              style={styles.nameInput}
              value={teamName}
              onChangeText={setTeamName}
              placeholder="Team name"
              placeholderTextColor={Colors.light.subtext}
            />
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionLabel}>ABOUT</Text>
          <TextInput
            style={[
              styles.aboutInput,
              isAboutOverLimit && styles.aboutInputError,
            ]}
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Add a short description for your team"
            placeholderTextColor={Colors.light.subtext}
          />
          <Text
            style={[
              styles.charCount,
              isAboutOverLimit && styles.charCountError,
            ]}
          >
            {description.length}/{ABOUT_MAX}
          </Text>

          <View style={styles.chatRow}>
            <LeaderboardToggleRow
              label="TEAM CHAT"
              enabled={teamChatEnabled}
              onToggle={() => setTeamChatEnabled((value) => !value)}
            />
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footerActions,
          { paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <SecondaryButton
          text="REMOVE MEMBER"
          variant="white"
          style={styles.removeMemberButton}
          textStyle={styles.removeMemberButtonText}
          onPress={() => openMemberSheet("remove")}
        />
        <SecondaryButton
          text="LEAVE AND DELETE TEAM"
          variant="green"
          onPress={handleLeavePress}
        />
      </View>

      <MemberPickerSheet
        ref={memberSheetRef}
        members={members}
        mode={pickerMode}
        onClose={() => {
          setPendingTransferMember(null);
          memberSheetRef.current?.close();
        }}
        onSelectMember={handleSelectMember}
        pendingTransferMember={pendingTransferMember}
        onConfirmTransfer={handleConfirmTransfer}
        onCancelTransfer={() => setPendingTransferMember(null)}
      />

      <EditBannerSheet
        ref={bannerSheetRef}
        currentBanner={currentBanner}
        isSaving={isSavingBanner}
        onClose={() => bannerSheetRef.current?.dismiss()}
        onSave={handleSaveBanner}
      />

      <EditBannerSheet
        ref={logoSheetRef}
        variant="logo"
        currentBanner={currentLogo}
        isSaving={isSavingLogo}
        onClose={() => logoSheetRef.current?.dismiss()}
        onSave={handleSaveLogo}
      />

      <WarningModal
        visible={saveChangesVisible}
        title="SAVE YOUR CHANGES?"
        primaryButtonText="Yes"
        secondaryButtonText="Cancel"
        primaryButtonVariant="green"
        primaryButtonStyle={styles.saveYesButton}
        primaryButtonTextStyle={styles.saveYesButtonText}
        secondaryButtonTextStyle={styles.saveCancelText}
        primaryButtonLoading={isSavingDescription}
        onPrimaryPress={handleSaveChanges}
        onSecondaryPress={() => {
          if (isSavingDescription) return;
          setSaveChangesVisible(false);
        }}
        onBackdropPress={() => {
          if (isSavingDescription) return;
          setSaveChangesVisible(false);
        }}
      />

      {saveStatus !== "idle" ? (
        <CreateTeamProgressModal status={saveStatus} />
      ) : null}

      <WarningModal
        visible={transferModalVisible}
        title="TRANSFER OWNERSHIP"
        message="Since you're the team admin, transfer ownership to another member before leaving the team."
        primaryButtonText="Continue"
        secondaryButtonText="Cancel"
        onPrimaryPress={() => {
          setTransferModalVisible(false);
          openMemberSheet("transfer");
        }}
        onSecondaryPress={() => setTransferModalVisible(false)}
        onBackdropPress={() => setTransferModalVisible(false)}
      />

      <WarningModal
        visible={leaveModalVisible}
        title="LEAVE TEAM?"
        message={
          otherMembers.length === 0
            ? "This will delete the team permanently."
            : "Are you sure you want to leave this team?"
        }
        primaryButtonText="Yes"
        secondaryButtonText="Cancel"
        primaryButtonLoading={isLeavingTeam}
        onPrimaryPress={handleLeaveTeam}
        onSecondaryPress={() => setLeaveModalVisible(false)}
        onBackdropPress={() => setLeaveModalVisible(false)}
      />
    </View>
  );
};
