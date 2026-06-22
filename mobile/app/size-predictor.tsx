import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { Build, Chest, Fit, Gender, predictSize, Size } from "@/lib/sizing";
import { useTheme } from "@/lib/theme";
import { useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";

function Pills<T extends string>({
  label,
  value,
  options,
  onChange,
  optional,
}: {
  label: string;
  value: T | null;
  options: { v: T; l: string }[];
  onChange: (v: T) => void;
  optional?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View className="mb-5">
      <Text className="mb-2 text-text-secondary" style={{ fontSize: 13, fontWeight: "600" }}>
        {label} {optional && <Text className="text-text-tertiary" style={{ fontWeight: "400" }}>(optional)</Text>}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((o) => {
          const active = value === o.v;
          return (
            <TouchableOpacity
              key={o.v}
              activeOpacity={0.8}
              onPress={() => onChange(o.v)}
              className={`rounded-full border px-4 py-2.5 ${active ? "border-primary bg-primary" : "border-border bg-surface"}`}
            >
              <Text style={{ fontSize: 13, fontWeight: "600", color: active ? colors.primaryFg : colors.textSecondary }}>{o.l}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function SizePredictorScreen() {
  const { colors } = useTheme();
  const [gender, setGender] = useState<Gender | null>(null);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [fit, setFit] = useState<Fit | null>(null);
  const [abdomen, setAbdomen] = useState<Build | null>(null);
  const [chest, setChest] = useState<Chest | null>(null);
  const [result, setResult] = useState<{ size: Size; fitScore: number; alt?: Size } | null>(null);

  const ready = gender && fit && Number(height) > 0 && Number(weight) > 0;

  const onPredict = () => {
    if (!ready) return;
    setResult(
      predictSize({
        gender,
        height: Number(height),
        weight: Number(weight),
        fit,
        abdomen: abdomen || undefined,
        chest: chest || undefined,
      })
    );
  };

  return (
    <SafeScreen>
      <SimpleHeader title="Find my size" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Pills label="Gender" value={gender} onChange={(v) => { setGender(v); setResult(null); }} options={[{ v: "male", l: "Male" }, { v: "female", l: "Female" }]} />

        <View className="mb-5 flex-row gap-3">
          <View className="flex-1">
            <Text className="mb-2 text-text-secondary" style={{ fontSize: 13, fontWeight: "600" }}>Height (cm)</Text>
            <TextInput value={height} onChangeText={(t) => { setHeight(t); setResult(null); }} keyboardType="number-pad" placeholder="170" placeholderTextColor={colors.textTertiary} className="rounded-2xl border border-border bg-surface px-4 text-text-primary" style={{ height: 52, fontSize: 15 }} />
          </View>
          <View className="flex-1">
            <Text className="mb-2 text-text-secondary" style={{ fontSize: 13, fontWeight: "600" }}>Weight (kg)</Text>
            <TextInput value={weight} onChangeText={(t) => { setWeight(t); setResult(null); }} keyboardType="number-pad" placeholder="65" placeholderTextColor={colors.textTertiary} className="rounded-2xl border border-border bg-surface px-4 text-text-primary" style={{ height: 52, fontSize: 15 }} />
          </View>
        </View>

        <Pills label="Preferred fit" value={fit} onChange={(v) => { setFit(v); setResult(null); }} options={[{ v: "fitted", l: "Fitted" }, { v: "normal", l: "Normal" }, { v: "loose", l: "Loose" }]} />
        <Pills label="Abdomen" value={abdomen} onChange={(v) => { setAbdomen(v); setResult(null); }} optional options={[{ v: "flat", l: "Flat" }, { v: "medium", l: "Medium" }, { v: "building", l: "Building" }]} />
        <Pills label="Chest" value={chest} onChange={(v) => { setChest(v); setResult(null); }} optional options={[{ v: "narrow", l: "Narrow" }, { v: "medium", l: "Medium" }, { v: "wide", l: "Wide" }]} />

        <TouchableOpacity onPress={onPredict} disabled={!ready} activeOpacity={0.88} className="mt-2 h-[54px] items-center justify-center rounded-2xl" style={{ backgroundColor: ready ? colors.primary : colors.border }}>
          <Text style={{ fontSize: 14, fontWeight: "700", letterSpacing: 1, color: ready ? colors.primaryFg : colors.textTertiary }}>VIEW RECOMMENDATION</Text>
        </TouchableOpacity>

        {result && (
          <View className="mt-7 items-center rounded-3xl border border-border bg-surface p-6">
            <Text className="text-text-tertiary" style={{ fontSize: 12, letterSpacing: 2, fontWeight: "600", textTransform: "uppercase" }}>Recommended size</Text>
            <Text className="mt-2 text-text-primary" style={{ fontSize: 56, fontWeight: "800" }}>{result.size}</Text>
            <View className="mt-3 flex-row items-center">
              <View className="h-2 w-32 overflow-hidden rounded-full bg-background">
                <View style={{ height: "100%", width: `${result.fitScore}%`, backgroundColor: colors.green }} />
              </View>
              <Text className="ml-3 text-text-primary" style={{ fontSize: 14, fontWeight: "700" }}>{result.fitScore}% fit</Text>
            </View>
            {result.alt && (
              <Text className="mt-3 text-text-secondary" style={{ fontSize: 13 }}>Prefer it roomier? Try size {result.alt}.</Text>
            )}
          </View>
        )}
      </ScrollView>
    </SafeScreen>
  );
}
