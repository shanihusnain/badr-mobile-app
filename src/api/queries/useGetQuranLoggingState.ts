import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "..";
import { resolveQuranType } from "@/src/utils/quranGoalMap";

/**
 * `GET api/goal-cycles/current/quran-goals/{type}/logging-state`
 *
 * The backend's answer to "where is the user up to" in a Quran goal, computed
 * from every log of the current cycle. The logging wizards only display it:
 * the app does not rebuild any of this from weekly frames.
 */

export type QuranCannotLogReason =
  | "NO_GOAL"
  | "INACTIVE"
  | "CYCLE_ENDED"
  | "GOAL_COMPLETE";

export type QuranAyahRange = [number, number];

/** Ayah slider for one juz / hizb / surah. Positions start at 1. */
export type QuranLoggingSlider = {
  totalAyahs: number;
  firstAyah?: number;
  loggedRanges: QuranAyahRange[];
  availableRanges: QuranAyahRange[];
  /** Locked start handle; null when nothing is left. */
  startAyah: number | null;
  maxEndAyah: number;
  defaultEndAyah: number;
};

/** Maps slider positions to surahs so a handle can read "Surah:ayah". */
export type QuranLoggingSegment = {
  fromPosition: number;
  toPosition: number;
  surahNumber: number;
  surahName: string;
  surahNameAr?: string | null;
  fromAyah: number;
  toAyah: number;
};

export type QuranJuzStatus = "DONE" | "PARTIAL" | "NOT_STARTED";

export type QuranLoggingJuzEntry = {
  juz: number;
  name: string;
  nameAr?: string | null;
  subtitle?: string | null;
  totalAyahs: number;
  status: QuranJuzStatus;
  loggedAyahs: number;
  nextAyah: number | null;
  loggedRanges: QuranAyahRange[];
  slider: QuranLoggingSlider;
  segments: QuranLoggingSegment[];
};

export type QuranJuzPickerSuggestion = {
  fullStartJuz: number | null;
  partialJuz: number | null;
  fromAyah: number | null;
};

export type QuranCompletionLoggingState = {
  targetCompletions: number;
  completedCompletions: number;
  currentCompletion: number | null;
  /** e.g. "C2"; null for a one-completion goal (no C-numbering). */
  currentCompletionLabel: string | null;
  juz: QuranLoggingJuzEntry[];
  availableFullJuz: number[];
  availablePartialJuz: number[];
  suggested: QuranJuzPickerSuggestion;
};

export type QuranJuzRecitationLoggingState = {
  goalJuz: number[];
  completedJuzCount: number;
  targetJuzCount: number;
  juz: QuranLoggingJuzEntry[];
  availableFullJuz: number[];
  availablePartialJuz: number[];
  suggested: QuranJuzPickerSuggestion;
};

export type QuranMemorisationLoggingItem = {
  itemType: "SURAH" | "JUZ" | "HIZB";
  itemNumber: number;
  name: string;
  nameAr?: string | null;
  subtitle?: string | null;
  totalAyahs: number;
  memorizedAyahs: number;
  nextAyah: number | null;
  memorizedRanges: QuranAyahRange[];
  isComplete: boolean;
  slider: QuranLoggingSlider;
  segments?: QuranLoggingSegment[];
};

export type QuranMemorisationLoggingState = {
  items: QuranMemorisationLoggingItem[];
  suggestedItemNumber: number | null;
};

export type QuranSurahRecitationLoggingEntry = {
  itemNumber: number;
  name: string;
  nameAr?: string | null;
  frequency: string;
  targetPerPeriod: number;
  loggedOnDate: number;
  loggedThisWeek: number;
  /** Recitations still allowed on the requested date (null = no cap). */
  remainingOnDate: number | null;
};

export type QuranSurahRecitationLoggingState = {
  surahs: QuranSurahRecitationLoggingEntry[];
  suggestedItemNumber: number | null;
};

export type QuranLoggingStateWeek = {
  weekNumber: number;
  weekStart: string;
  weekEnd: string;
};

export type QuranLoggingState<TState = unknown> = {
  quranGoalType: string;
  cycle: { startDate: string; endDate: string };
  selectableDates: { min: string; max: string };
  weeks: QuranLoggingStateWeek[];
  canLog: boolean;
  cannotLogReason: QuranCannotLogReason | null;
  updatedAt: string | null;
  /** Null when no goal is set. */
  state: TState | null;
};

/** Only Surah recitation counts depend on the date being logged. */
function usesDateParam(quranGoalType: string) {
  return quranGoalType === "RECITATION_SURAH";
}

export function quranLoggingStateQueryKey(
  quranGoalType: string,
  date?: string | null,
) {
  return [
    "quran-logging-state",
    quranGoalType,
    usesDateParam(quranGoalType) ? (date ?? "default") : "default",
  ] as const;
}

export const getQuranLoggingState = async <TState>(
  quranGoalType: string,
  date?: string | null,
): Promise<QuranLoggingState<TState> | null> => {
  const params =
    usesDateParam(quranGoalType) && date ? { date } : undefined;
  const response = await api.get(
    `api/goal-cycles/current/quran-goals/${quranGoalType}/logging-state`,
    { params },
  );
  return response.data?.data ?? null;
};

export function useGetQuranLoggingState<TState>(
  quranGoalTypeInput: string | null | undefined,
  options?: { date?: string | null; enabled?: boolean },
) {
  const quranGoalType = quranGoalTypeInput
    ? resolveQuranType(quranGoalTypeInput)
    : "";
  return useQuery({
    queryKey: quranLoggingStateQueryKey(quranGoalType, options?.date),
    queryFn: () => getQuranLoggingState<TState>(quranGoalType, options?.date),
    enabled: !!quranGoalType && (options?.enabled ?? true),
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  });
}
