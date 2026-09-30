import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import { theme } from "../theme/theme";

export default function NoInternet({ navigation }) {
  const retry = async () => {
    const state = await NetInfo.fetch();
    if (state.isConnected && navigation) {
      navigation.replace("Splash");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <View style={styles.iconCircle}>
        <Ionicons name="cloud-offline-outline" size={48} color={theme.colors.primary} />
      </View>
      <Text style={styles.title}>No Internet Connection</Text>
      <Text style={styles.msg}>
        Please check your Wi-Fi or mobile data and try again to browse Indian recipes.
      </Text>

      <TouchableOpacity style={styles.btn} onPress={retry} activeOpacity={0.88}>
        <Ionicons name="refresh" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
        <Text style={styles.btnText}>Try Again</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    ...theme.shadows.card,
  },
  title: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    marginBottom: 10,
    textAlign: "center",
  },
  msg: {
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSizes.md,
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 22,
    paddingHorizontal: 12,
  },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: theme.borderRadius.xl,
    ...theme.shadows.card,
  },
  btnText: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: theme.typography.fontSizes.md,
  },
});
