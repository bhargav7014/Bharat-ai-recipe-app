import AsyncStorage from "@react-native-async-storage/async-storage";

// ==========================================
// USER SESSION
// ==========================================
export const saveUserSession = async (newData) => {
  try {
    const existing = await getUserSession();
    const merged = { ...existing, ...newData };
    await AsyncStorage.setItem("user_session", JSON.stringify(merged));
  } catch (e) {
    console.log("saveUserSession error", e);
  }
};

export const getUserSession = async () => {
  try {
    const json = await AsyncStorage.getItem("user_session");
    return json ? JSON.parse(json) : null;
  } catch (e) {
    console.log("getUserSession error", e);
    return null;
  }
};

export const clearUserSession = async () => {
  try {
    await AsyncStorage.removeItem("user_session");
  } catch (e) {
    console.log("clearUserSession error", e);
  }
};

// ==========================================
// CHAT HISTORY (per user)
// ==========================================
export const saveChatHistory = async (userId, newMessages) => {
  try {
    if (!userId) return;
    await AsyncStorage.setItem(`chat_${userId}`, JSON.stringify(newMessages));
  } catch (e) {
    console.log("saveChatHistory error", e);
  }
};

export const getChatHistory = async (userId) => {
  try {
    if (!userId) return [];
    const data = await AsyncStorage.getItem(`chat_${userId}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.log("getChatHistory error", e);
    return [];
  }
};

export const clearChatHistory = async (userId) => {
  try {
    if (userId) await AsyncStorage.removeItem(`chat_${userId}`);
  } catch (e) {
    console.log(e);
  }
};

// ==========================================
// FAVORITES (per user)
// ==========================================
export const saveFavorites = async (userId, favorites) => {
  try {
    if (!userId) return;
    await AsyncStorage.setItem(`favorites_${userId}`, JSON.stringify(favorites));
  } catch (e) {
    console.log("saveFavorites error", e);
  }
};

export const getFavorites = async (userId) => {
  try {
    if (!userId) return [];
    const data = await AsyncStorage.getItem(`favorites_${userId}`);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.log("getFavorites error", e);
    return [];
  }
};

export const clearFavorites = async (userId) => {
  try {
    if (userId) await AsyncStorage.removeItem(`favorites_${userId}`);
  } catch (e) {
    console.log(e);
  }
};

// ==========================================
// RECIPES & DETAILS CACHE (Stale-While-Revalidate)
// ==========================================
export const PROMPT_CACHE_VERSION = "v3";

const CACHE_KEYS = {
  RECIPES: "cache_recipes_v1",
  POPULAR: "cache_popular_v1",
  AI_RECIPES: `cache_ai_recipes_${PROMPT_CACHE_VERSION}`,
  RECENTLY_VIEWED: "cache_recently_viewed_v1",
  RECENT_SEARCHES: "cache_recent_searches_v1",
  COOKED_COUNT: "cache_cooked_count_v1",
  SCANNED_INGREDIENTS: "cache_scanned_ingredients_v1",
  RECIPE_DETAIL_PREFIX: `cache_recipe_detail_${PROMPT_CACHE_VERSION}_`,
};

export const saveCachedRecipes = async (recipes) => {
  try {
    const payload = { data: recipes, timestamp: Date.now() };
    await AsyncStorage.setItem(CACHE_KEYS.RECIPES, JSON.stringify(payload));
  } catch (e) {
    console.log("saveCachedRecipes error", e);
  }
};

export const getCachedRecipes = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.RECIPES);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.log("getCachedRecipes error", e);
    return null;
  }
};

export const saveCachedPopular = async (popular) => {
  try {
    await AsyncStorage.setItem(
      CACHE_KEYS.POPULAR,
      JSON.stringify({ data: popular, timestamp: Date.now() })
    );
  } catch (e) {
    console.log("saveCachedPopular error", e);
  }
};

export const getCachedPopular = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.POPULAR);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const saveCachedRecipeDetail = async (id, recipe) => {
  try {
    if (!id || !recipe) return;
    await AsyncStorage.setItem(
      `${CACHE_KEYS.RECIPE_DETAIL_PREFIX}${id}`,
      JSON.stringify({ data: recipe, timestamp: Date.now() })
    );
  } catch (e) {
    console.log("saveCachedRecipeDetail error", e);
  }
};

export const getCachedRecipeDetail = async (id) => {
  try {
    if (!id) return null;
    const raw = await AsyncStorage.getItem(`${CACHE_KEYS.RECIPE_DETAIL_PREFIX}${id}`);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

// ==========================================
// AI GENERATED RECIPES CACHE
// ==========================================
export const saveAIRecipesCache = async (recipes) => {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.AI_RECIPES, JSON.stringify(recipes));
  } catch (e) {
    console.log("saveAIRecipesCache error", e);
  }
};

export const getAIRecipesCache = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.AI_RECIPES);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

// ==========================================
// RECENTLY VIEWED & RECENT SEARCHES
// ==========================================
export const saveRecentlyViewed = async (items) => {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.RECENTLY_VIEWED, JSON.stringify(items.slice(0, 12)));
  } catch (e) {
    console.log("saveRecentlyViewed error", e);
  }
};

export const getRecentlyViewed = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.RECENTLY_VIEWED);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const saveRecentSearches = async (searches) => {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.RECENT_SEARCHES, JSON.stringify(searches.slice(0, 8)));
  } catch (e) {
    console.log("saveRecentSearches error", e);
  }
};

export const getRecentSearches = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.RECENT_SEARCHES);
    return raw ? JSON.parse(raw) : ["Dosa", "Paneer Tikka", "Biryani"];
  } catch (e) {
    return ["Dosa", "Paneer Tikka", "Biryani"];
  }
};

// ==========================================
// COOKED COUNTER & PREFERENCES
// ==========================================
export const saveCookedCount = async (count) => {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.COOKED_COUNT, String(count));
  } catch (e) {
    console.log("saveCookedCount error", e);
  }
};

export const getCookedCount = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.COOKED_COUNT);
    return raw ? parseInt(raw, 10) || 0 : 0;
  } catch (e) {
    return 0;
  }
};

export const saveScannedIngredients = async (data) => {
  try {
    await AsyncStorage.setItem(CACHE_KEYS.SCANNED_INGREDIENTS, JSON.stringify(data));
  } catch (e) {
    console.log("saveScannedIngredients error", e);
  }
};

export const getScannedIngredients = async () => {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEYS.SCANNED_INGREDIENTS);
    return raw ? JSON.parse(raw) : { ingredients: [], suggestedDishes: [] };
  } catch (e) {
    return { ingredients: [], suggestedDishes: [] };
  }
};

export const clearRecipeCaches = async () => {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    const cacheKeys = allKeys.filter(
      (k) =>
        k.startsWith("cache_recipe") ||
        k.startsWith("cache_ai_recipes") ||
        k === CACHE_KEYS.RECIPES ||
        k === CACHE_KEYS.POPULAR ||
        k === CACHE_KEYS.RECENTLY_VIEWED
    );
    if (cacheKeys.length > 0) {
      await AsyncStorage.multiRemove(cacheKeys);
    }
  } catch (e) {
    console.log("clearRecipeCaches error", e);
  }
};
