import NetInfo from "@react-native-community/netinfo";
import React, { useEffect, useState } from "react";
import AppNavigation from "./src/navigation/AppNavigation";
import { NavigationContainer } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import NoInternet from "./src/screens/NoInternetScreen";
import FavoritesProvider from "./src/context/FavoritesContext";

import Toast from "react-native-toast-message";

export default function App() {
  const [isConnected, setIsConnected] = useState(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(state.isConnected);
    });
    return () => unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      <FavoritesProvider>
        <NavigationContainer>
          {!isConnected ? <NoInternet /> : <AppNavigation />}
        </NavigationContainer>
        <Toast />
      </FavoritesProvider>
    </SafeAreaProvider>
  );
}
