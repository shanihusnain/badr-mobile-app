import { useQuery } from "@tanstack/react-query";
import { api } from "..";
import type { PrayerGoalApiItem } from "@/src/utils/prayerGoalMap";

const getAllPrayerGoals = async (): Promise<PrayerGoalApiItem[]> => {
  // Planner-only read: ?planning=true returns the next cycle once planned (else the running one).
  const response = await api.get(
    "api/goal-cycles/current/prayer-goals/mapped",
    { params: { planning: true } },
  );

  return response.data?.data ?? [];
};

export const useGetAllPrayerGoals = ({
  enabled,
  userId,
}: {
  enabled: boolean;
  userId?: string | null;
}) => {
  return useQuery({
    queryKey: ["all-prayer-goals", userId ?? "anonymous"],
    queryFn: getAllPrayerGoals,
    enabled,
  });
};
