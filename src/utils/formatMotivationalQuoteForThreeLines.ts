/**
 * Week-1 footer always targets 3 display lines at a fixed 13pt. Breaks are
 * chosen so the longest line (by rendered width) is as short as possible (each line must fit the narrow quote
 * column without wrapping, or the fixed 3-line box clips the end), preferring
 * clause punctuation and natural joins over raw word counts.
 * e.g. "No progress in Week 1." / "Istikhara is for all" / "decisions, big or small."
 */

/**
 * SF Pro Text Regular advance widths (1/1000 em), from assets/fonts. Lines are
 * balanced by rendered width, not character count — "m"/"w" are ~3× "i"/"l",
 * so a char-balanced split can still overflow the narrow week-1 column.
 */
const SF_PRO_REGULAR_ADVANCE: Record<string, number> = {
  " ": 282,
  "!": 311,
  '"': 437,
  "#": 633,
  $: 648,
  "%": 786,
  "&": 711,
  "'": 253,
  "(": 382,
  ")": 382,
  "*": 504,
  "+": 648,
  ",": 297,
  "-": 472,
  ".": 297,
  "/": 333,
  "0": 630,
  "1": 466,
  "2": 604,
  "3": 627,
  "4": 644,
  "5": 619,
  "6": 637,
  "7": 570,
  "8": 639,
  "9": 637,
  ":": 297,
  ";": 297,
  "?": 513,
  "@": 918,
  A: 674,
  B: 657,
  C: 716,
  D: 726,
  E: 596,
  F: 572,
  G: 747,
  H: 742,
  I: 268,
  J: 538,
  K: 659,
  L: 568,
  M: 874,
  N: 742,
  O: 771,
  P: 635,
  Q: 771,
  R: 653,
  S: 637,
  T: 634,
  U: 744,
  V: 674,
  W: 968,
  X: 679,
  Y: 656,
  Z: 662,
  a: 552,
  b: 614,
  c: 560,
  d: 614,
  e: 571,
  f: 362,
  g: 609,
  h: 594,
  i: 246,
  j: 246,
  k: 543,
  l: 252,
  m: 870,
  n: 583,
  o: 591,
  p: 609,
  q: 609,
  r: 381,
  s: 523,
  t: 363,
  u: 584,
  v: 542,
  w: 774,
  x: 525,
  y: 543,
  z: 539,
  "’": 295,
  "‘": 295,
  "“": 495,
  "”": 495,
  "—": 1000,
  "–": 500,
  "…": 802,
};
const DEFAULT_ADVANCE = 600;
/** Average lowercase advance — keeps widths in "character" units for scoring. */
const AVG_ADVANCE = 560;

function lineWidth(line: string): number {
  let total = 0;
  for (const ch of line) total += SF_PRO_REGULAR_ADVANCE[ch] ?? DEFAULT_ADVANCE;
  return total / AVG_ADVANCE;
}

const BREAK_AFTER_STRONG = /[.;:!?—–]$/;
const BREAK_AFTER_COMMA = /,$/;
const BREAK_BEFORE = new Set(["and", "to", "with", "for", "that", "but", "so"]);
// Never leave these dangling at the end of a line.
const WEAK_LINE_END = new Set([
  "a",
  "an",
  "the",
  "of",
  "in",
  "is",
  "to",
  "and",
  "your",
  "my",
  "you",
  "by",
  "at",
  "on",
  "for",
  "with",
  "be",
]);

/** Split on spaces, plus after em/en dashes that are glued to the next word. */
function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((word) => word.split(/(?<=[—–])(?=\S)/));
}

function joinTokens(tokens: string[]): string {
  return tokens.reduce(
    (acc, token, i) =>
      i === 0
        ? token
        : /[—–]$/.test(tokens[i - 1])
          ? acc + token
          : `${acc} ${token}`,
    "",
  );
}

