import useCart from "@/hooks/useCart";
import useWishlist from "@/hooks/useWishlist";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
} from "react-native";

interface ProductsGridProps {
  isLoading: boolean;
  isError: boolean;
  products: Product[];
}

const ProductsGrid = ({ products, isLoading, isError }: ProductsGridProps) => {
  const { colors } = useTheme();
  const { isInWishlist, toggleWishlist, isAddingToWishlist, isRemovingFromWishlist } =
    useWishlist();

  const { addToCart } = useCart();

  // Track which specific product is busy so only that card shows a spinner —
  // not every product on the screen.
  const [addingId, setAddingId] = useState<string | null>(null);
  const [wishId, setWishId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAddingToWishlist && !isRemovingFromWishlist) setWishId(null);
  }, [isAddingToWishlist, isRemovingFromWishlist]);

  const handleAddToCart = (productId: string, productName: string) => {
    setAddingId(productId);
    addToCart(
      { productId, quantity: 1 },
      {
        onSuccess: () => Alert.alert("Success", `${productName} added to cart!`),
        onError: (error: any) =>
          Alert.alert("Error", error?.response?.data?.error || "Failed to add to cart"),
        onSettled: () => setAddingId(null),
      }
    );
  };

  const handleToggleWishlist = (productId: string) => {
    setWishId(productId);
    toggleWishlist(productId);
  };

  const renderProduct = ({ item: product }: { item: Product }) => (
    <TouchableOpacity
      className="mb-5 overflow-hidden bg-background rounded-2xl"
      style={{ width: "48%" }}
      activeOpacity={0.8}
      onPress={() => router.push(`/product/${product._id}`)}
    >
      <View className="relative">
        <Image
          source={{ uri: product.images[0] }}
          className="h-48 w-full bg-surface rounded-2xl"
          resizeMode="contain"
        />

        <TouchableOpacity
          className="absolute right-2.5 top-2.5 h-8 w-8 items-center justify-center rounded-full bg-background/95"
          activeOpacity={0.7}
          onPress={() => handleToggleWishlist(product._id)}
          disabled={wishId === product._id}
        >
          {wishId === product._id ? (
            <ActivityIndicator size="small" color={colors.textPrimary} />
          ) : (
            <Ionicons
              name={isInWishlist(product._id) ? "heart" : "heart-outline"}
              size={17}
              color={isInWishlist(product._id) ? colors.red : colors.textPrimary}
            />
          )}
        </TouchableOpacity>
      </View>

      <View className="pt-3 pb-1">
        <Text
          style={{ fontSize: 10, fontWeight: "500", letterSpacing: 1.5, color: colors.textTertiary, textTransform: "uppercase" }}
        >
          {product.subcategory || product.category}
        </Text>
        <Text className="mb-2 mt-1 min-h-[36px] text-xs leading-4 text-text-primary" numberOfLines={2}>
          {product.name}
        </Text>

        <View className="mb-2 flex-row items-center">
          <Ionicons name="star" size={11} color={colors.textPrimary} />
          <Text className="ml-1 text-xs text-text-primary">
            {product.averageRating.toFixed(1)}
          </Text>
          <Text className="ml-1 text-xs text-text-tertiary">({product.totalReviews})</Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="flex-1 text-sm font-semibold text-text-primary" numberOfLines={1}>
            {formatPrice(product.price)}
          </Text>

          <TouchableOpacity
            className="h-7 w-7 items-center justify-center rounded-full bg-primary"
            activeOpacity={0.7}
            onPress={() => handleAddToCart(product._id, product.name)}
            disabled={addingId === product._id}
          >
            {addingId === product._id ? (
              <ActivityIndicator size="small" color={colors.primaryFg} />
            ) : (
              <Ionicons name="add" size={16} color={colors.primaryFg} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View className="py-20 items-center justify-center">
        <ActivityIndicator size="large" color={colors.textPrimary} />
        <Text className="text-text-secondary mt-4 text-sm">Loading products...</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View className="py-20 items-center justify-center">
        <Ionicons name="alert-circle-outline" size={40} color={colors.red} />
        <Text className="text-text-primary font-medium mt-4">Failed to load products</Text>
        <Text className="text-text-secondary text-sm mt-2">Please try again later</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={products}
      renderItem={renderProduct}
      keyExtractor={(item) => item._id}
      numColumns={2}
      columnWrapperStyle={{ justifyContent: "space-between" }}
      showsVerticalScrollIndicator={false}
      scrollEnabled={false}
      ListEmptyComponent={NoProductsFound}
    />
  );
};

export default ProductsGrid;

function NoProductsFound() {
  const { colors } = useTheme();
  return (
    <View className="py-20 items-center justify-center">
      <Ionicons name="search-outline" size={40} color={colors.textTertiary} />
      <Text className="text-text-primary font-medium mt-4">No products found</Text>
      <Text className="text-text-secondary text-sm mt-2">Try adjusting your filters</Text>
    </View>
  );
}
