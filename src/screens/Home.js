import React, { useEffect, useState, useContext, useMemo, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Image,
  RefreshControl,
  Animated,
  LayoutAnimation,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import RecipeCard from "../components/RecipeCard";
import RecipeHeroCard from "../components/RecipeHeroCard";
import RecipeCompactCard from "../components/RecipeCompactCard";
import { HomeSkeleton } from "../components/SkeletonLoader";
import { StateView, ErrorBanner } from "../components/StateView";
import { FavoritesContext } from "../context/FavoritesContext";
import { RecipesContext } from "../context/RecipesContext";
import { getUserSession } from "../storage/storage";
import { theme } from "../theme/theme";
import { getRecipeImage } from "../utils/recipeImages";

const CATEGORIES = [
  { id: "All", name: "All", emoji: "🍛" },
  { id: "North Indian", name: "North Indian", emoji: "🫓" },
  { id: "South Indian", name: "South Indian", emoji: "🥥" },
  { id: "Bengali", name: "Bengali", emoji: "🌿" },
  { id: "Gujarati", name: "Gujarati", emoji: "🥙" },
  { id: "Rajasthani", name: "Rajasthani", emoji: "🏺" },
  { id: "Indo-Chinese", name: "Indo-Chinese", emoji: "🥢" },
  { id: "Italian", name: "Italian", emoji: "🍝" },
  { id: "Thai", name: "Thai", emoji: "🍲" },
  { id: "Japanese", name: "Japanese", emoji: "🍣" },
  { id: "Korean", name: "Korean", emoji: "🍜" },
  { id: "Mediterranean", name: "Mediterranean", emoji: "🧆" },
  { id: "Mexican", name: "Mexican", emoji: "🌮" },
  { id: "Mughlai", name: "Mughlai", emoji: "👑" },
  { id: "Street Food", name: "Street Food", emoji: "🌶️" },
  { id: "Breakfast", name: "Breakfast", emoji: "🥞" },
  { id: "Lunch", name: "Lunch", emoji: "🍱" },
  { id: "Dinner", name: "Dinner", emoji: "🍲" },
  { id: "Snacks", name: "Snacks", emoji: "🥟" },
  { id: "Dessert", name: "Dessert", emoji: "🍮" },
  { id: "Healthy", name: "Healthy", emoji: "🥗" },
  { id: "Quick Meals", name: "Quick Meals", emoji: "⚡" },
];

export default function Home({ navigation }) {
  const {
    recipes,
    popularRecipes,
    recentlyViewed,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    isOfflineMode,
    refreshRecipes,
    loadMoreRecipes,
    queryServerRecipes,
  } = useContext(RecipesContext);

  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [userName, setUserName] = useState("Chef");
  const [serverResults, setServerResults] = useState(null);
  const [serverPage, setServerPage] = useState(1);
  const [serverHasMore, setServerHasMore] = useState(false);
  const [loadingServerMore, setLoadingServerMore] = useState(false);
  const [searchingServer, setSearchingServer] = useState(false);
  const [serverError, setServerError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);
  const querySeqRef = useRef(0);
  const loadingServerMoreRef = useRef(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  useEffect(() => {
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
      } catch {
        // fallback to Chef
      }
    };
    loadUserData();
  }, []);

  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        useNativeDriver: true,
      }).start();
    }
  }, [loading, fadeAnim]);

  const handleSurpriseMe = () => {
    const pool = filteredRecipes.length > 0 ? filteredRecipes : recipes;
    if (!pool.length) return;
    const randomRecipe = pool[Math.floor(Math.random() * pool.length)];
    openRecipe(randomRecipe);
  };

  const handleCategorySelect = (catId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedCategory(catId);
  };

  const heroRecipe = useMemo(() => {
    if (!recipes.length) return null;
    const aiRecipe = recipes.find((r) => r.isAI || r.is_ai);
    return aiRecipe || recipes[0];
  }, [recipes]);

  const aiPicks = useMemo(() => {
    const aiList = recipes.filter((r) => r.isAI || r.is_ai);
    if (aiList.length >= 2) return aiList.slice(0, 4);
    return recipes.slice(1, 4);
  }, [recipes]);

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
        (cat === "quick meals" &&
          (item.time?.includes("15") ||
            item.time?.includes("20") ||
            item.time?.includes("25")));

      return matchesSearch && matchesCategory;
    });
  }, [recipes, searchQuery, selectedCategory]);

  const openRecipe = (item) => {
    const id = item?._id || item?.id;
    if (id) navigation.navigate("RecipeDetails", { recipeId: id });
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Top Bar: Brand Logo, Greeting, Cache Status Pill & Avatar */}
      <View style={styles.topBar}>
        <Image
          source={require("../../assets/logo.png")}
          style={styles.brandMiniLogo}
          resizeMode="cover"
        />
        <View style={styles.greetingContainer}>
          <View style={styles.greetingTopRow}>
            <Text style={styles.greetingText}>
              {greeting}, {userName} 👋
            </Text>
            <View
              style={[
                styles.syncPill,
                isOfflineMode ? styles.syncPillOffline : styles.syncPillLive,
              ]}
            >
              <View
                style={[
                  styles.syncDot,
                  { backgroundColor: isOfflineMode ? theme.colors.accent : theme.colors.success },
                ]}
              />
              <Text style={styles.syncPillText}>
                {isOfflineMode ? "Cached" : "Live"}
              </Text>
            </View>
          </View>
          <Text style={styles.subtitleText}>Discover 170+ veg recipes & AI magic ✨</Text>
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

      {/* Search Input Bar */}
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
          <TouchableOpacity
            onPress={() => setSearchQuery("")}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close-circle" size={18} color={theme.colors.text.muted} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => navigation.navigate("Explore")}>
            <Ionicons name="options-outline" size={18} color={theme.colors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Surprise Me! Quick Action Banner */}
      {searchQuery === "" && recipes.length > 0 && (
        <TouchableOpacity
          style={styles.surpriseBanner}
          onPress={handleSurpriseMe}
          activeOpacity={0.88}
        >
          <View style={styles.surpriseLeft}>
            <Text style={styles.surpriseEmoji}>🎲</Text>
            <View>
              <Text style={styles.surpriseTitle}>Not sure what to cook?</Text>
              <Text style={styles.surpriseSub}>Tap for a random vegetarian dish</Text>
            </View>
          </View>
          <View style={styles.surprisePill}>
            <Text style={styles.surprisePillText}>Surprise Me</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* FEED MODE */}
      {searchQuery === "" && (
        <>
          {/* 1. Featured / Hero Recipe */}
          {heroRecipe && (
            <RecipeHeroCard
              item={heroRecipe}
              onPress={() => openRecipe(heroRecipe)}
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
                  onPress={() => handleCategorySelect(cat.id)}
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

          {/* 3. Recently Viewed (from Cache!) */}
          {recentlyViewed.length > 0 && selectedCategory === "All" && (
            <View style={styles.carouselSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Jump Back In ⏱️</Text>
                <Text style={styles.cachedHintText}>Cached</Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalScroll}
              >
                {recentlyViewed.slice(0, 6).map((item) => (
                  <TouchableOpacity
                    key={`recent-${item._id || item.id}`}
                    style={styles.recentPillCard}
                    onPress={() => openRecipe(item)}
                    activeOpacity={0.88}
                  >
                    <Image
                      source={{ uri: getRecipeImage(item) }}
                      style={styles.recentThumb}
                      resizeMode="cover"
                    />
                    <View style={styles.recentInfo}>
                      <Text style={styles.recentTitle} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.recentMeta} numberOfLines={1}>
                        {item.time || "25 mins"} • {item.cuisine || "Indian"}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* 4. Popular Recipes Carousel */}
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
                      onPress={() => openRecipe(popItem)}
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

          {/* 5. AI Recommended Section */}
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
                  onPress={() => openRecipe(item)}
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
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
        <HomeSkeleton />
      </SafeAreaView>
    );
  }

  const isFiltered = Boolean(searchQuery.trim()) || selectedCategory !== "All";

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
          category: selectedCategory,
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
  }, [searchQuery, selectedCategory, isFiltered, queryServerRecipes, retryTick]);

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
        category: selectedCategory,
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

  const listData = isFiltered && Array.isArray(serverResults) ? serverResults : filteredRecipes;
  const isFetchingMore = isFiltered ? loadingServerMore : loadingMore;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <Animated.View style={{ flex: 1, opacity: fadeAnim }}>
        <FlatList
          data={listData}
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
          keyExtractor={(item, index) => String(item._id || item.id || index)}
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
          renderItem={({ item }) => (
            <RecipeCard
              item={item}
              onPress={() => openRecipe(item)}
              isFavorite={favorites.includes(item._id || item.id)}
              onToggleFavorite={() => toggleFavorite(item._id || item.id)}
            />
          )}
          ListEmptyComponent={
            searchingServer ? (
              <StateView
                mode="loading"
                title="Finding recipes..."
                message="Checking the kitchen catalog for your filter."
              />
            ) : (
              <StateView
                mode="empty"
                icon="restaurant-outline"
                title="No recipes found"
                message="We couldn't find recipes matching your filter. Try exploring other categories!"
                actionLabel="View All Recipes"
                onAction={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
              />
            )
          }
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === "android" ? 25 : 0,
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
  brandMiniLogo: {
    width: 40,
    height: 40,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  greetingContainer: {
    flex: 1,
  },
  greetingTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  greetingText: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  syncPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
  },
  syncPillLive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#A7F3D0",
  },
  syncPillOffline: {
    backgroundColor: theme.colors.accentLight,
    borderColor: "#FDE68A",
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  syncPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  subtitleText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  avatarButton: {
    marginLeft: 12,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitials: {
    fontSize: 16,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  surpriseBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.card,
    marginHorizontal: theme.spacing.md,
    marginTop: 4,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  surpriseLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  surpriseEmoji: {
    fontSize: 24,
  },
  surpriseTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: theme.colors.text.primary,
  },
  surpriseSub: {
    fontSize: 11,
    color: theme.colors.text.secondary,
    marginTop: 1,
  },
  surprisePill: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
  },
  surprisePillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.2,
  },
  cachedHintText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.secondary,
    backgroundColor: theme.colors.secondaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
  },
  seeAllText: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.primary,
  },
  recipeCountText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.muted,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  categoriesScroll: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    gap: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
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
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.primary,
  },
  activeCategoryText: {
    color: "#FFFFFF",
  },
  carouselSection: {
    marginTop: 4,
    marginBottom: 12,
  },
  horizontalScroll: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 6,
  },
  recentPillCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: 8,
    marginRight: 10,
    width: 200,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  recentThumb: {
    width: 48,
    height: 48,
    borderRadius: theme.borderRadius.md,
  },
  recentInfo: {
    flex: 1,
    marginLeft: 10,
  },
  recentTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  recentMeta: {
    fontSize: 11,
    color: theme.colors.text.muted,
    marginTop: 2,
  },
  popCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  popImage: {
    width: "100%",
    height: 135,
  },
  popHeartBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(31,33,30,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  popContent: {
    padding: 12,
  },
  popTitle: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  popMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    gap: 4,
  },
  popMetaText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    fontWeight: "600",
  },
  popDot: {
    color: theme.colors.text.light,
  },
  popCuisine: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.secondary,
    fontWeight: "700",
  },
  aiSection: {
    marginTop: 10,
    marginBottom: 8,
  },
  aiSectionHeader: {
    paddingHorizontal: theme.spacing.md,
    marginBottom: 8,
  },
  aiTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  aiSectionTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  aiPillBadge: {
    backgroundColor: theme.colors.aiLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.aiBorder,
  },
  aiPillBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: theme.colors.ai,
    letterSpacing: 0.5,
  },
  aiSectionSubtitle: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
    marginTop: 2,
  },
  searchResultsInfo: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: 8,
    paddingBottom: 4,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginTop: 12,
  },
  emptyText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 20,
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
    fontSize: theme.typography.fontSizes.sm,
  },
});
