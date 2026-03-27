import React, { useContext, useEffect, useState } from "react";
import { View, Text, FlatList, ActivityIndicator } from "react-native";
import RecipeCard from "../components/RecipeCard";
import { FavoritesContext } from "../context/FavoritesContext";
import { API } from "../api/api";
import { theme } from "../theme/theme";
import { showError } from "../utils/errorHandler";

export default function Favorites({ navigation }) {
  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRecipes = async () => {
    try {
      const res = await API.get("/recipes");
      setRecipes(res.data);
    } catch (err) {
      showError(err, "Failed to load recipes");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  // Filter only favorite recipes
  const favoriteRecipes = recipes.filter((item) =>
    favorites.includes(item._id)
  );

  if (loading) {
    return <ActivityIndicator size="large" color={theme.colors.primary} />;
  }

  return (
    <View style={{ flex: 1, padding: theme.spacing.md, backgroundColor: theme.colors.background }}>
      <Text style={{ fontSize: theme.typography.fontSizes.xl, fontWeight: theme.typography.fontWeights.bold, marginBottom: 10, color: theme.colors.text.primary }}>
        Your Favorites
      </Text>

      <FlatList
        data={favoriteRecipes}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <RecipeCard
            item={item}
            isFavorite={favorites.includes(item._id)}
            onToggleFavorite={() => toggleFavorite(item._id)}
            onPress={() => navigation.navigate("RecipeDetails", { recipeId: item._id })}
          />
        )}
      />
    </View>
  );
}
