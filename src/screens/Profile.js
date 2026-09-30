import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
  StatusBar,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../api/supabase";
import { getUserSession, clearUserSession, clearChatHistory, clearFavorites } from "../storage/storage";
import { FavoritesContext } from "../context/FavoritesContext";
import { theme } from "../theme/theme";
import { showSuccess, showError } from "../utils/errorHandler";

export default function Profile({ navigation }) {
  const [data, setData] = useState(null);
  const { favorites } = useContext(FavoritesContext);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const stored = await getUserSession();
    setData(stored);
  };

  const handleLogout = () => {
    Alert.alert(
      "Confirm Logout",
      "Are you sure you want to sign out of CookMitra?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            try {
              const userId = data?.profile?.userId || data?._id;
              await supabase.auth.signOut();
              if (userId) {
                await clearChatHistory(userId);
                await clearFavorites(userId);
              }
              await clearUserSession();
              showSuccess("Logged out safely");
              navigation.replace("Login");
            } catch (error) {
              showError(error, "Failed to logout");
            }
          },
        },
      ]
    );
  };

  if (!data || !data.profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={{ fontSize: theme.typography.fontSizes.md, color: theme.colors.text.secondary }}>
            Loading profile...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  const profile = data.profile;
  const email = profile.email || "chef@cookmitra.ai";
  const namePart = email.split("@")[0];
  const displayName = profile.name || namePart.charAt(0).toUpperCase() + namePart.slice(1);
  const initial = displayName.charAt(0).toUpperCase();

  const dietPref = profile.preferences?.diet || "Vegetarian";
  const spicePref = profile.preferences?.spiceLevel || "Medium";

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <Text style={styles.pageTitle}>My Profile</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>

          <Text style={styles.displayName}>{displayName}</Text>
          <Text style={styles.emailText}>{email}</Text>

          {profile.userId ? (
            <View style={styles.userIdPill}>
              <Ionicons name="id-card-outline" size={13} color={theme.colors.text.secondary} />
              <Text style={styles.userIdText}>ID: {profile.userId}</Text>
            </View>
          ) : null}
        </View>

        {/* Quick Stats Grid */}
        <View style={styles.statsRow}>
          <TouchableOpacity
            style={styles.statBox}
            onPress={() => navigation.navigate("Favorites")}
          >
            <Ionicons name="heart" size={22} color={theme.colors.heart} />
            <Text style={styles.statValue}>{favorites.length}</Text>
            <Text style={styles.statLabel}>Favorites</Text>
          </TouchableOpacity>

          <View style={styles.statBox}>
            <Ionicons name="leaf" size={22} color={theme.colors.secondary} />
            <Text style={styles.statValue}>{dietPref}</Text>
            <Text style={styles.statLabel}>Diet</Text>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="flame" size={22} color={theme.colors.primary} />
            <Text style={styles.statValue}>{spicePref}</Text>
            <Text style={styles.statLabel}>Spice Level</Text>
          </View>
        </View>

        {/* Section: Taste & Cooking Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Taste Preferences</Text>
          <View style={styles.cardGroup}>
            <View style={styles.listRow}>
              <View style={styles.listIconContainer}>
                <Ionicons name="nutrition-outline" size={20} color={theme.colors.secondary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Dietary Style</Text>
                <Text style={styles.listSubtitle}>{dietPref}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.secondary} />
            </View>

            <View style={styles.divider} />

            <View style={styles.listRow}>
              <View style={styles.listIconContainer}>
                <Ionicons name="flame-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Preferred Spice Level</Text>
                <Text style={styles.listSubtitle}>{spicePref}</Text>
              </View>
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.primary} />
            </View>
          </View>
        </View>

        {/* Section: App Features & Navigation */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Shortcuts & Features</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity
              style={styles.listRow}
              onPress={() => navigation.navigate("Favorites")}
            >
              <View style={styles.listIconContainer}>
                <Ionicons name="heart-outline" size={20} color={theme.colors.heart} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>My Saved Favorites</Text>
                <Text style={styles.listSubtitle}>{favorites.length} recipes saved</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.text.light} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.listRow}
              onPress={() => navigation.navigate("AI Recipe")}
            >
              <View style={styles.listIconContainer}>
                <Ionicons name="sparkles-outline" size={20} color={theme.colors.ai} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>AI Kitchen Studio</Text>
                <Text style={styles.listSubtitle}>Create custom recipes with AI</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.text.light} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Section: Account & Logout */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Account</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.versionText}>CookMitra AI • Version 2.0 (2026 Edition)</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === "android" ? 25 : 0,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  pageTitle: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  profileCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    marginHorizontal: theme.spacing.md,
    padding: theme.spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  avatarCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 3,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  avatarInitial: {
    fontSize: theme.typography.fontSizes.hero,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
  },
  displayName: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: 2,
  },
  emailText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginBottom: 8,
  },
  userIdPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  userIdText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginLeft: 4,
    fontWeight: theme.typography.fontWeights.medium,
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: 14,
    alignItems: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  statValue: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginTop: 6,
  },
  statLabel: {
    fontSize: theme.typography.fontSizes.xxs,
    color: theme.colors.text.muted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  section: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
  },
  sectionHeader: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.secondary,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  cardGroup: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: theme.spacing.md,
  },
  listIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.surfaceMuted,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.primary,
  },
  listSubtitle: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.borderLight,
    marginLeft: 62,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: theme.spacing.md,
  },
  logoutText: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.error,
    marginLeft: 8,
  },
  versionText: {
    textAlign: "center",
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginTop: 28,
  },
});
