import { fonts } from "@/assets/fonts";
import {
  AddIcon,
  EnterInviteCode,
  ReferUserIcon,
  ThreeDotsIcon,
} from "@/assets/icons";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import MoreActionButton from "@/components/atoms/MoreActionButton";
import PrimaryButton from "@/components/atoms/Primary-button";
import {
  PastAchievementStudyMaterial,
  type StudyMaterialItem,
} from "@/components/molecules/PastAchievementStudyMaterial";
import { Colors } from "@/constants/theme";
import { useUpdateConnectTeamMe } from "@/src/api/mutations/useUpdateConnectTeamMe";
import {
  useConnectHomeData,
  type ConnectHomeLearnMoreItem,
  type ConnectHomeTeam,
} from "@/src/api/queries/useConnectHomeData";
import { useGetConnectTeam } from "@/src/api/queries/useGetConnectTeam";
import { ms } from "@/src/utils/responsive";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from "react-native";
import { getDiscoverPreviewItems } from "../learnmorescreen/mockData";
import { EditDisplayRankSheet } from "./components/EditDisplayRankSheet";
import { MyTeamsList } from "./components/MyTeamsList";
import {
  type DisplayRankMetric,
  type DisplayRankPeriod,
  type MyTeam,
} from "./myTeamsMockData";

type ConnectActionButton = {
  title: string;
  description: string;
  icon: ReactNode;
  onPress: () => void;
};

type ConnectHomeSection = {
  id: string;
  title: string;
  description?: string;
  titleIcon?: ReactNode;
  button?: ConnectActionButton[];
  showMyTeams?: boolean;
};

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function asNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function mapConnectHomeTeams(teams: ConnectHomeTeam[] | undefined): MyTeam[] {
  if (!Array.isArray(teams) || teams.length === 0) return [];

  return teams.flatMap((team) => {
    const id = asString(team.id);
    const name = asString(team.name);
    if (!id || !name) return [];

    const selectedMetricId =
      asString(team.rank?.metric?.metric) ?? "PRAYER_QIYAM";

    return [
      {
        id,
        name,
        avatarUri: asString(team.logo?.url) ?? "",
        selectedMetricId,
        selectedPeriod: team.rank?.period ?? "DAILY",
        displayRankLabel: asString(team.rank?.chipLabel) ?? "",
        rankPosition: asNumber(team.rank?.position) ?? 0,
        rankTotal: asNumber(team.rank?.of) ?? 0,
      } satisfies MyTeam,
    ];
  });
}

function mapLearnMoreItems(
  items: ConnectHomeLearnMoreItem[] | undefined,
): StudyMaterialItem[] {
  if (!Array.isArray(items) || items.length === 0) return [];

  return items.flatMap((raw, index) => {
    // Backend shape isn't final yet: accept the likely key names.
    const imageField = raw.image as { url?: unknown } | undefined;
    const thumbnail =
      asString(raw.thumbnail) ??
      asString(raw.thumbnailUrl) ??
      asString(raw.imageUrl) ??
      asString(imageField?.url);
    const description = asString(raw.description) ?? asString(raw.title);
    if (!thumbnail || !description) return [];

    const typeRaw = asString(raw.type)?.toLowerCase();
    const type: StudyMaterialItem["type"] =
      typeRaw === "video" || typeRaw === "podcast" || typeRaw === "article"
        ? typeRaw
        : "article";

    const idNum = asNumber(raw.id);
    const id =
      idNum ??
      (typeof raw.id === "string" ? Number.parseInt(raw.id, 10) : index + 1);

    return [
      {
        id: Number.isFinite(id) ? id : index + 1,
        thumbnail,
        type,
        description,
      } satisfies StudyMaterialItem,
    ];
  });
}

