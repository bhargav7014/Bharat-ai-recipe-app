import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import * as Updates from "expo-updates";
import AppNavigation from "./src/navigation/AppNavigation";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import FavoritesProvider from "./src/context/FavoritesContext";
import RecipesProvider from "./src/context/RecipesContext";
import ErrorBoundary from "./src/components/ErrorBoundary";
import { toastConfig } from "./src/utils/toastConfig";
import { theme } from "./src/theme/theme";
import Toast from "react-native-toast-message";

export default function App() {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected ?? true);
    });
    return () => unsubscribe();
  }, []);

  // Automatically fetch and apply OTA updates on launch in APK/production builds
  useEffect(() => {
    if (__DEV__) return;
    const applyOTA = async () => {
      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch {
        // Ignore network/offline update check errors
      }
    };
    applyOTA();
  }, []);

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <RecipesProvider>
          <FavoritesProvider>
            <NavigationContainer>
              <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
                {!isConnected && (
                  <View style={styles.offlineBanner}>
                    <Text style={styles.offlineText}>
                      Offline Mode • Browsing cached recipes
                    </Text>
                  </View>
                )}
                <AppNavigation />
              </View>
            </NavigationContainer>
            <Toast config={toastConfig} topOffset={52} />
          </FavoritesProvider>
        </RecipesProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  offlineBanner: {
    backgroundColor: theme.colors.text.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  offlineText: {
    color: theme.colors.background,
    fontSize: 12,
    fontWeight: "600",
  },
});
