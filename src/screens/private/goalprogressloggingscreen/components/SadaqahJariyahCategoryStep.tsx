import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useUniformDropdownLabelScale } from "./useUniformDropdownLabelScale";
import { useFlowCardMenuFit } from "./useFlowCardMenuFit";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { SadaqahDropDownHonoringParentsIcon } from "@/assets/icons/SadqahDropDownHonoringParentsIcon";
import { SadaqahDropDownSponsiringIcon } from "@/assets/icons/SadaqahDropDownSponsiringIcon";
import { SadaqahDropDownBuildingWellsIcon } from "@/assets/icons/SadaqahDropDownBuildingWellsIcon";
import { SadaqahDropDownMosqueIcon } from "@/assets/icons/SadaqahDropDownMosqueIcon";
import { SadaqahDropDownTeachingQuranIcon } from "@/assets/icons/SadaqahDropDownTeachingQuranIcon";
import { SadaqahDropDownSheltringLivesIcon } from "@/assets/icons/SadaqahDropDownSheltringLivesIcon";
import { SadaqahDropDownHealthCareIcon } from "@/assets/icons/SadaqahDropDownHealthCareIcon";
import { SadaqahDropDownKnowledgeIcon } from "@/assets/icons/SadaqahDropDownKnowledgeIcon";
import { SadaqahDropDownCloathingIcon } from "@/assets/icons/SadaqahDropDownCloathingIcon";
import { SadaqahDropDownTreeIcon } from "@/assets/icons/SadaqahDropDownTreeIcon";
import {
  SadaqahJariyahCategoryId,
  SadaqahJariyahCategoryDef,
  SADAQAH_JARIYAH_CATEGORIES,
} from "../sadaqahJariyahCategories";
import { ms } from "@/src/utils/responsive";

