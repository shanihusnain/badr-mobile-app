import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import {
  DASHBOARD_WIDGET_MUTATION_KEY,
  applyOptimisticDashboardWidgetMove,
  refetchDashboardWhenIdle,
  restoreDashboardWidgetSnapshot,
} from "./dashboardWidgetOptimistic";
import type { DashboardApiTab } from "@/src/api/queries/useGetDataForDashboardCustomisation";

type AddHomeDashboardWidgetParams = {
  key: string;
  tab: DashboardApiTab | string;
};

const addHomeDashboardWidget = async ({
  key,
  tab,
}: AddHomeDashboardWidgetParams) => {
  const response = await api.post(
    `api/home/dashboard/widgets/${key}`,
    {},
    {
      params: { tab },
    },
  );
  return response.data;
};

export const useAddHomeDashboardWidget = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: DASHBOARD_WIDGET_MUTATION_KEY,
    mutationFn: addHomeDashboardWidget,
    // Update both lists instantly; roll back if the request fails.
    onMutate: ({ key }) =>
      applyOptimisticDashboardWidgetMove(queryClient, key, "myDashboard"),
    onError: (_error, _variables, snapshot) =>
      restoreDashboardWidgetSnapshot(queryClient, snapshot),
    onSettled: () => refetchDashboardWhenIdle(queryClient),
  });
};
