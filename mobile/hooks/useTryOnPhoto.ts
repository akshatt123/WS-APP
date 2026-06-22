import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const PHOTO_KEY = "tryon-photo";
const CONSENT_KEY = "tryon-consent";

export interface TryOnPhoto {
  base64: string;
  uri: string;
}

export default function useTryOnPhoto() {
  const [photo, setPhoto] = useState<TryOnPhoto | null>(null);
  const [consented, setConsented] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p, c] = await Promise.all([AsyncStorage.getItem(PHOTO_KEY), AsyncStorage.getItem(CONSENT_KEY)]);
        if (p) setPhoto(JSON.parse(p));
        setConsented(c === "1");
      } catch {}
      setLoading(false);
    })();
  }, []);

  const savePhoto = useCallback(async (next: TryOnPhoto) => {
    setPhoto(next);
    await AsyncStorage.setItem(PHOTO_KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const clearPhoto = useCallback(async () => {
    setPhoto(null);
    await AsyncStorage.removeItem(PHOTO_KEY).catch(() => {});
  }, []);

  const giveConsent = useCallback(async () => {
    setConsented(true);
    await AsyncStorage.setItem(CONSENT_KEY, "1").catch(() => {});
  }, []);

  return { photo, consented, loading, savePhoto, clearPhoto, giveConsent };
}
