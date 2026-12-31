import type { CompletionType } from "./quranRecitationCompletionTarget";

export type CompletionRecitationProgress = {
  targetCompletions: number;
  completedCompletions: number;
};

const MOCK_COMPLETION_PROGRESS: CompletionRecitationProgress = {
  targetCompletions: 3,
  completedCompletions: 0,
};

export function getCompletionRecitationProgress(): CompletionRecitationProgress {
  return MOCK_COMPLETION_PROGRESS;
}

export function isCompletionGoalComplete(
  progress: CompletionRecitationProgress,
): boolean {
  return progress.completedCompletions >= progress.targetCompletions;
}

/** Returns 1-based current completion number, or null when the goal is complete. */
export function getCurrentCompletionNumber(
  progress: CompletionRecitationProgress,
): number | null {
  if (isCompletionGoalComplete(progress)) return null;
  return progress.completedCompletions + 1;
}
/**
 * Session-local completion logs — same role as `appendJuzLog` for Recitation by Juz.
 * Merged into Full/Partial exclusions so already-logged juz disappear immediately
 * (and stay hidden if the frame refetch omits juz captions).
 */
export type CompletionLogRecord = {
  /** 1-based Khatm index (C1/C2/C3/…) so locals do not leak across completions. */
  completionNumber: number | null;
  completionType: CompletionType;
  fullRange: { start: number; end: number } | null;
  partialJuz: number | null;
  ayatRange: { start: number; end: number } | null;
};

let completionLogs: CompletionLogRecord[] = [];

export function getCompletionLogs(): CompletionLogRecord[] {
  return completionLogs;
}

