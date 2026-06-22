import SafeScreen from "@/components/SafeScreen";
import SimpleHeader from "@/components/SimpleHeader";
import { useApi } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { formatPrice } from "@/lib/utils";
import { Product } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import * as Speech from "expo-speech";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

interface Msg {
  role: "user" | "assistant";
  text: string;
  image?: string;
  products?: Product[];
  suggestions?: string[];
}

const STARTERS = ["Ethnic outfit for a wedding", "Casual summer look", "Office formals", "Goa beach vacation"];

export default function StylistScreen() {
  const { colors } = useTheme();
  const api = useApi();
  const inputRef = useRef<TextInput>(null);
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: "Hi! I'm Gem, your AI stylist 👗 Tell me the occasion and I'll pull looks for you.",
      suggestions: STARTERS,
    },
  ]);
  const [input, setInput] = useState("");
  const [attached, setAttached] = useState<{ uri: string; base64: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const toEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.5, base64: true, mediaTypes: ["images"] });
    if (!r.canceled && r.assets?.[0]?.base64) setAttached({ uri: r.assets[0].uri, base64: r.assets[0].base64 });
  };

  const sendText = async (text: string, imageB64?: string, imageUri?: string) => {
    if (!text && !imageB64) return;
    setMessages((m) => [...m, { role: "user", text: text || "Style this for me", image: imageUri }]);
    setInput("");
    setAttached(null);
    setLoading(true);
    toEnd();
    try {
      const { data } = await api.post("/ai/stylist", { message: text, image: imageB64 });
      setMessages((m) => [...m, { role: "assistant", text: data.reply, products: data.products, suggestions: data.suggestions }]);
      Speech.stop();
      Speech.speak(data.reply, { rate: 1.0 });
    } catch (e: any) {
      setMessages((m) => [...m, { role: "assistant", text: e?.response?.data?.error || "Sorry, I couldn't process that. Please try again." }]);
    } finally {
      setLoading(false);
      toEnd();
    }
  };

  const onSend = () => sendText(input.trim(), attached?.base64, attached?.uri);

  // --- Voice input (ASR via Gemini) ---
  const recRef = useRef<Audio.Recording | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);

  const REC_OPTIONS: Audio.RecordingOptions = {
    isMeteringEnabled: false,
    android: {
      extension: ".aac",
      outputFormat: Audio.AndroidOutputFormat.AAC_ADTS,
      audioEncoder: Audio.AndroidAudioEncoder.AAC,
      sampleRate: 44100,
      numberOfChannels: 1,
      bitRate: 96000,
    },
    ios: {
      extension: ".wav",
      audioQuality: Audio.IOSAudioQuality.HIGH,
      outputFormat: Audio.IOSOutputFormat.LINEARPCM,
      sampleRate: 16000,
      numberOfChannels: 1,
      bitRate: 96000,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {},
  };

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) return Alert.alert("Microphone needed", "Allow microphone access to use voice.");
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(REC_OPTIONS);
      await rec.startAsync();
      recRef.current = rec;
      setRecording(true);
    } catch {
      Alert.alert("Recording error", "Couldn't start recording.");
    }
  };

  const stopRecording = async () => {
    const rec = recRef.current;
    recRef.current = null;
    setRecording(false);
    if (!rec) return;
    setTranscribing(true);
    try {
      await rec.stopAndUnloadAsync();
      const uri = rec.getURI();
      if (!uri) throw new Error("no audio");
      const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const mimeType = Platform.OS === "ios" ? "audio/wav" : "audio/aac";
      const { data } = await api.post("/ai/transcribe", { audio: b64, mimeType });
      const text = (data?.text || "").trim();
      if (text) sendText(text);
      else Alert.alert("Didn't catch that", "Please try speaking again.");
    } catch (e: any) {
      Alert.alert("Voice failed", e?.response?.data?.error || "Couldn't transcribe your voice.");
    } finally {
      setTranscribing(false);
    }
  };

  const onMic = () => (recording ? stopRecording() : startRecording());

  return (
    <SafeScreen>
      <SimpleHeader title="AI Stylist" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1">
        <ScrollView ref={scrollRef} className="flex-1" contentContainerStyle={{ padding: 16, paddingBottom: 20 }} keyboardShouldPersistTaps="handled">
          {messages.map((m, i) => (
            <View key={i} className={m.role === "user" ? "items-end" : "items-start"}>
              <View className={`mb-2 max-w-[85%] rounded-2xl px-4 py-3 ${m.role === "user" ? "bg-primary" : "bg-surface"}`}>
                {m.image && <Image source={{ uri: m.image }} style={{ width: 150, height: 150, borderRadius: 12, marginBottom: 8 }} contentFit="cover" />}
                <Text style={{ fontSize: 14, lineHeight: 20, color: m.role === "user" ? colors.primaryFg : colors.textPrimary }}>{m.text}</Text>
              </View>

              {/* top-5 product results — tappable, open product page */}
              {!!m.products?.length && (
                <View className="mb-2 w-full">
                  {m.products.slice(0, 5).map((p) => (
                    <TouchableOpacity
                      key={p._id}
                      activeOpacity={0.8}
                      onPress={() => router.push(`/product/${p._id}`)}
                      className="mb-2 flex-row items-center rounded-2xl border border-border bg-surface p-2.5"
                    >
                      <Image source={p.images[0]} style={{ width: 54, height: 68, borderRadius: 10, backgroundColor: colors.background }} contentFit="cover" />
                      <View className="ml-3 flex-1">
                        <Text numberOfLines={2} style={{ fontSize: 13, color: colors.textPrimary }}>{p.name}</Text>
                        <Text style={{ marginTop: 3, fontSize: 14, fontWeight: "700", color: colors.textPrimary }}>{formatPrice(p.price)}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* quick-reply suggestion chips */}
              {!!m.suggestions?.length && m.role === "assistant" && (
                <View className="mb-3 flex-row flex-wrap gap-2">
                  {m.suggestions.map((s) => (
                    <TouchableOpacity key={s} activeOpacity={0.8} onPress={() => sendText(s)} className="rounded-full border border-border bg-background px-3.5 py-2">
                      <Text style={{ fontSize: 13, fontWeight: "600", color: colors.textPrimary }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          ))}
          {loading && (
            <View className="items-start">
              <View className="mb-2 rounded-2xl bg-surface px-4 py-3"><ActivityIndicator color={colors.textPrimary} /></View>
            </View>
          )}
        </ScrollView>

        {/* Composer */}
        <View className="border-t border-border-light px-3 pb-6 pt-2">
          {attached && (
            <View className="mb-2 flex-row items-center">
              <Image source={{ uri: attached.uri }} style={{ width: 44, height: 44, borderRadius: 8 }} contentFit="cover" />
              <Text className="ml-2 flex-1 text-text-secondary" style={{ fontSize: 12 }}>Photo attached</Text>
              <TouchableOpacity onPress={() => setAttached(null)}><Ionicons name="close-circle" size={20} color={colors.textTertiary} /></TouchableOpacity>
            </View>
          )}
          <View className="flex-row items-center rounded-full border border-border bg-surface px-2" style={{ minHeight: 50 }}>
            <TouchableOpacity onPress={pickImage} className="h-9 w-9 items-center justify-center"><Ionicons name="image-outline" size={22} color={colors.textPrimary} /></TouchableOpacity>
            <TouchableOpacity onPress={onMic} disabled={transcribing} className="h-9 w-9 items-center justify-center">
              {transcribing ? (
                <ActivityIndicator size="small" color={colors.textPrimary} />
              ) : (
                <Ionicons name={recording ? "stop-circle" : "mic-outline"} size={23} color={recording ? colors.red : colors.textPrimary} />
              )}
            </TouchableOpacity>
            <TextInput ref={inputRef} value={input} onChangeText={setInput} placeholder={recording ? "Listening…" : "Ask your stylist…"} placeholderTextColor={colors.textTertiary} className="flex-1 px-2 text-text-primary" style={{ fontSize: 15 }} onSubmitEditing={onSend} returnKeyType="send" />
            <TouchableOpacity onPress={onSend} disabled={loading} className="h-10 w-10 items-center justify-center rounded-full bg-primary">
              <Ionicons name="arrow-up" size={20} color={colors.primaryFg} />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeScreen>
  );
}
