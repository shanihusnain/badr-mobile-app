import { DotsWithCircle, ProfileInformationIcon } from "@/assets/icons";
import { HeaderWithCrossTitleDynamicIcon } from "@/components/atoms/HeaderWithCrossTitleDynamicIcon";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { Colors } from "@/constants/theme";
import { useSendConnectTeamMessage } from "@/src/api/mutations/useSendConnectTeamMessage";
import { useGetConnectTeam } from "@/src/api/queries/useGetConnectTeam";
import { useGetConnectTeamLeaderboard } from "@/src/api/queries/useGetConnectTeamLeaderboard";
import { useGetConnectTeamMessages } from "@/src/api/queries/useGetConnectTeamMessages";
import { useTeamTyping } from "@/src/realtime/useTeamTyping";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import BottomSheet from "@gorhom/bottom-sheet";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { InviteMemberSheet } from "./components/InviteMemberSheet";
import { RankMetricDropdown } from "./components/RankMetricDropdown";
import { TeamChatTab } from "./components/TeamChatTab";
import { TeamMemberRow } from "./components/TeamMemberRow";
import { TeamOptionsSheet } from "./components/TeamOptionsSheet";
import { TeamProfileTabs } from "./components/TeamProfileTabs";
import { ViewRankTab } from "./components/ViewRankTab";
import {
  DEFAULT_TEAM_BANNER,
  DEFAULT_TEAM_LOGO,
  type TeamMember,
} from "./mockData";
import type { ConnectRankPeriod } from "@/src/api/queries/useGetConnectTeam";
import { teamProfileStyles as styles } from "./styles";

type TeamTab = "info" | "rank" | "chat";

/**
 * Anchor for the rank dropdown. Tabs sit at `teamProfileStyles.tabsRow.top`
 * (104); this is kept 8pt above that so the dropdown keeps the same gap
 * below the tabs it had before the tabs were moved up.
 */
const TABS_TOP = 96;
/** Figma: tabs at 120, dropdown card at 166 → card sits 46pt below the tabs. */
const DROPDOWN_OFFSET_FROM_TABS = 46;

const FALLBACK_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200";

function asParamString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return typeof value === "string" ? value.trim() : "";
}

