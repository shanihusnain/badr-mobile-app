/**
 * Shared bar-chart Y-axis scale, from the Figma "Y-axis Variations" spec
 * (Quran Listening, 3M & 6M frames). The scale is picked from the largest
 * value the chart must fit — normally the max goal per bar (completed +
 * incomplete), or logged progress if it went past the goal.
 *
 *   max ≤ 4   → 0, 1, 2, 3, 4
 *   max ≤ 8   → 0, 2, 4, 6, 8
 *   max ≤ 10  → 0, 5, 10
 *   max ≤ 12  → 0, 4, 8, 12
 *   max ≤ 15  → 0, 5, 10, 15
 *   max ≤ 20  → 0, 10, 20
 *   max ≤ 30  → 0, 10, 20, 30
 *   above 30  → steps of 10 up to 50, then a wider round step (≤ 5 gaps)
 */
const Y_AXIS_TIERS: ReadonlyArray<{ max: number; step: number }> = [
  { max: 4, step: 1 },
  { max: 8, step: 2 },
  { max: 10, step: 5 },
  { max: 12, step: 4 },
  { max: 15, step: 5 },
  { max: 20, step: 10 },
  { max: 30, step: 10 },
];

const MAX_GAPS_ABOVE_TIERS = 5;

function niceStepAbove(value: number): number {
  let magnitude = 10;
  for (;;) {
    for (const multiplier of [1, 2, 2.5, 5]) {
      const step = magnitude * multiplier;
      if (Math.ceil(value / step) <= MAX_GAPS_ABOVE_TIERS) return step;
    }
    magnitude *= 10;
  }
}

export type ChartYAxis = {
  yMax: number;
  /** Ascending: 0 … yMax. */
  yTicks: number[];
};

/**
 * @param values every value the bars (and any goal line) must fit; null,
 *   NaN and negatives are ignored. With nothing to show, uses the 0–4 scale.
 */
export function buildChartYAxis(
  values: ReadonlyArray<number | null | undefined>,
): ChartYAxis {
  const maxValue = values.reduce<number>(
    (max, value) =>
      typeof value === "number" && Number.isFinite(value) && value > max
        ? value
        : max,
    0,
  );

  const tier = Y_AXIS_TIERS.find(({ max }) => maxValue <= max);
  const step = tier?.step ?? niceStepAbove(maxValue);
  const yMax = tier?.max ?? Math.ceil(maxValue / step) * step;

  const yTicks = Array.from(
    { length: Math.round(yMax / step) + 1 },
    (_, index) => index * step,
  );
  return { yMax, yTicks };
}