type Props = {
  selectedCategory: SadaqahJariyahCategoryId;
  onSelectCategory: (id: SadaqahJariyahCategoryId) => void;
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

/**
 * Figma (Sadaqah Goals › "Step 2 cont." menu 1:48629): the full category list
 * is shown — no scroll — overlaying the step card and extending past its
 * bottom edge. 18-tall rows, 6 gap, 14 radio, 18 icon.
 */
const MENU_ROW_HEIGHT = ms(18);
const MENU_ROW_GAP = ms(6);
/** Dropdown icons are designed at 18×18; keep them uniform in the menu. */
const DROPDOWN_ICON_SIZE = ms(18);
const RADIO_SIZE = ms(14);

function CategoryIcon({
  id,
  size = DROPDOWN_ICON_SIZE,
}: {
  id: SadaqahJariyahCategoryId;
  size?: number;
}) {
  switch (id) {
    case "honoring-parents":
      return (
        <SadaqahDropDownHonoringParentsIcon
          size={size}
          color={Colors.light.white}
        />
      );
    case "sponsoring-orphans":
      return (
        <SadaqahDropDownSponsiringIcon size={size} color={Colors.light.white} />
      );
    case "building-wells":
      return (
        <SadaqahDropDownBuildingWellsIcon
          size={size}
          color={Colors.light.white}
        />
      );
    case "sustaining-mosques":
      return (
        <SadaqahDropDownMosqueIcon size={size} color={Colors.light.white} />
      );
    case "teaching-quran":
      return (
        <SadaqahDropDownTeachingQuranIcon
          size={size}
          color={Colors.light.white}
        />
      );
    case "sheltering-lives":
      return (
        <SadaqahDropDownSheltringLivesIcon
          size={size}
          color={Colors.light.white}
        />
      );
    case "providing-healthcare":
      return (
        <SadaqahDropDownHealthCareIcon size={size} color={Colors.light.white} />
      );
    case "spreading-knowledge":
      return (
        <SadaqahDropDownKnowledgeIcon size={size} color={Colors.light.white} />
      );
    case "providing-clothing":
      return (
        <SadaqahDropDownCloathingIcon size={size} color={Colors.light.white} />
      );
    case "planting-trees":
      return <SadaqahDropDownTreeIcon size={size} color={Colors.light.white} />;
    default:
      return null;
  }
}

export function SadaqahJariyahCategoryStep({
  selectedCategory,
  onSelectCategory,
  isOpen,
  setIsOpen,
}: Props) {
  const [tempSelectedCategory, setTempSelectedCategory] =
    useState<SadaqahJariyahCategoryId | null>(null);

  const selected = SADAQAH_JARIYAH_CATEGORIES.find(
    (c) => c.id === selectedCategory,
  )!;
  const menuOptions = SADAQAH_JARIYAH_CATEGORIES.filter(
    (c) => c.id !== selectedCategory,
  );

  // One font size for every label in this dropdown (driven by the longest).
  const labelScale = useUniformDropdownLabelScale(
    SADAQAH_JARIYAH_CATEGORIES.map((c) => c.label),
    { trigger: styles.dropdownLabel, item: styles.radioLabel },
  );
  // Menu ends 3pt above the flow card bottom edge; extra options scroll.
  const { menuRef, onMenuLayout, menuMaxHeight, isFitReady } =
    useFlowCardMenuFit(isOpen);

  return (
    <View style={styles.container}>
      {labelScale.measureLayer}
      <TouchableOpacity
        style={styles.dropdown}
        onPress={() => setIsOpen((v) => !v)}
        activeOpacity={0.85}
      >
        <CategoryIcon id={selected.id} size={ms(19)} />
        <Text
          style={[styles.dropdownLabel, labelScale.fontStyle("trigger")]}
          numberOfLines={1}
          onLayout={labelScale.onSlotLayout("trigger")}
        >
          {selected.label}
        </Text>
        <Ionicons
          name={isOpen ? "chevron-up" : "chevron-down"}
          size={ms(16)}
          color={Colors.light.white}
        />
      </TouchableOpacity>

      {!isOpen ? (
        <Text style={styles.description} numberOfLines={3}>
          ({selected.description})
        </Text>
      ) : (
        <View
          ref={menuRef}
          onLayout={onMenuLayout}
          style={[
            styles.radioList,
            { maxHeight: menuMaxHeight },
            (!labelScale.isSlotMeasured("item") || !isFitReady) && {
              opacity: 0,
            },
          ]}
        >
          <ScrollView
            style={styles.radioScroll}
            contentContainerStyle={styles.radioScrollContent}
            showsVerticalScrollIndicator
            nestedScrollEnabled
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            {menuOptions.map((cat: SadaqahJariyahCategoryDef) => {
              const isChecked = cat.id === tempSelectedCategory;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.radioRow}
                  onPress={() => {
                    setTempSelectedCategory(cat.id);
                    setTimeout(() => {
                      onSelectCategory(cat.id);
                      setIsOpen(false);
                      setTempSelectedCategory(null);
                    }, 150);
                  }}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.radioCircle,
                      isChecked && styles.radioCircleChecked,
                    ]}
                  >
                    {isChecked ? <View style={styles.radioDot} /> : null}
                  </View>
                  <View style={styles.catIconCirclePlain}>
                    <CategoryIcon id={cat.id} size={DROPDOWN_ICON_SIZE} />
                  </View>
                  <Text
                    style={[styles.radioLabel, labelScale.fontStyle("item")]}
                    numberOfLines={1}
                    onLayout={labelScale.onSlotLayout("item")}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    marginTop: ms(16),
    position: "relative",
    zIndex: 20,
    // Height = trigger only so open/close never shifts the card layout.
    alignSelf: "stretch",
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(8),
    backgroundColor: "transparent",
    borderRadius: ms(6),
    paddingHorizontal: ms(10),
    paddingVertical: ms(4),
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  dropdownLabel: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.semiBold,
    fontSize: ms(13),
    fontWeight: "600",
  },
  description: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: Platform.OS === "android" ? -0.5 : 4,
    color: "rgba(255, 255, 255, 0.8)",
    fontFamily: fonts.primary.regular,
    fontSize: ms(10),
    lineHeight: ms(12),
    fontWeight: "400",
    textAlign: "left",
    // Flush with dropdown left edge (same as trigger).
    paddingHorizontal: 0,
  },
  /**
   * Figma 1:48629 styling (#081A2F, radius 4, 4 below the trigger). Height is
   * capped at runtime by useFlowCardMenuFit so it ends 3pt above the card edge.
   */
  radioList: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: ms(4),
    backgroundColor: Colors.light.blackBackground,
    borderRadius: ms(4),
    paddingVertical: ms(6),
    paddingHorizontal: ms(6),
    overflow: "hidden",
    zIndex: 999,
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  radioScroll: {
    // Shrinks to the measured menu cap; scrolls when options do not fit.
    flexShrink: 1,
  },
  radioScrollContent: {
    gap: MENU_ROW_GAP,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(4),
    height: MENU_ROW_HEIGHT,
  },
  radioCircle: {
    width: RADIO_SIZE,
    height: RADIO_SIZE,
    borderRadius: RADIO_SIZE / 2,
    borderWidth: 1.5,
    borderColor: Colors.light.grey,
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleChecked: {
    borderColor: Colors.light.green,
  },
  radioDot: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(3.5),
    backgroundColor: Colors.light.green,
  },
  catIconCirclePlain: {
    width: ms(18),
    height: ms(18),
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  /** Figma: SF Pro Text Medium 14 / 18, tracking -0.5. */
  radioLabel: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(14),
    lineHeight: ms(18),
    letterSpacing: -0.5,
    fontWeight: "500",
  },
});
