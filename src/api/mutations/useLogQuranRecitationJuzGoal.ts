import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { api } from "..";
import { showToast } from "@/src/config/toastConfig";
import { resolveQuranType } from "@/src/utils/quranGoalMap";
import {
  invalidateQuranLoggingState,
  quranLogRequestConfig,
} from "../quranLogRequest";

export type LogQuranRecitationJuzPayload = {
  /** Same key on a retry of the same save → the backend replays, never saves twice. */
  idempotencyKey?: string;
  /** Backend type — defaults to RECITATION_JUZ. */
  quranGoalType?: string;
  date: string;
  /** 24h HH:mm — optional; omit when the wizard skipped start time. */
  sessionStartTime?: string;
  /** Minutes for this verse-range sitting. */
  durationMinutes?: number;
  itemType?: "JUZ";
  /** Quran juz number (1–30). */
  itemNumber: number;
  /** 1-based position within the juz (not global ayah id). */
  fromAyah: number;
  toAyah: number;
};

export const logQuranRecitationJuz = async ({
  idempotencyKey,
  quranGoalType = "RECITATION_JUZ",
  date,
  sessionStartTime,
  durationMinutes,
  itemType = "JUZ",
  itemNumber,
  fromAyah,
  toAyah,
}: LogQuranRecitationJuzPayload) => {
  const type = resolveQuranType(quranGoalType);
  const body: Record<string, unknown> = {
    date,
    itemType,
    itemNumber,
    fromAyah,
    toAyah,
  };
  if (sessionStartTime) {
    body.sessionStartTime = sessionStartTime;
  }
  if (typeof durationMinutes === "number") {
    body.durationMinutes = durationMinutes;
  }

  const response = await api.post(
    `api/goal-cycles/current/quran-goals/${type}/log`,
    body,
    quranLogRequestConfig(idempotencyKey)
  );
  return response.data;
};

/** Sequential verse-range posts (full range = one POST per juz). Toast once. */
export const logQuranRecitationJuzBatch = async (
  payloads: LogQuranRecitationJuzPayload[],
) => {
  if (payloads.length === 0) {
    throw new Error("No juz recitation payloads to log");
  }
  let last: unknown;
  for (const payload of payloads) {
    last = await logQuranRecitationJuz(payload);
  }
  return last;
};

export const useLogQuranRecitationJuzGoal = () => {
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
    mutationFn: (
      input: LogQuranRecitationJuzPayload | LogQuranRecitationJuzPayload[],
    ) =>
      Array.isArray(input)
        ? logQuranRecitationJuzBatch(input)
        : logQuranRecitationJuz(input),
    onSuccess: () => {
      void invalidateQuranLoggingState(queryClient);
      invalidate();
      showToast("success", "Quran activity logged successfully");
    },
    onError: (error) => {
      // A refused log (409) returns the fresh state; re-read it either way.
      void invalidateQuranLoggingState(queryClient);
      // Prefer backend `message` only — no frontend copy.
      if (axios.isAxiosError(error)) {
        console.log("error", error?.response?.data);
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
