import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { Colors } from "@/constants/theme";
import type { PlanJournalPeriodId } from "@/src/screens/private/plan/planJournalConsistencyMockData";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import type { JournalInsightBehavior } from "../journalInsightMockData";
import { journalInsightStyles as styles } from "../styles";
import { ms } from "@/src/utils/responsive";

const PERIOD_RING_SIZE = ms(65);

type JournalInsightBehaviorCardProps = {
  behavior: JournalInsightBehavior;
  periodId: PlanJournalPeriodId;
  periodLabel: string;
  endDate: string;
};

function getDayCircleStyle(
  status: NonNullable<JournalInsightBehavior["weekDays"]>[number]["status"],
) {
  switch (status) {
    case "completed":
      return styles.dayCircleCompleted;
    case "partial":
      return styles.dayCirclePartial;
    case "missed":
      return styles.dayCircleMissed;
    default:
      return styles.dayCircleEmpty;
  }
}

export function JournalInsightBehaviorCard({
  behavior,
  periodId,
  periodLabel,
  endDate,
}: JournalInsightBehaviorCardProps) {
  const isWeekly = periodId === 1;
  const showWeekDays = isWeekly && !!behavior.weekDays?.length;
  const periodPercent = behavior.periodPercent ?? 0;
  const periodCount = behavior.periodCount ?? 0;

  const openBehaviorDetails = () => {
    router.push({
      pathname: "/(private)/behaviordescriptiondetails/[id]",
      params: {
        id: String(behavior.id),
        title: behavior.name,
        period: periodLabel,
        endDate,
      },
    });
  };

  if (showWeekDays) {
    return (
      <Pressable style={styles.behaviorCard} onPress={openBehaviorDetails}>
        <Text style={styles.behaviorName}>{behavior.name}</Text>
        <Text style={styles.behaviorDescription}>{behavior.description}</Text>
        <View style={styles.weekDaysRow}>
          {behavior.weekDays!.map((day) => {
            const hasActivity = day.status !== "empty";
            return (
              <View key={`${day.label}-${day.date}`} style={styles.weekDayItem}>
                <View
                  style={[styles.dayCircle, getDayCircleStyle(day.status)]}
                />
                <Text
                  style={[
                    styles.weekDayLabelRow,
                    hasActivity && styles.weekDayLabelDull,
                  ]}
                >
                  {day.label}
                </Text>
              </View>
            );
          })}
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable style={styles.behaviorCard} onPress={openBehaviorDetails}>
      <View style={styles.behaviorContentRow}>
        <View style={styles.behaviorTextColumn}>
          <Text style={styles.behaviorName}>{behavior.name}</Text>
          <Text style={styles.behaviorDescriptionInline}>
            {behavior.description}
          </Text>
        </View>
        <View style={styles.periodRingWrap}>
          <TaperedCircleBorder
            size={PERIOD_RING_SIZE}
            percentage={`${periodPercent}%`}
            borderColor={Colors.light.ringTrackEmpty}
            variant="illuminated"
          >
            <View style={styles.periodCountRow}>
              <Text style={styles.periodCountText}>{periodCount}</Text>
              <Text style={styles.periodUnitText}>
                {periodCount === 1 ? "day" : "days"}
              </Text>
            </View>
          </TaperedCircleBorder>
        </View>
      </View>
    </Pressable>
  );
}
