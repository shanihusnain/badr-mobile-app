import { Tabs } from "expo-router";
import React from "react";

import { HapticTab } from "@/components/haptic-tab";
import { Colors } from "@/constants/theme";
import {
  ConnectTabIcon,
  HomeTabIcon,
  MoreTabIcon,
  PlanTabIcon,
} from "@/assets/icons";
import { ProtectedRoute } from "@/provider/ProtectedRoute";
import { ms } from "@/src/utils/responsive";

export default function TabLayout() {
  return (
    <ProtectedRoute>
      <Tabs
        screenOptions={{
          // Leaving a tab resets its nested stack to the root screen, so coming
          // back (e.g. Plan -> journal insight -> Home -> Plan) starts fresh.
          // Screen-local state is reset with useResetOnTabBlur.
          popToTopOnBlur: true,
          tabBarActiveTintColor: Colors.light.green,
          tabBarInactiveTintColor: Colors.light.white,
          headerShown: false,
          tabBarButton: HapticTab,
          tabBarStyle: {
            backgroundColor: Colors.light.greybuttonBackground,
            borderTopWidth: 0,
            elevation: 0,
            shadowOpacity: 0,
            height: ms(70),
          },
          tabBarItemStyle: {
            paddingTop: ms(2),
          },
          headerStyle: {
            backgroundColor: Colors.light.background,
          },
          headerShadowVisible: false,
        }}
      >
        <Tabs.Screen
          name="(home)"
          options={{
            title: "Home",
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <HomeTabIcon size={ms(21)} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="(plan)"
          options={{
            title: "Plan",
            headerShown: false,
            tabBarIcon: ({ color }) => (
              <PlanTabIcon size={ms(20)} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="(connect)"
          options={{
            title: "Connect",
            tabBarIcon: ({ color }) => (
              <ConnectTabIcon size={ms(20)} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="(more)"
          options={{
            title: "More",

            tabBarIcon: ({ color }) => (
              <MoreTabIcon size={ms(20)} color={color} />
            ),
          }}
        />
      </Tabs>
    </ProtectedRoute>
  );
}
