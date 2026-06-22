import { getSizeChart, toCm } from "@/lib/sizing";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

export default function SizeChart({
  visible,
  onClose,
  category,
}: {
  visible: boolean;
  onClose: () => void;
  category?: string;
}) {
  const { colors } = useTheme();
  const chart = getSizeChart(category);
  const [unit, setUnit] = useState<"in" | "cm">("in");

  const headers = ["Size", "Brand Size", ...chart.measures];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <View className="rounded-t-3xl bg-background p-6" style={{ paddingBottom: 32 }}>
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-text-primary" style={{ fontSize: 18, fontWeight: "700" }}>Size Guide</Text>
            <TouchableOpacity onPress={onClose} className="h-9 w-9 items-center justify-center rounded-full bg-surface">
              <Ionicons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View className="mb-3 flex-row items-center justify-between">
            <Text className="text-text-secondary" style={{ fontSize: 14, fontWeight: "600" }}>Garment Measurement</Text>
            {/* in / cm toggle */}
            <View className="flex-row rounded-full bg-surface p-1">
              {(["in", "cm"] as const).map((u) => (
                <TouchableOpacity key={u} onPress={() => setUnit(u)} className={`rounded-full px-4 py-1 ${unit === u ? "bg-primary" : ""}`}>
                  <Text style={{ fontSize: 13, fontWeight: "700", color: unit === u ? colors.primaryFg : colors.textSecondary }}>{u}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* header row */}
          <View className="flex-row rounded-xl bg-surface" style={{ paddingVertical: 10 }}>
            {headers.map((h) => (
              <Text key={h} className="flex-1 text-center text-text-secondary" style={{ fontSize: 11, fontWeight: "700" }}>{h}</Text>
            ))}
          </View>
          {chart.rows.map((row, i) => (
            <View key={row.size} className="flex-row items-center" style={{ paddingVertical: 12, borderBottomWidth: i === chart.rows.length - 1 ? 0 : 1, borderBottomColor: colors.borderLight }}>
              <Text className="flex-1 text-center" style={{ fontSize: 13, fontWeight: "700", color: colors.textPrimary }}>{row.size}</Text>
              <Text className="flex-1 text-center" style={{ fontSize: 13, color: colors.textPrimary }}>{row.brand}</Text>
              {row.in.map((v, j) => (
                <Text key={j} className="flex-1 text-center" style={{ fontSize: 13, color: colors.textPrimary }}>{unit === "in" ? v : toCm(v)}</Text>
              ))}
            </View>
          ))}

          <TouchableOpacity
            onPress={() => { onClose(); router.push("/size-predictor"); }}
            activeOpacity={0.88}
            className="mt-5 h-[52px] flex-row items-center justify-center rounded-2xl bg-primary"
          >
            <Ionicons name="sparkles-outline" size={17} color={colors.primaryFg} />
            <Text style={{ marginLeft: 8, fontSize: 14, fontWeight: "700", color: colors.primaryFg }}>Find my perfect size</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