function breakCost(tokens: string[], breakAt: number): number {
  const prev = tokens[breakAt - 1];
  const next = tokens[breakAt];
  let cost = 0;
  if (BREAK_AFTER_STRONG.test(prev)) cost -= 5;
  else if (BREAK_AFTER_COMMA.test(prev)) cost -= 4;
  else if (BREAK_BEFORE.has(next.toLowerCase())) cost -= 2;
  if (WEAK_LINE_END.has(prev.toLowerCase().replace(/[^\p{L}]/gu, ""))) {
    cost += 6;
  }
  return cost;
}

function splitAt(tokens: string[], i: number, j: number): string[] {
  return [
    joinTokens(tokens.slice(0, i)),
    joinTokens(tokens.slice(i, j)),
    joinTokens(tokens.slice(j)),
  ];
}

/** Preferred split: narrowest longest line, punctuation as a tie-breaker. */
function splitIntoThreeLines(tokens: string[]): string[] {
  const n = tokens.length;
  let best: [number, number] = [1, 2];
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 1; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const lengths = splitAt(tokens, i, j).map(lineWidth);
      const longest = Math.max(...lengths);
      const shortest = Math.min(...lengths);
      // Width dominates: one avg character (~6pt at 13pt) of extra longest
      // line outweighs any punctuation bonus, so a split that fits the narrow
      // week-1 column always beats a "nicer" one that overflows.
      const score =
        longest * 12 +
        (longest - shortest) * 0.25 +
        breakCost(tokens, i) +
        breakCost(tokens, j);
      if (score < bestScore) {
        bestScore = score;
        best = [i, j];
      }
    }
  }

  return splitAt(tokens, best[0], best[1]);
}

/** Split whose longest rendered line (pt, incl. tracking) is the narrowest. */
function narrowestThreeLineSplit(
  tokens: string[],
  widthPt: (line: string) => number,
): string[] {
  const n = tokens.length;
  let best: [number, number] = [1, 2];
  let bestLongest = Number.POSITIVE_INFINITY;
  for (let i = 1; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const longest = Math.max(...splitAt(tokens, i, j).map(widthPt));
      if (longest < bestLongest) {
        bestLongest = longest;
        best = [i, j];
      }
    }
  }
  return splitAt(tokens, best[0], best[1]);
}

export type FittedThreeLineQuote = {
  /** Quote with "\n" breaks (or unbroken if nothing fits). */
  text: string;
  /** letterSpacing to render with (pt). Base unless tightening was needed. */
  letterSpacing: number;
};

export const QUOTE_BASE_LETTER_SPACING = -0.1;
/**
 * Tightest tracking allowed. Scanned against every sheet message: all fit at
 * 13pt (3 lines week 1, 2 lines weeks 2–4) on ≥360pt phones; the worst case
 * (a 91-char Kaffarah line, 360pt phone, 8pt card padding) needs −1.3. Most
 * copy keeps the base −0.1; tightening is per message, only as far as needed.
 */
export const QUOTE_MIN_LETTER_SPACING = -1.3;
const LETTER_SPACING_STEP = 0.1;
/** Glyph model omits kerning (overestimates slightly); keep a small margin. */
const FIT_SAFETY_PT = 0.5;

/**
 * Week-1 footer: exactly 3 lines at a fixed font size, nothing cut, no
 * ellipsis, layout unchanged. Uses the preferred balanced split; if a line is
 * wider than the measured column (`maxLineWidth`, pt), switches to the
 * narrowest split and tightens letterSpacing in 0.1pt steps — only as far as
 * that message needs — down to QUOTE_MIN_LETTER_SPACING.
 * Without a width yet (first layout), returns the preferred split at base.
 */
