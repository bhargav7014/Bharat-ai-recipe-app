import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { supabase } from "../api/supabase";
import { saveUserSession } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";

export default function Register({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  // EMAIL VALIDATION
  const validateEmail = (email) => {
    return email.includes("@") && email.includes(".");
  };

  // PASSWORD VALIDATION (Medium)
  const validatePassword = (password) => {
    const hasMin = password.length >= 8;
    const hasNum = /\d/.test(password);
    const hasLetter = /[A-Za-z]/.test(password);
    return hasMin && hasNum && hasLetter;
  };

  const register = async () => {
    if (!email || !password || !confirm) {
      showError(null, "Please fill all fields");
      return;
    }

    if (!validateEmail(email)) {
      showError(null, "Email must contain '@' and a '.'");
      return;
    }

    if (!validatePassword(password)) {
      showError(null, "Password must be at least 8 characters long, contain a number and a letter.");
      return;
    }

    if (password !== confirm) {
      showError(null, "Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      // 1. REGISTER USER WITH SUPABASE AUTH
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        setLoading(false);
        showError(error, error.message || "Registration failed. Try different email.");
        return;
      }

      // Check for active session
      let token = data.session?.access_token;

      if (!token) {
        const loginRes = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginRes.data?.session) {
          token = loginRes.data.session.access_token;
        }
      }

      if (token) {
        API.defaults.headers.common["Authorization"] = "Bearer " + token;

        let profile;
        try {
          const profileRes = await API.get("/users/me");
          profile = profileRes.data;
        } catch (pErr) {
          profile = {
            id: data.user.id,
            userId: `USER-${data.user.id.substring(0, 8)}`,
            email: data.user.email,
            preferences: { diet: "Veg", spiceLevel: "Medium" },
          };
        }

        await saveUserSession({
          token,
          profile,
          userId: profile.userId,
        });

        setLoading(false);
        showSuccess("Registration successful!");
        navigation.replace("Main");
      } else {
        setLoading(false);
        showSuccess("Registration successful! Please check your email to confirm your account.");
        navigation.navigate("Login");
      }
    } catch (err) {
      setLoading(false);
      showError(err, "Registration failed. Try different email.");
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={theme.colors.background} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoEmoji}>✨</Text>
            </View>
            <Text style={styles.brandTitle}>CookMitra AI</Text>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Join thousands of Indian food lovers cooking smart with AI.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.formCard}>
            {/* Email Field */}
            <Text style={styles.inputLabel}>Email Address</Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={20} color={theme.colors.text.muted} />
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                placeholderTextColor={theme.colors.text.muted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            {/* Password Field */}
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.colors.text.muted} />
              <TextInput
                style={styles.input}
                placeholder="Create password (min 8 chars)"
                placeholderTextColor={theme.colors.text.muted}
                secureTextEntry={!showPass}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPass(!showPass)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showPass ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={theme.colors.text.muted}
                />
              </TouchableOpacity>
            </View>

            {/* Confirm Password Field */}
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <View style={styles.inputRow}>
              <Ionicons name="shield-checkmark-outline" size={20} color={theme.colors.text.muted} />
              <TextInput
                style={styles.input}
                placeholder="Re-enter password"
                placeholderTextColor={theme.colors.text.muted}
                secureTextEntry={!showConfirm}
                value={confirm}
                onChangeText={setConfirm}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(!showConfirm)}
                style={styles.eyeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={showConfirm ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={theme.colors.text.muted}
                />
              </TouchableOpacity>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={register}
              disabled={loading}
              activeOpacity={0.88}
            >
              {loading ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.buttonText}>Creating Account...</Text>
                </View>
              ) : (
                <Text style={styles.buttonText}>Get Started</Text>
              )}
            </TouchableOpacity>

            {/* Login Link */}
            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
              style={styles.loginLink}
            >
              <Text style={styles.loginText}>
                Already have an account?{" "}
                <Text style={styles.loginLinkText}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.xl,
  },
  header: {
    alignItems: "center",
    marginBottom: theme.spacing.xl,
  },
  logoBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.primaryLight,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    ...theme.shadows.subtle,
  },
  logoEmoji: {
    fontSize: 34,
  },
  brandTitle: {
    fontSize: theme.typography.fontSizes.sm,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  title: {
    fontSize: theme.typography.fontSizes.hero,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.text.primary,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 12,
  },
  formCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.xxl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  inputLabel: {
    fontSize: theme.typography.fontSizes.xs,
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.text.secondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 6,
    marginTop: 4,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.borderRadius.lg,
    paddingHorizontal: 14,
    height: 50,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  eyeBtn: {
    padding: 4,
  },
  button: {
    backgroundColor: theme.colors.primary,
    height: 52,
    borderRadius: theme.borderRadius.xl,
    justifyContent: "center",
    alignItems: "center",
    marginTop: theme.spacing.sm,
    ...theme.shadows.card,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: theme.typography.fontSizes.md,
    fontWeight: theme.typography.fontWeights.bold,
    marginLeft: 8,
  },
  loginLink: {
    marginTop: theme.spacing.lg,
    alignSelf: "center",
    paddingVertical: 4,
  },
  loginText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.secondary,
  },
  loginLinkText: {
    fontWeight: theme.typography.fontWeights.bold,
    color: theme.colors.primary,
  },
});
