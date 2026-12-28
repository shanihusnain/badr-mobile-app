import { CheckIcon, FilterIcon, PlusAddIcon } from "@/assets/icons";
import PrimaryButton from "@/components/atoms/Primary-button";
import { TaperedCircleBorder } from "@/components/atoms/TaperedCircleBorder";
import { TopSpace } from "@/components/atoms/TopSpace";
import WarningModal from "@/components/atoms/WarningModal";
import { BottomSheetWrapper } from "@/components/molecules/BottomSheetWrapper";
import { Colors } from "@/constants/theme";
import {
  toJournalBehaviorCategoryParam,
  useGetJournalBehaviors,
  type JournalBehavior,
  type JournalBehaviorCategory,
} from "@/src/api/queries/useGetJournalBehavior";
import BottomSheet, {
  BottomSheetFlatList,
  BottomSheetFooter,
} from "@gorhom/bottom-sheet";
import type { BottomSheetFooterProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetFooter/types";
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { planStyles as styles } from "../styles";
import { PlanTabBar } from "./PlanTabBar";
import { useToggleTheBehvaior } from "@/src/api/mutations/useToggleTheBehvaior";
import { useSaveJournalBehaviorSelections } from "@/src/api/mutations/useSaveJournalBehaviorSelections";
import { getApiErrorMessage } from "@/src/config/toastConfig";
import { ms } from "@/src/utils/responsive";

const CUSTOMIZE_DESCRIPTION =
  'Inspired by the Hadith of the Prophet (PBUH),"The most beloved of you to Allah are the best of you in character," this feature allows you to select behaviors and practices to track daily, fostering growth in your character.';
/** Minimum time the "Customizing" ring runs, even if the save returns sooner. */
const CUSTOMIZE_LOADING_DURATION_MS = 3000;

type PlanTab = {
  id: number;
  title: string;
};

type JournalHabitRow = JournalBehavior & {
  isAdded: boolean;
};

/**
 * Categories in the tab being left that would stay with no selection.
 * - A category tab: warn when none of its behaviors is selected.
 * - The All tab: warn only when nothing at all is selected (otherwise the user
 *   could never leave All to fill an empty category on its own tab).
 * Categories with no behaviors are never flagged (nothing to select).
 * Labels come from the backend: `categories[].label`, then `categoryLabel`.
 */
function getEmptyCategoryLabels(
  habits: JournalHabitRow[],
  backendCategories: JournalBehaviorCategory[] | undefined,
  isAllTab: boolean,
): string[] {
  if (isAllTab && habits.some((habit) => habit.isAdded)) return [];
  return getCategoriesWithNoSelection(habits, backendCategories);
}

/** Labels of every category (present in `habits`) with zero selected. */
function getCategoriesWithNoSelection(
  habits: JournalHabitRow[],
  backendCategories: JournalBehaviorCategory[] | undefined,
): string[] {
  if (habits.length === 0) return [];

  const byCategory = new Map<string, { label: string; selected: number }>();
  for (const habit of habits) {
    const key = String(habit.category ?? "").trim().toUpperCase();
    const entry = byCategory.get(key) ?? {
      label:
        backendCategories
          ?.find((category) => String(category.key).toUpperCase() === key)
          ?.label?.trim() ||
        habit.categoryLabel?.trim() ||
        key,
      selected: 0,
    };
    if (habit.isAdded) entry.selected += 1;
    byCategory.set(key, entry);
  }

  return [...byCategory.values()]
    .filter((entry) => entry.selected === 0)
    .map((entry) => entry.label);
}

/** Same wording as the backend's 400 for this rule. */
function buildEmptyCategoryWarning(labels: string[]): string {
  return `Choose at least one behavior in each category: ${labels.join(", ")}.`;
}

type JournalCustomizeBottomSheetProps = {
  journalTabs: PlanTab[];
  selectedJournalTab: number;
  onSelectJournalTab: (tabId: number) => void;
  onCustomizePress?: (selectedBehaviorIds: string[]) => void;
  /**
   * True while the user has never customized their journal. Their first
   * customization then ends on the "start practicing tomorrow" frame.
   */
  isFirstCustomization?: boolean;
  /** OK on the first-customization frame. */
  onFirstCustomizationDone?: () => void;
  onClose?: () => void;
  onChange?: (index: number) => void;
};

export const JournalCustomizeBottomSheet = forwardRef<
  BottomSheet,
  JournalCustomizeBottomSheetProps
>(function JournalCustomizeBottomSheet(
  {
    journalTabs,
    selectedJournalTab,
    onSelectJournalTab,
    onCustomizePress,
    isFirstCustomization = false,
    onFirstCustomizationDone,
    onClose,
    onChange,
  },
  ref,
) {
  const safeAreaInsets = useSafeAreaInsets();
  /**
   * Taps not yet confirmed by the backend (behaviorId → selected). Kept across
   * tab switches; each entry is dropped once every loaded backend list agrees,
   * or when its request fails.
   */
  const [selectionOverrides, setSelectionOverrides] = useState<
    Record<string, boolean>
  >({});
  /** Latest tap per behavior, so an older request can't undo a newer tap. */
  const toggleSeqRef = useRef<Record<string, number>>({});
  const [customizationProgress, setCustomizationProgress] = useState(0);
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [isCustomized, setIsCustomized] = useState(false);
  /** "Start practicing tomorrow" frame, shown after a first customization. */
  const [showFirstCustomizationIntro, setShowFirstCustomizationIntro] =
    useState(false);
  /** Backend error `message` for the warning modal; null when hidden. */
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );
  const completionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedJournalTabTitle =
    journalTabs.find((tab) => tab.id === selectedJournalTab)?.title ?? "All";

  const categoryParam = toJournalBehaviorCategoryParam(selectedJournalTabTitle);
  const { data: journalBehaviors } = useGetJournalBehaviors(categoryParam);
  // Every category — the Customize PUT replaces the whole selection.
  const { data: allJournalBehaviors } = useGetJournalBehaviors();

  // Drop overrides the backend now reflects in every loaded list (current tab
  // and All), so neither the counts nor the Customize payload use stale data.
  useEffect(() => {
    const sources = [
      journalBehaviors?.behaviors,
      allJournalBehaviors?.behaviors,
    ].filter((list): list is JournalBehavior[] => Array.isArray(list));
    if (sources.length === 0) return;

    setSelectionOverrides((previous) => {
      let changed = false;
      const next: Record<string, boolean> = {};
      for (const [behaviorId, isSelected] of Object.entries(previous)) {
        const synced = sources.every((list) => {
          const match = list.find((b) => b.behaviorId === behaviorId);
          return match == null || match.isSelected === isSelected;
        });
        const seenSomewhere = sources.some((list) =>
          list.some((b) => b.behaviorId === behaviorId),
        );
        if (synced && seenSomewhere) {
          changed = true;
        } else {
          next[behaviorId] = isSelected;
        }
      }
      return changed ? next : previous;
    });
  }, [journalBehaviors?.behaviors, allJournalBehaviors?.behaviors]);

  useEffect(
    () => () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      if (completionTimeoutRef.current) {
        clearTimeout(completionTimeoutRef.current);
      }
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    },
    [],
  );

  const journalHabits = useMemo<JournalHabitRow[]>(() => {
    const behaviors = journalBehaviors?.behaviors ?? [];

    return behaviors.map((behavior) => ({
      ...behavior,
      isAdded: selectionOverrides[behavior.behaviorId] ?? behavior.isSelected,
    }));
  }, [journalBehaviors?.behaviors, selectionOverrides]);

  const { mutate: toggleJournalingBehavior } = useToggleTheBehvaior();
  const { mutateAsync: saveSelections } = useSaveJournalBehaviorSelections();

  const clearOverride = useCallback((behaviorId: string) => {
    setSelectionOverrides((previous) => {
      if (!(behaviorId in previous)) return previous;
      const { [behaviorId]: _removed, ...rest } = previous;
      return rest;
    });
  }, []);

  const handleToggleHabit = useCallback(
    (behaviorId: string, isAdded: boolean) => {
      const isSelected = !isAdded;
      const seq = (toggleSeqRef.current[behaviorId] ?? 0) + 1;
      toggleSeqRef.current[behaviorId] = seq;
      setSelectionOverrides((previous) => ({
        ...previous,
        [behaviorId]: isSelected,
      }));
      toggleJournalingBehavior(
        { behaviorId, isSelected },
        {
          // Backend rejected it (e.g. last behavior in a category): undo the
          // tick — unless a newer tap superseded it — and show its message.
          onError: (error) => {
            if (toggleSeqRef.current[behaviorId] === seq) {
              clearOverride(behaviorId);
            }
            setWarningMessage(getApiErrorMessage(error));
          },
        },
      );
    },
    [clearOverride, toggleJournalingBehavior],
  );

  const isAllTab = categoryParam == null;

  // Leaving a tab with an empty category shows the warning (the backend can't
  // see tab switches). Counts use backend `isSelected` plus pending taps.
  const handleSelectJournalTab = useCallback(
    (tabId: number) => {
      if (tabId === selectedJournalTab) return;
      // Going to All is always allowed: it lists the empty category's
      // behaviors too, and the backend still rejects Customize if any
      // category is left empty.
      const destinationTab = journalTabs.find((tab) => tab.id === tabId);
      const isGoingToAllTab =
        destinationTab != null &&
        toJournalBehaviorCategoryParam(destinationTab.title) == null;
      // Current tab not loaded yet (or failed): nothing known to be empty.
      if (isGoingToAllTab || journalBehaviors?.behaviors == null) {
        onSelectJournalTab(tabId);
        return;
      }
      const emptyLabels = getEmptyCategoryLabels(
        journalHabits,
        journalBehaviors.categories ?? allJournalBehaviors?.categories,
        isAllTab,
      );
      if (emptyLabels.length > 0) {
        setWarningMessage(buildEmptyCategoryWarning(emptyLabels));
        return;
      }
      onSelectJournalTab(tabId);
    },
    [
      allJournalBehaviors?.categories,
      isAllTab,
      journalBehaviors?.behaviors,
      journalBehaviors?.categories,
      journalHabits,
      journalTabs,
      onSelectJournalTab,
      selectedJournalTab,
    ],
  );

  const stopProgress = useCallback(() => {
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  const handleCustomizePress = useCallback(async () => {
    if (isCustomizing || isCustomized) return;

    // Full selection across all categories, with this tab's pending taps.
    const selectedBehaviorIds = (allJournalBehaviors?.behaviors ?? [])
      .filter(
        (behavior) =>
          selectionOverrides[behavior.behaviorId] ?? behavior.isSelected,
      )
      .map((behavior) => behavior.behaviorId);
    const startedAt = Date.now();
    // Read now: the save makes the backend drop customizeJournalCard.
    const wasFirstCustomization = isFirstCustomization;

    setCustomizationProgress(0);
    setIsCustomizing(true);

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      // Hold short of 100% until the backend has accepted the selection.
      setCustomizationProgress(
        Math.min(95, (elapsed / CUSTOMIZE_LOADING_DURATION_MS) * 100),
      );
    }, 30);

    try {
      await Promise.all([
        saveSelections({ behaviorIds: selectedBehaviorIds }),
        new Promise<void>((resolve) => {
          completionTimeoutRef.current = setTimeout(
            resolve,
            CUSTOMIZE_LOADING_DURATION_MS,
          );
        }),
      ]);
    } catch (error) {
      if (completionTimeoutRef.current) {
        clearTimeout(completionTimeoutRef.current);
        completionTimeoutRef.current = null;
      }
      stopProgress();
      setCustomizationProgress(0);
      setIsCustomizing(false);
      setWarningMessage(getApiErrorMessage(error));
      return;
    }

    stopProgress();
    setCustomizationProgress(100);
    setIsCustomizing(false);
    setIsCustomized(true);

    closeTimeoutRef.current = setTimeout(() => {
      onCustomizePress?.(selectedBehaviorIds);
      setCustomizationProgress(0);
      // Same Modal swaps to the intro frame (a second Modal opening while
      // this one closes is dropped on iOS).
      if (wasFirstCustomization) setShowFirstCustomizationIntro(true);
      setIsCustomized(false);
    }, 700);
  }, [
    allJournalBehaviors?.behaviors,
    isFirstCustomization,
    isCustomized,
    isCustomizing,
    onCustomizePress,
    saveSelections,
    selectionOverrides,
    stopProgress,
  ]);

  const renderFooter = useCallback(
    (props: BottomSheetFooterProps) => (
      <BottomSheetFooter {...props} bottomInset={safeAreaInsets.bottom}>
        <View style={styles.journalCustomizeSheetFooter}>
          <PrimaryButton
            text="CUSTOMIZE"
            onPress={handleCustomizePress}
            style={styles.journalCustomizeSheetButton}
          />
        </View>
      </BottomSheetFooter>
    ),
    [handleCustomizePress, safeAreaInsets.bottom],
  );

  const renderHabitItem = useCallback(
    ({ item }: { item: JournalHabitRow }) => (
      <View style={styles.journalCustomizeHabitRow}>
        <View style={styles.journalCustomizeHabitTextBlock}>
          <Text style={styles.journalCustomizeHabitTitle}>{item.title}</Text>
          <Text style={styles.journalCustomizeHabitDescription}>
            {item.description}
          </Text>
        </View>
        <Pressable
          style={styles.journalCustomizeHabitIconWrap}
          onPress={() => handleToggleHabit(item.behaviorId, item.isAdded)}
        >
          {item.isAdded ? (
            <View style={styles.journalCustomizeHabitCheckWrap}>
              <CheckIcon color={Colors.light.white} />
            </View>
          ) : (
            // Same diameter as the green tick circle (journalCustomizeHabitCheckWrap).
            <PlusAddIcon size={ms(28)} color={Colors.light.white} />
          )}
        </Pressable>
      </View>
    ),
    [handleToggleHabit],
  );

  const listHeader = useMemo(
    () => (
      <>
        <TopSpace top={ms(16)} />
        <Text style={styles.journalCustomizeSheetTitle}>
          CUSTOMIZE YOUR JOURNAL
        </Text>
        <TopSpace top={ms(16)} />
        <Text style={styles.journalCustomizeSheetDescription}>
          Inspired by the Hadith of the Prophet (PBUH),
          <Text style={styles.journalCustomizeSheetDescriptionItalic}>
            {`"The most beloved of you to Allah are the best of you in character,"`}
          </Text>
          {" this feature allows you to select behaviors and practices to track daily, fostering growth in your character."}
        </Text>
        <TopSpace top={ms(16)} />
        <PlanTabBar
          tabs={journalTabs}
          selectedTab={selectedJournalTab}
          onSelectTab={handleSelectJournalTab}
          scrollable
        />
        <TopSpace top={ms(16)} />
      </>
    ),
    [handleSelectJournalTab, journalTabs, selectedJournalTab],
  );

  return (
    <BottomSheetWrapper
      ref={ref}
      snapPoints={["100%"]}
      bgColor={Colors.light.darkgrey}
      onClose={onClose}
      onChange={onChange}
      scrollable={false}
    >
      <Modal
        transparent
        visible={isCustomizing || isCustomized || showFirstCustomizationIntro}
        animationType="fade"
      >
        {showFirstCustomizationIntro ? (
          <View
            style={[
              styles.journalCustomizeProgressOverlay,
              styles.journalFirstCustomizeIntro,
              { paddingBottom: safeAreaInsets.bottom + ms(24) },
            ]}
          >
            <View style={styles.journalFirstCustomizeIntroBody}>
              <FilterIcon size={ms(36)} color={Colors.light.white} />
              <Text style={styles.journalFirstCustomizeIntroText}>
                START PRACTICING YOUR SELECTED BEHAVIORS TOMORROW. YOU CAN BEGIN
                FILLING IN YOUR DAILY JOURNAL THE DAY AFTER.
              </Text>
            </View>
            <PrimaryButton
              text="OK"
              onPress={() => {
                setShowFirstCustomizationIntro(false);
                onFirstCustomizationDone?.();
              }}
              style={styles.journalCustomizeSheetButton}
            />
          </View>
        ) : (
        <View style={styles.journalCustomizeProgressOverlay}>
          <View style={styles.journalCustomizeProgressContainer}>
            <View style={styles.journalCustomizeProgressRing}>
              <TaperedCircleBorder
                percentage={`${customizationProgress}%`}
                borderColor={Colors.light.dullWhiteOpacity}
                size={ms(170)}
                variant="illuminated"
                glowColorOverride={Colors.light.golden}
              >
                <Text style={styles.journalCustomizeProgressText}>
                  {isCustomized ? "CUSTOMIZED" : "CUSTOMIZING"}
                </Text>
              </TaperedCircleBorder>
            </View>
          </View>
        </View>
        )}
      </Modal>
      {!isCustomizing && !isCustomized ? (
        <>
          <BottomSheetFlatList
            data={journalHabits}
            keyExtractor={(item) => item.behaviorId}
            renderItem={renderHabitItem}
            ListHeaderComponent={listHeader}
            contentContainerStyle={styles.journalCustomizeSheetListContent}
            showsVerticalScrollIndicator={false}
            enableFooterMarginAdjustment
          />
          <View style={styles.journalCustomizeSheetFooter}>
            <PrimaryButton
              text="CUSTOMIZE"
              onPress={handleCustomizePress}
              style={styles.journalCustomizeSheetButton}
            />
          </View>
        </>
      ) : null}
      {/* Backend error text, or the tab-switch warning (backend labels). */}
      <WarningModal
        visible={warningMessage != null}
        title="ACTION REQUIRED"
        message={warningMessage ?? ""}
        primaryButtonText="OK"
        secondaryButtonText={null}
        onPrimaryPress={() => setWarningMessage(null)}
        onBackdropPress={() => setWarningMessage(null)}
      />
    </BottomSheetWrapper>
  );
});
