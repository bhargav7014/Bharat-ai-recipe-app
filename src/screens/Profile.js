import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { getUserSession, clearUserSession, clearChatHistory, clearFavorites } from "../storage/storage";
import { theme } from "../theme/theme";
import { showSuccess, showError } from "../utils/errorHandler";

export default function Profile({ navigation }) {
  const [data, setData] = useState(null);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const stored = await getUserSession();
    setData(stored);
  };

  if (!data || !data.profile) {
    return (
      <View style={styles.container}>
        <Text style={{ fontSize: theme.typography.fontSizes.md }}>Loading profile...</Text>
      </View>
    );
  }

  const profile = data.profile;
  const userId = profile.userId;

  const logout = async () => {
    try {
      await clearChatHistory(userId);
      await clearFavorites(userId);
      await clearUserSession();
      showSuccess("Logged out safely");
      navigation.replace("Login");
    } catch (error) {
      showError(error, "Failed to logout");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Profile</Text>

      <Text style={styles.label}>User ID</Text>
      <Text style={styles.value}>{profile.userId}</Text>

      <Text style={styles.label}>Email</Text>
      <Text style={styles.value}>{profile.email}</Text>

      <Text style={styles.label}>Diet Preference</Text>
      <Text style={styles.value}>{profile.preferences?.diet}</Text>

      <Text style={styles.label}>Spice Level</Text>
      <Text style={styles.value}>{profile.preferences?.spiceLevel}</Text>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.lg, backgroundColor: theme.colors.background },
  header: { fontSize: theme.typography.fontSizes.xxl, fontWeight: theme.typography.fontWeights.heavy, marginBottom: theme.spacing.lg, color: theme.colors.text.primary },
  label: { fontSize: theme.typography.fontSizes.sm, color: theme.colors.text.secondary, marginTop: theme.spacing.md },
  value: { fontSize: theme.typography.fontSizes.lg, fontWeight: theme.typography.fontWeights.medium, color: theme.colors.text.primary, marginTop: theme.spacing.xs },
  logoutBtn: { backgroundColor: theme.colors.error, padding: theme.spacing.md, borderRadius: theme.borderRadius.md, marginTop: theme.spacing.xl },
  logoutText: { color: theme.colors.card, textAlign: "center", fontWeight: theme.typography.fontWeights.bold, fontSize: theme.typography.fontSizes.md }
});
