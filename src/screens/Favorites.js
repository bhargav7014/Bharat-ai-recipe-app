import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Platform,
  StatusBar,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import RecipeCard from "../components/RecipeCard";
import { RecipeCardSkeleton } from "../components/SkeletonLoader";
import { FavoritesContext } from "../context/FavoritesContext";
import { RecipesContext } from "../context/RecipesContext";
import { theme } from "../theme/theme";

export default function Favorites({ navigation }) {
  const { favorites, toggleFavorite } = useContext(FavoritesContext);
  const { recipes, loading, refreshing, refreshRecipes, getRecipeById } = useContext(RecipesContext);
  const [resolvedExtras, setResolvedExtras] = useState([]);

  useEffect(() => {
    let active = true;
    const missingIds = favorites.filter(
      (id) => !recipes.some((r) => (r._id || r.id) === id)
    );
    if (missingIds.length === 0) {
      setResolvedExtras([]);
      return;
    }
    Promise.all(missingIds.map((id) => getRecipeById(id).catch(() => null))).then((items) => {
      if (active) setResolvedExtras(items.filter(Boolean));
    });
    return () => {
      active = false;
    };
  }, [favorites, recipes, getRecipeById]);

  const allKnown = [...recipes, ...resolvedExtras];
  const seen = new Set();
  const favoriteRecipes = allKnown.filter((item) => {
    const id = item?._id || item?.id;
    if (!id || seen.has(id) || !favorites.includes(id)) return false;
    seen.add(id);
    return true;
  });

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Your Favorites</Text>
          <Text style={styles.subtitle}>Recipes you've saved for later.</Text>
        </View>

        {favoriteRecipes.length > 0 && (
          <View style={styles.countBadge}>
            <Ionicons name="heart" size={14} color={theme.colors.heart} style={{ marginRight: 4 }} />
            <Text style={styles.countBadgeText}>{favoriteRecipes.length} saved</Text>
          </View>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
        <View style={{ paddingTop: 16 }}>
          <RecipeCardSkeleton />
          <RecipeCardSkeleton />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <FlatList
        data={favoriteRecipes}
        keyExtractor={(item, index) => String(item._id || item.id || index)}
        ListHeaderComponent={renderHeader()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshRecipes}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) => (
          <RecipeCard
            item={item}
            isFavorite={true}
            onToggleFavorite={() => toggleFavorite(item._id || item.id)}
            onPress={() =>
              navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="heart-outline" size={48} color={theme.colors.heart} />
            </View>
            <Text style={styles.emptyTitle}>No favorites yet</Text>
            <Text style={styles.emptySubtitle}>
              Swipe right in Crave Swipe or tap the heart on any recipe to save it here!
            </Text>
            <TouchableOpacity
              style={styles.exploreBtn}
              onPress={() => navigation.navigate("Home")}
              activeOpacity={0.88}
            >
              <Text style={styles.exploreBtnText}>Explore Recipes</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === "android" ? 25 : 0,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  countBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  countBadgeText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyIconCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: theme.colors.heartBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  emptySubtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  exploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.full,
    marginTop: 20,
    ...theme.shadows.card,
  },
  exploreBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: theme.typography.fontSizes.sm,
  },
});
