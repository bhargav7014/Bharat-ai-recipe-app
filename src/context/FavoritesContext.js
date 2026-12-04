import React, { createContext, useState, useEffect, useCallback } from "react";
import { getUserSession, getFavorites, saveFavorites } from "../storage/storage";

export const FavoritesContext = createContext();

export default function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState([]);

  const loadFavorites = useCallback(async () => {
    const user = await getUserSession();
    const userId = user?.userId || user?.profile?.userId || user?._id || "guest";
    const saved = await getFavorites(userId);
    setFavorites(Array.isArray(saved) ? saved : []);
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const toggleFavorite = useCallback(async (recipeId) => {
    if (!recipeId) return false;
    const user = await getUserSession();
    const userId = user?.userId || user?.profile?.userId || user?._id || "guest";

    let added = false;
    setFavorites((prev) => {
      let updated;
      if (prev.includes(recipeId)) {
        updated = prev.filter((id) => id !== recipeId);
        added = false;
      } else {
        updated = [...prev, recipeId];
        added = true;
      }
      saveFavorites(userId, updated);
      return updated;
    });
    return added;
  }, []);

  const addFavorite = useCallback(async (recipeId) => {
    if (!recipeId) return;
    const user = await getUserSession();
    const userId = user?.userId || user?.profile?.userId || user?._id || "guest";

    setFavorites((prev) => {
      if (prev.includes(recipeId)) return prev;
      const updated = [...prev, recipeId];
      saveFavorites(userId, updated);
      return updated;
    });
  }, []);

  return (
    <FavoritesContext.Provider
      value={{ favorites, toggleFavorite, addFavorite, reloadFavorites: loadFavorites }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}
