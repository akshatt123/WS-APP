import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";

const CHANNELS = [
  { icon: "chatbubble-ellipses-outline", title: "Live chat", subtitle: "Typically replies in a few minutes", action: () => {} },
  { icon: "mail-outline", title: "Email us", subtitle: "support@gemstore.com", action: () => Linking.openURL("mailto:support@gemstore.com") },
  { icon: "call-outline", title: "Call us", subtitle: "+91 90670 64957", action: () => Linking.openURL("tel:+919067064957") },
  { icon: "logo-whatsapp", title: "WhatsApp", subtitle: "Chat on WhatsApp", action: () => Linking.openURL("https://wa.me/919067064957") },
] as const;

const FAQS = [
  "How do I track my order?",
  "What is the return policy?",
  "How long does delivery take?",
  "How do I change my address?",
];

export default function SupportScreen() {
  const { colors } = useTheme();
  return (
    <SafeScreen>
      <SimpleHeader title="Support" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5">
          <Text className="mb-3 text-text-primary" style={{ fontSize: 22, fontWeight: "700" }}>
            How can we help?
          </Text>
          <Text className="mb-6 text-text-secondary" style={{ fontSize: 14, lineHeight: 20 }}>
            Reach us through any channel below — our team is here for you 24/7.
          </Text>

          <View className="gap-3">
            {CHANNELS.map((c) => (
              <TouchableOpacity
                key={c.title}
                activeOpacity={0.8}
                onPress={c.action}
                className="flex-row items-center rounded-2xl border border-border bg-surface px-4 py-4"
              >
                <View className="h-11 w-11 items-center justify-center rounded-full bg-background">
                  <Ionicons name={c.icon as any} size={20} color={colors.textPrimary} />
                </View>
                <View className="ml-4 flex-1">
                  <Text className="text-text-primary" style={{ fontSize: 15, fontWeight: "600" }}>
                    {c.title}
                  </Text>
                  <Text className="mt-0.5 text-text-secondary" style={{ fontSize: 13 }}>
                    {c.subtitle}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>

          <Text className="mb-3 mt-8 text-text-primary" style={{ fontSize: 16, fontWeight: "700" }}>
            Frequently asked
          </Text>
          <View className="overflow-hidden rounded-2xl border border-border bg-surface">
            {FAQS.map((q, i) => (
              <TouchableOpacity
                key={q}
                activeOpacity={0.7}
                className="flex-row items-center px-4"
                style={{ height: 54, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.borderLight }}
              >
                <Text className="flex-1 text-text-primary" style={{ fontSize: 14 }}>
                  {q}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
