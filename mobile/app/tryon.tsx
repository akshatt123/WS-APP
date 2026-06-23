import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import useCart from "@/hooks/useCart";
import useProducts from "@/hooks/useProducts";
import useTryOnPhoto, { TryOnPhoto } from "@/hooks/useTryOnPhoto";
import { useApi } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { formatPrice } from "@/lib/utils";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import * as ScreenCapture from "expo-screen-capture";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Dimensions, FlatList, Text, TouchableOpacity, View } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");

export default function TryOnScreen() {
  const { colors } = useTheme();
  const api = useApi();
  const { category, subcategory, id } = useLocalSearchParams<{ category?: string; subcategory?: string; id?: string }>();
  const { photo, consented, loading, savePhoto, clearPhoto, giveConsent, reload } = useTryOnPhoto();
  const { addToCart, isAddingToCart } = useCart();

  // Re-read the saved photo/avatar whenever the screen regains focus (e.g. after
  // building an avatar), so a freshly created avatar is picked up.
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  // Block screen capture while on the Try-On screen (Android: screenshots are
  // blocked/blanked; iOS: screen recording blocked). On iOS screenshots can't be
  // blocked by any app, only detected — so we also show the message on a screenshot.
  ScreenCapture.usePreventScreenCapture();
  useEffect(() => {
    const sub = ScreenCapture.addScreenshotListener(() => {
      Alert.alert(
        "Hold on! 📸",
        "The screenshots are being a little unfair here. Love it? Buy it. Then click a few photos and show everyone what they're missing!"
      );
    });
    return () => sub.remove();
  }, []);

  // Scope swiping to the subcategory you came from (falls back to the category).
  const { data: products = [] } = useProducts({
    category: category || undefined,
    subcategory: subcategory || undefined,
    limit: 80,
  });

  // Always start on the product you opened, then the rest follow.
  const list = useMemo(() => {
    if (!products.length) return [];
    const start = products.find((p) => p._id === id);
    const rest = products.filter((p) => p._id !== id);
    return start ? [start, ...rest] : products;
  }, [products, id]);

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, string>>({});
  const inflight = useRef<Set<string>>(new Set());
  const [genId, setGenId] = useState<string | null>(null);

  const active = list[index];

  // Reset to the first item whenever a new product/subcategory is opened.
  useEffect(() => {
    setIndex(0);
  }, [id, subcategory, category]);

  const generate = async (pid: string, base64: string) => {
    if (inflight.current.has(pid)) return;
    inflight.current.add(pid);
    setGenId(pid);
    try {
      const { data } = await api.post("/ai/tryon", { productId: pid, personImage: base64 });
      setResults((r) => ({ ...r, [pid]: data.image }));
    } catch (e: any) {
      Alert.alert("Try-on failed", e?.response?.data?.error || "Try a clearer full-body photo.");
    } finally {
      inflight.current.delete(pid);
      setGenId((g) => (g === pid ? null : g));
    }
  };

  // Generate for the active item; regenerates after a photo change (results cleared).
  useEffect(() => {
    if (!photo || !active) return;
    if (results[active._id] || inflight.current.has(active._id)) return;
    generate(active._id, photo.base64);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active?._id, photo, results]);

  const pickPhoto = async (mode: "camera" | "library") => {
    const perm = mode === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow access to add your photo.");
    const r = mode === "camera"
      ? await ImagePicker.launchCameraAsync({ quality: 0.5, base64: true })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.5, base64: true, mediaTypes: ["images"] });
    if (!r.canceled && r.assets?.[0]?.base64) {
      const next: TryOnPhoto = { base64: r.assets[0].base64, uri: r.assets[0].uri };
      setResults({});
      await savePhoto(next);
    }
  };

  const choosePhoto = () =>
    Alert.alert("Your try-on photo", "Use a clear, front-facing full-body photo for best results.", [
      { text: "Take Photo", onPress: () => pickPhoto("camera") },
      { text: "Choose from Gallery", onPress: () => pickPhoto("library") },
      { text: "Cancel", style: "cancel" },
    ]);

  const removePhoto = () =>
    Alert.alert("Remove photo", "Delete your saved try-on photo from this device?", [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => { clearPhoto(); setResults({}); } },
    ]);

  // --- Gating states ---
  if (loading) {
    return (
      <SafeScreen>
        <SimpleHeader title="Virtual Try-On" />
        <View className="flex-1 items-center justify-center"><ActivityIndicator color={colors.textPrimary} /></View>
      </SafeScreen>
    );
  }

  if (!consented) {
    return (
      <SafeScreen>
        <SimpleHeader title="Virtual Try-On" />
        <View className="flex-1 justify-center px-7">
          <View className="items-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-surface"><Ionicons name="shirt-outline" size={30} color={colors.textPrimary} /></View>
            <Text className="mt-4 text-text-primary" style={{ fontSize: 22, fontWeight: "700", textAlign: "center" }}>See it on you</Text>
            <Text className="mt-3 text-text-secondary" style={{ fontSize: 14, lineHeight: 21, textAlign: "center" }}>
              Add one full-body photo and our AI will show you wearing items. Your photo is sent to our AI try-on service to create your looks, stored only on this device, and you can delete it anytime.
            </Text>
          </View>
          <TouchableOpacity onPress={() => { giveConsent(); choosePhoto(); }} activeOpacity={0.88} className="mt-7 h-[54px] items-center justify-center rounded-2xl bg-primary">
            <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>AGREE & ADD PHOTO</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => { giveConsent(); router.push("/avatar"); }} activeOpacity={0.85} className="mt-3 h-[54px] flex-row items-center justify-center rounded-2xl border border-border">
            <Ionicons name="person-circle-outline" size={19} color={colors.textPrimary} />
            <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "700" }}>Build an avatar instead</Text>
          </TouchableOpacity>
        </View>
      </SafeScreen>
    );
  }

  if (!photo) {
    return (
      <SafeScreen>
        <SimpleHeader title="Virtual Try-On" />
        <View className="flex-1 items-center justify-center px-7">
          <Ionicons name="camera-outline" size={48} color={colors.textTertiary} />
          <Text className="mt-4 text-text-primary" style={{ fontSize: 18, fontWeight: "600" }}>Add your photo or avatar</Text>
          <Text className="mt-2 text-center text-text-secondary" style={{ fontSize: 14 }}>A clear, front-facing full-body photo works best — or build a custom avatar.</Text>
          <TouchableOpacity onPress={choosePhoto} activeOpacity={0.88} className="mt-6 rounded-2xl bg-primary px-8 py-3.5">
            <Text style={{ color: colors.primaryFg, fontSize: 14, fontWeight: "700" }}>Choose photo</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/avatar")} activeOpacity={0.85} className="mt-3 flex-row items-center rounded-2xl border border-border px-8 py-3.5">
            <Ionicons name="person-circle-outline" size={18} color={colors.textPrimary} />
            <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "700" }}>Build an avatar</Text>
          </TouchableOpacity>
        </View>
      </SafeScreen>
    );
  }

  if (list.length === 0) {
    return (
      <SafeScreen>
        <SimpleHeader title="Virtual Try-On" />
        <View className="flex-1 items-center justify-center px-7">
          <Text className="text-text-secondary" style={{ textAlign: "center" }}>No items to try on here yet.</Text>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen>
      {/* header */}
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <TouchableOpacity onPress={() => router.back()} className="h-10 w-10 items-center justify-center"><Ionicons name="chevron-back" size={24} color={colors.textPrimary} /></TouchableOpacity>
        <Text className="text-text-primary" style={{ fontSize: 16, fontWeight: "600", letterSpacing: 1 }}>VIRTUAL TRY-ON</Text>
        <TouchableOpacity onPress={() => Alert.alert("Your photo", undefined, [{ text: "Change photo", onPress: choosePhoto }, { text: "Build an avatar", onPress: () => router.push("/avatar") }, { text: "Remove photo", style: "destructive", onPress: removePhoto }, { text: "Cancel", style: "cancel" }])} className="h-10 w-10 items-center justify-center">
          <Image source={{ uri: photo.uri }} style={{ width: 30, height: 30, borderRadius: 15 }} contentFit="cover" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={list}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p._id}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))}
        getItemLayout={(_, i) => ({ length: SCREEN_W, offset: SCREEN_W * i, index: i })}
        renderItem={({ item }) => (
          <TryOnPage
            product={item}
            resultUrl={results[item._id]}
            generating={genId === item._id}
            colors={colors}
            onAdd={() => addToCart({ productId: item._id, quantity: 1 }, { onSuccess: () => Alert.alert("Added", "Added to your bag.") })}
            adding={isAddingToCart}
          />
        )}
      />

      <View className="flex-row justify-center gap-1.5 pb-3 pt-1">
        {list.slice(0, 12).map((p, i) => (
          <View key={p._id} style={{ height: 6, width: i === index ? 18 : 6, borderRadius: 3, backgroundColor: i === index ? colors.textPrimary : colors.border }} />
        ))}
      </View>
      <Text className="pb-4 text-center text-text-tertiary" style={{ fontSize: 12 }}>Swipe to try the next item</Text>
    </SafeScreen>
  );
}

