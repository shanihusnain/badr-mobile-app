import { GoalId } from "../home/components/goalsData";
import { getRemainingJuzAyahCount } from "./quranMemorisationJuzData";

export type JuzMemorisationGoalId = "quran-memorisationByJuz";

export type QuranMemorisationJuzTargetConfig = {
  juzId: string;
  juzName: string;
  juzNumber: number;
  totalAyahs: number;
  /** Verses already memorized (from frame/API when available). */
  memorizedAyahs?: number;
};

export type QuranMemorisationJuzStepId =
  | "juz"
  | "date"
  | "startTime"
  | "ayahCount"
  | "timeSpent";

export const isJuzMemorisationGoalId = (
  goalId: GoalId,
): goalId is JuzMemorisationGoalId =>
  goalId === "quran-memorisationByJuz";

const MEMORISATION_JUZ_FLOW_STEPS: QuranMemorisationJuzStepId[] = [
  "date",
  "startTime",
  "ayahCount",
  "timeSpent",
];

export function buildJuzMemorisationSteps(
  includeJuzSelection: boolean,
): QuranMemorisationJuzStepId[] {
  if (includeJuzSelection) {
    return ["juz", ...MEMORISATION_JUZ_FLOW_STEPS];
  }
  return MEMORISATION_JUZ_FLOW_STEPS;
}

export function toJuzMemorisationTargetConfig(
  juzId: string,
  juzName: string,
  juzNumber?: number,
  totalAyahs?: number,
  memorizedAyahs?: number,
): QuranMemorisationJuzTargetConfig {
  const n =
    juzNumber ?? (Number(String(juzId).replace(/^juz-/i, "")) || 1);
  return {
    juzId,
    juzName,
    juzNumber: n,
    totalAyahs: Math.max(0, totalAyahs ?? 0),
    memorizedAyahs: Math.max(0, memorizedAyahs ?? 0),
  };
}

export function getQuranMemorisationJuzTargetConfig(
  _goalId: JuzMemorisationGoalId,
): QuranMemorisationJuzTargetConfig {
  return toJuzMemorisationTargetConfig("juz-1", "Juz 1", 1);
}

export function getMaxJuzAyahsMemorizedToday(juzId: string): number {
  return Math.max(1, getRemainingJuzAyahCount(juzId));
}
