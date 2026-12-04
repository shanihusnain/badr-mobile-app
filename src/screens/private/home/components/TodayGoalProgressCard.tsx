import { StyleSheet, Text, View } from "react-native";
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
  const chipGoalId = resolveChipGoalId(entry);
  const isMissedZakat = chipGoalId === "sadaqah-zakat";
  const entryIcon = isMissedZakat ? (
    <MissedZakatFlowCardIcon
      color={Colors.light.white}
      size={iconSize}
      backdropColor={
        StyleSheet.flatten(styles.dayProgressEntryIconCircle)
          .backgroundColor as string
      }
    />
  ) : (
    resolveMyDayEntryIcon(entry, Colors.light.white, iconSize)
  );
  const chipIbadahIcon = resolveChipIcon(entry, ms(16));

  return (
    <View style={[styles.dayProgressCard, styles.dayProgressCardSwipeChild]}>
      <View style={styles.dayProgressHeaderRow}>
        {showLoggedAt ? (
          <View style={styles.dayProgressTimeBadgeWrapper}>
            <View style={styles.dayProgressTimeBadge}>
              <View style={styles.dayProgressTimeBadgeIconSlot}>
                {chipIbadahIcon}
              </View>
              <Text style={styles.dayProgressTimeBadgeText} numberOfLines={1}>
                {(entry.loggedAt ?? "")
                  .replace(/\s+/g, " ")
                  .trim()
                  .toLocaleUpperCase("en-US")}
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
