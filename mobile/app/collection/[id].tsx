import ProductsGrid from "@/components/ProductsGrid";
import SafeScreen from "@/components/SafeScreen";
import useProducts from "@/hooks/useProducts";
import { getCollection } from "@/lib/collections";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";

export default function CollectionScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = getCollection(id);

  const { data: products = [], isLoading, isError } = useProducts({
    category: collection?.category,
    subcategory: collection?.subcategory,
    limit: 120,
  });

  if (!collection) {
    return (
      <SafeScreen>
        <View className="flex-1 items-center justify-center">
          <Text className="text-text-secondary">Collection not found</Text>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Hero poster */}
        <View className="relative">
          <Image
            source={collection.image}
            style={{ width: "100%", aspectRatio: 0.82 }}
            contentFit="cover"
          />
          <View className="absolute inset-x-0 bottom-0 h-32 bg-black/10" />
          <TouchableOpacity
            onPress={() => router.back()}
            className="absolute left-4 top-3 h-10 w-10 items-center justify-center rounded-full bg-white/90"
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={22} color="#000000" />
          </TouchableOpacity>
        </View>

        {/* Title block */}
        <View className="px-5 pt-6">
          <Text style={{ fontSize: 11, fontWeight: "600", letterSpacing: 3, color: colors.textTertiary, textTransform: "uppercase" }}>
            {collection.tagline}
          </Text>
          <View className="mt-2 flex-row items-end justify-between">
            <Text className="flex-1 text-text-primary" style={{ fontSize: 26, fontWeight: "700" }}>
              {collection.title}
            </Text>
            <Text className="ml-3 text-text-secondary" style={{ fontSize: 13 }}>
              {products.length} items
            </Text>
          </View>
        </View>

        {/* Products */}
        <View className="mt-6 px-5">
          <ProductsGrid products={products} isLoading={isLoading} isError={isError} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
