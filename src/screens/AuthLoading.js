import React, { useEffect, useContext } from "react";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { supabase } from "../api/supabase";
import { API } from "../api/api";
import { getUserSession, saveUserSession } from "../storage/storage";
import { FavoritesContext } from "../context/FavoritesContext";
import { theme } from "../theme/theme";

export default function AuthLoading({ navigation }) {
  const { reloadFavorites } = useContext(FavoritesContext);

  useEffect(() => {
    const bootstrapSession = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;

        if (token) {
          API.defaults.headers.common["Authorization"] = "Bearer " + token;
          const existing = await getUserSession();
          if (!existing?.token) {
            await saveUserSession({
              token,
              userId: data.session.user?.id,
              profile: existing?.profile || {
                id: data.session.user?.id,
                email: data.session.user?.email,
                preferences: { diet: "Vegetarian", spiceLevel: "Medium" },
              },
            });
          }
          await reloadFavorites();
        }
      } catch (e) {
        // Proceed seamlessly in cached/guest mode
      } finally {
        navigation.replace("Main");
      }
    };

    bootstrapSession();
  }, [navigation, reloadFavorites]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
});
