import React from "react";
import { useTranslation } from "react-i18next";
import { OptionSelectStep } from "./OptionSelectStep";
import type { JuzCompletionType } from "../quranRecitationJuzData";

type Props = {
  selectedType: JuzCompletionType;
  onSelectType: (type: JuzCompletionType) => void;
  /** Options the backend logging state allows; the rest are shown dimmed (e.g. Full when no juz is untouched). */
  enabledOptions?: readonly JuzCompletionType[];
  styles: Record<string, object>;
};

const LOGGING_TYPE_OPTIONS: JuzCompletionType[] = ["full", "partial", "both"];

export function JuzLoggingTypeStep({
  selectedType,
  onSelectType,
  enabledOptions = LOGGING_TYPE_OPTIONS,
  styles,
}: Props) {
  const { t } = useTranslation();

  return (
    <OptionSelectStep
      options={LOGGING_TYPE_OPTIONS}
      disabledOptions={LOGGING_TYPE_OPTIONS.filter(
        (option) => !enabledOptions.includes(option),
      )}
      selectedValue={selectedType}
      onSelectValue={onSelectType}
      getLabel={(option) => t(`progressLogging.completionType_${option}`)}
      styles={styles}
    />
  );
}
