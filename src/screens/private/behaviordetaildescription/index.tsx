import { HeaderWithCrossTitleDynamicIcon } from "@/components/atoms/HeaderWithCrossTitleDynamicIcon";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { TopSpace } from "@/components/atoms/TopSpace";
import { JournalConsistencySection } from "@/components/molecules/JournalConsistencySection";
import { Colors } from "@/constants/theme";
import { useNavigation } from "expo-router";
import { useLayoutEffect } from "react";
import { ScrollView, Text, View } from "react-native";
import {
  BEHAVIOR_DETAIL_DELTA_LABELS,
  BEHAVIOR_DETAIL_PERIOD_LABELS,
} from "./behaviorDetailMockData";
import {
  BehaviorDetailImpactCard,
  BehaviorDetailRecommendationsCard,
} from "./components/BehaviorDetailContentCards";
import { BehaviorDetailHero } from "./components/BehaviorDetailHero";
import { BehaviorDetailPeriodChart } from "./components/BehaviorDetailPeriodChart";
import { BehaviorDetailStreakCard } from "./components/BehaviorDetailStreakCard";
import { BehaviorDetailWeekDays } from "./components/BehaviorDetailWeekDays";
import { behaviorDetailStyles as styles } from "./styles";
import { useBehaviorDetailDescriptionProps } from "./useBehaviorDetailDescriptionProps";

const HERO_IMAGE_HEIGHT = 220;
const SCREEN_HEADER_HEIGHT = 100;

export const BehaviorDetailDescription = ({
  behavior,
  fallbackTitle,
  periodLabel,
  endDate: initialEndDate,
}: {
  behavior: string;
  fallbackTitle?: string;
  periodLabel?: string;
  endDate?: string;
}) => {
  const navigation = useNavigation();
  const {
    periods,
    period,
    setPeriod,
    activeSnapshot,
    deltaIsPositive,
    canGoToPreviousPeriod,
    canGoToNextPeriod,
    handlePreviousPeriodRange,
    handleNextPeriodRange,
    content,
    activePeriodView,
    title,
    isLoading,
  } = useBehaviorDetailDescriptionProps({
    behaviorId: behavior,
    initialPeriodLabel: periodLabel,
    initialEndDate,
    fallbackTitle,
  });

  const isWeekly = period.id === 1;
  const showChart = !isWeekly && !!activePeriodView.chartBars?.length;
  const showImpact =
    Boolean(content.impactTitle) && content.impactBlocks.length > 0;
  const showRecommendations =
    Boolean(content.recommendationsTitle) &&
    content.recommendationBlocks.length > 0;

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  return (
    <View style={styles.screen}>
      <View style={styles.scrollContainer}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Hero + header scroll away with the content (nothing is pinned). */}
          <View style={styles.scrollTop}>
            {!isLoading ? (
              <BehaviorDetailHero
                title={title}
                imageSource={content.heroImage}
                blurhash={content.heroBlurhash}
                height={SCREEN_HEADER_HEIGHT + HERO_IMAGE_HEIGHT}
                periodCount={activePeriodView.periodCount}
                showHeroRing={!isWeekly}
              />
            ) : null}

            <View style={styles.screenHeader} pointerEvents="box-none">
              <HeaderWithCrossTitleDynamicIcon
                title={title.toUpperCase()}
                navigation={navigation}
                bgcolor="transparent"
                leftButtonBackground={Colors.light.dullestWhite}
              />
            </View>
          </View>

          <View
            style={[styles.scrollBody, isLoading && styles.scrollBodyLoading]}
          >
            {isLoading ? (
              <LoadingComponent size="large" style={styles.detailLoading} />
            ) : (
              <>
                <TopSpace top={4} />
                <JournalConsistencySection
                  activeSnapshot={activeSnapshot}
                  periods={periods}
                  period={period}
                  deltaIsPositive={deltaIsPositive}
                  canGoToPreviousPeriod={canGoToPreviousPeriod}
                  canGoToNextPeriod={canGoToNextPeriod}
                  onSelectPeriod={setPeriod}
                  onPreviousPeriodRange={handlePreviousPeriodRange}
                  onNextPeriodRange={handleNextPeriodRange}
                  periodLabelFormatter={(item) =>
                    BEHAVIOR_DETAIL_PERIOD_LABELS[item.id]
                  }
                  deltaLabelFormatter={(item) =>
                    BEHAVIOR_DETAIL_DELTA_LABELS[item.id]
                  }
                  useAbsoluteDelta
                  isLoading={isLoading}
                  showInfoIcon={false}
                />

                <Text style={styles.summaryText}>
                  {activePeriodView.summaryDescription}
                </Text>

                {isWeekly && activePeriodView.weekDays ? (
                  <BehaviorDetailWeekDays
                    weekDays={activePeriodView.weekDays}
                  />
                ) : null}

                {showChart ? (
                  <BehaviorDetailPeriodChart
                    bars={activePeriodView.chartBars ?? []}
                    yMax={activePeriodView.chartYMax ?? 8}
                  />
                ) : null}

                <BehaviorDetailStreakCard
                  currentStreak={activePeriodView.currentStreak}
                  longestStreak={activePeriodView.longestStreak}
                />

                {showImpact ? (
                  <BehaviorDetailImpactCard
                    title={content.impactTitle}
                    blocks={content.impactBlocks}
                  />
                ) : null}

                {showRecommendations ? (
                  <BehaviorDetailRecommendationsCard
                    title={content.recommendationsTitle}
                    blocks={content.recommendationBlocks}
                  />
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
};
