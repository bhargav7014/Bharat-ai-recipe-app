import React, { useEffect, useState, useContext, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import RecipeCard from "../components/RecipeCard";
import RecipeHeroCard from "../components/RecipeHeroCard";
import RecipeCompactCard from "../components/RecipeCompactCard";
import { FavoritesContext } from "../context/FavoritesContext";
import { getUserSession } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError } from "../utils/errorHandler";
import { getRecipeImage } from "../utils/recipeImages";

const CATEGORIES = [
  { id: "All", name: "All", emoji: "🍛" },
  { id: "South Indian", name: "South Indian", emoji: "🥥" },
  { id: "North Indian", name: "North Indian", emoji: "🫓" },
  { id: "Breakfast", name: "Breakfast", emoji: "🥞" },
  { id: "Lunch", name: "Lunch", emoji: "🍱" },
  { id: "Dinner", name: "Dinner", emoji: "🍲" },
  { id: "Snacks", name: "Snacks", emoji: "🥟" },
  { id: "Dessert", name: "Dessert", emoji: "🍮" },
  { id: "Healthy", name: "Healthy", emoji: "🥗" },
  { id: "Quick Meals", name: "Quick Meals", emoji: "⚡" },
];

export default function Home({ navigation }) {
  const [recipes, setRecipes] = useState([]);
  const [popularRecipes, setPopularRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [userName, setUserName] = useState("Chef");

  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  // Time-based contextual greeting
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const loadUserData = async () => {
    try {
      const session = await getUserSession();
      if (session?.profile) {
        if (session.profile.name) {
          setUserName(session.profile.name.split(" ")[0]);
        } else if (session.profile.email) {
          const namePart = session.profile.email.split("@")[0];
          setUserName(namePart.charAt(0).toUpperCase() + namePart.slice(1));
        }
      }
    } catch (e) {
      // fallback to Chef
    }
  };

  const fetchRecipes = async () => {
    try {
      const res = await API.get("/recipes");
      const list = res.data || [];
      setRecipes(list);

      // Try fetching popular recipes or use top 4
      try {
        const popRes = await API.get("/recipes/popular");
        if (popRes.data && popRes.data.length > 0) {
          setPopularRecipes(popRes.data);
        } else {
          setPopularRecipes(list.slice(0, 4));
        }
      } catch (pErr) {
        setPopularRecipes(list.slice(0, 4));
      }

      setLoading(false);
    } catch (err) {
      setLoading(false);
      showError(err, "Couldn't load recipes");
    }
  };

  useEffect(() => {
    loadUserData();
    fetchRecipes();
  }, []);

  // Featured / Hero recipe (use first AI or first top recipe)
  const heroRecipe = useMemo(() => {
    if (!recipes.length) return null;
    const aiRecipe = recipes.find((r) => r.isAI || r.is_ai);
    return aiRecipe || recipes[0];
  }, [recipes]);

  // AI Picks (AI generated recipes or personalized)
  const aiPicks = useMemo(() => {
    const aiList = recipes.filter((r) => r.isAI || r.is_ai);
    if (aiList.length >= 2) return aiList.slice(0, 4);
    // fallback to mix of high quality items
    return recipes.slice(1, 4);
  }, [recipes]);

  // Filtered recipes for the main browsing feed
  const filteredRecipes = useMemo(() => {
    return recipes.filter((item) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.name?.toLowerCase().includes(q) ||
        item.cuisine?.toLowerCase().includes(q) ||
        item.region?.toLowerCase().includes(q) ||
        item.tags?.some((t) => t.toLowerCase().includes(q));

      const cat = selectedCategory.toLowerCase();
      const matchesCategory =
        selectedCategory === "All" ||
        item.cuisine?.toLowerCase().includes(cat) ||
        item.region?.toLowerCase().includes(cat) ||
        item.tags?.some((t) => t.toLowerCase().includes(cat)) ||
        (cat === "quick meals" && (item.time?.includes("15") || item.time?.includes("20") || item.time?.includes("25")));

      return matchesSearch && matchesCategory;
    });
  }, [recipes, searchQuery, selectedCategory]);

  const Header = () => (
    <View style={styles.headerContainer}>
      {/* Top Bar: Personalized Greeting & Profile Avatar */}
      <View style={styles.topBar}>
        <View style={styles.greetingContainer}>
          <Text style={styles.greetingText}>
            {greeting}, {userName} 👋
          </Text>
          <Text style={styles.subtitleText}>What are you craving today?</Text>
        </View>

        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => navigation.navigate("Profile")}
          accessibilityLabel="Open profile"
        >
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {userName ? userName.charAt(0).toUpperCase() : "C"}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Modern Search Input Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={theme.colors.primary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search recipes, ingredients or cuisine..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor={theme.colors.text.muted}
        />
        {searchQuery !== "" ? (
          <TouchableOpacity onPress={() => setSearchQuery("")} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons name="close-circle" size={18} color={theme.colors.text.muted} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => navigation.navigate("Explore")}>
            <Ionicons name="options-outline" size={18} color={theme.colors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Only show Hero, Categories, Popular & AI sections when not actively filtering by text */}
      {searchQuery === "" && (
        <>
          {/* 1. Featured / Hero Recipe */}
          {heroRecipe && (
            <RecipeHeroCard
              item={heroRecipe}
              onPress={() =>
                navigation.navigate("RecipeDetails", { recipeId: heroRecipe._id || heroRecipe.id })
              }
              isFavorite={favorites.includes(heroRecipe._id || heroRecipe.id)}
              onToggleFavorite={() => toggleFavorite(heroRecipe._id || heroRecipe.id)}
            />
          )}

          {/* 2. Quick Categories */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Quick Categories</Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesScroll}
          >
            {CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoryChip,
                    isSelected && styles.activeCategoryChip,
                  ]}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                  <Text
                    style={[
                      styles.categoryText,
                      isSelected && styles.activeCategoryText,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* 3. Popular Recipes (Horizontal Carousel) */}
          {popularRecipes.length > 0 && selectedCategory === "All" && (
            <View style={styles.carouselSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Popular Recipes 🔥</Text>
                <TouchableOpacity onPress={() => navigation.navigate("Explore")}>
                  <Text style={styles.seeAllText}>See All</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {popularRecipes.map((popItem) => (
                  <View key={popItem._id || popItem.id} style={{ width: 220, marginRight: 12 }}>
                    <TouchableOpacity
                      style={styles.popCard}
                      onPress={() =>
                        navigation.navigate("RecipeDetails", { recipeId: popItem._id || popItem.id })
                      }
                      activeOpacity={0.9}
                    >
                      <Image
                        source={{ uri: getRecipeImage(popItem) }}
                        style={styles.popImage}
                        resizeMode="cover"
                      />
                      <TouchableOpacity
                        style={styles.popHeartBtn}
                        onPress={() => toggleFavorite(popItem._id || popItem.id)}
                      >
                        <Ionicons
                          name={favorites.includes(popItem._id || popItem.id) ? "heart" : "heart-outline"}
                          size={18}
                          color={favorites.includes(popItem._id || popItem.id) ? theme.colors.heart : "#FFFFFF"}
                        />
                      </TouchableOpacity>
                      <View style={styles.popContent}>
                        <Text style={styles.popTitle} numberOfLines={1}>
                          {popItem.name}
                        </Text>
                        <View style={styles.popMetaRow}>
                          <Ionicons name="time-outline" size={13} color={theme.colors.primary} />
                          <Text style={styles.popMetaText}>{popItem.time || "30m"}</Text>
                          <Text style={styles.popDot}>•</Text>
                          <Text style={styles.popCuisine} numberOfLines={1}>
                            {popItem.cuisine || "Indian"}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 4. AI Recommended Section */}
          {aiPicks.length > 0 && selectedCategory === "All" && (
            <View style={styles.aiSection}>
              <View style={styles.aiSectionHeader}>
                <View>
                  <View style={styles.aiTitleRow}>
                    <Text style={styles.aiSectionTitle}>✨ AI Picks For You</Text>
                    <View style={styles.aiPillBadge}>
                      <Text style={styles.aiPillBadgeText}>AI CURATED</Text>
                    </View>
                  </View>
                  <Text style={styles.aiSectionSubtitle}>
                    Recipes based on your taste and preferences
                  </Text>
                </View>
              </View>

              {aiPicks.map((item) => (
                <RecipeCompactCard
                  key={`ai-${item._id || item.id}`}
                  item={item}
                  showAIBadge={true}
                  onPress={() =>
                    navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })
                  }
                  isFavorite={favorites.includes(item._id || item.id)}
                  onToggleFavorite={() => toggleFavorite(item._id || item.id)}
                />
              ))}
            </View>
          )}

          {/* Section title for the main list below */}
          <View style={[styles.sectionHeaderRow, { marginTop: 18, marginBottom: 8 }]}>
            <Text style={styles.sectionTitle}>
              {selectedCategory === "All" ? "All Recipes" : `${selectedCategory} Recipes`}
            </Text>
            <Text style={styles.recipeCountText}>({filteredRecipes.length})</Text>
          </View>
        </>
      )}

      {/* If actively searching, show simple search results header */}
      {searchQuery !== "" && (
        <View style={styles.searchResultsInfo}>
          <Text style={styles.sectionTitle}>
            Results for "{searchQuery}" ({filteredRecipes.length})
          </Text>
        </View>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Fetching culinary inspiration...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <FlatList
        data={filteredRecipes}
        ListHeaderComponent={Header}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
        keyExtractor={(item) => item._id || item.id}
        renderItem={({ item }) => (
          <RecipeCard
            item={item}
            onPress={() =>
              navigation.navigate("RecipeDetails", { recipeId: item._id || item.id })
            }
            isFavorite={favorites.includes(item._id || item.id)}
            onToggleFavorite={() => toggleFavorite(item._id || item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={54} color={theme.colors.text.light} />
            <Text style={styles.emptyTitle}>No recipes found</Text>
            <Text style={styles.emptyText}>
              We couldn't find recipes matching your filter. Try exploring other categories!
            </Text>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() => {
                setSearchQuery("");
                setSelectedCategory("All");
              }}
            >
              <Text style={styles.resetBtnText}>View All Recipes</Text>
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
  loadingText: {
    marginTop: 12,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.medium,
  },
  headerContainer: {
    backgroundColor: theme.colors.background,
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  greetingContainer: {
    flex: 1,
  },
  greetingText: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  subtitleText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  avatarButton: {
    marginLeft: theme.spacing.md,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.subtle,
  },
  avatarInitials: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    marginHorizontal: theme.spacing.md,
    marginTop: 6,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 14,
    height: 48,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSizes.md,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    marginTop: 10,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
  },
  recipeCountText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.muted,
    marginLeft: 6,
  },
  seeAllText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  categoriesScroll: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  activeCategoryChip: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  categoryText: {
    color: theme.colors.text.secondary,
    fontWeight: theme.typography.fontWeights.semibold,
    fontSize: theme.typography.fontSizes.xs,
  },
  activeCategoryText: {
    color: "#FFFFFF",
  },
  carouselSection: {
    marginTop: 10,
  },
  horizontalScroll: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
  },
  popCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  popImage: {
    width: "100%",
    height: 120,
    backgroundColor: theme.colors.surfaceMuted,
  },
  popHeartBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
    justifyContent: "center",
    alignItems: "center",
  },
  popContent: {
    padding: 10,
  },
  popTitle: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: 4,
  },
  popMetaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  popMetaText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginLeft: 4,
    fontWeight: theme.typography.fontWeights.medium,
  },
  popDot: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginHorizontal: 4,
  },
  popCuisine: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeights.semibold,
    flex: 1,
  },
  aiSection: {
    marginTop: 14,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.xl,
    marginHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  aiSectionHeader: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: 8,
  },
  aiTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  aiSectionTitle: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
  },
  aiPillBadge: {
    backgroundColor: theme.colors.aiLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: theme.colors.aiBorder,
  },
  aiPillBadgeText: {
    color: theme.colors.ai,
    fontSize: 9,
    fontWeight: theme.typography.fontWeights.heavy,
    letterSpacing: 0.4,
  },
  aiSectionSubtitle: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  searchResultsInfo: {
    paddingHorizontal: theme.spacing.md,
    marginVertical: 10,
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
