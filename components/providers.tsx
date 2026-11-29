"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode
} from "react";
import type { Analysis, CompareResult, Locale } from "@/lib/engine/types";
import { UI as UI_STRINGS } from "@/lib/i18n";

interface Preferences {
  locale: Locale;
  largeText: boolean;
  highContrast: boolean;
}

interface AppState {
  preferences: Preferences;
  setLocale: (locale: Locale) => void;
  toggleLargeText: () => void;
  toggleHighContrast: () => void;
  analysis: Analysis | null;
  setAnalysis: (analysis: Analysis | null) => void;
  comparison: CompareResult | null;
  setComparison: (comparison: CompareResult | null) => void;
  inputText: string;
  setInputText: (text: string) => void;
}

const AppContext = createContext<AppState | null>(null);

export function Providers({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>({
    locale: "en",
    largeText: false,
    highContrast: false
  });
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [comparison, setComparison] = useState<CompareResult | null>(null);
  const [inputText, setInputText] = useState("");

  useEffect(() => {
    const root = document.documentElement;
    root.lang = preferences.locale;
    root.classList.toggle("large-text", preferences.largeText);
    root.classList.toggle("high-contrast", preferences.highContrast);
  }, [preferences]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is optional. The app still works without it.
    });
  }, []);

  const setLocale = useCallback((locale: Locale) => {
    setPreferences((current) => ({ ...current, locale }));
  }, []);

  const toggleLargeText = useCallback(() => {
    setPreferences((current) => ({ ...current, largeText: !current.largeText }));
  }, []);

  const toggleHighContrast = useCallback(() => {
    setPreferences((current) => ({ ...current, highContrast: !current.highContrast }));
  }, []);

  const value = useMemo<AppState>(
    () => ({
      preferences,
      setLocale,
      toggleLargeText,
      toggleHighContrast,
      analysis,
      setAnalysis,
      comparison,
      setComparison,
      inputText,
      setInputText
    }),
    [
      preferences,
      setLocale,
      toggleLargeText,
      toggleHighContrast,
      analysis,
      comparison,
      inputText
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside Providers");
  return context;
}

export function useT() {
  const { preferences } = useApp();
  return {
    locale: preferences.locale,
    t: (key: string) => {
      const strings = UI_STRINGS[preferences.locale] ?? UI_STRINGS.en;
      return strings[key] ?? UI_STRINGS.en[key] ?? key;
    }
  };
}

