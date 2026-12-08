import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import Ionicons from "@expo/vector-icons/Ionicons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { IbadhasPrayerProgressCardsIcon } from "@/assets/icons/IbadhasPrayerProgressCardsIcon";
import { IbadhasQuranProgressCardsIcon } from "@/assets/icons/IbadhasQuranProgressCardsIcon";
import { IbadhasFastingProgressCardsIcon } from "@/assets/icons/IbadhasFastingProgressCardsIcon";
import { FlowCardHandHeartIcon } from "@/assets/icons/FlowCardHandHeartIcon";
import { useRouter } from "expo-router";
import { IbadahsProgressCard } from "./IbadahsProgressCard";
import {
  DetailedIbadahsProgressCard,
  getDetailedIbadahIcon,
} from "./DetailedIbadahsProgressCards";
import { getGoalById, type GoalId } from "./goalsData";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import { useGetGoalCycleCategories } from "@/src/api/queries/useGetGoalCycleCategories";
import { useGetGoalCycleCategoryGoals } from "@/src/api/queries/useGetGoalCycleCategoryGoals";
import {
  goalTypeToGoalId,
  formatDailyProgressGoalSubtitle,
  toUiIbadahCategory,
  type UiIbadahCategory,
} from "@/src/utils/goalCycleCategoryMap";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import {
  getFigmaForcedSmallCapsTextStyle,
  prepareFigmaForcedSmallCapsText,
} from "@/src/utils/figmaTypography";
import { ms } from "@/src/utils/responsive";
import {
  BOTTOM_SHEET_CONTENT_PADDING_BOTTOM,
  BottomSheetViewportHeightContext,
} from "@/components/molecules/BottomSheetWrapper";

type ViewType = "main" | "categories" | "detail";

type Props = {
  onClose?: () => void;
  /** True while the sheet is snapped open. A true → false change is a dismiss. */
  isOpen?: boolean;
  /** Re-open on select-goal after returning from the logging screen. */
  resumeTarget?: {
    view: "detail";
    category: string;
    goalId?: string;
  } | null;
  onResumeConsumed?: () => void;
};

const CATEGORY_ICON_COLOR: Record<UiIbadahCategory, string> = {
  PRAYER: Colors.light.ringPrayer,
  QURAN: Colors.light.ringQuran,
  FASTING: Colors.light.green,
  SADAQAH: Colors.light.ringSadaqah,
};

const LOADING_CATEGORY_KEYS: UiIbadahCategory[] = ["PRAYER", "QURAN"];

/** Temporarily hide until fasting/sadaqah progress APIs are ready. */
const HIDDEN_PROGRESS_CATEGORIES = new Set(["fasting", "sadaqah"]);

const DETAIL_LOADING_PLACEHOLDER_COUNT = 4;

/** listContainer + container + sheet scroll content bottom paddings. */
const LOADING_TRAILING_PADDING =
  ms(20) + ms(8) + BOTTOM_SHEET_CONTENT_PADDING_BOTTOM;

function getCategoryGoalIcon(category: UiIbadahCategory, color: string) {
  switch (category) {
    case "QURAN":
      return <Ionicons name="book" size={ms(18)} color={color} />;
    case "FASTING":
      return (
        <MaterialCommunityIcons name="food-off" size={ms(18)} color={color} />
      );
    case "SADAQAH":
      return (
        <FontAwesome6 name="hand-holding-heart" size={ms(16)} color={color} />
      );
    case "PRAYER":
    default:
      return <FontAwesome6 name="person-praying" size={ms(18)} color={color} />;
  }
}

function getCategoryCardIcon(category: UiIbadahCategory) {
  switch (category) {
    case "QURAN":
      return (
        <IbadhasQuranProgressCardsIcon
          color={Colors.light.white}
          size={ms(20)}
        />
      );
    case "FASTING":
      return (
        <IbadhasFastingProgressCardsIcon
          color={Colors.light.white}
          size={ms(20)}
        />
      );
    case "SADAQAH":
      return <FlowCardHandHeartIcon color={Colors.light.white} size={ms(20)} />;
    case "PRAYER":
    default:
      return (
        <IbadhasPrayerProgressCardsIcon
          color={Colors.light.white}
          size={ms(20)}
        />
      );
  }
}

