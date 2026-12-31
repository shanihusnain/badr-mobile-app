import { Text, View } from "react-native";
import { MissedZakatFlowCardIcon } from "@/assets/icons/MissedZakatFlowCardIcon";
import {
  hasDurationDetails,
  hasDurationTimeline,
  hasLoggedTime,
  type TodayGoalProgressEntry,
} from "../todayGoalsProgress";
import { styles } from "../styles";
import i18next from "i18next";
import { Colors } from "@/constants/theme";
import { resolveMyDayEntryIcon } from "../resolveMyDayEntryIcon";
import { getDetailedIbadahIcon } from "./DetailedIbadahsProgressCards";
import { goalTypeToGoalId } from "@/src/utils/goalCycleCategoryMap";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import { ms, s } from "@/src/utils/responsive";

type Props = {
  entry: TodayGoalProgressEntry;
};

/** Resolve the translated title for a today goal by its id.
 *  Falls back to the static English title when no key exists. */
function getTodayGoalTitle(id: string, fallback: string): string {
  const key = `homeScreen.todayGoal_${id}` as any;
  const result = i18next.t(key);
  // i18next returns the key itself when not found
  return result === key ? fallback : result;
}

/** Resolve the translated description for a today goal by its id.
 *  Falls back to the static English description when no key exists. */
function getTodayGoalDesc(id: string, fallback: string): string {
  const key = `homeScreen.todayGoalDesc_${id}` as any;
  const result = i18next.t(key);
  // i18next returns the key itself when not found
  return result === key ? fallback : result;
}

function DurationTimeline() {
  return (
    <View style={styles.dayProgressTimeline}>
      <View style={styles.dayProgressTimelineDot} />
      <View style={styles.dayProgressTimelineLine} />
      <View style={styles.dayProgressTimelineDot} />
    </View>
  );
}

/** Goal id used for the green chip glyph (same as categories / ibadah detail). */
function resolveChipGoalId(
  entry: TodayGoalProgressEntry,
): ReturnType<typeof goalTypeToGoalId> {
  return entry.goalType != null
    ? goalTypeToGoalId(
        String(entry.apiCategory ?? entry.category),
        entry.goalType,
      )
    : null;
}

/**
 * Per-goal green chip spacing from Figma (icon slot size, icon size, gap to
 * the time). Goals not listed keep the default chip styles.
 */
/** Figma green chip height; default style = 19 slot + 2×7.5 padding. */
const DAY_PROGRESS_CHIP_HEIGHT = 34;

type ChipLayout = {
  slotWidth: number;
  slotHeight: number;
  iconSize: number;
  gap: number;
  /** Nudge for glyphs drawn off-centre in their own box. */
  iconOffsetX?: number;
  iconOffsetY?: number;
  /** Nudge for the time text (positive = down). */
  timeOffsetY?: number;
};

/** All goals: time sits slightly low in the chip (Figma). */
const DEFAULT_TIME_OFFSET_Y = 1.5;

