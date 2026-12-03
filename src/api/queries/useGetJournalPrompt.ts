import { useQuery } from "@tanstack/react-query";
import { api } from "..";

/** Why the backend hides the prompt today; null when it shows. */
export type JournalPromptHiddenReason = "NOT_STARTED" | "DISMISSED" | "FILLED";

export type JournalPromptStatus = {
  show: boolean;
  /** The user's LOCAL yesterday (saved timezone), YYYY-MM-DD. */
  date: string;
  hiddenReason: JournalPromptHiddenReason | null;
};

export const JOURNAL_PROMPT_QUERY_KEY = ["journal-prompt"] as const;

const getJournalPrompt = async (): Promise<JournalPromptStatus> => {
  const response = await api.get(`api/journal/prompt`);
  return response.data?.data;
};

export const useGetJournalPrompt = () => {
  return useQuery({
    queryKey: JOURNAL_PROMPT_QUERY_KEY,
    queryFn: getJournalPrompt,
  });
};
