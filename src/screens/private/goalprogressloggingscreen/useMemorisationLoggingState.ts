import { useEffect, useMemo, useState } from "react";
import {
  useGetQuranLoggingState,
  type QuranLoggingState,
  type QuranMemorisationLoggingItem,
  type QuranMemorisationLoggingState,
} from "@/src/api/queries/useGetQuranLoggingState";
import { initialEndAyah, isAyahRangeAllowed } from "./quranLoggingState";

export type MemorisationGoalType =
  | "MEMORIZATION_SURAH"
  | "MEMORIZATION_JUZ"
  | "MEMORIZATION_HIZB";

/**
 * Shared state for the three memorisation wizards (Surah, Juz, Hizb). Every
 * item, how much is memorised, and where the ayah slider starts and opens come
 * only from `GET …/{type}/logging-state`.
 */
export function useMemorisationLoggingState(
  quranGoalType: MemorisationGoalType,
  /** Item opened from a goal card; otherwise the backend's suggestion. */
  preselectedItemNumber: number | null,
) {
  const { data: loggingState, isPending: isLoggingStatePending } =
    useGetQuranLoggingState<QuranMemorisationLoggingState>(quranGoalType);
  const items = useMemo(
    () => loggingState?.state?.items ?? [],
    [loggingState?.state?.items],
  );
  const openItems = useMemo(
    () => items.filter((item) => !item.isComplete),
    [items],
  );
  const suggestedItemNumber =
    loggingState?.state?.suggestedItemNumber ??
    openItems[0]?.itemNumber ??
    null;

  const [selectedItemNumber, setSelectedItemNumber] = useState<number | null>(
    preselectedItemNumber ?? suggestedItemNumber,
  );

  // Follow the card that opened the flow; otherwise keep the pick while it is
  // still open, else fall back to the backend's suggestion.
  useEffect(() => {
    if (preselectedItemNumber != null) {
      setSelectedItemNumber(preselectedItemNumber);
      return;
    }
    setSelectedItemNumber((prev) =>
      prev != null && openItems.some((item) => item.itemNumber === prev)
        ? prev
        : suggestedItemNumber,
    );
  }, [openItems, preselectedItemNumber, suggestedItemNumber]);

  const item: QuranMemorisationLoggingItem | null =
    items.find((entry) => entry.itemNumber === selectedItemNumber) ?? null;
  const slider = item?.slider ?? null;

  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(1);

  // Handles open where the backend says: start locked at the next ayah.
  useEffect(() => {
    if (!slider || slider.startAyah == null) return;
    setStartAyah(slider.startAyah);
    setEndAyah(initialEndAyah(slider));
  }, [slider]);

  const resetAyahs = () => {
    if (!slider || slider.startAyah == null) return;
    setStartAyah(slider.startAyah);
    setEndAyah(initialEndAyah(slider));
  };

  return {
    loggingState: loggingState as
      | QuranLoggingState<QuranMemorisationLoggingState>
      | null
      | undefined,
    canLog: loggingState?.canLog === true,
    /** True until the first logging-state response arrives. */
    isLoggingStatePending,
    items,
    openItems,
    selectedItemNumber,
    setSelectedItemNumber,
    resetSelection: () =>
      setSelectedItemNumber(preselectedItemNumber ?? suggestedItemNumber),
    item,
    slider,
    startAyah,
    setStartAyah,
    endAyah,
    setEndAyah,
    resetAyahs,
    isAyahRangeValid: isAyahRangeAllowed(slider, startAyah, endAyah),
  };
}

/** The item's fresh progress from a log response's `loggingState`. */
export function itemFromLogResponse(
  response: unknown,
  itemNumber: number,
): QuranMemorisationLoggingItem | null {
  const state = (
    response as {
      data?: { loggingState?: QuranLoggingState<QuranMemorisationLoggingState> };
    } | null
  )?.data?.loggingState?.state;
  return (
    state?.items.find((entry) => entry.itemNumber === itemNumber) ?? null
  );
}
