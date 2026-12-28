import React from "react";
import { View } from "react-native";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { Colors } from "@/constants/theme";
import { getDetailedIbadahIcon } from "./components/DetailedIbadahsProgressCards";
import { goalTypeToGoalId } from "@/src/utils/goalCycleCategoryMap";
import {
  matchFiveDailyPrayerName,
  matchSunnahSlotId,
  PRAYER_ICON_COMPONENTS,
  SUNNAH_ICON_COMPONENTS,
} from "@/src/utils/prayerSlotIcons";
import type { TodayGoalProgressEntry } from "./todayGoalsProgress";
import { resolveSadaqahRowIcon } from "./resolveSadaqahRowIcon";
import { PrayerMatRowIcon } from "@/assets/icons/PrayerMatRowIcon";
import { DuhaCloudRowIcon } from "@/assets/icons/DuhaCloudRowIcon";
import { IbadhasQuranProgressCardsIcon } from "@/assets/icons/IbadhasQuranProgressCardsIcon";
import { IbadhasFastingProgressCardsIcon } from "@/assets/icons/IbadhasFastingProgressCardsIcon";
import { ManPrayerIcon } from "@/assets/icons/ManPrayerIcon";
import { ManDuaIcon } from "@/assets/icons/ManDuaIcon";
import { ProphetDawoodGratitudeIcon } from "@/assets/icons/ProphetDawoodGratitudeIcon";

/**
 * Figma My Day rows: the green chip shows the goal glyph, the row shows a
 * different glyph so the two aren't duplicated.
 */
/**
 * These icons have no viewBox (drawn at their native size), so scale the
 * native drawing to `size` instead of passing size through.
 */
function ScaledNativeIcon({
  nativeSize,
  size,
  children,
}: {
  nativeSize: number;
  size: number;
  children: React.ReactNode;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <View
        style={{
          width: nativeSize,
          height: nativeSize,
          transform: [{ scale: size / nativeSize }],
        }}
      >
        {children}
      </View>
    </View>
  );
}

function resolvePrayerRowIcon(
  goalId: string,
  color: string,
  size: number,
): React.ReactNode | null {
  // Figma: every Quran goal row (recitation, listening, memorization,
  // tajweed) shows the Quran book; the chip keeps the goal glyph.
  if (goalId.startsWith("quran-")) {
    return <IbadhasQuranProgressCardsIcon color={color} size={size} />;
  }
  // Figma: every fasting goal row (Missed Ramadan, Dawood, Mon & Thu, White
  // Days) shows the glass-and-plate fasting icon.
  if (goalId.startsWith("fasting-")) {
    return <IbadhasFastingProgressCardsIcon color={color} size={size} />;
  }
  switch (goalId) {
    case "prayer-tahiyyat":
    case "prayer-tahiyyatMasjid":
    case "prayer-missed":
      return <PrayerMatRowIcon color={color} size={size} />;
    case "prayer-duha":
      return <DuhaCloudRowIcon color={color} size={size} />;
    case "prayer-tawbah":
      return (
        <ScaledNativeIcon nativeSize={30} size={size}>
          <ManPrayerIcon color={color} size={30} />
        </ScaledNativeIcon>
      );
    case "prayer-istikhara":
      return (
        <ScaledNativeIcon nativeSize={30} size={size}>
          <ManDuaIcon color={color} size={30} />
        </ScaledNativeIcon>
      );
    case "prayer-shukr":
      return (
        <ScaledNativeIcon nativeSize={30} size={size}>
          <ProphetDawoodGratitudeIcon color={color} size={30} />
        </ScaledNativeIcon>
      );
    default:
      return null;
  }
}

const SLOT_ICON_SIZE = 18;

function isSunnahGoalType(goalType: string | undefined): boolean {
  const key = (goalType ?? "").toUpperCase();
  return key === "SUNNAH_RAWATIB" || key.includes("SUNNAH");
}

function isFiveDailyGoalType(goalType: string | undefined): boolean {
  const key = (goalType ?? "").toUpperCase();
  return (
    key === "FIVE_DAILY_PRAYERS" ||
    key === "CONGREGATIONAL_PRAYERS" ||
    key.includes("FIVE_DAILY") ||
    key.includes("CONGREGATIONAL")
  );
}

/**
 * Resolve the My Day row icon using the same glyphs as logging prayer-select
 * steps for slot-level entries, otherwise the shared goal-level ibadah icon.
 */
export function resolveMyDayEntryIcon(
  entry: TodayGoalProgressEntry,
  color: string = Colors.light.white,
  size: number = SLOT_ICON_SIZE,
): React.ReactNode {
  const title = entry.goalTitle;
  const line = entry.description;
  const goalType = entry.goalType;
  const category = entry.apiCategory ?? entry.category;

  if (isSunnahGoalType(goalType) || matchSunnahSlotId(title)) {
    const slotId = matchSunnahSlotId(title, line);
    if (slotId) {
      const Icon = SUNNAH_ICON_COMPONENTS[slotId];
      return <Icon color={color} size={size} />;
    }
  }

  if (isFiveDailyGoalType(goalType) || (!goalType && matchFiveDailyPrayerName(title))) {
    const prayer = matchFiveDailyPrayerName(title, line);
    if (prayer) {
      const Icon = PRAYER_ICON_COMPONENTS[prayer];
      return <Icon color={color} size={size} />;
    }
  }

  // Slot-like titles even when goalType is missing (e.g. "Before Fajr").
  const sunnahSlot = matchSunnahSlotId(title, line);
  if (sunnahSlot) {
    const Icon = SUNNAH_ICON_COMPONENTS[sunnahSlot];
    return <Icon color={color} size={size} />;
  }

  if (goalType) {
    const goalId = goalTypeToGoalId(String(category), goalType);
    if (goalId) {
      return (
        resolvePrayerRowIcon(goalId, color, size) ??
        resolveSadaqahRowIcon(
          goalId,
          `${line ?? ""} ${title ?? ""}`,
          color,
          size,
        ) ??
        getDetailedIbadahIcon(goalId, color, size)
      );
    }
  }

  return <FontAwesome6 name="person-praying" size={size} color={color} />;
}