export const TeamProfile = () => {
  const navigation = useNavigation();
  const params = useLocalSearchParams<{
    teamId?: string;
    teamName?: string;
    bannerUri?: string;
    logoUri?: string;
    description?: string;
    role?: string;
  }>();

  const teamId = asParamString(params.teamId);
  const {
    data: teamDetail,
    isLoading: isLoadingTeam,
    isError: isTeamError,
  } = useGetConnectTeam(teamId || null);

  const [activeTab, setActiveTab] = useState<TeamTab>("info");
  const [rankDropdownOpen, setRankDropdownOpen] = useState(false);
  /** Window-relative top of the dropdown, captured when it opens. */
  const [dropdownTop, setDropdownTop] = useState(
    TABS_TOP + DROPDOWN_OFFSET_FROM_TABS,
  );
  /** Info/Rank scroll offset — the tabs scroll with the banner. */
  const scrollYRef = useRef(0);
  const [rankMetricId, setRankMetricId] = useState<string>("");
  const [rankPeriod, setRankPeriod] = useState<ConnectRankPeriod | null>(
    null,
  );
  const hasInitializedRankPrefs = useRef(false);

  const optionsSheetRef = useRef<BottomSheet>(null);
  const inviteSheetRef = useRef<BottomSheet>(null);

  useEffect(() => {
    if (!teamDetail?.me || hasInitializedRankPrefs.current) return;
    setRankMetricId(teamDetail.me.displayMetric ?? "");
    setRankPeriod(teamDetail.me.displayPeriod ?? null);
    hasInitializedRankPrefs.current = true;
  }, [teamDetail?.me]);

  const leaderboardParams = useMemo(() => {
    if (!teamId) return null;
    return {
      teamId,
      metric: rankMetricId || null,
      period: rankPeriod,
    };
  }, [rankMetricId, rankPeriod, teamId]);

  const {
    data: leaderboard,
    isLoading: isLoadingLeaderboard,
    isFetching: isFetchingLeaderboard,
  } = useGetConnectTeamLeaderboard(leaderboardParams);

  const shouldLoadMessages = activeTab === "chat";
  const {
    data: messagesData,
    isLoading: isLoadingMessages,
    isFetchingNextPage: isFetchingOlderMessages,
    hasNextPage: hasOlderMessages,
    fetchNextPage: fetchOlderMessages,
  } = useGetConnectTeamMessages(teamId || null, shouldLoadMessages);
  const { mutateAsync: sendMessage, isPending: isSendingMessage } =
    useSendConnectTeamMessage();
  const { typingUsers, notifyTyping, stopTyping } = useTeamTyping(
    teamId || null,
    shouldLoadMessages,
  );

  const teamName =
    teamDetail?.name?.trim() || asParamString(params.teamName) || "Team";
  const bannerUri =
    teamDetail?.banner?.url ||
    asParamString(params.bannerUri) ||
    DEFAULT_TEAM_BANNER;
  const logoUri =
    teamDetail?.logo?.url || asParamString(params.logoUri) || DEFAULT_TEAM_LOGO;
  const description =
    teamDetail?.about?.trim() || asParamString(params.description) || "";
  const chatEnabled =
    messagesData?.chatEnabled ?? teamDetail?.chatEnabled ?? true;
  const isAdmin = teamDetail?.me?.isAdmin ?? params.role !== "member";
  const inviteCode = teamDetail?.inviteCode ?? "";
  const referralCode = teamDetail?.referral?.code ?? "";
  const inviteShareText = teamDetail?.inviteShareText;

  const members = useMemo<TeamMember[]>(() => {
    if (!teamDetail?.members?.length) return [];
    return teamDetail.members.map((member) => ({
      id: member.userId,
      name: member.name,
      handle: member.username ? `@${member.username}` : "",
      avatarUri: member.avatarUrl?.trim() || FALLBACK_AVATAR,
      isAdmin: member.isAdmin,
    }));
  }, [teamDetail?.members]);

  const meMember = useMemo(
    () => teamDetail?.members?.find((member) => member.isMe) ?? null,
    [teamDetail?.members],
  );

  const rankMetrics = useMemo(() => {
    const fromLeaderboard = leaderboard?.metrics;
    const source =
      fromLeaderboard && fromLeaderboard.length > 0
        ? fromLeaderboard
        : (teamDetail?.metrics ?? []);

    return source.map((metric) => ({
      id: metric.metric,
      label: metric.label.toUpperCase(),
      periods: (metric.periods ?? []).map((option) => ({
        id: option.period,
        label: option.tab,
      })),
    }));
  }, [leaderboard?.metrics, teamDetail?.metrics]);

  const selectedMetricLabel =
    leaderboard?.metric?.label?.toUpperCase() ||
    rankMetrics.find((metric) => metric.id === rankMetricId)?.label ||
    "VIEW RANK";

  const rankEntries = useMemo(() => {
    if (!leaderboard?.members?.length) return [];
    // The leaderboard response can come back with `avatarUrl: null` even when
    // the team detail (Info tab) has the member's photo, so fall back to it by
    // userId, then to the same default avatar Info uses.
    const teamAvatarById = new Map(
      (teamDetail?.members ?? []).map((member) => [
        member.userId,
        member.avatarUrl?.trim() ?? "",
      ]),
    );
    return leaderboard.members.map((member) => ({
      id: member.userId,
      name: member.name,
      handle: member.username ? `@${member.username}` : "",
      avatarUri:
        member.avatarUrl?.trim() ||
        teamAvatarById.get(member.userId) ||
        FALLBACK_AVATAR,
      isAdmin: Boolean(member.isAdmin),
      scoreLabel: member.scoreLabel,
    }));
  }, [leaderboard?.members, teamDetail?.members]);

  const totalLabel = leaderboard?.totalLabel ?? "";
  // Design: "TODAY" / "THU, 17/12 - WED, 23/12" — the backend's rangeLabel.
  const periodLabel = (
    leaderboard?.rangeLabel ??
    leaderboard?.periodLabel ??
    ""
  ).toUpperCase();
  const lastUpdated = leaderboard?.lastUpdatedText ?? "";

  // Each leaderboard has its own tabs; when the chosen period isn't one of
  // them, its first is shown (same rule as the backend's resolvePeriod).
  const rankPeriodTabs =
    rankMetrics.find((metric) => metric.id === rankMetricId)?.periods ?? [];
  const selectedRankPeriod = rankPeriodTabs.some((tab) => tab.id === rankPeriod)
    ? (rankPeriod ?? undefined)
    : rankPeriodTabs[0]?.id;

  const openOptionsSheet = useCallback(() => {
    setRankDropdownOpen(false);
    optionsSheetRef.current?.expand();
  }, []);

  const closeRankDropdown = useCallback(() => {
    setRankDropdownOpen(false);
  }, []);

  const handleRankTabPress = useCallback(() => {
    if (rankDropdownOpen) {
      setRankDropdownOpen(false);
      return;
    }
    // Anchor under the tabs wherever they are now (chat's banner never scrolls).
    const scrollY = activeTab === "chat" ? 0 : scrollYRef.current;
    setDropdownTop(TABS_TOP + DROPDOWN_OFFSET_FROM_TABS - scrollY);
    setRankDropdownOpen(true);
  }, [activeTab, rankDropdownOpen]);

  const handleSelectMetric = useCallback((metricId: string) => {
    setRankMetricId(metricId);
    setRankDropdownOpen(false);
    setActiveTab("rank");
  }, []);

  const handleInfoPress = useCallback(() => {
    setRankDropdownOpen(false);
    setActiveTab("info");
  }, []);

  const handleChatPress = useCallback(() => {
    setRankDropdownOpen(false);
    setActiveTab("chat");
  }, []);

  const openInviteSheet = useCallback(() => {
    optionsSheetRef.current?.close();
    requestAnimationFrame(() => {
      inviteSheetRef.current?.expand();
    });
  }, []);

  const openManageTeam = useCallback(() => {
    optionsSheetRef.current?.close();
    router.push({
      pathname: "/manageteam",
      params: {
        teamId,
        teamName,
        bannerUri,
        logoUri,
        description,
        teamChatEnabled: chatEnabled ? "1" : "0",
      },
    });
  }, [bannerUri, chatEnabled, description, logoUri, teamId, teamName]);

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (!teamId) return;
      stopTyping();
      await sendMessage({ teamId, text });
    },
    [sendMessage, stopTyping, teamId],
  );

  const handleTypingChange = useCallback(
    (text: string) => {
      if (!text.trim()) {
        stopTyping();
        return;
      }
      notifyTyping();
    },
    [notifyTyping, stopTyping],
  );

  const handleLoadOlderMessages = useCallback(() => {
    if (!hasOlderMessages || isFetchingOlderMessages) return;
    void fetchOlderMessages();
  }, [fetchOlderMessages, hasOlderMessages, isFetchingOlderMessages]);

  useLayoutEffect(() => {
    // Figma: only the rank view shows the team name; Info/Chat have no title.
    // The dropdown opening must not change it (that shifted the layout).
    const headerTitle =
      activeTab === "rank" || rankDropdownOpen ? teamName.toUpperCase() : "";

    navigation.setOptions({
      header: ({ navigation: nav }: { navigation: typeof navigation }) => (
        <HeaderWithCrossTitleDynamicIcon
          title={headerTitle}
          navigation={nav}
          bgcolor="transparent"
          iconName="chevron-left"
          rightIcon={<DotsWithCircle size={20} color={Colors.light.white} />}
          onRightPress={openOptionsSheet}
          leftButtonBackground="rgba(255,255,255,0.08)"
          rightButtonBackground="rgba(255,255,255,0.08)"
        />
      ),
    });
  }, [activeTab, navigation, openOptionsSheet, rankDropdownOpen, teamName]);

  const memberCount = teamDetail?.memberCount ?? members.length;
  const memberCountLabel = `${memberCount} MEMBER${memberCount === 1 ? "" : "S"}`;

  const middleTabLabel =
    activeTab === "rank" && !rankDropdownOpen
      ? selectedMetricLabel
      : "VIEW RANK";

  // The metric dropdown is an overlay (Figma "Display Rank"): the content
  // underneath stays exactly as it was, so opening it never shifts layout.
  const showInfoContent = activeTab === "info";
  const showRankContent = activeTab === "rank";

  const tabs = (
    <TeamProfileTabs
      activeTab={activeTab}
      middleTabLabel={middleTabLabel}
      rankHighlighted={rankDropdownOpen}
      onInfoPress={handleInfoPress}
      onRankPress={handleRankTabPress}
      onChatPress={handleChatPress}
    />
  );

  /**
   * Figma Info / Chat: a 355pt banner image (4× 20% black) sits BEHIND the
   * content, fading to the background from 160→433 (solid at 2/3). The block
   * itself is only 286pt tall so the logo/name row starts at Figma's y=286 and
   * overlaps the lower part of the image instead of pushing it down.
   */
  const renderFullBanner = () => (
    <View style={styles.fullBannerBlock}>
      <Image
        source={{ uri: bannerUri }}
        style={styles.fullBannerImage}
        contentFit="cover"
      />
      <View style={styles.fullBannerDim} pointerEvents="none" />
      <LinearGradient
        colors={["rgba(8, 26, 47, 0)", Colors.light.blackBackground]}
        locations={[0, 2 / 3]}
        style={styles.fullBannerShade}
        pointerEvents="none"
      />
      {tabs}
    </View>
  );

  /** Rank view keeps the shorter banner. */
  const renderCompactBanner = () => (
    <View>
      <Image
        source={{ uri: bannerUri }}
        style={styles.bannerCompact}
        contentFit="cover"
      />
      <LinearGradient
        colors={[
          "transparent",
          "rgba(8, 26, 47, 0.15)",
          "rgba(8, 26, 47, 0.55)",
          "rgba(8, 26, 47, 0.9)",
          Colors.light.blackBackground,
        ]}
        locations={[0, 0.35, 0.58, 0.8, 1]}
        style={styles.bannerGradient}
        pointerEvents="none"
      />
      {tabs}
    </View>
  );

  if (!teamId) {
    return (
      <View style={[styles.screen, styles.centeredState]}>
        <Text style={styles.stateText}>Missing team id.</Text>
      </View>
    );
  }

  if (isLoadingTeam) {
    return (
      <View style={[styles.screen, styles.centeredState]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  if (isTeamError || !teamDetail) {
    return (
      <View style={[styles.screen, styles.centeredState]}>
        <Text style={styles.stateText}>Unable to load this team.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {activeTab === "chat" ? (
        <View style={styles.flex}>
          {renderFullBanner()}
          <TeamChatTab
            enabled={chatEnabled}
            teamName={teamName}
            teamLogoUri={logoUri}
            userAvatarUri={meMember?.avatarUrl}
            messages={messagesData?.messages ?? []}
            isLoading={isLoadingMessages}
            isSending={isSendingMessage}
            isFetchingOlder={isFetchingOlderMessages}
            hasOlderMessages={Boolean(hasOlderMessages)}
            typingUsers={typingUsers}
            onLoadOlder={handleLoadOlderMessages}
            onTypingChange={handleTypingChange}
            onSend={handleSendMessage}
          />
        </View>
      ) : (
        <View style={styles.flex}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            scrollEnabled={!rankDropdownOpen}
            scrollEventThrottle={16}
            // Rank tab: let content reach the bottom so its loader can centre
            // in the empty space below the period chips.
            contentContainerStyle={
              showRankContent ? styles.rankScrollContent : undefined
            }
            onScroll={(event) => {
              scrollYRef.current = event.nativeEvent.contentOffset.y;
            }}
          >
            {showRankContent ? renderCompactBanner() : renderFullBanner()}

            {showInfoContent ? (
              <>
                <View style={styles.identityRow}>
                  <Image
                    source={{ uri: logoUri }}
                    style={styles.logo}
                    contentFit="cover"
                  />
                  <Text style={styles.teamName}>{teamName}</Text>
                </View>

                <View style={styles.content}>
                  <Text style={styles.sectionLabel}>
                    {prepareFigmaForcedSmallCapsText("ABOUT")}
                  </Text>
                  {description ? (
                    <Text style={styles.descriptionText}>{description}</Text>
                  ) : isAdmin ? (
                    <Pressable
                      style={styles.addDescriptionButton}
                      onPress={openManageTeam}
                    >
                      <Text style={styles.addDescriptionText}>
                        ADD DESCRIPTION
                      </Text>
                    </Pressable>
                  ) : (
                    <Text style={styles.descriptionText}>
                      No description yet.
                    </Text>
                  )}

                  <Text style={[styles.sectionLabel, styles.sectionSpacing]}>
                    {prepareFigmaForcedSmallCapsText(memberCountLabel)}
                  </Text>

                  {isAdmin ? (
                    <Pressable
                      style={styles.addMembersRow}
                      onPress={openInviteSheet}
                    >
                      <View style={styles.addMembersIcon}>
                        <ProfileInformationIcon
                          Color={Colors.light.green}
                          size={18}
                        />
                      </View>
                      <Text style={styles.addMembersText}>ADD MEMBERS</Text>
                    </Pressable>
                  ) : null}

                  {members.map((member) => (
                    <TeamMemberRow key={member.id} member={member} />
                  ))}
                </View>
              </>
            ) : null}

            {showRankContent ? (
              <View style={styles.rankContentOffset}>
                <ViewRankTab
                  metricLabel={selectedMetricLabel}
                  periods={rankPeriodTabs}
                  period={selectedRankPeriod}
                  onPeriodChange={setRankPeriod}
                  totalLabel={totalLabel}
                  periodLabel={periodLabel}
                  lastUpdated={lastUpdated}
                  entries={rankEntries}
                  isLoading={isLoadingLeaderboard || isFetchingLeaderboard}
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      )}

      {/* Rendered for every tab (it used to live in the Info/Rank branch only,
          so VIEW RANK did nothing while Chat was selected). */}
      {rankDropdownOpen ? (
        <View style={styles.dropdownLayer} pointerEvents="box-none">
          <Pressable
            style={styles.dropdownBackdrop}
            onPress={closeRankDropdown}
          />
          <View style={[styles.dropdownAnchor, { top: dropdownTop }]}>
            <RankMetricDropdown
              metrics={rankMetrics}
              selectedMetricId={
                rankMetricId || leaderboard?.metric?.metric || ""
              }
              onSelect={handleSelectMetric}
            />
          </View>
        </View>
      ) : null}

      <TeamOptionsSheet
        ref={optionsSheetRef}
        onClose={() => optionsSheetRef.current?.close()}
        onAddMember={openInviteSheet}
        onNotificationSettings={() => {
          optionsSheetRef.current?.close();
          router.push({
            pathname: "/chatnotificationsettings",
            params: { teamId },
          });
        }}
        onManageTeam={openManageTeam}
      />

      <InviteMemberSheet
        ref={inviteSheetRef}
        inviteCode={inviteCode}
        referralCode={referralCode}
        shareText={inviteShareText}
        onClose={() => inviteSheetRef.current?.close()}
      />
    </View>
  );
};
