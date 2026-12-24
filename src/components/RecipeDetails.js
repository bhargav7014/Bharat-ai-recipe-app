import React, { useEffect, useState, useContext, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Share,
  Modal,
  StatusBar,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets, SafeAreaView } from "react-native-safe-area-context";
import { FavoritesContext } from "../context/FavoritesContext";
import { RecipesContext } from "../context/RecipesContext";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";
import { getRecipeImage } from "../utils/recipeImages";
import { StateView } from "./StateView";

export default function RecipeDetails({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === "android" ? 16 : 10);
  const { recipeId, recipe: initialRecipe } = route.params || {};

  const { getRecipeById, recordView, incrementCooked } = useContext(RecipesContext);
  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [servings, setServings] = useState(2);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [cookingModeVisible, setCookingModeVisible] = useState(false);
  const [completedSteps, setCompletedSteps] = useState({});
  const [checkedIngredients, setCheckedIngredients] = useState({});

  // Cooking Mode Step Timer
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  const scrollY = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(1)).current;

  const isFavorite = favorites.includes(recipeId);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (initialRecipe) {
        setRecipe(initialRecipe);
        setLoading(false);
        recordView(initialRecipe);
      } else {
        setLoading(true);
      }
      const data = await getRecipeById(recipeId);
      if (mounted) {
        if (data) {
          setRecipe(data);
          recordView(data);
        }
        setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [recipeId, getRecipeById, recordView]);

  // Countdown timer effect
  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) {
      if (timerRunning && timerSeconds === 0) {
        setTimerRunning(false);
        showSuccess("⏰ Timer finished! Ready for the next step.");
      }
      return;
    }
    const interval = setInterval(() => {
      setTimerSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds]);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleToggleFavorite = () => {
    Animated.sequence([
      Animated.timing(heartScale, { toValue: 1.35, duration: 110, useNativeDriver: true }),
      Animated.spring(heartScale, { toValue: 1, friction: 4, useNativeDriver: true }),
    ]).start();
    toggleFavorite(recipe._id || recipe.id);
  };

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
        message: `Check out ${recipe.name} on AI Recipe!\n\nCuisine: ${recipe.cuisine || "Indian"}\nTime: ${recipe.time || "30 mins"}\n\nIngredients:\n${ingredientsText}\n\nInstructions:\n${stepsText}`,
      });
    } catch (error) {
      showError(error, "Could not share recipe");
    }
  };

  const toggleIngredient = (index) => {
    setCheckedIngredients((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const toggleStepCompleted = (index) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const scaleQuantity = (qtyStr, factor) => {
    if (qtyStr === null || qtyStr === undefined || qtyStr === "") return "";
    const str = String(qtyStr);
    if (factor === 1) return str;
    const match = str.match(/^(\d+(?:\.\d+)?|\d+\/\d+)\s*(.*)$/);
    if (!match) return str;

    const numPart = match[1];
    const unitPart = match[2];
    let val = 0;
    if (numPart.includes("/")) {
      const [n, d] = numPart.split("/").map(Number);
      val = n / (d || 1);
    } else {
      val = parseFloat(numPart);
    }
    if (isNaN(val)) return str;
    const scaled = val * factor;
    const displayNum = Number.isInteger(scaled) ? scaled : scaled.toFixed(1).replace(/\.0$/, "");
    return `${displayNum} ${unitPart}`.trim();
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <StateView
          mode="loading"
          title="Preparing recipe..."
          message="Loading ingredients and cooking steps."
        />
      </View>
    );
  }

  if (!recipe) {
    return (
      <View style={styles.centerContainer}>
        <StateView
          mode="error"
          title="Recipe not found"
          message="This recipe may have been removed or isn't cached offline."
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }

  const imageUrl = getRecipeImage(recipe);
  const baseServings = 2;
  const factor = servings / baseServings;
  const totalSteps = recipe.steps?.length || 0;
  const isAI = recipe.isAI || recipe.is_ai;
  const checkedCount = Object.values(checkedIngredients).filter(Boolean).length;
  const totalIngredients = recipe.ingredients?.length || 0;

  const imageTranslateY = scrollY.interpolate({
    inputRange: [-120, 0, 260],
    outputRange: [-40, 0, 90],
    extrapolate: "clamp",
  });

  const imageScale = scrollY.interpolate({
    inputRange: [-120, 0],
    outputRange: [1.22, 1],
    extrapolate: "clamp",
  });

  return (
    <View style={styles.mainContainer}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <Animated.ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        contentContainerStyle={{ paddingBottom: 160 + bottomInset }}
      >
        {/* Parallax Top Food Image */}
        <View style={styles.imageWrapper}>
          <Animated.Image
            source={{ uri: imageUrl }}
            style={[
              styles.heroImage,
              { transform: [{ translateY: imageTranslateY }, { scale: imageScale }] },
            ]}
            resizeMode="cover"
          />
          <View style={styles.imageOverlay} />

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
                onPress={handleToggleFavorite}
                accessibilityLabel={isFavorite ? "Remove favorite" : "Add to favorites"}
              >
                <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                  <Ionicons
                    name={isFavorite ? "heart" : "heart-outline"}
                    size={22}
                    color={isFavorite ? theme.colors.heart : theme.colors.text.primary}
                  />
                </Animated.View>
              </TouchableOpacity>
            </View>
          </SafeAreaView>

          {isAI && (
            <View style={styles.floatingAIBadge}>
              <Text style={styles.floatingAIText}>✨ AI Generated Recipe</Text>
            </View>
          )}
        </View>

        {/* Content Sheet */}
        <View style={styles.sheetContainer}>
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
                {recipe.calories ? `${recipe.calories} kcal` : recipe.diet === "veg" ? "Pure Veg" : "Indian"}
              </Text>
              <Text style={styles.metaCardLabel}>{recipe.calories ? "Calories" : "Diet"}</Text>
            </View>
          </View>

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
                {checkedCount}/{totalIngredients} ready • Tap to check off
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

          {/* Interactive Ingredient Checklist */}
          <View style={styles.ingredientsList}>
            {(recipe.ingredients || []).map((item, index) => {
              const scaledQty = scaleQuantity(item.quantity, factor);
              const isChecked = !!checkedIngredients[index];
              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.ingredientRow, isChecked && styles.ingredientRowChecked]}
                  onPress={() => toggleIngredient(index)}
                  activeOpacity={0.75}
                >
                  <View style={[styles.checkBox, isChecked && styles.checkBoxChecked]}>
                    {isChecked && <Ionicons name="checkmark" size={13} color="#FFFFFF" />}
                  </View>
                  <Text style={[styles.ingredientQty, isChecked && styles.checkedText]}>
                    {scaledQty ? `${scaledQty} — ` : ""}
                  </Text>
                  <Text style={[styles.ingredientName, isChecked && styles.checkedText]}>
                    {item.name}
                  </Text>
                </TouchableOpacity>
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
              accessibilityRole="button"
              accessibilityLabel="Start guided cooking mode"
              onPress={() => {
                setActiveStepIndex(0);
                setTimerRunning(false);
                setTimerSeconds(0);
                setCookingModeVisible(true);
              }}
            >
              <Ionicons name="play" size={14} color="#FFFFFF" />
              <Text style={styles.cookModeText}>Guided Mode</Text>
            </TouchableOpacity>
          </View>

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
      </Animated.ScrollView>

      {/* Floating Bottom Dock */}
      <View style={[styles.bottomDock, { paddingBottom: bottomInset }]}>
        <TouchableOpacity
          style={styles.primaryCookButton}
          onPress={() => {
            setActiveStepIndex(0);
            setTimerRunning(false);
            setTimerSeconds(0);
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

        <View style={styles.navBarRow}>
          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Home" })}
          >
            <Ionicons name="home-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Explore" })}
          >
            <Ionicons name="search-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Explore</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "AI Recipe" })}
          >
            <Ionicons name="sparkles-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>AI Kitchen</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navTabItem}
            onPress={() => navigation.navigate("Main", { screen: "Favorites" })}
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
          >
            <Ionicons name="person-outline" size={21} color={theme.colors.text.muted} />
            <Text style={styles.navTabLabel}>Profile</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Guided Step-by-Step Cooking Modal with Built-in Timer */}
      <Modal
        visible={cookingModeVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setCookingModeVisible(false)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                setTimerRunning(false);
                setCookingModeVisible(false);
              }}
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

          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${((activeStepIndex + 1) / Math.max(totalSteps, 1)) * 100}%` },
              ]}
            />
          </View>

          <View style={styles.modalContent}>
            <View style={styles.modalStepCircle}>
              <Text style={styles.modalStepNum}>
                {activeStepIndex < 9 ? `0${activeStepIndex + 1}` : activeStepIndex + 1}
              </Text>
            </View>

            <Text style={styles.modalStepText}>
              {recipe.steps ? recipe.steps[activeStepIndex] : ""}
            </Text>

            {/* Built-in Step Timer */}
            <View style={styles.timerCard}>
              <View style={styles.timerTop}>
                <Ionicons name="timer-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.timerLabel}>Step Timer</Text>
                <Text style={styles.timerReadout}>{formatTimer(timerSeconds)}</Text>
              </View>

              <View style={styles.timerControls}>
                {[
                  { label: "+2m", secs: 120 },
                  { label: "+5m", secs: 300 },
                  { label: "+10m", secs: 600 },
                ].map((preset) => (
                  <TouchableOpacity
                    key={preset.label}
                    style={styles.presetBtn}
                    onPress={() => setTimerSeconds((s) => s + preset.secs)}
                  >
                    <Text style={styles.presetBtnText}>{preset.label}</Text>
                  </TouchableOpacity>
                ))}

                <TouchableOpacity
                  style={[
                    styles.timerPlayBtn,
                    timerRunning && { backgroundColor: theme.colors.accentDark },
                  ]}
                  onPress={() => {
                    if (timerSeconds === 0) setTimerSeconds(180);
                    setTimerRunning((r) => !r);
                  }}
                >
                  <Ionicons
                    name={timerRunning ? "pause" : "play"}
                    size={16}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>

                {timerSeconds > 0 && (
                  <TouchableOpacity
                    style={styles.presetBtn}
                    onPress={() => {
                      setTimerRunning(false);
                      setTimerSeconds(0);
                    }}
                  >
                    <Ionicons name="refresh" size={15} color={theme.colors.text.secondary} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.navBtn, activeStepIndex === 0 && styles.navBtnDisabled]}
              disabled={activeStepIndex === 0}
              onPress={() => setActiveStepIndex((i) => Math.max(0, i - 1))}
            >
              <Ionicons
                name="arrow-back"
                size={20}
                color={activeStepIndex === 0 ? theme.colors.text.light : theme.colors.text.primary}
              />
              <Text
                style={[
                  styles.navBtnText,
                  activeStepIndex === 0 && { color: theme.colors.text.light },
                ]}
              >
                Previous
              </Text>
            </TouchableOpacity>

            {activeStepIndex < totalSteps - 1 ? (
              <TouchableOpacity
                style={styles.nextBtn}
                onPress={() => {
                  toggleStepCompleted(activeStepIndex);
                  setActiveStepIndex((i) => i + 1);
                }}
              >
                <Text style={styles.nextBtnText}>Next Step</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.nextBtn, { backgroundColor: theme.colors.secondary }]}
                onPress={() => {
                  toggleStepCompleted(activeStepIndex);
                  setTimerRunning(false);
                  incrementCooked();
                  setCookingModeVisible(false);
                  showSuccess("Dish complete! Bon appétit! 🎉");
                }}
              >
                <Text style={styles.nextBtnText}>Finish Cooking</Text>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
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
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    color: theme.colors.text.secondary,
    fontSize: theme.typography.fontSizes.md,
  },
  notFoundText: {
    marginTop: 12,
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  backBtnPill: {
    marginTop: 18,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.full,
  },
  backBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  imageWrapper: {
    height: 330,
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#1F211E",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  topBar: {
    position: "absolute",
    top: Platform.OS === "android" ? 28 : 0,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rightTopButtons: {
    flexDirection: "row",
    alignItems: "center",
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(255,255,255,0.92)",
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.card,
  },
  floatingAIBadge: {
    position: "absolute",
    bottom: 42,
    left: 20,
    backgroundColor: theme.colors.ai,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  floatingAIText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  sheetContainer: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -28,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  recipeTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: theme.colors.text.primary,
    letterSpacing: -0.4,
  },
  cuisineSubtitle: {
    fontSize: 14,
    color: theme.colors.secondary,
    fontWeight: "600",
    marginTop: 4,
  },
  metaCardsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  metaCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  metaCardValue: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.text.primary,
    marginTop: 5,
    textAlign: "center",
  },
  metaCardLabel: {
    fontSize: 11,
    color: theme.colors.text.muted,
    marginTop: 2,
  },
  descriptionBox: {
    marginTop: 18,
    backgroundColor: theme.colors.surfaceMuted,
    padding: 14,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.text.secondary,
  },
  servingsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 12,
  },
  sectionHeading: {
    fontSize: 19,
    fontWeight: "800",
    color: theme.colors.text.primary,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: theme.colors.text.muted,
    marginTop: 2,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  stepperBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  stepperDisabled: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  servingsNumber: {
    paddingHorizontal: 10,
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  ingredientsList: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  ingredientRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: theme.borderRadius.md,
  },
  ingredientRowChecked: {
    backgroundColor: theme.colors.secondaryLight,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    marginRight: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxChecked: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.secondary,
  },
  ingredientQty: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.primaryDark,
  },
  ingredientName: {
    fontSize: 14,
    color: theme.colors.text.primary,
    flex: 1,
  },
  checkedText: {
    textDecorationLine: "line-through",
    color: theme.colors.text.muted,
  },
  stepsHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 26,
    marginBottom: 14,
  },
  cookModePill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primary,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.full,
    gap: 5,
  },
  cookModeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  stepsList: {
    gap: 12,
  },
  stepItem: {
    flexDirection: "row",
    backgroundColor: theme.colors.card,
    padding: 14,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: "flex-start",
  },
  stepItemDone: {
    backgroundColor: theme.colors.secondaryLight,
    borderColor: theme.colors.secondaryMuted,
  },
  stepNumberBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  stepNumberBadgeDone: {
    backgroundColor: theme.colors.secondary,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  stepTextContainer: {
    flex: 1,
  },
  stepText: {
    fontSize: theme.typography.fontSizes.md,
    lineHeight: Math.round(theme.typography.fontSizes.md * 1.65),
    color: theme.colors.text.primary,
  },
  stepTextDone: {
    color: theme.colors.text.muted,
    textDecorationLine: "line-through",
  },
  tagsContainer: {
    marginTop: 24,
  },
  tagsHeading: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text.primary,
    marginBottom: 8,
  },
  tagsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagBadge: {
    backgroundColor: theme.colors.tag,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
  },
  tagText: {
    fontSize: 12,
    color: theme.colors.primaryDark,
    fontWeight: "600",
  },
  bottomDock: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 10,
    paddingHorizontal: 16,
    ...theme.shadows.floating,
  },
  primaryCookButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: theme.borderRadius.full,
  },
  cookBtnLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  cookIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  primaryCookButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  stepBadgePill: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  stepBadgePillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  navBarRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 10,
  },
  navTabItem: {
    alignItems: "center",
  },
  navTabLabel: {
    fontSize: 10,
    color: theme.colors.text.muted,
    marginTop: 2,
    fontWeight: "600",
  },
  modalSafe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalCloseBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.card,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalTitleContainer: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 10,
  },
  modalRecipeName: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.text.primary,
  },
  modalStepProgress: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.primary,
    marginTop: 2,
    letterSpacing: 0.8,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: theme.colors.border,
    marginHorizontal: 20,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },
  modalContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  modalStepCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: theme.colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  modalStepNum: {
    fontSize: 24,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  modalStepText: {
    fontSize: 20,
    lineHeight: 30,
    fontWeight: "600",
    color: theme.colors.text.primary,
    textAlign: "center",
  },
  timerCard: {
    marginTop: 28,
    width: "100%",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  timerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  timerLabel: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  timerReadout: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.primary,
  },
  timerControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  presetBtn: {
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  presetBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  timerPlayBtn: {
    marginLeft: "auto",
    backgroundColor: theme.colors.primary,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  modalFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  navBtnDisabled: {
    opacity: 0.5,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  nextBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.full,
    gap: 8,
    ...theme.shadows.card,
  },
  nextBtnText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
});
