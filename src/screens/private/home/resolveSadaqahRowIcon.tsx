import React from "react";
import { View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { SvgComponent as HonoringParentsWhiteIcon } from "@/assets/icons/HonoringParentsWhiteIcon";
import { SponsringOrphanWhiteIcon } from "@/assets/icons/SponsringOrphanWhiteIcon";
import { BuildingWellsWhiteIcon } from "@/assets/icons/BuildingWellsWhiteIcon";
import { SustainingMosqueWhiteIcon } from "@/assets/icons/SustainingMosqueWhiteIcon";
import { SvgComponent as QuranWhiteIcon } from "@/assets/icons/QuranWhiteIcon";
import { SvgComponent as SheltringLivesWhiteIcon } from "@/assets/icons/SheltringLivesWhiteIcon";
import HealthCarewhiteIcon from "@/assets/icons/HealthCarewhiteIcon";
import { SvgComponent as ProvidingKnowledgeWhiteIcon } from "@/assets/icons/ProvidingKnowledgeWhiteIcon";
import { SvgComponent as CloathingWhiteIcon } from "@/assets/icons/CloathingWhiteIcon";
import { SvgComponent as PlantingTreesWhiteIcon } from "@/assets/icons/PlantingTreesWhiteIcon";
import { KaffarahMealIcon } from "@/assets/icons/KaffarahMealIcon";
import { KaffarahDashboardClothesIcon } from "@/assets/icons/KaffarahDashboardClothesIcon";
import { SadaqahGoatSimpleIcon } from "@/assets/icons/SadaqahGoatSimpleIcon";
import { SadaqahFoodSimpleIcon } from "@/assets/icons/SadaqahFoodSimpleIcon";
import { SadaqahDebtAssistanceSimpleIcon } from "@/assets/icons/SadaqahDebtAssistanceSimpleIcon";
import { SadaqahQardHassanSimpleIcon } from "@/assets/icons/SadaqahQardHassanSimpleIcon";
import { SadaqahHouseHoldSimpleIcon } from "@/assets/icons/SadaqahHouseHoldSimpleIcon";
import { FlowCardWalletIcon } from "@/assets/icons/FlowCardWalletIcon";

/** True when the row text mentions any of the given keywords. */
function mentions(text: string, ...keywords: string[]): boolean {
  return keywords.some((keyword) => text.includes(keyword));
}

/**
 * Figma My Day rows for Sadaqah goals: the green chip keeps the goal glyph,
 * the row shows the logged category's glyph (same icons as each goal's
 * weekly dashboard rings). Category is read from the row text, e.g.
 * "$75 for Building Wells". Returns null when nothing matches.
 */
export function resolveSadaqahRowIcon(
  goalId: string,
  rowText: string,
  color: string,
  size: number,
): React.ReactNode | null {
  const text = rowText.toLowerCase();

  switch (goalId) {
    case "sadaqah-jariyah": {
      if (mentions(text, "parent"))
        return <HonoringParentsWhiteIcon size={size} color={color} />;
      if (mentions(text, "orphan"))
        return <SponsringOrphanWhiteIcon size={size} color={color} />;
      if (mentions(text, "well"))
        return <BuildingWellsWhiteIcon size={size} color={color} />;
      if (mentions(text, "mosque"))
        return <SustainingMosqueWhiteIcon size={size} color={color} />;
      if (mentions(text, "quran"))
        return <QuranWhiteIcon size={size} color={color} />;
      if (mentions(text, "shelter"))
        return <SheltringLivesWhiteIcon size={size} color={color} />;
      if (mentions(text, "health"))
        return <HealthCarewhiteIcon size={size} color={color} />;
      if (mentions(text, "knowledge"))
        return <ProvidingKnowledgeWhiteIcon size={size} color={color} />;
      if (mentions(text, "cloth"))
        return <CloathingWhiteIcon size={size} color={color} />;
      if (mentions(text, "tree"))
        return <PlantingTreesWhiteIcon size={size} color={color} />;
      return null;
    }
    case "sadaqah-volunteering": {
      if (mentions(text, "compassion"))
        return (
          <MaterialCommunityIcons
            name="wheelchair-accessibility"
            size={size}
            color={color}
          />
        );
      if (mentions(text, "food"))
        return <KaffarahMealIcon size={size} color={color} />;
      if (mentions(text, "future"))
        return (
          <MaterialCommunityIcons
            name="account-group"
            size={size}
            color={color}
          />
        );
      return null;
    }
    case "sadaqah-kafarah":
      return mentions(text, "cloth") ? (
        <KaffarahDashboardClothesIcon size={size} color={color} />
      ) : (
        <KaffarahMealIcon size={size} color={color} />
      );
    case "sadaqah-fidya":
      return <KaffarahMealIcon size={size} color={color} />;
    case "sadaqah-Lillah": {
      if (mentions(text, "household"))
        return <SadaqahHouseHoldSimpleIcon size={size} color={color} />;
      if (mentions(text, "animal", "sacrifice", "qurbani"))
        return <SadaqahGoatSimpleIcon size={size} color={color} />;
      if (mentions(text, "debt"))
        return <SadaqahDebtAssistanceSimpleIcon size={size} color={color} />;
      if (mentions(text, "qard"))
        return <SadaqahQardHassanSimpleIcon size={size} color={color} />;
      if (mentions(text, "food"))
        return <SadaqahFoodSimpleIcon size={size} color={color} />;
      return null;
    }
    case "sadaqah-zakat":
      // No viewBox (drawn at its native 20pt): scale the drawing to `size`.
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
            style={{ width: 20, height: 20, transform: [{ scale: size / 20 }] }}
          >
            <FlowCardWalletIcon size={20} color={color} />
          </View>
        </View>
      );
    default:
      return null;
  }
}
