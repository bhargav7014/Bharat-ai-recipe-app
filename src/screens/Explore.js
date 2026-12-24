import React, { useState, useEffect, useContext, useMemo, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
  StatusBar,
  ScrollView,
  RefreshControl,
  LayoutAnimation,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FavoritesContext } from "../context/FavoritesContext";
import { RecipesContext } from "../context/RecipesContext";
import RecipeCard from "../components/RecipeCard";
import RecipeCompactCard from "../components/RecipeCompactCard";
import { RecipeCardSkeleton } from "../components/SkeletonLoader";
import { StateView, ErrorBanner } from "../components/StateView";
import { getRecentSearches, saveRecentSearches } from "../storage/storage";
import { theme } from "../theme/theme";

const POPULAR_SEARCHES = [
  "Masala Dosa",
  "Paneer",
  "Biryani",
  "Dal Makhani",
  "Pav Bhaji",
  "Idli",
  "Snacks",
  "South Indian",
];

const FILTER_TAGS = [
  "All",
  "Veg",
  "North Indian",
  "South Indian",
  "Bengali",
  "Gujarati",
  "Rajasthani",
  "Indo-Chinese",
  "Italian",
  "Thai",
  "Japanese",
  "Korean",
  "Mediterranean",
  "Mexican",
  "Mughlai",
  "Street Food",
  "Breakfast",
  "Snacks",
  "Dessert",
  "Quick",
];

