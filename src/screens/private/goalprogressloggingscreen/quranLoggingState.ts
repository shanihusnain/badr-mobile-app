import { useCallback, useEffect, useRef } from "react";
import { newQuranLogIdempotencyKey } from "@/src/api/quranLogRequest";
import type {
  QuranLoggingSegment,
  QuranLoggingState,
} from "@/src/api/queries/useGetQuranLoggingState";
import { useWeeklyBrowseDispatch } from "./weeklyBrowseFrameContext";

/**
 * Display helpers over `GET …/logging-state`. Nothing here works out progress:
 * every value comes from the backend response as is.
 */

/**
 * Handle label for a slider position, e.g. "Al-Baqarah:142", read from the
 * backend `segments`. Without segments (surah items) it is the ayah number.
 */
export function formatSegmentVerseLabel(
  segments: readonly QuranLoggingSegment[] | null | undefined,
  position: number,
  formatNumber: (value: number) => string,
): string {
  const segment = segments?.find(
    (entry) =>
      position >= entry.fromPosition && position <= entry.toPosition,
  );
  if (!segment) return formatNumber(position);
  return `${segment.surahName}:${formatNumber(
    segment.fromAyah + position - segment.fromPosition,
  )}`;
}

/** Juz between `min` and `max` the backend did not offer — the pickers skip them. */
export function juzNotOffered(
  offered: readonly number[],
  min: number,
  max: number,
): number[] {
  const allowed = new Set(offered);
  const excluded: number[] = [];
  for (let juz = min; juz <= max; juz += 1) {
    if (!allowed.has(juz)) excluded.push(juz);
  }
  return excluded;
}

/** Whether every juz from `start` to `end` is one the backend offered. */
export function isJuzRangeOffered(
  start: number,
  end: number,
  offered: readonly number[],
): boolean {
  if (end < start) return false;
  const allowed = new Set(offered);
  for (let juz = start; juz <= end; juz += 1) {
    if (!allowed.has(juz)) return false;
  }
  return true;
}

/** The ayah range is valid when it starts at the backend's locked start. */
/**
 * Where the end handle opens: one ayah after the locked start (the smallest
 * range), never past the backend's `maxEndAyah`. The user drags it from there.
 */
export function initialEndAyah(slider: {
  startAyah: number | null;
  maxEndAyah: number;
}): number {
  const start = slider.startAyah ?? 1;
  return Math.max(start, Math.min(start + 1, slider.maxEndAyah));
}

export function isAyahRangeAllowed(
  slider: { startAyah: number | null; maxEndAyah: number } | null | undefined,
  startAyah: number,
  endAyah: number,
): boolean {
  if (!slider || slider.startAyah == null) return false;
  return (
    startAyah === slider.startAyah &&
    endAyah >= startAyah &&
    endAyah <= slider.maxEndAyah
  );
}

/** Dates the user may log, straight from the backend (user's timezone). */
export function getLoggingStateDateWindow(
  loggingState: QuranLoggingState | null | undefined,
): { minSelectableDate?: string; maxSelectableDate?: string } {
  return {
    minSelectableDate: loggingState?.selectableDates.min,
    maxSelectableDate: loggingState?.selectableDates.max,
  };
}

/** Keeps a picked date inside the backend window. */
export function clampToLoggingWindow(
  date: string,
  window: { minSelectableDate?: string; maxSelectableDate?: string },
): string {
  if (window.minSelectableDate && date < window.minSelectableDate) {
    return window.minSelectableDate;
  }
  if (window.maxSelectableDate && date > window.maxSelectableDate) {
    return window.maxSelectableDate;
  }
  return date;
}

/** Moves the 7-day dashboard to the cycle week of the date being logged. */
export function useSyncBrowseWeekToLoggingDate(
  loggingState: QuranLoggingState | null | undefined,
  selectedDate: string,
) {
  const browseDispatch = useWeeklyBrowseDispatch();
  const weekNumber =
    loggingState?.weeks.find(
      (week) => selectedDate >= week.weekStart && selectedDate <= week.weekEnd,
    )?.weekNumber ?? null;

  useEffect(() => {
    if (weekNumber == null || !browseDispatch) return;
    browseDispatch.setWeekNumber(weekNumber);
  }, [browseDispatch, weekNumber]);
}

/**
 * One `Idempotency-Key` per save. Retrying the same request (same body) reuses
 * the key, so the backend replays instead of saving twice; any change to what
 * is being logged starts a new key.
 */
export function useQuranLogIdempotencyKey() {
  const current = useRef<{ signature: string; key: string } | null>(null);

  const keyFor = useCallback((body: unknown) => {
    const signature = JSON.stringify(body);
    if (current.current?.signature !== signature) {
      current.current = { signature, key: newQuranLogIdempotencyKey() };
    }
    return current.current.key;
  }, []);

  const clear = useCallback(() => {
    current.current = null;
  }, []);

  return { keyFor, clear };
}

/**
 * Logging types the backend lists allow: Full needs an untouched juz, Partial
 * an open juz, Both a Full juz with an open juz after it (the partial comes
 * after the full range).
 */
export function allowedJuzLoggingTypes(
  availableFullJuz: readonly number[],
  availablePartialJuz: readonly number[],
): ("full" | "partial" | "both")[] {
  const types: ("full" | "partial" | "both")[] = [];
  if (availableFullJuz.length > 0) types.push("full");
  if (availablePartialJuz.length > 0) types.push("partial");
  const firstFull = availableFullJuz.length > 0 ? Math.min(...availableFullJuz) : null;
  if (firstFull != null && availablePartialJuz.some((juz) => juz > firstFull)) {
    types.push("both");
  }
  return types;
}
