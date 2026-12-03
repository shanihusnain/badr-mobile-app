import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useUniformDropdownLabelScale } from "./useUniformDropdownLabelScale";
import { useFlowCardMenuFit } from "./useFlowCardMenuFit";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { FlowCardFoodReliefIcon } from "@/assets/icons/FlowCardFoodReleifIcon";
import {
  VolunteeringCategoryId,
  VolunteeringCategoryDef,
  VOLUNTEERING_CATEGORIES,
} from "../volunteeringCategories";
import { ms } from "@/src/utils/responsive";

type Props = {
  selectedCategory: VolunteeringCategoryId;
  onSelectCategory: (id: VolunteeringCategoryId) => void;
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

/** Visible rows in the open menu (same as Lillah: two at a time, scroll for rest). */
const MENU_ROW_HEIGHT = ms(25);

function CategoryIcon({
  id,
  size = 18,
}: {
  id: VolunteeringCategoryId;
  size?: number;
}) {
  if (id === "distributing-food") {
    return <FlowCardFoodReliefIcon size={size} color={Colors.light.white} />;
  }
  const def = VOLUNTEERING_CATEGORIES.find((c) => c.id === id);
  return (
    <MaterialCommunityIcons
      name={(def?.icon as any) ?? "help-circle-outline"}
      size={size}
      color={Colors.light.white}
    />
  );
}

export function VolunteeringCategoryStep({
  selectedCategory,
  onSelectCategory,
  isOpen,
  setIsOpen,
}: Props) {
  const [tempSelectedCategory, setTempSelectedCategory] =
    useState<VolunteeringCategoryId | null>(null);

  const selected = VOLUNTEERING_CATEGORIES.find(
    (c) => c.id === selectedCategory,
  )!;
  const menuOptions = VOLUNTEERING_CATEGORIES.filter(
    (c) => c.id !== selectedCategory,
  );

  // One font size for every label in this dropdown (driven by the longest).
  const labelScale = useUniformDropdownLabelScale(
    VOLUNTEERING_CATEGORIES.map((c) => c.label),
    { trigger: styles.dropdownLabel, item: styles.radioLabel },
  );
  // Menu ends 3pt above the flow card bottom edge; extra options scroll.
  const { menuRef, onMenuLayout, menuMaxHeight, isFitReady } =
    useFlowCardMenuFit(isOpen);

  return (
    <View style={styles.container}>
      {labelScale.measureLayer}
      {/* Trigger stays fixed; subtext + menu overlay below so layout never jumps. */}
      <TouchableOpacity
        style={styles.dropdown}
        onPress={() => setIsOpen((v) => !v)}
        activeOpacity={0.85}
      >
        <CategoryIcon id={selected.id} size={ms(18)} />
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
            {menuOptions.map((cat: VolunteeringCategoryDef) => {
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
                    <CategoryIcon id={cat.id} size={ms(18)} />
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
    marginTop: ms(14),
    position: "relative",
    zIndex: 20,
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
    lineHeight: ms(14),
    fontWeight: "400",
    textAlign: "left",
    paddingHorizontal: 0,
  },
  radioList: {
    position: "absolute",
    top: "100%",
    left: 0,
    right: 0,
    marginTop: Platform.OS === "android" ? 0.3 : 2,
    backgroundColor: Colors.light.blackBackground,
    borderRadius: ms(8),
    paddingVertical: ms(3.5),
    zIndex: 999,
    elevation: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    overflow: "hidden",
  },
  radioScroll: {
    // Shrinks to the measured menu cap; scrolls when options do not fit.
    flexShrink: 1,
  },
  radioScrollContent: {
    paddingBottom: 0,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(8),
    height: MENU_ROW_HEIGHT,
    paddingHorizontal: ms(10),
  },
  radioCircle: {
    width: ms(14),
    height: ms(14),
    borderRadius: ms(7),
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
    width: ms(20),
    height: ms(20),
    alignItems: "center",
    justifyContent: "center",
  },
  radioLabel: {
    flex: 1,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontSize: ms(12),
    fontWeight: "500",
  },
});
