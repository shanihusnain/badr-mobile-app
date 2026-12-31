import { useMutation } from "@tanstack/react-query";
import { api } from "../index";
import type { LoginUser } from "./useLogin";
import type { RegisterPayload } from "./useRegister";

/** Popup texts for "Existing Account Found", sent by the backend. */
export type ExistingAccountPopup = {
  title: string;
  description: string;
  recoverButton: string;
  startNewButton: string;
};

/** Popup texts for the "Start a new account?" confirm, sent by the backend. */
export type StartNewConfirmPopup = {
  title: string;
  description: string;
  confirmButton: string;
  cancelButton: string;
};

/**
 * Login (correct password) or verify-email (sign-up OTP) on a deactivated account: no
 * session tokens, only a 10-minute recovery token and the popup texts.
 */
export type DeactivatedAccountData = {
  deactivatedAccount: true;
  recoveryToken: string;
  popup: ExistingAccountPopup;
  startNewConfirm: StartNewConfirmPopup;
};

/** Register on a deactivated email: nothing is created, the OTP screen comes next. */
export type DeactivatedSignUpData = {
  deactivatedAccount: true;
  otpSent: true;
};

export function isDeactivatedAccountData(
  data: unknown,
): data is DeactivatedAccountData {
  const d = data as Partial<DeactivatedAccountData> | null | undefined;
  return d?.deactivatedAccount === true && typeof d.recoveryToken === "string";
}

export function isDeactivatedSignUpData(
  data: unknown,
): data is DeactivatedSignUpData {
  const d = data as Partial<DeactivatedSignUpData> | null | undefined;
  return d?.deactivatedAccount === true && d.otpSent === true;
}

type SessionData = {
  user: LoginUser;
  accessToken: string;
  refreshToken: string;
  hasActiveGoalCycle: boolean;
};

export type RecoverAccountResponse = {
  success: boolean;
  statusCode: number;
  message: string;
  /** Session plus the "Account Recovered!" screen texts. */
  data: SessionData & { title: string; description: string; button: string };
};

export type StartNewAccountResponse = {
  success: boolean;
  statusCode: number;
  message: string;
  data: SessionData & { isNewUser: true };
};

export type RecoverAccountPayload = {
  recoveryToken: string;
  /** Sign-up path only: the password typed on Create Account. */
  password?: string;
};

/** After sign-up the Create Account form is sent again; the email comes from the token. */
export type StartNewAccountPayload = {
  recoveryToken: string;
} & Partial<Omit<RegisterPayload, "email">>;

const recoverAccount = async (
  payload: RecoverAccountPayload,
): Promise<RecoverAccountResponse> => {
  const response = await api.post("api/auth/account/recover", payload);
  return response.data;
};

const startNewAccount = async (
  payload: StartNewAccountPayload,
): Promise<StartNewAccountResponse> => {
  const response = await api.post("api/auth/account/start-new", payload);
  return response.data;
};

// Errors are toasted by useAccountRecoveryFlow, which also decides where to go next.
export const useRecoverAccount = () =>
  useMutation({ mutationFn: recoverAccount, mutationKey: ["recover-account"] });

export const useStartNewAccount = () =>
  useMutation({
    mutationFn: startNewAccount,
    mutationKey: ["start-new-account"],
  });
