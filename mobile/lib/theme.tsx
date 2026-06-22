import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { vars } from "nativewind";

export type ThemeMode = "light" | "dark";

// Raw hex palette — use these for inline `style`/icon `color` props where Tailwind
// tokens can't reach. Token-based classNames (bg-background, text-text-primary, …)
// flip automatically via the CSS variables below.
export interface Palette {
  background: string;
  backgroundLight: string;
  backgroundLighter: string;
  surface: string;
  surfaceLight: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  primary: string;
  primaryFg: string;
  border: string;
  borderLight: string;
  red: string;
  green: string;
}

export const LIGHT: Palette = {
  background: "#FFFFFF",
  backgroundLight: "#F5F5F5",
  backgroundLighter: "#EBEBEB",
  surface: "#F5F5F5",
  surfaceLight: "#FFFFFF",
  textPrimary: "#000000",
  textSecondary: "#666666",
  textTertiary: "#999999",
  primary: "#000000",
  primaryFg: "#FFFFFF",
  border: "#E5E5E5",
  borderLight: "#F0F0F0",
  red: "#CC0000",
  green: "#16A34A",
};

export const DARK: Palette = {
  background: "#0B0B0C",
  backgroundLight: "#161618",
  backgroundLighter: "#1F1F22",
  surface: "#161618",
  surfaceLight: "#1F1F22",
  textPrimary: "#FFFFFF",
  textSecondary: "#A8A8AD",
  textTertiary: "#6E6E73",
  primary: "#FFFFFF",
  primaryFg: "#0B0B0C",
  border: "#2A2A2E",
  borderLight: "#222225",
  red: "#FF5A5A",
  green: "#34D399",
};

const hexToRgb = (hex: string) => {
  const n = hex.replace("#", "");
  const r = parseInt(n.substring(0, 2), 16);
  const g = parseInt(n.substring(2, 4), 16);
  const b = parseInt(n.substring(4, 6), 16);
  return `${r} ${g} ${b}`;
};

const toVars = (p: Palette) =>
  vars({
    "--color-primary": hexToRgb(p.primary),
    "--color-primary-fg": hexToRgb(p.primaryFg),
    "--color-background": hexToRgb(p.background),
    "--color-background-light": hexToRgb(p.backgroundLight),
    "--color-background-lighter": hexToRgb(p.backgroundLighter),
    "--color-surface": hexToRgb(p.surface),
    "--color-surface-light": hexToRgb(p.surfaceLight),
    "--color-text-primary": hexToRgb(p.textPrimary),
    "--color-text-secondary": hexToRgb(p.textSecondary),
    "--color-text-tertiary": hexToRgb(p.textTertiary),
    "--color-border": hexToRgb(p.border),
    "--color-border-light": hexToRgb(p.borderLight),
    "--color-red": hexToRgb(p.red),
    "--color-green": hexToRgb(p.green),
  });

interface ThemeContextValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: "light",
  isDark: false,
  colors: LIGHT,
  setMode: () => {},
  toggle: () => {},
});

const STORAGE_KEY = "app-theme-mode";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("light");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored === "light" || stored === "dark") setModeState(stored);
    });
  }, []);

  const setMode = (next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  };

  const isDark = mode === "dark";
  const colors = isDark ? DARK : LIGHT;

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, isDark, colors, setMode, toggle: () => setMode(isDark ? "light" : "dark") }),
    [mode, isDark, colors]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, toVars(colors)]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
