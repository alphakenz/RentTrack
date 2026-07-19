import { useEffect } from "react";
import { TouchableOpacity } from "react-native";
import { Stack, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { AppProvider, useApp } from "../src/context";
import { StatusBar } from "expo-status-bar";
import { requestNotificationPermission } from "../src/notifications";
import { COLORS } from "../src/constants";

function NotificationInitializer() {
  const { setNotificationPermission } = useApp();

  useEffect(() => {
    (async () => {
      try {
        const granted = await requestNotificationPermission();
        setNotificationPermission(granted);
      } catch (e) {
        console.warn("requestNotificationPermission failed:", e);
        setNotificationPermission(false);
      }
    })();
  }, []);

  return null;
}

export default function RootLayout() {
  return (
    <AppProvider>
      <NotificationInitializer />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="tenant/new"
          options={{
            presentation: "modal",
            headerShown: true,
            headerTitle: "New Tenant",
            headerTitleStyle: { fontWeight: "700", color: COLORS.text, fontSize: 18 },
            headerStyle: { backgroundColor: COLORS.surface },
            headerShadowVisible: false,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            ),
          }}
        />
        <Stack.Screen
          name="tenant/[id]"
          options={{
            presentation: "modal",
            headerShown: true,
            headerTitle: "Edit Tenant",
            headerTitleStyle: { fontWeight: "700", color: COLORS.text, fontSize: 18 },
            headerStyle: { backgroundColor: COLORS.surface },
            headerShadowVisible: false,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            ),
          }}
        />
        <Stack.Screen
          name="todo/new"
          options={{
            presentation: "modal",
            headerShown: true,
            headerTitle: "New Task",
            headerTitleStyle: { fontWeight: "700", color: COLORS.text, fontSize: 18 },
            headerStyle: { backgroundColor: COLORS.surface },
            headerShadowVisible: false,
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            ),
          }}
        />
      </Stack>
      <StatusBar style="dark" />
    </AppProvider>
  );
}
