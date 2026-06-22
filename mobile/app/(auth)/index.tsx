import AuthInput from "@/components/AuthInput";
import SafeScreen from "@/components/SafeScreen";
import useSocialAuth from "@/hooks/useSocialAuth";
import { useTheme } from "@/lib/theme";
import { useSignIn } from "@clerk/clerk-expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function SignInScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { signIn, setActive, isLoaded } = useSignIn();
  const { loadingStrategy, handleSocialAuth } = useSocialAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSignIn = async () => {
    if (!isLoaded) return;
    if (!email.trim() || !password) {
      Alert.alert("Missing details", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const attempt = await signIn.create({ identifier: email.trim(), password });
      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Almost there", "Additional verification is required to sign in.");
      }
    } catch (err: any) {
      Alert.alert("Sign in failed", err?.errors?.[0]?.message || "Check your email and password and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
          <View className="mb-8 items-center">
            <Image source={require("@/assets/images/auth-image.png")} style={{ width: 140, height: 140 }} resizeMode="contain" />
            <Text className="mt-2 text-text-primary" style={{ fontSize: 26, fontWeight: "300", letterSpacing: 6 }}>GEMSTORE</Text>
            <Text className="mt-2 text-text-secondary" style={{ fontSize: 14 }}>Welcome back — sign in to continue</Text>
          </View>

          <AuthInput label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" icon="mail-outline" keyboardType="email-address" />
          <AuthInput label="Password" value={password} onChangeText={setPassword} placeholder="Your password" icon="lock-closed-outline" secure />

          <Link href="/(auth)/forgot-password" asChild>
            <TouchableOpacity className="mb-5 self-end">
              <Text style={{ fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>Forgot password?</Text>
            </TouchableOpacity>
          </Link>

          <TouchableOpacity
            className="h-[54px] items-center justify-center rounded-2xl bg-primary"
            activeOpacity={0.88}
            onPress={onSignIn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.primaryFg} />
            ) : (
              <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>SIGN IN</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View className="my-6 flex-row items-center">
            <View className="h-px flex-1 bg-border" />
            <Text className="mx-3 text-text-tertiary" style={{ fontSize: 12 }}>OR</Text>
            <View className="h-px flex-1 bg-border" />
          </View>

          {/* Social */}
          <View className="gap-3">
            <SocialButton label="Continue with Google" image={require("@/assets/images/google.png")} loading={loadingStrategy === "oauth_google"} onPress={() => handleSocialAuth("oauth_google")} />
            <SocialButton label="Continue with Apple" image={require("@/assets/images/apple.png")} loading={loadingStrategy === "oauth_apple"} onPress={() => handleSocialAuth("oauth_apple")} />
          </View>

          <View className="mt-8 flex-row justify-center">
            <Text className="text-text-secondary" style={{ fontSize: 14 }}>New here? </Text>
            <Link href="/(auth)/sign-up" asChild>
              <TouchableOpacity>
                <Text style={{ fontSize: 14, fontWeight: "700", color: colors.textPrimary }}>Create an account</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}

function SocialButton({ label, image, loading, onPress }: { label: string; image: any; loading: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      className="h-[52px] flex-row items-center justify-center rounded-2xl border border-border bg-surface"
      activeOpacity={0.8}
      onPress={onPress}
      disabled={loading}
    >
      {loading ? (
        <ActivityIndicator color={colors.textPrimary} />
      ) : (
        <>
          <Image source={image} style={{ width: 22, height: 22, marginRight: 10 }} resizeMode="contain" />
          <Text className="text-text-primary" style={{ fontSize: 15, fontWeight: "500" }}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
