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
  // Same goal-level glyph as categories / ibadah detail (not the slot icon).
  const chipGoalId =
    entry.goalType != null
      ? goalTypeToGoalId(
          String(entry.apiCategory ?? entry.category),
          entry.goalType,
        )
      : null;
  const isMissedZakat = chipGoalId === "sadaqah-zakat";
  const entryIcon = isMissedZakat ? (
    <MissedZakatFlowCardIcon
      color={Colors.light.white}
      size={iconSize}
      backdropColor={StyleSheet.flatten(styles.dayProgressEntryIconCircle).backgroundColor as string}
    />
  ) : (
    resolveMyDayEntryIcon(entry, Colors.light.white, iconSize)
  );
  const chipIbadahIcon = isMissedZakat ? (
    <MissedZakatFlowCardIcon
      color={Colors.light.white}
      size={ms(16)}
      backdropColor={Colors.light.green}
    />
  ) : chipGoalId != null ? (
    getDetailedIbadahIcon(chipGoalId, Colors.light.white, ms(16))
  ) : null;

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
