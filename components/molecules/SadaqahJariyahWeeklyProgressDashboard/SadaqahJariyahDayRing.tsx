import React from "react";
import { StyleSheet, View } from "react-native";
import { Colors } from "@/constants/theme";
import { SvgComponent as HonoringParentsWhiteIcon } from "@/assets/icons/HonoringParentsWhiteIcon";
import { SponsringOrphanWhiteIcon } from "@/assets/icons/SponsringOrphanWhiteIcon";
import { BuildingWellsWhiteIcon } from "@/assets/icons/BuildingWellsWhiteIcon";
import { SustainingMosqueWhiteIcon } from "@/assets/icons/SustainingMosqueWhiteIcon";
import { SvgComponent as QuranWhiteIcon } from "@/assets/icons/QuranWhiteIcon";
import { SvgComponent as SheltringLivesWhiteIcon } from "@/assets/icons/SheltringLivesWhiteIcon";
import HealthCarewhiteIcon from "@/assets/icons/HealthCarewhiteIcon";
import { HealthCareFilledIcon } from "@/assets/icons/HealthCareFilledIcon";
import { SvgComponent as ProvidingKnowledgeWhiteIcon } from "@/assets/icons/ProvidingKnowledgeWhiteIcon";
import { SvgComponent as CloathingWhiteIcon } from "@/assets/icons/CloathingWhiteIcon";
import { SvgComponent as PlantingTreesWhiteIcon } from "@/assets/icons/PlantingTreesWhiteIcon";
import type { SadaqahJariyahCategoryId } from "@/src/screens/private/goalprogressloggingscreen/sadaqahJariyahCategories";
import { ms } from "@/src/utils/responsive";

export type SadaqahJariyahRingCategory = SadaqahJariyahCategoryId | null;

type Props = {
  size: number;
  category: SadaqahJariyahRingCategory;
  hasLog: boolean;
  isBestDay: boolean;
  isToday: boolean;
  isFuture: boolean;
  isBlurDay: boolean;
  showEmptyOutline: boolean;
};

/** Best-day ring is slightly larger (same boost as SinglePrayerDayRing). */
const BEST_DAY_SIZE_BOOST = ms(6);

function CategoryIcon({
  category,
  size,
  color,
  isBestDay = false,
}: {
  category: SadaqahJariyahCategoryId;
  size: number;
  color: string;
  /** Best day uses the filled healthcare heart (Figma). */
  isBestDay?: boolean;
}) {
  switch (category) {
    case "honoring-parents":
      return <HonoringParentsWhiteIcon size={size} color={color} />;
    case "sponsoring-orphans":
      return <SponsringOrphanWhiteIcon size={size} color={color} />;
    case "building-wells":
      return <BuildingWellsWhiteIcon size={size} color={color} />;
    case "sustaining-mosques":
      return <SustainingMosqueWhiteIcon size={size} color={color} />;
    case "teaching-quran":
      return <QuranWhiteIcon size={size} color={color} />;
    case "sheltering-lives":
      return <SheltringLivesWhiteIcon size={size} color={color} />;
    case "providing-healthcare":
      return isBestDay ? (
        <HealthCareFilledIcon size={size} color={color} />
      ) : (
        <HealthCarewhiteIcon size={size} color={color} />
      );
    case "spreading-knowledge":
      return <ProvidingKnowledgeWhiteIcon size={size} color={color} />;
    case "providing-clothing":
      return <CloathingWhiteIcon size={size} color={color} />;
    case "planting-trees":
      return <PlantingTreesWhiteIcon size={size} color={color} />;
    default:
      return <HonoringParentsWhiteIcon size={size} color={color} />;
  }
}

/**
 * Sadaqah Jariyah 7-day rings:
 * - logged: green circle + white category icon
 * - best day: green circle + gold (#E4D27E) category icon
 * - border only when today grey chip is present
 */
export function SadaqahJariyahDayRing({
  size,
  category,
  hasLog,
  isBestDay,
  isToday,
  isFuture,
  isBlurDay,
  showEmptyOutline,
}: Props) {
  const showBestBoost = isBestDay && hasLog && !isFuture && !showEmptyOutline;
  const circleSize = showBestBoost ? size + BEST_DAY_SIZE_BOOST : size;
  // Keep glyphs inside the green ring (no overflow).
  // Best-day icons slightly smaller so they don’t fill the circle.
  const iconSize = showBestBoost
    ? Math.round(circleSize * 0.64)
    : Math.round(circleSize * 0.62);
  // Wells artwork fills its whole 14×14 box, so it reads larger than the
  // other glyphs; draw it a little smaller (still box-centred).
  const categoryIconSize =
    category === "building-wells" ? Math.round(iconSize * 0.85) : iconSize;
  const iconColor = isBestDay
    ? Colors.light.qiyamIconGold
    : Colors.light.white;

  const innerSizeStyle = {
    width: circleSize,
    height: circleSize,
    borderRadius: circleSize / 2,
  };

  const renderInner = () => {
    if (showEmptyOutline || (isBlurDay && !hasLog)) {
      return (
        <View
          style={[innerSizeStyle, styles.ringInner, styles.ringInnerDimOutline]}
        />
      );
    }

    if (isFuture) {
      return (
        <View
          style={[innerSizeStyle, styles.ringInner, styles.ringInnerFuture]}
        />
      );
    }

    if (hasLog && category) {
      return (
        <View
          style={[
            innerSizeStyle,
            styles.ringInner,
            styles.ringInnerLogged,
            isToday && styles.ringInnerLoggedToday,
          ]}
        >
          <View
            style={[
              styles.iconSlot,
              // Mosque artwork is bottom-heavy (dome + base, thin finial on
              // top), so it reads low when box-centred. Nudge it up so it
              // sits in the visual centre (normal and best-day rings).
              category === "sustaining-mosques" && {
                transform: [{ translateY: -Math.round(iconSize * 0.08) }],
              },
            ]}
          >
            <CategoryIcon
              category={category}
              size={categoryIconSize}
              color={iconColor}
              isBestDay={showBestBoost}
            />
          </View>
        </View>
      );
    }

    if (isToday) {
      return (
        <View
          style={[
            innerSizeStyle,
            styles.ringInner,
            styles.ringInnerSelectedEmpty,
          ]}
        />
      );
    }

    return (
      <View style={[innerSizeStyle, styles.ringInner, styles.ringInnerEmpty]} />
    );
  };

  return (
    <View
      style={[
        styles.ringOuter,
        {
          width: size + BEST_DAY_SIZE_BOOST + ms(5),
          height: size + BEST_DAY_SIZE_BOOST + ms(5),
          borderRadius: ms(8),
        },
        // Empty blurred days already use the dim outline — fade only logged
        // rings so the outline isn't dimmed twice (0.08 × 0.3).
        isBlurDay && hasLog && styles.ringOuterBlur,
      ]}
    >
      {renderInner()}
    </View>
  );
}

const styles = StyleSheet.create({
  ringOuter: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "transparent",
  },
  ringOuterBlur: {
    opacity: 0.3,
  },
  ringInner: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  iconSlot: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  ringInnerLogged: {
    backgroundColor: Colors.light.green,
  },
  ringInnerLoggedToday: {
    borderWidth: 1.5,
    borderColor: Colors.light.bordercolortodayselectedring,
  },
  ringInnerFuture: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  ringInnerEmpty: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  ringInnerSelectedEmpty: {
    backgroundColor: Colors.light.greybuttonBackground,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.32)",
  },
  ringInnerDimOutline: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
});
