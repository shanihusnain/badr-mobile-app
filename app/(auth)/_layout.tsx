import { router, Stack } from "expo-router";

import Header from "@/components/Header";
import { PublicRoute } from "@/provider/PublicRoute";
import { Colors } from "@/constants/theme";
import { clearPendingPasswordReset } from "@/src/utils/pendingPasswordReset";

const transparentAuthScreenOptions = {
  headerShown: true,
  headerTransparent: true,
  headerStyle: { backgroundColor: "transparent" },
  contentStyle: { backgroundColor: "transparent" },
} as const;

export default function AuthLayout() {
  return (
    <PublicRoute>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
        <Stack.Screen name="intro" options={{ headerShown: false }} />
        <Stack.Screen name="free_trial" options={{ headerShown: false }} />
        <Stack.Screen
          name="login"
          options={{
            ...transparentAuthScreenOptions,
            header: () => (
              <Header
                title="LOGIN"
                backgroundColor="transparent"
                arrowBg={Colors.light.arrowTransparentBg}
              />
            ),
          }}
        />
        <Stack.Screen
          name="verifyemail/[fromsignup]"
          options={{
            ...transparentAuthScreenOptions,
            header: ({
              options,
              route,
            }: {
              options: { title?: string };
              route: {
                params?: { fromsignup?: string; fromChangePassword?: string };
              };
            }) => {
              const fromSignup = route.params?.fromsignup === "true";
              const fromChangePassword =
                route.params?.fromChangePassword === "true";
              return (
                <Header
                  title={options?.title ?? ""}
                  backgroundColor="transparent"
                  arrowBg={Colors.light.arrowTransparentBg}
                  onBackPress={() => {
                    if (fromSignup) {
                      router.replace("/(auth)/createaccount");
                      return;
                    }
                    if (fromChangePassword) {
                      clearPendingPasswordReset();
                      router.replace("/(private)/changepassword");
                      return;
                    }
                    router.replace("/(auth)/forgotpassword");
                  }}
                />
              );
            },
          }}
        />
        <Stack.Screen
          name="forgotpassword"
          options={{
            ...transparentAuthScreenOptions,
            header: () => (
              <Header
                title="FORGOT PASSWORD"
                backgroundColor="transparent"
                arrowBg={Colors.light.arrowTransparentBg}
              />
            ),
          }}
        />
        <Stack.Screen
          name="createaccount"
          options={{
            headerShown: true,
            header: () => <Header title="CREATE ACCOUNT" />,
          }}
        />
        <Stack.Screen
          name="paymentMethod"
          options={{
            headerShown: true,
            header: () => <Header title="" />,
          }}
        />
        <Stack.Screen
          name="confirmpassword"
          options={{
            ...transparentAuthScreenOptions,
            header: () => (
              <Header
                title="FORGOT PASSWORD"
                backgroundColor="transparent"
                arrowBg={Colors.light.arrowTransparentBg}
              />
            ),
          }}
        />
        <Stack.Screen name="debitCredit" options={{ headerShown: false }} />
        <Stack.Screen
          name="accountdeactivated"
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack>
    </PublicRoute>
  );
}
