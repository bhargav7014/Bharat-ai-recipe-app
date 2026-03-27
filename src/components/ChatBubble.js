import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { theme } from "../theme/theme";

export default function ChatBubble({ role, text, type, recipe, children }) {
  const isUser = role === "user";

  return (
    <View
      style={[
        styles.chatBubble,
        isUser ? styles.userBubble : styles.botBubble,
        type === "recipe" ? styles.recipeBubbleMargin : null,
      ]}
    >
      {type === "recipe" ? (
        children // Pass RecipeCard as children
      ) : (
        <Text
          style={{
            color: isUser ? theme.colors.card : theme.colors.text.primary,
            fontSize: theme.typography.fontSizes.md,
          }}
        >
          {text}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chatBubble: {
    maxWidth: "85%",
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.lg,
    marginVertical: theme.spacing.xs,
  },
  userBubble: {
    backgroundColor: theme.colors.primary,
    alignSelf: "flex-end",
    borderTopRightRadius: 2,
  },
  botBubble: {
    backgroundColor: theme.colors.card,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderTopLeftRadius: 2,
  },
  recipeBubbleMargin: {
    marginVertical: theme.spacing.sm,
    borderColor: "transparent",
    padding: 0,
  },
});
