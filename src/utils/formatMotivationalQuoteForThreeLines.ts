/**
 * Week-1 footer always targets 3 display lines. Breaks are chosen so the
 * longest line is as short as possible (each line must fit the narrow quote
 * column without wrapping, or the fixed 3-line box clips the end), preferring
 * clause punctuation and natural joins over raw word counts.
 * e.g. "No progress in Week 1." / "Istikhara is for all" / "decisions, big or small."
 */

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
      i === 0 ? token : /[—–]$/.test(tokens[i - 1]) ? acc + token : `${acc} ${token}`,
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

function splitIntoThreeLines(tokens: string[]): string[] {
  const n = tokens.length;
  let best: [number, number] = [1, 2];
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 1; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const lines = [
        joinTokens(tokens.slice(0, i)),
        joinTokens(tokens.slice(i, j)),
        joinTokens(tokens.slice(j)),
      ];
      const lengths = lines.map((l) => l.length);
      const longest = Math.max(...lengths);
      const shortest = Math.min(...lengths);
      const score =
        longest * 3 +
        (longest - shortest) * 0.25 +
        breakCost(tokens, i) +
        breakCost(tokens, j);
      if (score < bestScore) {
        bestScore = score;
        best = [i, j];
      }
    }
  }

  const [i, j] = best;
  return [
    joinTokens(tokens.slice(0, i)),
    joinTokens(tokens.slice(i, j)),
    joinTokens(tokens.slice(j)),
  ];
}

/** Display-only: always 3 lines for week-1 footer, with natural join points. */
export function formatMotivationalQuoteForThreeLines(quote: string): string {
  const trimmed = quote.trim();
  if (!trimmed) return trimmed;

  const tokens = tokenize(trimmed);
  if (tokens.length < 3) return joinTokens(tokens);

  return splitIntoThreeLines(tokens).join("\n");
}
