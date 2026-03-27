import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { saveUserSession } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";

export default function Login({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  // FINAL WORKING LOGIN FUNCTION
  const handleLogin = async () => {
    if (!email || !password) {
      showError(null, "Please fill all fields");
      return;
    }

    try {
      setLoading(true);

      // 1. Login (correct endpoint)
      const res = await API.post("/users/login", { email, password });
      const token = res.data.token;

      if (!token) {
        showError(null, "Invalid login response");
        setLoading(false);
        return;
      }

      // 2. Add token to headers immediately for next request
      API.defaults.headers.common["Authorization"] = "Bearer " + token;

      // 3. Fetch profile
      const profileRes = await API.get("/users/me");

      // 4. Save token and profile simultaneously in one batch key
      await saveUserSession({
        token,
        profile: profileRes.data,
        userId: profileRes.data.userId
      });

      setLoading(false);
      showSuccess("Welcome back!");
      navigation.replace("Main");

    } catch (err) {
      setLoading(false);
      showError(err, "Login failed. Check email or password.");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Text style={styles.title}>Welcome Back!</Text>
        <Text style={styles.subtitle}>Sign in to continue your journey.</Text>

        <TextInput
          style={styles.input}
          placeholder="Email Address"
          placeholderTextColor={theme.colors.text.muted}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, { flex: 1, marginVertical: 0 }]}
            placeholder="Password"
            placeholderTextColor={theme.colors.text.muted}
            secureTextEntry={!showPass}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            onPress={() => setShowPass(!showPass)}
            style={styles.eyeButton}
          >
            <Ionicons
              name={showPass ? "eye-outline" : "eye-off-outline"}
              size={24}
              color={theme.colors.text.muted}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
              <ActivityIndicator color={theme.colors.card} />
              <Text style={[styles.buttonText, { marginLeft: theme.spacing.sm }]}>Signing you in...</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>Log In</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Register")}
          style={styles.registerLink}
        >
          <Text style={styles.registerText}>
            Don't have an account?{" "}
            <Text style={styles.registerLinkText}>Register</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: theme.spacing.xl,
    justifyContent: "center",
    backgroundColor: theme.colors.background,
  },
  title: {
    fontSize: theme.typography.fontSizes.xxl,
    fontWeight: theme.typography.fontWeights.heavy,
    color: theme.colors.primary,
    marginBottom: theme.spacing.sm,
  },
  subtitle: {
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.muted,
    marginBottom: theme.spacing.xxl,
  },
  input: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginVertical: theme.spacing.sm,
    fontSize: theme.typography.fontSizes.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text.primary,
  },
  passwordRow: {
    flexDirection: "row",
    alignItems: "center",
    position: "relative",
    marginVertical: theme.spacing.sm,
  },
  eyeButton: {
    position: "absolute",
    right: 18,
    padding: 5,
    zIndex: 1,
  },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginTop: theme.spacing.xl,
    elevation: 8,
  },
  buttonText: {
    color: theme.colors.card,
    textAlign: "center",
    fontWeight: theme.typography.fontWeights.bold,
    fontSize: theme.typography.fontSizes.lg,
  },
  registerLink: {
    marginTop: theme.spacing.xxl,
    alignSelf: "center",
  },
  registerText: {
    fontSize: theme.typography.fontSizes.sm,
    color: theme.colors.text.primary,
  },
  registerLinkText: {
    fontWeight: "bold",
    color: theme.colors.secondary,
  },
});
