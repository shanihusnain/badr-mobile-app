import React, {
  useMemo,
  useState,
  useLayoutEffect,
  useEffect,
  useRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  ScrollView,
  Image,
  type ImageSourcePropType,
  Platform,
} from "react-native";
import { Image as ExpoImage } from "expo-image";
import {
  TaperedCircleBorder,
  parsePercent,
} from "@/components/atoms/TaperedCircleBorder";
import { Colors } from "@/constants/theme";
import { getResolvedGoalById, GoalId } from "../home/components/goalsData";
import { LOGGING_SCREEN_SPACING, styles } from "./styles";
import { router, useNavigation } from "expo-router";
import { HeaderWithCrossTitleDynamicIcon } from "@/components/atoms/HeaderWithCrossTitleDynamicIcon";
import { useTranslation } from "react-i18next";
import { LoggingFlowSlot } from "./components/LoggingFlowSlot";
import {
  LoggingOverlayProvider,
  useLoggingOverlay,
} from "./loggingOverlayContext";
import { getLoggingFlowTemplate } from "./loggingFlowRegistry";
import type { LoggingFlowTemplate } from "./types";
import { WeeklyProgressSection } from "./components/WeeklyProgressSection";
import { PastAchievementsSection } from "./components/PastAchievementsSection";
import { MemorisationSurahProvider } from "./memorisationSurahContext";
import { MemorisationHizbProvider } from "./memorisationHizbContext";
import { MemorisationJuzProvider } from "./memorisationJuzContext";
import { RecitationSurahProvider } from "./recitationSurahContext";
import { isSurahRecitationGoalId } from "./quranRecitationTarget";
import { isHizbMemorisationGoalId } from "./quranMemorisationHizbTarget";
import { isJuzMemorisationGoalId } from "./quranMemorisationJuzTarget";
import { isSurahMemorisationGoalId } from "./quranMemorisationTarget";
import { isMissedRamadanFastsGoalId } from "./missedRamadanFastsTarget";
import { isMondayThursdayFastsGoalId } from "./mondayThursdayFastsTarget";
import { isCompletionGoalId, isJuzRecitationGoalId } from "./types";
import {
  getMondayThursdayFastGoalTarget,
  getMondayThursdayFastRingSegments,
} from "./mondayThursdayFastsData";
import {
  PrayerGoalFrameProvider,
  useOptionalPrayerGoalFrameContext,
} from "./prayerGoalFrameContext";
import {
  QuranGoalFrameProvider,
  useOptionalQuranGoalFrameContext,
} from "./quranGoalFrameContext";
import {
  FastingGoalFrameProvider,
  useOptionalFastingGoalFrameContext,
} from "./fastingGoalFrameContext";
import {
  SadaqahGoalFrameProvider,
  useOptionalSadaqahGoalFrameContext,
} from "./sadaqahGoalFrameContext";
import {
  WeeklyBrowseDispatchProvider,
  WeeklyBrowseStateProvider,
} from "./weeklyBrowseFrameContext";
import { isWhiteDaysFastsGoalId } from "./whiteDaysFastsTarget";
import { isProphetDawoodFastsGoalId } from "./prophetDawoodFastsTarget";
import {
  formatPrayerGoalFlowCardLabel,
  getPrayerFrameRingGoalCountLabel,
} from "@/src/utils/prayerGoalFrameMap";
import {
  getQuranFrameRingGoalCountLabel,
  getQuranFrameGoalTitle,
  getQuranFrameMemorisationRingLabel,
  getQuranFrameRecitationRingLabel,
  getQuranFrameCompletionRingLabel,
} from "@/src/utils/quranGoalFrameMap";
import { resolvePrayerTypeFromGoalId } from "@/src/utils/prayerGoalMap";
import { resolveGoalDescriptionParamFromLoggingGoalId } from "@/src/utils/goalDescriptionMap";
import { isQuranHoursGoalId } from "./types";
import { resolveQuranTypeFromGoalId } from "@/src/utils/quranGoalMap";
import BottomSheet from "@gorhom/bottom-sheet";
import {
  tahiyyatwudhudetailimage,
  tahiyyatmasjiddetailimage,
  missedprayerdetailimage,
  duhaprayerdetailimage,
  tawbahprayerbackgroundimagenew,
  istikharaprayerbackgroundimagenew,
  shukarprayerdetailimage,
  qiyamallaylflowbackgroundimage,
  sunnahrawatibdetailimage,
  fivedailyprayerdetailimage,
  quranrecitationbysurahbackgroundimage,
  quranlisteningbackgroundimage,
  qurantajweedbackgroundimage,
  quranmemorizationbottomsheetimage,
  istikharaprayerdetailimage,
} from "@/assets/images";
import { InformationSheet } from "@/components/molecules/informationsheet";
import { QuranHoursInformationSheet } from "@/components/molecules/QuranHoursInformationSheet";
import { FastingGoalInformationSheet } from "@/components/molecules/FastingGoalInformationSheet";
import { SadaqahGoalInformationSheet } from "@/components/molecules/SadaqahGoalInformationSheet";
import { DeletePrayerGoalOptions } from "@/components/molecules/DeletePrayerLogOptions";
import { resolveFastingTypeFromGoalId } from "@/src/utils/fastingGoalMap";
import {
  isSadaqahFrameGoalId,
  resolveSadaqahTypeFromGoalId,
} from "@/src/utils/sadaqahGoalMap";
import { getFastingFrameAchievementPct } from "@/src/utils/fastingGoalFrameMap";
import { getSadaqahFrameAchievementPct } from "@/src/utils/sadaqahGoalFrameMap";
import { HeaderInfoIcon } from "@/assets/icons";
import { TopSpace } from "@/components/atoms/TopSpace";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { setDailyProgressSheetReturn } from "@/src/screens/private/home/dailyProgressSheetReturn";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { ms } from "@/src/utils/responsive";

