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
  Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { API } from "../api/api";
import { saveUserSession } from "../storage/storage";
import { theme } from "../theme/theme";
import { showError, showSuccess } from "../utils/errorHandler";

export default function Register({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPass, setShowPass] = useState(false);;
  const [loading, setLoading] = useState(false);

  // EMAIL VALIDATION
  const validateEmail = (email) => {
    return email.includes("@") && email.includes(".");
  };

  const [showConfirm, setShowConfirm] = useState(false)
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

      // REGISTER USER
      const res = await API.post("/users/register", {
        email,
        password,
      });

      // AUTO-LOGIN
      const loginRes = await API.post("/users/login", { email, password });
      const token = loginRes.data.token;

      // ADD TOKEN TO API REQUESTS
      API.defaults.headers.common["Authorization"] = "Bearer " + token;

      // GET PROFILE
      const profileRes = await API.get("/users/me");

      await saveUserSession({
        token,
        profile: profileRes.data,
        userId: profileRes.data.userId,
      });

      setLoading(false);

      // SUCCESS MESSAGE
      showSuccess("Registration successful!");

      navigation.replace("Main");

    } catch (err) {
      setLoading(false);
      showError(err, "Registration failed. Try different email.");
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <Text style={styles.title}>Create Account 🚀</Text>
        <Text style={styles.subtitle}>Join us and start your adventure.</Text>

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
            style={[styles.input, styles.passwordInput]}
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

        <View style={styles.passwordRow}>
          <TextInput
            style={[styles.input, styles.passwordInput]}
            placeholder="Confirm Password"
            placeholderTextColor={theme.colors.text.muted}
            secureTextEntry={!showConfirm}
            onChangeText={setConfirm}
          />
          <TouchableOpacity
            onPress={() => setShowConfirm(!showConfirm)}
            style={styles.eyeButton}
          >
            <Ionicons
              name={showConfirm ? "eye-outline" : "eye-off-outline"}
              size={24}
              color={theme.colors.text.muted}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={register}
          disabled={loading}
        >
          {loading ? (
            <View style={{ flexDirection: "row", justifyContent: "center", alignItems: "center" }}>
              <ActivityIndicator color={theme.colors.card} />
              <Text style={[styles.buttonText, { marginLeft: theme.spacing.sm }]}>Signing you up...</Text>
            </View>
          ) : (
            <Text style={styles.buttonText}>Register</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigation.navigate("Login")}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>
            Already have an account?{" "}
            <Text style={styles.loginLinkText}>Login</Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, padding: theme.spacing.xl, justifyContent: "center", backgroundColor: theme.colors.background },
  title: { fontSize: theme.typography.fontSizes.xxl, fontWeight: theme.typography.fontWeights.heavy, color: theme.colors.primary, marginBottom: theme.spacing.sm },
  subtitle: { fontSize: theme.typography.fontSizes.md, color: theme.colors.secondary, marginBottom: theme.spacing.xxl },
  input: {
    backgroundColor: theme.colors.card,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginVertical: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    fontSize: theme.typography.fontSizes.md,
    color: theme.colors.text.primary,
  },
  passwordRow: { flexDirection: "row", alignItems: "center", position: "relative" },
  passwordInput: { flex: 1, marginVertical: 0 },
  eyeButton: { position: "absolute", right: 18, padding: 5, zIndex: 1 },
  button: {
    backgroundColor: theme.colors.primary,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    marginTop: theme.spacing.xl,
    elevation: 8,
  },
  buttonText: { color: theme.colors.card, textAlign: "center", fontSize: theme.typography.fontSizes.lg, fontWeight: theme.typography.fontWeights.bold },
  loginLink: { marginTop: theme.spacing.xxl, alignSelf: "center" },
  loginText: { fontSize: theme.typography.fontSizes.sm, color: theme.colors.text.primary },
  loginLinkText: { fontWeight: "bold", color: theme.colors.secondary },
});
