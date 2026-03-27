import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Platform,
  SafeAreaView // 👈 IMPORTED SAFEVIEW
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { StatusBar } from "react-native";
import { theme } from "../theme/theme";
import { showError } from "../utils/errorHandler";

export default function RecipeDetails({ route }) {
  const { recipeId } = route.params;
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchRecipe = async () => {
    try {
      const res = await API.get(`/recipes/${recipeId}`);
      setRecipe(res.data);
      setLoading(false);
    } catch (err) {
      setLoading(false);
      showError(err, "Failed to load recipe details");
    }
  };

  useEffect(() => {
    fetchRecipe();
  }, []);

  if (loading) {
    return (
      // Apply SafeAreaView to the loading state too
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!recipe) {
    return (
      // Apply SafeAreaView to the "No recipe found" state
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.center}>
          <Text style={{ color: theme.colors.text.primary, fontSize: theme.typography.fontSizes.md }}>No recipe found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    // 👈 WRAP THE MAIN CONTENT IN SAFEVIEW
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.container}>
        {/* --- Header Section --- */}
        <View style={styles.header}>
          <Text style={styles.name}>{recipe.name}</Text>
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={16} color={theme.colors.text.secondary} />
            <Text style={styles.subTitle}>{recipe.region}</Text>
            <Text style={styles.separator}>•</Text>
            <Ionicons name="restaurant-outline" size={16} color={theme.colors.text.secondary} />
            <Text style={styles.subTitle}>{recipe.cuisine}</Text>
            <Text style={styles.separator}>•</Text>
            <Ionicons name="time-outline" size={16} color={theme.colors.text.secondary} />
            <Text style={styles.subTitle}>{recipe.time}</Text>
          </View>
        </View>

        {/* --- Ingredients Section --- */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Ingredients</Text>
          {recipe.ingredients.map((i, index) => (
            <View key={index} style={styles.listItem}>
              <Ionicons name="ellipse" size={5} color={theme.colors.primary} style={styles.bullet} />
              <Text style={styles.ingredientText}>
                **{i.name}** — {i.quantity}
              </Text>
            </View>
          ))}
        </View>

        {/* --- Steps Section --- */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Preparation Steps</Text>
          {recipe.steps.map((s, index) => (
            <View key={index} style={styles.stepItem}>
              <View style={styles.stepNumberContainer}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.stepText}>{s}</Text>
            </View>
          ))}
        </View>

        {/* --- Tags Section --- */}
        <View style={[styles.sectionCard, { borderBottomWidth: 0, marginBottom: 40 }]}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <View style={styles.tagContainer}>
            {recipe.tags.map((tag, index) => (
              <Text key={index} style={styles.tagBadge}>
                {tag}
              </Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// --- UPDATED STYLES ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.lg,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingVertical: theme.spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  name: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
    lineHeight: 38,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  subTitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginLeft: theme.spacing.xs,
    marginRight: theme.spacing.sm,
  },
  separator: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    marginHorizontal: theme.spacing.sm,
  },
  sectionCard: {
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginBottom: theme.spacing.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.secondary,
    paddingLeft: 10,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  bullet: {
    marginRight: 10,
    marginTop: 7,
  },
  ingredientText: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    flexShrink: 1,
  },
  stepItem: {
    flexDirection: 'row',
    marginBottom: theme.spacing.md,
  },
  stepNumberContainer: {
    width: 24,
    height: 24,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: theme.spacing.md,
  },
  stepNumber: {
    color: theme.colors.card,
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: theme.typography.fontSizes.sm,
  },
  stepText: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 1 : 0,
  },
  tagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
  },
  tagBadge: {
    backgroundColor: theme.colors.tag,
    color: theme.colors.primary,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: theme.borderRadius.lg,
    marginRight: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.medium,
  }
});