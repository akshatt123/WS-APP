import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

const KEY = "search-history";
const MAX = 8;

export default function useSearchHistory() {
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      if (raw) {
        try {
          setHistory(JSON.parse(raw));
        } catch {}
      }
    });
  }, []);

  const persist = useCallback((next: string[]) => {
    setHistory(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  }, []);

  const addTerm = useCallback(
    (term: string) => {
      const t = term.trim();
      if (!t) return;
      setHistory((prev) => {
        const next = [t, ...prev.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
        AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    []
  );

  const removeTerm = useCallback(
    (term: string) => {
      setHistory((prev) => {
        const next = prev.filter((x) => x !== term);
        AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    []
  );

  const clear = useCallback(() => persist([]), [persist]);

  return { history, addTerm, removeTerm, clear };
}
