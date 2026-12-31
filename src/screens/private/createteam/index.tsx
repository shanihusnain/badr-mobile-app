import { fonts } from "@/assets/fonts";
import { HeaderWithCrossTitleDynamicIcon } from "@/components/atoms/HeaderWithCrossTitleDynamicIcon";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { Colors } from "@/constants/theme";
import { useCreateConnectTeam } from "@/src/api/mutations/useCreateConnectTeam";
import {
  isLocalImageUri,
  useUploadImage,
} from "@/src/api/mutations/useUploadImage";
import { useGetConnectTeamOptions } from "@/src/api/queries/useGetConnectTeamOptions";
import { ms } from "@/src/utils/responsive";
import axios from "axios";
import { router, useNavigation } from "expo-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Alert, Platform, Text, View } from "react-native";
import { ChooseBannerStep } from "./components/ChooseBannerStep";
import { ChooseLeaderboardStep } from "./components/ChooseLeaderboardStep";
import { ChooseLogoStep } from "./components/ChooseLogoStep";
import { ChooseTeamNameStep } from "./components/ChooseTeamNameStep";
import { CreateTeamProgressModal } from "./components/CreateTeamProgressModal";
import { createTeamStyles as styles } from "./styles";
import type { TeamBanner } from "./teamBannerMockData";
import type { TeamLogo } from "./teamLogoMockData";

type CreateTeamStep = "name" | "banner" | "logo" | "leaderboard";

const STEP_META: Record<
  CreateTeamStep,
  { highlight: string; secondTitle: string; backTo: CreateTeamStep | null }
> = {
  name: {
    highlight: "01",
    secondTitle: "CHOOSE TEAM NAME",
    backTo: null,
  },
  banner: {
    highlight: "02",
    secondTitle: "CHOOSE YOUR BANNER",
    backTo: "name",
  },
  logo: {
    highlight: "03",
    secondTitle: "CHOOSE YOUR LOGO",
    backTo: "banner",
  },
  leaderboard: {
    highlight: "04",
    secondTitle: "CHOOSE YOUR LEADERBOARD",
    backTo: "logo",
  },
};

