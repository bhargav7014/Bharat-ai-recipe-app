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
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Updates from "expo-updates";
import { supabase } from "../api/supabase";
import {
  getUserSession,
  saveUserSession,
  clearUserSession,
  clearChatHistory,
  clearFavorites,
} from "../storage/storage";
import { FavoritesContext } from "../context/FavoritesContext";
import { RecipesContext } from "../context/RecipesContext";
import { theme } from "../theme/theme";
import { APP_VERSION } from "../constants/version";
import { showSuccess, showError } from "../utils/errorHandler";

const DIET_OPTIONS = ["Vegetarian", "Vegan", "High Protein", "Jain"];
const SPICE_OPTIONS = ["Mild", "Medium", "Spicy", "Extra Hot"];

export default function Profile({ navigation }) {
  const [data, setData] = useState(null);
  const { favorites } = useContext(FavoritesContext);
  const {
    cookedCount,
    recentlyViewed,
    isOfflineMode,
    lastSyncedAt,
    refreshRecipes,
    clearCaches,
  } = useContext(RecipesContext);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    const stored = await getUserSession();
    setData(
      stored || {
        profile: {
          name: "AI Chef",
          email: "chef@airecipe.app",
          preferences: { diet: "Vegetarian", spiceLevel: "Medium" },
        },
      }
    );
  };

  const cyclePreference = async (key, options) => {
    const currentPrefs = data?.profile?.preferences || {};
    const currentVal = currentPrefs[key] || options[0];
    const nextIdx = (options.indexOf(currentVal) + 1) % options.length;
    const nextVal = options[nextIdx];

    const updatedProfile = {
      ...(data?.profile || {}),
      preferences: {
        ...currentPrefs,
        [key]: nextVal,
      },
    };

    const updatedSession = { ...(data || {}), profile: updatedProfile };
    setData(updatedSession);
    await saveUserSession({ profile: updatedProfile });
    showSuccess(`Updated ${key === "diet" ? "Diet" : "Spice Level"} to ${nextVal}`);
  };

  const handleClearCache = async () => {
    await clearCaches();
    showSuccess("Cache cleared & fresh recipes synced!");
  };

  const handleCheckUpdate = async () => {
    try {
      if (__DEV__) {
        showSuccess("OTA updates run in built APK/production builds");
        return;
      }
      const update = await Updates.checkForUpdateAsync();
      if (update.isAvailable) {
        showSuccess("Downloading latest update...");
        await Updates.fetchUpdateAsync();
        await Updates.reloadAsync();
      } else {
        showSuccess("You are on the latest version! ✨");
      }
    } catch (err) {
      showError(err, "Could not check for updates");
    }
  };

  const handleLogout = () => {
    Alert.alert("Confirm Logout", "Are you sure you want to sign out of AI Recipe?", [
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
    ]);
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
  const email = profile.email || "chef@airecipe.app";
  const namePart = email.split("@")[0];
  const displayName = profile.name || namePart.charAt(0).toUpperCase() + namePart.slice(1);
  const initial = displayName.charAt(0).toUpperCase();

  const dietPref = profile.preferences?.diet || "Vegetarian";
  const spicePref = profile.preferences?.spiceLevel || "Medium";
  const syncLabel = lastSyncedAt
    ? `Synced ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
    : "Using curated local data";

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>My Profile</Text>
        </View>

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

        {/* Live Interactive Stats Grid */}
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
            <Ionicons name="flame" size={22} color={theme.colors.primary} />
            <Text style={styles.statValue}>{cookedCount}</Text>
            <Text style={styles.statLabel}>Cooked</Text>
          </View>

          <View style={styles.statBox}>
            <Ionicons name="eye" size={22} color={theme.colors.secondary} />
            <Text style={styles.statValue}>{recentlyViewed.length}</Text>
            <Text style={styles.statLabel}>Viewed</Text>
          </View>
        </View>

        {/* Interactive Taste Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Taste Preferences (Tap to Change)</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity
              style={styles.listRow}
              onPress={() => cyclePreference("diet", DIET_OPTIONS)}
            >
              <View style={styles.listIconContainer}>
                <Ionicons name="nutrition-outline" size={20} color={theme.colors.secondary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Dietary Style</Text>
                <Text style={styles.listSubtitle}>{dietPref}</Text>
              </View>
              <View style={styles.tapPill}>
                <Text style={styles.tapPillText}>Change</Text>
              </View>
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity
              style={styles.listRow}
              onPress={() => cyclePreference("spiceLevel", SPICE_OPTIONS)}
            >
              <View style={styles.listIconContainer}>
                <Ionicons name="flame-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Preferred Spice Level</Text>
                <Text style={styles.listSubtitle}>{spicePref}</Text>
              </View>
              <View style={styles.tapPill}>
                <Text style={styles.tapPillText}>Change</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data & Cache Management */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Data & Cache</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity
              style={styles.listRow}
              onPress={async () => {
                await refreshRecipes();
                showSuccess("Recipes synced!");
              }}
            >
              <View style={styles.listIconContainer}>
                <Ionicons name="sync-outline" size={20} color={theme.colors.primary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>
                  {isOfflineMode ? "Offline / Cached Mode" : "Live Synced"}
                </Text>
                <Text style={styles.listSubtitle}>{syncLabel}</Text>
              </View>
              <Ionicons name="refresh" size={18} color={theme.colors.primary} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.listRow} onPress={handleClearCache}>
              <View style={styles.listIconContainer}>
                <Ionicons name="trash-outline" size={20} color={theme.colors.accentDark} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Clear Recipe Cache</Text>
                <Text style={styles.listSubtitle}>Reset cached data & re-fetch</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.text.light} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity style={styles.listRow} onPress={handleCheckUpdate}>
              <View style={styles.listIconContainer}>
                <Ionicons name="cloud-download-outline" size={20} color={theme.colors.secondary} />
              </View>
              <View style={styles.listContent}>
                <Text style={styles.listTitle}>Check for App Updates</Text>
                <Text style={styles.listSubtitle}>Pull latest OTA update instantly</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.colors.text.light} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Shortcuts */}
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

        <View style={styles.section}>
          <Text style={styles.sectionHeader}>Account</Text>
          <View style={styles.cardGroup}>
            <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footerBrand}>
          <Image
            source={require("../../assets/logo.png")}
            style={styles.footerLogo}
            resizeMode="contain"
          />
          <Text style={styles.versionText}>Version {APP_VERSION} • Live OTA Updates ✨</Text>
        </View>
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
    ...theme.shadows.card,
  },
  avatarCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  displayName: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.text.primary,
  },
  emailText: {
    fontSize: 13,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  userIdPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    marginTop: 10,
    gap: 5,
  },
  userIdText: {
    fontSize: 11,
    color: theme.colors.text.secondary,
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    marginHorizontal: theme.spacing.md,
    marginTop: 14,
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.text.primary,
    marginTop: 6,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.text.muted,
    marginTop: 2,
    fontWeight: "600",
  },
  section: {
    marginTop: 22,
    paddingHorizontal: theme.spacing.md,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.text.muted,
    textTransform: "uppercase",
    letterSpacing: 0.7,
    marginBottom: 8,
    marginLeft: 4,
  },
  cardGroup: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
    ...theme.shadows.subtle,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
  },
  listIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  listSubtitle: {
    fontSize: 12,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  tapPill: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  tapPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.divider,
    marginLeft: 62,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: "700",
    color: theme.colors.error,
  },
  footerBrand: {
    alignItems: "center",
    marginTop: 28,
  },
  footerLogo: {
    width: 44,
    height: 44,
    borderRadius: 12,
    opacity: 0.85,
  },
  versionText: {
    fontSize: 12,
    color: theme.colors.text.muted,
    marginTop: 6,
  },
});
