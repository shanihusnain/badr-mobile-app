import { useQuery } from "@tanstack/react-query";
import { api } from "..";
import { JOURNAL_PROMPT_QUERY_KEY } from "./useGetJournalPrompt";

/** Speed dial "Complete your journal" button — the backend decides both fields. */
export type JournalPromptButtonStatus = {
  /** false → the menu item is shown dimmed and can't be tapped. */
  enabled: boolean;
  /** Day the journal screen opens on (YYYY-MM-DD); null when there is none. */
  date: string | null;
};

/**
 * Nested under ["journal-prompt"], so every refresh of the prompt (journal
 * save, behaviour change, pull-to-refresh) refreshes the button too.
 */
export const JOURNAL_PROMPT_BUTTON_QUERY_KEY = [
  ...JOURNAL_PROMPT_QUERY_KEY,
  "button",
] as const;

const getJournalPromptButton =
  async (): Promise<JournalPromptButtonStatus | null> => {
    const response = await api.get(`api/journal/prompt/button`);
    return response.data?.data ?? null;
  };

export const useGetJournalPromptButton = () => {
  return useQuery({
    queryKey: JOURNAL_PROMPT_BUTTON_QUERY_KEY,
    queryFn: getJournalPromptButton,
  });
};
