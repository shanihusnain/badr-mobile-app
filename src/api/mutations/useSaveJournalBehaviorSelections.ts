import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import { JOURNAL_PROMPT_QUERY_KEY } from "../queries/useGetJournalPrompt";

type SaveJournalBehaviorSelectionsParams = {
  /** Every selected behavior across all categories (replaces the selection). */
  behaviorIds: string[];
};

const saveJournalBehaviorSelections = async ({
  behaviorIds,
}: SaveJournalBehaviorSelectionsParams) => {
  const response = await api.put("api/journal/behaviors/selections", {
    behaviorIds,
  });
  return response.data;
};

/**
 * PUT the journal selection. The backend validates it (e.g. 400 "Choose at
 * least one behavior in each category: …"); callers show its `message`.
 */
export const useSaveJournalBehaviorSelections = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveJournalBehaviorSelections,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-behaviors"] });
      queryClient.invalidateQueries({ queryKey: JOURNAL_PROMPT_QUERY_KEY });
    },
  });
};
