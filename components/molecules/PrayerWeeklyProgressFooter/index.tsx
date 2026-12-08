import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { AimIcon, LighteningIcon } from "@/assets/icons";
import { width } from "@/src/screens/private/more/style";
import { formatMotivationalQuoteForThreeLines } from "@/src/utils/formatMotivationalQuoteForThreeLines";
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
  // Week 1: force 3 natural lines so short/medium quotes don't collapse to 2.
  const resolvedQuote =
    isWeekOneLayout && rawQuote !== "---"
      ? formatMotivationalQuoteForThreeLines(rawQuote)
      : rawQuote;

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
    <View style={styles.streakBadge}>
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
      <View style={styles.footerSectionWeekOne}>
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
                style={styles.quoteText}
                numberOfLines={WEEK_ONE_QUOTE_LINE_COUNT}
                // Android ignores `minimumFontScale` (iOS-only) and shrinks down
                // to its 4dp floor when a line overflows the narrow column, so
                // only allow fit-scaling on iOS.
                adjustsFontSizeToFit={Platform.OS === "ios"}
                minimumFontScale={0.85}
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
            <Ionicons
              name={vsLastWeekImproved ? "caret-up" : "caret-down"}
              size={ms(13)}
              color={
                vsLastWeekImproved ? Colors.light.green : Colors.light.grey
              }
            />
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
        <View style={styles.quoteTextWrapFull}>
          <Text
            style={styles.quoteText}
            numberOfLines={LATER_WEEK_QUOTE_LINE_COUNT}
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
    gap: ms(20),
    minWidth: 0,
    // Grow up to the card width so long quotes can wrap; short clusters stay
    // content-sized and centered (equal side gaps).
    maxWidth: "100%",
    alignSelf: "center",
  },
  footerRowWeekOneCompact: {
    gap: ms(28),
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
    gap: ms(6),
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
    fontSize: ms(13),
    lineHeight: QUOTE_LINE_HEIGHT,
    letterSpacing: -0.1,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
    flexShrink: 1,
  },
});