function TryOnPage({
  product,
  resultUrl,
  generating,
  colors,
  onAdd,
  adding,
}: {
  product: Product;
  resultUrl?: string;
  generating: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  onAdd: () => void;
  adding: boolean;
}) {
  return (
    <View style={{ width: SCREEN_W }} className="px-4">
      <View className="overflow-hidden rounded-3xl bg-surface" style={{ width: "100%", aspectRatio: 0.7 }}>
        {resultUrl ? (
          <Image source={{ uri: resultUrl }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
        ) : (
          <View className="flex-1">
            <Image source={product.images[0]} style={{ width: "100%", height: "100%", opacity: 0.25 }} contentFit="cover" />
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator size="large" color={colors.textPrimary} />
              {generating && <Text className="mt-3 text-text-secondary" style={{ fontSize: 13 }}>Generating your look…</Text>}
            </View>
          </View>
        )}
      </View>

      <View className="mt-4 flex-row items-center">
        <View className="flex-1 pr-3">
          <Text className="text-text-primary" style={{ fontSize: 15, fontWeight: "600" }} numberOfLines={1}>{product.name}</Text>
          <Text className="mt-1 text-text-primary" style={{ fontSize: 16, fontWeight: "700" }}>{formatPrice(product.price)}</Text>
        </View>
        <TouchableOpacity onPress={() => router.push(`/product/${product._id}`)} className="mr-2 h-12 w-12 items-center justify-center rounded-2xl border border-border">
          <Ionicons name="information-circle-outline" size={22} color={colors.textPrimary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onAdd} disabled={adding} className="h-12 flex-row items-center justify-center rounded-2xl bg-primary px-6">
          <Ionicons name="bag-add-outline" size={18} color={colors.primaryFg} />
          <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "700", color: colors.primaryFg }}>Add</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
