import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { getUserSession, getChatHistory, saveChatHistory } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError } from "../utils/errorHandler";
import ChatBubble from "../components/ChatBubble";
import RecipeDetailCard from "../components/RecipeDetailCard";

export default function AIChat() {
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  
  const dot = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef();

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
            text: "👋 Hi! Ask me anything or provide ingredients for a recipe!",
          },
        ]
    );
  };

  // Animate typing dots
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

  // Detect recipe query
  const isRecipeQuery = (msg) => {
    msg = msg.toLowerCase();
    return (
      msg.includes("recipe") ||
      msg.includes("cook") ||
      msg.includes("make") ||
      msg.includes("prepare") ||
      msg.includes("dish") ||
      msg.split(",").length > 1
    );
  };

  // Send message
  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { role: "user", text: input };
    const userId = user?.profile?.userId || user?._id;

    setMessages(prev => {
      const updated = [...prev, userMsg];
      saveChatHistory(userId, updated);
      return updated;
    });

    const userInput = input;
    setInput("");
    setLoading(true);
    startDotAnimation();

    try {
      if (isRecipeQuery(userInput)) {
        const ingredientsArr = userInput.split(",").map(i => i.trim());
        const payload = {
          ingredients: ingredientsArr,
          cuisine: "Indian",
          diet: "vegetarian",
          timeLimit: "30 minutes"
        };
        const res = await API.post("/ai/generate", payload);
        const recipe = res.data;

        setMessages(prev => {
          const updated = [...prev, { role: "assistant", type: "recipe", recipe }];
          saveChatHistory(userId, updated);
          return updated;
        });

      } else {
        const res = await API.post("/chat/ask", { message: userInput });
        const reply = res.data.reply;

        setMessages(prev => {
          const updated = [...prev, { role: "assistant", text: reply }];
          saveChatHistory(userId, updated);
          return updated;
        });

      }
    } catch (err) {
      showError(err, "Failed to get AI response");
      setMessages(prev => [
        ...prev,
        { role: "assistant", text: "❌ Something went wrong. Try again." }
      ]);
    }

    stopDotAnimation();
    setLoading(false);
  };

  const renderItem = ({ item }) => (
    <ChatBubble
      role={item.role}
      text={item.text}
      type={item.type}
      recipe={item.recipe}
    >
      {item.type === "recipe" && <RecipeDetailCard recipe={item.recipe} />}
    </ChatBubble>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "android" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "android" ? 10 : 0}>
      <View style={{ flex: 1 }}>
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderItem}
          keyExtractor={(_, index) => index.toString()}
          contentContainerStyle={styles.listContainer}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={loading ? (
            <View style={[styles.botBubble, { paddingVertical: 10, paddingHorizontal: 15, alignSelf: 'flex-start', marginLeft: 15 }]}>
              <Animated.Text
                style={{
                  fontSize: theme.typography.fontSizes.xl,
                  color: theme.colors.text.primary,
                  transform: [
                    {
                      scale: dot.interpolate({
                        inputRange: [0, 0.5, 1],
                        outputRange: [0.8, 1.1, 0.8]
                      })
                    }
                  ],
                  opacity: dot.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.5, 1]
                  })
                }}>
                ● ● ●
              </Animated.Text>
            </View>
          ) : null}
        />

        {/* Input bar */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Ask something... or enter ingredients"
            placeholderTextColor={theme.colors.text.muted}
            value={input}
            onChangeText={setInput}
            multiline
            minHeight={45}
            maxHeight={120}
          />
          <TouchableOpacity
            style={styles.sendBtn}
            onPress={sendMessage}
            disabled={loading}>
            <Ionicons name="send" size={22} color={theme.colors.card} />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    paddingHorizontal: 15,
    paddingBottom: 10,
    flexGrow: 1,
  },
  inputContainer: {
    flexDirection: "row",
    padding: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
  },
  input: {
    flex: 1,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  sendBtn: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.md,
    marginLeft: theme.spacing.sm,
    borderRadius: theme.borderRadius.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  botBubble: {
    backgroundColor: theme.colors.card,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.lg,
    borderTopLeftRadius: 2,
    marginTop: 5,
  },
});

