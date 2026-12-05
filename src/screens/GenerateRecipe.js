import React, { useState, useRef, useEffect, useContext } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  LayoutAnimation,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { RecipesContext } from "../context/RecipesContext";
import { getUserSession, getChatHistory, saveChatHistory } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";
import ChatBubble from "../components/ChatBubble";
import RecipeDetailCard from "../components/RecipeDetailCard";
import AnimatedSegmentedControl from "../components/AnimatedSegmentedControl";

const POPULAR_INGREDIENTS = [
  "Paneer",
  "Potatoes",
  "Tomatoes",
  "Onions",
  "Basmati Rice",
  "Toor Dal",
  "Spinach",
  "Chickpeas",
  "Green Peas",
  "Ginger",
  "Garlic",
  "Coriander",
];

const CUISINES = [
  "Indian",
  "North Indian",
  "South Indian",
  "Bengali",
  "Gujarati",
  "Rajasthani",
  "Indo-Chinese",
  "Italian",
  "Thai",
  "Japanese",
  "Korean",
  "Mediterranean",
  "Mexican",
  "Mughlai",
];
const DIETS = ["Vegetarian", "Vegan", "Jain", "High Protein"];
const TIME_LIMITS = ["15 mins", "30 mins", "45 mins", "60 mins"];

