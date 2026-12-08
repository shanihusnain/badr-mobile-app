import { GoalId } from "../home/components/goalsData";
import { getRemainingHizbAyahCount } from "./quranMemorisationHizbData";

export type HizbMemorisationGoalId = "quran-memorisationByHizb";

export type QuranMemorisationHizbTargetConfig = {
  hizbId: string;
  hizbName: string;
  totalAyahs: number;
  /** Verses already memorized (from frame/API when available). */
  memorizedAyahs?: number;
};

export type QuranMemorisationHizbStepId =
  | "hizb"
  | "date"
  | "startTime"
  | "ayahCount"
  | "timeSpent";

export const isHizbMemorisationGoalId = (
  goalId: GoalId,
): goalId is HizbMemorisationGoalId =>
  goalId === "quran-memorisationByHizb";

const MEMORISATION_HIZB_FLOW_STEPS: QuranMemorisationHizbStepId[] = [
  "date",
  "startTime",
  "ayahCount",
  "timeSpent",
];

export function buildHizbMemorisationSteps(
  includeHizbSelection: boolean,
): QuranMemorisationHizbStepId[] {
  if (includeHizbSelection) {
    return ["hizb", ...MEMORISATION_HIZB_FLOW_STEPS];
  }
  return MEMORISATION_HIZB_FLOW_STEPS;
}

export function toHizbMemorisationTargetConfig(
  hizbId: string,
  hizbName: string,
  totalAyahs?: number,
  memorizedAyahs?: number,
): QuranMemorisationHizbTargetConfig {
  return {
    hizbId,
    hizbName,
    totalAyahs: Math.max(0, totalAyahs ?? 0),
    memorizedAyahs: Math.max(0, memorizedAyahs ?? 0),
  };
}

export function getQuranMemorisationHizbTargetConfig(
  _goalId: HizbMemorisationGoalId,
): QuranMemorisationHizbTargetConfig {
  return toHizbMemorisationTargetConfig("hizb-1", "Hizb 1");
}

export function getMaxHizbAyahsMemorizedToday(hizbId: string): number {
  return Math.max(1, getRemainingHizbAyahCount(hizbId));
}