export default function Explore({ navigation }) {
  const {
    recipes,
    loading,
    refreshing,
    loadingMore,
    refreshRecipes,
    loadMoreRecipes,
    queryServerRecipes,
  } = useContext(RecipesContext);
  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [viewMode, setViewMode] = useState("card"); // 'card' or 'compact'
  const [recentSearches, setRecentSearches] = useState(["Dosa", "Paneer Tikka", "Biryani"]);
  const [serverResults, setServerResults] = useState(null);
  const [serverPage, setServerPage] = useState(1);
  const [serverHasMore, setServerHasMore] = useState(false);
  const [loadingServerMore, setLoadingServerMore] = useState(false);
  const [searchingServer, setSearchingServer] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const querySeqRef = useRef(0);
  const loadingServerMoreRef = useRef(false);

  useEffect(() => {
    getRecentSearches().then((saved) => {
      if (Array.isArray(saved)) setRecentSearches(saved);
    });
  }, []);

  const handleSearchSubmit = (term) => {
    const q = (term || searchQuery).trim();
    if (!q) return;
    const updated = [q, ...recentSearches.filter((s) => s.toLowerCase() !== q.toLowerCase())].slice(0, 6);
    setRecentSearches(updated);
    saveRecentSearches(updated);
  };

  const clearRecent = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setRecentSearches([]);
    saveRecentSearches([]);
  };

  const handleSelectViewMode = (mode) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setViewMode(mode);
  };

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return recipes.filter((item) => {
      const matchesName = item.name?.toLowerCase().includes(q);
      const matchesCuisine = item.cuisine?.toLowerCase().includes(q);
      const matchesRegion = item.region?.toLowerCase().includes(q);
      const matchesTags =
        Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(q));
      const matchesIngredients =
        Array.isArray(item.ingredients) &&
        item.ingredients.some((i) =>
          typeof i === "string"
            ? i.toLowerCase().includes(q)
            : i?.name?.toLowerCase().includes(q)
        );

      const matchesSearch =
        !q || matchesName || matchesCuisine || matchesRegion || matchesTags || matchesIngredients;

      const tag = selectedTag.toLowerCase();
      const matchesFilter =
        selectedTag === "All" ||
        item.cuisine?.toLowerCase().includes(tag) ||
        item.region?.toLowerCase().includes(tag) ||
        item.tags?.some((t) => t.toLowerCase().includes(tag)) ||
        (tag === "veg" && (item.tags?.includes("veg") || item.diet === "veg")) ||
        (tag === "quick" &&
          (item.time?.includes("15") || item.time?.includes("20") || item.time?.includes("25")));

      return matchesSearch && matchesFilter;
    });
  }, [recipes, searchQuery, selectedTag]);

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Explore & Search</Text>
          <Text style={styles.subtitle}>Discover authentic Indian flavors</Text>
        </View>

        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "card" && styles.toggleBtnActive]}
            onPress={() => handleSelectViewMode("card")}
            accessibilityRole="button"
            accessibilityLabel="Card grid view"
          >
            <Ionicons
              name="grid-outline"
              size={18}
              color={viewMode === "card" ? theme.colors.primary : theme.colors.text.muted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "compact" && styles.toggleBtnActive]}
            onPress={() => handleSelectViewMode("compact")}
            accessibilityRole="button"
            accessibilityLabel="Compact list view"
          >
            <Ionicons
              name="list-outline"
              size={18}
              color={viewMode === "compact" ? theme.colors.primary : theme.colors.text.muted}
            />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={theme.colors.primary} />
        <TextInput
          style={styles.input}
          placeholder="Search recipes, ingredients, regions..."
          placeholderTextColor={theme.colors.text.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={() => handleSearchSubmit()}
          returnKeyType="search"
        />
        {searchQuery !== "" && (
          <TouchableOpacity
            onPress={() => setSearchQuery("")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close-circle" size={18} color={theme.colors.text.muted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_TAGS.map((tag) => (
          <TouchableOpacity
            key={tag}
            style={[styles.filterChip, selectedTag === tag && styles.filterChipActive]}
            onPress={() => {
              LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
              setSelectedTag(tag);
            }}
          >
            <Text style={[styles.filterChipText, selectedTag === tag && styles.filterChipTextActive]}>
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {searchQuery === "" && (
        <View style={styles.suggestionsSection}>
          {recentSearches.length > 0 && (
            <View style={styles.suggestionGroup}>
              <View style={styles.suggestionHeader}>
                <Text style={styles.suggestionTitle}>Recent Searches</Text>
                <TouchableOpacity onPress={clearRecent}>
                  <Text style={styles.clearText}>Clear</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.chipWrap}>
                {recentSearches.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={styles.recentChip}
                    onPress={() => {
                      setSearchQuery(item);
                      handleSearchSubmit(item);
                    }}
                  >
                    <Ionicons name="time-outline" size={13} color={theme.colors.text.muted} />
                    <Text style={styles.recentChipText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.suggestionGroup}>
            <Text style={[styles.suggestionTitle, { marginBottom: 8 }]}>Popular Cravings</Text>
            <View style={styles.chipWrap}>
              {POPULAR_SEARCHES.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.popularChip}
                  onPress={() => {
                    setSearchQuery(item);
                    handleSearchSubmit(item);
                  }}
                >
                  <Text style={styles.popularChipText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      <View style={styles.resultsBar}>
        <Text style={styles.resultsCount}>
          {filteredRecipes.length} {filteredRecipes.length === 1 ? "Recipe" : "Recipes"} found
        </Text>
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

  const isFiltered = Boolean(searchQuery.trim()) || selectedTag !== "All";

  useEffect(() => {
    if (!isFiltered) {
      querySeqRef.current += 1;
      setServerResults(null);
      setServerPage(1);
      setServerHasMore(false);
      setSearchingServer(false);
      setServerError(null);
      return;
    }

    const seq = ++querySeqRef.current;
    setSearchingServer(true);
    setServerError(null);
    const timer = setTimeout(async () => {
      try {
        const res = await queryServerRecipes({
          query: searchQuery.trim(),
          category: selectedTag,
          page: 1,
        });
        if (seq !== querySeqRef.current) return;
        setServerResults(res.data || []);
        setServerPage(1);
        setServerHasMore(Boolean(res.pagination?.hasMore));
        setServerError(null);
      } catch {
        if (seq !== querySeqRef.current) return;
        setServerResults(null);
        setServerHasMore(false);
        setServerError("Couldn't reach server — showing cached recipes.");
      } finally {
        if (seq === querySeqRef.current) setSearchingServer(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedTag, isFiltered, queryServerRecipes, retryTick]);

  const handleLoadMore = async () => {
    if (!isFiltered) {
      loadMoreRecipes();
      return;
    }
    if (loadingServerMoreRef.current || !serverHasMore) return;
    loadingServerMoreRef.current = true;
    setLoadingServerMore(true);
    const seq = querySeqRef.current;
    try {
      const nextPage = serverPage + 1;
      const res = await queryServerRecipes({
        query: searchQuery.trim(),
        category: selectedTag,
        page: nextPage,
      });
      if (seq !== querySeqRef.current) return;
      const nextList = res.data || [];
      setServerResults((prev) => {
        const map = new Map();
        for (const item of [...(prev || []), ...nextList]) {
          const id = item?._id || item?.id;
          if (id && !map.has(id)) map.set(id, item);
        }
        return Array.from(map.values());
      });
      setServerPage(nextPage);
      setServerHasMore(Boolean(res.pagination?.hasMore));
    } catch {
      // keep existing results
    } finally {
      loadingServerMoreRef.current = false;
      setLoadingServerMore(false);
    }
  };

  const displayRecipes = isFiltered && Array.isArray(serverResults) ? serverResults : filteredRecipes;
  const isFetchingMore = isFiltered ? loadingServerMore : loadingMore;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <FlatList
        data={displayRecipes}
        keyExtractor={(item, index) => String(item._id || item.id || index)}
        ListHeaderComponent={
          <>
            {renderHeader()}
            {serverError && (
              <ErrorBanner
                message={serverError}
                onRetry={() => setRetryTick((t) => t + 1)}
              />
            )}
          </>
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          isFetchingMore ? (
            <View style={{ paddingVertical: 16, alignItems: "center" }}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
            </View>
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshRecipes}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }) =>
          viewMode === "compact" ? (
            <RecipeCompactCard
              item={item}
              isFavorite={favorites.includes(item._id || item.id)}
              onToggleFavorite={() => toggleFavorite(item._id || item.id)}
              onPress={() =>
                navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })
              }
            />
          ) : (
            <RecipeCard
              item={item}
              isFavorite={favorites.includes(item._id || item.id)}
              onToggleFavorite={() => toggleFavorite(item._id || item.id)}
              onPress={() =>
                navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })
              }
            />
          )
        }
        ListEmptyComponent={
          searchingServer ? (
            <StateView
              mode="loading"
              title="Searching recipes..."
              message="Looking up matching dishes in the catalog."
            />
          ) : (
            <StateView
              mode="empty"
              icon="search-outline"
              title="No matching recipes"
              message="Try searching for a different ingredient or reset your filters."
              actionLabel="Reset Search"
              onAction={() => {
                setSearchQuery("");
                setSelectedTag("All");
              }}
            />
          )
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
    alignItems: "center",
    marginBottom: 14,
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
  viewToggle: {
    flexDirection: "row",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  toggleBtn: {
    padding: 7,
    borderRadius: theme.borderRadius.sm,
  },
  toggleBtnActive: {
    backgroundColor: theme.colors.primaryLight,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  filterRow: {
    paddingBottom: 12,
    gap: 8,
  },
  filterChip: {
    backgroundColor: theme.colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.primary,
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  suggestionsSection: {
    marginTop: 4,
    marginBottom: 6,
  },
  suggestionGroup: {
    marginBottom: 14,
  },
  suggestionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  suggestionTitle: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  clearText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.primary,
    fontWeight: "600",
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  recentChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 5,
  },
  recentChipText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: "600",
  },
  popularChip: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: "rgba(229, 107, 47, 0.22)",
  },
  popularChipText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.primaryDark,
    fontWeight: "700",
  },
  resultsBar: {
    marginTop: 4,
    marginBottom: 4,
  },
  resultsCount: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: "700",
    color: theme.colors.text.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  emptyBox: {
    alignItems: "center",
    paddingVertical: 50,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: "700",
    color: theme.colors.text.primary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    textAlign: "center",
    marginTop: 6,
  },
  resetBtn: {
    marginTop: 16,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
  },
  resetBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
