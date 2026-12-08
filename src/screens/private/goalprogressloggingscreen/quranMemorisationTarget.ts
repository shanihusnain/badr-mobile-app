import { GoalId } from "../home/components/goalsData";
import { getRemainingAyahCount } from "./quranMemorisationSurahData";

export type SurahMemorisationGoalId = "quran-memorisationBySurah";

export type QuranMemorisationTargetConfig = {
  surahId: string;
  surahName: string;
  totalAyahs: number;
  /** Verses already memorized (from frame/API when available). */
  memorizedAyahs?: number;
};

export type QuranMemorisationStepId =
  | "surah"
  | "date"
  | "startTime"
  | "ayahCount"
  | "timeSpent";

export const isSurahMemorisationGoalId = (
  goalId: GoalId,
): goalId is SurahMemorisationGoalId =>
  goalId === "quran-memorisationBySurah";

const MEMORISATION_FLOW_STEPS: QuranMemorisationStepId[] = [
  "date",
  "startTime",
  "ayahCount",
  "timeSpent",
];

export function buildMemorisationSteps(
  includeSurahSelection: boolean,
): QuranMemorisationStepId[] {
  if (includeSurahSelection) {
    return ["surah", ...MEMORISATION_FLOW_STEPS];
  }
  return MEMORISATION_FLOW_STEPS;
}

/** @deprecated Use isValidMemorisationAyahRange */
export function isValidAyahsMemorizedToday(
  surahId: string,
  count: number,
): boolean {
  const remaining = getRemainingAyahCount(surahId);
  const value = Math.round(count);
  return value >= 1 && value <= remaining;
}

/** @deprecated Use getNextMemorisationAyah + surah total for range bounds */
export function getMaxAyahsMemorizedToday(surahId: string): number {
  return Math.max(1, getRemainingAyahCount(surahId));
}

export function toMemorisationTargetConfig(
  surahId: string,
  surahName: string,
  totalAyahs?: number,
  memorizedAyahs?: number,
): QuranMemorisationTargetConfig {
  return {
    surahId,
    surahName,
    totalAyahs: Math.max(0, totalAyahs ?? 0),
    memorizedAyahs,
  };
}

/** Placeholder default when no surah is pre-selected. */
export function getQuranMemorisationTargetConfig(
  _goalId: SurahMemorisationGoalId,
): QuranMemorisationTargetConfig {
  return toMemorisationTargetConfig("surah-al-baqarah", "Al-Baqarah");
}
