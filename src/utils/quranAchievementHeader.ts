import type {
  QuranAchievementsDelta,
  QuranGoalAchievementsData,
} from "@/src/api/queries/useGetQuranGoalAchievements";

/**
 * What the Past Achievements header reads for a Quran goal — the period, or the
 * tapped bar (Figma: % / chip / goal / sentence / time all switch to the bar).
 * Backend only: `null` fields render as `--` / hidden.
 */
export type QuranAchievementHeader = {
  percent: number | null;
  /** Signed: negative = down. */
  deltaPct: number | null;
  deltaLabel: string | null;
  narrative: string | null;
  goalValue: number | null;
  timeSpentMinutes: number | null;
};

function signedDelta(delta: QuranAchievementsDelta | undefined): number | null {
  if (!delta || typeof delta.pct !== "number") return null;
  const direction = String(delta.direction ?? "").toUpperCase();
  return direction === "DOWN" ? -Math.abs(delta.pct) : Math.abs(delta.pct);
}

export function resolveQuranAchievementHeader(
  data: QuranGoalAchievementsData | null | undefined,
  selectedBarIndex: number | null,
  isTimeView: boolean,
): QuranAchievementHeader | null {
  if (!data) return null;

  const bucket =
    selectedBarIndex !== null ? data.chart?.buckets?.[selectedBarIndex] : null;

  if (bucket) {
    return {
      // Backend sends no per-bar time-spent % or time delta yet.
      percent: isTimeView ? null : (bucket.achievementPct ?? null),
      deltaPct: isTimeView ? null : signedDelta(bucket.delta),
      deltaLabel: isTimeView ? null : (bucket.delta?.label ?? null),
      narrative: bucket.narrative ?? null,
      // Null = the bar borrows the window's goal (lumped M weeks).
      goalValue: bucket.goalHours ?? data.goal?.value ?? null,
      timeSpentMinutes: bucket.timeMinutes ?? null,
    };
  }

  const delta = isTimeView ? data.timeSpent?.delta : data.delta;
  return {
    percent: isTimeView
      ? (data.timeSpent?.pctOfPeriod ?? null)
      : (data.achievementPct ?? null),
    deltaPct: signedDelta(delta),
    deltaLabel: delta?.label ?? null,
    narrative: data.narrative ?? null,
    goalValue: data.goal?.value ?? null,
    timeSpentMinutes:
      data.timeSpent?.minutes ?? data.totals?.timeMinutes ?? null,
  };
}
