import AuthInput from "@/components/AuthInput";
import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useTheme } from "@/lib/theme";
import { useUser } from "@clerk/clerk-expo";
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

export default function ChangePasswordScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const { user } = useUser();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const onSave = async () => {
    if (!user) return;
    if (newPassword.length < 8) {
      Alert.alert("Weak password", "Your new password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert("Passwords don't match", "Please re-enter your new password.");
      return;
    }
    setLoading(true);
    try {
      await user.updatePassword({ currentPassword, newPassword });
      Alert.alert("Password updated", "Your password has been changed successfully.", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert("Couldn't update", err?.errors?.[0]?.message || "Check your current password and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeScreen>
      <SimpleHeader title="Change password" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
        <ScrollView contentContainerStyle={{ padding: 24 }} keyboardShouldPersistTaps="handled">
          <Text className="mb-6 text-text-secondary" style={{ fontSize: 14, lineHeight: 20 }}>
            Enter your current password, then choose a new one.
          </Text>
          <AuthInput label="Current password" value={currentPassword} onChangeText={setCurrentPassword} placeholder="Current password" icon="lock-closed-outline" secure />
          <AuthInput label="New password" value={newPassword} onChangeText={setNewPassword} placeholder="At least 8 characters" icon="key-outline" secure />
          <AuthInput label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Re-enter new password" icon="key-outline" secure />
          <TouchableOpacity className="mt-2 h-[54px] items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88} onPress={onSave} disabled={loading}>
            {loading ? <ActivityIndicator color={colors.primaryFg} /> : <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>UPDATE PASSWORD</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
