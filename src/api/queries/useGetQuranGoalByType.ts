import { useQuery } from "@tanstack/react-query";
import { api } from "..";
import type { QuranGoalDetail } from "@/src/utils/quranGoalMap";

const getQuranGoalByType = async (
  quranGoalType: string,
  planning: boolean,
): Promise<QuranGoalDetail | null> => {
  const response = await api.get(
    `api/goal-cycles/current/quran-goals/${quranGoalType}`,
    planning ? { params: { planning: true } } : undefined,
  );
  return response.data?.data ?? null;
};

export const useGetQuranGoalByType = (
  quranGoalType: string | null | undefined,
  /**
   * planning: the goal planner reads the next cycle once planned. Without it
   * the running cycle is read (logging screens, Past Achievements).
   */
  options?: { enabled?: boolean; planning?: boolean },
) => {
  const enabled = !!quranGoalType && (options?.enabled ?? true);
  const planning = options?.planning === true;

  return useQuery({
    // ["quran-goal-detail", type] prefix still matches for invalidation.
    queryKey: [
      "quran-goal-detail",
      quranGoalType,
      planning ? "planning" : "running",
    ],
    queryFn: () => getQuranGoalByType(quranGoalType!, planning),
    enabled,
    // Always refresh when expanding a metric so saved items reappear.
    refetchOnMount: "always",
  });
};
