import AuthInput from "@/components/AuthInput";
import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useTheme } from "@/lib/theme";
import { useSignUp } from "@clerk/clerk-expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function SignUpScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { signUp, setActive, isLoaded } = useSignUp();

  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [loading, setLoading] = useState(false);

  const onCreate = async () => {
    if (!isLoaded) return;
    if (!email.trim() || password.length < 8) {
      Alert.alert("Check your details", "Enter a valid email and a password of at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await signUp.create({ emailAddress: email.trim(), password, firstName: firstName.trim() || undefined });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
    } catch (err: any) {
      Alert.alert("Sign up failed", err?.errors?.[0]?.message || "Could not create your account. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const onVerify = async () => {
    if (!isLoaded) return;
    if (!code.trim()) {
      Alert.alert("Enter code", "Please enter the 6-digit code we emailed you.");
      return;
    }
    setLoading(true);
    try {
      const attempt = await signUp.attemptEmailAddressVerification({ code: code.trim() });
      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Verification incomplete", "Please try again.");
      }
    } catch (err: any) {
      Alert.alert("Invalid code", err?.errors?.[0]?.message || "That code didn't work. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen>
      <SimpleHeader title={pendingVerification ? "Verify email" : "Create account"} />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          {pendingVerification ? (
            <>
              <Text className="mb-1 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>Check your inbox</Text>
              <Text className="mb-6 text-text-secondary" style={{ fontSize: 14, lineHeight: 20 }}>
                We sent a 6-digit code to {email}. Enter it below to finish creating your account.
              </Text>
              <AuthInput label="Verification code" value={code} onChangeText={setCode} placeholder="123456" icon="keypad-outline" keyboardType="number-pad" />
              <TouchableOpacity className="mt-2 h-[54px] items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88} onPress={onVerify} disabled={loading}>
                {loading ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>VERIFY & CONTINUE</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text className="mb-1 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>Join Gemstore</Text>
              <Text className="mb-6 text-text-secondary" style={{ fontSize: 14 }}>Create an account to start shopping.</Text>
              <AuthInput label="First name" value={firstName} onChangeText={setFirstName} placeholder="Your name" icon="person-outline" autoCapitalize="words" />
              <AuthInput label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" icon="mail-outline" keyboardType="email-address" />
              <AuthInput label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" icon="lock-closed-outline" secure />
              <TouchableOpacity className="mt-2 h-[54px] items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88} onPress={onCreate} disabled={loading}>
                {loading ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>CREATE ACCOUNT</Text>}
              </TouchableOpacity>

              <View className="mt-6 flex-row justify-center">
                <Text className="text-text-secondary" style={{ fontSize: 14 }}>Already have an account? </Text>
                <Link href="/(auth)" asChild>
                  <TouchableOpacity>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: colors.textPrimary }}>Sign in</Text>
                  </TouchableOpacity>
                </Link>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
