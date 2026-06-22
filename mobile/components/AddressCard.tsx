import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Address } from "@/types";
import { useTheme } from "@/lib/theme";

interface AddressCardProps {
  address: Address;
  onEdit: (address: Address) => void;
  onDelete: (addressId: string, label: string) => void;
  isUpdatingAddress: boolean;
  isDeletingAddress: boolean;
}

const labelIcon = (label: string): keyof typeof Ionicons.glyphMap => {
  const l = label.toLowerCase();
  if (l.includes("home")) return "home-outline";
  if (l.includes("work") || l.includes("office")) return "briefcase-outline";
  return "location-outline";
};

export default function AddressCard({
  address,
  onEdit,
  onDelete,
  isUpdatingAddress,
  isDeletingAddress,
}: AddressCardProps) {
  const { colors } = useTheme();
  return (
    <View className="mb-4 rounded-2xl border border-border bg-surface p-5">
      <View className="mb-4 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <View className="h-9 w-9 items-center justify-center rounded-full bg-background">
            <Ionicons name={labelIcon(address.label)} size={18} color={colors.textPrimary} />
          </View>
          <Text className="ml-3 text-text-primary" style={{ fontSize: 16, fontWeight: "700" }}>
            {address.label}
          </Text>
        </View>
        {address.isDefault && (
          <View className="rounded-full bg-primary px-3 py-1">
            <Text style={{ color: colors.primaryFg, fontSize: 11, fontWeight: "600" }}>Default</Text>
          </View>
        )}
      </View>

      <View className="mb-4 ml-1">
        <Text className="mb-1 text-text-primary" style={{ fontSize: 14, fontWeight: "500" }}>{address.fullName}</Text>
        <Text className="mb-1 text-text-secondary" style={{ fontSize: 13, lineHeight: 20 }}>{address.streetAddress}</Text>
        <Text className="mb-1 text-text-secondary" style={{ fontSize: 13 }}>
          {address.city}, {address.state} {address.zipCode}
        </Text>
        <Text className="text-text-secondary" style={{ fontSize: 13 }}>{address.phoneNumber}</Text>
      </View>

      <View className="flex-row gap-3 border-t border-border-light pt-4">
        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center rounded-xl border border-border py-2.5"
          activeOpacity={0.7}
          onPress={() => onEdit(address)}
          disabled={isUpdatingAddress}
        >
          <Ionicons name="create-outline" size={16} color={colors.textPrimary} />
          <Text className="ml-1.5 text-text-primary" style={{ fontSize: 14, fontWeight: "500" }}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="flex-1 flex-row items-center justify-center rounded-xl border border-border py-2.5"
          activeOpacity={0.7}
          onPress={() => onDelete(address._id, address.label)}
          disabled={isDeletingAddress}
        >
          <Ionicons name="trash-outline" size={16} color={colors.red} />
          <Text className="ml-1.5" style={{ fontSize: 14, fontWeight: "500", color: colors.red }}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
