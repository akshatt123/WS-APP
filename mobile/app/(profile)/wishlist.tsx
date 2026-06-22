import SafeScreen from "@/components/SafeScreen";
import useCart from "@/hooks/useCart";
import useWishlist from "@/hooks/useWishlist";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ActivityIndicator, Alert, Dimensions, Share, Text, TouchableOpacity, View } from "react-native";
import { ScrollView } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = (SCREEN_W - 40 - 14) / 2;

function Header({ count }: { count?: number }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center border-b border-border-light px-5 pb-4 pt-2">
      <TouchableOpacity onPress={() => router.back()} className="mr-3 h-10 w-10 items-center justify-center">
        <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
      </TouchableOpacity>
      <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>Wishlist</Text>
      {count !== undefined && (
        <Text className="ml-auto text-text-secondary" style={{ fontSize: 13 }}>
          {count} {count === 1 ? "item" : "items"}
        </Text>
      )}
    </View>
  );
}

function WishlistCard({
  item,
  onAdd,
  onRemove,
  adding,
  colors,
}: {
  item: Product;
  onAdd: () => void;
  onRemove: () => void;
  adding: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const sizes = item.sizes
    ? item.sizes.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4).join(" · ")
    : "Free Size";

  const onShare = () =>
    Share.share({
      message: `${item.name} — ${formatPrice(item.price)}\nCheck it out on Gemstore:\n${item.images?.[0] || ""}`,
    }).catch(() => {});

  return (
    <View style={{ width: CARD_W }} className="mb-4">
      <TouchableOpacity activeOpacity={0.88} onPress={() => router.push(`/product/${item._id}`)}>
        <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: "100%", aspectRatio: 0.8 }}>
          <Image source={item.images[0]} style={{ width: "100%", height: "100%" }} contentFit="cover" />
          <TouchableOpacity onPress={onShare} className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-background/90" activeOpacity={0.8}>
            <Ionicons name="share-social-outline" size={16} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>

      <Text className="mt-2 text-text-primary" style={{ fontSize: 13, fontWeight: "600" }} numberOfLines={1}>{item.name}</Text>
      <Text className="mt-0.5 text-text-tertiary" style={{ fontSize: 11 }} numberOfLines={1}>
        {item.description || item.brandName || item.subcategory || item.category}
      </Text>
      <View className="mt-1 flex-row items-center justify-between">
        <Text className="text-text-primary" style={{ fontSize: 15, fontWeight: "700" }}>{formatPrice(item.price)}</Text>
        <Text className="text-text-tertiary" style={{ fontSize: 11 }} numberOfLines={1}>{sizes}</Text>
      </View>

      <View className="mt-2 flex-row items-center">
        <TouchableOpacity onPress={onAdd} disabled={adding} activeOpacity={0.85} className="h-10 flex-1 flex-row items-center justify-center rounded-xl bg-primary">
          {adding ? (
            <ActivityIndicator size="small" color={colors.primaryFg} />
          ) : (
            <>
              <Ionicons name="bag-add-outline" size={15} color={colors.primaryFg} />
              <Text style={{ marginLeft: 6, fontSize: 12, fontWeight: "700", color: colors.primaryFg }}>Add to bag</Text>
            </>
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={onRemove} activeOpacity={0.8} className="ml-2 h-10 w-10 items-center justify-center rounded-xl border border-border">
          <Ionicons name="trash-outline" size={16} color={colors.red} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function WishlistScreen() {
  const { colors } = useTheme();
  const { wishlist, isLoading, isError, removeFromWishlist } = useWishlist();
  const { addToCart, isAddingToCart } = useCart();

  const handleRemove = (productId: string, productName: string) => {
    Alert.alert("Remove from wishlist", `Remove ${productName}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeFromWishlist(productId) },
    ]);
  };

  const handleAdd = (productId: string, productName: string) => {
    addToCart(
      { productId, quantity: 1 },
      {
        onSuccess: () => Alert.alert("Added", `${productName} added to your bag.`),
        onError: (e: any) => Alert.alert("Error", e?.response?.data?.error || "Failed to add to cart"),
      }
    );
  };

  if (isLoading) {
    return (
      <SafeScreen>
        <Header />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <Text className="mt-4 text-text-secondary">Loading wishlist…</Text>
        </View>
      </SafeScreen>
    );
  }

  if (isError) {
    return (
      <SafeScreen>
        <Header />
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="alert-circle-outline" size={56} color={colors.red} />
          <Text className="mt-4 text-text-primary" style={{ fontSize: 18, fontWeight: "600" }}>Failed to load wishlist</Text>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen>
      <Header count={wishlist.length} />
      {wishlist.length === 0 ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="heart-outline" size={72} color={colors.textTertiary} />
          <Text className="mt-4 text-text-primary" style={{ fontSize: 18, fontWeight: "600" }}>Your wishlist is empty</Text>
          <Text className="mt-2 text-center text-text-secondary">Start adding products you love!</Text>
          <TouchableOpacity className="mt-6 rounded-2xl bg-primary px-8 py-3.5" activeOpacity={0.85} onPress={() => router.push("/(tabs)")}>
            <Text style={{ color: colors.primaryFg, fontSize: 14, fontWeight: "600" }}>Browse products</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          <View className="flex-row flex-wrap justify-between px-5 pt-4">
            {wishlist.map((item) => (
              <WishlistCard
                key={item._id}
                item={item}
                colors={colors}
                adding={isAddingToCart}
                onAdd={() => handleAdd(item._id, item.name)}
                onRemove={() => handleRemove(item._id, item.name)}
              />
            ))}
          </View>
        </ScrollView>
      )}
    </SafeScreen>
  );
}
