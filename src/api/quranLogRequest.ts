import type { QueryClient } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";

/** A fresh `Idempotency-Key` for one save (reuse it only to retry that save). */
export function newQuranLogIdempotencyKey(): string {
  return Crypto.randomUUID();
}

/** Axios config for a Quran log POST; the key makes retries safe server-side. */
export function quranLogRequestConfig(idempotencyKey?: string) {
  return idempotencyKey
    ? { headers: { "Idempotency-Key": idempotencyKey } }
    : undefined;
}

/**
 * Every Quran log, refused log (409) and delete changes where the user is up
 * to, so the logging state is always re-read from the backend afterwards.
 */
export function invalidateQuranLoggingState(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: ["quran-logging-state"] });
}
