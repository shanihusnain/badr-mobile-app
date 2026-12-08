import {
  getLastCompletedAyatForJuz,
  getMinAyatStartForJuz,
  type JuzCompletionType,
} from "./quranRecitationJuzData";
import {
  buildCompletionSteps,
  clampJuz,
  createDefaultDuration,
  isValidCompletionType,
  isValidJuzRange,
  isValidStartTime,
  isValidTimeSpent,
  MAX_JUZ,
  MIN_JUZ,
  type CompletionDurationValue,
  type QuranCompletionStepId,
} from "./quranRecitationCompletionTarget";

export type { JuzCompletionType, QuranCompletionStepId, CompletionDurationValue };

export type QuranJuzStepId = QuranCompletionStepId;

export function buildJuzRecitationSteps(
  completionType: JuzCompletionType,
): QuranJuzStepId[] {
  return buildCompletionSteps(completionType);
}

export {
  clampJuz,
  createDefaultDuration,
  getMinAyatStartForJuz,
  getLastCompletedAyatForJuz,
  isValidCompletionType,
  isValidJuzRange,
  isValidStartTime,
  isValidTimeSpent,
  MAX_JUZ,
  MIN_JUZ,
};
