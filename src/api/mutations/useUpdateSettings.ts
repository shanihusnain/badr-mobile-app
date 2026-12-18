import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import type {
  AppSettings,
  AppSettingsPatch,
} from "@/src/api/queries/useGetSettings";

/** Hide Metrics toggles: the backend drops these from GET /home and /home/dashboard. */
const HIDE_METRICS_KEYS = [
  "hideFiveDailyPrayers",
  "hideFastingCalendar",
  "hideTimeSpent",
] as const satisfies readonly (keyof AppSettings)[];

const updateSettings = async (
  patch: AppSettingsPatch,
): Promise<AppSettings> => {
  const response = await api.patch("api/settings", patch);
  return response.data?.data;
};

export const useUpdateSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateSettings,
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: ["settings"] });
      const previous = queryClient.getQueryData<AppSettings>(["settings"]);
      if (previous) {
        queryClient.setQueryData<AppSettings>(["settings"], {
          ...previous,
          ...patch,
        });
      }
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["settings"], context.previous);
      }
    },
    onSuccess: (data, patch) => {
      if (data) {
        queryClient.setQueryData(["settings"], data);
      }
      if (HIDE_METRICS_KEYS.some((key) => key in patch)) {
        queryClient.invalidateQueries({ queryKey: ["home", "dashboard"] });
        // GET /home also drops the Five Daily Prayers card when it's hidden.
        queryClient.invalidateQueries({ queryKey: ["dashboard-data-for-date"] });
      }
    },
  });
};
