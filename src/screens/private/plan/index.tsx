import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { TopSpace } from "@/components/atoms/TopSpace";
import { useGetJournalInsights } from "@/src/api/queries/useGetJournalInsights";
import {
  consistencyBadgeToDeltaPercent,
  normalizeConsistencyBadge,
} from "@/src/utils/consistencyBadge";
import BottomSheet from "@gorhom/bottom-sheet";
import { useQueryClient } from "@tanstack/react-query";
import { useResetOnTabBlur } from "@/hooks/useResetOnTabBlur";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoalTabContent } from "./components/GoalTabContent";
import { JournalCustomizeBottomSheet } from "./components/JournalCustomizeBottomSheet";
import { JournalTabContent } from "./components/JournalTabContent";
import { PlanTabBar } from "./components/PlanTabBar";
import type { PlanJournalConsistencySnapshot } from "./planJournalConsistencyMockData";
import type { PlanJournalPeriod } from "./planJournalConsistencyMockData";
import { usePlanProps } from "./usePlanProps";
import { requestHomeScrollToTop } from "../home/homeScrollToTopRequest";
import { ms } from "@/src/utils/responsive";

function todayDateKey() {
  return new Date().toISOString().split("T")[0];
}

export default function PlanScreen() {
  const { customizeJournal, journal } = useLocalSearchParams<{
    customizeJournal?: string | string[];
    journal?: string | string[];
  }>();
  const {
    tabs,
    PERIODS,
    selectedTab,
    setSelectedTab,
    period,
    setPeriod,
    activeSnapshot,
    studyMaterial,
    journalTabs,
    selectedJournalTab,
    setSelectedJournalTab,
  } = usePlanProps();

  const queryClient = useQueryClient();
  const bottomSheetRef = useRef<BottomSheet>(null);
  const [insightsEndDate, setInsightsEndDate] = useState(todayDateKey);
  const shouldOpenJournalCustomizer = Array.isArray(customizeJournal)
    ? customizeJournal[0] === "true"
    : customizeJournal === "true";
  const shouldOpenJournalTab = Array.isArray(journal)
    ? journal[0] === "true"
    : journal === "true";

  // Deep-link params are one-shot: clear them once used. Otherwise they stay on
  // the route after a tab reset (customizeJournal would reopen the sheet on
  // every focus), and a repeat navigation with the same value wouldn't re-trigger.
  useEffect(() => {
    if (shouldOpenJournalTab) {
      setSelectedTab(2);
      router.setParams({ journal: undefined });
    }
  }, [setSelectedTab, shouldOpenJournalTab]);

  useFocusEffect(
    useCallback(() => {
      if (!shouldOpenJournalCustomizer) return;

      setSelectedTab(2);
      const timeout = setTimeout(() => {
        bottomSheetRef.current?.expand();
        router.setParams({ customizeJournal: undefined });
      }, 250);

      return () => clearTimeout(timeout);
    }, [setSelectedTab, shouldOpenJournalCustomizer]),
  );

  // Leaving the Plan tab resets it, so returning shows the default Goals view.
  useResetOnTabBlur(() => {
    setSelectedTab(tabs[0].id);
    setSelectedJournalTab(journalTabs[0].id);
    setPeriod(PERIODS[0]);
    setInsightsEndDate(todayDateKey());
    bottomSheetRef.current?.close();
  });

  const { data: journalInsights, isFetching: isFetchingJournalInsights } =
    useGetJournalInsights(period.label, insightsEndDate);

  useEffect(() => {
    setInsightsEndDate(todayDateKey());
  }, [period.id]);

  const journalSnapshot = useMemo<PlanJournalConsistencySnapshot>(() => {
    const fallbackHabits =
      journalInsights?.categories.map((category) => ({
        id: category.key,
        name: category.title,
        percent: null as number | null,
      })) ??
      activeSnapshot.journalingHabits?.map((habit) => ({
        ...habit,
        percent: null as number | null,
      })) ??
      [];

    if (isFetchingJournalInsights || !journalInsights) {
      return {
        dateRangeLabel: "---",
        consistencyPercent: null,
        previousPeriodDeltaPercent: null,
        consistencyBadge: null,
        journalingHabits: fallbackHabits,
      };
    }

    const hasComparison = journalInsights.consistency.hasComparison;
    const badge = hasComparison
      ? normalizeConsistencyBadge(journalInsights.consistency.badge)
      : null;

    return {
      dateRangeLabel: journalInsights.window.label,
      consistencyPercent: journalInsights.consistency.pct,
      previousPeriodDeltaPercent: consistencyBadgeToDeltaPercent(
        badge,
        hasComparison,
      ),
      consistencyBadge: badge?.label ?? null,
      journalingHabits: journalInsights.categories.map((category) => ({
        id: category.key,
        name: category.title,
        percent: category.pct,
      })),
    };
  }, [activeSnapshot, isFetchingJournalInsights, journalInsights]);

  const canGoToPreviousPeriod = Boolean(
    journalInsights?.navigation.previousEndDate,
  );
  const canGoToNextPeriod = Boolean(journalInsights?.navigation.nextEndDate);

  const handleSelectPeriod = useCallback(
    (nextPeriod: PlanJournalPeriod) => {
      setPeriod(nextPeriod);
      setInsightsEndDate(todayDateKey());
    },
    [setPeriod],
  );

  const handlePreviousPeriodRange = useCallback(() => {
    const previousEndDate = journalInsights?.navigation.previousEndDate;
    if (!previousEndDate) return;
    setInsightsEndDate(previousEndDate);
  }, [journalInsights?.navigation.previousEndDate]);

  const handleNextPeriodRange = useCallback(() => {
    const nextEndDate = journalInsights?.navigation.nextEndDate;
    if (!nextEndDate) return;
    setInsightsEndDate(nextEndDate);
  }, [journalInsights?.navigation.nextEndDate]);

  const handleCustomizePress = useCallback(
    (_selectedBehaviorIds: string[]) => {
      bottomSheetRef.current?.close();
      // Refetch insights so customize vs consistency UI follows backend state.
      void queryClient.invalidateQueries({ queryKey: ["journalInsights"] });
      void queryClient.invalidateQueries({
        queryKey: ["dashboard-data-for-date"],
      });
    },
    [queryClient],
  );

  // OK on the first-customization frame: go to the top of Home, not back here.
  const handleFirstCustomizationDone = useCallback(() => {
    requestHomeScrollToTop();
    router.navigate("/(tabs)/(home)");
  }, []);

  return (
    <BlackScreenWrapper edges={[]}>
      <TopSpace top={ms(20)} />
      <PlanTabBar
        tabs={tabs}
        selectedTab={selectedTab}
        onSelectTab={setSelectedTab}
      />
      <TopSpace top={ms(20)} />
      {selectedTab === 1 ? (
        <GoalTabContent studyMaterial={studyMaterial} />
      ) : (
        <JournalTabContent
          bannerText={journalInsights?.intro}
          activeSnapshot={journalSnapshot}
          periods={PERIODS}
          period={period}
          deltaIsPositive={
            (journalSnapshot.previousPeriodDeltaPercent ?? 0) > 0
          }
          canGoToPreviousPeriod={canGoToPreviousPeriod}
          canGoToNextPeriod={canGoToNextPeriod}
          onSelectPeriod={handleSelectPeriod}
          onPreviousPeriodRange={handlePreviousPeriodRange}
          onNextPeriodRange={handleNextPeriodRange}
          onGetStartedPress={() => bottomSheetRef.current?.expand()}
          isLoadingHabits={isFetchingJournalInsights}
          insightsEndDate={insightsEndDate}
          journalInsights={journalInsights ?? null}
        />
      )}
      <JournalCustomizeBottomSheet
        ref={bottomSheetRef}
        journalTabs={journalTabs}
        selectedJournalTab={selectedJournalTab}
        onSelectJournalTab={setSelectedJournalTab}
        onCustomizePress={handleCustomizePress}
        // Backend sends customizeJournalCard only until the first customization.
        isFirstCustomization={Boolean(journalInsights?.customizeJournalCard)}
        onFirstCustomizationDone={handleFirstCustomizationDone}
      />
    </BlackScreenWrapper>
  );
}
