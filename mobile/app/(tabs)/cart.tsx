import AddressSelectionModal from "@/components/AddressSelectionModal";
import OrderSummary from "@/components/OrderSummary";
import SafeScreen from "@/components/SafeScreen";
import { useAddresses } from "@/hooks/useAddressess";
import useCart from "@/hooks/useCart";
import { useApi } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { Address } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { useStripe } from "@stripe/stripe-react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import * as Sentry from "@sentry/react-native";
import { useTheme } from "@/lib/theme";

const CartScreen = () => {
  const { colors } = useTheme();
  const api = useApi();
  const {
    cart,
    cartItemCount,
    cartTotal,
    clearCart,
    isError,
    isLoading,
    isRemoving,
    isUpdating,
    removeFromCart,
    updateQuantity,
  } = useCart();
  const { addresses } = useAddresses();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [addressModalVisible, setAddressModalVisible] = useState(false);

  const cartItems = (cart?.items || []).filter((item) => item.product);
  const subtotal = cartTotal;
  const shipping = 10.0;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const handleQuantityChange = (productId: string, currentQuantity: number, change: number) => {
    const newQuantity = currentQuantity + change;
    // Going below 1 means the shopper wants this item gone — remove it from the bag.
    if (newQuantity < 1) {
      removeFromCart(productId);
      return;
    }
    updateQuantity({ productId, quantity: newQuantity });
  };

  const handleRemoveItem = (productId: string, productName: string) => {
    Alert.alert("Remove Item", `Remove ${productName} from cart?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => removeFromCart(productId),
      },
    ]);
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) return;

    if (!addresses || addresses.length === 0) {
      Alert.alert("No Address", "Please add a shipping address in your profile before checking out.");
      return;
    }

    setAddressModalVisible(true);
  };

  const handleProceedWithPayment = async (selectedAddress: Address) => {
    setAddressModalVisible(false);

    Sentry.logger.info("Checkout initiated", {
      itemCount: cartItemCount,
      total: total.toFixed(2),
      city: selectedAddress.city,
    });

    try {
      setPaymentLoading(true);

      const { data } = await api.post("/payment/create-intent", {
        cartItems,
        shippingAddress: {
          fullName: selectedAddress.fullName,
          streetAddress: selectedAddress.streetAddress,
          city: selectedAddress.city,
          state: selectedAddress.state,
          zipCode: selectedAddress.zipCode,
          phoneNumber: selectedAddress.phoneNumber,
        },
      });

      const { error: initError } = await initPaymentSheet({
        paymentIntentClientSecret: data.clientSecret,
        merchantDisplayName: "Westside",
      });

      if (initError) {
        Alert.alert("Error", initError.message);
        setPaymentLoading(false);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        Alert.alert("Payment cancelled", presentError.message);
      } else {
        Alert.alert("Success", "Your payment was successful! Your order is being processed.");
        clearCart();
      }
    } catch (error) {
      Sentry.captureException(error);
      Alert.alert("Error", "Failed to process payment");
    } finally {
      setPaymentLoading(false);
    }
  };

  if (isLoading) return <LoadingUI />;
  if (isError) return <ErrorUI />;
  if (cartItems.length === 0) return <EmptyUI />;

  return (
    <SafeScreen>
      <View className="px-6 pt-4">
        <View className="mb-5 flex-row items-center justify-center">
          <Text
            style={{ fontSize: 16, fontWeight: "500", letterSpacing: 3, color: colors.textPrimary, textTransform: "uppercase" }}
          >
            Your Bag
          </Text>
          <View className="absolute right-0 rounded-full bg-surface px-3 py-1">
            <Text className="text-text-secondary" style={{ fontSize: 12, fontWeight: "600" }}>
              {cartItemCount} {cartItemCount === 1 ? "item" : "items"}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 180 }}
      >
        <View className="gap-3 px-5">
          {cartItems.map((item) => (
            <View key={item._id} className="overflow-hidden border-b border-border-light bg-background pb-4">
              <View className="flex-row">
                <TouchableOpacity activeOpacity={0.85} onPress={() => router.push(`/product/${item.product._id}`)}>
                  <Image
                    source={item.product.images[0]}
                    contentFit="cover"
                    style={{ width: 100, height: 130, backgroundColor: colors.surface, borderRadius: 12 }}
                  />
                </TouchableOpacity>

                <View className="flex-1 px-4 py-2">
                  <View className="flex-row items-start justify-between">
                    <TouchableOpacity className="mr-3 flex-1" activeOpacity={0.7} onPress={() => router.push(`/product/${item.product._id}`)}>
                      <Text className="text-sm leading-5 text-text-primary" numberOfLines={2}>
                        {item.product.name}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className="h-8 w-8 items-center justify-center"
                      activeOpacity={0.75}
                      onPress={() => handleRemoveItem(item.product._id, item.product.name)}
                      disabled={isRemoving}
                    >
                      <Ionicons name="close" size={18} color={colors.textTertiary} />
                    </TouchableOpacity>
                  </View>

                  <Text className="mt-1 text-xs text-text-tertiary" numberOfLines={1}>
                    {item.product.category}
                    {item.product.subcategory ? ` | ${item.product.subcategory}` : ""}
                  </Text>

                  <Text className="mt-2 text-base font-semibold text-text-primary" numberOfLines={1}>
                    {formatPrice(item.product.price * item.quantity)}
                  </Text>

                  <View className="mt-3 flex-row items-center justify-end">
                    <View className="flex-row items-center rounded-full border border-border">
                      <TouchableOpacity
                        className="h-8 w-8 items-center justify-center"
                        activeOpacity={0.7}
                        onPress={() => handleQuantityChange(item.product._id, item.quantity, -1)}
                        disabled={isUpdating}
                      >
                        <Ionicons
                          name={item.quantity === 1 ? "trash-outline" : "remove"}
                          size={item.quantity === 1 ? 15 : 16}
                          color={item.quantity === 1 ? colors.red : colors.textPrimary}
                        />
                      </TouchableOpacity>

                      <Text className="mx-1 min-w-5 text-center text-sm font-medium text-text-primary">
                        {item.quantity}
                      </Text>

                      <TouchableOpacity
                        className="h-8 w-8 items-center justify-center"
                        activeOpacity={0.7}
                        onPress={() => handleQuantityChange(item.product._id, item.quantity, 1)}
                        disabled={isUpdating}
                      >
                        <Ionicons name="add" size={16} color={colors.textPrimary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          ))}
        </View>

        <OrderSummary subtotal={subtotal} shipping={shipping} tax={tax} total={total} />
      </ScrollView>

      {/* Checkout Button */}
      <View className="absolute bottom-0 left-0 right-0 border-t border-border-light bg-background px-6 pb-8 pt-3">
        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-text-secondary" style={{ fontSize: 14 }}>Total</Text>
          <Text className="text-text-primary" style={{ fontSize: 20, fontWeight: "700" }}>{formatPrice(total)}</Text>
        </View>
        <TouchableOpacity
          className="h-[54px] flex-row items-center justify-center rounded-2xl bg-primary"
          activeOpacity={0.88}
          onPress={handleCheckout}
          disabled={paymentLoading}
        >
          {paymentLoading ? (
            <ActivityIndicator size="small" color={colors.primaryFg} />
          ) : (
            <>
              <Ionicons name="lock-closed" size={16} color={colors.primaryFg} />
              <Text
                style={{ fontSize: 13, fontWeight: "600", letterSpacing: 2, color: colors.primaryFg, textTransform: "uppercase", marginLeft: 8 }}
              >
                Checkout
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <AddressSelectionModal
        visible={addressModalVisible}
        onClose={() => setAddressModalVisible(false)}
        onProceed={handleProceedWithPayment}
        isProcessing={paymentLoading}
      />
    </SafeScreen>
  );
};

export default CartScreen;

function LoadingUI() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator size="large" color={colors.textPrimary} />
        <Text className="mt-4 text-sm text-text-secondary">Loading cart...</Text>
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
        <Text className="mt-4 text-lg font-medium text-text-primary">Failed to load cart</Text>
        <Text className="mt-2 text-center text-sm text-text-secondary">
          Please check your connection and try again
        </Text>
      </View>
    </SafeScreen>
  );
}

function EmptyUI() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <View className="px-6 pt-4">
        <Text
          style={{ fontSize: 16, fontWeight: "500", letterSpacing: 3, color: colors.textPrimary, textTransform: "uppercase", textAlign: "center" }}
        >
          Your Bag
        </Text>
      </View>
      <View className="flex-1 items-center justify-center px-6">
        <Ionicons name="bag-outline" size={48} color={colors.textTertiary} />
        <Text className="mt-4 text-lg font-medium text-text-primary">Your bag is empty</Text>
        <Text className="mt-2 text-center text-sm text-text-secondary">
          Add products you love and they will appear here.
        </Text>
        <TouchableOpacity
          className="mt-6 rounded-2xl bg-primary px-8 py-3.5"
          activeOpacity={0.85}
          onPress={() => router.push("/(tabs)")}
        >
          <Text style={{ color: colors.primaryFg, fontSize: 14, fontWeight: "600" }}>Start shopping</Text>
        </TouchableOpacity>
      </View>
    </SafeScreen>
  );
}
