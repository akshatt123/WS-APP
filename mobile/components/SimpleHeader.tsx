import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";
import { useTheme } from "@/lib/theme";

const SimpleHeader = ({ title }: { title: string }) => {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center px-5 pb-4 pt-2">
      <TouchableOpacity
        onPress={() => router.back()}
        className="h-10 w-10 items-center justify-center rounded-full"
        activeOpacity={0.7}
      >
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text
        className="ml-1 text-text-primary"
        style={{ fontSize: 18, fontWeight: "600", letterSpacing: 0.5 }}
      >
        {title}
      </Text>
    </View>
  );
};

export default SimpleHeader;