export function fitMotivationalQuoteToThreeLines(
  quote: string,
  maxLineWidth?: number | null,
  fontSize = 13,
): FittedThreeLineQuote {
  const base = QUOTE_BASE_LETTER_SPACING;
  const trimmed = quote.trim();
  if (!trimmed) return { text: trimmed, letterSpacing: base };

  const tokens = tokenize(trimmed);
  if (tokens.length < 3) {
    return { text: joinTokens(tokens), letterSpacing: base };
  }

  const preferred = splitIntoThreeLines(tokens);
  if (maxLineWidth == null || maxLineWidth <= 0) {
    return { text: preferred.join("\n"), letterSpacing: base };
  }

  const limit = maxLineWidth - FIT_SAFETY_PT;
  const toPt = (AVG_ADVANCE / 1000) * fontSize;
  const widthAt = (spacing: number) => (line: string) =>
    lineWidth(line) * toPt + spacing * [...line].length;
  const fits = (lines: string[], spacing: number) =>
    Math.max(...lines.map(widthAt(spacing))) <= limit;

  if (fits(preferred, base)) {
    return { text: preferred.join("\n"), letterSpacing: base };
  }

  const steps = Math.round(
    (base - QUOTE_MIN_LETTER_SPACING) / LETTER_SPACING_STEP,
  );
  for (let k = 0; k <= steps; k++) {
    const spacing = Math.round((base - k * LETTER_SPACING_STEP) * 10) / 10;
    const lines = narrowestThreeLineSplit(tokens, widthAt(spacing));
    if (fits(lines, spacing)) {
      return { text: lines.join("\n"), letterSpacing: spacing };
    }
  }

  // Narrower than any supported phone: let it wrap naturally at the tightest
  // tracking; the fixed 3-line box clips the rest (no ellipsis).
  return { text: trimmed, letterSpacing: QUOTE_MIN_LETTER_SPACING };
}

/**
 * Lines a renderer produces wrapping `text` at `maxWidth` (pt): greedy, breaks
 * at spaces and after em/en dashes — how iOS/Android lay out a plain Text.
 */
function wrappedLineCount(
  text: string,
  maxWidth: number,
  widthPt: (line: string) => number,
): number {
  const tokens = tokenize(text);
  let lines = 0;
  let current: string[] = [];
  for (const token of tokens) {
    const candidate = [...current, token];
    if (current.length === 0 || widthPt(joinTokens(candidate)) <= maxWidth) {
      current = candidate;
    } else {
      lines += 1;
      current = [token];
    }
  }
  return lines + (current.length > 0 ? 1 : 0);
}

/**
 * Weeks 2–4 footer: quote wraps naturally on its own row in exactly
 * `maxLines` lines. Returns the letterSpacing to render with — base unless the
 * copy needs tightening (0.1pt steps) to fit; text and font are unchanged.
 */
export function fitMotivationalQuoteLetterSpacing(
  quote: string,
  maxWidth: number | null | undefined,
  maxLines: number,
  fontSize = 13,
): number {
  const base = QUOTE_BASE_LETTER_SPACING;
  const trimmed = quote.trim();
  if (!trimmed || maxWidth == null || maxWidth <= 0) return base;
  const limit = maxWidth - FIT_SAFETY_PT;
  const toPt = (AVG_ADVANCE / 1000) * fontSize;
  const steps = Math.round(
    (base - QUOTE_MIN_LETTER_SPACING) / LETTER_SPACING_STEP,
  );
  for (let k = 0; k <= steps; k++) {
    const spacing = Math.round((base - k * LETTER_SPACING_STEP) * 10) / 10;
    const widthPt = (line: string) =>
      lineWidth(line) * toPt + spacing * [...line].length;
    if (wrappedLineCount(trimmed, limit, widthPt) <= maxLines) return spacing;
  }
  return QUOTE_MIN_LETTER_SPACING;
}

/** Text-only form of fitMotivationalQuoteToThreeLines (base tracking). */
export function formatMotivationalQuoteForThreeLines(quote: string): string {
  return fitMotivationalQuoteToThreeLines(quote).text;
}
