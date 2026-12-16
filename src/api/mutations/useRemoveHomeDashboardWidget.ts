import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import {
  DASHBOARD_WIDGET_MUTATION_KEY,
  applyOptimisticDashboardWidgetMove,
  refetchDashboardWhenIdle,
  restoreDashboardWidgetSnapshot,
} from "./dashboardWidgetOptimistic";
import type { DashboardApiTab } from "@/src/api/queries/useGetDataForDashboardCustomisation";

type RemoveHomeDashboardWidgetParams = {
  key: string;
  tab: DashboardApiTab | string;
};

const removeHomeDashboardWidget = async ({
  key,
  tab,
}: RemoveHomeDashboardWidgetParams) => {
  const response = await api.delete(`api/home/dashboard/widgets/${key}`, {
    params: { tab },
  });
  return response.data;
};

export const useRemoveHomeDashboardWidget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: DASHBOARD_WIDGET_MUTATION_KEY,
    mutationFn: removeHomeDashboardWidget,
    // Update both lists instantly; roll back if the request fails.
    onMutate: ({ key }) =>
      applyOptimisticDashboardWidgetMove(queryClient, key, "addToMyDashboard"),
    onError: (_error, _variables, snapshot) =>
      restoreDashboardWidgetSnapshot(queryClient, snapshot),
    onSettled: () => refetchDashboardWhenIdle(queryClient),
  });
};
