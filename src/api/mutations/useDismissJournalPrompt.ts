import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import {
  JOURNAL_PROMPT_QUERY_KEY,
  type JournalPromptStatus,
} from "../queries/useGetJournalPrompt";

/** Hides the yesterday-journal prompt for the rest of the user's local today. */
const dismissJournalPrompt = async (): Promise<JournalPromptStatus> => {
  const response = await api.post(`api/journal/prompt/dismiss`);
  return response.data?.data;
};

export const useDismissJournalPrompt = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dismissJournalPrompt,
    onSuccess: (status) => {
      if (status) queryClient.setQueryData(JOURNAL_PROMPT_QUERY_KEY, status);
    },
  });
};
