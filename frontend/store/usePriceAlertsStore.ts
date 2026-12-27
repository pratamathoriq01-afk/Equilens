import { create } from "zustand";
import type { StreamQuoteTick } from "@/types/fundamental";

const STORAGE_KEY = "equilens_price_alerts_v4";

export interface PriceAlertItem {
  id: string;
  ticker: string;
  condition: "above" | "below";
  targetPrice: number;
  note: string;
  active: boolean;
  triggeredAt: string | null;
}

export interface LiveToastItem {
  id: string;
  title: string;
  detail: string;
  tone: "positive" | "negative" | "info";
}

function saveAlerts(alerts: PriceAlertItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(alerts));
  } catch {
    // ignore quota
  }
}

interface PriceAlertsState {
  alerts: PriceAlertItem[];
  toasts: LiveToastItem[];
  alertModalTicker: string | null;
  hydrated: boolean;

  hydrateAlerts: () => void;
  openAlertModal: (ticker: string) => void;
  closeAlertModal: () => void;
  addAlert: (params: {
    ticker: string;
    condition: "above" | "below";
    targetPrice: number;
    note?: string;
  }) => void;
  removeAlert: (id: string) => void;
  toggleAlert: (id: string) => void;
  pushToast: (toast: Omit<LiveToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  evaluateQuotes: (quotes: Record<string, StreamQuoteTick>) => void;
}

export const usePriceAlertsStore = create<PriceAlertsState>((set, get) => ({
  alerts: [],
  toasts: [],
  alertModalTicker: null,
  hydrated: false,

  hydrateAlerts: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PriceAlertItem[];
        if (Array.isArray(parsed)) {
          set({ alerts: parsed, hydrated: true });
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    set({ hydrated: true });
  },

  openAlertModal: (ticker) =>
    set({ alertModalTicker: ticker.trim().toUpperCase() }),

  closeAlertModal: () => set({ alertModalTicker: null }),

  addAlert: ({ ticker, condition, targetPrice, note = "" }) => {
    const code = ticker.trim().toUpperCase();
    if (!code || !Number.isFinite(targetPrice) || targetPrice <= 0) return;
    const next: PriceAlertItem[] = [
      {
        id: `alrt-${code}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        ticker: code,
        condition,
        targetPrice: Math.round(targetPrice),
        note: note.trim(),
        active: true,
        triggeredAt: null,
      },
      ...get().alerts,
    ].slice(0, 50);
    saveAlerts(next);
    set({ alerts: next });
  },

  removeAlert: (id) => {
    const next = get().alerts.filter((a) => a.id !== id);
    saveAlerts(next);
    set({ alerts: next });
  },

  toggleAlert: (id) => {
    const next = get().alerts.map((a) =>
      a.id === id
        ? { ...a, active: !a.active, triggeredAt: !a.active ? null : a.triggeredAt }
        : a
    );
    saveAlerts(next);
    set({ alerts: next });
  },

  pushToast: (toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const next = [{ ...toast, id }, ...get().toasts].slice(0, 5);
    set({ toasts: next });
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 6500);
    }
  },

  dismissToast: (id) => {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },

  evaluateQuotes: (quotes) => {
    const prev = get().alerts;
    let changed = false;
    const triggeredToasts: Omit<LiveToastItem, "id">[] = [];

    const next = prev.map((alrt) => {
      if (!alrt.active) return alrt;
      const tick = quotes[alrt.ticker];
      if (!tick || tick.price <= 0) return alrt;
      const hit =
        (alrt.condition === "above" && tick.price >= alrt.targetPrice) ||
        (alrt.condition === "below" && tick.price <= alrt.targetPrice);
      if (!hit) return alrt;

      changed = true;
      triggeredToasts.push({
        title: `Alert Harga ${alrt.ticker} Terpicu!`,
        detail: `Harga live Rp ${Math.round(tick.price).toLocaleString("id-ID")} ${
          alrt.condition === "above" ? "≥" : "≤"
        } target Rp ${alrt.targetPrice.toLocaleString("id-ID")}${
          alrt.note ? ` — ${alrt.note}` : ""
        }`,
        tone: alrt.condition === "above" ? "positive" : "negative",
      });

      return {
        ...alrt,
        active: false,
        triggeredAt: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
    });

    if (changed) {
      saveAlerts(next);
      set({ alerts: next });
      for (const t of triggeredToasts) {
        get().pushToast(t);
      }
    }
  },
}));