const CHIP_LAYOUTS: Partial<Record<string, ChipLayout>> = {
  // Figma: icon 21.2×22, 4 between icon and time.
  // getDetailedIbadahIcon draws this glyph at size + 1 → 22.
  "prayer-fiveDailyPrayers": {
    slotWidth: 21.2,
    slotHeight: 22,
    iconSize: 21,
    gap: 4,
  },
  // Figma: icon 13.05×20 (1 above/below in a 22 frame), 9.25 + ~0.3 to time.
  // Glyph fills its square box's height and ~2/3 of its width, so size 20
  // draws ≈13.3×20; the 13.05-wide slot trims the empty sides.
  "prayer-sunnah": {
    slotWidth: 13.05,
    slotHeight: 22,
    iconSize: 20,
    gap: 9.5,
  },
  // Figma: mosque fills its 22×22 frame, 4 to time (the "2"s are the time
  // text box inset). Glyph fills ~90% of its box, so size 24 draws ≈22 tall.
  "prayer-tahiyyatMasjid": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 24,
    gap: 4,
  },
  // Figma: calendar fills its 22×22 frame, 4 to time. Glyph fills ~93% of
  // its box, so size 23.5 draws ≈22.
  "prayer-missed": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 23.5,
    gap: 4,
  },
  // Figma: drop in a 22×22 frame (≈20 tall), 2 to time. Chip glyph is the
  // Ionicons "water" font icon (~87% of its size), so 23 draws ≈20 tall.
  "prayer-tahiyyat": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 23,
    gap: 2,
    // Drop sat low in the chip; nudge up.
    iconOffsetY: -1.5,
  },
  // Figma: heart ≈17.5×17.5 inside a 22×22 frame, 4 to time. Glyph fills
  // ~90% wide / 80% tall of its box, so size 20 draws ≈18×16.
  "prayer-tawbah": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 20,
    gap: 4,
  },
  // Figma: hands ≈19.7×16 centred in a 22×22 frame, 4 to time. The glyph is
  // drawn at size + 2 and sits top-left in its box (91% wide, 74% tall), so
  // 19.6 → ≈19.7×16, nudged right/down to centre it.
  "prayer-istikhara": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 19.6,
    gap: 4,
    iconOffsetX: 1,
    iconOffsetY: 2.75,
  },
  // Figma: sujood figure ≈21×11 centred in a 22×22 frame, 4 to time. Glyph
  // is drawn at round(size × 1.25), full width / ~53% tall, so 16.8 → 21.
  "prayer-shukr": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 16.8,
    gap: 4,
    timeOffsetY: 1.5,
  },
  // Figma: sun + cloud ≈21×18 in a 22×22 frame, 4 to time. Glyph is full
  // width / ~80% tall and centred, so 21.5 draws ≈21.5×17.
  "prayer-duha": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 21.5,
    gap: 4,
  },
  // Figma: moon + clock ≈19×18 centred in a 22×22 frame, 4 to time. Glyph
  // fills ~88% wide / 83% tall (centred), so 21.5 draws ≈19×18.
  "prayer-qiyam": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 21.5,
    gap: 4,
  },
  // Figma: headphones ≈17×17 centred in a 22×22 frame, 4 to time. Glyph
  // fills ~90% of its box (centred), so 19 draws ≈17.
  "quran-listening": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 19,
    gap: 4,
  },
  // Figma (recitation by Surah / Juz / Completion): open Quran ≈20.6×16.5
  // centred in a 22×22 frame, 4 to time. Glyph is drawn at size × 1.12,
  // ~97% wide / 68% tall and sits a bit low, so 19.6 → ≈21.4×15, nudged up.
  ...Object.fromEntries(
    [
      "quran-recitationBySurah-daily",
      "quran-recitationBySurah-weekly",
      "quran-recitationByJuz",
      "quran-recitationByCompletion",
    ].map((goalId) => [
      goalId,
      {
        slotWidth: 22,
        slotHeight: 22,
        iconSize: 19.6,
        gap: 4,
        iconOffsetY: -0.8,
      } satisfies ChipLayout,
    ]),
  ),
  // Figma (memorization by Surah / Juz / Hizb): head + book ≈17×19 in a
  // 22×22 frame, 4 to time. Glyph nearly fills its box, so 19 → ≈18×19.
  ...Object.fromEntries(
    [
      "quran-memorisationBySurah",
      "quran-memorisationByJuz",
      "quran-memorisationByHizb",
    ].map((goalId) => [
      goalId,
      {
        slotWidth: 22,
        slotHeight: 22,
        iconSize: 19,
        gap: 4,
      } satisfies ChipLayout,
    ]),
  ),
  // Figma: reader + Quran ≈21×17 in a 22×22 frame, 4 to time. Glyph is drawn
  // at round(size × 1.2), full width / ~76% tall and sits low, so 17.5 →
  // ≈21×16, nudged up to centre.
  "quran-Tajweed": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 17.5,
    gap: 4,
    iconOffsetY: -1.6,
  },
  // Figma: money bag + ✕ group 21.48×22, 4 to time. Glyph is full height /
  // ~82% wide and sits right in its box, so size 22, nudged left to centre.
  "sadaqah-zakat": {
    slotWidth: 21.48,
    slotHeight: 22,
    iconSize: 22,
    gap: 4,
    iconOffsetX: -2,
  },
  // Figma: three hearts ≈20.3×20 in a 22×22 frame, 4 to time. Glyph fills
  // ~95% wide / 91% tall, a touch low, so 21.5 → ≈20.4×19.5, nudged up.
  "sadaqah-jariyah": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 21.5,
    gap: 4,
    iconOffsetY: -0.5,
  },
  // Figma: hands + heart ≈16.4×19.3 in a 22×22 frame, 4 to time. Glyph fills
  // ~77% wide / 92% tall (centred), so 21 → ≈16×19.
  "sadaqah-volunteering": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 21,
    gap: 4,
  },
  // Figma: hand + hearts ≈20×18 in a 22×22 frame, 4 to time. Glyph sits
  // top-left in its box (~95% wide / 89% tall), so 21 → ≈20×18.7, nudged
  // right/down to centre.
  "sadaqah-kafarah": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 21,
    gap: 4,
    iconOffsetX: 0.5,
    iconOffsetY: 1,
  },
  // Figma: food box ≈16.4×19 in a 22×22 frame, 4 to time. Glyph is full
  // height / ~85% wide (centred), so 19 → ≈16×19.
  "sadaqah-fidya": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 19,
    gap: 4,
  },
  // Figma: "Allah" medallion ≈17.5×17.5 centred in a 22×22 frame, 4 to time.
  // Glyph fills ~91% of its box (centred), so 19.5 → ≈17.7.
  "sadaqah-Lillah": {
    slotWidth: 22,
    slotHeight: 22,
    iconSize: 19.5,
    gap: 4,
  },
  // Fasting goals: only the 4 gap to the time; icon keeps the default
  // 19 slot / 16 size.
  ...Object.fromEntries(
    [
      "fasting-ramadan",
      "fasting-Dawwod",
      "fasting-mondayThursday",
      "fasting-whiteDays",
    ].map((goalId) => [
      goalId,
      {
        slotWidth: 19,
        slotHeight: 19,
        iconSize: 16,
        gap: 4,
      } satisfies ChipLayout,
    ]),
  ),
};