export const ConnectHome = () => {
  const teamsMenuSheetRef = useRef<BottomSheetModal>(null);
  const editRankSheetRef = useRef<BottomSheet>(null);
  const { data: connectHomeData, isLoading: isLoadingConnectHome } =
    useConnectHomeData();
  const { mutateAsync: updateConnectTeamMe, isPending: isUpdatingDisplayRank } =
    useUpdateConnectTeamMe();
  const apiTeams = useMemo(
    () => mapConnectHomeTeams(connectHomeData?.teams),
    [connectHomeData?.teams],
  );
  const [myTeams, setMyTeams] = useState<MyTeam[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<MyTeam | null>(null);

  const {
    data: selectedTeamDetail,
    isLoading: isLoadingTeamDetail,
    isFetching: isFetchingTeamDetail,
  } = useGetConnectTeam(selectedTeam?.id);

  useEffect(() => {
    setMyTeams(apiTeams);
  }, [apiTeams]);

  const displayRankMetrics = useMemo<DisplayRankMetric[]>(() => {
    const metrics = selectedTeamDetail?.metrics;
    if (!Array.isArray(metrics) || metrics.length === 0) return [];

    return metrics.flatMap((metric) => {
      const id = asString(metric.metric);
      const label = asString(metric.label);
      if (!id || !label) return [];
      const periods = (metric.periods ?? []).map((option) => ({
        id: option.period,
        label: option.option,
      }));
      return [
        { id, label: label.toUpperCase(), periods } satisfies DisplayRankMetric,
      ];
    });
  }, [selectedTeamDetail?.metrics]);

  const editSheetTeam = useMemo<MyTeam | null>(() => {
    if (!selectedTeam) return null;

    const me = selectedTeamDetail?.me;
    if (!me) return selectedTeam;

    return {
      ...selectedTeam,
      selectedMetricId:
        asString(me.displayMetric) ?? selectedTeam.selectedMetricId,
      selectedPeriod: me.displayPeriod ?? selectedTeam.selectedPeriod,
    };
  }, [selectedTeam, selectedTeamDetail?.me]);

  const hasJoinedTeams = myTeams.length > 0;
  const visibleTeamCount = connectHomeData?.visibleTeamCount ?? 4;
  const referral = connectHomeData?.referral;
  const learnMoreItems = useMemo(() => {
    const fromApi = mapLearnMoreItems(connectHomeData?.learnMore);
    if (fromApi.length > 0) return fromApi;
    // Backend doesn't send learn-more content yet: fall back to the same
    // catalog the "VIEW ALL" (Discover) screen shows.
    return getDiscoverPreviewItems().map(
      (item, index): StudyMaterialItem => ({
        id: index + 1,
        thumbnail: item.thumbnail,
        type: item.type,
        description: item.title,
      }),
    );
  }, [connectHomeData?.learnMore]);

  const closeTeamsMenu = useCallback(() => {
    teamsMenuSheetRef.current?.dismiss();
  }, []);

  const renderTeamsMenuBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        pressBehavior="close"
      />
    ),
    [],
  );

  const closeEditRankSheet = useCallback(() => {
    editRankSheetRef.current?.close();
    setSelectedTeam(null);
  }, []);

  const handleTeamPress = useCallback((team: MyTeam) => {
    router.push({
      pathname: "/teamprofile",
      params: {
        teamId: team.id,
        teamName: team.name,
        bannerUri: team.avatarUri,
        logoUri: team.avatarUri,
      },
    });
  }, []);

  const handleRankPress = useCallback((team: MyTeam) => {
    setSelectedTeam(team);
    requestAnimationFrame(() => {
      editRankSheetRef.current?.expand();
    });
  }, []);

  const handleApplyDisplayRank = useCallback(
    async (payload: {
      teamId: string;
      metricId: string;
      period: DisplayRankPeriod;
    }) => {
      try {
        await updateConnectTeamMe({
          teamId: payload.teamId,
          body: {
            displayMetric: payload.metricId,
            displayPeriod: payload.period,
          },
        });
        // Connect home + team detail caches are invalidated in the mutation.
        closeEditRankSheet();
      } catch {
        // Toast is handled in the mutation.
      }
    },
    [closeEditRankSheet, updateConnectTeamMe],
  );

  const sections = useMemo<ConnectHomeSection[]>(
    () => [
      {
        id: "referral",
        title: "GET ONE MONTH FREE",
        button: [
          {
            title: "REFER A FRIEND",
            description: "Get one month credit for each friend you refer",
            icon: <ReferUserIcon size={34} />,
            onPress: () => {
              router.push({
                pathname: "/friendreferal",
                params: {
                  code: referral?.code ?? "",
                  shareText: referral?.shareText ?? "",
                },
              });
            },
          },
        ],
      },
      {
        id: "teams",
        title: "TEAMS",
        titleIcon: <ThreeDotsIcon />,
        description: hasJoinedTeams
          ? undefined
          : "Create teams, invite friends, and track each other's progress with leaderboards.",
        showMyTeams: hasJoinedTeams,
        button: hasJoinedTeams
          ? undefined
          : [
              {
                title: "CREATE TEAM",
                description: "",
                icon: <AddIcon size={26} />,
                onPress: () => {
                  router.push("/createteam");
                },
              },
              {
                title: "ENTER INVITE CODE",
                description: "",
                icon: <EnterInviteCode size={26} />,
                onPress: () => {
                  router.push("/enterinvitecode");
                },
              },
            ],
      },
    ],
    [hasJoinedTeams, referral?.code, referral?.shareText],
  );

  const renderItem = useCallback<ListRenderItem<ConnectHomeSection>>(
    ({ item }) => (
      <View
        style={[
          styles.section,
          item.id === "referral" && styles.referralSection,
          item.id === "teams" && styles.teamsSection,
        ]}
      >
        <View
          style={[
            styles.sectionHeader,
            item.id === "teams" && styles.teamsHeader,
          ]}
        >
          <View style={styles.titleRow}>
            <Text style={styles.sectionTitle}>{item.title}</Text>
            {item.titleIcon ? (
              <Pressable
                onPress={() => teamsMenuSheetRef.current?.present()}
                hitSlop={12}
                style={styles.moreButton}
              >
                {item.titleIcon}
              </Pressable>
            ) : null}
          </View>
          {!!item.description && (
            <Text style={styles.sectionDescription}>{item.description}</Text>
          )}
        </View>

        {item.showMyTeams ? (
          <MyTeamsList
            teams={myTeams}
            visibleTeamCount={visibleTeamCount}
            onTeamPress={handleTeamPress}
            onRankPress={handleRankPress}
          />
        ) : (
          item.button?.map((button, index) => (
            <View
              key={button.title}
              style={
                item.id === "teams" && index > 0
                  ? styles.teamsButtonGap
                  : undefined
              }
            >
              <MoreActionButton
                title={button.title}
                description={button.description}
                icon={button.icon}
                onPress={button.onPress}
              />
            </View>
          ))
        )}
      </View>
    ),
    [handleRankPress, handleTeamPress, myTeams, visibleTeamCount],
  );

  const ListFooter = useCallback(() => {
    if (learnMoreItems.length === 0) return null;
    return (
      <PastAchievementStudyMaterial
        items={learnMoreItems}
        title="LEARN MORE"
        showSeeAll
        seeAllLabel="VIEW ALL"
        titleStyle={styles.learnMoreTitle}
        seeAllTextStyle={styles.learnMoreViewAll}
        seeAllChevronSize={20}
        topSpacing={6}
        onSeeAllPress={() => router.push("/(tabs)/(connect)/learnmorescreen")}
      />
    );
  }, [learnMoreItems]);

  if (isLoadingConnectHome) {
    return (
      <BlackScreenWrapper edges={[]}>
        <View style={styles.loadingContainer}>
          <LoadingComponent size="large" />
        </View>
      </BlackScreenWrapper>
    );
  }

  return (
    <BlackScreenWrapper edges={[]}>
      <FlatList
        data={sections}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListFooterComponent={ListFooter}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      />

      <BottomSheetModal
        ref={teamsMenuSheetRef}
        snapPoints={["34%"]}
        enableDynamicSizing={false}
        enablePanDownToClose
        backdropComponent={renderTeamsMenuBackdrop}
        backgroundStyle={styles.sheetBackground}
        handleStyle={styles.sheetHandleContainer}
        handleIndicatorStyle={styles.sheetHandle}
      >
        <BottomSheetScrollView contentContainerStyle={styles.sheetContent}>
          <MoreActionButton
            title="CREATE TEAM"
            icon={<AddIcon size={26} color={Colors.light.graylightshade} />}
            variant="sheet"
            style={styles.sheetActionButton}
            onPress={() => {
              closeTeamsMenu();
              router.push("/createteam");
            }}
          />
          <MoreActionButton
            title="ENTER INVITE CODE"
            icon={
              <EnterInviteCode size={26} color={Colors.light.graylightshade} />
            }
            variant="sheet"
            style={styles.sheetActionButton}
            onPress={() => {
              closeTeamsMenu();
              router.push("/enterinvitecode");
            }}
          />
          <PrimaryButton
            text="CANCEL"
            onPress={closeTeamsMenu}
            style={styles.sheetCancelButton}
          />
        </BottomSheetScrollView>
      </BottomSheetModal>

      <EditDisplayRankSheet
        ref={editRankSheetRef}
        team={editSheetTeam}
        metrics={displayRankMetrics}
        isLoadingMetrics={
          Boolean(selectedTeam) &&
          (isLoadingTeamDetail || isFetchingTeamDetail) &&
          displayRankMetrics.length === 0
        }
        isApplying={isUpdatingDisplayRank}
        onClose={closeEditRankSheet}
        onApply={handleApplyDisplayRank}
      />
    </BlackScreenWrapper>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  contentContainer: {
    paddingBottom: 24,
  },
  section: {
    marginBottom: 20,
  },
  referralSection: {
    marginTop: 12,
  },
  teamsSection: {
    marginTop: 10,
  },
  teamsButtonGap: {
    marginTop: 6,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  teamsHeader: {
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  moreButton: {
    padding: 8,
    margin: -8,
  },
  sectionTitle: {
    color: Colors.light.white,
    fontSize: 16,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
  },
  sectionDescription: {
    color: Colors.light.subtext,
    fontSize: 14,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    lineHeight: 14,
    marginTop: 12,
  },
  // SF Pro Text Medium 16 / 20, uppercase (design spec).
  learnMoreTitle: {
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 0,
    textTransform: "uppercase",
    textAlignVertical: "center",
  },
  // SF Pro Text Semibold 14 / 18, right-aligned, uppercase (design spec).
  learnMoreViewAll: {
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0,
    textAlign: "right",
    textTransform: "uppercase",
    textAlignVertical: "center",
  },
  sheetContent: {
    paddingHorizontal: ms(20),
    paddingTop: ms(32),
    paddingBottom: ms(40),
    gap: 4,
  },
  sheetBackground: {
    backgroundColor: Colors.light.blackBackground,
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
  },
  sheetHandleContainer: {
    paddingTop: ms(8),
    paddingBottom: ms(4),
  },
  sheetHandle: {
    backgroundColor: Colors.light.grey,
    width: ms(102),
  },
  sheetCancelButton: {
    width: "92%",
    alignSelf: "center",
  },
  sheetActionButton: {
    borderRadius: ms(12),
  },
});
