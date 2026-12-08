import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import { JOURNAL_PROMPT_QUERY_KEY } from "../queries/useGetJournalPrompt";

type ToggleJournalingBehaviorParams = {
  behaviorId: string;
  isSelected: boolean;
};

const toggleJournalingBehavior = async ({
  behaviorId,
  isSelected,
}: ToggleJournalingBehaviorParams) => {
  try {
    const response = await api.patch(
      `api/journal/behaviors/${behaviorId}/selection`,
      { isSelected },
    );
    return response.data;
  } catch (error) {
    console.error("Error toggling journaling behavior:", error);
    throw error;
  }
};

export const useToggleTheBehvaior = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: toggleJournalingBehavior,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-behaviors"] });
      // Selecting the first behaviour can make the journal (and its button) available.
      queryClient.invalidateQueries({ queryKey: JOURNAL_PROMPT_QUERY_KEY });
    },
    onError: (error) => {
      console.error("Error toggling journaling behavior:", error);
    },
  });
};
