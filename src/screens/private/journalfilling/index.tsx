import React, { useCallback, useLayoutEffect, useState } from "react";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useHeaderHeight } from "expo-router/react-navigation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Colors } from "@/constants/theme";
import { JournalFillingHeader } from "@/components/atoms/JournalFillingHeader";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { DiscardJournalDialog } from "./components/DiscardJournalDialog";
import { JournalDateSelector } from "./components/JournalDateSelector";
import { JournalDateTextRow } from "./components/JournalDateTextRow";
import { JournalNotesInput } from "./components/JournalNotesInput";
import { JournalSaveButton } from "./components/JournalSaveButton";
import { JournalSection } from "./components/JournalSection";
import { JournalTitleRow } from "./components/JournalInsightsButton";
import { JournalFillingTopGradient } from "./components/JournalFillingTopGradient";
import { JournalCalendarModal } from "./components/JournalCalendarModal";
import { journalFillingStyles as styles } from "./styles";
import { useJournalFillingProps } from "./useJournalFillingProps";

export type JournalFillingScreenProps = {
  /** Override route param — used when embedded in a home bottom sheet. */
  initialDateKey?: string;
  /** `sheet` renders an inline close header and skips stack navigation header. */
  presentation?: "screen" | "sheet";
  onClose?: () => void;
  userName?: string;
};

export function JournalFillingScreen({
  initialDateKey: initialDateKeyProp,
  presentation = "screen",
  onClose,
  userName,
}: JournalFillingScreenProps = {}) {
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  const { date } = useLocalSearchParams<{ date?: string | string[] }>();
  const routeDateKey = Array.isArray(date) ? date[0] : date;
  const initialDateKey = initialDateKeyProp ?? routeDateKey;
  const isSheet = presentation === "sheet";

  const {
    sections,
    dateCapsules,
    selectedDateKey,
    screenTitle,
    draft,
    hasChanges,
    canLog,
    isLoadingEntry,
    isSaving,
    isSaved,
    showEdit,
    showDiscardDialog,
    dontShowDiscardAgain,
    handleSelectDate,
    handlePreviousDay,
    handleNextDay,
    handleAnswerChange,
    handleNotesChange,
    handleSave,
    handleBack,
    handleInsightsPress,
    handleToggleDontShowAgain,
    handleCompleteJournal,
    handleDismissJournal,
    notesPlaceholder,
    saveLabel,
    discardDialogTitle,
    discardDialogBody,
    discardDialogCheckbox,
    discardDialogComplete,
    discardDialogDismiss,
    calendarVisible,
    calendarWindowStartKey,
    calendarWindowEndKey,
    calendarCompletionMap,
    availableDateKeys,
    isLoadingCalendar,
    openCalendar,
    closeCalendar,
    shiftCalendarWindow,
    handleCalendarDayPress,
  } = useJournalFillingProps({
    initialDateKey,
    userName,
    onRequestClose: onClose,
  });

  const handleEditPress = useCallback(() => {
    router.push({
      pathname: "/(tabs)/(plan)",
      params: { customizeJournal: "true" },
    });
  }, []);

  useLayoutEffect(() => {
    // Don't touch the parent route header when embedded in a home sheet.
    if (isSheet) return;
    navigation.setOptions({
      header: () => (
        <JournalFillingHeader
          showEdit={showEdit}
          onBackPress={handleBack}
          onEditPress={handleEditPress}
        />
      ),
    });
  }, [handleBack, handleEditPress, isSheet, navigation, showEdit]);

  const renderSection = useCallback(
    (section: (typeof sections)[number]) => (
      <JournalSection
        key={section.id}
        title={section.title}
        questions={section.questions}
        answers={draft.answers}
        onAnswerChange={handleAnswerChange}
        disabled={!canLog}
      />
    ),
    [canLog, draft.answers, handleAnswerChange],
  );

  const topPadding = isSheet ? 8 : headerHeight;

  // First fetch: only the header + spinner (like Connect home). Later date
  // changes keep the date strip and show the spinner in the body only.
  const [hasLoadedOnce, setHasLoadedOnce] = useState(!isLoadingEntry);
  if (!hasLoadedOnce && !isLoadingEntry) setHasLoadedOnce(true);
  const isInitialLoading = !hasLoadedOnce;

  return (
    <View style={[styles.screen, isSheet && styles.sheetScreen]}>
      {isSheet ? (
        <JournalFillingHeader
          showEdit={showEdit}
          onBackPress={handleBack}
          onEditPress={handleEditPress}
          backgroundColor={Colors.light.blackBackground}
          compact
        />
      ) : null}

      {isInitialLoading ? (
        <View style={[styles.loadingContainer, { paddingTop: topPadding }]}>
          <LoadingComponent size="large" />
        </View>
      ) : (
        <>
          <JournalFillingTopGradient style={styles.topGradient}>
            <View
              style={[styles.topGradientContent, { paddingTop: topPadding }]}
            >
              <JournalDateTextRow
                selectedDateKey={selectedDateKey}
                onPressDate={openCalendar}
                onPressPrevDay={handlePreviousDay}
                onPressNextDay={handleNextDay}
                canGoNextDay={
                  availableDateKeys.length === 0 ||
                  availableDateKeys.indexOf(selectedDateKey) <
                    availableDateKeys.length - 1
                }
              />
              <JournalDateSelector
                dates={dateCapsules}
                onSelectDate={handleSelectDate}
              />
              <View style={styles.titleRowContainer}>
                <JournalTitleRow
                  title={screenTitle}
                  onInsightsPress={handleInsightsPress}
                />
              </View>
            </View>
          </JournalFillingTopGradient>

          <JournalCalendarModal
            visible={calendarVisible}
            selectedDateKey={selectedDateKey}
            windowStartDateKey={calendarWindowStartKey}
            windowEndDateKey={calendarWindowEndKey}
            completionMap={calendarCompletionMap}
            availableDateKeys={availableDateKeys}
            isLoading={isLoadingCalendar}
            onClose={closeCalendar}
            onPrevWindow={() => shiftCalendarWindow(-1)}
            onNextWindow={() => shiftCalendarWindow(1)}
            onSelectDate={handleCalendarDayPress}
          />

          {isLoadingEntry ? (
            <View style={styles.loadingContainer}>
              <LoadingComponent size="large" />
            </View>
          ) : (
            <>
              <KeyboardAwareScrollView
                style={styles.body}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                enableAutomaticScroll
                extraScrollHeight={140}
              >
                {sections.map(renderSection)}

                <JournalNotesInput
                  value={draft.notes}
                  onChangeText={handleNotesChange}
                  placeholder={notesPlaceholder}
                  editable={canLog}
                />
              </KeyboardAwareScrollView>

              <JournalSaveButton
                label={saveLabel}
                disabled={!canLog || !hasChanges}
                loading={isSaving}
                saved={isSaved}
                bottomInset={
                  isSheet ? Math.max(insets.bottom, 8) : insets.bottom
                }
                onPress={handleSave}
              />
            </>
          )}
        </>
      )}

      <DiscardJournalDialog
        visible={showDiscardDialog}
        title={discardDialogTitle}
        body={discardDialogBody}
        checkboxLabel={discardDialogCheckbox}
        dontShowAgain={dontShowDiscardAgain}
        primaryButtonText={discardDialogComplete}
        secondaryButtonText={discardDialogDismiss}
        onToggleDontShowAgain={handleToggleDontShowAgain}
        onCompleteJournal={handleCompleteJournal}
        onDismissJournal={handleDismissJournal}
      />
    </View>
  );
}
