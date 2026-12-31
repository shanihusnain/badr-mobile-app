import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import { showToast } from "@/src/config/toastConfig";

const useStartEditCycle = async ({ startDate }: { startDate: string }) => {
  try {
    const response = await api.post("api/goal-cycles/init", {
      startDate,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const useStartEditCycleMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ startDate }: { startDate: string }) =>
      useStartEditCycle({ startDate }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["goal-cycle"] });
      // Planner lists follow the cycle init just created or moved.
      queryClient.invalidateQueries({ queryKey: ["all-prayer-goals"] });
      queryClient.invalidateQueries({ queryKey: ["all-quran-goals"] });
      queryClient.invalidateQueries({ queryKey: ["all-sadaqah-goals"] });
      queryClient.invalidateQueries({ queryKey: ["quran-goal-detail"] });
      queryClient.invalidateQueries({ queryKey: ["all-fasting-goals"] });
      queryClient.invalidateQueries({ queryKey: ["fasting-calendar-preview"] });
      showToast("success", response.message);
    },
    onError: (error: any) => {
      showToast("error", error.response?.data?.message);
    },
  });
};
