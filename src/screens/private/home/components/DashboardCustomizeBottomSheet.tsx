import React, { forwardRef, useCallback, useMemo, useState } from "react";
import { StyleSheet, Text, View, type ViewProps } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
} from "react-native-reanimated";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import BottomSheet, {
  BottomSheetFlatList,
  BottomSheetFooter,
} from "@gorhom/bottom-sheet";
import type { BottomSheetFooterProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetFooter/types";
import { Pressable, ScrollView } from "react-native-gesture-handler";
import { BottomSheetWrapper } from "@/components/molecules/BottomSheetWrapper";
import { Colors } from "@/constants/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { Tabs } from "@/components/atoms/Tabs";
import { SwipeToDeleteRow } from "./SwipeToDeleteRow";
import { fonts } from "@/assets/fonts";
import { AddGoalIcon, EqualSign } from "@/assets/icons";
import { Entypo } from "@expo/vector-icons";
import PrimaryButton from "@/components/atoms/Primary-button";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TopSpace } from "@/components/atoms/TopSpace";
import {
  DashboardCategoryType,
  useGetDashboardCustomisationData,
  type DashboardApiTab,
  type DashboardCustomizeWidget,
} from "@/src/api/queries/useGetDataForDashboardCustomisation";
import { useAddHomeDashboardWidget } from "@/src/api/mutations/useAddHomeDashboardWidget";
import { useRemoveHomeDashboardWidget } from "@/src/api/mutations/useRemoveHomeDashboardWidget";
import {
  DASHBOARD_CUSTOMIZE_FALLBACK_TABS,
  TIME_SPENT_WIDGET_KEY,
  getDashboardWidgetCatalogEntry,
  isCustomizableDashboardWidgetKey,
} from "../dashboardWidgetCatalog";
import { getDetailedIbadahIcon } from "./DetailedIbadahsProgressCards";
import { goalTypeToGoalId } from "@/src/utils/goalCycleCategoryMap";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { TimeSpentMoreTabDashboardIcon } from "@/assets/icons/TimeSpentMoreTabDashboardIcon";

export type DashboardCategory =
  | "Prayer"
  | "Quran"
  | "Fasting"
  | "Sadaqah"
  | "Time Spent";

export type DashboardCustomizeSettings = {
  items: Array<{
    key: string;
    category: string | null;
    title: string;
  }>;
};

type Props = {
  onClose: () => void;
  onTimeSpentPress: () => void;
  onSave?: (settings: DashboardCustomizeSettings) => void;
  onChange?: (index: number) => void;
};

type ActiveDashboardItem = {
  key: string;
  name: string;
  category: string | null;
};

function normalizeApiTab(tab: string | null | undefined): DashboardApiTab {
  const key = String(tab ?? "ALL")
    .trim()
    .toUpperCase();
  if (
    key === DashboardCategoryType.PRAYER ||
    key === DashboardCategoryType.QURAN ||
    key === DashboardCategoryType.FASTING ||
    key === DashboardCategoryType.SADAQAH ||
    key === DashboardCategoryType.TIME_SPENT
  ) {
    return key;
  }
  return DashboardCategoryType.ALL;
}

/** My Dashboard / Add filter tabs supported by the customize endpoint. */
function isCustomizeFilterTab(tab: DashboardApiTab | string): boolean {
  const key = normalizeApiTab(tab);
  return (
    key === DashboardCategoryType.ALL ||
    key === DashboardCategoryType.PRAYER ||
    key === DashboardCategoryType.QURAN ||
    key === DashboardCategoryType.FASTING ||
    key === DashboardCategoryType.SADAQAH ||
    key === DashboardCategoryType.TIME_SPENT
  );
}

