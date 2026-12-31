import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { api } from "..";
import { showToast } from "@/src/config/toastConfig";
import { resolveQuranType } from "@/src/utils/quranGoalMap";
import {
  invalidateQuranLoggingState,
  quranLogRequestConfig,
} from "../quranLogRequest";

/**
 * RECITATION_COMPLETION log body — shape is implied by which fields are sent
 * (no separate `mode` field):
 *   Full     fromItemNumber + toItemNumber
 *   Partial  itemNumber + fromAyah + toAyah
 *   Both     all five
 */
export type LogQuranRecitationCompletionPayload = {
  /** Same key on a retry of the same save → the backend replays, never saves twice. */
  idempotencyKey?: string;
  quranGoalType?: string;
  date: string;
  /** 24h HH:mm — optional. */
  sessionStartTime?: string;
  durationMinutes?: number;
  /** Full / Both — inclusive whole-juz range. */
  fromItemNumber?: number;
  toItemNumber?: number;
  /** Partial / Both — open juz number. */
  itemNumber?: number;
  fromAyah?: number;
  toAyah?: number;
};

export const logQuranRecitationCompletion = async ({
  idempotencyKey,
  quranGoalType = "RECITATION_COMPLETION",
  date,
  sessionStartTime,
  durationMinutes,
  fromItemNumber,
  toItemNumber,
  itemNumber,
  fromAyah,
  toAyah,
}: LogQuranRecitationCompletionPayload) => {
  const type = resolveQuranType(quranGoalType);
  const body: Record<string, unknown> = { date };

  if (sessionStartTime) {
    body.sessionStartTime = sessionStartTime;
  }
  if (typeof durationMinutes === "number") {
    body.durationMinutes = durationMinutes;
  }

  if (
    typeof fromItemNumber === "number" &&
    typeof toItemNumber === "number"
  ) {
    body.fromItemNumber = fromItemNumber;
    body.toItemNumber = toItemNumber;
  }

  if (
    typeof itemNumber === "number" &&
    typeof fromAyah === "number" &&
    typeof toAyah === "number"
  ) {
    body.itemNumber = itemNumber;
    body.fromAyah = fromAyah;
    body.toAyah = toAyah;
  }

  const response = await api.post(
    `api/goal-cycles/current/quran-goals/${type}/log`,
    body,
    quranLogRequestConfig(idempotencyKey)
  );
  return response.data;
};

export const useLogQuranRecitationCompletionGoal = () => {
  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["quran-goal-frame"] });
    queryClient.invalidateQueries({ queryKey: ["quran-goal-detail"] });
    queryClient.invalidateQueries({ queryKey: ["quran-goal-achievements"] });
    queryClient.invalidateQueries({ queryKey: ["quran-goal-insights"] });
    queryClient.invalidateQueries({ queryKey: ["all-quran-goals"] });
    queryClient.invalidateQueries({ queryKey: ["goal-cycle-categories"] });
    queryClient.invalidateQueries({
      queryKey: ["goal-cycle-category-goals"],
    });
  };

  return useMutation({
    mutationFn: logQuranRecitationCompletion,
    onSuccess: () => {
      void invalidateQuranLoggingState(queryClient);
      invalidate();
      showToast("success", "Quran activity logged successfully");
    },
    onError: (error) => {
      // A refused log (409) returns the fresh state; re-read it either way.
      void invalidateQuranLoggingState(queryClient);
      if (axios.isAxiosError(error)) {
        const data = error.response?.data as
          | { message?: string | string[] }
          | undefined;
        if (Array.isArray(data?.message) && data.message.length > 0) {
          showToast("error", data.message.join(", "));
          return;
        }
        if (typeof data?.message === "string" && data.message.trim()) {
          showToast("error", data.message.trim());
        }
      }
    },
  });
};
