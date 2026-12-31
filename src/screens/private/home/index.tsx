import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  type LayoutChangeEvent,
  ImageBackground,
  Pressable,
  RefreshControl,
  AppState,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import AntDesign from "@expo/vector-icons/AntDesign";
import Entypo from "@expo/vector-icons/Entypo";
import Ionicons from "@expo/vector-icons/Ionicons";
import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import { Colors } from "@/constants/theme";
import { useResetOnTabBlur } from "@/hooks/useResetOnTabBlur";
import { FlashIcon } from "@/assets/icons/FlashIcon";
import { CustomizeBadgeSettingIcon } from "@/assets/icons/CustomizeBadgeSettingIcon";
import { UpComingFajrIcon } from "@/assets/icons/UpComingFajrIcon";
import { UpComingDuhrIcon } from "@/assets/icons/UpComingDuhrIcon";
import { UpComingAsrIcon } from "@/assets/icons/UpComingAsrIcon";
import { UpComingMaghrebIcon } from "@/assets/icons/UpComingMaghrebIcon";
import { UpComingIshaIcon } from "@/assets/icons/UpComingIshaIcon";
import { SunriseIcon } from "@/assets/icons/SunriseIcon";
import { BadarNameLogo } from "@/assets/icons/BadarNameLogo";
import type { HomePrayerTimelineItem } from "@/src/api/queries/useGetDashboardDataForDate";
import { SwipeCardDeck } from "./components/SwipeCardDeck";
import type { ContainerCardData } from "./components/ContainerCard";
import { DailyProgressBottomSheet } from "./components/DailyProgressBottomSheet";
import BottomSheet from "@gorhom/bottom-sheet";
import { DaysTrackerContainer } from "@/components/molecules/DaysTrackerContainer";
import { NamazGoalBottomSheet } from "@/components/molecules/NamazGoalBottomSheet";

import { BottomSheetWrapper } from "@/components/molecules/BottomSheetWrapper";
import { DashboardCustomizeBottomSheet } from "./components/DashboardCustomizeBottomSheet";
import { useRouter, useFocusEffect } from "expo-router";
import { TopSpace } from "@/components/atoms/TopSpace";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { styles } from "./styles";
import { Tabs } from "@/components/atoms/Tabs";
import {
  DetailedIbadahsProgressCard,
  getDetailedIbadahIcon,
} from "./components/DetailedIbadahsProgressCards";
import {
  HOME_DASHBOARD_CATEGORY_COLOR,
  countTimeSpentWidgets,
  mapHomeDashboardGoalRows,
  resolveGoalVisibleCount,
  resolveHomeDashboardTabs,
  normalizeHomeDashboardTabKey,
} from "./mapHomeDashboard";
import {
  homeDashboardQueryOptions,
  useGetHomeDashboard,
} from "@/src/api/queries/useGetHomeDashboard";
import {
  TodayGoalProgressCard,
  TodayGoalProgressLoadingCard,
} from "./components/TodayGoalProgressCard";

/** Placeholder count while My Day loads with nothing cached for that day yet. */
const MY_DAY_GENERIC_LOADING_CARDS = 2;
import { consumeDailyProgressSheetReturn } from "./dailyProgressSheetReturn";
import { SwipeToDeleteRow } from "./components/SwipeToDeleteRow";
import {
  canExpandTodayGoalProgress,
  getDisplayedTodayGoalProgress,
} from "./todayGoalsProgress";
import {
  getVisibleMyDayEntries,
  mapMyDayEntries,
  resolveMyDayFilters,
} from "./mapMyDayDetails";
import { fonts } from "@/assets/fonts";
import {
  hometabcard,
  JournalCustomizeCardBackground,
} from "@/assets/images";
import { FastingOverviewCalendarSection } from "./components/FastingOverviewCalendarSection";
import { TimeSpentOverview } from "./components/TimeSpentOverview";
import { TimeSpentBottomSheet } from "./components/TimeSpentBottomSheet";
import { FilterIcon } from "@/assets/icons";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import { HomeFabSpeedDial } from "./components/HomeFabSpeedDial";
import { HomeGoalCycleCalendar } from "./components/HomeGoalCycleCalendar";
import { HomeCategoryRingsMorph } from "./components/HomeCategoryRingsMorph";
import { JournalingHistoryWeekDashboard } from "./components/JournalingHistoryWeekDashboard";
import { ObligatoryPrayersHomeSection } from "./components/ObligatoryPrayersHomeSection";
import Animated, {
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { consumeHomeScrollToTop } from "./homeScrollToTopRequest";
import { type JournalingDayProgress } from "./journalingHistory";
import {
  JOURNAL_PROMPT_QUERY_KEY,
  useGetJournalPrompt,
} from "@/src/api/queries/useGetJournalPrompt";
import { useDismissJournalPrompt } from "@/src/api/mutations/useDismissJournalPrompt";
import { useGetJournalPromptButton } from "@/src/api/queries/useGetJournalPromptButton";
import { useAuth } from "@/provider/useAuth";
import { Image } from "expo-image";
import {
  UI_CATEGORY_TO_API,
  type UiIbadahCategory,
} from "@/src/utils/goalCycleCategoryMap";
import { prepareFigmaForcedSmallCapsText } from "@/src/utils/figmaTypography";
import { useGetMyDayDetails } from "@/src/api/queries/useGetMyDayDetails";
import { useHandleToggleShowMyday } from "@/src/api/mutations/useHandleToggleShowMyday";
import { useDeleteMyDayEntry } from "@/src/api/mutations/useDeleteMyDayEntry";
import { useGetMe } from "@/src/api/queries/useGetMe";
import { useGetGoalCycleById } from "@/src/api/queries/useGetGoalCycleById";
import {
  addDays,
  clampDateKeyToRange,
  getMonthShortUpper,
  isYesterday,
  parseDateKey,
  startOfDay,
  toDateKey,
} from "@/src/screens/private/journalfilling/journalFillingDateUtils";
import WarningModal from "@/components/atoms/WarningModal";
import { ms } from "@/src/utils/responsive";
import {
  useGetDashboardDataForDate,
  type HomeDailyContentItem,
  type HomeDashboardCategory,
  type HomeJournalCard,
} from "@/src/api/queries/useGetDashboardDataForDate";
import { useSwipeGreetingCardHomeScreen } from "@/src/api/mutations/useSwipeGreetingCardHomeScreen";

type TextPart = { text: string; highlighted: boolean };

type CategoryItem = {
  title: string;
  /** API slug for DailyProgressBottomSheet (prayer | quran | fasting | sadaqah). */
  apiCategory: string;
  percentage: string;
  progressColor: string;
  tier: string;
};

function resolveHomeUiCategory(category: string): UiIbadahCategory | null {
  const key = category.trim().toUpperCase();
  if (
    key === "PRAYER" ||
    key === "QURAN" ||
    key === "FASTING" ||
    key === "SADAQAH"
  ) {
    return key;
  }
  return null;
}

type InspirationCard = {
  id: number;
  title: string;
  quote: string;
  reference: string;
};

/** Split trailing `(Reference)` from API `dailyContent[].text`. */
function splitDailyContentText(text: string): {
  quote: string;
  reference: string;
} {
  const trimmed = text.trim();
  const match = trimmed.match(/^(.*?)(\s*)(\([^()]+\))\s*$/);
  if (!match) {
    return { quote: trimmed, reference: "" };
  }
  return {
    quote: match[1].trim(),
    reference: match[3].trim(),
  };
}

function mapDailyContentToInspirationCards(
  items: HomeDailyContentItem[] | null | undefined,
): InspirationCard[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items
    .map((item, index) => {
      const title = item?.title?.trim() ?? "";
      const rawText = item?.text?.trim() ?? "";
      if (!title && !rawText) return null;
      const { quote, reference } = splitDailyContentText(rawText);
      return {
        id: index + 1,
        title,
        quote,
        reference,
      };
    })
    .filter((card): card is InspirationCard => card != null);
}

function mapJournalCardWeek(
  journalCard: HomeJournalCard | null | undefined,
): JournalingDayProgress[] {
  const week = journalCard?.week;
  if (!Array.isArray(week) || week.length === 0) return [];

  return week.map((day, index) => {
    const date = typeof day?.date === "string" ? day.date.trim() : "";
    const dayLabel =
      typeof day?.dayLabel === "string" ? day.dayLabel.trim() : "";
    const dayNumber =
      typeof day?.dayNumber === "number" && Number.isFinite(day.dayNumber)
        ? Math.round(day.dayNumber)
        : undefined;

    return {
      id: date || String(index + 1),
      day: dayLabel,
      date,
      loggedJournal: Boolean(day?.logged),
      isToday: Boolean(day?.isSelected),
      canLog: day?.canLog === true,
      dayNumber,
    };
  });
}

const SCREEN_CARD_WIDTH = Dimensions.get("window").width - 32;

/** Home ring order + colors; percentages come from dashboard categories. */
const HOME_CATEGORY_META: {
  uiCategory: UiIbadahCategory;
  title: string;
  progressColor: string;
}[] = [
  {
    uiCategory: "PRAYER",
    title: "PRAYERS",
    progressColor: Colors.light.ringPrayer,
  },
  {
    uiCategory: "QURAN",
    title: "QURAN",
    progressColor: Colors.light.ringQuran,
  },
  {
    uiCategory: "FASTING",
    title: "FASTING",
    progressColor: Colors.light.ringFasting,
  },
  {
    uiCategory: "SADAQAH",
    title: "SADAQAH",
    progressColor: Colors.light.ringSadaqah,
  },
];

function mapDashboardCategoryToItem(
  item: HomeDashboardCategory,
): CategoryItem | null {
  const ui = resolveHomeUiCategory(String(item.category ?? ""));
  if (!ui) return null;
  const meta = HOME_CATEGORY_META.find((entry) => entry.uiCategory === ui);
  const rawPct = item.completedPct;
  const pct =
    typeof rawPct === "number" && Number.isFinite(rawPct)
      ? Math.min(100, Math.max(0, Math.round(rawPct)))
      : 0;
  const tier = String(item.tier ?? "NONE").toUpperCase();
  return {
    title: item.label?.trim() || meta?.title || ui,
    apiCategory: UI_CATEGORY_TO_API[ui],
    progressColor: meta?.progressColor ?? Colors.light.ringPrayer,
    percentage: String(pct),
    tier,
  };
}

function buildTextParts(text: string, highlightedTexts: string[]): TextPart[] {
  const parts: TextPart[] = [];
  let lastIndex = 0;
  const orderedHighlights = highlightedTexts
    .map((highlighted) => ({
      highlighted,
      index: text.indexOf(highlighted),
    }))
    .filter(({ index }) => index !== -1)
    .sort((a, b) => a.index - b.index);

  orderedHighlights.forEach(({ highlighted, index }) => {
    if (index < lastIndex) return;
    if (index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, index),
        highlighted: false,
      });
    }
    parts.push({ text: highlighted, highlighted: true });
    lastIndex = index + highlighted.length;
  });

  if (lastIndex < text.length) {
    parts.push({ text: text.substring(lastIndex), highlighted: false });
  }

  return parts.length > 0 ? parts : [{ text, highlighted: false }];
}

