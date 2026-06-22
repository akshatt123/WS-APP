import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";

const LINKS = [
  { icon: "globe-outline", title: "Website", url: "https://westside.com" },
  { icon: "logo-instagram", title: "Instagram", url: "https://instagram.com" },
  { icon: "document-text-outline", title: "Terms of Service", url: "https://westside.com/terms" },
  { icon: "shield-checkmark-outline", title: "Privacy Policy", url: "https://westside.com/privacy" },
] as const;

export default function AboutScreen() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <SimpleHeader title="About us" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="items-center px-5 py-6">
          <View className="h-20 w-20 items-center justify-center rounded-3xl bg-primary">
            <Ionicons name="diamond-outline" size={36} color={colors.primaryFg} />
          </View>
          <Text className="mt-4 text-text-primary" style={{ fontSize: 24, fontWeight: "300", letterSpacing: 6 }}>
            WESTSIDE
          </Text>
          <Text className="mt-1 text-text-tertiary" style={{ fontSize: 13 }}>
            Version 1.0.0
          </Text>
        </View>

        <View className="px-5">
          <Text className="text-text-secondary" style={{ fontSize: 15, lineHeight: 23, textAlign: "center" }}>
            Westside brings you a curated edit of fashion for women, men and kids — premium quality,
            timeless design, and a shopping experience built to feel effortless.
          </Text>

          <View className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
            {LINKS.map((l, i) => (
              <TouchableOpacity
                key={l.title}
                activeOpacity={0.7}
                onPress={() => Linking.openURL(l.url)}
                className="flex-row items-center px-4"
                style={{ height: 56, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.borderLight }}
              >
                <Ionicons name={l.icon as any} size={20} color={colors.textSecondary} style={{ width: 28 }} />
                <Text className="ml-3 flex-1 text-text-primary" style={{ fontSize: 14 }}>
                  {l.title}
                </Text>
                <Ionicons name="open-outline" size={16} color={colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>

          <Text className="mt-10 text-center text-text-tertiary" style={{ fontSize: 12 }}>
            Made with care · © 2026 Westside
          </Text>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