/** Hero background per prayer / Quran / fasting / sadaqah logging goal. */
function getLoggingBackgroundSource(
  goalId: GoalId,
  template: LoggingFlowTemplate,
): ImageSourcePropType | undefined {
  switch (template) {
    case "tahiyat-ul-wudhu":
      return tahiyyatwudhudetailimage;
    case "five-daily-prayers":
      return fivedailyprayerdetailimage;
    case "tahiyat-al-masjid":
      return tahiyyatmasjiddetailimage;
    case "missed-prayers":
      return missedprayerdetailimage;
    case "duha-prayer":
      return duhaprayerdetailimage;
    case "tawbah-prayer":
      return tawbahprayerbackgroundimagenew;
    case "istikhara-prayer":
      return istikharaprayerdetailimage;
    case "shukr-prayer":
      return shukarprayerdetailimage;
    case "qiyam-al-layl":
      return qiyamallaylflowbackgroundimage;
    case "sunnah-rawatib":
      return sunnahrawatibdetailimage;
    case "quran-hours":
      return goalId === "quran-Tajweed"
        ? qurantajweedbackgroundimage
        : quranlisteningbackgroundimage;
    case "quran-recitation":
    case "quran-juz":
    case "quran-completion":
      return quranrecitationbysurahbackgroundimage;
    case "quran-memorisation":
      return quranmemorizationbottomsheetimage;
    case "sadaqah-volunteering":
      return require("@/assets/images/volunteeringservicesimagebackground.png");
    case "sadaqah-jariyah":
      return require("@/assets/images/sadaqahjariyahimagebackground.png");
    case "missed-ramadan-fasts":
      return require("@/assets/images/missedramadanfastsbackgroundimage.png");
    case "white-days-fasts":
      return require("@/assets/images/whitedaysimage.png");
    case "monday-thursday-fasts":
      return require("@/assets/images/mondays&thursdaysfastsbackgroundimage.jpg");
    case "prophet-dawood-fasts":
      return require("@/assets/images/sadaqahjariyahimagebackground.png");
    case "lillah":
      return require("@/assets/images/lillahdonationsbackgroundimage.png");
    case "fidya":
      return require("@/assets/images/fidyaimagebackground.png");
    case "kaffarah-fasts-oaths":
      return require("@/assets/images/kaffarahImagebackground.png");
    case "missed-zakat":
      return require("@/assets/images/zakatbackgroundimage.png");
    default:
      if (goalId === "prayer-fiveDailyPrayers") {
        return fivedailyprayerdetailimage;
      }
      return undefined;
  }
}

interface GoalProgressLoggingScreenProps {
  goalId: string;
  fromDailyProgress?: boolean;
  dailyProgressCategory?: string;
}

