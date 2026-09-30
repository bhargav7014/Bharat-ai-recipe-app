import React, { useState, useRef, useEffect } from "react";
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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { getUserSession, getChatHistory, saveChatHistory } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";
import ChatBubble from "../components/ChatBubble";
import RecipeDetailCard from "../components/RecipeDetailCard";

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

const CUISINES = ["Indian", "South Indian", "North Indian", "Mughlai", "Gujarati", "Bengali"];
const DIETS = ["Vegetarian", "Vegan", "Jain", "High Protein"];
const TIME_LIMITS = ["15 mins", "30 mins", "45 mins", "60 mins"];

export default function GenerateRecipe({ navigation }) {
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
    if (selectedIngredients.includes(name)) {
      setSelectedIngredients((prev) => prev.filter((i) => i !== name));
    } else {
      setSelectedIngredients((prev) => [...prev, name]);
    }
  };

  const addCustomIngredient = () => {
    const val = customIngredient.trim();
    if (!val) return;
    if (!selectedIngredients.includes(val)) {
      setSelectedIngredients((prev) => [...prev, val]);
    }
    setCustomIngredient("");
  };

  // Generate Recipe via /ai/generate
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) {
      showError(null, "Please select or add at least one ingredient");
      return;
    }

    triggerPulse();
    setGenerating(true);
    setGeneratedRecipe(null);

    try {
      const payload = {
        ingredients: selectedIngredients,
        cuisine: selectedCuisine,
        diet: selectedDiet.toLowerCase(),
        timeLimit: selectedTime,
      };

      const res = await API.post("/ai/generate", payload);
      const recipe = res.data;

      setGeneratedRecipe(recipe);
      showSuccess("AI Recipe crafted successfully! ✨");

      // Also record in chat history so user doesn't lose it
      const userId = user?.profile?.userId || user?._id;
      const recipeMsg = { role: "assistant", type: "recipe", recipe };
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
    const userId = user?.profile?.userId || user?._id;

    setMessages((prev) => {
      const updated = [...prev, userMsg];
      saveChatHistory(userId, updated);
      return updated;
    });

    setChatInput("");
    setChatLoading(true);
    startDotAnimation();

    try {
      const isRecipeQuery =
        userInput.toLowerCase().includes("recipe") ||
        userInput.toLowerCase().includes("cook") ||
        userInput.toLowerCase().includes("make") ||
        userInput.split(",").length > 1;

      if (isRecipeQuery) {
        const ingredientsArr = userInput.split(",").map((i) => i.trim());
        const payload = {
          ingredients: ingredientsArr,
          cuisine: "Indian",
          diet: "vegetarian",
          timeLimit: "30 minutes",
        };
        const res = await API.post("/ai/generate", payload);
        const recipe = res.data;

        setMessages((prev) => {
          const updated = [...prev, { role: "assistant", type: "recipe", recipe }];
          saveChatHistory(userId, updated);
          return updated;
        });
      } else {
        const res = await API.post("/chat/ask", { message: userInput });
        const reply = res.data.reply;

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
        { role: "assistant", text: "❌ Something went wrong. Try again." },
      ]);
    } finally {
      stopDotAnimation();
      setChatLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />

      {/* Segmented Mode Switcher */}
      <View style={styles.segmentContainer}>
        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === "generator" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("generator")}
        >
          <Ionicons
            name="sparkles"
            size={16}
            color={activeTab === "generator" ? "#FFFFFF" : theme.colors.text.secondary}
          />
          <Text
            style={[
              styles.segmentText,
              activeTab === "generator" && styles.segmentTextActive,
            ]}
          >
            AI Kitchen Studio
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, activeTab === "chat" && styles.segmentBtnActive]}
          onPress={() => setActiveTab("chat")}
        >
          <Ionicons
            name="chatbubbles-outline"
            size={16}
            color={activeTab === "chat" ? "#FFFFFF" : theme.colors.text.secondary}
          />
          <Text
            style={[
              styles.segmentText,
              activeTab === "chat" && styles.segmentTextActive,
            ]}
          >
            Chef Mitra Chat
          </Text>
        </TouchableOpacity>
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
