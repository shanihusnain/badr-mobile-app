import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "..";
import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import { resolveQuranType } from "@/src/utils/quranGoalMap";
import {
  invalidateQuranLoggingState,
  quranLogRequestConfig,
} from "../quranLogRequest";

export type LogQuranMemorisationSurahPayload = {
  /** Same key on a retry of the same save → the backend replays, never saves twice. */
  idempotencyKey?: string;
  /** Backend type — defaults to MEMORIZATION_SURAH. */
  quranGoalType?: string;
  date: string;
  /** 24h HH:mm */
  sessionStartTime: string;
  durationMinutes: number;
  itemType?: "SURAH";
  /** Quran surah number */
  itemNumber: number;
  fromAyah: number;
  toAyah: number;
};

const logQuranMemorisationSurah = async ({
  idempotencyKey,
  quranGoalType = "MEMORIZATION_SURAH",
  date,
  sessionStartTime,
  durationMinutes,
  itemType = "SURAH",
  itemNumber,
  fromAyah,
  toAyah,
}: LogQuranMemorisationSurahPayload) => {
  const type = resolveQuranType(quranGoalType);
  const response = await api.post(
    `api/goal-cycles/current/quran-goals/${type}/log`,
    {
      date,
      sessionStartTime,
      durationMinutes,
      itemType,
      itemNumber,
      fromAyah,
      toAyah,
    },
    quranLogRequestConfig(idempotencyKey)
  );
  return response.data;
};

export const useLogQuranMemorisationSurahGoal = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logQuranMemorisationSurah,
    onSuccess: () => {
      void invalidateQuranLoggingState(queryClient);
      queryClient.invalidateQueries({ queryKey: ["quran-goal-frame"] });
      queryClient.invalidateQueries({ queryKey: ["quran-goal-detail"] });
      queryClient.invalidateQueries({ queryKey: ["quran-goal-achievements"] });
      queryClient.invalidateQueries({ queryKey: ["quran-goal-insights"] });
      queryClient.invalidateQueries({ queryKey: ["all-quran-goals"] });
      queryClient.invalidateQueries({ queryKey: ["goal-cycle-categories"] });
      queryClient.invalidateQueries({
        queryKey: ["goal-cycle-category-goals"],
      });
      showToast("success", "Quran activity logged successfully");
    },
    onError: (error) => {
      // A refused log (409) returns the fresh state; re-read it either way.
      void invalidateQuranLoggingState(queryClient);
      showToast(
        "error",
        getApiErrorMessage(error, "Failed to log memorisation"),
      );
    },
  });
};