function GoalProgressLoggingBody({
  goalData,
  goalId,
  onDropdownOpenChange,
  weeklyRefreshKey,
  setWeeklyRefreshKey,
  backgroundSource,
}: {
  goalData: NonNullable<ReturnType<typeof getResolvedGoalById>>;
  goalId: GoalId;
  onDropdownOpenChange?: (open: boolean) => void;
  weeklyRefreshKey: number;
  setWeeklyRefreshKey: React.Dispatch<React.SetStateAction<number>>;
  backgroundSource?: ImageSourcePropType;
}) {
  const { t } = useTranslation();
  const [weekViewPercent, setWeekViewPercent] = useState<number | null>(null);
  const template = getLoggingFlowTemplate(goalId);
  const hasHeroBackground = backgroundSource != null;
  const needsHeroDarkScrim =
    template === "missed-prayers" ||
    template === "istikhara-prayer" ||
    template === "tawbah-prayer";
  const heroScrimStyle =
    template === "istikhara-prayer" || template === "tawbah-prayer"
      ? styles.heroBackgroundScrimSoft
      : styles.heroBackgroundScrim;
  const [heroBottom, setHeroBottom] = useState(0);
  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const quranFrame = useOptionalQuranGoalFrameContext();
  const fastingFrame = useOptionalFastingGoalFrameContext();
  const sadaqahFrame = useOptionalSadaqahGoalFrameContext();
  const isQiyamTemplate = template === "qiyam-al-layl";
  const isPrayerFrameRingGoal =
    template === "tahiyat-ul-wudhu" ||
    template === "tahiyat-al-masjid" ||
    template === "missed-prayers" ||
    template === "five-daily-prayers" ||
    template === "duha-prayer" ||
    template === "tawbah-prayer" ||
    template === "istikhara-prayer" ||
    template === "shukr-prayer" ||
    template === "sunnah-rawatib" ||
    isQiyamTemplate;
  const isQuranHoursFrameGoal =
    template === "quran-hours" && isQuranHoursGoalId(goalId);
  const isSurahMemorisationFrameGoal =
    template === "quran-memorisation" && isSurahMemorisationGoalId(goalId);
  const isHizbMemorisationFrameGoal =
    template === "quran-memorisation" && isHizbMemorisationGoalId(goalId);
  const isJuzMemorisationFrameGoal =
    template === "quran-memorisation" && isJuzMemorisationGoalId(goalId);
  const isSurahRecitationFrameGoal =
    template === "quran-recitation" && isSurahRecitationGoalId(goalId);
  const isJuzRecitationFrameGoal =
    template === "quran-juz" && isJuzRecitationGoalId(goalId);
  const isCompletionRecitationFrameGoal =
    template === "quran-completion" && isCompletionGoalId(goalId);
  const isQuranFrameGoal =
    isQuranHoursFrameGoal ||
    isSurahMemorisationFrameGoal ||
    isHizbMemorisationFrameGoal ||
    isJuzMemorisationFrameGoal ||
    isSurahRecitationFrameGoal ||
    isJuzRecitationFrameGoal ||
    isCompletionRecitationFrameGoal;
  const isWhiteDaysFrameGoal = isWhiteDaysFastsGoalId(goalId);
  const isMissedRamadanFrameGoal = isMissedRamadanFastsGoalId(goalId);
  const isMondayThursdayFrameGoal = isMondayThursdayFastsGoalId(goalId);
  const isProphetDawoodFrameGoal = isProphetDawoodFastsGoalId(goalId);
  const isFastingFrameGoal =
    isWhiteDaysFrameGoal ||
    isMissedRamadanFrameGoal ||
    isMondayThursdayFrameGoal ||
    isProphetDawoodFrameGoal;
  const isMissedZakatFrameGoal = goalId === "sadaqah-zakat";
  const isSadaqahFrameGoal = isSadaqahFrameGoalId(goalId);
  const frameLoading =
    (isPrayerFrameRingGoal &&
      (prayerFrame?.isLoading ||
        (!prayerFrame?.frame && !prayerFrame?.isError))) ||
    (isQuranFrameGoal &&
      (quranFrame?.isLoading ||
        (!quranFrame?.frame && !quranFrame?.isError))) ||
    (isFastingFrameGoal &&
      (fastingFrame?.isLoading ||
        (!fastingFrame?.frame && !fastingFrame?.isError))) ||
    (isSadaqahFrameGoal &&
      (sadaqahFrame?.isLoading ||
        (!sadaqahFrame?.frame && !sadaqahFrame?.isError)));
  const liveGoalData = useMemo(
    () => getResolvedGoalById(goalId) ?? goalData,
    [goalData, goalId, weeklyRefreshKey],
  );

  const isMondayThursdayFasts = isMondayThursdayFastsGoalId(goalId);
  const fastingFrameAchievementPct = isFastingFrameGoal
    ? getFastingFrameAchievementPct(fastingFrame?.frame)
    : null;
  const sadaqahFrameAchievementPct = isSadaqahFrameGoal
    ? getSadaqahFrameAchievementPct(sadaqahFrame?.frame)
    : null;
  const frameAchievementPct =
    prayerFrame?.frame?.goal.achievementPct ??
    quranFrame?.frame?.goal.achievementPct ??
    fastingFrameAchievementPct ??
    sadaqahFrameAchievementPct;
  const displayPercentage = isPrayerFrameRingGoal
    ? frameAchievementPct != null
      ? `${frameAchievementPct}%`
      : "0%"
    : isQuranFrameGoal
      ? frameAchievementPct != null
        ? `${frameAchievementPct}%`
        : "0%"
      : isFastingFrameGoal
        ? `${fastingFrameAchievementPct ?? 0}%`
        : isSadaqahFrameGoal
          ? `${sadaqahFrameAchievementPct ?? 0}%`
          : frameAchievementPct != null
            ? `${frameAchievementPct}%`
            : liveGoalData.percentage;
  const mondayThursdayCompletedCount = useMemo(() => {
    if (!isMondayThursdayFasts) return 0;
    const fromFrame = fastingFrame?.frame?.goal?.completed;
    if (typeof fromFrame === "number" && Number.isFinite(fromFrame)) {
      return Math.max(0, Math.round(fromFrame));
    }
    const total =
      fastingFrame?.frame?.goal?.target ?? getMondayThursdayFastGoalTarget();
    const percent = parsePercent(displayPercentage);
    return Math.min(total, Math.round((percent / 100) * total));
  }, [
    isMondayThursdayFasts,
    displayPercentage,
    fastingFrame?.frame?.goal?.completed,
    fastingFrame?.frame?.goal?.target,
    weeklyRefreshKey,
  ]);
  const mondayThursdayRingSegments = useMemo(() => {
    if (!isMondayThursdayFasts) return undefined;
    return getMondayThursdayFastRingSegments(mondayThursdayCompletedCount);
  }, [isMondayThursdayFasts, mondayThursdayCompletedCount]);
  const percentageNum = frameLoading
    ? "---"
    : displayPercentage.replace("%", "");
  const frameGoalLabel = prayerFrame?.frame?.goal.label
    ? formatPrayerGoalFlowCardLabel(prayerFrame.frame.goal.label)
    : quranFrame?.frame
      ? getQuranFrameGoalTitle(quranFrame.frame)
      : fastingFrame?.frame?.title?.trim()
        ? fastingFrame.frame.title.trim()
        : undefined;
  const cleanLabel = frameGoalLabel
    ? frameGoalLabel
    : liveGoalData.target
      ? liveGoalData.target.toString()
      : liveGoalData.label.startsWith("/")
        ? liveGoalData.label.substring(1)
        : liveGoalData.label;
  const ringGoalLabel = isPrayerFrameRingGoal
    ? prayerFrame?.frame
      ? t("homeScreen.weeklyProgress_goalLabel", {
          label: getPrayerFrameRingGoalCountLabel(
            prayerFrame.frame,
            t("progressLogging.unitPrayers"),
          ),
        })
      : "---"
    : isQuranHoursFrameGoal
      ? quranFrame?.frame
        ? t("homeScreen.weeklyProgress_goalLabel", {
            label: getQuranFrameRingGoalCountLabel(
              quranFrame.frame,
              t("progressLogging.unitHours"),
            ),
          })
        : "---"
      : isSurahMemorisationFrameGoal ||
          isHizbMemorisationFrameGoal ||
          isJuzMemorisationFrameGoal ||
          isJuzRecitationFrameGoal
        ? quranFrame?.frame
          ? t("homeScreen.weeklyProgress_goalLabel", {
              label: getQuranFrameMemorisationRingLabel(quranFrame.frame),
            })
          : "---"
        : isCompletionRecitationFrameGoal
          ? quranFrame?.frame
            ? t("homeScreen.weeklyProgress_goalLabel", {
                label: getQuranFrameCompletionRingLabel(
                  quranFrame.frame,
                  t("progressLogging.unitCompletions"),
                ),
              })
            : "---"
          : isSurahRecitationFrameGoal
            ? quranFrame?.frame
              ? t("homeScreen.weeklyProgress_goalLabel", {
                  label: getQuranFrameRecitationRingLabel(
                    quranFrame.frame,
                    t("progressLogging.unitRecitations"),
                  ),
                })
              : "---"
            : isMissedRamadanFrameGoal
              ? fastingFrame?.frame
                ? fastingFrame.frame.goal?.targetLabel?.trim() ||
                  t("progressLogging.missedRamadanRingGoal", {
                    count:
                      fastingFrame.frame.goal?.target ??
                      liveGoalData.target ??
                      cleanLabel,
                  })
                : "---"
              : isMondayThursdayFrameGoal
                ? fastingFrame?.frame
                  ? fastingFrame.frame.goal?.targetLabel?.trim() ||
                    t("progressLogging.mondayThursdayRingGoal", {
                      count:
                        fastingFrame.frame.goal?.target ??
                        liveGoalData.target ??
                        cleanLabel,
                    })
                  : "---"
                : isWhiteDaysFrameGoal
                  ? fastingFrame?.frame
                    ? fastingFrame.frame.goal?.targetLabel?.trim() ||
                      t("progressLogging.whiteDaysRingGoal", {
                        count:
                          fastingFrame.frame.goal?.target ??
                          liveGoalData.target ??
                          cleanLabel,
                      })
                    : "---"
                  : isProphetDawoodFrameGoal
                    ? fastingFrame?.frame
                      ? fastingFrame.frame.goal?.targetLabel?.trim() ||
                        t("progressLogging.dawoodRingGoal", {
                          count:
                            fastingFrame.frame.goal?.target ??
                            liveGoalData.target ??
                            cleanLabel,
                        })
                      : "---"
                    : isSadaqahFrameGoal
                      ? sadaqahFrame?.frame
                        ? sadaqahFrame.frame.goal?.targetLabel?.trim() ||
                          sadaqahFrame.frame.goal?.targetDisplay?.trim() ||
                          t("homeScreen.weeklyProgress_goalLabel", {
                            label: cleanLabel,
                          })
                        : "---"
                      : t("homeScreen.weeklyProgress_goalLabel", {
                          label: cleanLabel,
                        });

  const ringGoalLineCount =
    isSurahRecitationFrameGoal || isCompletionRecitationFrameGoal ? 2 : 1;
  return (
    <>
      {hasHeroBackground && backgroundSource ? (
        <View
          style={[
            styles.heroBackground,
            heroBottom > 0 ? { height: heroBottom } : undefined,
          ]}
          pointerEvents="none"
          collapsable={false}
        >
          {isMissedRamadanFrameGoal || isMondayThursdayFrameGoal ? (
            // Anchor crop to the top of the asset so sky / architecture sits above
            // the pillar corner (Figma), instead of centering which pins mid-crop.
            <ExpoImage
              source={backgroundSource}
              style={styles.heroBackgroundImage}
              contentFit="cover"
              contentPosition="top"
            />
          ) : template === "istikhara-prayer" ? (
            // Lift the dome so the center “Allah” circle stays above the green card.
            <Image
              source={backgroundSource}
              style={styles.heroBackgroundImageIstikhara}
              resizeMode="cover"
            />
          ) : (
            <Image
              source={backgroundSource}
              style={styles.heroBackgroundImage}
              resizeMode="cover"
            />
          )}
          {needsHeroDarkScrim ? (
            <View style={heroScrimStyle} pointerEvents="none" />
          ) : null}
        </View>
      ) : null}

      {/*
        Shared browse dispatch for flows that jump the dashboard week.
        Browse state (week-scoped fetch) wraps only the weekly dashboard so
        hero / logging / past achievements do not re-render on week arrows.
      */}
      <WeeklyBrowseDispatchProvider>
        <View style={styles.scrollForeground} collapsable={false}>
          <View style={styles.goalInfoContainer}>
            <TaperedCircleBorder
              percentage={displayPercentage}
              borderColor={Colors.light.unfilledTaperred}
              size={ms(110)}
              variant="illuminated"
            >
              <View style={styles.largeCircleInner}>
                <Text
                  style={[
                    styles.circleGoalText,
                    frameLoading && styles.loadingPlaceholderText,
                  ]}
                  numberOfLines={ringGoalLineCount}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                >
                  {frameLoading ? "---" : ringGoalLabel}
                </Text>
                <View style={styles.circlePercentRow}>
                  <Text
                    style={[
                      styles.circlePercentNumber,
                      frameLoading && styles.loadingPlaceholderText,
                    ]}
                  >
                    {percentageNum}
                  </Text>
                  {!frameLoading ? (
                    <Text style={styles.circlePercentSymbol}>%</Text>
                  ) : null}
                </View>
              </View>
            </TaperedCircleBorder>
          </View>
          <TopSpace top={LOGGING_SCREEN_SPACING.afterRing} />
          <LoggingFlowSlot
            goalData={liveGoalData}
            onDropdownOpenChange={onDropdownOpenChange}
            onLogComplete={() => {
              setWeeklyRefreshKey((current) => current + 1);
            }}
          />
        </View>

        <TopSpace top={LOGGING_SCREEN_SPACING.afterMyProgress} />
        <View style={styles.weeklyDashboardWrapper}>
          <WeeklyBrowseStateProvider
            goalId={goalId}
            refreshKey={weeklyRefreshKey}
          >
            <WeeklyProgressSection
              goalData={liveGoalData}
              refreshKey={weeklyRefreshKey}
              onDeleted={() => setWeeklyRefreshKey((current) => current + 1)}
              onWeekProgressPercentChange={
                isMondayThursdayFasts ? setWeekViewPercent : undefined
              }
            />
          </WeeklyBrowseStateProvider>
        </View>
      </WeeklyBrowseDispatchProvider>
      <TopSpace top={LOGGING_SCREEN_SPACING.afterDashboard} />

      <View
        style={styles.pastAchievementsWrapper}
        onLayout={
          hasHeroBackground
            ? (event) => {
                // End hero at the top of Past Achievements so the image
                // does not sit behind that section.
                setHeroBottom(event.nativeEvent.layout.y);
              }
            : undefined
        }
      >
        <PastAchievementsSection
          goalData={liveGoalData}
          refreshKey={weeklyRefreshKey}
        />
      </View>
    </>
  );
}

function GoalProgressLoggingPrayerLoadingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const prayerFrame = useOptionalPrayerGoalFrameContext();
  const isGoalDataLoading =
    prayerFrame != null &&
    (prayerFrame.isLoading || (!prayerFrame.frame && !prayerFrame.isError));

  if (isGoalDataLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function GoalProgressLoggingQuranHoursLoadingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const quranFrame = useOptionalQuranGoalFrameContext();
  const isGoalDataLoading =
    quranFrame != null &&
    (quranFrame.isLoading || (!quranFrame.frame && !quranFrame.isError));

  if (isGoalDataLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function GoalProgressLoggingFastingLoadingGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const fastingFrame = useOptionalFastingGoalFrameContext();
  const isGoalDataLoading =
    fastingFrame != null &&
    (fastingFrame.isLoading || (!fastingFrame.frame && !fastingFrame.isError));

  if (isGoalDataLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function GoalProgressLoggingSadaqahLoadingGate({
  children,
  goalId,
}: {
  children: React.ReactNode;
  goalId: GoalId;
}) {
  const sadaqahFrame = useOptionalSadaqahGoalFrameContext();
  /**
   * Wait for the first settled fetch for this goal — not only `isLoading`.
   * With React Query cache, `isLoading` is false while a stale frame refetches,
   * which skipped the full-screen loader on Kaffarah / other sadaqah goals.
   */
  const [hasSettledForGoal, setHasSettledForGoal] = useState(false);

  useEffect(() => {
    setHasSettledForGoal(false);
  }, [goalId]);

  useEffect(() => {
    if (!sadaqahFrame) return;
    if (sadaqahFrame.isError) {
      setHasSettledForGoal(true);
      return;
    }
    // Settle after the in-flight request finishes (cached or network),
    // even when the API returns a null frame.
    if (!sadaqahFrame.isLoading && !sadaqahFrame.isFetching) {
      setHasSettledForGoal(true);
    }
  }, [
    sadaqahFrame,
    sadaqahFrame?.isLoading,
    sadaqahFrame?.isFetching,
    sadaqahFrame?.isError,
  ]);

  const expectedType = resolveSadaqahTypeFromGoalId(goalId);
  const frameType = String(sadaqahFrame?.frame?.sadaqahType ?? "")
    .trim()
    .toUpperCase();
  const frameTypeMismatch =
    !!expectedType && !!frameType && frameType !== expectedType;

  const isGoalDataLoading =
    sadaqahFrame != null &&
    (!hasSettledForGoal ||
      sadaqahFrame.isLoading ||
      sadaqahFrame.isPlaceholderData ||
      frameTypeMismatch ||
      (!sadaqahFrame.frame &&
        !sadaqahFrame.isError &&
        (sadaqahFrame.isLoading || sadaqahFrame.isFetching)));

  if (isGoalDataLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  return <>{children}</>;
}

function LoggingAwareHeader(
  props: React.ComponentProps<typeof HeaderWithCrossTitleDynamicIcon>,
) {
  const isLoggingOverlayActive =
    useLoggingOverlay()?.isLoggingOverlayActive ?? false;
  return (
    <HeaderWithCrossTitleDynamicIcon
      {...props}
      forloggingFlow={isLoggingOverlayActive}
    />
  );
}

function GoalProgressLoggingContent({
  goalData,
  goalId,
  onDropdownOpenChange,
  weeklyRefreshKey,
  setWeeklyRefreshKey,
  backgroundSource,
}: {
  goalData: NonNullable<ReturnType<typeof getResolvedGoalById>>;
  goalId: GoalId;
  onDropdownOpenChange?: (open: boolean) => void;
  weeklyRefreshKey: number;
  setWeeklyRefreshKey: React.Dispatch<React.SetStateAction<number>>;
  backgroundSource?: ImageSourcePropType;
}) {
  const template = getLoggingFlowTemplate(goalId);
  const isSurahMemorisation =
    template === "quran-memorisation" && isSurahMemorisationGoalId(goalId);
  const isHizbMemorisation =
    template === "quran-memorisation" && isHizbMemorisationGoalId(goalId);
  const isJuzMemorisation =
    template === "quran-memorisation" && isJuzMemorisationGoalId(goalId);
  const isSurahRecitation =
    template === "quran-recitation" && isSurahRecitationGoalId(goalId);

  const body = (
    <GoalProgressLoggingBody
      goalData={goalData}
      goalId={goalId}
      onDropdownOpenChange={onDropdownOpenChange}
      weeklyRefreshKey={weeklyRefreshKey}
      setWeeklyRefreshKey={setWeeklyRefreshKey}
      backgroundSource={backgroundSource}
    />
  );

  if (isSurahMemorisation) {
    return <MemorisationSurahProvider>{body}</MemorisationSurahProvider>;
  }

  if (isHizbMemorisation) {
    return <MemorisationHizbProvider>{body}</MemorisationHizbProvider>;
  }

  if (isJuzMemorisation) {
    return <MemorisationJuzProvider>{body}</MemorisationJuzProvider>;
  }

  if (isSurahRecitation) {
    return (
      <RecitationSurahProvider goalId={goalId}>{body}</RecitationSurahProvider>
    );
  }

  return body;
}

export const GoalProgressLoggingScreen = ({
  goalId: goalIdParam,
  fromDailyProgress = false,
  dailyProgressCategory,
}: GoalProgressLoggingScreenProps) => {
  const goalId = (goalIdParam || "") as GoalId;

  const goalData = goalId ? getResolvedGoalById(goalId) : null;
  const [weeklyRefreshKey, setWeeklyRefreshKey] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const navigation = useNavigation();
  const infoSheetRef = useRef<BottomSheet>(null);
  const deletePrayerSheetRef = useRef<BottomSheet>(null);
  const [deletePrayerLogDate, setDeletePrayerLogDate] = useState<string | null>(
    null,
  );
  /** Mount insights sheet only after the user opens it (avoids mount-open glitches). */
  const [insightsSheetMounted, setInsightsSheetMounted] = useState(false);
  const pendingInsightsOpenRef = useRef(false);
  /**
   * Mount delete sheet only when opened. Always-mounted footers from
   * @gorhom/bottom-sheet can paint a ghost red DELETE at the screen bottom
   * on some Android OEMs even while index === -1.
   */
  const [deletePrayerSheetMounted, setDeletePrayerSheetMounted] =
    useState(false);
  const pendingDeleteSheetOpenRef = useRef(false);
  const prayerType = resolvePrayerTypeFromGoalId(goalId);
  const quranInsightsType = resolveQuranTypeFromGoalId(goalId);
  const fastingInsightsType = resolveFastingTypeFromGoalId(goalId);
  const sadaqahInsightsType = resolveSadaqahTypeFromGoalId(goalId);
  const template = getLoggingFlowTemplate(goalId);
  const backgroundSource = getLoggingBackgroundSource(goalId, template);
  const shouldUseBackground = backgroundSource != null;
  const insets = useSafeAreaInsets();
  const supportsDeletePrayerOptions =
    prayerType === "FIVE_DAILY_PRAYERS" || prayerType === "SUNNAH_RAWATIB";

  // Pre-mount insights sheet closed on screen entry so the first View Insights
  // tap expands a ready sheet (lazy mount+expand opened at a tiny height).
  useLayoutEffect(() => {
    if (
      prayerType ||
      quranInsightsType ||
      fastingInsightsType ||
      sadaqahInsightsType
    ) {
      setInsightsSheetMounted(true);
    }
  }, [prayerType, quranInsightsType, fastingInsightsType, sadaqahInsightsType]);

  const expandInsightsSheet = useCallback(() => {
    infoSheetRef.current?.expand();
    // Re-expand after layout settles — first snap after cold mount can stick short.
    return setTimeout(() => {
      infoSheetRef.current?.expand();
    }, 150);
  }, []);

  const openInsightsSheet = useCallback(() => {
    if (insightsSheetMounted) {
      expandInsightsSheet();
      return;
    }
    pendingInsightsOpenRef.current = true;
    setInsightsSheetMounted(true);
  }, [expandInsightsSheet, insightsSheetMounted]);

  const goalDescriptionParam =
    resolveGoalDescriptionParamFromLoggingGoalId(goalId);

  const openGoalDescription = useCallback(() => {
    if (!goalDescriptionParam) return;
    router.push({
      pathname: "/(private)/goaldescriptiondetails/[goal]",
      params: { goal: goalDescriptionParam },
    });
  }, [goalDescriptionParam]);

  /** Lock page scroll while a flow dropdown is open — no React state (avoids full-tree re-render). */
  const handleDropdownOpenChange = useCallback((open: boolean) => {
    scrollViewRef.current?.setNativeProps({ scrollEnabled: !open });
  }, []);

  useLayoutEffect(() => {
    if (!insightsSheetMounted || !pendingInsightsOpenRef.current) return;
    pendingInsightsOpenRef.current = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(() => {
      retryTimer = expandInsightsSheet();
    }, 100);
    return () => {
      clearTimeout(timer);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [expandInsightsSheet, insightsSheetMounted]);

  useLayoutEffect(() => {
    if (!deletePrayerSheetMounted || !pendingDeleteSheetOpenRef.current) return;
    pendingDeleteSheetOpenRef.current = false;
    const frame = requestAnimationFrame(() => {
      deletePrayerSheetRef.current?.expand();
    });
    return () => cancelAnimationFrame(frame);
  }, [deletePrayerSheetMounted]);

  const closeInsightsSheet = useCallback(() => {
    infoSheetRef.current?.close();
  }, []);

  const openDeletePrayerLogOptions = useCallback(
    (date: string) => {
      setDeletePrayerLogDate(date);
      if (deletePrayerSheetMounted) {
        requestAnimationFrame(() => {
          deletePrayerSheetRef.current?.expand();
        });
        return;
      }
      pendingDeleteSheetOpenRef.current = true;
      setDeletePrayerSheetMounted(true);
    },
    [deletePrayerSheetMounted],
  );

  const closeDeletePrayerLogOptions = useCallback(() => {
    deletePrayerSheetRef.current?.close();
    setDeletePrayerLogDate(null);
  }, []);

  const isMemorisationGoal =
    isSurahMemorisationGoalId(goalId) ||
    isHizbMemorisationGoalId(goalId) ||
    isJuzMemorisationGoalId(goalId);

  const isRecitationGoal =
    isSurahRecitationGoalId(goalId) ||
    isCompletionGoalId(goalId) ||
    isJuzRecitationGoalId(goalId);

  const memorisationHeaderTitle = isMemorisationGoal
    ? "QURAN MEMORIZATION"
    : null;

  const memorisationHeaderSecondTitle = isSurahMemorisationGoalId(goalId)
    ? "BY SURAH"
    : isHizbMemorisationGoalId(goalId)
      ? "BY HIZB"
      : isJuzMemorisationGoalId(goalId)
        ? "BY JUZ"
        : undefined;

  /** Two-line header keeps fontSize 14 (no auto-shrink) like Quran flows. */
  const dawoodHeaderTitle =
    goalId === "fasting-Dawwod" ? "THE FAST OF PROPHET" : null;
  const dawoodHeaderSecondTitle =
    goalId === "fasting-Dawwod" ? "DAWOOD (AS)" : undefined;

  const shortenedPrayerHeaderTitle =
    goalId === "prayer-duha"
      ? "DUHA"
      : goalId === "prayer-tawbah"
        ? "TAWBAH"
        : goalId === "prayer-istikhara"
          ? "ISTIKHARA"
          : goalId === "prayer-shukr"
            ? "SHUKR"
            : null;

  const whiteDaysHeaderTitle = isWhiteDaysFastsGoalId(goalId)
    ? "THE WHITE DAYS"
    : null;

  /** Two-line header (Figma) — avoid single-line shrink of the long title. */
  const kaffarahHeaderTitle =
    goalId === "sadaqah-kafarah" ? "KAFFARAH FOR BREAKING" : null;
  const kaffarahHeaderSecondTitle =
    goalId === "sadaqah-kafarah" ? "FASTS OR OATHS" : undefined;

  const memorisationTitleOptions = isMemorisationGoal
    ? [
        {
          value: "quran-memorisationBySurah",
          label: "QURAN MEMORIZATION BY SURAH",
        },
        {
          value: "quran-memorisationByHizb",
          label: "QURAN MEMORIZATION BY HIZB",
        },
        {
          value: "quran-memorisationByJuz",
          label: "QURAN MEMORIZATION BY JUZ",
        },
      ]
    : undefined;

  const recitationHeaderTitle = isRecitationGoal ? "QURAN RECITATION" : null;

  const recitationHeaderSecondTitle = isSurahRecitationGoalId(goalId)
    ? "BY SURAH"
    : isCompletionGoalId(goalId)
      ? "BY COMPLETION"
      : isJuzRecitationGoalId(goalId)
        ? "BY JUZ"
        : undefined;

  /** Synthetic dropdown values so daily + weekly Surah share one "BY SURAH" option. */
  const RECITATION_SURAH_DROPDOWN_VALUE = "quran-recitationBySurah";

  const recitationTitleOptions = isRecitationGoal
    ? [
        {
          value: RECITATION_SURAH_DROPDOWN_VALUE,
          label: "QURAN RECITATION BY SURAH",
        },
        {
          value: "quran-recitationByJuz",
          label: "QURAN RECITATION BY JUZ",
        },
        {
          value: "quran-recitationByCompletion",
          label: "QURAN RECITATION BY COMPLETION",
        },
      ]
    : undefined;

  const recitationSelectedTitleValue = isSurahRecitationGoalId(goalId)
    ? RECITATION_SURAH_DROPDOWN_VALUE
    : isCompletionGoalId(goalId) || isJuzRecitationGoalId(goalId)
      ? goalId
      : undefined;

  const handleMemorisationFlowSelect = useCallback(
    (nextGoalId: string) => {
      if (nextGoalId === goalId) return;
      router.setParams({
        goalId: nextGoalId,
        ...(fromDailyProgress
          ? {
              fromDailyProgress: "1",
              ...(dailyProgressCategory ? { dailyProgressCategory } : {}),
            }
          : {}),
      });
    },
    [dailyProgressCategory, fromDailyProgress, goalId],
  );

  const handleRecitationFlowSelect = useCallback(
    (nextValue: string) => {
      const nextGoalId =
        nextValue === RECITATION_SURAH_DROPDOWN_VALUE
          ? isSurahRecitationGoalId(goalId)
            ? goalId
            : "quran-recitationBySurah-daily"
          : nextValue;
      if (nextGoalId === goalId) return;
      router.setParams({
        goalId: nextGoalId,
        ...(fromDailyProgress
          ? {
              fromDailyProgress: "1",
              ...(dailyProgressCategory ? { dailyProgressCategory } : {}),
            }
          : {}),
      });
    },
    [dailyProgressCategory, fromDailyProgress, goalId],
  );

  const handleHeaderBack = () => {
    if (fromDailyProgress && dailyProgressCategory) {
      setDailyProgressSheetReturn({
        view: "detail",
        category: dailyProgressCategory,
        goalId: typeof goalId === "string" ? goalId : undefined,
      });
    }
    navigation.goBack();
  };

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  useLayoutEffect(() => {
    if (!fromDailyProgress || !dailyProgressCategory) return;
    // SDK 58: `beforeRemove` removed — observe completed removal instead.
    const unsubscribe = navigation.addListener("removed", () => {
      setDailyProgressSheetReturn({
        view: "detail",
        category: dailyProgressCategory,
        goalId: typeof goalId === "string" ? goalId : undefined,
      });
    });
    return () => {
      queueMicrotask(unsubscribe);
    };
  }, [navigation, fromDailyProgress, dailyProgressCategory, goalId]);

  if (!goalId) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <LoadingComponent size="large" />
      </View>
    );
  }

  if (!goalData) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>
            Goal data not found: {goalId}
          </Text>
        </View>
      </View>
    );
  }

  const isPrayerGoal = goalData.category === "PRAYER";

  const screenShell = (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        style={[
          styles.scrollView,
          shouldUseBackground && styles.transparentBackground,
        ]}
        contentContainerStyle={[
          styles.scrollContent,
          shouldUseBackground && styles.scrollContentWithHero,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        scrollEnabled
        nestedScrollEnabled
        bounces={false}
        removeClippedSubviews={false}
      >
        <View style={styles.heroScrollScope}>
          {shouldUseBackground ? (
            <View
              style={[
                styles.scrollHeader,
                { paddingTop: Platform.OS === "ios" ? insets.top - 40 : 0 },
              ]}
              pointerEvents="box-none"
            >
              <LoggingAwareHeader
                title={
                  memorisationHeaderTitle
                    ? memorisationHeaderTitle
                    : recitationHeaderTitle
                      ? recitationHeaderTitle
                      : dawoodHeaderTitle
                        ? dawoodHeaderTitle
                        : shortenedPrayerHeaderTitle
                          ? shortenedPrayerHeaderTitle
                          : whiteDaysHeaderTitle
                            ? whiteDaysHeaderTitle
                            : kaffarahHeaderTitle
                              ? kaffarahHeaderTitle
                              : (goalData.title?.toUpperCase() ??
                                goalData.label.toUpperCase())
                }
                secondTitle={
                  memorisationHeaderSecondTitle ??
                  recitationHeaderSecondTitle ??
                  dawoodHeaderSecondTitle ??
                  kaffarahHeaderSecondTitle
                }
                titleDropdownOptions={
                  memorisationTitleOptions ?? recitationTitleOptions
                }
                selectedTitleValue={
                  isMemorisationGoal
                    ? goalId
                    : isRecitationGoal
                      ? recitationSelectedTitleValue
                      : undefined
                }
                onTitleOptionSelect={
                  isMemorisationGoal
                    ? handleMemorisationFlowSelect
                    : isRecitationGoal
                      ? handleRecitationFlowSelect
                      : undefined
                }
                titleOffsetY={template.startsWith("quran-") ? 4 : 0}
                dropdownOffsetY={template.startsWith("quran-") ? 8 : 0}
                navigation={navigation}
                bgcolor="transparent"
                iconName="chevron-left"
                leftButtonBackground="rgba(255,255,255,0.08)"
                onBackPress={handleHeaderBack}
                rightIcon={<HeaderInfoIcon />}
                onRightPress={
                  goalDescriptionParam ? openGoalDescription : undefined
                }
              />
            </View>
          ) : null}
          <GoalProgressLoggingContent
            goalData={goalData}
            goalId={goalId}
            onDropdownOpenChange={handleDropdownOpenChange}
            weeklyRefreshKey={weeklyRefreshKey}
            setWeeklyRefreshKey={setWeeklyRefreshKey}
            backgroundSource={backgroundSource}
          />
        </View>
      </ScrollView>
      {insightsSheetMounted && prayerType ? (
        <InformationSheet
          ref={infoSheetRef}
          prayerType={prayerType}
          onClose={closeInsightsSheet}
        />
      ) : null}
      {insightsSheetMounted && quranInsightsType && !prayerType ? (
        <QuranHoursInformationSheet
          ref={infoSheetRef}
          quranGoalType={quranInsightsType}
          onClose={closeInsightsSheet}
        />
      ) : null}
      {insightsSheetMounted &&
      fastingInsightsType &&
      !prayerType &&
      !quranInsightsType ? (
        <FastingGoalInformationSheet
          ref={infoSheetRef}
          fastingType={fastingInsightsType}
          onClose={closeInsightsSheet}
        />
      ) : null}
      {insightsSheetMounted &&
      sadaqahInsightsType &&
      !prayerType &&
      !quranInsightsType &&
      !fastingInsightsType ? (
        <SadaqahGoalInformationSheet
          ref={infoSheetRef}
          sadaqahType={sadaqahInsightsType}
          onClose={closeInsightsSheet}
        />
      ) : null}
      {supportsDeletePrayerOptions && deletePrayerSheetMounted ? (
        <DeletePrayerGoalOptions
          ref={deletePrayerSheetRef}
          date={deletePrayerLogDate}
          onClose={closeDeletePrayerLogOptions}
          onDeleted={() => setWeeklyRefreshKey((k) => k + 1)}
        />
      ) : null}
    </View>
  );

  if (isPrayerGoal) {
    return (
      <LoggingOverlayProvider>
        <PrayerGoalFrameProvider
          goalId={goalId}
          refreshKey={weeklyRefreshKey}
          onOpenInsights={openInsightsSheet}
          onOpenDeletePrayerLogOptions={
            supportsDeletePrayerOptions ? openDeletePrayerLogOptions : undefined
          }
        >
          <GoalProgressLoggingPrayerLoadingGate>
            {screenShell}
          </GoalProgressLoggingPrayerLoadingGate>
        </PrayerGoalFrameProvider>
      </LoggingOverlayProvider>
    );
  }

  if (
    isQuranHoursGoalId(goalId) ||
    isSurahMemorisationGoalId(goalId) ||
    isHizbMemorisationGoalId(goalId) ||
    isJuzMemorisationGoalId(goalId) ||
    isSurahRecitationGoalId(goalId) ||
    isJuzRecitationGoalId(goalId) ||
    isCompletionGoalId(goalId)
  ) {
    return (
      <LoggingOverlayProvider>
        <QuranGoalFrameProvider
          goalId={goalId}
          refreshKey={weeklyRefreshKey}
          onOpenInsights={openInsightsSheet}
        >
          <GoalProgressLoggingQuranHoursLoadingGate>
            {screenShell}
          </GoalProgressLoggingQuranHoursLoadingGate>
        </QuranGoalFrameProvider>
      </LoggingOverlayProvider>
    );
  }

  if (
    isWhiteDaysFastsGoalId(goalId) ||
    isMissedRamadanFastsGoalId(goalId) ||
    isMondayThursdayFastsGoalId(goalId) ||
    isProphetDawoodFastsGoalId(goalId)
  ) {
    return (
      <LoggingOverlayProvider>
        <FastingGoalFrameProvider
          goalId={goalId}
          refreshKey={weeklyRefreshKey}
          onOpenInsights={openInsightsSheet}
        >
          <GoalProgressLoggingFastingLoadingGate>
            {screenShell}
          </GoalProgressLoggingFastingLoadingGate>
        </FastingGoalFrameProvider>
      </LoggingOverlayProvider>
    );
  }

  if (isSadaqahFrameGoalId(goalId)) {
    return (
      <LoggingOverlayProvider>
        <SadaqahGoalFrameProvider
          goalId={goalId}
          refreshKey={weeklyRefreshKey}
          onOpenInsights={openInsightsSheet}
        >
          <GoalProgressLoggingSadaqahLoadingGate goalId={goalId}>
            {screenShell}
          </GoalProgressLoggingSadaqahLoadingGate>
        </SadaqahGoalFrameProvider>
      </LoggingOverlayProvider>
    );
  }

  return <LoggingOverlayProvider>{screenShell}</LoggingOverlayProvider>;
};
