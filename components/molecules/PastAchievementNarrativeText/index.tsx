/**
 * PastAchievementNarrativeText — renders a backend narrative string with the
 * Figma emphasis: numbers, percentages, durations, date ranges and period
 * codes (3M / 6M) in bold, the rest regular, same colour.
 *
 * e.g. "In the month of **Sep 6 – Oct 3**, you completed **2** fasts —
 *       achieving **67%** of your **3**-fast goal."
 */
import React, { useMemo } from "react";
import { StyleSheet, Text, type StyleProp, type TextStyle } from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { ms } from "@/src/utils/responsive";

const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)[a-z]*\\.?";
const DASH = "\\s*[–—-]\\s*";

// Order matters: longest/most specific tokens first.
const EMPHASIS_PATTERN = new RegExp(
  [
    // Group 1 — left plain: slash phrases like "24/7".
    "(\\d+/\\d+)",
    // Date ranges: "Sep 6 – Oct 3", "Nov 19 — Dec 16", "Nov 1 — 28", "Dec 4"
    `${MONTH}\\s\\d{1,2}(?:${DASH}(?:${MONTH}\\s)?\\d{1,2})?(?:,\\s\\d{2,4})?`,
    // Durations: "94h 51m", "14h", "45m"
    "\\d+h(?:\\s\\d+m)?",
    "\\d+m\\b",
    // Money: "$40", "£1,200.50" — the symbol is bold with its amount.
    "[$€£¥₹]\\d+(?:[.,]\\d+)*",
    // Percentages: "89%", "12.5%"
    "\\d+(?:\\.\\d+)?%",
    // Period codes: "3M", "6M"
    "\\b\\d+M\\b",
    // Plain numbers: "2", "3" (in "3-fast")
    "\\d+(?:\\.\\d+)?",
  ].join("|"),
  "g",
);

type Segment = { text: string; bold: boolean };

export function splitNarrativeEmphasis(narrative: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;
  for (const match of narrative.matchAll(EMPHASIS_PATTERN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      segments.push({ text: narrative.slice(lastIndex, index), bold: false });
    }
    segments.push({ text: match[0], bold: match[1] === undefined });
    lastIndex = index + match[0].length;
  }
  if (lastIndex < narrative.length) {
    segments.push({ text: narrative.slice(lastIndex), bold: false });
  }
  return segments;
}

type Props = {
  /** Nothing renders when the backend sends no sentence. */
  narrative: string | null | undefined;
  style?: StyleProp<TextStyle>;
};

export function PastAchievementNarrativeText({ narrative, style }: Props) {
  const text = narrative?.trim() ?? "";
  const segments = useMemo(() => splitNarrativeEmphasis(text), [text]);
  if (!text) return null;
  return (
    <Text style={[styles.text, style]}>
      {segments.map((segment, index) =>
        segment.bold ? (
          <Text key={index} style={styles.bold}>
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}

/**
 * Figma narrative style — #D5D8DB ≈ dullWhite, 14 / 20, left aligned.
 *
 * Spacing (Figma: 16 above, 16 below on every goal): each card stacks with
 * `gap: 12`, so the sentence adds 4 above; the block after it (GOAL row, filter
 * chips) always brings its own 2, so the sentence adds 2 below.
 */
export const PAST_ACHIEVEMENT_NARRATIVE_TEXT_STYLE: TextStyle = {
  color: Colors.light.dullWhite,
  fontSize: ms(14),
  lineHeight: ms(20),
  fontFamily: fonts.primary.regular,
  fontWeight: "400",
  textAlign: "left",
  letterSpacing: 0,
  marginTop: ms(4),
  marginBottom: ms(2),
};

/** Emphasis is weight only — same colour as the body text. */
export const PAST_ACHIEVEMENT_NARRATIVE_BOLD_STYLE: TextStyle = {
  color: Colors.light.dullWhite,
  fontFamily: fonts.primary.bold,
  fontWeight: "700",
};

const styles = StyleSheet.create({
  text: PAST_ACHIEVEMENT_NARRATIVE_TEXT_STYLE,
  bold: PAST_ACHIEVEMENT_NARRATIVE_BOLD_STYLE,
});

export default PastAchievementNarrativeText;
