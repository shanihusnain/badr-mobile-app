/**
 * DawoodCalendar — reusable component for Prophet Dawood's fasting schedule.
 *
 * Layout:
 *   ( ) Start from 1st day   ( ) Start from 2nd day  ← radio row
 *   May 13 - Jun 9, 2026                              ← date label (no arrows)
 *   [ CalendarGrid mode="dawood" ]
 *   Description text
 *   N DAWOOD FASTS
 *   [ Save ]
 */

import { Colors } from "@/constants/theme";
import { useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import moment from "moment-hijri";
import { fonts } from "@/assets/fonts";
import { CalendarGrid } from "@/components/molecules/CalendarGrid";
import { TopSpace } from "@/components/atoms/TopSpace";
import { CalendarCountAndRamadanText } from "@/components/atoms/CalendarCountAndRamadanText";
import { ms } from "@/src/utils/responsive";

type DawoodCalendarProps = {
  onSave?: (startDay: 1 | 2) => void;
  dawoodStartDay?: 1 | 2;
  hideFooter?: boolean;
  hideDateLabel?: boolean;
  hideRadio?: boolean;
};

export const DawoodCalendar = ({
  onSave,
  dawoodStartDay: dawoodStartDayProp,
  hideFooter = false,
  hideDateLabel = false,
  hideRadio = false,
}: DawoodCalendarProps) => {
  const [dawoodStartDay, setDawoodStartDay] = useState<1 | 2>(
    dawoodStartDayProp ?? 1,
  );
  const activeDawoodStartDay = dawoodStartDayProp ?? dawoodStartDay;

  const startMoment = moment();
  const endMoment = moment().add(27, "days");
  const rangeLabel = `${startMoment.format("MMM D")} - ${endMoment.format("MMM D")}, ${startMoment.year()}`;
  const currentDate = startMoment.clone().startOf("month").format("YYYY-MM-DD");

  // Calculate Islamic date range label
  const HIJRI_MONTHS_SHORT = [
    "Muh.",
    "Saf.",
    "Rab. I",
    "Rab. II",
    "Jum. I",
    "Jum. II",
    "Raj.",
    "Sha.",
    "Ram.",
    "Shaw.",
    "Dhul Q.",
    "Dhul H.",
  ];
  const startMonth = HIJRI_MONTHS_SHORT[startMoment.iMonth()];
  const endMonth = HIJRI_MONTHS_SHORT[endMoment.iMonth()];
  const startYear = startMoment.iYear();
  const endYear = endMoment.iYear();

  let islamicRangeLabel = "";
  if (startMoment.iMonth() === endMoment.iMonth() && startYear === endYear) {
    islamicRangeLabel = `${startMonth} ${startYear}`;
  } else if (startYear === endYear) {
    islamicRangeLabel = `${startMonth} - ${endMonth} ${startYear}`;
  } else {
    islamicRangeLabel = `${startMonth} ${startYear} - ${endMonth} ${endYear}`;
  }

  // Count fast days in the 28-day window
  const fastCount = Array.from({ length: 28 }, (_, i) => i).filter((i) =>
    activeDawoodStartDay === 1 ? i % 2 === 0 : i % 2 === 1,
  ).length;

  return (
    <View style={styles.wrapper}>
      {/* ── Radio buttons — inside calendarBg header ── */}
      {!hideRadio && (
        <View style={styles.topBar}>
          <View style={styles.radioRow}>
            {([1, 2] as const).map((day) => (
              <TouchableOpacity
                key={day}
                style={styles.radioItem}
                onPress={() => setDawoodStartDay(day)}
                activeOpacity={0.7}
              >
                <View style={[styles.radioOuter]}>
                  {activeDawoodStartDay === day && (
                    <View style={styles.radioInner} />
                  )}
                </View>
                <Text style={styles.radioLabel}>
                  {day === 1 ? "Start from 1st day" : "Start from 2nd day"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* ── Date range label ── */}
      {!hideDateLabel && (
        <View
          style={[
            styles.dateLabel,
            hideRadio && {
              borderTopLeftRadius: ms(12),
              borderTopRightRadius: ms(12),
            },
          ]}
        >
          <Text style={styles.dateLabelText}>{rangeLabel}</Text>
          <Text style={styles.islamicDateText}>{islamicRangeLabel}</Text>
        </View>
      )}

      {/* ── Calendar ── */}
      <CalendarGrid
        mode="dawood"
        currentDate={currentDate}
        dawoodStartDay={activeDawoodStartDay}
      />

      {/* ── Footer (same calendarBg — feels like calendar body extension) ── */}
      {!hideFooter && (
      <View style={styles.footer}>
        <Text style={styles.description}>
          Prophet Dawood (AS) used to fast every other day. Choose whether your
          cycle starts on the first or second day of the window.
        </Text>
        {/* <Text style={styles.count}>{fastCount} DAWOOD FASTS</Text> */}
        <TopSpace top={ms(16)} />
        <CalendarCountAndRamadanText
          fastCount={fastCount}
          countColor={Colors.light.ringDawood}
          title="Prophet Dawood Fasts"
        />
        <TouchableOpacity
          style={styles.saveBtn}
          onPress={() => onSave?.(dawoodStartDay)}
          activeOpacity={0.8}
        >
          <Text style={styles.saveBtnText}>Save</Text>
        </TouchableOpacity>
      </View>
      )}
    </View>
  );
};

export default DawoodCalendar;

const styles = StyleSheet.create({
  wrapper: { marginBottom: ms(8) },

  // top bar (radio buttons) — same calendarBg, rounded top
  topBar: {
    backgroundColor: Colors.light.calendarBg,
    borderTopLeftRadius: ms(12),
    borderTopRightRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(12),
  },

  radioRow: {
    flexDirection: "row",
    gap: ms(20),
  },
  radioItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(8),
  },
  radioOuter: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    borderWidth: 1,
    borderColor: Colors.light.grey,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterActive: { borderColor: Colors.light.green },
  radioInner: {
    width: ms(10),
    height: ms(10),
    borderRadius: ms(5),
    backgroundColor: Colors.light.green,
  },
  radioLabel: {
    fontSize: ms(12),
    color: Colors.light.white,
    fontFamily: fonts.primary.regular,
    fontWeight: "400",
  },

  dateLabel: {
    alignItems: "center",
    backgroundColor: Colors.light.calendarBg,
    paddingVertical: ms(10),
  },
  dateLabelText: {
    fontSize: ms(14),
    fontWeight: "600",
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
  },
  islamicDateText: {
    fontSize: ms(12),
    fontWeight: "400",
    color: Colors.light.grey,
    fontFamily: fonts.primary.regular,
    marginTop: ms(4),
  },

  description: {
    fontSize: ms(13),
    color: Colors.light.grey,
    marginTop: ms(16),
    lineHeight: ms(20),
    fontFamily: fonts.primary.regular,
  },
  count: {
    fontSize: ms(16),
    fontWeight: "500",
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
  },
  // footer — calendarBg, rounded bottom, holds description + count + save
  footer: {
    backgroundColor: Colors.light.calendarBg,
    borderBottomLeftRadius: ms(12),
    borderBottomRightRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingTop: ms(16),
    paddingBottom: ms(20),
  },
  saveBtn: {
    marginTop: ms(24),
    backgroundColor: Colors.light.green,
    borderRadius: ms(12),
    paddingVertical: ms(14),
    alignItems: "center",
  },
  saveBtnText: {
    color: Colors.light.white,
    fontSize: ms(16),
    fontWeight: "700",
    fontFamily: fonts.primary.bold,
  },
});
