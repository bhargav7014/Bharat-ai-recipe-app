import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { supabase } from "../api/supabase";
import { API } from "../api/api";
import { getUserSession } from "../storage/storage";
import { theme } from "../theme/theme";

export default function AuthLoading({ navigation }) {

  useEffect(() => { check(); }, []);

  const check = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const saved = await getUserSession();

      if ((session && session.access_token) || (saved && saved.token && saved.profile)) {
        const token = session?.access_token || saved?.token;
        if (token) {
          API.defaults.headers.common["Authorization"] = "Bearer " + token;
        }
        navigation.replace("Main");
      } else {
        navigation.replace("Login");
      }
    } catch (e) {
      navigation.replace("Login");
    }
  };

  return (
    <View style={{
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: theme.colors.background
    }}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
}
