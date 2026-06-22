import ProductsGrid from "@/components/ProductsGrid";
import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import useProducts from "@/hooks/useProducts";
import { useTheme } from "@/lib/theme";
import { useLocalSearchParams } from "expo-router";
import { ScrollView, Text, View } from "react-native";

export default function ListingScreen() {
  const { colors } = useTheme();
  const { title, category, subcategory, brand, search } = useLocalSearchParams<{
    title?: string;
    category?: string;
    subcategory?: string;
    brand?: string;
    search?: string;
  }>();

  const { data: products = [], isLoading, isError } = useProducts({
    category: category || undefined,
    subcategory: subcategory || undefined,
    brand: brand || undefined,
    search: search || undefined,
    limit: 150,
  });

  return (
    <SafeScreen>
      <SimpleHeader title={title || subcategory || category || "Products"} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5">
          <Text className="mb-5 text-text-tertiary" style={{ fontSize: 13 }}>
            {isLoading ? "Loading…" : `${products.length} items`}
          </Text>
          <ProductsGrid products={products} isLoading={isLoading} isError={isError} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
