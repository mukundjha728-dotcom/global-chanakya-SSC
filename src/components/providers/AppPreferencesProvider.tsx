"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { LanguageCode } from "@/lib/schemas/content";
import type { UserProfileRecord } from "@/lib/data/types";

export interface AskContextPayload {
  initialQuery: string;
  autoSend?: boolean;
  mode:
    | "doubt"
    | "trick"
    | "hinglish"
    | "pyq"
    | "mini_quiz"
    | "news_analysis"
    | "weak_topic";
  context?: {
    articleHeadline?: string;
    articleBullets?: string[];
    questionText?: string;
    selectedOption?: string;
    correctOption?: string;
  };
}

interface AppPreferencesContextValue {
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  toggleLang: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  profile: UserProfileRecord | null;
  refreshProfile: () => Promise<void>;
  askDrawerPayload: AskContextPayload | null;
  openAskDrawer: (payload?: AskContextPayload) => void;
  closeAskDrawer: () => void;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

export function AppPreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<LanguageCode>("EN");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [askDrawerPayload, setAskDrawerPayload] =
    useState<AskContextPayload | null>(null);

  const refreshProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/profile");
      if (!res.ok) return;
      const data = (await res.json()) as { profile: UserProfileRecord | null };
      setProfile(data.profile);
      if (data.profile?.preferred_lang) {
        setLangState(data.profile.preferred_lang);
      }
    } catch {
      // Ignore offline/unconfigured auth profile fetch
    }
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("gc_theme");
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
    const initialTheme =
      savedTheme === "dark" || savedTheme === "light"
        ? savedTheme
        : prefersDark
          ? "dark"
          : "light";
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    queueMicrotask(() => {
      const savedLang = window.localStorage.getItem("gc_lang");
      if (savedLang === "EN" || savedLang === "HI") {
        setLangState(savedLang);
      }
      setTheme(initialTheme);
      void refreshProfile();
    });

    // Register lightweight PWA service worker
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, [refreshProfile]);

  const setLang = (next: LanguageCode) => {
    setLangState(next);
    window.localStorage.setItem("gc_lang", next);
  };

  const toggleLang = () => {
    setLang(lang === "EN" ? "HI" : "EN");
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    window.localStorage.setItem("gc_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const openAskDrawer = (payload?: AskContextPayload) => {
    setAskDrawerPayload(
      payload ?? {
        initialQuery: "",
        mode: "doubt",
      }
    );
  };

  const closeAskDrawer = () => {
    setAskDrawerPayload(null);
  };

  return (
    <AppPreferencesContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        theme,
        toggleTheme,
        profile,
        refreshProfile,
        askDrawerPayload,
        openAskDrawer,
        closeAskDrawer,
      }}
    >
      {children}
    </AppPreferencesContext.Provider>
  );
}

export function useAppPreferences() {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error("useAppPreferences must be used within AppPreferencesProvider");
  }
  return ctx;
}