export default function GenerateRecipe({ navigation }) {
  const { addAIRecipe, recipes } = useContext(RecipesContext);
  const [activeTab, setActiveTab] = useState("generator"); // 'generator' | 'chat'
  const [user, setUser] = useState(null);

  // Generator State
  const [selectedIngredients, setSelectedIngredients] = useState(["Paneer", "Tomatoes", "Onions"]);
  const [customIngredient, setCustomIngredient] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("Indian");
  const [selectedDiet, setSelectedDiet] = useState("Vegetarian");
  const [selectedTime, setSelectedTime] = useState("30 mins");
  const [generating, setGenerating] = useState(false);
  const [generatedRecipe, setGeneratedRecipe] = useState(null);

  // Chat State
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  const dot = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const chatListRef = useRef();

  useEffect(() => {
    loadUserAndChat();
  }, []);

  const loadUserAndChat = async () => {
    const u = await getUserSession();
    setUser(u);
    const userId = u?.profile?.userId || u?._id;
    const saved = await getChatHistory(userId);

    setMessages(
      saved.length > 0
        ? saved
        : [
            {
              role: "assistant",
              text: "👋 Namaste! I am your AI Chef Mitra. Tell me what ingredients you have, or ask any cooking question!",
            },
          ]
    );
  };

  // Pulse animation for AI CTA
  const triggerPulse = () => {
    Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 0.96,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(pulseAnim, {
        toValue: 1,
        friction: 4,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Add / remove ingredients
  const toggleIngredient = (name) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (selectedIngredients.includes(name)) {
      setSelectedIngredients((prev) => prev.filter((i) => i !== name));
    } else {
      setSelectedIngredients((prev) => [...prev, name]);
    }
  };

  const addCustomIngredient = () => {
    const val = customIngredient.trim();
    if (!val) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (!selectedIngredients.includes(val)) {
      setSelectedIngredients((prev) => [...prev, val]);
    }
    setCustomIngredient("");
  };

  const buildOfflineChefRecipe = (ingredients, cuisine, diet, timeLimit) => {
    const lowerIngs = ingredients.map((i) => i.toLowerCase().trim());
    const targetCuisine = (cuisine || "Indian").toLowerCase();
    const targetDiet = (diet || "vegetarian").toLowerCase();
    const isJain = targetDiet.includes("jain");

    // Score curated recipes by cuisine, diet, and ingredient match
    let bestMatch = null;
    let bestScore = 0;

    for (const r of recipes || []) {
      const rCuisine = (r.cuisine || "").toLowerCase();
      const rRegion = (r.region || "").toLowerCase();
      const rTags = (r.tags || []).map((t) => t.toLowerCase());
      const ingNames = (r.ingredients || []).map((ing) =>
        (typeof ing === "string" ? ing : ing?.name || "").toLowerCase()
      );

      // Strictly exclude onion/garlic/potato if Jain
      if (
        isJain &&
        ingNames.some((n) => n.includes("onion") || n.includes("garlic") || n.includes("potato"))
      ) {
        continue;
      }

      let score = 0;
      const cuisineMatches =
        targetCuisine === "indian" ||
        rCuisine.includes(targetCuisine) ||
        rRegion.includes(targetCuisine) ||
        rTags.some((t) => t.includes(targetCuisine));

      if (targetCuisine !== "indian" && !cuisineMatches) {
        continue; // Never return Masala Dosa when user asked for Bengali/Gujarati/Mughlai!
      }
      if (cuisineMatches && targetCuisine !== "indian") score += 50;

      const ingMatches = lowerIngs.filter((u) =>
        ingNames.some((n) => n.includes(u) || u.includes(n))
      ).length;
      score += ingMatches * 12;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = r;
      }
    }

    if (bestMatch && (bestScore >= 50 || targetCuisine === "indian")) {
      return {
        ...bestMatch,
        _id: `ai-local-${Date.now()}`,
        id: `ai-local-${Date.now()}`,
        isAI: true,
        cuisine: cuisine || bestMatch.cuisine,
      };
    }

    const filteredIngs = isJain
      ? ingredients.filter(
          (i) => !["onion", "onions", "garlic", "potato", "potatoes"].includes(i.toLowerCase())
        )
      : ingredients;
    const finalIngs = filteredIngs.length > 0 ? filteredIngs : ["Paneer", "Tomatoes"];
    const mainItem = finalIngs[0] || "Vegetables";
    const styleFlavors = {
      bengali: "panch phoron, mustard oil & ginger",
      gujarati: "mustard seeds, curry leaves, sesame & jaggery",
      mughlai: "cashew cream, saffron, cardamom & kewra",
      "south indian": "curry leaves, mustard seeds & fresh coconut",
      "north indian": "cumin, kasuri methi & garam masala",
    };
    const aromatics = styleFlavors[targetCuisine] || "cumin, turmeric & garam masala";

    return {
      _id: `ai-local-${Date.now()}`,
      id: `ai-local-${Date.now()}`,
      name: `${cuisine} Style ${mainItem} Masala`,
      region: cuisine === "Bengali" ? "West Bengal" : cuisine === "Gujarati" ? "Gujarat" : cuisine,
      cuisine: cuisine || "Indian",
      time: timeLimit || "30 mins",
      difficulty: "Easy",
      diet: targetDiet,
      isAI: true,
      description: `An authentic ${diet.toLowerCase()} ${cuisine} dish crafted with ${finalIngs.join(", ")} and tempered with ${aromatics}.`,
      ingredients: [
        ...finalIngs.map((item) => ({ name: item, quantity: "1 cup" })),
        { name: `Aromatics (${aromatics})`, quantity: "1 tbsp" },
        { name: "Cooking oil or ghee", quantity: "2 tbsp" },
      ],
      steps: [
        `Wash, prep, and chop ${finalIngs.join(", ")} evenly.`,
        `Heat 2 tbsp oil or ghee in a kadai and temper with ${aromatics} until fragrant.`,
        `Add ${finalIngs.join(", ")}, turmeric, and salt; sauté on medium heat for 6–8 minutes.`,
        `Cover and simmer for 8–10 minutes until tender and rich.`,
        "Garnish with fresh coriander and serve hot with steamed rice or roti.",
      ],
      tags: [cuisine, diet, "Veg", "AI Crafted"],
    };
  };

  // Generate Recipe via /ai/generate (with offline Chef Mitra fallback)
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) {
      showError(null, "Please select or add at least one ingredient");
      return;
    }

    triggerPulse();
    setGenerating(true);
    setGeneratedRecipe(null);

    const payload = {
      ingredients: selectedIngredients,
      cuisine: selectedCuisine,
      diet: selectedDiet.toLowerCase(),
      timeLimit: selectedTime,
    };

    try {
      let rawRecipe;
      let usedOfflineFallback = false;

      try {
        const res = await API.post("/ai/generate", payload, { timeout: 25000 });
        rawRecipe = res.data;
      } catch {
        rawRecipe = buildOfflineChefRecipe(
          selectedIngredients,
          selectedCuisine,
          selectedDiet,
          selectedTime
        );
        usedOfflineFallback = true;
      }

      const savedRecipe = (await addAIRecipe(rawRecipe)) || rawRecipe;
      setGeneratedRecipe(savedRecipe);
      showSuccess(
        usedOfflineFallback
          ? "Crafted with Chef Mitra Offline Mode ✨"
          : "AI Recipe crafted & saved to cache! ✨"
      );

      const userId = user?.profile?.userId || user?._id || "guest";
      const recipeMsg = { role: "assistant", type: "recipe", recipe: savedRecipe };
      setMessages((prev) => {
        const updated = [...prev, recipeMsg];
        saveChatHistory(userId, updated);
        return updated;
      });
    } catch (err) {
      showError(err, "Failed to generate recipe with AI");
    } finally {
      setGenerating(false);
    }
  };

  // Chat typing dot animation
  const startDotAnimation = () => {
    dot.setValue(0);
    Animated.loop(
      Animated.timing(dot, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  };

  const stopDotAnimation = () => {
    dot.stopAnimation();
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;

    const userInput = chatInput.trim();
    const userMsg = { role: "user", text: userInput };
    const userId = user?.profile?.userId || user?._id || "guest";

    setMessages((prev) => {
      const updated = [...prev, userMsg];
      saveChatHistory(userId, updated);
      return updated;
    });

    setChatInput("");
    setChatLoading(true);
    startDotAnimation();

    try {
      const qLower = userInput.toLowerCase().trim();
      const isGreeting = /^(hi+|hello+|hey+|namaste|hlo|hola|yo|how are you|good morning|good evening)\b/i.test(qLower);

      const isRecipeQuery =
        !isGreeting &&
        (qLower.includes("recipe") ||
          qLower.includes("cook") ||
          qLower.includes("make") ||
          qLower.includes("how to") ||
          userInput.split(",").length > 1);

      if (isRecipeQuery) {
        const cleanedQuery = userInput
          .replace(/\b(recipe|recipes|cook|make|how to|please|give me|for)\b/gi, "")
          .trim();
        const ingredientsArr = cleanedQuery
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean);
        const payload = {
          query: cleanedQuery || userInput,
          ingredients: ingredientsArr.length > 0 ? ingredientsArr : [userInput],
          cuisine: selectedCuisine || "Indian",
          diet: (selectedDiet || "vegetarian").toLowerCase(),
          timeLimit: selectedTime || "30 minutes",
        };

        let rawRecipe;
        try {
          const res = await API.post("/ai/generate", payload, { timeout: 35000 });
          rawRecipe = res.data;
        } catch {
          rawRecipe = buildOfflineChefRecipe(
            payload.ingredients,
            selectedCuisine,
            selectedDiet,
            selectedTime
          );
        }

        const savedRecipe = (await addAIRecipe(rawRecipe)) || rawRecipe;
        setMessages((prev) => {
          const updated = [...prev, { role: "assistant", type: "recipe", recipe: savedRecipe }];
          saveChatHistory(userId, updated);
          return updated;
        });
      } else {
        let reply;
        try {
          const res = await API.post("/chat/ask", { message: userInput }, { timeout: 30000 });
          reply = res.data?.reply;
        } catch {
          if (isGreeting) {
            reply =
              "👋 Namaste! How can I help in the kitchen today? Ask me for any dish (like 'Paneer Butter Masala' or 'Maggi recipe') or list your ingredients separated by commas!";
          } else {
            const matched =
              qLower.length >= 3
                ? (recipes || []).find(
                    (r) =>
                      r.name?.toLowerCase().includes(qLower) ||
                      r.cuisine?.toLowerCase().includes(qLower) ||
                      r.tags?.some((t) => qLower.includes(t.toLowerCase()))
                  )
                : null;
            reply = matched
              ? `👨‍🍳 Chef Mitra: Here's a great match — ${matched.name} (${matched.time || "25 mins"}, ${matched.cuisine}).\n\n${matched.description || ""}\n\nKey ingredients: ${(matched.ingredients || []).slice(0, 4).map((i) => i.name).join(", ")}.`
              : `👨‍🍳 Chef Mitra: I couldn't reach the live AI server just now, but you can ask for any dish like "Maggi recipe" or switch to AI Kitchen Studio above to craft a full recipe!`;
          }
        }

        setMessages((prev) => {
          const updated = [...prev, { role: "assistant", text: reply }];
          saveChatHistory(userId, updated);
          return updated;
        });
      }
    } catch (err) {
      showError(err, "Failed to get AI response");
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "👨‍🍳 Chef Mitra is currently in offline mode. Try typing ingredients separated by commas (e.g. 'paneer, peas') for an instant recipe!",
        },
      ]);
    } finally {
      stopDotAnimation();
      setChatLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

      {/* Slice-style Animated Segmented Mode Switcher */}
      <View style={{ marginHorizontal: theme.spacing.md, marginVertical: theme.spacing.sm }}>
        <AnimatedSegmentedControl
          selectedValue={activeTab}
          onSelect={(val) => {
            LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
            setActiveTab(val);
          }}
          options={[
            { label: "✨  AI Kitchen Studio", value: "generator" },
            { label: "💬  Chef Mitra Chat", value: "chat" },
          ]}
        />
      </View>

      {/* Mode 1: AI Recipe Generator Studio */}
      {activeTab === "generator" ? (
        <ScrollView
          style={styles.container}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerBadge}>
              <Text style={styles.headerBadgeText}>AI POWERED</Text>
            </View>
            <Text style={styles.title}>Create something delicious ✨</Text>
            <Text style={styles.subtitle}>
              Tell us what you have, and our AI chef will create a customized Indian recipe.
            </Text>
          </View>

          {/* Section: Ingredients */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="basket-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.sectionLabel}>Your Ingredients</Text>
            </View>
            <Text style={styles.sectionHelper}>
              Tap popular items or type custom ingredients below
            </Text>

            {/* Custom Input */}
            <View style={styles.addInputRow}>
              <TextInput
                style={styles.addInput}
                placeholder="Type ingredient (e.g. Capsicum, Cashews)"
                placeholderTextColor={theme.colors.text.muted}
                value={customIngredient}
                onChangeText={setCustomIngredient}
                onSubmitEditing={addCustomIngredient}
                returnKeyType="done"
              />
              <TouchableOpacity
                style={styles.addBtn}
                onPress={addCustomIngredient}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Selected Chips */}
            {selectedIngredients.length > 0 && (
              <View style={styles.selectedContainer}>
                <Text style={styles.selectedCountText}>
                  Selected ({selectedIngredients.length}):
                </Text>
                <View style={styles.chipsWrap}>
                  {selectedIngredients.map((item, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.selectedChip}
                      onPress={() => toggleIngredient(item)}
                    >
                      <Text style={styles.selectedChipText}>{item}</Text>
                      <Ionicons name="close-circle" size={16} color={theme.colors.primary} style={{ marginLeft: 4 }} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Popular quick ingredients */}
            <Text style={styles.popularHeading}>Quick Add:</Text>
            <View style={styles.chipsWrap}>
              {POPULAR_INGREDIENTS.map((item, idx) => {
                const isSelected = selectedIngredients.includes(item);
                return (
                  <TouchableOpacity
                    key={idx}
                    style={[styles.suggestChip, isSelected && styles.suggestChipActive]}
                    onPress={() => toggleIngredient(item)}
                  >
                    <Ionicons
                      name={isSelected ? "checkmark" : "add"}
                      size={14}
                      color={isSelected ? "#FFFFFF" : theme.colors.text.secondary}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={[
                        styles.suggestChipText,
                        isSelected && styles.suggestChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Section: Cuisine */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="restaurant-outline" size={18} color={theme.colors.secondary} />
              <Text style={styles.sectionLabel}>Cuisine Style</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionScroll}>
              {CUISINES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.optionPill, selectedCuisine === c && styles.optionPillActive]}
                  onPress={() => setSelectedCuisine(c)}
                >
                  <Text
                    style={[
                      styles.optionPillText,
                      selectedCuisine === c && styles.optionPillTextActive,
                    ]}
                  >
                    {c}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Section: Diet */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="leaf-outline" size={18} color={theme.colors.secondary} />
              <Text style={styles.sectionLabel}>Dietary Preference</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionScroll}>
              {DIETS.map((d) => (
                <TouchableOpacity
                  key={d}
                  style={[styles.optionPill, selectedDiet === d && styles.optionPillActive]}
                  onPress={() => setSelectedDiet(d)}
                >
                  <Text
                    style={[
                      styles.optionPillText,
                      selectedDiet === d && styles.optionPillTextActive,
                    ]}
                  >
                    {d}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Section: Cooking Time */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="time-outline" size={18} color={theme.colors.accentDark} />
              <Text style={styles.sectionLabel}>Maximum Cooking Time</Text>
            </View>
            <View style={styles.timeRow}>
              {TIME_LIMITS.map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.timeChip, selectedTime === t && styles.timeChipActive]}
                  onPress={() => setSelectedTime(t)}
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      selectedTime === t && styles.timeChipTextActive,
                    ]}
                  >
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Prominent CTA */}
          <Animated.View style={{ transform: [{ scale: pulseAnim }], marginHorizontal: theme.spacing.md, marginTop: 10 }}>
            <TouchableOpacity
              style={[styles.generateButton, generating && styles.generateButtonDisabled]}
              onPress={handleGenerateRecipe}
              disabled={generating}
              activeOpacity={0.9}
            >
              {generating ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.generateButtonText}>Crafting Your AI Recipe...</Text>
                </View>
              ) : (
                <View style={styles.ctaRow}>
                  <Ionicons name="sparkles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.generateButtonText}>Generate Recipe</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>

          {/* Generated Recipe Preview */}
          {generatedRecipe && (
            <View style={styles.resultContainer}>
              <View style={styles.resultHeader}>
                <Text style={styles.resultTitle}>✨ Freshly Created for You</Text>
              </View>

              <RecipeDetailCard
                recipe={generatedRecipe}
                onOpenDetails={() => {
                  const id = generatedRecipe._id || generatedRecipe.id;
                  if (id) {
                    navigation.navigate("RecipeDetails", { recipeId: id });
                  }
                }}
              />
            </View>
          )}
        </ScrollView>
      ) : (
        /* Mode 2: Chef Mitra AI Chat (Preserves chat history & ask) */
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "android" ? 10 : 0}
        >
          <View style={{ flex: 1 }}>
            <FlatList
              ref={chatListRef}
              data={messages}
              keyExtractor={(_, index) => index.toString()}
              contentContainerStyle={styles.chatListContainer}
              onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: true })}
              renderItem={({ item }) => (
                <ChatBubble
                  role={item.role}
                  text={item.text}
                  type={item.type}
                  recipe={item.recipe}
                >
                  {item.type === "recipe" && (
                    <RecipeDetailCard
                      recipe={item.recipe}
                      onOpenDetails={() => {
                        const id = item.recipe._id || item.recipe.id;
                        if (id) {
                          navigation.navigate("RecipeDetails", { recipeId: id });
                        }
                      }}
                    />
                  )}
                </ChatBubble>
              )}
              ListFooterComponent={
                chatLoading ? (
                  <View style={styles.chatBotLoading}>
                    <Animated.Text
                      style={{
                        fontSize: theme.typography.fontSizes.lg,
                        color: theme.colors.primary,
                        transform: [
                          {
                            scale: dot.interpolate({
                              inputRange: [0, 0.5, 1],
                              outputRange: [0.8, 1.2, 0.8],
                            }),
                          },
                        ],
                        opacity: dot.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.5, 1],
                        }),
                      }}
                    >
                      ● ● ●
                    </Animated.Text>
                  </View>
                ) : null
              }
            />

            {/* Chat Input Bar */}
            <View style={styles.chatInputContainer}>
              <TextInput
                style={styles.chatTextInput}
                placeholder="Ask Chef Mitra anything, or list ingredients..."
                placeholderTextColor={theme.colors.text.muted}
                value={chatInput}
                onChangeText={setChatInput}
                multiline
                minHeight={44}
                maxHeight={110}
              />
              <TouchableOpacity
                style={styles.chatSendBtn}
                onPress={sendChatMessage}
                disabled={chatLoading}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingTop: Platform.OS === "android" ? 25 : 0,
  },
  segmentContainer: {
    flexDirection: "row",
    backgroundColor: theme.colors.surfaceMuted,
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: theme.borderRadius.full,
  },
  segmentBtnActive: {
    backgroundColor: theme.colors.primary,
    ...theme.shadows.subtle,
  },
  segmentText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.secondary,
    marginLeft: 6,
  },
  segmentTextActive: {
    color: "#FFFFFF",
  },
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  headerBadge: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.aiLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.aiBorder,
    marginBottom: 8,
  },
  headerBadgeText: {
    color: theme.colors.ai,
    fontSize: 10,
    fontWeight: theme.typography.fontWeights.heavy,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: theme.typography.fontSizes.hero,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    lineHeight: 20,
  },
  cardSection: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  sectionLabel: {
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
    marginLeft: 6,
  },
  sectionHelper: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.muted,
    marginBottom: 12,
  },
  addInputRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  addInput: {
    flex: 1,
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 12,
    height: 44,
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.primary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  addBtn: {
    backgroundColor: theme.colors.secondary,
    width: 44,
    height: 44,
    borderRadius: theme.borderRadius.lg,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
  selectedContainer: {
    backgroundColor: theme.colors.surfaceMuted,
    padding: 10,
    borderRadius: theme.borderRadius.lg,
    marginBottom: 12,
  },
  selectedCountText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.secondary,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.borderRadius.full,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: theme.colors.primary + "30",
  },
  selectedChipText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.primary,
  },
  popularHeading: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.semibold,
    color: theme.colors.text.muted,
    marginBottom: 6,
  },
  suggestChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    marginRight: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  suggestChipActive: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.secondary,
  },
  suggestChipText: {
    fontSize: theme.typography.fontSizes.xs,
    color: theme.colors.text.secondary,
  },
  suggestChipTextActive: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.semibold,
  },
  optionScroll: {
    marginTop: 4,
  },
  optionPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surfaceMuted,
    marginRight: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionPillActive: {
    backgroundColor: theme.colors.secondary,
    borderColor: theme.colors.secondary,
  },
  optionPillText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.medium,
    color: theme.colors.text.secondary,
  },
  optionPillTextActive: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.bold,
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
  },
  timeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.surfaceMuted,
    marginHorizontal: 3,
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  timeChipActive: {
    backgroundColor: theme.colors.accentDark,
    borderColor: theme.colors.accentDark,
  },
  timeChipText: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.medium,
    color: theme.colors.text.secondary,
  },
  timeChipTextActive: {
    color: "#FFFFFF",
    fontWeight: theme.typography.fontWeights.bold,
  },
  generateButton: {
    backgroundColor: theme.colors.primary,
    height: 54,
    borderRadius: theme.borderRadius.xl,
    justifyContent: "center",
    alignItems: "center",
    ...theme.shadows.card,
  },
  generateButtonDisabled: {
    opacity: 0.7,
  },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  generateButtonText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    letterSpacing: 0.3,
  },
  resultContainer: {
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.xl,
  },
  resultHeader: {
    marginBottom: 6,
  },
  resultTitle: {
    fontSize: theme.typography.fontSizes.lg,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.primary,
  },
  chatListContainer: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    flexGrow: 1,
  },
  chatBotLoading: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignSelf: "flex-start",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    marginTop: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chatInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  chatTextInput: {
    flex: 1,
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.primary,
  },
  chatSendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 8,
  },
});
