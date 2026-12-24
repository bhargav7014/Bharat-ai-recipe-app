import React, { useState, useRef, useEffect, useContext, useMemo } from "react";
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
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { API } from "../api/api";
import { RecipesContext } from "../context/RecipesContext";
import {
  getUserSession,
  getChatHistory,
  saveChatHistory,
  clearChatHistory,
  getScannedIngredients,
  saveScannedIngredients,
} from "../storage/storage";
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
  const [servings, setServings] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [loadingHint, setLoadingHint] = useState("Chef Mitra is crafting your recipe...");
  const [studioError, setStudioError] = useState(null);
  const [generatedRecipe, setGeneratedRecipe] = useState(null);
  const [scanning, setScanning] = useState(false);
  const [scannedPhotoUri, setScannedPhotoUri] = useState(null);
  const [scanError, setScanError] = useState(null);
  const [suggestedDishes, setSuggestedDishes] = useState([]);
  const [cachedScanIngredients, setCachedScanIngredients] = useState([]);

  // Chat State
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [lastFailedChat, setLastFailedChat] = useState(null);
  const [selectedDay, setSelectedDay] = useState("All");

  const dot = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const chatListRef = useRef();

  useEffect(() => {
    loadUserAndChat();
    getScannedIngredients().then((saved) => {
      if (saved?.ingredients?.length) setCachedScanIngredients(saved.ingredients);
      if (saved?.suggestedDishes?.length) setSuggestedDishes(saved.suggestedDishes);
    });
  }, []);

  const loadUserAndChat = async () => {
    const u = await getUserSession();
    setUser(u);
    const userId = u?.profile?.userId || u?._id || "guest";
    const saved = await getChatHistory(userId);

    setMessages(
      saved.length > 0
        ? saved
        : [
            {
              role: "assistant",
              text: "👋 Namaste! I am your AI Chef Mitra. Tell me what ingredients you have, or ask any cooking question!",
              createdAt: new Date().toISOString(),
            },
          ]
    );
  };

  const getDayKey = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    if (isNaN(d.getTime())) return "Earlier";
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return "Today";
    if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };

  const formatMsgTime = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const dayTabs = useMemo(() => {
    const days = [];
    for (const m of messages) {
      const k = getDayKey(m.createdAt);
      if (!days.includes(k)) days.push(k);
    }
    return ["All", ...days];
  }, [messages]);

  const displayedMessages = useMemo(() => {
    if (selectedDay === "All") return messages;
    return messages.filter((m) => getDayKey(m.createdAt) === selectedDay);
  }, [messages, selectedDay]);

  const handleClearChat = async () => {
    const userId = user?.profile?.userId || user?._id || "guest";
    await clearChatHistory(userId);
    setSelectedDay("All");
    setMessages([
      {
        role: "assistant",
        text: "👋 Namaste! I am your AI Chef Mitra. Tell me what ingredients you have, or ask any cooking question!",
        createdAt: new Date().toISOString(),
      },
    ]);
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

  // Match existing recipes in catalog by selected ingredients
  const matchingRecipes = useMemo(() => {
    if (!selectedIngredients.length || !recipes?.length) return [];
    const lowerSel = selectedIngredients.map((s) => s.toLowerCase().trim());
    return recipes
      .map((r) => {
        const ingText = (r.ingredients || [])
          .map((i) => (typeof i === "string" ? i : i?.name || ""))
          .join(" ")
          .toLowerCase();
        const hits = lowerSel.filter((sel) => ingText.includes(sel)).length;
        return { recipe: r, hits };
      })
      .filter((x) => x.hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .slice(0, 6);
  }, [recipes, selectedIngredients]);

  // Camera / Gallery ingredient scan via /ai/scan-ingredients
  const handleScanPhoto = async (useCamera = true) => {
    try {
      setScanError(null);
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showError(null, "Camera permission is required to scan ingredients.");
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          showError(null, "Photo library permission is required to pick an image.");
          return;
        }
      }

      const pickerOptions = {
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.45,
        base64: true,
      };

      const result = useCamera
        ? await ImagePicker.launchCameraAsync(pickerOptions)
        : await ImagePicker.launchImageLibraryAsync(pickerOptions);

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      setScannedPhotoUri(asset.uri);
      if (!asset.base64) {
        setScanError("Could not read image data. Please try another photo.");
        return;
      }

      setScanning(true);
      const wakeTimer = setTimeout(() => {
        showSuccess("Server is waking up, scanning your photo...");
      }, 4500);
      let res;
      try {
        res = await API.post(
          "/ai/scan-ingredients",
          {
            imageBase64: asset.base64,
            mimeType: asset.mimeType || "image/jpeg",
          },
          { timeout: 45000 }
        );
      } finally {
        clearTimeout(wakeTimer);
      }

      const detected = res.data?.ingredients || [];
      const dishes = res.data?.suggestedDishes || [];
      if (detected.length > 0) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
        setSelectedIngredients((prev) => {
          const merged = [...prev];
          for (const item of detected) {
            if (!merged.some((m) => m.toLowerCase() === item.toLowerCase())) {
              merged.push(item);
            }
          }
          return merged;
        });
        setSuggestedDishes(dishes);
        setCachedScanIngredients((prev) => {
          const merged = [...new Set([...detected, ...prev])].slice(0, 20);
          saveScannedIngredients({ ingredients: merged, suggestedDishes: dishes });
          return merged;
        });
        showSuccess(`Found ${detected.length} ingredients from your photo! 📷`);
      } else {
        setScanError("No ingredients detected clearly. Try a closer, well-lit photo.");
      }
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        "Could not scan photo right now. Check connection or tap ingredients below.";
      setScanError(msg);
    } finally {
      setScanning(false);
    }
  };

  // Call /ai/generate with 1 automatic retry + error logging (no fake fallback template)
  const callGenerateWithRetry = async (payload) => {
    let lastError;
    const wakeTimer = setTimeout(() => {
      setLoadingHint("Server is waking up, hang tight...");
    }, 4500);
    try {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const res = await API.post("/ai/generate", payload, { timeout: 45000 });
          console.log(`[AI][Attempt ${attempt}] Raw response:`, res.data);
          if (res.data && res.data.name) {
            return res.data;
          }
          throw new Error("Empty or invalid recipe response");
        } catch (err) {
          lastError = err;
          console.error(
            `[AI][Attempt ${attempt}] Failed:`,
            err?.response?.status,
            err?.response?.data || err?.message
          );
        }
      }
      throw lastError || new Error("Couldn't generate recipe, please try again");
    } finally {
      clearTimeout(wakeTimer);
    }
  };

  // Generate Recipe via /ai/generate
  const handleGenerateRecipe = async () => {
    if (selectedIngredients.length === 0) {
      showError(null, "Please select or add at least one ingredient");
      return;
    }

    triggerPulse();
    setGenerating(true);
    setStudioError(null);
    setLoadingHint("Chef Mitra is crafting your recipe...");
    setGeneratedRecipe(null);

    const wakeTimer = setTimeout(() => {
      setLoadingHint("Waking up the AI server (free Render tier can take ~20–30s on first call)...");
    }, 5000);

    const payload = {
      ingredients: selectedIngredients,
      cuisine: selectedCuisine,
      diet: selectedDiet.toLowerCase(),
      timeLimit: selectedTime,
      servings,
    };

    try {
      const rawRecipe = await callGenerateWithRetry(payload);
      const savedRecipe = (await addAIRecipe(rawRecipe)) || rawRecipe;
      setGeneratedRecipe(savedRecipe);
      showSuccess("AI Recipe crafted & saved! ✨");

      const userId = user?.profile?.userId || user?._id || "guest";
      const recipeMsg = {
        role: "assistant",
        type: "recipe",
        recipe: savedRecipe,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => {
        const updated = [...prev, recipeMsg];
        saveChatHistory(userId, updated);
        return updated;
      });
    } catch (err) {
      setStudioError("Couldn't generate recipe — server may be waking up. Tap Retry to try again.");
      showError(null, "Couldn't generate recipe, please try again");
    } finally {
      clearTimeout(wakeTimer);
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

  const sendChatMessage = async (overrideText) => {
    const rawText = typeof overrideText === "string" ? overrideText : chatInput;
    if (!rawText.trim() || chatLoading) return;

    const userInput = rawText.trim();
    setLastFailedChat(null);
    const userMsg = { role: "user", text: userInput, createdAt: new Date().toISOString() };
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
      const isGeneralQuestion = /\b(what|why|when|where|which|can you|substitute|tip|tips|calories|healthy|difference)\b/i.test(qLower) && !qLower.includes("recipe");

      const isRecipeQuery =
        !isGreeting &&
        !isGeneralQuestion &&
        (qLower.includes("recipe") ||
          qLower.includes("cook") ||
          qLower.includes("make") ||
          qLower.includes("how to") ||
          userInput.split(",").length > 1 ||
          userInput.trim().split(/\s+/).length <= 5);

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

        try {
          const rawRecipe = await callGenerateWithRetry(payload);
          const savedRecipe = (await addAIRecipe(rawRecipe)) || rawRecipe;
          setMessages((prev) => {
            const updated = [
              ...prev,
              {
                role: "assistant",
                type: "recipe",
                recipe: savedRecipe,
                createdAt: new Date().toISOString(),
              },
            ];
            saveChatHistory(userId, updated);
            return updated;
          });
        } catch (err) {
          setLastFailedChat(userInput);
          setMessages((prev) => {
            const updated = [
              ...prev,
              {
                role: "assistant",
                text: "Couldn't generate recipe — server may be waking up. Tap Retry below.",
                createdAt: new Date().toISOString(),
              },
            ];
            saveChatHistory(userId, updated);
            return updated;
          });
        }
      } else {
        let reply;
        const chatWakeTimer = setTimeout(() => {
          showSuccess("Server is waking up, hang tight...");
        }, 4500);
        try {
          const res = await API.post("/chat/ask", { message: userInput }, { timeout: 45000 });
          reply = res.data?.reply;
        } catch (err) {
          console.error("[Chat][Error]", err?.response?.status, err?.response?.data || err?.message);
          reply = isGreeting
            ? "👋 Namaste! I'm Chef Mitra. Ask me for any recipe (like 'Cheese maggi' or 'Paneer tikka') or any cooking question!"
            : "Couldn't reach Chef Mitra right now, please try again.";
        } finally {
          clearTimeout(chatWakeTimer);
        }

        setMessages((prev) => {
          const updated = [
            ...prev,
            { role: "assistant", text: reply, createdAt: new Date().toISOString() },
          ];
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
              <Text style={styles.headerBadgeText}>COOK WITH WHAT I HAVE</Text>
            </View>
            <Text style={styles.title}>Cook with What I Have 🥗</Text>
            <Text style={styles.subtitle}>
              Pick your ingredients, cooking time, and number of people — AI crafts a vegetarian recipe scaled for you.
            </Text>
          </View>

          {/* Section: Scan Ingredients via Camera or Gallery */}
          <View style={styles.cardSection}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="camera-outline" size={18} color={theme.colors.primary} />
              <Text style={styles.sectionLabel}>Scan Fridge or Ingredients</Text>
            </View>
            <Text style={styles.sectionHelper}>
              Snap a photo of your vegetables or pantry items to auto-detect ingredients
            </Text>

            <View style={styles.scanBtnRow}>
              <TouchableOpacity
                style={[styles.scanActionBtn, { minHeight: 44 }]}
                onPress={() => handleScanPhoto(true)}
                disabled={scanning}
                accessibilityRole="button"
                accessibilityLabel="Take photo of ingredients"
              >
                <Ionicons name="camera" size={18} color="#FFFFFF" />
                <Text style={styles.scanActionBtnText}>Take Photo</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.scanActionBtn, styles.scanSecondaryBtn, { minHeight: 44 }]}
                onPress={() => handleScanPhoto(false)}
                disabled={scanning}
                accessibilityRole="button"
                accessibilityLabel="Choose ingredient photo from gallery"
              >
                <Ionicons name="images-outline" size={18} color={theme.colors.primary} />
                <Text style={[styles.scanActionBtnText, { color: theme.colors.primary }]}>
                  Gallery
                </Text>
              </TouchableOpacity>
            </View>

            {scannedPhotoUri && (
              <View style={styles.scanPreviewRow}>
                <Image source={{ uri: scannedPhotoUri }} style={styles.scanThumb} />
                <View style={{ flex: 1 }}>
                  {scanning ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                      <Text style={styles.scanStatusText}>Scanning ingredients with AI...</Text>
                    </View>
                  ) : scanError ? (
                    <Text style={[styles.scanStatusText, { color: theme.colors.error }]}>
                      {scanError}
                    </Text>
                  ) : (
                    <Text style={[styles.scanStatusText, { color: theme.colors.secondary }]}>
                      Ingredients added! Tap a matching dish below or generate a custom recipe.
                    </Text>
                  )}
                </View>
              </View>
            )}

            {cachedScanIngredients.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <Text style={styles.subMiniLabel}>Saved from Camera Scan (tap to add):</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setCachedScanIngredients([]);
                      setSuggestedDishes([]);
                      saveScannedIngredients({ ingredients: [], suggestedDishes: [] });
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: "700", color: theme.colors.primary }}>Clear</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.suggestedWrap}>
                  {cachedScanIngredients.map((item) => {
                    const active = selectedIngredients.includes(item);
                    return (
                      <TouchableOpacity
                        key={`scan-${item}`}
                        style={[styles.suggestChip, active && styles.suggestChipActive]}
                        onPress={() => toggleIngredient(item)}
                      >
                        <Text style={[styles.suggestChipText, active && styles.suggestChipTextActive]}>
                          {active ? "✓ " : "+ "}
                          {item}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {suggestedDishes.length > 0 && (
              <View style={{ marginTop: 10 }}>
                <Text style={styles.subMiniLabel}>AI Dish Ideas from Your Photo:</Text>
                <View style={styles.suggestedWrap}>
                  {suggestedDishes.map((dish) => (
                    <TouchableOpacity
                      key={dish}
                      style={styles.dishIdeaPill}
                      onPress={() => {
                        setActiveTab("chat");
                        sendChatMessage(`Recipe for ${dish}`);
                      }}
                    >
                      <Ionicons name="sparkles" size={12} color={theme.colors.ai} />
                      <Text style={styles.dishIdeaText}>{dish}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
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

          {/* Section: Number of People */}
          <View style={styles.cardSection}>
            <View style={styles.servingsRow}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="people-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.sectionLabel}>Number of People</Text>
              </View>
              <View style={styles.peopleStepper}>
                <TouchableOpacity
                  style={styles.peopleBtn}
                  onPress={() => setServings((s) => Math.max(1, s - 1))}
                >
                  <Ionicons name="remove" size={16} color={theme.colors.primary} />
                </TouchableOpacity>
                <Text style={styles.peopleCount}>{servings} {servings === 1 ? "person" : "people"}</Text>
                <TouchableOpacity
                  style={styles.peopleBtn}
                  onPress={() => setServings((s) => Math.min(12, s + 1))}
                >
                  <Ionicons name="add" size={16} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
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
                  <Text style={styles.generateButtonText}>Crafting for {servings}...</Text>
                </View>
              ) : (
                <View style={styles.ctaRow}>
                  <Ionicons name="sparkles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.generateButtonText}>Generate Vegetarian Recipe</Text>
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>

          {generating && (
            <View style={styles.coldStartBox}>
              <Ionicons name="time-outline" size={16} color={theme.colors.primary} />
              <Text style={styles.coldStartText}>{loadingHint}</Text>
            </View>
          )}

          {studioError && !generating && (
            <View style={styles.errorRetryCard}>
              <Text style={styles.errorRetryText}>{studioError}</Text>
              <TouchableOpacity style={styles.retryPillBtn} onPress={handleGenerateRecipe}>
                <Ionicons name="refresh" size={15} color="#FFFFFF" />
                <Text style={styles.retryPillText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Matching Dishes You Can Browse & Cook Now */}
          {matchingRecipes.length > 0 && (
            <View style={styles.matchesSection}>
              <Text style={styles.matchesTitle}>
                🍽️ Dishes You Can Cook ({matchingRecipes.length})
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: theme.spacing.md, gap: 10 }}
              >
                {matchingRecipes.map(({ recipe: m, hits }) => (
                  <TouchableOpacity
                    key={m._id || m.id}
                    style={styles.matchCard}
                    onPress={() =>
                      navigation.navigate("RecipeDetails", {
                        recipeId: m._id || m.id,
                        recipe: m,
                      })
                    }
                  >
                    <Text style={styles.matchBadge}>
                      {hits} {hits === 1 ? "ingredient" : "ingredients"} match
                    </Text>
                    <Text style={styles.matchName} numberOfLines={2}>
                      {m.name}
                    </Text>
                    <Text style={styles.matchMeta}>
                      {m.time || "25 mins"} • {m.cuisine || "Indian"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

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
                    navigation.navigate("RecipeDetails", { recipeId: id, recipe: generatedRecipe });
                  }
                }}
              />
            </View>
          )}
        </ScrollView>
      ) : (
        /* Mode 2: Chef Mitra AI Chat (Preserves chat history & day filter) */
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "android" ? 10 : 0}
        >
          <View style={{ flex: 1 }}>
            {/* Day-by-Day History Filter Bar */}
            <View style={styles.historyBar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.historyScroll}
              >
                {dayTabs.map((day) => {
                  const active = selectedDay === day;
                  return (
                    <TouchableOpacity
                      key={day}
                      style={[styles.historyChip, active && styles.historyChipActive]}
                      onPress={() => setSelectedDay(day)}
                    >
                      <Text style={[styles.historyChipText, active && styles.historyChipTextActive]}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TouchableOpacity style={styles.clearChatBtn} onPress={handleClearChat}>
                <Ionicons name="trash-outline" size={14} color={theme.colors.error} />
                <Text style={styles.clearChatText}>Clear</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              ref={chatListRef}
              data={displayedMessages}
              keyExtractor={(_, index) => index.toString()}
              contentContainerStyle={styles.chatListContainer}
              onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: true })}
              renderItem={({ item, index }) => {
                const dayLabel = getDayKey(item.createdAt);
                const prevDayLabel = index > 0 ? getDayKey(displayedMessages[index - 1].createdAt) : null;
                const showDayHeader = selectedDay === "All" && dayLabel !== prevDayLabel;
                return (
                  <View>
                    {showDayHeader && (
                      <View style={styles.dayDivider}>
                        <Text style={styles.dayDividerText}>{dayLabel}</Text>
                      </View>
                    )}
                    <ChatBubble
                      role={item.role}
                      text={item.text}
                      type={item.type}
                      recipe={item.recipe}
                      timestamp={formatMsgTime(item.createdAt)}
                    >
                      {item.type === "recipe" && (
                        <RecipeDetailCard
                          recipe={item.recipe}
                          onOpenDetails={() => {
                            const id = item.recipe?._id || item.recipe?.id;
                            if (id) {
                              navigation.navigate("RecipeDetails", { recipeId: id, recipe: item.recipe });
                            }
                          }}
                        />
                      )}
                    </ChatBubble>
                  </View>
                );
              }}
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
                    <Text style={styles.chatWakeText}>
                      Chef Mitra is thinking (server may take ~20s to wake on first call)...
                    </Text>
                  </View>
                ) : lastFailedChat ? (
                  <TouchableOpacity
                    style={styles.chatRetryBtn}
                    onPress={() => sendChatMessage(lastFailedChat)}
                  >
                    <Ionicons name="refresh" size={14} color="#FFFFFF" />
                    <Text style={styles.chatRetryText}>Retry "{lastFailedChat}"</Text>
                  </TouchableOpacity>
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
  historyBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 8,
    gap: 8,
  },
  historyScroll: {
    gap: 6,
    alignItems: "center",
  },
  historyChip: {
    backgroundColor: theme.colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  historyChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  historyChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text.secondary,
  },
  historyChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  clearChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    gap: 4,
  },
  clearChatText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.error,
  },
  dayDivider: {
    alignSelf: "center",
    backgroundColor: theme.colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginVertical: 8,
  },
  dayDividerText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.text.secondary,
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
  servingsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  peopleStepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  peopleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: theme.colors.card,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  peopleCount: {
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  coldStartBox: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: theme.spacing.md,
    marginTop: 10,
    padding: 12,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: theme.colors.primaryLight,
    gap: 8,
  },
  coldStartText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.primaryDark,
    fontWeight: "600",
  },
  errorRetryCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: theme.spacing.md,
    marginTop: 12,
    padding: 12,
    borderRadius: theme.borderRadius.lg,
    backgroundColor: "#FEE2E2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    gap: 10,
  },
  errorRetryText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.error,
    fontWeight: "600",
  },
  retryPillBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.error,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.borderRadius.full,
    gap: 4,
  },
  retryPillText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  chatWakeText: {
    fontSize: 11,
    color: theme.colors.text.muted,
    marginTop: 4,
  },
  chatRetryBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.borderRadius.full,
    marginTop: 8,
    gap: 6,
  },
  chatRetryText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
  scanBtnRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  scanActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: theme.colors.primary,
    paddingVertical: 11,
    borderRadius: theme.borderRadius.lg,
    gap: 6,
  },
  scanSecondaryBtn: {
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  scanActionBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  scanPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 10,
    backgroundColor: theme.colors.surfaceMuted,
    padding: 8,
    borderRadius: theme.borderRadius.md,
  },
  scanThumb: {
    width: 52,
    height: 52,
    borderRadius: theme.borderRadius.sm,
  },
  scanStatusText: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.text.secondary,
  },
  subMiniLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.text.muted,
    marginBottom: 6,
  },
  suggestedWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  dishIdeaPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.aiLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1,
    borderColor: theme.colors.aiBorder,
    gap: 4,
  },
  dishIdeaText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.ai,
  },
  matchesSection: {
    marginTop: 18,
  },
  matchesTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.text.primary,
    paddingHorizontal: theme.spacing.md,
    marginBottom: 8,
  },
  matchCard: {
    width: 175,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.subtle,
  },
  matchBadge: {
    fontSize: 10,
    fontWeight: "700",
    color: theme.colors.secondary,
    backgroundColor: theme.colors.secondaryLight,
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: theme.borderRadius.full,
    marginBottom: 6,
  },
  matchName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.text.primary,
  },
  matchMeta: {
    fontSize: 11,
    color: theme.colors.text.muted,
    marginTop: 4,
  },
});
