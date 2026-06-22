import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "@/lib/theme";

export default function AddressesHeader() {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center border-b border-border-light px-5 pb-4 pt-2">
      <TouchableOpacity onPress={() => router.back()} className="mr-3 h-10 w-10 items-center justify-center">
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>My Addresses</Text>
    </View>
  );
}
