import SafeScreen from "@/components/SafeScreen";
import SizeChart from "@/components/SizeChart";
import useCart from "@/hooks/useCart";
import useCompleteLook from "@/hooks/useCompleteLook";
import { useProduct } from "@/hooks/useProduct";
import useWishlist from "@/hooks/useWishlist";
import { formatPrice } from "@/lib/utils";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ImageViewing from "react-native-image-viewing";

const { width } = Dimensions.get("window");

const ProductDetailScreen = () => {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product, isError, isLoading } = useProduct(id);
  const { addToCart, isAddingToCart } = useCart();
  const { isInWishlist, toggleWishlist, isAddingToWishlist, isRemovingFromWishlist } =
    useWishlist();
  const { data: looks = [] } = useCompleteLook(id);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity] = useState(1);
  const [isImageViewVisible, setIsImageViewVisible] = useState(false);
  const [showSizeChart, setShowSizeChart] = useState(false);

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(
      { productId: product._id, quantity },
      {
        onSuccess: () => Alert.alert("Success", `${product.name} added to cart!`),
        onError: (error: any) => {
          Alert.alert("Error", error?.response?.data?.error || "Failed to add to cart");
        },
      }
    );
  };

  if (isLoading) return <LoadingUI />;
  if (isError || !product) return <ErrorUI />;

  const inStock = product.stock > 0;
  // De-duplicate images — some catalog products repeat the same URL, which
  // breaks list keys in the gallery and image viewer.
  const images = Array.from(new Set(product.images));
  const availableSizes = product.sizes
    ? product.sizes
        .split(",")
        .map((size) => size.trim())
        .filter(Boolean)
    : [];
  const activeSize = selectedSize || availableSizes[0];

  const floatBtn = {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  };

  return (
    <SafeScreen>
      {/* Floating Navigation */}
      <View className="absolute left-0 right-0 top-0 z-10 flex-row items-center justify-between px-5 pt-14">
        <TouchableOpacity
          className="h-11 w-11 items-center justify-center rounded-full bg-background"
          style={floatBtn}
          onPress={() => router.back()}
          activeOpacity={0.72}
        >
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-row" style={{ gap: 10 }}>
          <TouchableOpacity
            className="h-11 w-11 items-center justify-center rounded-full bg-background"
            style={floatBtn}
            onPress={() =>
              Share.share({
                message: `${product.name} — ${formatPrice(product.price)}\nCheck it out on Westside:\n${product.images?.[0] || ""}`,
              }).catch(() => {})
            }
            activeOpacity={0.72}
          >
            <Ionicons name="share-social-outline" size={20} color={colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="h-11 w-11 items-center justify-center rounded-full bg-background"
            style={floatBtn}
            onPress={() => toggleWishlist(product._id)}
            disabled={isAddingToWishlist || isRemovingFromWishlist}
            activeOpacity={0.72}
          >
            {isAddingToWishlist || isRemovingFromWishlist ? (
              <ActivityIndicator size="small" color={colors.textPrimary} />
            ) : (
              <Ionicons
                name={isInWishlist(product._id) ? "heart" : "heart-outline"}
                size={22}
                color={isInWishlist(product._id) ? colors.red : colors.textPrimary}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 110 }}
      >
        {/* Image Gallery */}
        <View className="relative overflow-hidden rounded-b-[40px] bg-surface">
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / width);
              setSelectedImageIndex(index);
            }}
          >
            {images.map((image: string, index: number) => (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => setIsImageViewVisible(true)}
                key={image + index}
                style={{ width }}
              >
                <Image
                  source={image}
                  style={{ width, height: 440 }}
                  contentFit="contain"
                  contentPosition="center"
                />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View className="absolute bottom-5 left-0 right-0 flex-row justify-center gap-2">
            {images.map((_: string, index: number) => (
              <View
                key={index}
                className={`rounded-full ${
                  index === selectedImageIndex ? "h-2 w-2 bg-primary" : "h-1.5 w-1.5 bg-primary/30"
                }`}
              />
            ))}
          </View>

          {/* Virtual try-on */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => router.push({ pathname: "/tryon", params: { category: product.category, subcategory: product.subcategory || "", id: product._id } })}
            className="absolute bottom-4 left-4 flex-row items-center rounded-full bg-primary px-4 py-2.5"
            style={{ shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 4 }}
          >
            <Ionicons name="shirt-outline" size={16} color={colors.primaryFg} />
            <Text style={{ marginLeft: 7, fontSize: 13, fontWeight: "700", color: colors.primaryFg }}>Try it on</Text>
          </TouchableOpacity>
        </View>

        {/* Product Info */}
        <View className="bg-background px-6 pb-8 pt-6">
          {/* Name + Price Row */}
          <View className="mb-4 flex-row items-start justify-between">
            <Text className="mr-4 flex-1 text-xl font-semibold leading-7 text-text-primary" numberOfLines={3}>
              {product.name}
            </Text>
            <Text className="text-xl font-semibold text-text-primary" numberOfLines={1}>
              {formatPrice(product.price)}
            </Text>
          </View>

          {/* Rating */}
          <View className="mb-6 flex-row items-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Ionicons
                key={star}
                name="star"
                size={16}
                color={star <= Math.round(product.averageRating) ? colors.textPrimary : colors.border}
              />
            ))}
            <Text className="ml-2 text-sm text-text-tertiary">({product.totalReviews})</Text>
          </View>

          <View className="h-px bg-border" />

          {/* Catalog Tags */}
          <View className="my-5">
            <Text
              style={{ fontSize: 11, fontWeight: "500", letterSpacing: 2, color: colors.textTertiary, textTransform: "uppercase", marginBottom: 12 }}
            >
              Category
            </Text>
            <View className="flex-row flex-wrap gap-2">
              <View className="rounded-full border border-border px-4 py-2">
                <Text className="text-sm text-text-primary">{product.category}</Text>
              </View>
              {product.subcategory && (
                <View className="rounded-full border border-border px-4 py-2">
                  <Text className="text-sm text-text-primary">{product.subcategory}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Size Selector */}
          <View className="mb-5">
            <View className="mb-3 flex-row items-center justify-between">
              <Text
                style={{ fontSize: 11, fontWeight: "500", letterSpacing: 2, color: colors.textTertiary, textTransform: "uppercase" }}
              >
                Size
              </Text>
              <TouchableOpacity className="flex-row items-center" activeOpacity={0.7} onPress={() => setShowSizeChart(true)}>
                <Ionicons name="resize-outline" size={15} color={colors.textPrimary} />
                <Text className="ml-1.5 text-text-primary" style={{ fontSize: 13, fontWeight: "600" }}>Size Guide</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 10, paddingRight: 8 }}
            >
              {(availableSizes.length > 0 ? availableSizes.slice(0, 5) : ["Free"]).map((size) => {
                const isSelected = activeSize === size;
                return (
                  <TouchableOpacity
                    key={size}
                    activeOpacity={0.75}
                    onPress={() => setSelectedSize(size)}
                    className={`h-11 min-w-[44px] items-center justify-center rounded-full px-4 border ${
                      isSelected ? "border-primary bg-primary" : "border-border bg-background"
                    }`}
                  >
                    <Text
                      className="text-sm font-medium"
                      style={{ color: isSelected ? colors.primaryFg : colors.textSecondary }}
                    >
                      {size}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <View className="h-px bg-border" />

          {/* Description */}
          <TouchableOpacity activeOpacity={0.7} className="flex-row items-center justify-between py-5">
            <Text className="text-base font-medium text-text-primary">Description</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          {product.description && (
            <Text className="-mt-2 mb-4 text-sm leading-5 text-text-secondary" numberOfLines={4}>
              {product.description}
            </Text>
          )}

          <View className="h-px bg-border" />

          {/* Reviews */}
          <TouchableOpacity activeOpacity={0.7} className="flex-row items-center justify-between py-5">
            <Text className="text-base font-medium text-text-primary">Reviews</Text>
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </TouchableOpacity>

          {/* Stock */}
          <View className="mt-1 flex-row items-center">
            <View className="mr-2 h-2 w-2 rounded-full" style={{ backgroundColor: inStock ? colors.green : colors.red }} />
            <Text className="text-sm" style={{ color: inStock ? colors.textSecondary : colors.red }}>
              {inStock ? "In stock" : "Out of stock"}
            </Text>
          </View>
        </View>

        {/* Complete the Look */}
        {looks.length > 0 && (
          <View className="mt-2 pb-4">
            <Text className="mb-1 px-6 text-text-primary" style={{ fontSize: 17, fontWeight: "700" }}>
              Complete the Look
            </Text>
            <Text className="mb-4 px-6 text-text-tertiary" style={{ fontSize: 12 }}>
              Pieces that pair well with this
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 24, gap: 14 }}>
              {looks.map((p) => (
                <TouchableOpacity key={p._id} activeOpacity={0.85} style={{ width: 140 }} onPress={() => router.push(`/product/${p._id}`)}>
                  <View className="overflow-hidden rounded-2xl bg-surface" style={{ width: 140, aspectRatio: 0.78 }}>
                    <Image source={p.images[0]} style={{ width: "100%", height: "100%" }} contentFit="cover" />
                  </View>
                  <Text numberOfLines={1} style={{ marginTop: 7, fontSize: 12, color: colors.textPrimary }}>{p.name}</Text>
                  <Text style={{ marginTop: 2, fontSize: 13, fontWeight: "700", color: colors.textPrimary }}>{formatPrice(p.price)}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Add to Cart Button */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-border-light bg-background px-6 pb-8 pt-3">
        <TouchableOpacity
          className="h-[54px] flex-row items-center justify-center rounded-2xl"
          style={{ backgroundColor: inStock ? colors.primary : colors.border }}
          activeOpacity={0.86}
          onPress={handleAddToCart}
          disabled={!inStock || isAddingToCart}
        >
          {isAddingToCart ? (
            <ActivityIndicator size="small" color={colors.primaryFg} />
          ) : (
            <>
              <Ionicons name="bag-outline" size={18} color={colors.primaryFg} />
              <Text
                style={{ marginLeft: 10, fontSize: 13, fontWeight: "500", letterSpacing: 2, color: colors.primaryFg, textTransform: "uppercase" }}
              >
                {inStock ? "Add To Bag" : "Out of Stock"}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ImageViewing
        images={images.map((img: string) => ({ uri: img }))}
        imageIndex={selectedImageIndex}
        visible={isImageViewVisible}
        onRequestClose={() => setIsImageViewVisible(false)}
      />

      <SizeChart visible={showSizeChart} onClose={() => setShowSizeChart(false)} category={product.category} />
    </SafeScreen>
  );
};

export default ProductDetailScreen;

function LoadingUI() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <View className="flex-1 items-center justify-center px-6">
        <ActivityIndicator size="large" color={colors.textPrimary} />
        <Text className="mt-4 text-sm text-text-secondary">Loading product...</Text>
      </View>
    </SafeScreen>
  );
}

function ErrorUI() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <View className="flex-1 items-center justify-center px-6">
        <Ionicons name="alert-circle-outline" size={48} color={colors.red} />
        <Text className="mt-4 text-lg font-medium text-text-primary">Product not found</Text>
        <Text className="mt-2 text-center text-sm text-text-secondary">
          This product may have been removed or does not exist
        </Text>
        <TouchableOpacity className="mt-6 rounded-2xl bg-primary px-8 py-3" onPress={() => router.back()}>
          <Text style={{ fontSize: 12, fontWeight: "500", letterSpacing: 2, color: colors.primaryFg, textTransform: "uppercase" }}>
            Go Back
          </Text>
        </TouchableOpacity>
      </View>
    </SafeScreen>
  );
}
