import SafeScreen from "@/components/SafeScreen";
import useCart from "@/hooks/useCart";
import useWishlist from "@/hooks/useWishlist";
import useWishlistCollections from "@/hooks/useWishlistCollections";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Modal,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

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
  onBookmark,
  adding,
  colors,
}: {
  item: Product;
  onAdd: () => void;
  onRemove: () => void;
  onBookmark: () => void;
  adding: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const sizes = item.sizes
    ? item.sizes.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4).join(" · ")
    : "Free Size";

  const onShare = () =>
    Share.share({ message: `${item.name} — ${formatPrice(item.price)}\nCheck it out on Westside:\n${item.images?.[0] || ""}` }).catch(() => {});

  return (
    <View style={{ width: CARD_W }} className="mb-4">
      <TouchableOpacity activeOpacity={0.88} onPress={() => router.push(`/product/${item._id}`)}>
        <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: "100%", aspectRatio: 0.8 }}>
          <Image source={item.images[0]} style={{ width: "100%", height: "100%" }} contentFit="cover" />
          <TouchableOpacity onPress={onBookmark} className="absolute left-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-background/90" activeOpacity={0.8}>
            <Ionicons name="bookmark-outline" size={15} color={colors.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={onShare} className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-background/90" activeOpacity={0.8}>
            <Ionicons name="share-social-outline" size={15} color={colors.textPrimary} />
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
  const { collections, names, createCollection, removeCollection, toggleItem } = useWishlistCollections();

  const [selected, setSelected] = useState<string | null>(null); // null = All
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [assignFor, setAssignFor] = useState<string | null>(null); // productId being assigned

  const shown = selected ? wishlist.filter((w) => (collections[selected] || []).includes(w._id)) : wishlist;

  const handleRemove = (productId: string, productName: string) =>
    Alert.alert("Remove from wishlist", `Remove ${productName}?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => removeFromWishlist(productId) },
    ]);

  const handleAdd = (productId: string, productName: string) =>
    addToCart(
      { productId, quantity: 1 },
      {
        onSuccess: () => Alert.alert("Added", `${productName} added to your bag.`),
        onError: (e: any) => Alert.alert("Error", e?.response?.data?.error || "Failed to add to cart"),
      }
    );

  if (isLoading) {
    return (
      <SafeScreen>
        <Header />
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.textPrimary} />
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
          {/* Collection chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 12, gap: 8 }}>
            <Chip label="All" active={!selected} colors={colors} onPress={() => setSelected(null)} />
            {names.map((n) => (
              <Chip
                key={n}
                label={`${n} (${(collections[n] || []).length})`}
                active={selected === n}
                colors={colors}
                onPress={() => setSelected(n)}
                onLongPress={() =>
                  Alert.alert("Delete collection", `Delete "${n}"? (items stay in your wishlist)`, [
                    { text: "Cancel", style: "cancel" },
                    { text: "Delete", style: "destructive", onPress: () => { removeCollection(n); if (selected === n) setSelected(null); } },
                  ])
                }
              />
            ))}
            <TouchableOpacity onPress={() => setNewOpen(true)} className="flex-row items-center rounded-full border border-dashed border-border px-4 py-2">
              <Ionicons name="add" size={15} color={colors.textPrimary} />
              <Text style={{ marginLeft: 4, fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>New</Text>
            </TouchableOpacity>
          </ScrollView>

          {shown.length === 0 ? (
            <View className="items-center px-6 py-16">
              <Ionicons name="bookmark-outline" size={40} color={colors.textTertiary} />
              <Text className="mt-3 text-text-secondary">No items in this collection yet.</Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap justify-between px-5">
              {shown.map((item) => (
                <WishlistCard
                  key={item._id}
                  item={item}
                  colors={colors}
                  adding={isAddingToCart}
                  onAdd={() => handleAdd(item._id, item.name)}
                  onRemove={() => handleRemove(item._id, item.name)}
                  onBookmark={() => (names.length ? setAssignFor(item._id) : setNewOpen(true))}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* New collection modal */}
      <Modal visible={newOpen} transparent animationType="fade" onRequestClose={() => setNewOpen(false)}>
        <View className="flex-1 items-center justify-center bg-black/50 px-8">
          <View className="w-full rounded-3xl bg-background p-6">
            <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>New collection</Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g. Summer Vibes, Work Looks"
              placeholderTextColor={colors.textTertiary}
              className="mt-4 rounded-2xl border border-border bg-surface px-4 text-text-primary"
              style={{ height: 50, fontSize: 15 }}
              autoFocus
            />
            <View className="mt-4 flex-row justify-end gap-3">
              <TouchableOpacity onPress={() => { setNewOpen(false); setNewName(""); }} className="px-4 py-2.5">
                <Text style={{ color: colors.textSecondary, fontWeight: "600" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => { if (newName.trim()) { createCollection(newName); } setNewOpen(false); setNewName(""); }}
                className="rounded-2xl bg-primary px-6 py-2.5"
              >
                <Text style={{ color: colors.primaryFg, fontWeight: "700" }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Assign-to-collection modal */}
      <Modal visible={!!assignFor} transparent animationType="slide" onRequestClose={() => setAssignFor(null)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className="rounded-t-3xl bg-background p-6" style={{ paddingBottom: 32 }}>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>Save to collection</Text>
              <TouchableOpacity onPress={() => setAssignFor(null)} className="h-9 w-9 items-center justify-center rounded-full bg-surface">
                <Ionicons name="close" size={20} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {names.map((n) => {
              const inIt = assignFor ? (collections[n] || []).includes(assignFor) : false;
              return (
                <TouchableOpacity
                  key={n}
                  onPress={() => assignFor && toggleItem(n, assignFor)}
                  className="flex-row items-center border-b border-border-light py-3.5"
                  activeOpacity={0.7}
                >
                  <Ionicons name={inIt ? "checkmark-circle" : "ellipse-outline"} size={22} color={inIt ? colors.green : colors.textTertiary} />
                  <Text className="ml-3 flex-1 text-text-primary" style={{ fontSize: 15 }}>{n}</Text>
                  <Text className="text-text-tertiary" style={{ fontSize: 12 }}>{(collections[n] || []).length}</Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity onPress={() => { setAssignFor(null); setNewOpen(true); }} className="mt-4 flex-row items-center justify-center rounded-2xl border border-dashed border-border py-3.5">
              <Ionicons name="add" size={18} color={colors.textPrimary} />
              <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "600" }}>Create new collection</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeScreen>
  );
}

function Chip({
  label,
  active,
  colors,
  onPress,
  onLongPress,
}: {
  label: string;
  active: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  onPress: () => void;
  onLongPress?: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.8}
      className={`rounded-full border px-4 py-2 ${active ? "border-primary bg-primary" : "border-border bg-surface"}`}
    >
      <Text style={{ fontSize: 13, fontWeight: "600", color: active ? colors.primaryFg : colors.textSecondary }}>{label}</Text>
    </TouchableOpacity>
  );
}
