import AuthInput from "@/components/AuthInput";
import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useTheme } from "@/lib/theme";
import { useSignIn } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
} from "react-native";

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { signIn, setActive, isLoaded } = useSignIn();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(false);

  const onSendCode = async () => {
    if (!isLoaded) return;
    if (!email.trim()) {
      Alert.alert("Enter email", "Please enter the email for your account.");
      return;
    }
    setLoading(true);
    try {
      await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
      setPending(true);
    } catch (err: any) {
      Alert.alert("Couldn't send code", err?.errors?.[0]?.message || "Check the email address and try again.");
    } finally {
      setLoading(false);
    }
  };

  const onReset = async () => {
    if (!isLoaded) return;
    if (!code.trim() || password.length < 8) {
      Alert.alert("Check your details", "Enter the code and a new password of at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const attempt = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code: code.trim(),
        password,
      });
      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        router.replace("/(tabs)");
      } else {
        Alert.alert("Almost there", "Additional steps are required. Please try again.");
      }
    } catch (err: any) {
      Alert.alert("Reset failed", err?.errors?.[0]?.message || "That code didn't work. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen>
      <SimpleHeader title="Reset password" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          {pending ? (
            <>
              <Text className="mb-1 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>Enter the code</Text>
              <Text className="mb-6 text-text-secondary" style={{ fontSize: 14, lineHeight: 20 }}>
                We emailed a 6-digit code to {email}. Enter it with your new password.
              </Text>
              <AuthInput label="Verification code" value={code} onChangeText={setCode} placeholder="123456" icon="keypad-outline" keyboardType="number-pad" />
              <AuthInput label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" icon="lock-closed-outline" secure />
              <TouchableOpacity className="mt-2 h-[54px] items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88} onPress={onReset} disabled={loading}>
                {loading ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>RESET PASSWORD</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text className="mb-1 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>Forgot password?</Text>
              <Text className="mb-6 text-text-secondary" style={{ fontSize: 14 }}>Enter your email and we'll send you a reset code.</Text>
              <AuthInput label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" icon="mail-outline" keyboardType="email-address" />
              <TouchableOpacity className="mt-2 h-[54px] items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88} onPress={onSendCode} disabled={loading}>
                {loading ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>SEND RESET CODE</Text>}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
