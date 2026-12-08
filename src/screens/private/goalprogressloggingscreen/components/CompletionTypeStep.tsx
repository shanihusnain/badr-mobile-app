import React from "react";
import { useTranslation } from "react-i18next";
import { OptionSelectStep } from "./OptionSelectStep";
import type { CompletionType } from "../quranRecitationCompletionTarget";

type Props = {
  selectedType: CompletionType;
  onSelectType: (type: CompletionType) => void;
  /** Options the backend logging state allows; the rest are shown dimmed (e.g. Full when no juz is untouched). */
  enabledOptions?: readonly CompletionType[];
  styles: Record<string, object>;
};

const COMPLETION_TYPE_OPTIONS: CompletionType[] = ["full", "partial", "both"];

export function CompletionTypeStep({
  selectedType,
  onSelectType,
  enabledOptions = COMPLETION_TYPE_OPTIONS,
  styles,
}: Props) {
  const { t } = useTranslation();

  return (
    <OptionSelectStep
      options={COMPLETION_TYPE_OPTIONS}
      disabledOptions={COMPLETION_TYPE_OPTIONS.filter(
        (option) => !enabledOptions.includes(option),
      )}
      selectedValue={selectedType}
      onSelectValue={onSelectType}
      getLabel={(option) => t(`progressLogging.completionType_${option}`)}
      styles={styles}
    />
  );
}
