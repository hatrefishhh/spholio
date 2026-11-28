import { ThemeButton } from '@/components/social/ThemeButton';
import { signIn, signUp } from '@/services/social';
import { APP_NAME } from '@/theme/social-theme';
import type { ThemeProps } from '@/types/social';
import {
  useState
} from "react";
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
export function AuthScreen({
  darkMode,
  toggleTheme,
  colors,
  styles,
}: ThemeProps) {
  const [isRegister, setIsRegister]=
    useState(false);
  const [email, setEmail]=useState("");
  const [username, setUsername]=useState("");
  const [password, setPassword]=useState("");
  const [loading, setLoading]=useState(false);
  const handleAuth=async () => {
    const cleanEmail=email.trim().toLowerCase();
    const cleanUsername=username.trim().toLowerCase();
    if(!cleanEmail||!password) {
      Alert.alert(
        "Missing information",
        "Please enter your email and password."
      );
      return;
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      Alert.alert(
        "Invalid email",
        "Please enter a valid email address."
      );
      return;
    }
    if(isRegister) {
      if(!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
        Alert.alert(
          "Invalid username",
          "Use 3–20 lowercase letters, numbers, or underscores."
        );
        return;
      }
      if(password.length<8) {
        Alert.alert(
          "Weak password",
          "Your password must contain at least 8 characters."
        );
        return;
      }
    }
    if(loading) return;
    setLoading(true);
    try {
      if(isRegister) {
        const { data, error }=
          await signUp(cleanEmail, password, cleanUsername);
        if(error) {
          Alert.alert("Sign up failed", error.message);
          return;
        }
        if(!data.session) {
          Alert.alert(
            "Check your inbox",
            "If email confirmation is enabled, please verify your email before signing in."
          );
          setIsRegister(false);
        }
      } else {
        const { error }=
          await signIn(cleanEmail, password);
        if(error) {
          Alert.alert("Sign in failed", error.message);
        }
      }
    } catch(error) {
      Alert.alert(
        "Something went wrong",
        error instanceof Error
          ? error.message
          :"Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.authContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.authThemeRow}>
          <ThemeButton
            darkMode={darkMode}
            toggleTheme={toggleTheme}
            colors={colors}
            styles={styles}
          />
        </View>
        <Text style={styles.brandTitle}>
          {APP_NAME}
        </Text>
        <Text style={styles.subtitle}>
          {isRegister
            ? "Create your account to get started."
            :"Welcome back."}
        </Text>
        <View style={styles.form}>
          <Text style={styles.label}>
            Email address
          </Text>
          <TextInput
            style={styles.textField}
            placeholder="you@example.com"
            placeholderTextColor={colors.placeholder}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardAppearance={
              darkMode? "dark":"light"
            }
          />
          {isRegister&&(
            <>
              <Text style={styles.label}>
                Username
              </Text>
              <TextInput
                style={styles.textField}
                placeholder="Choose a username"
                placeholderTextColor={colors.placeholder}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                keyboardAppearance={
                  darkMode? "dark":"light"
                }
              />
            </>
          )}
          <Text style={styles.label}>
            Password
          </Text>
          <TextInput
            style={styles.textField}
            placeholder="Enter your password"
            placeholderTextColor={colors.placeholder}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            keyboardAppearance={
              darkMode? "dark":"light"
            }
          />
          <TouchableOpacity
            style={[
              styles.primaryButton,
              loading&&styles.disabledButton,
            ]}
            onPress={handleAuth}
            disabled={loading}
          >
            <Text style={styles.primaryButtonText}>
              {loading
                ? "Please wait..."
                :isRegister
                  ? "Create account"
                  :"Sign in"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setIsRegister(!isRegister)}
            disabled={loading}
          >
            <Text style={styles.switchText}>
              {isRegister
                ? "Already have an account? Sign in"
                :"New here? Create an account"}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

