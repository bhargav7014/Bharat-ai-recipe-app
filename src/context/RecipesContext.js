import React, { createContext, useState, useEffect, useCallback } from "react";
import { API } from "../api/api";
import { FALLBACK_RECIPES } from "../data/fallbackRecipes";
import {
  getCachedRecipes,
  saveCachedRecipes,
  getCachedPopular,
  saveCachedPopular,
  getCachedRecipeDetail,
  saveCachedRecipeDetail,
  getAIRecipesCache,
  saveAIRecipesCache,
  getRecentlyViewed,
  saveRecentlyViewed,
  getCookedCount,
  saveCookedCount,
  clearRecipeCaches,
} from "../storage/storage";

export const RecipesContext = createContext();

const PAGE_SIZE = 30;
const getId = (r) => r?._id || r?.id;

const mergeUniqueRecipes = (...lists) => {
  const map = new Map();
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      const id = getId(item);
      if (id && !map.has(id)) {
        map.set(id, item);
      }
    }
  }
  return Array.from(map.values());
};

export default function RecipesProvider({ children }) {
  const [recipes, setRecipes] = useState([]);
  const [popularRecipes, setPopularRecipes] = useState([]);
  const [aiRecipes, setAiRecipes] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [cookedCount, setCookedCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const loadingMoreRef = React.useRef(false);

  const hydrateFromCacheAndFetch = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);

    try {
      // 1. Instant hydration from AsyncStorage cache
      const [cachedList, cachedPop, cachedAI, cachedRecent, savedCooked] = await Promise.all([
        getCachedRecipes(),
        getCachedPopular(),
        getAIRecipesCache(),
        getRecentlyViewed(),
        getCookedCount(),
      ]);

      setAiRecipes(cachedAI || []);
      setRecentlyViewed(cachedRecent || []);
      setCookedCount(savedCooked || 0);

      if (cachedList?.data?.length > 0) {
        const merged = mergeUniqueRecipes(cachedAI, cachedList.data);
        setRecipes(merged);
        setPopularRecipes(
          cachedPop?.data?.length > 0 ? cachedPop.data : merged.slice(0, 5)
        );
        setLastSyncedAt(cachedList.timestamp);
        setLoading(false);
      }

      // 2. Network revalidation (Paginated page 1, merged into cache by id so older cached pages are preserved)
      const res = await API.get("/recipes", { params: { page: 1, limit: PAGE_SIZE } });
      const remoteList = Array.isArray(res.data) ? res.data : [];

      if (remoteList.length > 0) {
        const mergedCache = mergeUniqueRecipes(remoteList, cachedList?.data || []);
        await saveCachedRecipes(mergedCache);
        const merged = mergeUniqueRecipes(cachedAI, remoteList, cachedList?.data || [], FALLBACK_RECIPES);
        setRecipes(merged);
        setCurrentPage(1);
        setHasMore(res.pagination ? Boolean(res.pagination.hasMore) : remoteList.length >= PAGE_SIZE);
        setIsOfflineMode(false);
        setLastSyncedAt(Date.now());

        try {
          const popRes = await API.get("/recipes/popular");
          const popList = Array.isArray(popRes.data) && popRes.data.length > 0
            ? popRes.data
            : merged.slice(0, 6);
          setPopularRecipes(popList);
          await saveCachedPopular(popList);
        } catch {
          setPopularRecipes(merged.slice(0, 6));
        }
      } else if (!cachedList?.data?.length) {
        // Empty remote & no cache -> serve curated fallback recipes
        const merged = mergeUniqueRecipes(cachedAI, FALLBACK_RECIPES);
        setRecipes(merged);
        setPopularRecipes(FALLBACK_RECIPES.slice(0, 6));
        setHasMore(false);
        setIsOfflineMode(true);
      }
    } catch (err) {
      // Network failed -> seamlessly fall back to cache or curated recipes
      const cachedList = await getCachedRecipes();
      const cachedAI = await getAIRecipesCache();
      if (cachedList?.data?.length > 0) {
        const merged = mergeUniqueRecipes(cachedAI, cachedList.data, FALLBACK_RECIPES);
        setRecipes(merged);
        setPopularRecipes(merged.slice(0, 6));
      } else {
        const merged = mergeUniqueRecipes(cachedAI, FALLBACK_RECIPES);
        setRecipes(merged);
        setPopularRecipes(FALLBACK_RECIPES.slice(0, 6));
      }
      setIsOfflineMode(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    hydrateFromCacheAndFetch(false);
  }, [hydrateFromCacheAndFetch]);

  const refreshRecipes = useCallback(() => {
    return hydrateFromCacheAndFetch(true);
  }, [hydrateFromCacheAndFetch]);

  const loadMoreRecipes = useCallback(async () => {
    if (loadingMoreRef.current || !hasMore || isOfflineMode) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);

    try {
      const nextPage = currentPage + 1;
      const res = await API.get("/recipes", { params: { page: nextPage, limit: PAGE_SIZE } });
      const nextList = Array.isArray(res.data) ? res.data : [];

      if (nextList.length > 0) {
        setRecipes((prev) => mergeUniqueRecipes(prev, nextList));
        const existingCache = await getCachedRecipes();
        await saveCachedRecipes(mergeUniqueRecipes(existingCache?.data || [], nextList));
        setCurrentPage(nextPage);
      }

      setHasMore(res.pagination ? Boolean(res.pagination.hasMore) : nextList.length >= PAGE_SIZE);
    } catch {
      // Keep current list on network error
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [currentPage, hasMore, isOfflineMode]);

  const queryServerRecipes = useCallback(async ({ query = "", category = "All", page = 1 } = {}) => {
    const trimmed = String(query || "").trim();
    let res;
    if (trimmed) {
      res = await API.get("/recipes/search/query", {
        params: { query: trimmed, page, limit: PAGE_SIZE },
      });
    } else if (category && category !== "All") {
      res = await API.get(`/recipes/category/${encodeURIComponent(category)}`, {
        params: { page, limit: PAGE_SIZE },
      });
    } else {
      res = await API.get("/recipes", { params: { page, limit: PAGE_SIZE } });
    }

    const list = Array.isArray(res.data) ? res.data : [];
    if (list.length > 0) {
      setRecipes((prev) => mergeUniqueRecipes(prev, list));
      const existingCache = await getCachedRecipes();
      await saveCachedRecipes(mergeUniqueRecipes(existingCache?.data || [], list));
    }

    return {
      data: list,
      pagination: res.pagination || {
        page,
        limit: PAGE_SIZE,
        hasMore: list.length >= PAGE_SIZE,
      },
    };
  }, []);

  const getRecipeById = useCallback(
    async (recipeId) => {
      if (!recipeId) return null;

      // 1. Check in-memory state first (covers AI recipes & fallback too)
      const inMemory = recipes.find((r) => getId(r) === recipeId);

      // 2. Check cached detail
      const cachedDetail = await getCachedRecipeDetail(recipeId);
      const bestLocal = cachedDetail?.data || inMemory || FALLBACK_RECIPES.find((r) => getId(r) === recipeId);

      // 3. If it's a fallback or local AI recipe, return immediately
      if (String(recipeId).startsWith("fallback-") || String(recipeId).startsWith("ai-local-")) {
        return bestLocal || null;
      }

      // 4. Try fresh fetch from API, fall back to cached/in-memory
      try {
        const res = await API.get(`/recipes/${recipeId}`);
        if (res.data) {
          await saveCachedRecipeDetail(recipeId, res.data);
          return res.data;
        }
      } catch {
        // Offline or error -> return cached/in-memory seamlessly
      }

      return bestLocal || null;
    },
    [recipes]
  );

  const addAIRecipe = useCallback(async (recipe) => {
    if (!recipe) return null;
    const enriched = {
      ...recipe,
      _id: recipe._id || recipe.id || `ai-local-${Date.now()}`,
      id: recipe.id || recipe._id || `ai-local-${Date.now()}`,
      isAI: true,
      createdAt: recipe.createdAt || new Date().toISOString(),
    };

    const existingAI = await getAIRecipesCache();
    const updatedAI = mergeUniqueRecipes([enriched], existingAI).slice(0, 20);
    await saveAIRecipesCache(updatedAI);
    await saveCachedRecipeDetail(getId(enriched), enriched);

    setAiRecipes(updatedAI);
    setRecipes((prev) => mergeUniqueRecipes([enriched], prev));
    return enriched;
  }, []);

  const recordView = useCallback(async (recipe) => {
    if (!recipe || !getId(recipe)) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((item) => getId(item) !== getId(recipe));
      const updated = [recipe, ...filtered].slice(0, 12);
      saveRecentlyViewed(updated);
      return updated;
    });
  }, []);

  const incrementCooked = useCallback(async () => {
    setCookedCount((prev) => {
      const next = prev + 1;
      saveCookedCount(next);
      return next;
    });
  }, []);

  const clearCaches = useCallback(async () => {
    await clearRecipeCaches();
    setRecentlyViewed([]);
    await hydrateFromCacheAndFetch(true);
  }, [hydrateFromCacheAndFetch]);

  return (
    <RecipesContext.Provider
      value={{
        recipes,
        popularRecipes,
        aiRecipes,
        recentlyViewed,
        cookedCount,
        loading,
        refreshing,
        loadingMore,
        hasMore,
        isOfflineMode,
        lastSyncedAt,
        refreshRecipes,
        loadMoreRecipes,
        queryServerRecipes,
        getRecipeById,
        addAIRecipe,
        recordView,
        incrementCooked,
        clearCaches,
      }}
    >
      {children}
    </RecipesContext.Provider>
  );
}
