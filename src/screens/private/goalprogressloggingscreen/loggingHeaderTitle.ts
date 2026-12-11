/**
 * Screen title for the goal logging header — taken from the backend frame's
 * `title` (prayer / Quran / fasting / sadaqah). The app only formats it:
 * uppercase, and a two-line split for long titles so the header keeps its
 * full font size instead of shrinking one long line.
 */

/**
 * Longest title kept on one header line (e.g. "KAFFARAH (FASTS & OATHS)",
 * "QURAN RECITATION (SURAH)"). The single line still shrinks to fit if needed.
 */
const SINGLE_LINE_MAX_CHARS = 24;

/** True when a break before `words[i]` would land inside "( … )". */
function isInsideParens(words: string[], i: number): boolean {
  const before = words.slice(0, i).join(" ");
  return (before.match(/\(/g)?.length ?? 0) > (before.match(/\)/g)?.length ?? 0);
}

export type LoggingHeaderTitle = { title: string; secondTitle?: string };

export function splitLoggingHeaderTitle(
  rawTitle: string | null | undefined,
): LoggingHeaderTitle {
  const title = (rawTitle ?? "").replace(/\s+/g, " ").trim().toUpperCase();
  if (!title) return { title: "" };

  // "QURAN RECITATION BY SURAH" → "QURAN RECITATION" / "BY SURAH".
  const byIndex = title.indexOf(" BY ");
  if (byIndex > 0) {
    return {
      title: title.slice(0, byIndex),
      secondTitle: title.slice(byIndex + 1),
    };
  }

  if (title.length <= SINGLE_LINE_MAX_CHARS) return { title };

  // Break at the word boundary that keeps the longer line shortest.
  const words = title.split(" ");
  let best: LoggingHeaderTitle = { title };
  let bestLongest = Infinity;
  for (let i = 1; i < words.length; i++) {
    if (isInsideParens(words, i)) continue;
    const first = words.slice(0, i).join(" ");
    const second = words.slice(i).join(" ");
    const longest = Math.max(first.length, second.length);
    // `<=`: on a tie keep the longer first line ("THE FAST OF PROPHET" / "DAWOOD (AS)").
    if (longest <= bestLongest) {
      bestLongest = longest;
      best = { title: first, secondTitle: second };
    }
  }
  return best;
}
