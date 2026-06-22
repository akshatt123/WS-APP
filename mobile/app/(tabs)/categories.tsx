import SafeScreen from "@/components/SafeScreen";
import { useSidebar } from "@/components/Sidebar";
import useBrands from "@/hooks/useBrands";
import useProductCategories from "@/hooks/useProductCategories";
import { getCategoryImage, getSubcategoryImage, getSubcategoryLabel, subcategoryRank } from "@/lib/subcategoryImages";
import { useTheme } from "@/lib/theme";
import { ProductCategory, ProductSubcategory } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useMemo, useRef } from "react";
import { ActivityIndicator, Dimensions, ScrollView, Text, TouchableOpacity, View } from "react-native";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = (SCREEN_W - 40 - 14) / 2;

const ORDER = ["Men", "Women", "Kids", "Decor"];
const orderIndex = (name: string) => {
  const i = ORDER.indexOf(name);
  return i === -1 ? ORDER.length : i;
};

export default function CategoriesScreen() {
  const { colors } = useTheme();
  const sidebar = useSidebar();
  const { data: categories = [], isLoading } = useProductCategories();
  const { data: brands = [] } = useBrands();

  const ordered = useMemo(
    () => [...categories].sort((a, b) => orderIndex(a.name) - orderIndex(b.name)),
    [categories]
  );

  const scrollRef = useRef<ScrollView>(null);
  const offsets = useRef<Record<string, number>>({});

  const scrollToCategory = (name: string) => {
    const y = offsets.current[name];
    if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(y - 8, 0), animated: true });
  };

  const openSubcategory = (category: ProductCategory, sub: ProductSubcategory) => {
    router.push({
      pathname: "/listing",
      params: { title: getSubcategoryLabel(sub.name), category: category.name, subcategory: sub.name },
    });
  };

  const orderedSubs = (subs: ProductSubcategory[]) =>
    [...subs].sort((a, b) => subcategoryRank(a.name) - subcategoryRank(b.name) || a.name.localeCompare(b.name));

  return (
    <SafeScreen>
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pt-3">
        <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 justify-center" onPress={sidebar.open}>
          <Ionicons name="menu-outline" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontSize: 16, fontWeight: "600", letterSpacing: 2, color: colors.textPrimary, textTransform: "uppercase" }}>
          Categories
        </Text>
        <View className="h-11 w-11" />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={colors.textPrimary} />
        </View>
      ) : (
        <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 110 }}>
          {/* Category circles — horizontal */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 14, gap: 22 }}
          >
            {ordered.map((c) => (
              <TouchableOpacity key={c.name} activeOpacity={0.8} className="items-center" onPress={() => scrollToCategory(c.name)}>
                <View className="h-[68px] w-[68px] overflow-hidden rounded-full border border-border bg-surface">
                  <Image source={getCategoryImage(c.name, c.image)} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                </View>
                <Text style={{ marginTop: 7, fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Subcategory grids grouped by category */}
          {ordered.map((category) => (
            <View
              key={category.name}
              onLayout={(e) => {
                offsets.current[category.name] = e.nativeEvent.layout.y;
              }}
              className="mt-4 px-5"
            >
              <Text className="mb-4 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>
                {category.name}
              </Text>

              <View className="flex-row flex-wrap" style={{ gap: 14 }}>
                {orderedSubs(category.subcategories).map((sub) => (
                  <TouchableOpacity
                    key={sub.name}
                    activeOpacity={0.88}
                    onPress={() => openSubcategory(category, sub)}
                    style={{ width: CARD_W }}
                  >
                    <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: "100%", aspectRatio: 0.82 }}>
                      <Image
                        source={getSubcategoryImage(category.name, sub.name, sub.image)}
                        style={{ width: "100%", height: "100%" }}
                        contentFit="cover"
                      />
                      <View className="absolute inset-x-0 bottom-0 p-3" style={{ backgroundColor: "rgba(0,0,0,0.28)" }}>
                        <Text style={{ color: "#fff", fontSize: 14, fontWeight: "700" }} numberOfLines={1}>
                          {getSubcategoryLabel(sub.name)}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          {/* Shop by Brands */}
          {brands.length > 0 && (
            <View className="mt-9 px-5">
              <Text className="mb-1 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>
                Shop by Brands
              </Text>
              <Text className="mb-4 text-text-tertiary" style={{ fontSize: 13 }}>
                {brands.length} brands
              </Text>
              <View className="flex-row flex-wrap" style={{ gap: 14 }}>
                {brands.map((b) => (
                  <TouchableOpacity
                    key={b.name}
                    activeOpacity={0.88}
                    onPress={() => router.push({ pathname: "/listing", params: { title: b.name, brand: b.name } })}
                    style={{ width: CARD_W }}
                  >
                    <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: "100%", aspectRatio: 1.2 }}>
                      <Image source={b.image} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                      <View className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.35)" }} />
                      <View className="absolute inset-0 items-center justify-center px-2">
                        <Text style={{ color: "#fff", fontSize: 15, fontWeight: "800", textAlign: "center" }} numberOfLines={2}>
                          {b.name}
                        </Text>
                        <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 11, marginTop: 2 }}>{b.count} items</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </SafeScreen>
  );
}
