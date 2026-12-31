import type { RegisterPayload } from "@/src/api/mutations/useRegister";

/**
 * Create Account on a deactivated email: the backend creates nothing and sends an OTP.
 * After the OTP, Recover Account needs the typed password and Start New needs the whole
 * form, so it is kept here (in memory only) until the recovery flow finishes.
 */
export type PendingSignUpRecovery = {
  form: RegisterPayload;
  /** Picked on Create Account; uploaded after Start New, once there is a session. */
  localImageUri: string | null;
};

let pending: PendingSignUpRecovery | null = null;

export function setPendingSignUpRecovery(value: PendingSignUpRecovery) {
  pending = value;
}

export function getPendingSignUpRecovery(): PendingSignUpRecovery | null {
  return pending;
}

export function clearPendingSignUpRecovery() {
  pending = null;
}
