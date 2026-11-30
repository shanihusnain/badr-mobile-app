import React, { type ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import {
  PrayerWeeklyProgressFooter,
  PRAYER_WEEKLY_LATER_WEEK_MARGIN_TOP_ADJUSTMENT,
  type PrayerWeeklyProgressFooterProps,
} from "./index";
import { ms } from "@/src/utils/responsive";

export type WeeklyProgressStatsFooterSectionProps = {
  vsLastWeek?: number | null;
  vsLastWeekDisplay?: string | null;
  statsRow: ReactNode;
  footerProps: PrayerWeeklyProgressFooterProps;
};

/** Shared stats row + footer block with consistent week 1 / 2–4 spacing. */
export function WeeklyProgressStatsFooterSection({
  vsLastWeek = null,
  vsLastWeekDisplay = null,
  statsRow,
  footerProps,
}: WeeklyProgressStatsFooterSectionProps) {
  const isWeekOne = vsLastWeek == null;

  return (
    <View
      style={[
        styles.container,
        isWeekOne ? styles.containerWeekOne : styles.containerLaterWeek,
      ]}
    >
      {statsRow}
      <PrayerWeeklyProgressFooter
        {...footerProps}
        vsLastWeek={vsLastWeek}
        vsLastWeekDisplay={vsLastWeekDisplay}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 0,
  },
  containerWeekOne: {
    marginTop: ms(1),
  },
  // Pull later weeks up so overall card height matches week 1’s reserved quote block.
  containerLaterWeek: {
    marginTop: ms(1) + PRAYER_WEEKLY_LATER_WEEK_MARGIN_TOP_ADJUSTMENT,
  },
});