// Helper function to map category title to translation key
function getCategoryTranslationKey(title: string): any {
  const keyMap: Record<string, string> = {
    PRAYERS: "homeScreen.prayers",
    QURAN: "homeScreen.quran",
    FASTING: "homeScreen.fasting",
    SADAQAH: "homeScreen.sadaqah",
  };
  return keyMap[title] || title;
}

// Helper function to map filter tab to translation key
function getFilterTabTranslationKey(tab: string): any {
  const keyMap: Record<string, string> = {
    All: "homeScreen.filterAll",
    ALL: "homeScreen.filterAll",
    Prayer: "homeScreen.filterPrayer",
    PRAYER: "homeScreen.filterPrayer",
    Quran: "homeScreen.filterQuran",
    QURAN: "homeScreen.filterQuran",
    Fasting: "homeScreen.filterFasting",
    FASTING: "homeScreen.filterFasting",
    Sadaqah: "homeScreen.filterSadaqah",
    SADAQAH: "homeScreen.filterSadaqah",
    "Time Spent": "homeScreen.filterTimeSpent",
  };
  return keyMap[tab] || tab;
}

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, i18n } = useTypedTranslation();
  const namazBottomSheetRef = useRef<BottomSheet>(null);
  const goldenBottomSheetRef = useRef<BottomSheet>(null);
  const dashboardSheetRef = useRef<BottomSheet>(null);
  const [isTimeSpentOpen, setIsTimeSpentOpen] = useState(false);
  const yesterdayJournalPromptShownRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isHomeRefreshing, setIsHomeRefreshing] = useState(false);
  // Native RefreshControl state — released right after the pull so iOS doesn't
  // keep the content inset (empty gap above the header). Our own loader below
  // the header tracks the actual refetch via isHomeRefreshing.
  const [isPullControlRefreshing, setIsPullControlRefreshing] =
    useState(false);

  const [isPrayerCardVisible, setIsPrayerCardVisible] = useState(true);
  const [activeInspirationIndex, setActiveInspirationIndex] = useState(0);
  const [selectedDashboardTab, setSelectedDashboardTab] = useState("ALL");
  const [isDashboardExpanded, setIsDashboardExpanded] = useState(false);
  const [selectedDayTab, setSelectedDayTab] = useState("ALL");
  const [isTodayProgressExpanded, setIsTodayProgressExpanded] = useState(false);
  const [openTodayProgressRowId, setOpenTodayProgressRowId] = useState<
    string | null
  >(null);
  const homeScrollY = useSharedValue(0);
  const homeRingsPinY = useSharedValue(0);
  const [hideMyDayConfirmVisible, setHideMyDayConfirmVisible] = useState(false);
  const [deleteMyDayConfirmVisible, setDeleteMyDayConfirmVisible] =
    useState(false);
  const [pendingDeleteEntryId, setPendingDeleteEntryId] = useState<
    string | null
  >(null);
  const [isAnyBottomSheetOpen, setIsAnyBottomSheetOpen] = useState(false);
  const [isNamazSheetOpen, setIsNamazSheetOpen] = useState(false);
  const [isDailyProgressSheetOpen, setIsDailyProgressSheetOpen] =
    useState(false);
  const [dailyProgressResume, setDailyProgressResume] = useState<{
    view: "detail";
    category: string;
    goalId?: string;
  } | null>(null);
  const openBottomSheetsRef = useRef(new Set<string>());
  const { user } = useAuth();
  console.log("user in redux", user);

  const normalizeGender = (value?: string | null) =>
    value?.toString().trim().toUpperCase();

  const isFemaleUser = [
    user?.gender,
    user?.user?.gender,
    user?.data?.gender,
  ].some((value) => normalizeGender(value) === "FEMALE");

  const handleAddDailyProgress = useCallback(() => {
    goldenBottomSheetRef.current?.expand();
  }, []);

  const handleCategoryRingPress = useCallback(
    (apiCategory: string) => {
      router.push({
        pathname: "/goalprogressoverview/[goal]",
        params: { goal: apiCategory },
      });
    },
    [router],
  );

  const handleDailyProgressResumeConsumed = useCallback(() => {
    setDailyProgressResume(null);
  }, []);

  const homeScrollRef = useAnimatedRef<Animated.ScrollView>();

  // e.g. after the first journal customization: land on the top of Home.
  useFocusEffect(
    useCallback(() => {
      if (!consumeHomeScrollToTop()) return;
      requestAnimationFrame(() => {
        homeScrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }, [homeScrollRef]),
  );

  useFocusEffect(
    useCallback(() => {
      const target = consumeDailyProgressSheetReturn();
      if (!target) return;
      setDailyProgressResume(target);
      // Expand after state is set so the sheet opens on select-goal.
      requestAnimationFrame(() => {
        goldenBottomSheetRef.current?.expand();
      });
    }, []),
  );

  // Speed dial "Complete your journal": enabled state + day both from the backend.
  const { data: journalPromptButton } = useGetJournalPromptButton();
  const completeJournalEnabled = journalPromptButton?.enabled === true;
  const completeJournalDate = journalPromptButton?.date ?? null;
  const handleCompleteJournal = useCallback(() => {
    if (!completeJournalEnabled) return;
    if (!completeJournalDate) {
      router.push("/(private)/journalfilling");
      return;
    }
    router.push({
      pathname: "/(private)/journalfilling",
      params: { date: completeJournalDate },
    });
  }, [completeJournalDate, completeJournalEnabled, router]);

  const todayDateKey = useMemo(() => toDateKey(startOfDay(new Date())), []);

  console.log("today date key is", todayDateKey);
  const { data: meUser } = useGetMe();
  const goalCycleId = meUser?.goalCycleId ?? null;
  const { data: goalCycle } = useGetGoalCycleById(goalCycleId);
  const cycleStartDateKey = goalCycle?.startDate?.slice(0, 10) ?? null;
  /** My Day can look back to cycle start, but never past today. */
  const myDayMinDateKey = cycleStartDateKey ?? todayDateKey;
  const myDayMaxDateKey = todayDateKey;

  const [selectedMyDayDate, setSelectedMyDayDate] = useState(todayDateKey);
  const [isCycleCalendarOpen, setIsCycleCalendarOpen] = useState(false);

  useEffect(() => {
    setSelectedMyDayDate((current) =>
      clampDateKeyToRange(current, myDayMinDateKey, myDayMaxDateKey),
    );
  }, [myDayMinDateKey, myDayMaxDateKey]);

  const canGoToPreviousMyDay = selectedMyDayDate > myDayMinDateKey;
  const canGoToNextMyDay = selectedMyDayDate < myDayMaxDateKey;

  const handlePreviousMyDay = useCallback(() => {
    if (!canGoToPreviousMyDay) return;
    setSelectedMyDayDate((current) =>
      clampDateKeyToRange(
        toDateKey(addDays(parseDateKey(current), -1)),
        myDayMinDateKey,
        myDayMaxDateKey,
      ),
    );
  }, [canGoToPreviousMyDay, myDayMinDateKey, myDayMaxDateKey]);

  const handleNextMyDay = useCallback(() => {
    if (!canGoToNextMyDay) return;
    setSelectedMyDayDate((current) =>
      clampDateKeyToRange(
        toDateKey(addDays(parseDateKey(current), 1)),
        myDayMinDateKey,
        myDayMaxDateKey,
      ),
    );
  }, [canGoToNextMyDay, myDayMinDateKey, myDayMaxDateKey]);

  const { data: dashboardData } = useGetDashboardDataForDate(selectedMyDayDate);
  const dashboardHeader = dashboardData?.header;
  const headerDateLabel =
    typeof dashboardHeader?.dateLabel === "string"
      ? dashboardHeader.dateLabel.trim()
      : "";
  const myDayDateLabel = useMemo(() => {
    if (selectedMyDayDate === todayDateKey) {
      return headerDateLabel || t("homeScreen.today");
    }
    const selectedDate = parseDateKey(selectedMyDayDate);
    if (isYesterday(selectedDate, parseDateKey(todayDateKey))) {
      return "YESTERDAY";
    }
    return headerDateLabel || `${selectedDate.getDate()} ${getMonthShortUpper(selectedDate)}`;
  }, [headerDateLabel, selectedMyDayDate, t, todayDateKey]);

  const headerStreak =
    typeof dashboardHeader?.streak === "number" &&
    Number.isFinite(dashboardHeader.streak)
      ? Math.max(0, Math.round(dashboardHeader.streak))
      : 0;
  const headerAvatarName =
    typeof dashboardHeader?.avatarName === "string"
      ? dashboardHeader.avatarName.trim()
      : "";
  const avatarInitial = (headerAvatarName || user?.username || "?")
    .charAt(0)
    .toUpperCase();

  const prayerTimesCard = dashboardData?.prayerTimesCard ?? null;
  const goalCategories = useMemo((): CategoryItem[] => {
    const fromApi = Array.isArray(dashboardData?.categories)
      ? dashboardData.categories
      : [];
    if (fromApi.length > 0) {
      return fromApi
        .map(mapDashboardCategoryToItem)
        .filter((item): item is CategoryItem => item != null);
    }
    // Fallback while dashboard is loading.
    return HOME_CATEGORY_META.map(
      ({ uiCategory, title, progressColor }): CategoryItem => ({
        title,
        apiCategory: UI_CATEGORY_TO_API[uiCategory],
        progressColor,
        percentage: "0",
        tier: "NONE",
      }),
    );
  }, [dashboardData?.categories]);

  const prayerTimeline = useMemo(
    () =>
      Array.isArray(prayerTimesCard?.timeline) ? prayerTimesCard.timeline : [],
    [prayerTimesCard],
  );
  const upcomingPrayerKey = (
    prayerTimesCard?.upcoming?.key ?? ""
  ).toUpperCase();

  useEffect(() => {
    // Re-show the prayer card when the selected home date changes.
    setIsPrayerCardVisible(true);
  }, [selectedMyDayDate]);

  const renderPrayerTimelineIcon = useCallback(
    (item: HomePrayerTimelineItem, index: number) => {
      const key = (item.key ?? "").toUpperCase();
      const isUpcoming = key === upcomingPrayerKey;
      const color = isUpcoming ? Colors.light.green : Colors.light.white;
      const size = 20;
      let icon: React.ReactNode = null;
      switch (key) {
        case "FAJR":
          icon = <UpComingFajrIcon color={color} size={size + 2} />;
          break;

        case "DHUHR":
        case "DUHR":
          icon = <UpComingDuhrIcon color={color} size={size} />;
          break;
        case "ASR":
          icon = <UpComingAsrIcon color={color} size={size} />;
          break;
        case "MAGHRIB":
        case "MAGHREB":
          icon = <UpComingMaghrebIcon color={color} size={size} />;
          break;
        case "ISHA":
          icon = <UpComingIshaIcon color={color} size={size} />;
          break;
        default:
          return null;
      }

      return (
        <React.Fragment key={`${key}-${index}`}>
          {index > 0 ? (
            <View style={styles.prayerTimelineDash}>
              {Array.from({ length: 6 }, (_, dotIndex) => (
                <View key={dotIndex} style={styles.prayerTimelineDashDot} />
              ))}
            </View>
          ) : null}
          <View
            style={[
              styles.prayerTimelineIcon,
              isUpcoming && { borderColor: Colors.light.green },
            ]}
          >
            {key === "FAJR" ? (
              <View style={styles.prayerTimelineFirstIconLowered}>{icon}</View>
            ) : key === "MAGHRIB" || key === "MAGHREB" ? (
              <View style={styles.prayerTimelineIconLowered}>{icon}</View>
            ) : (
              icon
            )}
          </View>
        </React.Fragment>
      );
    },
    [upcomingPrayerKey],
  );

  const {
    data: myDayDetails,
    isFetching: isMyDayFetching,
    refetch: refetchMyDay,
  } =
    // Always fetch ALL for the day; tabs filter these entries on-device, so
    // switching tabs is instant (no per-tab request / loading cards).
    useGetMyDayDetails(selectedMyDayDate, "ALL", 0, 100);

  // Home stays mounted in the tabs: refetch My Day each time Home appears
  // (focus, or app back to foreground while Home is visible) so new logs
  // show without a manual pull-to-refresh.
  useFocusEffect(
    useCallback(() => {
      void refetchMyDay();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") void refetchMyDay();
      });
      return () => subscription.remove();
    }, [refetchMyDay]),
  );
  const { mutate: toggleMyDayVisibility, isPending: isTogglingMyDay } =
    useHandleToggleShowMyday();
  const { mutate: deleteMyDayEntry, isPending: isDeletingMyDayEntry } =
    useDeleteMyDayEntry();

  const isMyDayVisible = !myDayDetails?.hidden;
  const myDayEntries = useMemo(
    () => mapMyDayEntries(myDayDetails?.entries),
    [myDayDetails?.entries],
  );
  // Backend decides which tabs show (empty `filters` → no tabs).
  const myDayFilters = useMemo(
    () => resolveMyDayFilters(myDayDetails?.filters),
    [myDayDetails?.filters],
  );
  // If the selected tab no longer has logs (e.g. date change / delete), go
  // back to All.
  useEffect(() => {
    if (selectedDayTab.trim().toUpperCase() === "ALL") return;
    if (!myDayFilters.some((filter) => filter.key === selectedDayTab)) {
      setSelectedDayTab("ALL");
    }
  }, [myDayFilters, selectedDayTab]);
  const journalCard = dashboardData?.journalCard ?? null;
  const customizeJournalCard = dashboardData?.customizeJournalCard ?? null;
  const journalingWeekDays = useMemo(
    () => mapJournalCardWeek(journalCard),
    [journalCard],
  );
  const journalCardTitle = journalCard?.title?.trim() || undefined;
  const journalCardButton = journalCard?.button?.trim() || undefined;
  // Backend decides (saved timezone, dismissed-today, already filled).
  const { data: journalPromptStatus, refetch: refetchJournalPrompt } =
    useGetJournalPrompt();
  const { mutate: dismissJournalPrompt } = useDismissJournalPrompt();

  // Home stays mounted in the tabs, so the prompt must be re-asked each time
  // Home appears — on focus, and when the app returns to the foreground while
  // Home is the visible screen. No kill/refresh needed to get the modal.
  useFocusEffect(
    useCallback(() => {
      void refetchJournalPrompt();
      const subscription = AppState.addEventListener("change", (state) => {
        if (state === "active") void refetchJournalPrompt();
      });
      return () => subscription.remove();
    }, [refetchJournalPrompt]),
  );
  const yesterdayJournalPrompt = useMemo(
    () =>
      journalPromptStatus?.show && journalPromptStatus.date
        ? { date: journalPromptStatus.date }
        : null,
    [journalPromptStatus?.date, journalPromptStatus?.show],
  );

  // A new prompt day (e.g. the next morning) may open the modal again; the
  // backend dismiss call still keeps it to once per day.
  useEffect(() => {
    yesterdayJournalPromptShownRef.current = false;
  }, [yesterdayJournalPrompt?.date]);
  const { mutate: swipeGreetingCard } = useSwipeGreetingCardHomeScreen();

  const handleGreetingCardsFullySwiped = useCallback(() => {
    swipeGreetingCard("GREETING");
  }, [swipeGreetingCard]);

  const handleJournalDayPress = useCallback(
    (index: number) => {
      const day = journalingWeekDays[index];
      if (!day?.date || !day.canLog) return;
      router.push({
        pathname: "/(private)/journalfilling",
        params: { date: day.date },
      });
    },
    [journalingWeekDays, router],
  );

  const handleJournalCardButtonPress = useCallback(() => {
    const date = journalCard?.journalDate?.trim();
    if (!date) {
      router.push("/(private)/journalfilling");
      return;
    }
    router.push({
      pathname: "/(private)/journalfilling",
      params: { date },
    });
  }, [journalCard?.journalDate, router]);

  const handleBehaviorInsightsPress = useCallback(() => {
    router.push({
      pathname: "/(tabs)/(plan)",
      params: { journal: "true" },
    });
  }, [router]);

  const handleSetNextMonthsGoals = useCallback(() => {
    router.push({
      pathname: "/(private)/goalplanner",
      params: { tab: "cycle" },
    });
  }, [router]);

  const handleCustomizeJournalPress = useCallback(() => {
    router.push({
      pathname: "/(tabs)/(plan)",
      params: { customizeJournal: "true" },
    });
  }, [router]);

  // Auto-open journal filling (day pills + calendar) when yesterday is unlogged.
  useFocusEffect(
    useCallback(() => {
      if (!yesterdayJournalPrompt) return;
      if (selectedMyDayDate !== todayDateKey) return;
      if (yesterdayJournalPromptShownRef.current) return;
      if (isAnyBottomSheetOpen) return;

      const timer = setTimeout(() => {
        if (yesterdayJournalPromptShownRef.current) return;
        yesterdayJournalPromptShownRef.current = true;
        // Opening counts as seen: hide the prompt for the rest of the user's local today.
        dismissJournalPrompt();
        router.push({
          pathname: "/(private)/journalfilling",
          params: { date: yesterdayJournalPrompt.date },
        });
      }, 450);

      return () => clearTimeout(timer);
    }, [
      dismissJournalPrompt,
      isAnyBottomSheetOpen,
      router,
      selectedMyDayDate,
      todayDateKey,
      yesterdayJournalPrompt,
    ]),
  );

  // Greeting / welcome cards — backend-only; hide entirely when greetingCard is null.
  // Keep the same highlight phrases so ContainerCard bold/white styling still applies.
  const welcomeHighlightTexts = useMemo(
    () => [
      t("homeScreen.welcomeHighlightCycle"),
      t("homeScreen.welcomeHighlightTomorrow"),
      t("homeScreen.welcomeHighlightFajr"),
    ],
    [t],
  );

  const translatedWelcomeCards = useMemo(() => {
    const raw = dashboardData?.greetingCard;
    const greetings = Array.isArray(raw) ? raw : raw ? [raw] : [];

    return greetings
      .map((greeting) => ({
        title:
          typeof greeting?.title === "string" ? greeting.title.trim() : "",
        description:
          typeof greeting?.description === "string"
            ? greeting.description.trim()
            : "",
      }))
      .filter(({ title, description }) => title || description)
      .map(({ title, description }, index) => ({
        id: index + 1,
        title,
        content: description,
        highlightedTexts: [
          ...welcomeHighlightTexts,
          ...(description.match(/\bday\s+\d+\b/i) ?? []),
          ...(description.match(/\b\d+%/) ?? []),
        ],
      }));
  }, [dashboardData?.greetingCard, welcomeHighlightTexts]);

  // Last 7 days of the cycle: the next-cycle card takes the greeting's place
  // (Figma "Set next monthly goal card"). It can't be swiped away — the
  // backend keeps sending it every day until the cycle ends.
  const planNextMonthCard = dashboardData?.planNextMonthCard ?? null;
  const planNextMonthCards = useMemo<ContainerCardData[]>(() => {
    if (!planNextMonthCard) return [];
    return [
      {
        id: 1,
        title: planNextMonthCard.title,
        content: planNextMonthCard.description,
        highlightedTexts: [],
        action: {
          label: planNextMonthCard.button,
          onPress: handleSetNextMonthsGoals,
        },
      },
    ];
  }, [handleSetNextMonthsGoals, planNextMonthCard]);

  // Inspiration carousel — prefer dashboard `dailyContent`, else i18n fallbacks.
  const translatedInspirationCards = useMemo(() => {
    const fromApi = mapDailyContentToInspirationCards(
      dashboardData?.dailyContent,
    );
    if (fromApi.length > 0) return fromApi;

    return [
      {
        id: 1,
        title: t("homeScreen.dailyLightTitle"),
        quote: t("homeScreen.dailyLightQuote"),
        reference: t("homeScreen.dailyLightRef"),
      },
      {
        id: 2,
        title: t("homeScreen.hadithTitle"),
        quote: t("homeScreen.hadithQuote"),
        reference: t("homeScreen.hadithRef"),
      },
      {
        id: 3,
        title: t("homeScreen.reflectionTitle"),
        quote: t("homeScreen.reflectionQuote"),
        reference: t("homeScreen.reflectionRef"),
      },
    ];
  }, [dashboardData?.dailyContent, t]);

  const handleBottomSheetChange = useCallback(
    (sheetId: string, index: number) => {
      if (index === -1) {
        openBottomSheetsRef.current.delete(sheetId);
      } else {
        openBottomSheetsRef.current.add(sheetId);
      }
      setIsAnyBottomSheetOpen(openBottomSheetsRef.current.size > 0);
      if (sheetId === "namaz") {
        setIsNamazSheetOpen(index >= 0);
      }
      if (sheetId === "dailyProgress") {
        setIsDailyProgressSheetOpen(index >= 0);
      }
    },
    [],
  );

  // Leaving the Home tab closes its sheets, so coming back shows plain Home
  // instead of e.g. the daily-progress "Select fasting goal" step. Closing the
  // daily-progress sheet also resets its inner view (see its `isOpen` effect).
  useResetOnTabBlur(() => {
    setDailyProgressResume(null);
    goldenBottomSheetRef.current?.close();
    namazBottomSheetRef.current?.close();
    dashboardSheetRef.current?.close();
    if (isTimeSpentOpen) {
      setIsTimeSpentOpen(false);
      handleBottomSheetChange("timeSpent", -1);
    }
    setIsCycleCalendarOpen(false);
  });

  const openNamazSheet = useCallback(() => {
    setIsNamazSheetOpen(true);
    namazBottomSheetRef.current?.expand();
  }, []);

  const { data: homeDashboard } = useGetHomeDashboard(selectedDashboardTab);
  // Time Spent card shows only while it is on My Dashboard (backend ALL list).
  const { data: allHomeDashboard } = useGetHomeDashboard("ALL");
  const isTimeSpentOnDashboard =
    countTimeSpentWidgets(allHomeDashboard?.widgets) > 0;
  const dashboardTabs = useMemo(
    () => resolveHomeDashboardTabs(homeDashboard?.tabs),
    [homeDashboard?.tabs],
  );
  // Each tab is its own request. Fetch them all in the background once the
  // tab list is known, so switching tabs renders from cache with no wait
  // (otherwise the goal list sits empty for ~1s on every first switch).
  const dashboardTabKeysSignature = dashboardTabs
    .map((tab) => normalizeHomeDashboardTabKey(tab.key))
    .join("|");
  useEffect(() => {
    if (!dashboardTabKeysSignature) return;
    for (const key of dashboardTabKeysSignature.split("|")) {
      void queryClient.prefetchQuery(
        homeDashboardQueryOptions(key as typeof selectedDashboardTab),
      );
    }
  }, [dashboardTabKeysSignature, queryClient]);
  const dashboardGoalRows = useMemo(
    () => mapHomeDashboardGoalRows(homeDashboard?.widgets),
    [homeDashboard?.widgets],
  );
  const dashboardVisibleCount = useMemo(
    () => resolveGoalVisibleCount(homeDashboard),
    [homeDashboard],
  );
  const visibleDashboardSubGoals = useMemo(() => {
    if (isDashboardExpanded) return dashboardGoalRows;
    return dashboardGoalRows.slice(0, dashboardVisibleCount);
  }, [dashboardGoalRows, dashboardVisibleCount, isDashboardExpanded]);
  const canExpandDashboard = dashboardGoalRows.length > dashboardVisibleCount;
  const selectedDashboardTabLabel = useMemo(() => {
    const match = dashboardTabs.find(
      (tab) => normalizeHomeDashboardTabKey(tab.key) === selectedDashboardTab,
    );
    const labelKey = getFilterTabTranslationKey(selectedDashboardTab);
    const translated = t(labelKey);
    if (translated !== labelKey) return translated;
    return match?.label?.trim() || selectedDashboardTab;
  }, [dashboardTabs, selectedDashboardTab, t]);

  const visibleTodayGoalsProgress = useMemo(
    () => getVisibleMyDayEntries(myDayEntries, selectedDayTab),
    [myDayEntries, selectedDayTab],
  );

  const displayedTodayGoalsProgress = useMemo(
    () =>
      getDisplayedTodayGoalProgress(
        visibleTodayGoalsProgress,
        isTodayProgressExpanded,
      ),
    [visibleTodayGoalsProgress, isTodayProgressExpanded],
  );

  const showTodayProgressToggle = canExpandTodayGoalProgress(
    visibleTodayGoalsProgress,
  );

  /** Generic loading-card title when nothing is cached: the filter label, none for "All". */
  const myDayLoadingFallbackTitle = useMemo(() => {
    if (selectedDayTab.trim().toUpperCase() === "ALL") return undefined;
    return myDayFilters.find((item) => item.key === selectedDayTab)?.label;
  }, [myDayFilters, selectedDayTab]);

  const handleShowHideTodayProgress = useCallback(() => {
    if (isTogglingMyDay) return;
    if (isMyDayVisible) {
      setHideMyDayConfirmVisible(true);
      return;
    }
    toggleMyDayVisibility(false); // show section → hidden: false
  }, [isMyDayVisible, isTogglingMyDay, toggleMyDayVisibility]);

  const handleConfirmHideMyDay = useCallback(() => {
    toggleMyDayVisibility(true, {
      // hide section → hidden: true
      onSettled: () => setHideMyDayConfirmVisible(false),
    });
  }, [toggleMyDayVisibility]);

  useEffect(() => {
    setIsTodayProgressExpanded(false);
    setOpenTodayProgressRowId(null);
  }, [selectedDayTab, selectedMyDayDate]);

  const handleTodayProgressSwipeOpen = useCallback((rowId: string | null) => {
    setOpenTodayProgressRowId(rowId);
  }, []);

  const handleTodayProgressDelete = useCallback((entryId: string) => {
    setPendingDeleteEntryId(entryId);
    setDeleteMyDayConfirmVisible(true);
    setOpenTodayProgressRowId(null);
  }, []);

  const handleConfirmDeleteMyDayEntry = useCallback(() => {
    if (!pendingDeleteEntryId) {
      setDeleteMyDayConfirmVisible(false);
      return;
    }
    const entry = myDayEntries.find((item) => item.id === pendingDeleteEntryId);
    const action = entry?.deleteAction;
    if (!action?.path) {
      setDeleteMyDayConfirmVisible(false);
      setPendingDeleteEntryId(null);
      return;
    }
    deleteMyDayEntry(action, {
      onSettled: () => {
        setDeleteMyDayConfirmVisible(false);
        setPendingDeleteEntryId(null);
      },
    });
  }, [deleteMyDayEntry, myDayEntries, pendingDeleteEntryId]);

  const handleCategoriesLayout = (e: LayoutChangeEvent) => {
    homeRingsPinY.value = Math.max(0, e.nativeEvent.layout.y);
  };

  const handleHomeScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      homeScrollY.value = e.contentOffset.y;
    },
  });

  const handleHomeRefresh = useCallback(async () => {
    if (isHomeRefreshing) return;
    setIsHomeRefreshing(true);
    setIsPullControlRefreshing(true);
    requestAnimationFrame(() => setIsPullControlRefreshing(false));
    try {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["dashboard-data-for-date"],
        }),
        queryClient.invalidateQueries({ queryKey: ["home"] }),
        queryClient.invalidateQueries({
          queryKey: ["home-screen-time-spent"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["prayer-goal-frame", "FIVE_DAILY_PRAYERS"],
        }),
        queryClient.invalidateQueries({ queryKey: JOURNAL_PROMPT_QUERY_KEY }),
      ]);
    } finally {
      setIsHomeRefreshing(false);
    }
  }, [isHomeRefreshing, queryClient]);

  const handleInspirationScroll = (
    e: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const idx = Math.round(
      e.nativeEvent.contentOffset.x / (SCREEN_CARD_WIDTH + 16),
    );
    setActiveInspirationIndex(idx);
  };

  return (
    <BlackScreenWrapper edges={["top"]}>
      <View style={styles.homeContentShell}>
        {/* Reanimated ScrollView: scroll offset is read on the UI thread so the
            sticky ring morph tracks the finger. Child index 1 (rings) is pinned
            natively via stickyHeaderIndices. */}
        <Animated.ScrollView
          ref={homeScrollRef}
          style={styles.homeScrollView}
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
          onScroll={handleHomeScroll}
          stickyHeaderIndices={[1]}
          refreshControl={
            <RefreshControl
              refreshing={isPullControlRefreshing}
              onRefresh={handleHomeRefresh}
              tintColor="transparent"
              colors={["transparent"]}
              progressBackgroundColor="transparent"
              // Android draws the spinner on an elevated disc that colors can't hide; park it off-screen.
              progressViewOffset={-1000}
            />
          }
        >
          {/* Child 0 — everything above the rings, grouped so the sticky index
            stays 1 regardless of the loader / prayer card. */}
          <View>
            {/* Avatar + Streak row */}
            <View style={styles.topSection}>
              <View style={styles.avatarContainer}>
                {user?.avatarUrl ? (
                  <Image
                    source={{ uri: user.avatarUrl }}
                    style={{ width: 36, height: 36, borderRadius: 18 }}
                    contentFit="cover"
                  />
                ) : (
                  <Text style={styles.streakText}>{avatarInitial}</Text>
                )}
              </View>

              {/* Today Button */}
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  alignItems: "center",
                  justifyContent: "center",
                }}
                pointerEvents="box-none"
              >
                <View style={styles.todayButtonContainer}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={handlePreviousMyDay}
                    disabled={!canGoToPreviousMyDay}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Previous day"
                  >
                    <Entypo
                      name={
                        i18n.language === "ar"
                          ? "chevron-right"
                          : "chevron-left"
                      }
                      size={28}
                      color={
                        canGoToPreviousMyDay
                          ? Colors.light.white
                          : Colors.light.grey
                      }
                    />
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => setIsCycleCalendarOpen(true)}
                  >
                    <View style={styles.todayButtonTextContainer}>
                      <Text style={styles.todayButtonText}>
                        {myDayDateLabel}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={handleNextMyDay}
                    disabled={!canGoToNextMyDay}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel="Next day"
                  >
                    <Entypo
                      name={
                        i18n.language === "ar"
                          ? "chevron-left"
                          : "chevron-right"
                      }
                      size={28}
                      color={
                        canGoToNextMyDay
                          ? Colors.light.white
                          : Colors.light.grey
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() =>
                  router.push({
                    pathname: "/(private)/streakcounter/[date]",
                    params: { date: selectedMyDayDate },
                  })
                }
              >
                <View style={styles.streakBox}>
                  <FlashIcon size={12} />
                  <Text style={styles.streakText}>{headerStreak}</Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Pull-to-refresh loader — below the header row, above the logo */}
            {isHomeRefreshing ? (
              <View style={styles.homeRefreshLoader}>
                <LoadingComponent
                  size="medium"
                  ringSize={ms(36)}
                  style={styles.homeRefreshLoaderInner}
                />
              </View>
            ) : null}
            {/* Badr Logo */}
            <View style={styles.badrLogoContainer}>
              <BadarNameLogo size={26} />
            </View>

            {/* Upcoming prayer card */}
            {isPrayerCardVisible && prayerTimesCard ? (
              <View style={styles.prayerCardWrapper}>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setIsPrayerCardVisible(false)}
                >
                  <AntDesign
                    name="close"
                    size={15}
                    color={Colors.light.white}
                  />
                </TouchableOpacity>
                <ImageBackground
                  source={require("@/assets/images/homescreennamazbackgroundimage.png")}
                  style={styles.prayerCardContainer}
                  imageStyle={{ borderRadius: 16 }}
                >
                  <View style={styles.prayerCardTopRow}>
                    <View style={styles.prayerDetailsLeft}>
                      <Text style={styles.upcomingText}>
                        {prayerTimesCard.upcomingLabel?.trim() ||
                          t("homeScreen.upcoming")}
                      </Text>
                      <Text style={styles.prayerNameText}>
                        {prayerTimesCard.upcoming?.name?.trim() || "—"}
                      </Text>
                      <Text style={styles.timeText}>
                        {prayerTimesCard.upcoming?.time?.trim() || "—"}
                      </Text>
                    </View>
                    <View style={styles.dateRight}>
                      {prayerTimesCard.hijriDate ? (
                        <Text style={styles.dateText}>
                          {prayerTimesCard.hijriDate}
                        </Text>
                      ) : null}
                      {prayerTimesCard.gregorianDate ? (
                        <Text
                          style={[styles.dateText, styles.gregorianDateText]}
                        >
                          {prayerTimesCard.gregorianDate}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {prayerTimeline.length > 0 ? (
                    <View style={styles.prayerTimelineRow}>
                      {prayerTimeline.map(renderPrayerTimelineIcon)}
                    </View>
                  ) : null}
                </ImageBackground>
              </View>
            ) : null}
          </View>

          {/* Child 1 — sticky category rings (pinned natively, morph on scroll) */}
          <View
            style={styles.categoriesStickyHeader}
            onLayout={handleCategoriesLayout}
            pointerEvents="box-none"
          >
            <HomeCategoryRingsMorph
              categories={goalCategories}
              scrollY={homeScrollY}
              pinY={homeRingsPinY}
              language={i18n.language}
              labelFor={(title) => t(getCategoryTranslationKey(title))}
              onPressCategory={handleCategoryRingPress}
            />
          </View>

          {/* Next-cycle card (cycle's last week) or the welcome / info deck */}
          {planNextMonthCards.length > 0 ? (
            <View style={styles.containersSection}>
              <SwipeCardDeck
                data={planNextMonthCards}
                renderTextWithHighlight={buildTextParts}
                showPagination={false}
                swipeEnabled={false}
              />
            </View>
          ) : translatedWelcomeCards.length > 0 ? (
            <View style={styles.containersSection}>
              <SwipeCardDeck
                data={translatedWelcomeCards}
                renderTextWithHighlight={buildTextParts}
                onAllCardsSwiped={handleGreetingCardsFullySwiped}
                showPagination={false}
              />
            </View>
          ) : null}

          {/* Plain View only around Rive — press targets live inside DaysTracker
            on the text rows, never wrapping the moon itself. */}
          <Pressable
            style={styles.moonSection}
            collapsable={false}
            onPress={openNamazSheet}
          >
            <DaysTrackerContainer
              isBottomSheetView={false}
              moonCard={dashboardData?.moonCard ?? null}
              onPress={openNamazSheet}
              size={365}
            />
          </Pressable>

          {/* Inspiration cards */}
          <View style={styles.inspirationSection}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={SCREEN_CARD_WIDTH + 16}
              decelerationRate="fast"
              contentContainerStyle={styles.inspirationScrollContainer}
              onScroll={handleInspirationScroll}
              scrollEventThrottle={16}
            >
              {translatedInspirationCards.map((card) => (
                <ImageBackground
                  key={card.id}
                  source={hometabcard}
                  style={styles.inspirationCard}
                  imageStyle={styles.inspirationCardImage}
                >
                  <Text style={styles.inspirationTitle}>
                    {prepareFigmaForcedSmallCapsText(card.title)}
                  </Text>
                  <Text style={styles.inspirationQuote}>
                    {card.quote}{" "}
                    <Text style={styles.inspirationReference}>
                      {card.reference}
                    </Text>
                  </Text>
                </ImageBackground>
              ))}
            </ScrollView>
            <View style={styles.inspirationDots}>
              {translatedInspirationCards.map((card, i) => (
                <View
                  key={card.id}
                  style={[
                    styles.inspirationDot,
                    i === activeInspirationIndex && styles.inspirationDotActive,
                  ]}
                />
              ))}
            </View>
          </View>

          {/* My Obligatory Prayers — home API `obligatoryPrayers` */}
          {dashboardData?.obligatoryPrayers != null ? (
            <ObligatoryPrayersHomeSection
              obligatoryPrayers={dashboardData.obligatoryPrayers}
            />
          ) : null}

          {/* Log menstruation */}
          {isFemaleUser && (
            <TouchableOpacity
              activeOpacity={isFemaleUser ? 0.8 : 1}
              disabled={!isFemaleUser}
              style={[
                styles.menstruationContainer,
                !isFemaleUser && { opacity: 0.5 },
              ]}
              onPress={() => {
                if (!isFemaleUser) return;
                router.push({
                  pathname: "/menstruationlog",
                  params: { cycleStartDate: "2026-05-08" },
                });
              }}
            >
              <View style={styles.menstruationInner}>
                <View style={styles.greenPlusCircle}>
                  <Ionicons name="add" size={16} color="white" />
                </View>
                <Text style={styles.menstruationText}>
                  {t("homeScreen.logMenstruation")}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {/* Customize journal — only when home API sends customizeJournalCard */}
          {customizeJournalCard != null ? (
            <ImageBackground
              source={JournalCustomizeCardBackground}
              style={styles.journalContainer}
              imageStyle={styles.journalContainerImage}
              resizeMode="cover"
            >
              <View style={styles.journalContentRow}>
                <View style={styles.journalIconWrap}>
                  <FilterIcon size={ms(35)} color={Colors.light.white} />
                </View>
                <View style={styles.journalTextBlock}>
                  <Text style={styles.journalTitle}>
                    {customizeJournalCard.title?.trim() ||
                      t("homeScreen.customizeJournalTitle")}
                  </Text>
                  <Text style={styles.journalDescription}>
                    {customizeJournalCard.description?.trim() ||
                      customizeJournalCard.subtitle?.trim() ||
                      t("homeScreen.customizeJournalDesc")}
                  </Text>
                  <TouchableOpacity
                    style={styles.getStartedButton}
                    onPress={handleCustomizeJournalPress}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.getStartedText}>
                      {customizeJournalCard.button?.trim() ||
                        t("homeScreen.getStarted")}
                    </Text>
                    <Entypo
                      name={
                        i18n.language === "ar"
                          ? "chevron-left"
                          : "chevron-right"
                      }
                      size={24}
                      color={Colors.light.green}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </ImageBackground>
          ) : null}
          {/* My Day */}

          <View style={styles.dashboardSection}>
            <Text style={styles.dashboardText}>
              {myDayDetails?.title?.trim() || t("homeScreen.myDay")}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.customizeContainer, { gap: 8 }]}
              onPress={handleShowHideTodayProgress}
              disabled={isTogglingMyDay}
            >
              <Text style={styles.customizeText}>
                {/* Uppercase so SHOW renders like HIDE (all letters full
                    height); mixed case "Show" left a tall S under small-caps. */}
                {(isMyDayVisible
                  ? myDayDetails?.toggleLabel?.trim() || t("homeScreen.hide")
                  : t("homeScreen.show")
                ).toLocaleUpperCase()}
              </Text>
              {isMyDayVisible ? (
                <AntDesign
                  name="eye-invisible"
                  size={16}
                  color={Colors.light.green}
                />
              ) : (
                <AntDesign name="eye" size={16} color={Colors.light.green} />
              )}
            </TouchableOpacity>
          </View>
          {isMyDayVisible ? (
            <>
              {/* All tabs fit the row (no horizontal scroll), same as My Dashboard. */}
              {myDayFilters.length > 0 ? (
              <View style={[styles.homeTabsRow, styles.myDayTabsRow]}>
                {myDayFilters.map((filter) => (
                  <Tabs
                    key={filter.key}
                    label={filter.label}
                    onPress={() => setSelectedDayTab(filter.key)}
                    tabStyle={styles.myDayFilterTabCompact}
                    textStyle={styles.myDayFilterTabTextSpec}
                    inactiveTextColor={Colors.light.dullWhite}
                    selectedTab={
                      myDayFilters.find((item) => item.key === selectedDayTab)
                        ?.label ?? selectedDayTab
                    }
                  />
                ))}
              </View>
              ) : null}

              <View style={styles.todayGoalsProgressSection}>
                <Text style={styles.todayGoalsProgressTitle}>
                  {myDayDetails?.sectionTitle?.trim() ||
                    t("homeScreen.todayGoalsProgress")}
                </Text>
                <TopSpace top={24} />
                {isMyDayFetching ? (
                  // Figma "My Day – Loading Cards": one loading card per entry
                  // already known for this day/filter (cached), else generic ones.
                  displayedTodayGoalsProgress.length > 0 ? (
                    displayedTodayGoalsProgress.map((entry) => (
                      <View
                        key={`loading-${entry.id}`}
                        style={[
                          styles.todayProgressSwipeWrapper,
                          { marginBottom: 16 },
                        ]}
                      >
                        <TodayGoalProgressLoadingCard entry={entry} />
                      </View>
                    ))
                  ) : (
                    Array.from({ length: MY_DAY_GENERIC_LOADING_CARDS }).map(
                      (_, index) => (
                        <View
                          key={`loading-generic-${index}`}
                          style={[
                            styles.todayProgressSwipeWrapper,
                            { marginBottom: 16 },
                          ]}
                        >
                          <TodayGoalProgressLoadingCard
                            fallbackTitle={myDayLoadingFallbackTitle}
                          />
                        </View>
                      ),
                    )
                  )
                ) : displayedTodayGoalsProgress.length === 0 ? (
                  myDayDetails?.emptyText ? (
                    <Text style={styles.todayGoalsProgressEmptyText}>
                      {myDayDetails.emptyText}
                    </Text>
                  ) : null
                ) : (
                  displayedTodayGoalsProgress.map((entry) => (
                    <SwipeToDeleteRow
                      key={entry.id}
                      rowId={entry.id}
                      onDelete={handleTodayProgressDelete}
                      onSwipeOpen={handleTodayProgressSwipeOpen}
                      openRowId={openTodayProgressRowId}
                      wrapperStyle={[
                        styles.todayProgressSwipeWrapper,
                        {
                          marginBottom: 16,
                        },
                      ]}
                      contentStyle={styles.todayProgressSwipeContent}
                    >
                      <TodayGoalProgressCard entry={entry} />
                    </SwipeToDeleteRow>
                  ))
                )}
                {showTodayProgressToggle ? (
                  <>
                    <TopSpace top={2} />
                    <TouchableOpacity
                      style={styles.showMoreButton}
                      onPress={() =>
                        setIsTodayProgressExpanded((expanded) => !expanded)
                      }
                    >
                      <Text style={styles.showMoreText}>
                        {isTodayProgressExpanded
                          ? myDayDetails?.showLessLabel?.trim() ||
                            t("homeScreen.showLess")
                          : myDayDetails?.showMoreLabel?.trim() ||
                            t("homeScreen.showMore")}
                      </Text>
                      <Entypo
                        name={
                          isTodayProgressExpanded
                            ? "chevron-up"
                            : "chevron-down"
                        }
                        size={24}
                        color="white"
                        style={styles.showMoreChevron}
                      />
                    </TouchableOpacity>
                  </>
                ) : null}
                <TouchableOpacity
                  style={styles.addDailyProgressButton}
                  onPress={handleAddDailyProgress}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={t("homeScreen.addDailyProgress")}
                >
                  <View style={styles.addDailyProgressInner}>
                    <View style={styles.greenPlusCircle}>
                      <Ionicons name="add" size={16} color="white" />
                    </View>
                    <Text style={styles.addDailyProgressText}>
                      {prepareFigmaForcedSmallCapsText(
                        t("homeScreen.addDailyProgress"),
                      )}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </>
          ) : null}
          {/* Journal week card — only when home API sends journalCard */}
          {journalCard != null ? (
            <View style={styles.journalWeekSection}>
              <JournalingHistoryWeekDashboard
                weekDays={journalingWeekDays}
                title={journalCardTitle}
                buttonLabel={journalCardButton}
                onDayPress={handleJournalDayPress}
                onPressHeader={handleJournalCardButtonPress}
                onBehaviorInsightsPress={handleBehaviorInsightsPress}
              />
            </View>
          ) : null}
          {/* My Dashboard */}
          <View style={styles.dashboardSection}>
            <Text style={styles.dashboardText}>
              {homeDashboard?.title?.trim() || t("homeScreen.myDashboard")}
            </Text>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.customizeContainer, { gap: 6 }]}
              onPress={() => dashboardSheetRef.current?.expand()}
            >
              <Text style={styles.customizeText}>
                {prepareFigmaForcedSmallCapsText(
                  homeDashboard?.customizeLabel?.trim() ||
                    t("homeScreen.customize"),
                )}
              </Text>
              <CustomizeBadgeSettingIcon size={16} color={Colors.light.green} />
            </TouchableOpacity>
          </View>

          {/* Dashboard category filter — all tabs fit the row (no horizontal scroll). */}
          <View style={styles.homeTabsRow}>
            {dashboardTabs.map((tab) => {
              const tabKey = normalizeHomeDashboardTabKey(tab.key);
              const labelKey = getFilterTabTranslationKey(tabKey);
              const translated = t(labelKey);
              const label =
                translated === labelKey
                  ? tab.label?.trim() || tabKey
                  : translated;
              return (
                <Tabs
                  key={tabKey}
                  label={label}
                  tabStyle={styles.myDayFilterTab}
                  textStyle={styles.myDayFilterTabText}
                  inactiveTextColor={Colors.light.dullWhite}
                  onPress={() => {
                    setSelectedDashboardTab(tabKey);
                    setIsDashboardExpanded(false);
                  }}
                  selectedTab={selectedDashboardTabLabel}
                />
              );
            })}
          </View>

          {visibleDashboardSubGoals.map((goal) => {
            const iconColor = Colors.light.white;
            const icon = goal.goalId ? (
              getDetailedIbadahIcon(goal.goalId, iconColor)
            ) : (
              <FontAwesome6
                name="person-praying"
                size={19}
                color={
                  HOME_DASHBOARD_CATEGORY_COLOR[goal.uiCategory] ??
                  Colors.light.ringPrayer
                }
              />
            );
            return (
              <DetailedIbadahsProgressCard
                key={goal.id}
                category={goal.uiCategory}
                title={goal.title}
                subtitleCount={goal.subtitleCount}
                subtitleLabel={goal.subtitleLabel}
                icon={icon}
                iconBgColor={Colors.light.ibadahIconCircleBg}
                percentage={goal.percentage}
                progressColor={goal.progressColor}
                centerIconOnMultiLine={
                  goal.goalId?.startsWith("quran-") ?? false
                }
              />
            );
          })}

          {canExpandDashboard ? (
            <TouchableOpacity
              style={[styles.showMoreButton, { marginTop: 4 }]}
              activeOpacity={0.8}
              onPress={() => setIsDashboardExpanded((prev) => !prev)}
            >
              <Text style={styles.showMoreText}>
                {isDashboardExpanded
                  ? t("homeScreen.showLess")
                  : homeDashboard?.showMoreLabel?.trim() ||
                    t("homeScreen.showMore")}
              </Text>
              <Entypo
                name={isDashboardExpanded ? "chevron-up" : "chevron-down"}
                size={24}
                color="white"
                style={styles.showMoreChevron}
              />
            </TouchableOpacity>
          ) : null}
          <View style={{ marginTop: -8 }}>
            <FastingOverviewCalendarSection date={todayDateKey} />
          </View>
          {isTimeSpentOnDashboard ? (
            <View style={{ marginTop: 4 }}>
              <TimeSpentOverview
                onExpandPress={() => {
                  setIsTimeSpentOpen(true);
                  handleBottomSheetChange("timeSpent", 0);
                }}
                selectedDate={todayDateKey}
                showChartHint={false}
              />
            </View>
          ) : null}
        </Animated.ScrollView>

        {!isAnyBottomSheetOpen ? (
          <HomeFabSpeedDial
            bottomInset={0}
            onAddDailyProgress={handleAddDailyProgress}
            onSetNextMonthsGoals={handleSetNextMonthsGoals}
            onCompleteJournal={handleCompleteJournal}
            completeJournalEnabled={completeJournalEnabled}
          />
        ) : null}
      </View>

      <HomeGoalCycleCalendar
        visible={isCycleCalendarOpen}
        selectedDate={selectedMyDayDate}
        cycleStartDate={goalCycle?.startDate}
        maxDate={todayDateKey}
        onSelectDate={setSelectedMyDayDate}
        onClose={() => setIsCycleCalendarOpen(false)}
      />
      <NamazGoalBottomSheet
        ref={namazBottomSheetRef}
        onClose={() => setIsNamazSheetOpen(false)}
        onChange={(index) => handleBottomSheetChange("namaz", index)}
        date={selectedMyDayDate}
        isOpen={isNamazSheetOpen}
      />
      <TimeSpentBottomSheet
        visible={isTimeSpentOpen}
        selectedDate={todayDateKey}
        onClose={() => {
          setIsTimeSpentOpen(false);
          handleBottomSheetChange("timeSpent", -1);
        }}
      />
      <DashboardCustomizeBottomSheet
        ref={dashboardSheetRef}
        onClose={() => {
          dashboardSheetRef.current?.close();
        }}
        onTimeSpentPress={() => {
          dashboardSheetRef.current?.close();
          setIsTimeSpentOpen(true);
          handleBottomSheetChange("timeSpent", 0);
        }}
        onChange={(index) => handleBottomSheetChange("dashboard", index)}
      />

      <BottomSheetWrapper
        ref={goldenBottomSheetRef}
        snapPoints={["50%", "92%"]}
        bgColor={Colors.light.blackBackground}
        borderRadius={ms(30)}
        handleTopInset={ms(15)}
        onChange={(index) => handleBottomSheetChange("dailyProgress", index)}
      >
        <DailyProgressBottomSheet
          onClose={() => goldenBottomSheetRef.current?.close()}
          isOpen={isDailyProgressSheetOpen}
          resumeTarget={dailyProgressResume}
          onResumeConsumed={handleDailyProgressResumeConsumed}
        />
      </BottomSheetWrapper>

      <WarningModal
        visible={hideMyDayConfirmVisible}
        title={
          myDayDetails?.hidePopup?.title?.trim() ||
          "HIDE YOUR DAILY GOAL ENTRIES?"
        }
        message={(
          myDayDetails?.hidePopup?.description?.trim() ||
          "Your data stays saved, but you won't see the daily breakdown."
        ).replace(/\beach day\b/gi, "daily")}
        primaryButtonText={
          myDayDetails?.hidePopup?.confirm?.trim() || "YES, HIDE"
        }
        secondaryButtonText={
          myDayDetails?.hidePopup?.cancel?.trim() || "CANCEL"
        }
        containerStyle={{ paddingVertical: ms(24) }}
        primaryButtonVariant="green"
        primaryButtonLoading={isTogglingMyDay}
        onPrimaryPress={handleConfirmHideMyDay}
        onSecondaryPress={() => setHideMyDayConfirmVisible(false)}
        onBackdropPress={() => setHideMyDayConfirmVisible(false)}
      />

      <WarningModal
        visible={deleteMyDayConfirmVisible}
        title={
          myDayDetails?.deletePopup?.title?.trim() || "DELETE GOAL PROGRESS?"
        }
        message={
          myDayDetails?.deletePopup?.description?.trim() ||
          "This will permanently remove your progress entry. This can't be undone."
        }
        primaryButtonText={
          myDayDetails?.deletePopup?.confirm?.trim() || "YES, DELETE"
        }
        secondaryButtonText={
          myDayDetails?.deletePopup?.cancel?.trim() || "CANCEL"
        }
        primaryButtonVariant="green"
        primaryButtonLoading={isDeletingMyDayEntry}
        buttonContainerStyle={{ width: "95%" }}
        onPrimaryPress={handleConfirmDeleteMyDayEntry}
        onSecondaryPress={() => {
          setDeleteMyDayConfirmVisible(false);
          setPendingDeleteEntryId(null);
        }}
        onClosePress={() => {
          setDeleteMyDayConfirmVisible(false);
          setPendingDeleteEntryId(null);
        }}
        onBackdropPress={() => {
          setDeleteMyDayConfirmVisible(false);
          setPendingDeleteEntryId(null);
        }}
      />
    </BlackScreenWrapper>
  );
}
