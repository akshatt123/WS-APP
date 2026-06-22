import { View, Text, ActivityIndicator } from "react-native";
import { useTheme } from "@/lib/theme";

interface LoadingStateProps {
  message?: string;
  color?: string;
}

const LoadingState = ({ message = "Loading...", color }: LoadingStateProps) => {
  const { colors } = useTheme();
  return (
    <View className="flex-1 bg-background items-center justify-center">
      <ActivityIndicator size={"large"} color={color ?? colors.textPrimary} />
      <Text className="text-text-secondary mt-4">{message}</Text>
    </View>
  );
};

export default LoadingState;
