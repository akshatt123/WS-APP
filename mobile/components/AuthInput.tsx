import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { KeyboardTypeOptions, Text, TextInput, TouchableOpacity, View } from "react-native";

interface AuthInputProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  secure?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}

export default function AuthInput({
  label,
  value,
  onChangeText,
  placeholder,
  icon,
  secure,
  keyboardType,
  autoCapitalize = "none",
}: AuthInputProps) {
  const { colors } = useTheme();
  const [hidden, setHidden] = useState(!!secure);

  return (
    <View className="mb-4">
      <Text className="mb-2 text-text-secondary" style={{ fontSize: 13, fontWeight: "600" }}>
        {label}
      </Text>
      <View className="flex-row items-center rounded-2xl border border-border bg-surface px-4" style={{ height: 54 }}>
        {icon && <Ionicons name={icon} size={19} color={colors.textTertiary} style={{ marginRight: 10 }} />}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          className="flex-1 text-text-primary"
          style={{ fontSize: 15 }}
        />
        {secure && (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} className="pl-2">
            <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
