import { useNavigation, type NavigationState } from "expo-router";
import { useEffect, useRef } from "react";

/**
 * Runs `reset` when the user switches away from the bottom tab that contains
 * this screen. Use it in a tab's root screen to clear local UI state (inner
 * tabs, filters, open sheets) so the tab opens fresh next time.
 *
 * Mirrors `popToTopOnBlur`: it fires only when the focused tab changes. It does
 * not fire when a stack screen is pushed inside the tab, or when a root-stack
 * screen opens over the tabs. A screen's own `blur` event fires in both of
 * those cases, so it can't be used here.
 */
export function useResetOnTabBlur(reset: () => void) {
  const navigation = useNavigation();
  const resetRef = useRef(reset);

  // Keep the latest callback without re-subscribing on every render.
  useEffect(() => {
    resetRef.current = reset;
  });

  useEffect(() => {
    // Screen -> its stack; getParent() is the stack's route inside the Tabs navigator.
    const tabNavigation = navigation.getParent();
    if (!tabNavigation) return;

    const getFocusedKey = (state: NavigationState) =>
      state.routes[state.index]?.key;

    const initialTabState = tabNavigation.getState() as NavigationState;
    const ownStackKey = navigation.getState()?.key;
    const ownTabKey =
      initialTabState.routes.find(
        (route: NavigationState["routes"][number]) =>
          route.state?.key === ownStackKey,
      )?.key ?? getFocusedKey(initialTabState);

    let previousFocusedKey = getFocusedKey(initialTabState);

    return tabNavigation.addListener("state", (event) => {
      const tabState = (event.data as { state: NavigationState }).state;
      const focusedKey = getFocusedKey(tabState);

      if (previousFocusedKey === ownTabKey && focusedKey !== ownTabKey) {
        resetRef.current();
      }
      previousFocusedKey = focusedKey;
    });
  }, [navigation]);
}
