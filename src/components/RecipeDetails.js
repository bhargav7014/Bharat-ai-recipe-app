import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Platform,
  Image,
  TouchableOpacity,
  Share,
  Modal,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets, SafeAreaView } from "react-native-safe-area-context";
import { API } from "../api/api";
import { FavoritesContext } from "../context/FavoritesContext";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";
import { getRecipeImage } from "../utils/recipeImages";

export default function RecipeDetails({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 10);
  const { recipeId } = route.params;
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [servings, setServings] = useState(2);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [cookingModeVisible, setCookingModeVisible] = useState(false);
  const [completedSteps, setCompletedSteps] = useState({});

  const { favorites, toggleFavorite } = useContext(FavoritesContext);
  const isFavorite = favorites.includes(recipeId);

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
  }, [recipeId]);

  const handleShare = async () => {
    if (!recipe) return;
    try {
      const ingredientsText = (recipe.ingredients || [])
        .map((i) => `• ${i.quantity || ""} ${i.name || ""}`.trim())
        .join("\n");
      const stepsText = (recipe.steps || [])
        .map((s, idx) => `${idx + 1}. ${s}`)
        .join("\n");

      await Share.share({
        title: recipe.name,
        message: `Check out this delicious recipe for ${recipe.name} on CookMitra AI!\n\nCuisine: ${recipe.cuisine || "Indian"}\nTime: ${recipe.time || "30 mins"}\n\nIngredients:\n${ingredientsText}\n\nInstructions:\n${stepsText}`,
      });
    } catch (error) {
      showError(error, "Could not share recipe");
    }
  };

  const toggleStepCompleted = (index) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  // Helper to scale ingredient quantities with servings
  const scaleQuantity = (qtyStr, factor) => {
    if (!qtyStr) return "";
    if (factor === 1) return qtyStr;

    // Check for leading numbers or fractions like 1, 2, 1/2, 1.5
    const match = qtyStr.match(/^(\d+(?:\.\d+)?|\d+\/\d+)\s*(.*)$/);
    if (!match) return qtyStr;

    const numPart = match[1];
    const unitPart = match[2];

    let val = 0;
    if (numPart.includes("/")) {
      const [n, d] = numPart.split("/").map(Number);
      val = n / (d || 1);
    } else {
      val = parseFloat(numPart);
    }

    if (isNaN(val)) return qtyStr;
    const scaled = (val * factor);
    const displayNum = Number.isInteger(scaled) ? scaled : scaled.toFixed(1).replace(/\.0$/, "");
    return `${displayNum} ${unitPart}`.trim();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Preparing recipe...</Text>
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="restaurant-outline" size={48} color={theme.colors.text.muted} />
        <Text style={styles.notFoundText}>Recipe not found</Text>
        <TouchableOpacity style={styles.backBtnPill} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const imageUrl = getRecipeImage(recipe);
  const baseServings = 2;
  const factor = servings / baseServings;
  const totalSteps = recipe.steps?.length || 0;
  const isAI = recipe.isAI || recipe.is_ai;

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 + bottomInset }}
      >
        {/* Immersive Top Food Image */}
        <View style={styles.imageWrapper}>
          <Image source={{ uri: imageUrl }} style={styles.heroImage} resizeMode="cover" />
          <View style={styles.imageOverlay} />

          {/* Top Bar Floating Buttons */}
          <SafeAreaView style={styles.topBar}>
            <TouchableOpacity
              style={styles.circleBtn}
              onPress={() => navigation.goBack()}
              accessibilityLabel="Go back"
            >
              <Ionicons name="arrow-back" size={22} color={theme.colors.text.primary} />
            </TouchableOpacity>

            <View style={styles.rightTopButtons}>
              <TouchableOpacity
                style={styles.circleBtn}
                onPress={handleShare}
                accessibilityLabel="Share recipe"
              >
                <Ionicons name="share-social-outline" size={20} color={theme.colors.text.primary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.circleBtn, { marginLeft: 10 }]}
                onPress={() => toggleFavorite(recipe._id || recipe.id)}
                accessibilityLabel={isFavorite ? "Remove favorite" : "Add to favorites"}
              >
                <Ionicons
                  name={isFavorite ? "heart" : "heart-outline"}
                  size={22}
                  color={isFavorite ? theme.colors.heart : theme.colors.text.primary}
                />
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          {/* AI Badge on Image if applicable */}
          {isAI && (
            <View style={styles.floatingAIBadge}>
              <Text style={styles.floatingAIText}>✨ AI Generated Recipe</Text>
            </View>
          )}
        </View>

        {/* Content Sheet */}
        <View style={styles.sheetContainer}>
          {/* Title & Origin */}
          <Text style={styles.recipeTitle}>{recipe.name}</Text>

          <Text style={styles.cuisineSubtitle}>
            {recipe.cuisine || "Indian"}
            {recipe.region ? ` • ${recipe.region}` : ""}
          </Text>

          {/* Key Metadata Cards */}
          <View style={styles.metaCardsRow}>
            <View style={styles.metaCard}>
              <Ionicons name="time-outline" size={20} color={theme.colors.primary} />
              <Text style={styles.metaCardValue}>{recipe.time || "30 mins"}</Text>
              <Text style={styles.metaCardLabel}>Cook Time</Text>
            </View>

            <View style={styles.metaCard}>
              <Ionicons name="flame-outline" size={20} color={theme.colors.accentDark} />
              <Text style={styles.metaCardValue}>{recipe.difficulty || "Medium"}</Text>
              <Text style={styles.metaCardLabel}>Difficulty</Text>
            </View>

            <View style={styles.metaCard}>
              <Ionicons name="leaf-outline" size={20} color={theme.colors.secondary} />
              <Text style={styles.metaCardValue}>
                {recipe.tags?.includes("veg") || recipe.diet === "veg" ? "Pure Veg" : "Indian"}
              </Text>
              <Text style={styles.metaCardLabel}>Diet</Text>
            </View>
          </View>

          {/* Description if present */}
          {recipe.description ? (
            <View style={styles.descriptionBox}>
              <Text style={styles.descriptionText}>{recipe.description}</Text>
            </View>
          ) : null}

          {/* Servings Control Row */}
          <View style={styles.servingsHeaderRow}>
            <View>
              <Text style={styles.sectionHeading}>Ingredients</Text>
              <Text style={styles.sectionSubtitle}>
                {recipe.ingredients?.length || 0} items needed
              </Text>
            </View>

            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={[styles.stepperBtn, servings <= 1 && styles.stepperDisabled]}
                onPress={() => setServings((s) => Math.max(1, s - 1))}
                disabled={servings <= 1}
              >
                <Ionicons
                  name="remove"
                  size={16}
                  color={servings <= 1 ? theme.colors.text.light : theme.colors.primary}
                />
              </TouchableOpacity>

              <Text style={styles.servingsNumber}>{servings} servings</Text>

              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => setServings((s) => s + 1)}
              >
                <Ionicons name="add" size={16} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Ingredients Clean List */}
          <View style={styles.ingredientsList}>
            {(recipe.ingredients || []).map((item, index) => {
              const scaledQty = scaleQuantity(item.quantity, factor);
              return (
                <View key={index} style={styles.ingredientRow}>
                  <View style={styles.bulletDot} />
                  <Text style={styles.ingredientQty}>
                    {scaledQty ? `${scaledQty} — ` : ""}
                  </Text>
                  <Text style={styles.ingredientName}>{item.name}</Text>
                </View>
              );
            })}
          </View>

          {/* Step-by-Step Cooking Instructions */}
          <View style={styles.stepsHeaderRow}>
            <View>
              <Text style={styles.sectionHeading}>Cooking Steps</Text>
              <Text style={styles.sectionSubtitle}>
                {totalSteps} steps to perfection
              </Text>
            </View>

            <TouchableOpacity
              style={styles.cookModePill}
              onPress={() => {
                setActiveStepIndex(0);
                setCookingModeVisible(true);
              }}
            >
              <Ionicons name="play" size={14} color="#FFFFFF" />
              <Text style={styles.cookModeText}>Guided Mode</Text>
            </TouchableOpacity>
          </View>

          {/* Numbered Steps List */}
          <View style={styles.stepsList}>
            {(recipe.steps || []).map((step, index) => {
              const isDone = !!completedSteps[index];
              const stepNum = index < 9 ? `0${index + 1}` : `${index + 1}`;
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.stepItem, isDone && styles.stepItemDone]}
                  onPress={() => toggleStepCompleted(index)}
                  activeOpacity={0.8}
                >
                  <View style={[styles.stepNumberBadge, isDone && styles.stepNumberBadgeDone]}>
                    {isDone ? (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.stepNumberText}>{stepNum}</Text>
                    )}
                  </View>

                  <View style={styles.stepTextContainer}>
                    <Text style={[styles.stepText, isDone && styles.stepTextDone]}>
                      {step}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Tags */}
          {recipe.tags && recipe.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              <Text style={styles.tagsHeading}>Tags</Text>
              <View style={styles.tagsRow}>
                {recipe.tags.map((tag, idx) => (
                  <View key={idx} style={styles.tagBadge}>
                    <Text style={styles.tagText}>#{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Floating Bottom Dock: Action Bar + Navigation Bar */}
      <View style={[styles.bottomDock, { paddingBottom: bottomInset }]}>
        {/* Step-by-Step Cooking CTA */}
        <TouchableOpacity
          style={styles.primaryCookButton}
          onPress={() => {
            setActiveStepIndex(0);
            setCookingModeVisible(true);
          }}
          activeOpacity={0.85}
          accessibilityLabel="Start Cooking Step-by-Step"
          accessibilityRole="button"
        >
          <View style={styles.cookBtnLeft}>
            <View style={styles.cookIconCircle}>
              <Ionicons name="restaurant" size={17} color="#FFFFFF" />
            </View>
            <Text style={styles.primaryCookButtonText}>Start Cooking Step-by-Step</Text>
          </View>
          {recipe?.steps?.length > 0 && (
            <View style={styles.stepBadgePill}>
              <Text style={styles.stepBadgePillText}>{recipe.steps.length} Steps</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Global Bottom Navigation Bar */}
        <View style={styles.navBarRow}>
          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Home" })}
            activeOpacity={0.7}
            accessibilityLabel="Home screen"
            accessibilityRole="tab"
          >
            <Ionicons name="home-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Explore" })}
            activeOpacity={0.7}
            accessibilityLabel="Explore screen"
            accessibilityRole="tab"
          >
            <Ionicons name="search-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Explore</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "AI Recipe" })}
            activeOpacity={0.7}
            accessibilityLabel="AI Kitchen"
            accessibilityRole="tab"
          >
            <Ionicons name="sparkles-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>AI Kitchen</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Favorites" })}
            activeOpacity={0.7}
            accessibilityLabel="Favorites"
            accessibilityRole="tab"
          >
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={21}
              color={isFavorite ? theme.colors.primary : theme.colors.text.muted}
            />
            <Text
              style={[
                styles.navTabLabel,
                isFavorite && { color: theme.colors.primary, fontWeight: "700" },
              ]}
            >
              Favorites
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Profile" })}
            activeOpacity={0.7}
            accessibilityLabel="Profile"
            accessibilityRole="tab"
          >
            <Ionicons name="person-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Guided Step-by-Step Cooking Modal */}
      <Modal
        visible={cookingModeVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setCookingModeVisible(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setCookingModeVisible(false)}
              style={styles.modalCloseBtn}
            >
              <Ionicons name="close" size={24} color={theme.colors.text.primary} />
            </TouchableOpacity>

            <View style={styles.modalTitleContainer}>
              <Text style={styles.modalRecipeName} numberOfLines={1}>
                {recipe.name}
              </Text>
              <Text style={styles.modalStepProgress}>
                STEP {activeStepIndex + 1} OF {totalSteps}
              </Text>
            </View>

            <View style={{ width: 40 }} />
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${((activeStepIndex + 1) / totalSteps) * 100}%` },
              ]}
            />
          </View>

          {/* Step Big Content */}
          <View style={styles.modalContent}>
            <View style={styles.modalStepCircle}>
              <Text style={styles.modalStepNum}>
                {activeStepIndex < 9 ? `0${activeStepIndex + 1}` : activeStepIndex + 1}
              </Text>
            </View>

            <Text style={styles.modalStepText}>
              {recipe.steps ? recipe.steps[activeStepIndex] : ""}
            </Text>
          </View>

          {/* Modal Bottom Controls */}
          <View style={[styles.modalBottomControls, { paddingBottom: Math.max(bottomInset, 16) }]}>
            <TouchableOpacity
              style={[
                styles.modalNavBtn,
                activeStepIndex === 0 && styles.modalNavBtnDisabled,
              ]}
              onPress={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
              disabled={activeStepIndex === 0}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={activeStepIndex === 0 ? theme.colors.text.light : theme.colors.text.primary}
              />
              <Text
                style={[
                  styles.modalNavBtnText,
                  activeStepIndex === 0 && { color: theme.colors.text.light },
                ]}
              >
                Previous
              </Text>
            </TouchableOpacity>

            {activeStepIndex < totalSteps - 1 ? (
              <TouchableOpacity
                style={styles.modalNextBtn}
                onPress={() => setActiveStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
              >
                <Text style={styles.modalNextBtnText}>Next Step</Text>
                <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.modalNextBtn, { backgroundColor: theme.colors.secondary }]}
                onPress={() => {
                  showSuccess("Great job! Dish completed 🎉");
                  setCookingModeVisible(false);
                }}
              >
                <Text style={styles.modalNextBtnText}>Done Cooking 🎉</Text>
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.background,
    padding: theme.spacing.lg,
  },
  loadingText: {
    marginTop: 12,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.medium,
  },
  notFoundText: {
    marginTop: 12,
    color: theme.colors.text.primary,
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
  },
  backBtnPill: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.full,
  },
  backBtnText: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.bold,
  },
  imageWrapper: {
    width: "100%",
    height: 310,
    position: "relative",
    backgroundColor: "#2B2118",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.22)",
  },
  topBar: {
    position: "absolute",
    top: Platform.OS === "android" ? 30 : 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    zIndex: 10,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.card,
  },
  rightTopButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  floatingAIBadge: {
    position: "absolute",
    bottom: 24,
    left: theme.spacing.md,
    backgroundColor: "rgba(31, 33, 30, 0.8)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  floatingAIText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
  },
  sheetContainer: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: theme.borderRadius.xxl,
    borderTopRightRadius: theme.borderRadius.xxl,
    marginTop: -20,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    ...theme.shadows.floating,
  },
  recipeTitle: {
    fontSize: theme.typography.fontSizes.hero,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  cuisineSubtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.secondary,
    fontWeight: theme.typography.fontWeights.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: theme.spacing.md,
  },
  metaCardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: theme.spacing.lg,
  },
  metaCard: {
    flex: 1,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.lg,
    padding: 12,
    alignItems: "center",
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaCardValue: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginTop: 4,
  },
  metaCardLabel: {
    fontSize: theme.typography.fontSizes.xxs,
    color: theme.colors.text.muted,
    marginTop: 2,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  descriptionBox: {
    backgroundColor: theme.colors.surfaceMuted,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: theme.colors.primary,
    marginBottom: theme.spacing.lg,
  },
  descriptionText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: 22,
    fontStyle: "italic",
  },
  servingsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  sectionHeading: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginTop: 2,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  stepperBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.card,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.subtle,
  },
  stepperDisabled: {
    backgroundColor: theme.colors.surfaceMuted,
    elevation: 0,
  },
  servingsNumber: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    paddingHorizontal: 10,
  },
  ingredientsList: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
    marginRight: 10,
  },
  ingredientQty: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
  ingredientName: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    flex: 1,
  },
  stepsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: theme.spacing.md,
  },
  cookModePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  cookModeText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    marginLeft: 4,
  },
  stepsList: {
    marginBottom: theme.spacing.xl,
  },
  stepItem: {
    flexDirection: "row",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  stepItemDone: {
    backgroundColor: theme.colors.surfaceMuted,
    opacity: 0.75,
  },
  stepNumberBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  stepNumberBadgeDone: {
    backgroundColor: theme.colors.secondary,
  },
  stepNumberText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
  },
  stepTextContainer: {
    flex: 1,
    justifyContent: "center",
  },
  stepText: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
    lineHeight: 22,
  },
  stepTextDone: {
    textDecorationLine: "line-through",
    color: theme.colors.text.muted,
  },
  tagsContainer: {
    marginBottom: theme.spacing.lg,
  },
  tagsHeading: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.secondary,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  tagBadge: {
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    color: theme.colors.primaryDark,
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.medium,
  },
  bottomDock: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.card,
    paddingTop: 8,
    paddingHorizontal: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    ...theme.shadows.floating,
  },
  primaryCookButton: {
    backgroundColor: theme.colors.primary,
    height: 48,
    borderRadius: theme.borderRadius.xl,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    marginBottom: 6,
    ...theme.shadows.subtle,
  },
  cookBtnLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  cookIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  primaryCookButtonText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    letterSpacing: 0.2,
  },
  stepBadgePill: {
    backgroundColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  stepBadgePillText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
  },
  navBarRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: 4,
    paddingBottom: 2,
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceMuted,
  },
  navTabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 3,
    minHeight: 42,
  },
  navTabLabel: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.colors.text.muted,
    marginTop: 2,
    letterSpacing: 0.2,
  },
  modalSafe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  modalCloseBtn: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTitleContainer: {
    alignItems: "center",
    flex: 1,
  },
  modalRecipeName: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  modalStepProgress: {
    fontSize: theme.typography.fontSizes.xxs,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
    letterSpacing: 0.8,
    marginTop: 2,
  },
  progressBarBg: {
    height: 4,
    backgroundColor: theme.colors.border,
    width: "100%",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
  },
  modalContent: {
    flex: 1,
    padding: theme.spacing.xl,
    justifyContent: "center",
    alignItems: "center",
  },
  modalStepCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: theme.spacing.xl,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  modalStepNum: {
    fontSize: theme.typography.fontSizes.hero,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
  },
  modalStepText: {
    fontSize: theme.typography.fontSizes.xl,
    fontWeight: theme.typography.fontWeights.medium,
    color: theme.colors.text.primary,
    textAlign: "center",
    lineHeight: 32,
  },
  modalBottomControls: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: theme.spacing.lg,
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  modalNavBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.surfaceMuted,
  },
  modalNavBtnDisabled: {
    opacity: 0.4,
  },
  modalNavBtnText: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.primary,
    marginLeft: 6,
  },
  modalNextBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: theme.borderRadius.lg,
  },
  modalNextBtnText: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: "#FFFFFF",
  },
});