function mapActiveWidget(
  widget: DashboardCustomizeWidget,
): ActiveDashboardItem | null {
  const key = String(widget.key ?? "")
    .trim()
    .toUpperCase();
  if (!key || !isCustomizableDashboardWidgetKey(key)) return null;
  const catalog = getDashboardWidgetCatalogEntry(key);
  return {
    key,
    name: String(widget.name ?? "").trim() || catalog?.name || key,
    // Time Spent always belongs to its own tab, whatever category it carries.
    category:
      key === TIME_SPENT_WIDGET_KEY
        ? DashboardCategoryType.TIME_SPENT
        : (widget.category ?? catalog?.category ?? null),
  };
}

const CUSTOMIZE_ITEM_ICON_SIZE = 19;

/** Same goal-level glyph as home categories / ibadah detail. */
function resolveCustomizeItemIcon(item: ActiveDashboardItem): React.ReactNode {
  if (item.key === TIME_SPENT_WIDGET_KEY) {
    return (
      <TimeSpentMoreTabDashboardIcon
        size={CUSTOMIZE_ITEM_ICON_SIZE}
        color={Colors.light.white}
      />
    );
  }
  const category = String(item.category ?? "")
    .trim()
    .toLowerCase();
  const goalId = category ? goalTypeToGoalId(category, item.key) : null;
  if (goalId) {
    return getDetailedIbadahIcon(
      goalId,
      Colors.light.white,
      CUSTOMIZE_ITEM_ICON_SIZE,
    );
  }
  return (
    <FontAwesome6
      name="person-praying"
      size={CUSTOMIZE_ITEM_ICON_SIZE}
      color={Colors.light.white}
    />
  );
}

function getFilterTabTranslationKey(tabKey: string): string {
  const keyMap: Record<string, string> = {
    ALL: "homeScreen.filterAll",
    PRAYER: "homeScreen.filterPrayer",
    QURAN: "homeScreen.filterQuran",
    FASTING: "homeScreen.filterFasting",
    SADAQAH: "homeScreen.filterSadaqah",
    TIME_SPENT: "homeScreen.filterTimeSpent",
  };
  return keyMap[tabKey] || tabKey;
}

type CategoryTabsScrollProps = {
  tabs: { key: string; label: string }[];
  selectedTab: DashboardApiTab;
  onSelectTab: (key: DashboardApiTab) => void;
  keyPrefix: string;
};

function CategoryTabsScroll({
  tabs,
  selectedTab,
  onSelectTab,
  keyPrefix,
}: CategoryTabsScrollProps) {
  const { t } = useTypedTranslation();

  return (
    <ScrollView
      horizontal
      style={styles.categoryFilterScroll}
      contentContainerStyle={styles.categoryFilterContent}
      showsHorizontalScrollIndicator={false}
      nestedScrollEnabled
      scrollEventThrottle={16}
      directionalLockEnabled
      keyboardShouldPersistTaps="handled"
    >
      {tabs.map((tab) => {
        const tabKey = normalizeApiTab(tab.key);
        const labelKey = getFilterTabTranslationKey(tabKey);
        const translated = t(labelKey as any);
        const label =
          translated === labelKey ? tab.label?.trim() || tabKey : translated;
        const selectedLabelKey = getFilterTabTranslationKey(selectedTab);
        const selectedTranslated = t(selectedLabelKey as any);
        const selectedLabel =
          selectedTranslated === selectedLabelKey
            ? selectedTab
            : selectedTranslated;
        return (
          <Tabs
            key={`${keyPrefix}-${tabKey}`}
            label={label}
            onPress={() => onSelectTab(tabKey)}
            selectedTab={selectedLabel}
            tabStyle={
              keyPrefix === "dashboard" ? styles.dashboardCategoryTab : undefined
            }
          />
        );
      })}
    </ScrollView>
  );
}

