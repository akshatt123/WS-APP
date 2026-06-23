import ProductsGrid from "@/components/ProductsGrid";
import SafeScreen from "@/components/SafeScreen";
import { useSidebar } from "@/components/Sidebar";
import useProducts from "@/hooks/useProducts";
import useSearchHistory from "@/hooks/useSearchHistory";
import { useApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Look = { item: string; description: string; products: Product[] };
type Vibe = { colors?: string[]; palette?: string[]; setting?: string; gender?: string; vibe?: string[] };

export default function SearchScreen() {
  const { colors } = useTheme();
  const sidebar = useSidebar();
  const api = useApi();
  const { history, addTerm, removeTerm, clear } = useSearchHistory();

  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [look, setLook] = useState<Look | null>(null);
  const [moodboard, setMoodboard] = useState<{ vibe: Vibe; products: Product[] } | null>(null);
  const [aiLoading, setAiLoading] = useState<null | "look" | "moodboard">(null);

  const showResults = Boolean(submitted.trim()) || !!look || !!moodboard;
  const { data: products = [], isLoading, isError } = useProducts({
    search: submitted.trim() || undefined,
    limit: 120,
  });

  const runSearch = (term: string) => {
    const t = term.trim();
    if (!t) return;
    setLook(null);
    setMoodboard(null);
    setQuery(t);
    setSubmitted(t);
    addTerm(t);
    Keyboard.dismiss();
  };

  const reset = () => {
    setQuery("");
    setSubmitted("");
    setLook(null);
    setMoodboard(null);
  };

  const runLook = async (base64: string) => {
    reset();
    setAiLoading("look");
    try {
      const { data } = await api.post("/ai/shop-the-look", { image: base64 });
      setLook(data);
    } catch (e: any) {
      Alert.alert("Couldn't analyze", e?.response?.data?.error || "Try another photo.");
    } finally {
      setAiLoading(null);
    }
  };

  const pickFrom = async (mode: "camera" | "library") => {
    const perm =
      mode === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", `Allow ${mode === "camera" ? "camera" : "photo"} access to continue.`);
    const r =
      mode === "camera"
        ? await ImagePicker.launchCameraAsync({ quality: 0.5, base64: true })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.5, base64: true, mediaTypes: ["images"] });
    if (!r.canceled && r.assets?.[0]?.base64) runLook(r.assets[0].base64);
  };

  const shopTheLook = () => {
    Alert.alert("Shop the Look", "Find products from a photo of an outfit", [
      { text: "Take Photo", onPress: () => pickFrom("camera") },
      { text: "Choose from Gallery", onPress: () => pickFrom("library") },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const uploadMoodboard = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow photo access to upload a moodboard.");
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.4, base64: true, allowsMultipleSelection: true, selectionLimit: 5, mediaTypes: ["images"] });
    if (r.canceled || !r.assets?.length) return;
    reset();
    setAiLoading("moodboard");
    try {
      const images = r.assets.map((a) => a.base64).filter(Boolean);
      const { data } = await api.post("/ai/moodboard", { images });
      setMoodboard({ vibe: data.vibe, products: data.products || [] });
    } catch (e: any) {
      Alert.alert("Couldn't read moodboard", e?.response?.data?.error || "Try other images.");
    } finally {
      setAiLoading(null);
    }
  };

  return (
    <SafeScreen>
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-3">
        <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 justify-center" onPress={sidebar.open}>
          <Ionicons name="menu-outline" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 16, fontWeight: "600", letterSpacing: 2, color: colors.textPrimary, textTransform: "uppercase" }}>Search</Text>
        <View className="h-11 w-11" />
      </View>

      {/* Search bar */}
      <View className="px-5 pb-2 pt-3">
        <View className="flex-row items-center rounded-2xl border border-border bg-surface px-4" style={{ height: 52 }}>
          <Ionicons name="search-outline" size={20} color={colors.textTertiary} />
          <TextInput
            placeholder="Search for products, brands…"
            placeholderTextColor={colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => runSearch(query)}
            returnKeyType="search"
            className="ml-3 flex-1 text-text-primary"
            style={{ fontSize: 15 }}
          />
          {query.length > 0 || showResults ? (
            <TouchableOpacity onPress={reset} className="px-1">
              <Ionicons name="close-circle" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
          <View className="ml-1 h-6 w-px bg-border" />
          <TouchableOpacity onPress={shopTheLook} className="pl-3" activeOpacity={0.7}>
            <Ionicons name="camera-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Moodboard CTA */}
        <TouchableOpacity onPress={uploadMoodboard} activeOpacity={0.85} className="mt-3 flex-row items-center justify-center rounded-2xl border border-border py-3">
          <Ionicons name="images-outline" size={18} color={colors.textPrimary} />
          <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "600" }}>Upload Moodboard</Text>
        </TouchableOpacity>
      </View>

      {aiLoading ? (
        <View className="flex-1 items-center justify-center px-8">
          <ActivityIndicator size="large" color={colors.textPrimary} />
          <Text className="mt-4 text-center text-text-secondary" style={{ fontSize: 14 }}>
            {aiLoading === "look" ? "Spotting items in your photo…" : "Reading your vibe…"}
          </Text>
        </View>
      ) : look ? (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
          <View className="px-5 pb-3 pt-2">
            <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>Top 5 matches</Text>
            <Text className="mt-1 text-text-secondary" style={{ fontSize: 13 }}>
              Detected: <Text style={{ fontWeight: "700", color: colors.textPrimary }}>{look.item}</Text>
              {look.description ? ` — ${look.description}` : ""}
            </Text>
          </View>
          {look.products.length === 0 ? (
            <Text className="px-5 text-text-secondary">No close matches found. Try a clearer photo of one garment.</Text>
          ) : (
            <View className="px-5">
              <ProductsGrid products={look.products} isLoading={false} isError={false} />
            </View>
          )}
        </ScrollView>
      ) : moodboard ? (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
          <View className="px-5 pt-2">
            <Text className="text-text-primary" style={{ fontSize: 20, fontWeight: "800" }}>Your Vibe</Text>
            <View className="mt-2 flex-row flex-wrap items-center gap-2">
              {(moodboard.vibe.colors || []).map((c) => (
                <View key={c} style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c, borderWidth: 1, borderColor: colors.border }} />
              ))}
              {[moodboard.vibe.setting, ...(moodboard.vibe.palette || []), ...(moodboard.vibe.vibe || [])].filter(Boolean).map((k) => (
                <View key={k} className="rounded-full bg-surface px-3 py-1"><Text style={{ fontSize: 12, color: colors.textSecondary }}>{k}</Text></View>
              ))}
            </View>
          </View>
          <View className="mt-5 px-5">
            <ProductsGrid products={moodboard.products} isLoading={false} isError={false} />
          </View>
        </ScrollView>
      ) : showResults ? (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
          <View className="px-5 pt-2">
            <Text className="mb-4 text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>
              {isLoading ? "Searching…" : `${products.length} results`}{submitted ? ` for "${submitted}"` : ""}
            </Text>
            <ProductsGrid products={products} isLoading={isLoading} isError={isError} />
          </View>
        </ScrollView>
      ) : (
        <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
          <View className="px-5 pt-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text style={{ fontSize: 12, fontWeight: "600", letterSpacing: 2, color: colors.textPrimary, textTransform: "uppercase" }}>Recent Searches</Text>
              {history.length > 0 && (
                <TouchableOpacity onPress={clear}><Text style={{ fontSize: 13, color: colors.textTertiary }}>Clear all</Text></TouchableOpacity>
              )}
            </View>
            {history.length === 0 ? (
              <View className="items-center py-16">
                <Ionicons name="time-outline" size={40} color={colors.textTertiary} />
                <Text className="mt-3 text-text-secondary" style={{ fontSize: 14 }}>No recent searches yet</Text>
              </View>
            ) : (
              history.map((term) => (
                <View key={term} className="flex-row items-center border-b border-border-light py-3.5">
                  <Ionicons name="time-outline" size={18} color={colors.textTertiary} />
                  <TouchableOpacity className="ml-3 flex-1" onPress={() => runSearch(term)} activeOpacity={0.7}>
                    <Text className="text-text-primary" style={{ fontSize: 15 }}>{term}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => removeTerm(term)} className="px-2"><Ionicons name="close" size={18} color={colors.textTertiary} /></TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}
    </SafeScreen>
  );
}
