import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Platform } from "react-native";
import { setBaseUrl } from "@workspace/api-client-react";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider } from "@/context/AuthContext";

// Set API base URL:
// - On native (iOS/Android): use EXPO_PUBLIC_DOMAIN env var (set before build)
// - On web: Expo runs at expo.X.pike.replit.dev but API is at X.pike.replit.dev
//   Derive the main proxy domain by stripping the "expo." subdomain prefix.
if (Platform.OS !== "web") {
  if (process.env.EXPO_PUBLIC_DOMAIN) {
    setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
  }
} else if (typeof window !== "undefined") {
  const hostname = window.location.hostname;
  // "expo.abc.pike.replit.dev" → "abc.pike.replit.dev"
  const apiDomain = hostname.replace(/^expo\./, "");
  if (apiDomain !== hostname) {
    setBaseUrl(`https://${apiDomain}`);
  }
}

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen
        name="customer/[id]"
        options={{ headerShown: false, presentation: "card" }}
      />
      <Stack.Screen
        name="collect/[emiId]"
        options={{ headerShown: false, presentation: "modal" }}
      />
      <Stack.Screen
        name="privacy-policy"
        options={{ headerShown: false, presentation: "card" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <AuthProvider>
                <RootLayoutNav />
              </AuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