/** Goal-level glyph shown inside the green chip. */
function resolveChipIcon(entry: TodayGoalProgressEntry, size: number) {
  const chipGoalId = resolveChipGoalId(entry);
  if (chipGoalId === "sadaqah-zakat") {
    return (
      <MissedZakatFlowCardIcon
        color={Colors.light.white}
        size={size}
        backdropColor={Colors.light.green}
      />
    );
  }
  return chipGoalId != null
    ? getDetailedIbadahIcon(chipGoalId, Colors.light.white, size)
    : null;
}

type LoadingProps = {
  /** Known entry for this day; omit for a generic placeholder (nothing cached yet). */
  entry?: TodayGoalProgressEntry;
  /** Title for a generic placeholder (e.g. the selected filter label). */
  fallbackTitle?: string;
};

/**
 * Figma "My Day – Loading Cards": same card shell as a loaded entry, the chip
 * shows only the goal glyph (no time), and the body is a centred
 * "Loading Progress" line instead of the description / duration row.
 */
export function TodayGoalProgressLoadingCard({
  entry,
  fallbackTitle,
}: LoadingProps) {
  const title = entry
    ? getTodayGoalTitle(entry.id, entry.goalTitle)
    : (fallbackTitle ?? "");
  return (
    <View
      style={[styles.dayProgressCard, styles.dayProgressCardSwipeChild]}
      accessibilityRole="progressbar"
      accessibilityLabel={i18next.t("homeScreen.myDayLoadingProgress")}
    >
      <View style={styles.dayProgressHeaderRow}>
        <View style={styles.dayProgressTimeBadgeWrapper}>
          <View
            style={[
              styles.dayProgressTimeBadge,
              styles.dayProgressLoadingBadge,
            ]}
          >
            <View style={styles.dayProgressTimeBadgeIconSlot}>
              {entry ? resolveChipIcon(entry, ms(20)) : null}
            </View>
          </View>
        </View>
        {title ? (
          <Text style={styles.dayProgressGoalTitle} numberOfLines={1}>
            {prepareFigmaForcedSmallCapsText(title)}
          </Text>
        ) : null}
      </View>
      <View style={styles.dayProgressLoadingBody}>
        <Text style={styles.dayProgressMutedTime}>
          {i18next.t("homeScreen.myDayLoadingProgress")}
        </Text>
      </View>
    </View>
  );
}

