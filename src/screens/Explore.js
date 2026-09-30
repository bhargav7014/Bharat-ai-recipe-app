import React, { useState, useEffect, useContext, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { FavoritesContext } from "../context/FavoritesContext";
import RecipeCard from "../components/RecipeCard";
import RecipeCompactCard from "../components/RecipeCompactCard";
import { theme } from "../theme/theme";
import { showError } from "../utils/errorHandler";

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

const FILTER_TAGS = ["All", "Veg", "Breakfast", "Snacks", "South Indian", "North Indian", "Quick"];

export default function Explore({ navigation }) {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [viewMode, setViewMode] = useState("card"); // 'card' or 'compact'
  const [recentSearches, setRecentSearches] = useState(["Dosa", "Paneer Tikka", "Biryani"]);

  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const fetchRecipes = async () => {
    try {
      const res = await API.get("/recipes");
      setRecipes(res.data || []);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      showError(err, "Couldn't load recipes for explore");
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const handleSearchSubmit = (term) => {
    const q = term || searchQuery;
    if (!q.trim()) return;
    if (!recentSearches.includes(q.trim())) {
      setRecentSearches((prev) => [q.trim(), ...prev.slice(0, 4)]);
    }
  };

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return recipes.filter((item) => {
      // Search matches name, cuisine, region, tags, or ingredients
      const matchesName = item.name?.toLowerCase().includes(q);
      const matchesCuisine = item.cuisine?.toLowerCase().includes(q);
      const matchesRegion = item.region?.toLowerCase().includes(q);
      const matchesTags = Array.isArray(item.tags) && item.tags.some((t) => t.toLowerCase().includes(q));
      const matchesIngredients = Array.isArray(item.ingredients) && item.ingredients.some((i) => i.name?.toLowerCase().includes(q));

      const matchesSearch = !q || matchesName || matchesCuisine || matchesRegion || matchesTags || matchesIngredients;

      // Filter Tag match
      const tag = selectedTag.toLowerCase();
      const matchesFilter =
        selectedTag === "All" ||
        item.cuisine?.toLowerCase().includes(tag) ||
        item.region?.toLowerCase().includes(tag) ||
        item.tags?.some((t) => t.toLowerCase().includes(tag)) ||
        (tag === "veg" && (item.tags?.includes("veg") || item.diet === "veg"));

      return matchesSearch && matchesFilter;
    });
  }, [recipes, searchQuery, selectedTag]);

  const clearRecent = () => setRecentSearches([]);

  const Header = () => (
    <View style={styles.header}>
      {/* Title */}
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.title}>Explore & Search</Text>
          <Text style={styles.subtitle}>Discover authentic Indian flavors</Text>
        </View>

        {/* View mode toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "card" && styles.toggleBtnActive]}
            onPress={() => setViewMode("card")}
          >
            <Ionicons
              name="grid-outline"
              size={18}
              color={viewMode === "card" ? theme.colors.primary : theme.colors.text.muted}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleBtn, viewMode === "compact" && styles.toggleBtnActive]}
            onPress={() => setViewMode("compact")}
          >
            <Ionicons
              name="list-outline"
              size={18}
              color={viewMode === "compact" ? theme.colors.primary : theme.colors.text.muted}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Input Box */}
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
          <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close-circle" size={18} color={theme.colors.text.muted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Chips Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_TAGS.map((tag) => (
          <TouchableOpacity
            key={tag}
            style={[styles.filterChip, selectedTag === tag && styles.filterChipActive]}
            onPress={() => setSelectedTag(tag)}
          >
            <Text
              style={[
                styles.filterChipText,
                selectedTag === tag && styles.filterChipTextActive,
              ]}
            >
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* If search query is empty, show Popular Searches & Recent Searches */}
      {searchQuery === "" && (
        <View style={styles.suggestionsContainer}>
          {recentSearches.length > 0 && (
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Recent Searches</Text>
                <TouchableOpacity onPress={clearRecent}>
                  <Text style={styles.clearBtnText}>Clear</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.chipsWrap}>
                {recentSearches.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.recentChip}
                    onPress={() => {
                      setSearchQuery(item);
                      handleSearchSubmit(item);
                    }}
                  >
                    <Ionicons name="time-outline" size={13} color={theme.colors.text.muted} style={{ marginRight: 4 }} />
                    <Text style={styles.recentChipText}>{item}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.sectionBlock, { marginTop: 12 }]}>
            <Text style={styles.sectionTitle}>Popular Searches 🔥</Text>
            <View style={styles.chipsWrap}>
              {POPULAR_SEARCHES.map((item, idx) => (
                <TouchableOpacity
                  key={idx}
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

          <View style={styles.resultsHeaderRow}>
            <Text style={styles.sectionTitle}>All Recipes ({filteredRecipes.length})</Text>
          </View>
        </View>
      )}

      {/* When searching, show results count */}
      {searchQuery !== "" && (
        <View style={styles.resultsInfoRow}>
          <Text style={styles.resultsCountText}>
            Found {filteredRecipes.length} {filteredRecipes.length === 1 ? "recipe" : "recipes"} for "{searchQuery}"
          </Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <FlatList
        data={filteredRecipes}
        keyExtractor={(item) => item._id || item.id}
        ListHeaderComponent={Header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) =>
          viewMode === "card" ? (
            <RecipeCard
              item={item}
              onPress={() => navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })}
              isFavorite={favorites.includes(item._id || item.id)}
              onToggleFavorite={() => toggleFavorite(item._id || item.id)}
            />
          ) : (
            <RecipeCompactCard
              item={item}
              onPress={() => navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })}
              isFavorite={favorites.includes(item._id || item.id)}
              onToggleFavorite={() => toggleFavorite(item._id || item.id)}
            />
          )
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={54} color={theme.colors.text.light} />
            <Text style={styles.emptyTitle}>No matching recipes</Text>
            <Text style={styles.emptyText}>
              We couldn't find anything matching "{searchQuery}". Try different keywords or ingredients!
            </Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setSearchQuery("");
                setSelectedTag("All");
              }}
            >
              <Text style={styles.resetBtnText}>Reset Search</Text>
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.xs,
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
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.sm,
  },
  toggleBtnActive: {
    backgroundColor: theme.colors.primaryLight,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    ...theme.shadows.subtle,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  filterRow: {
    paddingBottom: theme.spacing.sm,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.secondary,
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  suggestionsContainer: {
    marginTop: 6,
    marginBottom: 8,
  },
  sectionBlock: {
    marginBottom: 8,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
  },
  clearBtnText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  recentChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  recentChipText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeights.medium,
  },
  popularChip: {
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    marginRight: 8,
    marginBottom: 8,
  },
  popularChipText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.primaryDark,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  resultsHeaderRow: {
    marginTop: 14,
    marginBottom: 4,
  },
  resultsInfoRow: {
    marginVertical: 10,
  },
  resultsCountText: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.secondary,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginTop: 14,
    marginBottom: 6,
  },
  emptyText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.muted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  resetBtn: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
  },
  resetBtnText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
  },
});
