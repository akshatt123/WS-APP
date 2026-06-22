import SafeScreen from "@/components/SafeScreen";
import { useSidebar } from "@/components/Sidebar";
import useCart from "@/hooks/useCart";
import useWishlist from "@/hooks/useWishlist";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useUser } from "@clerk/clerk-expo";
import { Image } from "expo-image";
import { Href, router } from "expo-router";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

type MenuItem = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  action: Href | "sign-out" | null;
};

const SECTIONS: { heading: string; items: MenuItem[] }[] = [
  {
    heading: "Shopping",
    items: [
      { icon: "cube-outline", title: "My Orders", subtitle: "Track & manage orders", action: "/orders" },
      { icon: "heart-outline", title: "My Wishlist", subtitle: "Your saved favourites", action: "/wishlist" },
      { icon: "location-outline", title: "Addresses", subtitle: "Manage delivery addresses", action: "/addresses" },
      { icon: "card-outline", title: "Payment Methods", subtitle: "Cards & wallets", action: null },
    ],
  },
  {
    heading: "Preferences",
    items: [
      { icon: "shield-checkmark-outline", title: "Privacy & Security", action: "/privacy-security" },
      { icon: "headset-outline", title: "Support", action: "/support" },
      { icon: "information-circle-outline", title: "About us", action: "/about" },
    ],
  },
];

const ProfileScreen = () => {
  const { colors } = useTheme();
  const sidebar = useSidebar();
  const { signOut } = useAuth();
  const { user } = useUser();
  const { wishlistCount } = useWishlist();
  const { cartItemCount } = useCart();

  const handlePress = (action: MenuItem["action"]) => {
    if (!action) {
      Alert.alert("Coming soon", "This feature will be available shortly.");
      return;
    }
    if (action === "sign-out") return signOut();
    router.push(action);
  };

  return (
    <SafeScreen>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
        {/* Header */}
        <View className="flex-row items-center justify-between px-5 pt-3">
          <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 justify-center" onPress={sidebar.open}>
            <Ionicons name="menu-outline" size={28} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={{ fontSize: 16, fontWeight: "600", letterSpacing: 2, color: colors.textPrimary, textTransform: "uppercase" }}>
            Account
          </Text>
          <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 items-center justify-center" onPress={() => router.push("/privacy-security")}>
            <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Profile card */}
        <View className="mx-5 mt-4 flex-row items-center rounded-3xl border border-border bg-surface p-4">
          <Image
            source={user?.imageUrl || require("@/assets/images/auth-image.png")}
            style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.backgroundLighter }}
            contentFit="cover"
            transition={200}
          />
          <View className="ml-4 flex-1">
            <Text className="text-text-primary" style={{ fontSize: 17, fontWeight: "700" }} numberOfLines={1}>
              {user?.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : "Westside Customer"}
            </Text>
            <Text className="mt-0.5 text-text-secondary" style={{ fontSize: 13 }} numberOfLines={1}>
              {user?.emailAddresses?.[0]?.emailAddress || "customer@westside.com"}
            </Text>
          </View>
        </View>

        {/* Quick stats */}
        <View className="mx-5 mt-3 flex-row gap-3">
          <Stat label="Wishlist" value={wishlistCount} icon="heart-outline" colors={colors} onPress={() => router.push("/wishlist")} />
          <Stat label="Bag" value={cartItemCount} icon="bag-outline" colors={colors} onPress={() => router.push("/(tabs)/cart")} />
          <Stat label="Orders" value={"›"} icon="cube-outline" colors={colors} onPress={() => router.push("/orders")} />
        </View>

        {/* Sections */}
        {SECTIONS.map((section) => (
          <View key={section.heading} className="mt-7 px-5">
            <Text className="mb-3 text-text-tertiary" style={{ fontSize: 12, fontWeight: "600", letterSpacing: 1.5, textTransform: "uppercase" }}>
              {section.heading}
            </Text>
            <View className="overflow-hidden rounded-2xl border border-border bg-surface">
              {section.items.map((item, i) => (
                <TouchableOpacity
                  key={item.title}
                  activeOpacity={0.7}
                  onPress={() => handlePress(item.action)}
                  className="flex-row items-center px-4"
                  style={{ height: 60, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.borderLight }}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-background">
                    <Ionicons name={item.icon} size={18} color={colors.textPrimary} />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-text-primary" style={{ fontSize: 15, fontWeight: "500" }}>{item.title}</Text>
                    {item.subtitle && (
                      <Text className="mt-0.5 text-text-tertiary" style={{ fontSize: 12 }}>{item.subtitle}</Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Log out */}
        <View className="mt-7 px-5">
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => signOut()}
            className="flex-row items-center justify-center rounded-2xl border border-border py-4"
          >
            <Ionicons name="log-out-outline" size={20} color={colors.red} />
            <Text className="ml-2" style={{ fontSize: 15, fontWeight: "600", color: colors.red }}>Log out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeScreen>
  );
};

function Stat({
  label,
  value,
  icon,
  colors,
  onPress,
}: {
  label: string;
  value: number | string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: ReturnType<typeof useTheme>["colors"];
  onPress: () => void;
}) {
  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} className="flex-1 items-center rounded-2xl border border-border bg-surface py-4">
      <Ionicons name={icon} size={20} color={colors.textPrimary} />
      <Text className="mt-1.5 text-text-primary" style={{ fontSize: 16, fontWeight: "700" }}>{value}</Text>
      <Text className="text-text-tertiary" style={{ fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default ProfileScreen;
