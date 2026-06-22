import SafeScreen from "@/components/SafeScreen";
import { useSidebar } from "@/components/Sidebar";
import { COLLECTIONS, Collection } from "@/lib/collections";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const POSTER_H = SCREEN_H * 0.74;

const CATEGORY_ORDER: Collection["category"][] = ["Women", "Men", "Kids"];

const ShopScreen = () => {
  const { colors } = useTheme();
  const sidebar = useSidebar();
  const insets = useSafeAreaInsets();

  const sections = useMemo(
    () =>
      CATEGORY_ORDER.map((category) => ({
        category,
        posters: COLLECTIONS.filter((c) => c.category === category),
      })).filter((s) => s.posters.length > 0),
    []
  );

  return (
    <SafeScreen>
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 pb-2 pt-2">
        <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 justify-center" onPress={sidebar.open}>
          <Ionicons name="menu-outline" size={28} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={{ fontWeight: "300", fontSize: 22, letterSpacing: 6, color: colors.textPrimary }}>WESTSIDE</Text>
        <TouchableOpacity activeOpacity={0.7} className="h-11 w-11 items-center justify-center" onPress={() => router.push("/orders")}>
          <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
          <View className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-accent-red" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {sections.map((section) => (
          <CategorySection key={section.category} title={section.category} posters={section.posters} colors={colors} />
        ))}
      </ScrollView>

      {/* AI Stylist floating button */}
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => router.push("/stylist")}
        style={{
          position: "absolute",
          right: 18,
          bottom: 64 + insets.bottom + 16,
          height: 58,
          width: 58,
          borderRadius: 29,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.primary,
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 5 },
          elevation: 8,
        }}
      >
        <Ionicons name="sparkles" size={24} color={colors.primaryFg} />
        <View
          style={{
            position: "absolute",
            top: 10,
            right: 11,
            height: 8,
            width: 8,
            borderRadius: 4,
            backgroundColor: colors.green,
          }}
        />
      </TouchableOpacity>
    </SafeScreen>
  );
};

function CategorySection({
  title,
  posters,
  colors,
}: {
  title: string;
  posters: Collection[];
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const [active, setActive] = useState(0);
  const scrollRef = useRef<ScrollView>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setActive(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W));
  };

  // Auto-advance the carousel every few seconds (loops back to the start).
  useEffect(() => {
    if (posters.length <= 1) return;
    const t = setInterval(() => {
      setActive((prev) => {
        const next = (prev + 1) % posters.length;
        scrollRef.current?.scrollTo({ x: next * SCREEN_W, animated: true });
        return next;
      });
    }, 4000);
    return () => clearInterval(t);
  }, [posters.length]);

  return (
    <View className="mb-2 mt-4">
      <View className="mb-3 flex-row items-center justify-between px-5">
        <Text style={{ fontSize: 20, fontWeight: "700", letterSpacing: 1, color: colors.textPrimary }}>{title}</Text>
        <Text style={{ fontSize: 12, color: colors.textTertiary }}>
          {active + 1} / {posters.length}
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {posters.map((p) => (
          <TouchableOpacity
            key={p.id}
            activeOpacity={0.95}
            style={{ width: SCREEN_W }}
            onPress={() => router.push({ pathname: "/collection/[id]", params: { id: p.id } })}
          >
            <Image source={p.image} style={{ width: SCREEN_W, height: POSTER_H }} contentFit="cover" />
            {/* bottom scrim */}
            <View
              className="absolute inset-x-0 bottom-0"
              style={{ height: 160, backgroundColor: "rgba(0,0,0,0.28)" }}
            />
            <View className="absolute inset-x-0 bottom-0 flex-row items-end justify-between p-6">
              <View className="flex-1 pr-4">
                <Text style={{ color: "#fff", fontSize: 12, letterSpacing: 3, fontWeight: "600", textTransform: "uppercase", opacity: 0.9 }}>
                  {p.tagline}
                </Text>
                <Text style={{ color: "#fff", fontSize: 30, fontWeight: "800", marginTop: 4 }}>{p.title}</Text>
                <View className="mt-4 flex-row items-center self-start rounded-full bg-white px-5 py-2.5">
                  <Text style={{ color: "#000", fontSize: 13, fontWeight: "700", letterSpacing: 1 }}>SHOP NOW</Text>
                  <Ionicons name="arrow-forward" size={15} color="#000" style={{ marginLeft: 6 }} />
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* pagination dots */}
      <View className="mt-4 flex-row justify-center gap-1.5">
        {posters.map((p, i) => (
          <View
            key={p.id}
            style={{
              height: 6,
              width: i === active ? 18 : 6,
              borderRadius: 3,
              backgroundColor: i === active ? colors.textPrimary : colors.border,
            }}
          />
        ))}
      </View>
    </View>
  );
}

export default ShopScreen;
