import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import useTryOnPhoto from "@/hooks/useTryOnPhoto";
import { useApi } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";

const OPTIONS = {
  gender: ["Male", "Female"],
  skinTone: ["Fair", "Light", "Medium", "Tan", "Deep"],
  body: ["Slim", "Average", "Athletic", "Plus"],
  faceShape: ["Oval", "Round", "Square", "Heart", "Long"],
  hairStyle: ["Short", "Medium", "Long", "Curly", "Bun", "Bald"],
  hairColor: ["Black", "Brown", "Blonde", "Red", "Grey"],
  eyeColor: ["Brown", "Black", "Blue", "Green", "Hazel"],
  noseType: ["Small", "Medium", "Wide"],
  lipsType: ["Thin", "Medium", "Full"],
} as const;

const LABELS: Record<string, string> = {
  gender: "Gender",
  skinTone: "Skin tone",
  body: "Body type",
  faceShape: "Face shape",
  hairStyle: "Hair style",
  hairColor: "Hair color",
  eyeColor: "Eye color",
  noseType: "Nose",
  lipsType: "Lips",
};

type Attrs = Record<string, string>;

export default function AvatarScreen() {
  const { colors } = useTheme();
  const api = useApi();
  const { savePhoto } = useTryOnPhoto();

  const [attrs, setAttrs] = useState<Attrs>({ gender: "Male" });
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null); // base64

  const set = (k: string, v: string) => {
    setAttrs((a) => ({ ...a, [k]: v }));
    setPreview(null);
  };

  const generate = async () => {
    setLoading(true);
    setPreview(null);
    try {
      const lower: Attrs = {};
      Object.entries(attrs).forEach(([k, v]) => (lower[k] = v.toLowerCase()));
      const { data } = await api.post("/ai/avatar", { attributes: lower });
      setPreview(data.image);
    } catch (e: any) {
      Alert.alert("Couldn't create avatar", e?.response?.data?.error || "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const useAvatar = async () => {
    if (!preview) return;
    await savePhoto({ base64: preview, uri: `data:image/jpeg;base64,${preview}` });
    router.back(); // try-on re-reads on focus and uses the avatar
  };

  return (
    <SafeScreen>
      <SimpleHeader title="Build your avatar" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        {preview ? (
          <View className="items-center">
            <View className="overflow-hidden rounded-3xl bg-surface" style={{ width: 240, aspectRatio: 0.6 }}>
              <Image source={{ uri: `data:image/jpeg;base64,${preview}` }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
            </View>
            <View className="mt-5 w-full flex-row gap-3">
              <TouchableOpacity onPress={() => setPreview(null)} className="h-12 flex-1 flex-row items-center justify-center rounded-2xl border border-border" activeOpacity={0.85}>
                <Ionicons name="options-outline" size={18} color={colors.textPrimary} />
                <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "600" }}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={generate} className="h-12 flex-1 flex-row items-center justify-center rounded-2xl border border-border" activeOpacity={0.85}>
                <Ionicons name="refresh" size={18} color={colors.textPrimary} />
                <Text className="ml-2 text-text-primary" style={{ fontSize: 14, fontWeight: "600" }}>Regenerate</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity onPress={useAvatar} className="mt-3 h-[54px] w-full flex-row items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88}>
              <Ionicons name="checkmark" size={18} color={colors.primaryFg} />
              <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "700", color: colors.primaryFg }}>Use this avatar</Text>
            </TouchableOpacity>
          </View>
        ) : loading ? (
          <View className="items-center justify-center py-24">
            <ActivityIndicator size="large" color={colors.textPrimary} />
            <Text className="mt-4 text-text-secondary" style={{ fontSize: 14 }}>Creating your avatar…</Text>
          </View>
        ) : (
          <>
            <Text className="mb-5 text-text-secondary" style={{ fontSize: 14, lineHeight: 20 }}>
              Customise your avatar, then try clothes on it — no photo of yourself needed.
            </Text>
            {Object.keys(OPTIONS).map((key) => (
              <View key={key} className="mb-5">
                <Text className="mb-2 text-text-secondary" style={{ fontSize: 13, fontWeight: "600" }}>{LABELS[key]}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {(OPTIONS as any)[key].map((opt: string) => {
                    const active = attrs[key] === opt;
                    return (
                      <TouchableOpacity
                        key={opt}
                        onPress={() => set(key, opt)}
                        activeOpacity={0.8}
                        className={`rounded-full border px-4 py-2.5 ${active ? "border-primary bg-primary" : "border-border bg-surface"}`}
                      >
                        <Text style={{ fontSize: 13, fontWeight: "600", color: active ? colors.primaryFg : colors.textSecondary }}>{opt}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            ))}
            <TouchableOpacity onPress={generate} className="mt-2 h-[54px] flex-row items-center justify-center rounded-2xl bg-primary" activeOpacity={0.88}>
              <Ionicons name="sparkles" size={18} color={colors.primaryFg} />
              <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "700", letterSpacing: 1, color: colors.primaryFg }}>CREATE AVATAR</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeScreen>
  );
}
