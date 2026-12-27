import { create } from "zustand";
import { LOCALE_META_MAP, type LocaleCode } from "@/lib/i18n/types";

const STORAGE_KEY = "equilens_locale_v4";

function applyHtmlLocale(code: LocaleCode): void {
  if (typeof document === "undefined") return;
  const meta = LOCALE_META_MAP[code];
  document.documentElement.lang = code;
  document.documentElement.dir = meta.dir;
}

interface LocaleState {
  locale: LocaleCode;
  hydrated: boolean;
  setLocale: (code: LocaleCode) => void;
  hydrateLocale: () => void;
}

export const useLocaleStore = create<LocaleState>((set, get) => ({
  locale: "id",
  hydrated: false,

  setLocale: (code) => {
    if (!LOCALE_META_MAP[code]) return;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, code);
      } catch {
        // ignore storage quota
      }
    }
    applyHtmlLocale(code);
    set({ locale: code });
  },

  hydrateLocale: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
      if (saved && LOCALE_META_MAP[saved]) {
        applyHtmlLocale(saved);
        set({ locale: saved, hydrated: true });
        return;
      }
    } catch {
      // ignore storage errors
    }
    applyHtmlLocale("id");
    set({ hydrated: true });
  },
}));
