import { isValidStartTime, isValidTimeSpent } from "./quranRecitationTarget";

export type CompletionType = "full" | "partial" | "both";

export type QuranCompletionStepId =
  | "date"
  | "startTime"
  | "completionType"
  | "fullJuzRange"
  | "partialJuz"
  | "ayatRange"
  | "timeSpentFull"
  | "timeSpentPartial";

export type CompletionDurationValue = {
  hours: string;
  minutes: string;
};

export const MIN_JUZ = 1;
export const MAX_JUZ = 30;

/** Approximate ayah counts per juz in the standard 30-juz division. */
export const JUZ_AYAH_COUNTS: readonly number[] = [
  148, 111, 126, 131, 124, 110, 149, 142, 159, 127, 151, 170, 154, 227, 185,
  269, 190, 202, 339, 219, 173, 78, 118, 64, 77, 227, 93, 88, 69, 60,
];

export function getAyatCountForJuz(juz: number): number {
  const index = Math.min(Math.max(MIN_JUZ, Math.round(juz)), MAX_JUZ) - 1;
  return JUZ_AYAH_COUNTS[index] ?? 1;
}

export function clampJuz(juz: number): number {
  return Math.min(Math.max(MIN_JUZ, Math.round(juz)), MAX_JUZ);
}

export function buildCompletionSteps(
  completionType: CompletionType,
): QuranCompletionStepId[] {
  const base: QuranCompletionStepId[] = ["date", "startTime", "completionType"];

  switch (completionType) {
    case "full":
      return [...base, "fullJuzRange", "timeSpentFull"];
    case "partial":
      return [...base, "partialJuz", "ayatRange", "timeSpentPartial"];
    case "both":
      return [
        ...base,
        "fullJuzRange",
        "partialJuz",
        "ayatRange",
        "timeSpentFull",
        "timeSpentPartial",
      ];
  }
}

export function createDefaultDuration(): CompletionDurationValue {
  return { hours: "0", minutes: "0" };
}

export function isValidJuzRange(startJuz: number, endJuz: number): boolean {
  const start = clampJuz(startJuz);
  const end = clampJuz(endJuz);
  return start >= MIN_JUZ && end >= start && end <= MAX_JUZ;
}

export function parseJuzNumbersFromCompletionLabel(
  juzLabel: string | null | undefined,
): { full: number[]; partialJuz: number[] } {
  const raw = (juzLabel ?? "").trim();
  if (!raw) return { full: [], partialJuz: [] };

  const full = new Set<number>();
  const partial = new Set<number>();

  // Strip Khatm tags ("C1") so "C1 j2*" still parses as partial j2.
  const cleaned = raw
    .replace(/\bC\s*\d+\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const tokens = cleaned
    .split(/[,/|\n]+/)
    .map((part) =>
      part
        .trim()
        .replace(/^BEST\s*DAY!?\s*/i, "")
        .replace(/J(\d)/g, "j$1")
        .replace(/j(\d+)\s*[-–]\s*j(\d+)/i, "j$1-$2"),
    )
    .filter(Boolean);

  for (const token of tokens) {
    const rangeMatch = token.match(/^j?(\d+)\s*[-–]\s*(\d+)$/i);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (Number.isFinite(start) && Number.isFinite(end) && end >= start) {
        for (let j = start; j <= end; j += 1) {
          if (j >= MIN_JUZ && j <= MAX_JUZ) full.add(j);
        }
      }
      continue;
    }

    // Allow optional space before * ("j2*" / "j2 *").
    const partialMatch = token.match(/^j?(\d+)\s*\*+$/i);
    if (partialMatch) {
      const juz = Number(partialMatch[1]);
      if (Number.isFinite(juz) && juz >= MIN_JUZ && juz <= MAX_JUZ) {
        partial.add(juz);
      }
      continue;
    }

    const singleMatch = token.match(/^j?(\d+)$/i);
    if (singleMatch) {
      const juz = Number(singleMatch[1]);
      if (Number.isFinite(juz) && juz >= MIN_JUZ && juz <= MAX_JUZ) {
        full.add(juz);
      }
    }
  }

  return { full: [...full], partialJuz: [...partial].sort((a, b) => a - b) };
}

/** Next selectable juz above/below `from`, skipping excluded. */
export function stepJuzSkippingExcluded(
  from: number,
  direction: 1 | -1,
  min: number,
  max: number,
  excluded: ReadonlyArray<number> = [],
): number | null {
  const blocked = new Set(excluded);
  let next = from + direction;
  while (next >= min && next <= max) {
    if (!blocked.has(next)) return next;
    next += direction;
  }
  return null;
}

export function snapJuzOffExcluded(
  value: number,
  min: number,
  max: number,
  excluded: ReadonlyArray<number> = [],
): number {
  const blocked = new Set(excluded);
  const clamped = Math.min(max, Math.max(min, Math.round(value)));
  if (!blocked.has(clamped)) return clamped;
  const up = stepJuzSkippingExcluded(clamped, 1, min, max, excluded);
  if (up != null) return up;
  const down = stepJuzSkippingExcluded(clamped, -1, min, max, excluded);
  if (down != null) return down;
  return clamped;
}

/** True when [start, end] intersects any excluded juz. */
export function juzRangeIncludesExcluded(
  startJuz: number,
  endJuz: number,
  excluded: ReadonlyArray<number>,
): boolean {
  if (excluded.length === 0) return false;
  const start = clampJuz(startJuz);
  const end = clampJuz(endJuz);
  const blocked = new Set(excluded);
  for (let j = start; j <= end; j += 1) {
    if (blocked.has(j)) return true;
  }
  return false;
}

export function isValidCompletionType(
  value: CompletionType | null,
): value is CompletionType {
  return value === "full" || value === "partial" || value === "both";
}

export { isValidStartTime, isValidTimeSpent };