export const DashboardCustomizeBottomSheet = forwardRef<BottomSheet, Props>(
  function DashboardCustomizeBottomSheet(
    { onClose, onTimeSpentPress, onSave, onChange },
    ref,
  ) {
    const safeAreaInsets = useSafeAreaInsets();
    const { t } = useTypedTranslation();
    const [selectedDashboardTab, setSelectedDashboardTab] =
      useState<DashboardApiTab>(DashboardCategoryType.ALL);
    const [openRowId, setOpenRowId] = useState<string | null>(null);

    // One tab row filters both lists, as in the design: the backend returns
    // "My Dashboard" and "Add to My Dashboard" for the selected tab.
    const { data: customizeData, isFetching } =
      useGetDashboardCustomisationData(selectedDashboardTab);
    // Keeps the tab labels and titles in place while another tab loads.
    const { data: allCustomizeData } = useGetDashboardCustomisationData(
      DashboardCategoryType.ALL,
    );

    // Both mutations update the cached lists optimistically (instant UI).
    const { mutate: addWidget } = useAddHomeDashboardWidget();
    const { mutate: removeWidget } = useRemoveHomeDashboardWidget();

    const tabs = useMemo(() => {
      const sourceTabs =
        customizeData?.tabs ??
        allCustomizeData?.tabs ??
        DASHBOARD_CUSTOMIZE_FALLBACK_TABS;
      if (Array.isArray(sourceTabs) && sourceTabs.length > 0) {
        return sourceTabs
          .map((tab) => ({
            key: normalizeApiTab(tab.key),
            label: String(tab.label ?? tab.key ?? "").trim() || String(tab.key),
          }))
          .filter((tab) => isCustomizeFilterTab(tab.key));
      }
      return DASHBOARD_CUSTOMIZE_FALLBACK_TABS;
    }, [allCustomizeData?.tabs, customizeData?.tabs]);

    const activeItems = useMemo(() => {
      const widgets = customizeData?.myDashboard ?? [];
      return widgets
        .map(mapActiveWidget)
        .filter((item): item is ActiveDashboardItem => item != null);
    }, [customizeData?.myDashboard]);

    const addPoolItems = useMemo(() => {
      const widgets = customizeData?.addToMyDashboard ?? [];
      return widgets
        .map(mapActiveWidget)
        .filter((item): item is ActiveDashboardItem => item != null);
    }, [customizeData?.addToMyDashboard]);

    const handleDelete = useCallback(
      (rowId: string) => {
        setOpenRowId(null);
        removeWidget({ key: rowId, tab: selectedDashboardTab });
      },
      [removeWidget, selectedDashboardTab],
    );

    const handleAddItem = useCallback(
      (entry: ActiveDashboardItem) => {
        addWidget({ key: entry.key, tab: selectedDashboardTab });
      },
      [addWidget, selectedDashboardTab],
    );

    const sheetTitle =
      customizeData?.title?.trim() ||
      allCustomizeData?.title?.trim() ||
      t("homeScreen.customizeDashboard");
    const addSectionTitle =
      customizeData?.addSectionTitle?.trim() ||
      allCustomizeData?.addSectionTitle?.trim() ||
      t("homeScreen.addToDashboard");
    const saveLabel =
      customizeData?.saveLabel?.trim() ||
      allCustomizeData?.saveLabel?.trim() ||
      "Save";

    const handleSwipeOpen = useCallback((rowId: string | null) => {
      setOpenRowId(rowId);
    }, []);

    const handleSave = useCallback(() => {
      onSave?.({
        items: activeItems.map((item) => ({
          key: item.key,
          category: item.category,
          title: item.name,
        })),
      });
      onClose();
    }, [activeItems, onClose, onSave]);

    const renderFooter = useCallback(
      (props: BottomSheetFooterProps) => (
        <BottomSheetFooter
          {...props}
          bottomInset={Math.max(0, safeAreaInsets.bottom - 8)}
        >
          <View style={styles.saveFooter}>
            <PrimaryButton
              text={saveLabel}
              onPress={handleSave}
              disabled={activeItems.length === 0 && !isFetching}
              style={styles.saveButton}
            />
          </View>
        </BottomSheetFooter>
      ),
      [
        activeItems.length,
        handleSave,
        isFetching,
        safeAreaInsets.bottom,
        saveLabel,
      ],
    );

    const renderDashboardItem = useCallback(
      ({ item }: { item: ActiveDashboardItem }) => {
        const keyBase = item.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");
        const titleKey = `homeScreen.dashboardItem_${keyBase}_title` as any;
        const translatedTitle =
          t(titleKey) === titleKey ? item.name : t(titleKey);

        return (
          <Animated.View
            style={styles.rowWrapper}
            entering={FadeIn.duration(180)}
            exiting={FadeOut.duration(150)}
          >
            <SwipeToDeleteRow
              rowId={item.key}
              onDelete={handleDelete}
              onSwipeOpen={handleSwipeOpen}
              openRowId={openRowId}
              contentStyle={[styles.listItem, styles.addListItem]}
            >
              <View style={styles.addListItemLeading}>
                <View style={styles.listItemIconCircle}>
                  {resolveCustomizeItemIcon(item)}
                </View>
                <Text style={styles.listItemTitle}>
                  {prepareFigmaForcedSmallCapsText(translatedTitle)}
                </Text>
              </View>
              <View style={styles.trailingActions}>
                {item.key === TIME_SPENT_WIDGET_KEY ? (
                  <TimeSpentChartButton onPress={onTimeSpentPress} />
                ) : null}
                <View style={styles.equalSignWrap}>
                  <EqualSign />
                </View>
              </View>
            </SwipeToDeleteRow>
          </Animated.View>
        );
      },
      [handleDelete, handleSwipeOpen, onTimeSpentPress, openRowId, t],
    );

    const ListHeaderComponent = useCallback(
      () => (
        <>
          <View style={styles.header}>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={21} color={Colors.light.white} />
            </Pressable>
            <Text style={styles.headerTitle}>{sheetTitle}</Text>
            <View style={styles.headerSpacer} />
          </View>
          <TopSpace top={42} />
          <Text style={styles.dashboardSectionTitle}>
            {t("homeScreen.myDashboard")}
          </Text>
          <TopSpace top={16} />
          <CategoryTabsScroll
            keyPrefix="dashboard"
            tabs={tabs}
            selectedTab={selectedDashboardTab}
            onSelectTab={setSelectedDashboardTab}
          />
          <TopSpace top={16} />
        </>
      ),
      [onClose, selectedDashboardTab, sheetTitle, t, tabs],
    );

    // Nothing left to add in this tab → no add section (design: Time Spent).
    const ListFooterComponent = useCallback(
      () =>
        addPoolItems.length === 0 ? null : (
          <View style={styles.addSection}>
            <View style={styles.addSectionDividerRow}>
              <Text style={styles.addSectionLabel}>{addSectionTitle}</Text>
              <View style={styles.addSectionDividerLine} />
            </View>
            <TopSpace top={16} />
            {addPoolItems.map((item) => {
              const keyBase = item.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
              const titleKey =
                `homeScreen.dashboardItem_${keyBase}_title` as any;
              const translatedTitle =
                t(titleKey) === titleKey ? item.name : t(titleKey);

              return (
                <Animated.View
                  key={item.key}
                  style={styles.rowWrapper}
                  entering={FadeIn.duration(180)}
                  exiting={FadeOut.duration(150)}
                  layout={ROW_LAYOUT_TRANSITION}
                >
                  <Pressable
                    style={[styles.listItem, styles.addListItem]}
                    onPress={() => handleAddItem(item)}
                  >
                    <View style={styles.addListItemLeading}>
                      <View style={styles.listItemIconCircle}>
                        {resolveCustomizeItemIcon(item)}
                      </View>
                      <Text style={styles.listItemTitle}>
                        {prepareFigmaForcedSmallCapsText(translatedTitle)}
                      </Text>
                    </View>
                    <View style={styles.trailingActions}>
                      {item.key === TIME_SPENT_WIDGET_KEY ? (
                        <TimeSpentChartButton onPress={onTimeSpentPress} />
                      ) : null}
                      <AddGoalIcon />
                    </View>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        ),
      [addPoolItems, addSectionTitle, handleAddItem, onTimeSpentPress, t],
    );

    return (
      <BottomSheetWrapper
        ref={ref}
        snapPoints={["80%", "92%"]}
        onClose={onClose}
        onChange={onChange}
        scrollable={false}
        footerComponent={renderFooter}
        bgColor={Colors.light.blackBackground}
      >
        <BottomSheetFlatList
          data={activeItems}
          keyExtractor={(item) => item.key}
          renderItem={renderDashboardItem}
          CellRendererComponent={AnimatedListCell}
          ListHeaderComponent={ListHeaderComponent}
          ListFooterComponent={ListFooterComponent}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          enableFooterMarginAdjustment
        />
      </BottomSheetWrapper>
    );
  },
);

const ROW_LAYOUT_TRANSITION = LinearTransition.duration(220);

/** Bar-chart shortcut on the Time Spent row: opens the Time Spent sheet. */
function TimeSpentChartButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} style={styles.chartButton}>
      <Ionicons
        name="bar-chart-outline"
        size={22}
        color={Colors.light.graylightshade}
      />
    </Pressable>
  );
}

/** FlatList cell that slides into place when a row above it is added/removed. */
function AnimatedListCell({ style, onLayout, children }: ViewProps) {
  return (
    <Animated.View
      style={style}
      onLayout={onLayout}
      layout={ROW_LAYOUT_TRANSITION}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
  },
  headerTitle: {
    color: Colors.light.white,
    fontSize: 14,
    fontFamily: fonts.primary.semiBold,
    lineHeight: 18,
    fontWeight: "600",
  },
  headerSpacer: {},
  dashboardSectionTitle: {
    marginHorizontal: 20,
    color: Colors.light.white,
    fontFamily: fonts.primary.medium,
    fontWeight: "500",
    fontSize: 18,
    lineHeight: 20,
  },
  closeButton: {
    alignItems: "center",
    justifyContent: "center",
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
  },
  categoryFilterScroll: {
    marginTop: 8,
    marginBottom: 8,
    flexGrow: 0,
    width: "100%",
  },
  categoryFilterContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 20,
    paddingRight: 16,
    flexGrow: 0,
  },
  dashboardCategoryTab: {
    paddingHorizontal: 16,
  },
  listContent: {
    paddingTop: 26,
    paddingBottom: 40,
  },
  saveFooter: {
    paddingHorizontal: 20,
    // paddingTop: 12,
    // paddingBottom: 16,
    backgroundColor: Colors.light.blackBackground,
    alignItems: "center",
  },
  saveButton: {
    width: "93%",
    alignSelf: "center",
  },
  rowWrapper: {
    marginBottom: 12,
    paddingHorizontal: 20,
  },
  listItem: {
    backgroundColor: Colors.light.greybuttonBackground,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  trailingActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 24,
    flexShrink: 0,
  },
  chartButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  equalSignWrap: {
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  addListItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.greybuttonBackground,
    paddingVertical: 16,
  },
  addListItemLeading: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minWidth: 0,
    marginRight: 12,
  },
  listItemIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.light.ibadahIconCircleBg,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    flexShrink: 0,
  },
  addActionCircle: {
    alignItems: "center",
    justifyContent: "center",
    width: 30,
    height: 30,
    borderColor: Colors.light.white,
    borderWidth: 3,
    borderRadius: 30,
  },
  listItemTitle: {
    flexShrink: 1,
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: 14,
      letterSpacing: 0.4,
      color: Colors.light.white,
    }),
  },
  addSection: {
    marginTop: 16,
    paddingBottom: 8,
  },
  addSectionDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
  },
  addSectionLabel: {
    color: Colors.light.graylightshade,
    fontSize: 12,
    fontWeight: "500",
    fontFamily: fonts.primary.medium,
  },
  addSectionDividerLine: {
    backgroundColor: Colors.light.graylightshade,
    height: 1,
    flex: 1,
  },
});
