import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { Stack } from "expo-router";
import type { GoalId } from "@/src/screens/private/home/components/goalsData";
import { getGoalById } from "@/src/screens/private/home/components/goalsData";
import Header from "@/components/Header";
import { splitLoggingHeaderTitle } from "@/src/screens/private/goalprogressloggingscreen/loggingHeaderTitle";
import { resolvePrayerTypeFromGoalId } from "@/src/utils/prayerGoalMap";
import { resolveQuranTypeFromGoalId } from "@/src/utils/quranGoalMap";
import { resolveFastingTypeFromGoalId } from "@/src/utils/fastingGoalMap";
import { resolveSadaqahTypeFromGoalId } from "@/src/utils/sadaqahGoalMap";
import PastAchievementDetailedStatisticsScreen from "@/src/screens/private/pastachievementdetailedstatistics";
import type { PastAchievementDetailedRouteParams } from "@/src/screens/private/pastachievementdetailedstatistics/routeParams";

const FRAME_QUERY_PREFIXES = [
  "prayer-goal-frame",
  "quran-goal-frame",
  "fasting-goal-frame",
  "sadaqah-goal-frame",
] as const;

/**
 * The heading the goal progress logging screen shows: the backend frame title,
 * read from the frame query that screen already ran for this goal.
 */
function useLoggingScreenTitle(goalId: GoalId): string {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const goalType =
      resolvePrayerTypeFromGoalId(goalId) ??
      resolveQuranTypeFromGoalId(goalId) ??
      resolveFastingTypeFromGoalId(goalId) ??
      resolveSadaqahTypeFromGoalId(goalId);
    if (goalType) {
      const cached = queryClient.getQueriesData<{ title?: string | null }>({
        predicate: (query) =>
          FRAME_QUERY_PREFIXES.includes(
            query.queryKey[0] as (typeof FRAME_QUERY_PREFIXES)[number],
          ) && query.queryKey[1] === goalType,
      });
      const backendTitle = cached
        .map(([, data]) => data?.title?.trim())
        .find((title): title is string => Boolean(title));
      if (backendTitle) return backendTitle;
    }
    return getGoalById(goalId)?.title ?? "DETAILED STATISTICS";
  }, [goalId, queryClient]);
}

export default function PastAchievementDetailedStatistics() {
  const params = useLocalSearchParams<PastAchievementDetailedRouteParams>();
  const goalId = (params.goalId ?? "") as GoalId;
  // Same heading as the goal progress logging screen, split the same way.
  const rawTitle = useLoggingScreenTitle(goalId);
  const { title: firstLine, secondTitle } = splitLoggingHeaderTitle(rawTitle);
  const title = secondTitle ? `${firstLine}\n${secondTitle}` : firstLine;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "",
          headerBackTitle: "Back",
          header: () => <Header title={title} />,
        }}
      />
      <PastAchievementDetailedStatisticsScreen
        goalId={goalId}
        period={params.period}
        analyticsView={params.analyticsView}
        goalCategory={params.goalCategory}
        selectedSurahId={params.selectedSurahId}
        selectedJuzFilter={params.selectedJuzFilter}
        selectedHizbFilter={params.selectedHizbFilter}
        selectedMemorisationJuzFilter={params.selectedMemorisationJuzFilter}
      />
    </>
  );
}
