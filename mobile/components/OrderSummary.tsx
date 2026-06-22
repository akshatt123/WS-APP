import { View, Text } from "react-native";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";

interface OrderSummaryProps {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
}

export default function OrderSummary({ subtotal, shipping, tax, total }: OrderSummaryProps) {
  const { colors } = useTheme();
  return (
    <View className="mt-6 px-5">
      <View className="rounded-2xl border border-border bg-surface p-5">
        <Text
          style={{ fontSize: 13, fontWeight: "500", letterSpacing: 2, color: colors.textPrimary, textTransform: "uppercase", marginBottom: 20 }}
        >
          Summary
        </Text>

        <View>
          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-text-secondary">Product price</Text>
            <Text className="text-sm text-text-primary">{formatPrice(subtotal)}</Text>
          </View>

          <View className="my-4 h-px bg-border-light" />

          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-text-secondary">Shipping</Text>
            <Text className="text-sm text-text-primary">
              {shipping === 0 ? "Freeship" : formatPrice(shipping)}
            </Text>
          </View>

          <View className="my-4 h-px bg-border-light" />

          <View className="flex-row items-center justify-between">
            <Text className="text-sm text-text-secondary">Tax</Text>
            <Text className="text-sm text-text-primary">{formatPrice(tax)}</Text>
          </View>

          <View className="my-4 h-px bg-border-light" />

          <View className="flex-row items-center justify-between">
            <Text className="text-base font-medium text-text-primary">Subtotal</Text>
            <Text className="text-xl font-semibold text-text-primary">{formatPrice(total)}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}
