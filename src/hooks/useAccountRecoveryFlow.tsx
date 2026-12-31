import React, { useCallback, useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "expo-router";

import WarningModal from "@/components/atoms/WarningModal";
import { useAuth } from "@/provider/useAuth";
import {
  useRecoverAccount,
  useStartNewAccount,
  type DeactivatedAccountData,
  type StartNewAccountPayload,
} from "@/src/api/mutations/useAccountRecovery";
import { useUploadAvatar } from "@/src/api/mutations/useUploadAvatar";
import { getApiErrorMessage, showToast } from "@/src/config/toastConfig";
import {
  clearPendingSignUpRecovery,
  getPendingSignUpRecovery,
} from "@/src/utils/pendingSignUpRecovery";

/** Where the owner proved the email is theirs; decides what Recover / Start New send. */
export type RecoverySource = "login" | "signup";

type Step = "existing" | "confirmStartNew";

type ActiveRecovery = {
  data: DeactivatedAccountData;
  source: RecoverySource;
  step: Step;
};

type Options = {
  /** Lets the host screen drop its back-navigation guard before the flow navigates away. */
  beforeNavigate?: (navigate: () => void) => void;
};

/**
 * Deactivated account, after login or the sign-up OTP: "Existing Account Found"
 * (Recover Account / Start New), then "Start a new account?" before data is deleted.
 * Popup texts come from the backend response.
 */
export function useAccountRecoveryFlow({ beforeNavigate }: Options = {}) {
  const router = useRouter();
  const { signIn, updateUser } = useAuth();
  const [active, setActive] = useState<ActiveRecovery | null>(null);
  const { mutateAsync: recover, isPending: recovering } = useRecoverAccount();
  const { mutateAsync: startNew, isPending: startingNew } =
    useStartNewAccount();
  const { mutateAsync: uploadAvatar } = useUploadAvatar();

  const navigate = useCallback(
    (go: () => void) => (beforeNavigate ? beforeNavigate(go) : go()),
    [beforeNavigate],
  );

  const openRecovery = useCallback(
    (data: DeactivatedAccountData, source: RecoverySource) => {
      setActive({ data, source, step: "existing" });
    },
    [],
  );

  const close = useCallback(() => setActive(null), []);

  /**
   * 401: the recovery token expired ("Please log in again"). 409 from Start New: the
   * username is taken (sign-up path, fixable on Create Account) or the account is no
   * longer deactivated (log in). Anything else keeps the popup open to retry.
   */
  const handleError = useCallback(
    (error: unknown) => {
      showToast("error", getApiErrorMessage(error));
      const status = isAxiosError(error)
        ? error.response?.status
        : undefined;
      if (status !== 401 && status !== 409) return;

      const backToCreateAccount =
        status === 409 && active?.source === "signup";
      setActive(null);
      clearPendingSignUpRecovery();
      navigate(() =>
        router.replace(
          backToCreateAccount ? "/(auth)/createaccount" : "/(auth)/login",
        ),
      );
    },
    [active, navigate, router],
  );

  /** Sign-up path, but the Create Account form is gone (e.g. the app was restarted). */
  const signUpFormMissing = useCallback(() => {
    showToast("error", "Please fill in Create Account again.");
    setActive(null);
    navigate(() => router.replace("/(auth)/createaccount"));
  }, [navigate, router]);

  const handleRecover = useCallback(async () => {
    if (!active) return;
    const pending = getPendingSignUpRecovery();
    if (active.source === "signup" && !pending) {
      signUpFormMissing();
      return;
    }

    try {
      const result = await recover({
        recoveryToken: active.data.recoveryToken,
        ...(active.source === "signup" && { password: pending!.form.password }),
      });
      const { user, accessToken, refreshToken, title, description, button } =
        result.data;
      await signIn(accessToken, refreshToken, user);
      clearPendingSignUpRecovery();
      setActive(null);
      navigate(() =>
        router.replace({
          pathname: "/(private)/accountrecovered",
          params: { title, description, button },
        }),
      );
    } catch (error) {
      handleError(error);
    }
  }, [active, handleError, navigate, recover, router, signIn, signUpFormMissing]);

  const handleStartNew = useCallback(async () => {
    if (!active) return;
    const pending = getPendingSignUpRecovery();
    if (active.source === "signup" && !pending) {
      signUpFormMissing();
      return;
    }

    let payload: StartNewAccountPayload = {
      recoveryToken: active.data.recoveryToken,
    };
    if (active.source === "signup") {
      const { email: _email, ...form } = pending!.form;
      payload = { ...payload, ...form };
    }

    try {
      const result = await startNew(payload);
      const { user, accessToken, refreshToken } = result.data;
      await signIn(accessToken, refreshToken, user);

      // The avatar picked on Create Account can only be uploaded once there is a session.
      if (active.source === "signup" && pending?.localImageUri) {
        try {
          const upload = await uploadAvatar({
            imageUri: pending.localImageUri,
            userId: user.id,
          });
          const avatarUrl = upload?.data?.user?.avatarUrl;
          if (avatarUrl) await updateUser({ ...user, avatarUrl });
        } catch {
          // Toast handled in useUploadAvatar; the account itself is created.
        }
      }

      clearPendingSignUpRecovery();
      setActive(null);
      // A fresh account: start onboarding, as after a new sign-up.
      navigate(() => router.replace("/(private)/greetingsscreen"));
    } catch (error) {
      handleError(error);
    }
  }, [
    active,
    handleError,
    navigate,
    router,
    signIn,
    signUpFormMissing,
    startNew,
    updateUser,
    uploadAvatar,
  ]);

  const busy = recovering || startingNew;

  const modals = active ? (
    active.step === "existing" ? (
      <WarningModal
        visible
        title={active.data.popup.title}
        message={active.data.popup.description}
        primaryButtonText={active.data.popup.recoverButton}
        secondaryButtonText={active.data.popup.startNewButton}
        primaryButtonSize="default"
        primaryButtonLoading={recovering}
        onPrimaryPress={handleRecover}
        onSecondaryPress={() =>
          !busy && setActive({ ...active, step: "confirmStartNew" })
        }
        onBackdropPress={() => !busy && close()}
      />
    ) : (
      <WarningModal
        visible
        title={active.data.startNewConfirm.title}
        message={active.data.startNewConfirm.description}
        primaryButtonText={active.data.startNewConfirm.confirmButton}
        secondaryButtonText={active.data.startNewConfirm.cancelButton}
        primaryButtonSize="default"
        primaryButtonLoading={startingNew}
        onPrimaryPress={handleStartNew}
        onSecondaryPress={() => !busy && setActive({ ...active, step: "existing" })}
        onBackdropPress={() => !busy && setActive({ ...active, step: "existing" })}
      />
    )
  ) : null;

  return { openRecovery, modals };
}
