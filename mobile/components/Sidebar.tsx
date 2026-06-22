import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { useAuth, useUser } from "@clerk/clerk-expo";
import { Image } from "expo-image";
import { Href, router, usePathname } from "expo-router";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Modal,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width: SCREEN_W } = Dimensions.get("window");
const PANEL_W = Math.min(320, SCREEN_W * 0.84);

interface SidebarContextValue {
  open: () => void;
  close: () => void;
}
const SidebarContext = createContext<SidebarContextValue>({ open: () => {}, close: () => {} });
export const useSidebar = () => useContext(SidebarContext);

type NavItem = { icon: keyof typeof Ionicons.glyphMap; label: string; href: Href };

const MAIN: NavItem[] = [
  { icon: "home-outline", label: "Home", href: "/(tabs)" },
  { icon: "grid-outline", label: "Categories", href: "/(tabs)/categories" },
  { icon: "search-outline", label: "Discover", href: "/(tabs)/search" },
  { icon: "bag-outline", label: "My Order", href: "/orders" },
  { icon: "person-outline", label: "My profile", href: "/(tabs)/profile" },
];

const OTHER: NavItem[] = [
  { icon: "sparkles-outline", label: "AI Stylist", href: "/stylist" },
  { icon: "settings-outline", label: "Settings", href: "/privacy-security" },
  { icon: "headset-outline", label: "Support", href: "/support" },
  { icon: "information-circle-outline", label: "About us", href: "/about" },
];

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [mounted, setMounted] = useState(false);
  const translateX = useRef(new Animated.Value(-PANEL_W)).current;
  const backdrop = useRef(new Animated.Value(0)).current;

  const open = () => {
    setMounted(true);
    setVisible(true);
  };

  const close = () => {
    Animated.parallel([
      Animated.timing(translateX, { toValue: -PANEL_W, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
      Animated.timing(backdrop, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => {
      setVisible(false);
      setMounted(false);
    });
  };

  useEffect(() => {
    if (visible) {
      translateX.setValue(-PANEL_W);
      backdrop.setValue(0);
      Animated.parallel([
        Animated.timing(translateX, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(backdrop, { toValue: 1, duration: 260, useNativeDriver: true }),
      ]).start();
    }
  }, [visible, translateX, backdrop]);

  const value = useMemo(() => ({ open, close }), []);

  return (
    <SidebarContext.Provider value={value}>
      {children}
      {mounted && (
        <Modal transparent visible animationType="none" onRequestClose={close} statusBarTranslucent>
          <View className="flex-1 flex-row">
            <SidebarPanel translateX={translateX} onClose={close} />
            <Animated.View style={{ flex: 1, opacity: backdrop }}>
              <Pressable className="flex-1 bg-black/45" onPress={close} />
            </Animated.View>
          </View>
        </Modal>
      )}
    </SidebarContext.Provider>
  );
}

function SidebarPanel({ translateX, onClose }: { translateX: Animated.Value; onClose: () => void }) {
  const { colors, isDark, setMode } = useTheme();
  const { user } = useUser();
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const go = (href: Href) => {
    onClose();
    setTimeout(() => router.push(href), 180);
  };

  const isActive = (href: Href) => {
    const h = String(href);
    if (h === "/(tabs)") return pathname === "/" || pathname === "/(tabs)";
    const leaf = h.replace("/(tabs)", "");
    return pathname === leaf || pathname.endsWith(leaf);
  };

  return (
    <Animated.View
      style={{ width: PANEL_W, transform: [{ translateX }], paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}
      className="bg-background"
    >
      <View className="flex-1 px-5">
        {/* Profile header */}
        <View className="flex-row items-center pb-6 pt-2">
          <Image
            source={user?.imageUrl || require("@/assets/images/auth-image.png")}
            style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface }}
            contentFit="cover"
          />
          <View className="ml-3 flex-1">
            <Text className="text-text-primary" style={{ fontSize: 16, fontWeight: "700" }} numberOfLines={1}>
              {user?.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : "Westside Customer"}
            </Text>
            <Text className="mt-0.5 text-text-secondary" style={{ fontSize: 13 }} numberOfLines={1}>
              {user?.emailAddresses?.[0]?.emailAddress || "customer@westside.com"}
            </Text>
          </View>
        </View>

        {/* Main nav */}
        <View className="gap-1">
          {MAIN.map((item) => (
            <Row key={item.label} item={item} active={isActive(item.href)} colors={colors} onPress={() => go(item.href)} />
          ))}
        </View>

        <Text className="mb-2 mt-7 text-text-tertiary" style={{ fontSize: 12, fontWeight: "600", letterSpacing: 1.5 }}>
          OTHER
        </Text>
        <View className="gap-1">
          {OTHER.map((item) => (
            <Row key={item.label} item={item} active={isActive(item.href)} colors={colors} onPress={() => go(item.href)} />
          ))}
          <Row
            item={{ icon: "log-out-outline", label: "Log out", href: "/(tabs)" }}
            active={false}
            colors={colors}
            danger
            onPress={() => {
              onClose();
              setTimeout(() => signOut(), 180);
            }}
          />
        </View>

        <View className="flex-1" />

        {/* Light / Dark toggle */}
        <View className="flex-row rounded-full bg-surface p-1.5">
          <ToggleHalf
            label="Light"
            icon="sunny-outline"
            active={!isDark}
            colors={colors}
            onPress={() => setMode("light")}
          />
          <ToggleHalf
            label="Dark"
            icon="moon-outline"
            active={isDark}
            colors={colors}
            onPress={() => setMode("dark")}
          />
        </View>
      </View>
    </Animated.View>
  );
}

function Row({
  item,
  active,
  colors,
  onPress,
  danger,
}: {
  item: NavItem;
  active: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      className={`flex-row items-center rounded-2xl px-4 ${active ? "bg-surface" : ""}`}
      style={{ height: 52 }}
    >
      <Ionicons
        name={item.icon}
        size={22}
        color={danger ? colors.red : active ? colors.textPrimary : colors.textSecondary}
      />
      <Text
        className="ml-4"
        style={{
          fontSize: 15,
          fontWeight: active ? "700" : "500",
          color: danger ? colors.red : active ? colors.textPrimary : colors.textSecondary,
        }}
      >
        {item.label}
      </Text>
    </TouchableOpacity>
  );
}

function ToggleHalf({
  label,
  icon,
  active,
  colors,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className={`flex-1 flex-row items-center justify-center rounded-full py-2.5 ${active ? "bg-background" : ""}`}
      style={active ? { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 } : undefined}
    >
      <Ionicons name={icon} size={16} color={active ? colors.textPrimary : colors.textTertiary} />
      <Text
        className="ml-2"
        style={{ fontSize: 13, fontWeight: active ? "700" : "500", color: active ? colors.textPrimary : colors.textTertiary }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}
