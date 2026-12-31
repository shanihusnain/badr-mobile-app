import type { QueryClient, QueryKey } from "@tanstack/react-query";
import type {
  DashboardCustomizeData,
  DashboardCustomizeWidget,
} from "@/src/api/queries/useGetDataForDashboardCustomisation";

/** Shared by add + remove so a refetch waits until the last tap has settled. */
export const DASHBOARD_WIDGET_MUTATION_KEY = ["home", "dashboard", "widget"];

const CUSTOMIZE_QUERY_PREFIX = ["home", "dashboard", "customize"];

export type DashboardWidgetSnapshot = Array<
  [QueryKey, DashboardCustomizeData | undefined]
>;

function sameKey(a: string, b: string): boolean {
  return a.trim().toUpperCase() === b.trim().toUpperCase();
}

/** Customize query keys end with the tab (ALL, PRAYER, …). */
function tabOfQueryKey(queryKey: QueryKey): string {
  return String(queryKey[queryKey.length - 1] ?? "ALL")
    .trim()
    .toUpperCase();
}

function tabShowsWidget(tab: string, widget: DashboardCustomizeWidget) {
  if (tab === "ALL") return true;
  // The Time Spent card may come without a category; it lives in its own tab.
  if (
    String(widget.kind ?? "")
      .trim()
      .toUpperCase() === "TIME_SPENT"
  ) {
    return tab === "TIME_SPENT";
  }
  return (
    tab ===
    String(widget.category ?? "")
      .trim()
      .toUpperCase()
  );
}

/**
 * Moves a widget between "My Dashboard" and "Add to My Dashboard" in every
 * cached customize query (all tabs), so both lists update on tap — before the
 * request returns. The server response still replaces this on refetch.
 * Returns the previous cache for rollback.
 */
export async function applyOptimisticDashboardWidgetMove(
  queryClient: QueryClient,
  key: string,
  to: "myDashboard" | "addToMyDashboard",
): Promise<DashboardWidgetSnapshot> {
  await queryClient.cancelQueries({ queryKey: CUSTOMIZE_QUERY_PREFIX });
  const snapshot = queryClient.getQueriesData<DashboardCustomizeData>({
    queryKey: CUSTOMIZE_QUERY_PREFIX,
  });

  const from = to === "myDashboard" ? "addToMyDashboard" : "myDashboard";
  const widget = snapshot
    .flatMap(([, data]) => data?.[from] ?? [])
    .find((entry) => sameKey(entry.key, key));
  if (!widget) return snapshot;

  for (const [queryKey, data] of snapshot) {
    if (!data) continue;
    const tab = tabOfQueryKey(queryKey);
    const source = (data[from] ?? []).filter((w) => !sameKey(w.key, key));
    const target = data[to] ?? [];
    const alreadyThere = target.some((w) => sameKey(w.key, key));
    queryClient.setQueryData<DashboardCustomizeData>(queryKey, {
      ...data,
      [from]: source,
      // New dashboard items go to the end; removed ones rejoin the add pool.
      [to]:
        alreadyThere || !tabShowsWidget(tab, widget)
          ? target
          : [...target, widget],
    });
  }
  return snapshot;
}

export function restoreDashboardWidgetSnapshot(
  queryClient: QueryClient,
  snapshot: DashboardWidgetSnapshot | undefined,
) {
  snapshot?.forEach(([queryKey, data]) =>
    queryClient.setQueryData(queryKey, data),
  );
}

/** Refetch from the backend once no add/remove is still in flight. */
export function refetchDashboardWhenIdle(queryClient: QueryClient) {
  if (queryClient.isMutating({ mutationKey: DASHBOARD_WIDGET_MUTATION_KEY }) > 1)
    return;
  queryClient.invalidateQueries({ queryKey: ["home", "dashboard"] });
}