export const CreateTeam = () => {
  const navigation = useNavigation();
  const { data: teamOptions, isLoading, isError } = useGetConnectTeamOptions();
  const { mutateAsync: createTeam } = useCreateConnectTeam();
  const { mutateAsync: uploadImage } = useUploadImage();

  const [step, setStep] = useState<CreateTeamStep>("name");
  const [creationStatus, setCreationStatus] = useState<
    "idle" | "creating" | "created"
  >("idle");
  const creationInProgress = useRef(false);
  const mounted = useRef(true);
  const completionTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [teamName, setTeamName] = useState("");
  const [bannerUri, setBannerUri] = useState<string | null>(null);
  const [bannerKey, setBannerKey] = useState<string | null>(null);
  const [logoUri, setLogoUri] = useState<string | null>(null);
  const [logoKey, setLogoKey] = useState<string | null>(null);
  // Raw picker ids (incl. `upload-…`) so steps reopen on the same item.
  const [bannerPickId, setBannerPickId] = useState<string | null>(null);
  const [logoPickId, setLogoPickId] = useState<string | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (completionTimeout.current) clearTimeout(completionTimeout.current);
    };
  }, []);

  const bannerItems = useMemo<TeamBanner[]>(
    () =>
      (teamOptions?.banners ?? []).map((banner) => ({
        id: banner.key,
        uri: banner.url,
      })),
    [teamOptions?.banners],
  );

  const logoItems = useMemo<TeamLogo[]>(
    () =>
      (teamOptions?.logos ?? []).map((logo) => ({
        id: logo.key,
        uri: logo.url,
      })),
    [teamOptions?.logos],
  );

  const metricCategories = teamOptions?.metricCategories ?? [];
  const maxMetricsPerCategory = teamOptions?.maxMetricsPerCategory ?? 2;

  useLayoutEffect(() => {
    const meta = STEP_META[step];

    navigation.setOptions({
      header: () => (
        <HeaderWithCrossTitleDynamicIcon
          titleHighlight={meta.highlight}
          title="Create Team"
          navigation={navigation}
          bgcolor="transparent"
          secondTitle={meta.secondTitle}
          stepLayout
          stepOffsetY={Platform.OS === "ios" ? ms(20) : 0}
          iconName={step === "name" ? "x" : "chevron-left"}
          leftButtonBackground={
            step === "name" ? "rgba(255, 255, 255, 0.1)" : undefined
          }
          onBackPress={() => {
            if (meta.backTo) {
              setStep(meta.backTo);
              return;
            }
            navigation.goBack();
          }}
        />
      ),
    });
  }, [navigation, step]);

  const handleNameNext = () => {
    if (!teamName.trim()) return;
    setStep("banner");
  };

  const handleBannerNext = (uri: string, key?: string) => {
    setBannerUri(uri);
    setBannerPickId(key ?? uri);
    setBannerKey(key?.startsWith("upload-") ? null : (key ?? null));
    setStep("logo");
  };

  const handleLogoNext = (uri: string, key?: string) => {
    setLogoUri(uri);
    setLogoPickId(key ?? uri);
    setLogoKey(key?.startsWith("upload-") ? null : (key ?? null));
    setStep("leaderboard");
  };

  const handleLeaderboardNext = useCallback(
    async (selectedByCategory: Record<string, string[]>) => {
      if (creationInProgress.current) return;
      const name = teamName.trim();
      const metrics = Object.values(selectedByCategory).flat();

      if (!name) {
        Alert.alert("Missing team name", "Please enter a team name.");
        return;
      }

      // Gallery picks carry a preset key; "Upload your own" picks are local
      // files that get uploaded at submit (POST /upload → `uploads/…` key).
      const bannerNeedsUpload =
        !bannerKey && !!bannerUri && isLocalImageUri(bannerUri);
      const logoNeedsUpload = !logoKey && !!logoUri && isLocalImageUri(logoUri);
      if (
        (!bannerKey && !bannerNeedsUpload) ||
        (!logoKey && !logoNeedsUpload)
      ) {
        Alert.alert(
          "Select banner and logo",
          "Please choose a banner and logo for your team.",
        );
        return;
      }

      if (metrics.length === 0) {
        Alert.alert(
          "Select leaderboards",
          "Please choose at least one leaderboard metric.",
        );
        return;
      }

      creationInProgress.current = true;
      setCreationStatus("creating");
      try {
        const [finalBannerKey, finalLogoKey] = await Promise.all([
          bannerNeedsUpload
            ? uploadImage(bannerUri!).then((result) => result.key)
            : bannerKey!,
          logoNeedsUpload
            ? uploadImage(logoUri!).then((result) => result.key)
            : logoKey!,
        ]);
        if (!mounted.current) return;

        const created = await createTeam({
          name,
          bannerKey: finalBannerKey,
          logoKey: finalLogoKey,
          metrics,
        });

        if (!mounted.current) return;
        setCreationStatus("created");
        completionTimeout.current = setTimeout(() => {
          router.replace({
            pathname: "/teamprofile",
            params: {
              teamName: created?.name ?? name,
              ...(typeof created?.id === "string"
                ? { teamId: created.id }
                : {}),
              ...(bannerUri ? { bannerUri } : {}),
              ...(logoUri ? { logoUri } : {}),
              ...(created?.banner?.url
                ? { bannerUri: created.banner.url }
                : {}),
              ...(created?.logo?.url ? { logoUri: created.logo.url } : {}),
            },
          });
        }, 700);
      } catch (error: unknown) {
        if (!mounted.current) return;
        creationInProgress.current = false;
        setCreationStatus("idle");
        const message = axios.isAxiosError(error)
          ? (error.response?.data?.message ?? error.message)
          : error instanceof Error
            ? error.message
            : "Unable to create team. Please try again.";
        Alert.alert("Create team failed", String(message));
      }
    },
    [bannerKey, bannerUri, createTeam, logoKey, logoUri, teamName, uploadImage],
  );

  if (isLoading) {
    return (
      <View style={[styles.screen, { justifyContent: "center" }]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  if (isError || !teamOptions) {
    return (
      <View
        style={[
          styles.screen,
          { justifyContent: "center", paddingHorizontal: 24 },
        ]}
      >
        <Text
          style={{
            color: Colors.light.white,
            fontFamily: fonts.primary.medium,
            fontSize: 14,
            textAlign: "center",
          }}
        >
          Unable to load team options. Please try again.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {step === "name" ? (
        <ChooseTeamNameStep
          teamName={teamName}
          onChangeTeamName={setTeamName}
          onNext={handleNameNext}
        />
      ) : step === "banner" ? (
        <ChooseBannerStep
          items={bannerItems}
          selected={
            bannerUri && bannerPickId
              ? { id: bannerPickId, uri: bannerUri }
              : null
          }
          teamName={teamName}
          onNext={handleBannerNext}
        />
      ) : step === "logo" ? (
        <ChooseLogoStep
          items={logoItems}
          selected={
            logoUri && logoPickId ? { id: logoPickId, uri: logoUri } : null
          }
          onNext={handleLogoNext}
        />
      ) : (
        <ChooseLeaderboardStep
          categories={metricCategories}
          maxMetricsPerCategory={maxMetricsPerCategory}
          // Hero shows the banner chosen in step 2, gallery pick or upload.
          // Falls back to the first backend banner, never a bundled image.
          customBannerUri={bannerUri ?? bannerItems[0]?.uri ?? null}
          isSubmitting={creationStatus !== "idle"}
          onNext={handleLeaderboardNext}
        />
      )}
      {creationStatus !== "idle" && (
        <CreateTeamProgressModal status={creationStatus} />
      )}
    </View>
  );
};
