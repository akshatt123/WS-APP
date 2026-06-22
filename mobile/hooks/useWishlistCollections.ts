import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const KEY = "wishlist-collections";
// { [collectionName]: productId[] }
type Collections = Record<string, string[]>;

export default function useWishlistCollections() {
  const [collections, setCollections] = useState<Collections>({});

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      if (raw) {
        try {
          setCollections(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const persist = useCallback((next: Collections) => {
    setCollections(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const createCollection = useCallback(
    (name: string) => {
      const n = name.trim();
      if (!n) return;
      setCollections((prev) => {
        if (prev[n]) return prev;
        const next = { ...prev, [n]: [] };
        AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    []
  );

  const removeCollection = useCallback((name: string) => {
    setCollections((prev) => {
      const next = { ...prev };
      delete next[name];
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const toggleItem = useCallback((name: string, productId: string) => {
    setCollections((prev) => {
      const list = prev[name] || [];
      const has = list.includes(productId);
      const next = { ...prev, [name]: has ? list.filter((id) => id !== productId) : [...list, productId] };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return { collections, names: Object.keys(collections), createCollection, removeCollection, toggleItem, persist };
}
