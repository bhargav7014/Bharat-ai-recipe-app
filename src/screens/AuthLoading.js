import React, { useEffect } from "react";
import { View, ActivityIndicator } from "react-native";
import { getUserSession } from "../storage/storage";
import { theme } from "../theme/theme";

export default function AuthLoading({ navigation }) {

  useEffect(() => { check(); }, []);

  const check = async () => {
    const saved = await getUserSession();

    if (saved && saved.token && saved.profile) {
      navigation.replace("Main");
    } else {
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