export function TodayGoalProgressCard({ entry }: Props) {
  const showLoggedAt = hasLoggedTime(entry);
  const showDuration = hasDurationDetails(entry);
  const showTimeline = hasDurationTimeline(entry);
  const { duration } = entry;

  const translatedTitle = getTodayGoalTitle(entry.id, entry.goalTitle);
  const translatedDesc = getTodayGoalDesc(entry.id, entry.description);
  // Shared circle before each description (Fajr, Duha, Sunnah, etc.).
  const iconCircleSize = s(28);
  const iconSize = iconCircleSize * 0.62;
  // Row icon differs from the chip glyph (Figma), incl. Missed Zakat.
  const entryIcon = resolveMyDayEntryIcon(entry, Colors.light.white, iconSize);
  const chipLayout = CHIP_LAYOUTS[resolveChipGoalId(entry) ?? ""];
  const chipIbadahIcon = resolveChipIcon(
    entry,
    chipLayout ? ms(chipLayout.iconSize) : ms(16),
  );

  return (
    <View style={[styles.dayProgressCard, styles.dayProgressCardSwipeChild]}>
      <View style={styles.dayProgressHeaderRow}>
        {showLoggedAt ? (
          <View style={styles.dayProgressTimeBadgeWrapper}>
            <View
              style={[
                styles.dayProgressTimeBadge,
                chipLayout && {
                  gap: ms(chipLayout.gap),
                  // Same chip height for every goal (Figma 34).
                  paddingVertical: Math.max(
                    0,
                    (ms(DAY_PROGRESS_CHIP_HEIGHT) -
                      ms(chipLayout.slotHeight)) /
                      2,
                  ),
                },
              ]}
            >
              <View
                style={[
                  styles.dayProgressTimeBadgeIconSlot,
                  chipLayout && {
                    width: ms(chipLayout.slotWidth),
                    height: ms(chipLayout.slotHeight),
                  },
                ]}
              >
                {chipLayout?.iconOffsetX || chipLayout?.iconOffsetY ? (
                  <View
                    style={{
                      transform: [
                        { translateX: ms(chipLayout.iconOffsetX ?? 0) },
                        { translateY: ms(chipLayout.iconOffsetY ?? 0) },
                      ],
                    }}
                  >
                    {chipIbadahIcon}
                  </View>
                ) : (
                  chipIbadahIcon
                )}
              </View>
              <Text
                style={[
                  styles.dayProgressTimeBadgeText,
                  {
                    transform: [
                      {
                        translateY: ms(
                          chipLayout?.timeOffsetY ?? DEFAULT_TIME_OFFSET_Y,
                        ),
                      },
                    ],
                  },
                ]}
                numberOfLines={1}
              >
                {(entry.loggedAt ?? "")
                  .replace(/\s+/g, " ")
                  .trim()
                  .toLocaleLowerCase("en-US")}
              </Text>
            </View>
          </View>
        ) : null}
        <Text
          style={[
            styles.dayProgressGoalTitle,
            !showLoggedAt && styles.dayProgressGoalTitleFull,
          ]}
        >
          {prepareFigmaForcedSmallCapsText(translatedTitle)}
        </Text>
      </View>

      <View style={styles.dayProgressDetailRow}>
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <View
            style={[
              styles.dayProgressEntryIconCircle,
              {
                height: iconCircleSize,
                width: iconCircleSize,
                borderRadius: iconCircleSize / 2,
              },
            ]}
          >
            {entryIcon}
          </View>
          <Text
            style={[
              styles.dayProgressDescription,
              !showDuration && styles.dayProgressDescriptionFull,
              { flex: 1, flexShrink: 1 },
            ]}
            numberOfLines={2}
            ellipsizeMode="tail"
          >
            {translatedDesc}
          </Text>
        </View>

        {showDuration ? (
          <View style={styles.dayProgressDurationRow}>
            {duration?.startTime || duration?.endTime ? (
              <View style={styles.dayProgressTimesColumn}>
                {duration?.startTime ? (
                  <Text style={styles.dayProgressMutedTime} numberOfLines={1}>
                    {duration.startTime}
                  </Text>
                ) : (
                  <View style={styles.dayProgressTimePlaceholder} />
                )}
                {duration?.endTime ? (
                  <Text style={styles.dayProgressMutedTime} numberOfLines={1}>
                    {duration.endTime}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {showTimeline ? <DurationTimeline /> : null}

            {duration?.label ? (
              <Text style={styles.dayProgressMutedTime} numberOfLines={1}>
                {duration.label}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  );
}
