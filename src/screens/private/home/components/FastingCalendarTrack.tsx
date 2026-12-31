import { Text, View } from "react-native";
import { Colors } from "@/constants/theme";
import { CalendarGrid } from "@/components/molecules/CalendarGrid";
import type { PlannedFastMarker } from "../plannedFasts";
import { styles } from "../styles";
import { FastingCycleDates } from "./FastingCycleDates";
import { FastingGoalTotalCard } from "./FastingGoalTotalCard";
import { FastingLegendCard } from "./FastingLegendCard";
import type { FastingLegendEntry } from "../fastingLegend";
import { TopSpace } from "@/components/atoms/TopSpace";
import { ms } from "@/src/utils/responsive";
import { CalendarInfoIcon, HeaderInfoIcon } from "@/assets/icons";

type FastingCalendarTrackProps = {
  variant: "planned" | "progress";
  showLegendCard: boolean;
  onCloseLegendCard: () => void;
  markers: PlannedFastMarker[];
  /** YYYY-MM-DD days the backend flags `isMenstruationDay`. */
  menstruationDates?: string[];
  legendEntries?: FastingLegendEntry[];
  /** Backend legend `MENSTRUATION` label — row hidden when absent. */
  menstruationLegendLabel?: string;
  windowStartDate?: string;
  windowEndDate?: string;
  rangeLabel?: string;
  hijriRangeLabel?: string;
  completedLabel?: string;
  completedCount?: number;
  completedUnit?: string;
  footnote?: string;
  hasCalendar?: boolean;
};

export function FastingCalendarTrack({
  variant,
  showLegendCard,
  onCloseLegendCard,
  markers,
  menstruationDates,
  legendEntries,
  menstruationLegendLabel,
  windowStartDate,
  windowEndDate,
  rangeLabel,
  hijriRangeLabel,
  completedLabel = "COMPLETED",
  completedCount = 0,
  completedUnit,
  footnote,
  hasCalendar = true,
}: FastingCalendarTrackProps) {
  const currentDate = windowStartDate
    ? windowStartDate.slice(0, 8) + "01"
    : undefined;
  const showCalendar = Boolean(hasCalendar && windowStartDate && windowEndDate);
  const trimmedFootnote = footnote?.trim();

  return (
    <View style={styles.fastingCalendarTrack}>
      {variant === "progress" ? (
        <FastingGoalTotalCard
          label={completedLabel}
          count={completedCount}
          unit={completedUnit}
          variant="completed"
        />
      ) : null}
      <TopSpace top={-18} />
      <FastingCycleDates
        startDate={windowStartDate}
        endDate={windowEndDate}
        rangeLabel={rangeLabel}
        hijriRangeLabel={hijriRangeLabel}
      />
      {showLegendCard ? (
        <FastingLegendCard
          variant={variant}
          legendEntries={legendEntries}
          menstruationLabel={menstruationLegendLabel}
          onClose={onCloseLegendCard}
        />
      ) : null}
      {showCalendar || trimmedFootnote ? (
        <View style={styles.fastingCalendarWithFootnote}>
          {hasCalendar && windowStartDate && windowEndDate ? (
            <View style={styles.fastingCalendarWrapper}>
              <CalendarGrid
                mode="planned_progress"
                expandColumns
                currentDate={currentDate ?? windowStartDate}
                windowStartDate={windowStartDate}
                windowEndDate={windowEndDate}
                plannedFastMarkers={markers}
                menstruationDates={menstruationDates}
                bgColor={Colors.light.greybuttonBackground}
              />
            </View>
          ) : null}
          {trimmedFootnote ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: ms(8),
                paddingHorizontal: ms(24),
              }}
            >
              <CalendarInfoIcon />
              <Text style={styles.fastingInfoBannerText}>
                {trimmedFootnote}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
