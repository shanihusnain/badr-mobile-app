import React, { useState } from "react";
import { NegativeProgressIcon, PositiveProgressIcon } from "@/assets/icons";
import { View, Text, StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { AimIcon, LighteningIcon } from "@/assets/icons";
import { width } from "@/src/screens/private/more/style";
import {
  fitMotivationalQuoteLetterSpacing,
  fitMotivationalQuoteToThreeLines,
  QUOTE_BASE_LETTER_SPACING,
} from "@/src/utils/formatMotivationalQuoteForThreeLines";
import { ms } from "@/src/utils/responsive";

export type PrayerWeeklyProgressFooterComparisonVariant =
  | "onTime"
  | "prayers"
  | "recitations"
  | "quranRecitations"
  | "quranJuz"
  | "quranMemorizations"
  | "quranHours"
  | "hours"
  | "fasts";

export type PrayerWeeklyProgressFooterProps = {
  loading?: boolean;
  streakDays?: number;
  /** When set, replaces the default "{{count}}-day streak" copy (e.g. week streaks). */
  streakLabelText?: string | null;
  /** `null` / omitted on week 1 — quote sits beside streak. Weeks 2–4 show vs-last-week. */
  vsLastWeek?: number | null;
  /** When set, shown instead of the numeric magnitude (e.g. Quran "2h 0m"). */
  vsLastWeekDisplay?: string | null;
  motivationalQuote?: string;
  defaultMotivationalQuote?: string;
  /** Five-daily uses on-time wording; other prayer goals use prayers wording. */
  comparisonVariant?: PrayerWeeklyProgressFooterComparisonVariant;
  /** Green streak label (five-daily); default is white/medium. */
  streakVariant?: "green" | "default";
  /**
   * Week-1 only: tighter gap beside the streak. Streak + quote stay centered;
   * quote uses remaining width (no artificial maxWidth).
   */
  compactWeekOneQuote?: boolean;
  /**
   * When true, only digits in streak / vs-last-week copy are bold
   * (sadaqah dashboards). Default keeps full streak label semi-bold.
   */
  boldStatDigitsOnly?: boolean;
};

/** Space between the stats row ("prayers this week") and the footer content below. */
export const PRAYER_WEEKLY_STATS_FOOTER_GAP = ms(8);

/**
 * Pull weeks 2–4 stats+footer block up so card height stays close to week 1
 * (comparison row + quote vs inline streak+quote).
 */
export const PRAYER_WEEKLY_LATER_WEEK_MARGIN_TOP_ADJUSTMENT = ms(-6.8);

/**
 * Quote line metrics — week 1 reserves 3 lines; later weeks 2.
 * Fixed heights keep card height stable. Long copy wraps in the available
 * row width (no maxWidth / no font scaling).
 */
const QUOTE_LINE_HEIGHT = ms(16);
/** Exactly 13pt on every phone (spec) — `ms(13)` rounds to 14 on ≥~400pt. */
const QUOTE_FONT_SIZE = 13;
const AIM_ICON_WIDTH = 14;
const QUOTE_ICON_GAP = ms(6);
const WEEK_ONE_ROW_GAP = ms(20);
const WEEK_ONE_ROW_GAP_COMPACT = ms(28);
const WEEK_ONE_QUOTE_LINE_COUNT = 3;
const LATER_WEEK_QUOTE_LINE_COUNT = 2;
const WEEK_ONE_QUOTE_BLOCK_MIN_HEIGHT =
  QUOTE_LINE_HEIGHT * WEEK_ONE_QUOTE_LINE_COUNT;
const LATER_WEEK_QUOTE_BLOCK_MIN_HEIGHT =
  QUOTE_LINE_HEIGHT * LATER_WEEK_QUOTE_LINE_COUNT;

/** Bold digit runs in comparison copy (e.g. "1 fast vs. last week"). */
function renderComparisonLabelWithBoldDigits(
  label: string,
  countStyle: object,
): React.ReactNode {
  const parts = label.split(/(\d+)/);
  if (parts.length <= 1) return label;
  return parts.map((part, index) =>
    /^\d+$/.test(part) ? (
      <Text key={`cmp-digit-${index}`} style={countStyle}>
        {part}
      </Text>
    ) : (
      part
    ),
  );
}

export function PrayerWeeklyProgressFooter({
  loading = false,
  streakDays = 0,
  streakLabelText = null,
  vsLastWeek = null,
  vsLastWeekDisplay = null,
  motivationalQuote = "",
  defaultMotivationalQuote = "",
  comparisonVariant = "prayers",
  streakVariant = "default",
  compactWeekOneQuote = false,
  boldStatDigitsOnly = false,
}: PrayerWeeklyProgressFooterProps) {
  const { t } = useTranslation();
  // Week 1: no comparison → streak + quote side by side.
  // Weeks 2–4: streak + vs last week, quote on its own row below.
  const isWeekOneLayout = loading || vsLastWeek == null;
  const vsLastWeekMagnitude = Math.abs(vsLastWeek ?? 0);
  const vsLastWeekImproved = (vsLastWeek ?? 0) > 0;
  // Equal weeks: five-daily → same on-time; other prayers → same prayers;
  // fasting → match copy; Quran goals → "Same as last week".
  const isSameOnTimeAsLastWeek =
    comparisonVariant === "onTime" &&
    !vsLastWeekDisplay?.trim() &&
    vsLastWeekMagnitude === 0;
  const isSamePrayersAsLastWeek =
    comparisonVariant === "prayers" &&
    !vsLastWeekDisplay?.trim() &&
    vsLastWeekMagnitude === 0;
  const isFastsMatchLastWeek =
    comparisonVariant === "fasts" &&
    vsLastWeekMagnitude === 0 &&
    (!vsLastWeekDisplay?.trim() ||
      /\bmatch(?:es)?\s+last\s+week\b/i.test(vsLastWeekDisplay.trim()));
  const isQuranSameAsLastWeek =
    (comparisonVariant === "quranHours" ||
      comparisonVariant === "quranRecitations" ||
      comparisonVariant === "quranJuz" ||
      comparisonVariant === "quranMemorizations" ||
      comparisonVariant === "recitations") &&
    vsLastWeekMagnitude === 0;
  const comparisonCountLabel = isSameOnTimeAsLastWeek
    ? t("homeScreen.weeklyProgress_sameAsLastWeek")
    : isSamePrayersAsLastWeek
      ? t("homeScreen.weeklyProgress_samePrayersAsLastWeek")
      : isFastsMatchLastWeek
        ? t("homeScreen.weeklyProgress_fastsMatchLastWeek")
        : isQuranSameAsLastWeek
          ? t("homeScreen.weeklyProgress_quranSameAsLastWeek")
          : vsLastWeekDisplay?.trim() || String(vsLastWeekMagnitude);
  // Standalone / complete API copy — do not append another "vs. last week"
  // (avoids "1 fast vs. last week fasts vs. last week").
  const omitComparisonSuffix =
    isSameOnTimeAsLastWeek ||
    isSamePrayersAsLastWeek ||
    isFastsMatchLastWeek ||
    isQuranSameAsLastWeek ||
    /^same\b/i.test(comparisonCountLabel) ||
    /\bmatch(?:es)?\s+last\s+week\b/i.test(comparisonCountLabel) ||
    /\bvs\.?\s+last\s+week\b/i.test(comparisonCountLabel);

  const rawQuote = loading
    ? "---"
    : (motivationalQuote ?? defaultMotivationalQuote);
  // Week-1 quote column = row width − streak − gap − aim icon − icon gap.
  // Both widths are layout-only (not text-dependent), so they settle once.
  const [weekOneRowWidth, setWeekOneRowWidth] = useState<number | null>(null);
  const [streakWidth, setStreakWidth] = useState<number | null>(null);
  const weekOneQuoteColumnWidth =
    weekOneRowWidth != null && streakWidth != null
      ? weekOneRowWidth -
        streakWidth -
        (compactWeekOneQuote ? WEEK_ONE_ROW_GAP_COMPACT : WEEK_ONE_ROW_GAP) -
        AIM_ICON_WIDTH -
        QUOTE_ICON_GAP
      : null;
  // Week 1: always exactly 3 lines at 13pt; tracking tightens only for copy
  // that would otherwise not fit the column (see fitMotivationalQuoteToThreeLines).
  const weekOneQuote =
    isWeekOneLayout && rawQuote !== "---"
      ? fitMotivationalQuoteToThreeLines(
          rawQuote,
          weekOneQuoteColumnWidth,
          QUOTE_FONT_SIZE,
        )
      : { text: rawQuote, letterSpacing: QUOTE_BASE_LETTER_SPACING };
  const resolvedQuote = weekOneQuote.text;
  // Weeks 2–4: quote row width (flex: 1). Keep the widest seen so a
  // content-sized parent can't make the fit oscillate.
  const [laterWeekQuoteWidth, setLaterWeekQuoteWidth] = useState<number | null>(
    null,
  );
  const laterWeekLetterSpacing = isWeekOneLayout
    ? QUOTE_BASE_LETTER_SPACING
    : fitMotivationalQuoteLetterSpacing(
        rawQuote,
        laterWeekQuoteWidth,
        LATER_WEEK_QUOTE_LINE_COUNT,
        QUOTE_FONT_SIZE,
      );

  const comparisonSuffixKey =
    comparisonVariant === "onTime"
      ? "homeScreen.weeklyProgress_vsLastWeek"
      : comparisonVariant === "quranJuz"
        ? "homeScreen.weeklyProgress_quranJuzVsLastWeek"
        : comparisonVariant === "quranRecitations"
          ? "homeScreen.weeklyProgress_quranRecitationsVsLastWeek"
          : comparisonVariant === "quranMemorizations"
            ? "homeScreen.weeklyProgress_quranMemorizationsVsLastWeek"
            : comparisonVariant === "recitations"
              ? "homeScreen.weeklyProgress_recitationsVsLastWeek"
              : comparisonVariant === "hours" ||
                  comparisonVariant === "quranHours"
                ? "homeScreen.weeklyProgress_hoursVsLastWeek"
                : comparisonVariant === "fasts"
                  ? "homeScreen.weeklyProgress_fastsVsLastWeek"
                  : "homeScreen.weeklyProgress_prayersVsLastWeek";
  const comparisonSuffix = t(comparisonSuffixKey, {
    count: vsLastWeekMagnitude,
  });

  const streakBaseStyle = [
    styles.streakText,
    streakVariant === "green" && styles.streakTextGreen,
    boldStatDigitsOnly && styles.streakTextRegular,
  ];
  const streakCountStyle = [
    styles.streakText,
    streakVariant === "green" && styles.streakTextGreen,
    styles.streakCountBold,
  ];

  const streakLabel = (
    <View
      style={styles.streakBadge}
      onLayout={
        isWeekOneLayout
          ? (e) => setStreakWidth(Math.round(e.nativeEvent.layout.width))
          : undefined
      }
    >
      <LighteningIcon />
      <Text style={streakBaseStyle}>
        {loading ? (
          "---"
        ) : streakLabelText?.trim() ? (
          boldStatDigitsOnly ? (
            renderComparisonLabelWithBoldDigits(
              streakLabelText.trim(),
              streakCountStyle,
            )
          ) : (
            streakLabelText.trim()
          )
        ) : boldStatDigitsOnly ? (
          <>
            <Text style={streakCountStyle}>{streakDays}</Text>
            {t("homeScreen.weeklyProgress_dayStreakLabel")}
          </>
        ) : (
          t("homeScreen.weeklyProgress_dayStreak", { count: streakDays })
        )}
      </Text>
    </View>
  );

  if (isWeekOneLayout) {
    return (
      <View
        style={styles.footerSectionWeekOne}
        onLayout={(e) => {
          // Keep the widest width seen: a content-sized parent shrinking with
          // the text must not flip the line-break choice back (flicker loop).
          const next = Math.round(e.nativeEvent.layout.width);
          setWeekOneRowWidth((prev) =>
            prev != null && prev >= next ? prev : next,
          );
        }}
      >
        <View
          style={[
            styles.footerRowWeekOne,
            compactWeekOneQuote && styles.footerRowWeekOneCompact,
          ]}
        >
          {streakLabel}
          <View style={styles.quoteBlockInline}>
            <AimIcon />
            <View style={styles.quoteTextWrapInline}>
              <Text
                style={[
                  styles.quoteText,
                  { letterSpacing: weekOneQuote.letterSpacing },
                ]}
                // Fixed 13pt, no fit-scaling, no numberOfLines (it adds an
                // ellipsis). Line breaks + tracking are chosen so the text
                // fits the fixed 3-line box on every ≥360pt phone.
              >
                {resolvedQuote}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.footerSectionLaterWeeks}>
      <View style={styles.footerRowLaterWeeks}>
        {streakLabel}
        <View style={styles.comparisonBadge}>
          {vsLastWeekMagnitude > 0 ? (
            vsLastWeekImproved ? (
              <PositiveProgressIcon />
            ) : (
              <NegativeProgressIcon />
            )
          ) : (
            <View style={styles.comparisonNeutralDot} />
          )}
          <Text
            style={styles.comparisonText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {boldStatDigitsOnly || omitComparisonSuffix ? (
              renderComparisonLabelWithBoldDigits(
                omitComparisonSuffix
                  ? comparisonCountLabel
                  : `${comparisonCountLabel} ${comparisonSuffix}`,
                styles.comparisonCount,
              )
            ) : (
              <>
                <Text style={styles.comparisonCount}>
                  {comparisonCountLabel}
                </Text>
                {` ${t(comparisonSuffixKey, { count: vsLastWeekMagnitude })}`}
              </>
            )}
          </Text>
        </View>
      </View>

      <View style={styles.quoteBlockFull}>
        <AimIcon />
        <View
          style={styles.quoteTextWrapFull}
          onLayout={(e) => {
            const next = Math.round(e.nativeEvent.layout.width);
            setLaterWeekQuoteWidth((prev) =>
              prev != null && prev >= next ? prev : next,
            );
          }}
        >
          <Text
            style={[
              styles.quoteText,
              { letterSpacing: laterWeekLetterSpacing },
            ]}
            // No numberOfLines (it adds an ellipsis): tracking is chosen so the
            // copy fits the fixed 2-line box.
          >
            {resolvedQuote}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footerSectionWeekOne: {
    width: "100%",
    paddingTop: PRAYER_WEEKLY_STATS_FOOTER_GAP,
    // Full-width track; row content centered → equal left/right empty space.
    alignItems: "center",
    // paddingHorizontal: 20,
    alignSelf: "center",
  },
  footerSectionLaterWeeks: {
    width: "100%",
    paddingTop: PRAYER_WEEKLY_STATS_FOOTER_GAP,
    gap: ms(6),
  },
  footerRowWeekOne: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "center",
    gap: WEEK_ONE_ROW_GAP,
    minWidth: 0,
    // Grow up to the card width so long quotes can wrap; short clusters stay
    // content-sized and centered (equal side gaps).
    maxWidth: "100%",
    alignSelf: "center",
  },
  footerRowWeekOneCompact: {
    gap: WEEK_ONE_ROW_GAP_COMPACT,
  },
  footerRowLaterWeeks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-start",
    flexWrap: "nowrap",
    gap: ms(7),
    width: "100%",
    minWidth: 0,
    alignSelf: "center",
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    flexShrink: 0,
  },
  streakText: {
    color: Colors.light.white,
    fontSize: ms(13),
    fontWeight: "600",
    fontFamily: fonts.primary.semiBold,
  },
  streakTextRegular: {
    fontWeight: "400",
    fontFamily: fonts.primary.regular,
  },
  streakCountBold: {
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
  },
  streakTextGreen: {
    color: Colors.light.green,
    fontSize: ms(12),
    fontWeight: "600",
    fontFamily: undefined,
    lineHeight: ms(16),
  },
  comparisonBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    flexShrink: 1,
    minWidth: 0,
    marginLeft: ms(12),
  },
  /** Flat / same-as-last-week indicator (replaces caret-up / caret-down). */
  comparisonNeutralDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: Colors.light.grey,
  },
  comparisonText: {
    color: Colors.light.white,
    fontSize: ms(13),
    fontWeight: "400",
    fontFamily: fonts.primary.regular,
    lineHeight: ms(16),
    letterSpacing: 0.1,
    flexShrink: 1,
  },
  comparisonCount: {
    color: Colors.light.white,
    fontSize: ms(13),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
    lineHeight: ms(16),
    letterSpacing: 0.1,
  },
  quoteBlockInline: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: QUOTE_ICON_GAP,
    flexShrink: 1,
    minWidth: 0,
  },
  quoteTextWrapInline: {
    flexShrink: 1,
    minWidth: 0,
    // Fixed 3-line box — card height does not grow for long quotes.
    height: WEEK_ONE_QUOTE_BLOCK_MIN_HEIGHT,
    minHeight: WEEK_ONE_QUOTE_BLOCK_MIN_HEIGHT,
    maxHeight: WEEK_ONE_QUOTE_BLOCK_MIN_HEIGHT,
    justifyContent: "flex-start",
    overflow: "hidden",
  },
  quoteBlockFull: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    width: "100%",
    minWidth: 0,
    paddingLeft: 7,
    paddingRight: 4,
  },
  quoteTextWrapFull: {
    flex: 1,
    minWidth: 0,
    height: LATER_WEEK_QUOTE_BLOCK_MIN_HEIGHT,
    minHeight: LATER_WEEK_QUOTE_BLOCK_MIN_HEIGHT,
    maxHeight: LATER_WEEK_QUOTE_BLOCK_MIN_HEIGHT,
    justifyContent: "flex-start",
    overflow: "hidden",
  },
  quoteText: {
    color: Colors.light.white,
    fontSize: QUOTE_FONT_SIZE,
    lineHeight: QUOTE_LINE_HEIGHT,
    letterSpacing: QUOTE_BASE_LETTER_SPACING,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    flexShrink: 1,
  },
});