export const DailyProgressBottomSheet = ({
  onClose,
  isOpen = false,
  resumeTarget,
  onResumeConsumed,
}: Props) => {
  const router = useRouter();
  const { t, i18n } = useTypedTranslation();
  const { height: windowHeight } = useWindowDimensions();
  /** Sheet body height visible above the bottom tab bar at the current snap. */
  const sheetViewportHeight = useContext(BottomSheetViewportHeightContext);
  /** Y where the list body starts (below the header), within the sheet content. */
  const [listTopY, setListTopY] = useState(0);
  const handleListLayout = useCallback((e: LayoutChangeEvent) => {
    const next = Math.round(e.nativeEvent.layout.y);
    setListTopY((prev) => (prev === next ? prev : next));
  }, []);
  /**
   * Loader fills from below the header to the visible bottom edge of the sheet
   * (top of the tab bar, at whichever snap it rests on), so the spinner is
   * centered in what the user sees, never counting the tab bar. Trailing
   * paddings are cancelled with a negative margin so nothing scrolls.
   */
  const loadingHeight =
    sheetViewportHeight > 0 && listTopY > 0
      ? Math.max(ms(120), sheetViewportHeight - listTopY)
      : Math.max(ms(280), Math.round(windowHeight * 0.6));
  const loadingContainerStyle = [
    styles.loadingContainer,
    { height: loadingHeight, marginBottom: -LOADING_TRAILING_PADDING },
  ];
  const [currentView, setCurrentView] = useState<ViewType>("main");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [selectedDetailCard, setSelectedDetailCard] = useState<string | null>(
    null,
  );
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!wasOpen || isOpen) return;
    setCurrentView("main");
    setSelectedCategory(null);
    setSelectedCard(null);
    setSelectedDetailCard(null);
  }, [isOpen]);

  useEffect(() => {
    if (!resumeTarget?.category || resumeTarget.view !== "detail") return;
    setSelectedCategory(resumeTarget.category);
    setSelectedCard(resumeTarget.category);
    setSelectedDetailCard(resumeTarget.goalId ?? null);
    setCurrentView("detail");
    onResumeConsumed?.();
  }, [resumeTarget, onResumeConsumed]);

  const { data: categorySummaries = [], isLoading: isCategoriesLoading } =
    useGetGoalCycleCategories({
      enabled: currentView === "categories" || currentView === "detail",
    });

  const { data: categoryGoals, isLoading: isCategoryGoalsLoading } =
    useGetGoalCycleCategoryGoals(selectedCategory, {
      enabled: currentView === "detail" && !!selectedCategory,
    });

  const categories = useMemo(() => {
    const titleMap: Record<UiIbadahCategory, string> = {
      PRAYER: t("homeScreen.prayerCategory"),
      QURAN: t("homeScreen.quranCategory"),
      FASTING: t("homeScreen.fastingCategory"),
      SADAQAH: t("homeScreen.sadaqahCategory"),
    };

    if (isCategoriesLoading) {
      return LOADING_CATEGORY_KEYS.map((uiCategory) => ({
        key: uiCategory.toLowerCase(),
        uiCategory,
        title: titleMap[uiCategory],
        subtitle: "---",
        icon: getCategoryCardIcon(uiCategory),
        iconBgColor: Colors.light.ibadahIconCircleBg,
        percentage: "0%",
        progressColor: CATEGORY_ICON_COLOR[uiCategory],
        loading: true,
      }));
    }

    return categorySummaries.flatMap((item) => {
      const categoryKey = String(item.category ?? "").toLowerCase();
      // if (HIDDEN_PROGRESS_CATEGORIES.has(categoryKey)) return [];
      const uiCategory = toUiIbadahCategory(item.category);
      const total = item.totalGoals ?? 0;
      if (!uiCategory || total <= 0) return [];
      return [
        {
          key: categoryKey,
          uiCategory,
          title: titleMap[uiCategory],
          subtitle: `${total} ${total === 1 ? "goal" : "goals"}`,
          icon: getCategoryCardIcon(uiCategory),
          iconBgColor: Colors.light.ibadahIconCircleBg,
          percentage: `${Math.round(item.completedPct ?? 0)}%`,
          progressColor: CATEGORY_ICON_COLOR[uiCategory],
          loading: false,
        },
      ];
    });
  }, [categorySummaries, isCategoriesLoading, t]);

  const selectedCategoryTotalGoals = useMemo(() => {
    if (!selectedCategory) return DETAIL_LOADING_PLACEHOLDER_COUNT;
    const match = categorySummaries.find(
      (item) => item.category.toLowerCase() === selectedCategory.toLowerCase(),
    );
    const total = match?.totalGoals ?? 0;
    return total > 0 ? total : DETAIL_LOADING_PLACEHOLDER_COUNT;
  }, [categorySummaries, selectedCategory]);

  const detailGoals = useMemo(() => {
    if (isCategoryGoalsLoading) {
      return Array.from({ length: selectedCategoryTotalGoals }, (_, index) => ({
        goalId: `loading-${index}` as GoalId,
        title: "---",
        subtitleCount: "---",
        subtitleLabel: "",
        percentage: "0%",
        titleFontSize: undefined as number | undefined,
        loading: true,
      }));
    }

    const goals = categoryGoals?.goals ?? [];
    const categorySlug = selectedCategory ?? "";
    return goals.flatMap((goal) => {
      const goalId = goalTypeToGoalId(categorySlug, goal.goalType);
      const target = goal.target ?? 0;
      if (!goalId || target <= 0) return [];

      // Title is owned by the backend: render `displayName` as-is (no local
      // overrides / translations), same as the My Dashboard widget `name`.
      const title = goal.displayName?.trim() ?? "";
      const { subtitleCount, subtitleLabel } =
        formatDailyProgressGoalSubtitle(goal);

      return [
        {
          goalId,
          title,
          subtitleCount,
          subtitleLabel,
          percentage: `${Math.round(goal.completedPct ?? 0)}%`,
          titleFontSize: getGoalById(goalId)?.titleFontSize,
          loading: false,
        },
      ];
    });
  }, [
    categoryGoals?.goals,
    isCategoryGoalsLoading,
    selectedCategory,
    selectedCategoryTotalGoals,
  ]);
  const selectedUiCategory = selectedCategory
    ? toUiIbadahCategory(selectedCategory)
    : null;

  const getCategoryTitle = (apiCategory: string): string => {
    const ui = toUiIbadahCategory(apiCategory);
    const map: Record<UiIbadahCategory, string> = {
      PRAYER: t("homeScreen.selectPrayerGoal"),
      QURAN: t("homeScreen.selectQuranGoal"),
      FASTING: t("homeScreen.selectFastingGoal"),
      SADAQAH: t("homeScreen.selectSadaqahGoal"),
    };
    return ui ? map[ui] : "";
  };

  const handleBack = () => {
    if (currentView === "detail") {
      setCurrentView("categories");
      setSelectedDetailCard(null);
    } else if (currentView === "categories") {
      setCurrentView("main");
      setSelectedCategory(null);
      setSelectedCard(null);
    } else {
      onClose?.();
    }
  };

  const handleCategoryPress = (categoryKey: string) => {
    setSelectedCard(categoryKey);
    setSelectedCategory(categoryKey);
    setCurrentView("detail");
  };

  const handleGoalPress = (goalId: GoalId) => {
    // Keep selection + sheet open under the push so the green border stays
    // and home does not flash. Back restores via fromDailyProgress return.
    setSelectedDetailCard(goalId);
    router.push({
      pathname: "/goalprogressloggingscreen/[goalId]" as any,
      params: {
        goalId,
        fromDailyProgress: "1",
        ...(selectedCategory
          ? { dailyProgressCategory: selectedCategory }
          : {}),
      },
    });
  };

  const getTitle = (): string => {
    if (currentView === "main") return t("homeScreen.logDailyProgress");
    if (currentView === "categories") return t("homeScreen.selectCategory");
    if (currentView === "detail" && selectedCategory)
      return getCategoryTitle(selectedCategory);
    return "";
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        {currentView === "main" ? (
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons name="close" size={ms(20)} color={Colors.light.white} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.headerBackButton}
            onPress={handleBack}
            activeOpacity={0.7}
          >
            <Ionicons
              name={i18n.language === "ar" ? "chevron-forward" : "chevron-back"}
              size={ms(22)}
              color={Colors.light.white}
            />
          </TouchableOpacity>
        )}
        <Text style={styles.sheetTitle}>{getTitle()}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {currentView === "main" && (
        <View style={styles.mainViewContainer}>
          <TouchableOpacity
            style={styles.mainCard}
            onPress={() => setCurrentView("categories")}
            activeOpacity={0.7}
          >
            <View style={styles.mainCardLeft}>
              <View style={styles.gridIconWrapper}>
                <Ionicons
                  name="grid"
                  size={ms(18)}
                  color={Colors.light.white}
                />
              </View>
              <Text style={styles.mainCardTitle}>
                {prepareFigmaForcedSmallCapsText(
                  t("homeScreen.selectCategory"),
                )}
              </Text>
            </View>
            <Ionicons
              name={i18n.language === "ar" ? "chevron-back" : "chevron-forward"}
              size={ms(20)}
              color={Colors.light.white}
            />
          </TouchableOpacity>
        </View>
      )}

      {currentView === "categories" && (
        <View style={styles.listContainer} onLayout={handleListLayout}>
          {isCategoriesLoading ? (
            <View style={loadingContainerStyle}>
              <LoadingComponent size="large" style={styles.loadingSpinner} />
            </View>
          ) : (
            categories.map((category) => (
              <IbadahsProgressCard
                key={category.key}
                title={category.title}
                subtitle={category.subtitle}
                icon={category.icon}
                iconBgColor={category.iconBgColor}
                percentage={category.percentage}
                progressColor={category.progressColor}
                isSelected={selectedCard === category.key}
                loading={category.loading}
                onPress={
                  category.loading
                    ? undefined
                    : () => handleCategoryPress(category.key)
                }
              />
            ))
          )}
        </View>
      )}

      {currentView === "detail" && selectedUiCategory && (
        <View style={styles.listContainer} onLayout={handleListLayout}>
          {isCategoryGoalsLoading ? (
            <View style={loadingContainerStyle}>
              <LoadingComponent size="large" style={styles.loadingSpinner} />
            </View>
          ) : (
            detailGoals.map((goal) => (
              <DetailedIbadahsProgressCard
                key={goal.goalId}
                category={selectedUiCategory}
                title={goal.title}
                subtitleCount={goal.subtitleCount}
                subtitleLabel={goal.subtitleLabel}
                titleFontSize={goal.titleFontSize}
                centerIconOnMultiLine={
                  selectedUiCategory === "QURAN" ||
                  goal.goalId?.startsWith("quran-")
                }
                icon={
                  goal.loading
                    ? getCategoryGoalIcon(
                        selectedUiCategory,
                        CATEGORY_ICON_COLOR[selectedUiCategory],
                      )
                    : selectedUiCategory === "PRAYER" ||
                        selectedUiCategory === "QURAN" ||
                        selectedUiCategory === "FASTING" ||
                        selectedUiCategory === "SADAQAH"
                      ? getDetailedIbadahIcon(goal.goalId, Colors.light.white)
                      : getCategoryGoalIcon(
                          selectedUiCategory,
                          CATEGORY_ICON_COLOR[selectedUiCategory],
                        )
                }
                iconBgColor={Colors.light.ibadahIconCircleBg}
                percentage={goal.percentage}
                progressColor={CATEGORY_ICON_COLOR[selectedUiCategory]}
                isSelected={selectedDetailCard === goal.goalId}
                loading={goal.loading}
                onPress={
                  goal.loading
                    ? undefined
                    : () => {
                        setSelectedDetailCard(goal.goalId);
                        handleGoalPress(goal.goalId);
                      }
                }
              />
            ))
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: ms(8),
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: ms(28),
  },
  headerSpacer: { width: ms(36) },
  headerBackButton: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: Colors.light.buttonBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButton: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    backgroundColor: Colors.light.buttonBackground,
    justifyContent: "center",
    alignItems: "center",
  },
  sheetTitle: {
    color: Colors.light.white,
    fontSize: ms(14),
    fontFamily: fonts.primary.semiBold,
    fontWeight: "600",
    textAlign: "center",
    flex: 1,
    letterSpacing: 0.5,
  },
  mainViewContainer: { paddingBottom: ms(20) },
  mainCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.light.greybuttonBackground,
    borderRadius: ms(12),
    paddingHorizontal: ms(16),
    paddingVertical: ms(18),
  },
  mainCardLeft: { flexDirection: "row", alignItems: "center" },
  gridIconWrapper: {
    width: ms(30),
    height: ms(30),
    borderRadius: ms(15),
    backgroundColor: Colors.light.selectcategory,
    alignItems: "center",
    justifyContent: "center",
  },
  mainCardTitle: {
    marginLeft: ms(14),
    // Prior style: fontSize 15 / lineHeight 18.
    ...getFigmaForcedSmallCapsTextStyle({
      fontSize: ms(15),
      lineHeight: ms(18),
      letterSpacing: 0,
      color: Colors.light.white,
    }),
  },
  listContainer: { paddingBottom: ms(20) },
  loadingContainer: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  /** Override LoadingComponent's flex:1 so it centers in the sheet body. */
  loadingSpinner: {
    flex: 0,
    alignSelf: "center",
    // Sit slightly above true center — reads better optically in the sheet.
    transform: [{ translateY: -ms(40) }],
  },
});
