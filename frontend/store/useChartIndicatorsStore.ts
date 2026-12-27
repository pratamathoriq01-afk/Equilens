import { create } from "zustand";
import {
  INDICATOR_MAP,
  INDICATOR_TEMPLATES,
  buildDefaultParams,
} from "@/lib/indicators/registry";
import type { ActiveIndicatorInstance } from "@/lib/indicators/types";

const STORAGE_KEY = "equilens_chart_indicators_v4";
export const MAX_PANE_INDICATORS = 3;
export const MAX_OVERLAY_INDICATORS = 12;

const DEFAULT_ACTIVE: ActiveIndicatorInstance[] = [
  {
    instanceId: "def-ema-21",
    indicatorId: "ema",
    params: { period: 21 },
    color: "#F59E0B",
    visible: true,
  },
  {
    instanceId: "def-sma-200",
    indicatorId: "sma",
    params: { period: 200 },
    color: "#3B82F6",
    visible: true,
  },
];

const DEFAULT_FAVORITES = [
  "ema",
  "sma",
  "bb",
  "supertrend",
  "vwap",
  "ichimoku",
  "rsi",
  "macd",
  "stoch",
  "adx",
  "obv",
  "cmf",
];

function persistState(
  activeIndicators: ActiveIndicatorInstance[],
  favoriteIds: string[]
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ activeIndicators, favoriteIds })
    );
  } catch {
    // ignore storage quota
  }
}

interface ChartIndicatorsState {
  activeIndicators: ActiveIndicatorInstance[];
  favoriteIds: string[];
  hydrated: boolean;

  hydrateIndicators: () => void;
  addIndicator: (
    indicatorId: string,
    customParams?: Record<string, number>,
    customColor?: string
  ) => { ok: boolean; reason?: string };
  removeIndicator: (instanceId: string) => void;
  toggleVisibility: (instanceId: string) => void;
  updateParams: (
    instanceId: string,
    nextParams: Record<string, number>,
    nextColor?: string
  ) => void;
  toggleFavorite: (indicatorId: string) => void;
  applyTemplate: (templateId: string) => void;
  clearAllIndicators: () => void;
  resetDefaultIndicators: () => void;
}

export const useChartIndicatorsStore = create<ChartIndicatorsState>(
  (set, get) => ({
    activeIndicators: DEFAULT_ACTIVE,
    favoriteIds: DEFAULT_FAVORITES,
    hydrated: false,

    hydrateIndicators: () => {
      if (typeof window === "undefined" || get().hydrated) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            activeIndicators?: ActiveIndicatorInstance[];
            favoriteIds?: string[];
          };
          const validActive = Array.isArray(parsed.activeIndicators)
            ? parsed.activeIndicators.filter(
                (i) => i && typeof i.indicatorId === "string" && INDICATOR_MAP[i.indicatorId]
              )
            : DEFAULT_ACTIVE;
          const validFavs = Array.isArray(parsed.favoriteIds)
            ? parsed.favoriteIds.filter((id) => Boolean(INDICATOR_MAP[id]))
            : DEFAULT_FAVORITES;
          set({
            activeIndicators: validActive,
            favoriteIds: validFavs.length > 0 ? validFavs : DEFAULT_FAVORITES,
            hydrated: true,
          });
          return;
        }
      } catch {
        // ignore corrupted storage
      }
      set({ hydrated: true });
    },

    addIndicator: (indicatorId, customParams, customColor) => {
      const def = INDICATOR_MAP[indicatorId];
      if (!def) return { ok: false, reason: "Indicator not found" };

      const current = get().activeIndicators;
      const paneCount = current.filter(
        (i) => INDICATOR_MAP[i.indicatorId]?.placement === "pane"
      ).length;
      const overlayCount = current.filter(
        (i) => INDICATOR_MAP[i.indicatorId]?.placement === "overlay"
      ).length;

      if (def.placement === "pane" && paneCount >= MAX_PANE_INDICATORS) {
        return {
          ok: false,
          reason: `Maksimal ${MAX_PANE_INDICATORS} panel osilator aktif bersamaan.`,
        };
      }
      if (def.placement === "overlay" && overlayCount >= MAX_OVERLAY_INDICATORS) {
        return {
          ok: false,
          reason: `Maksimal ${MAX_OVERLAY_INDICATORS} overlay harga aktif bersamaan.`,
        };
      }

      const instance: ActiveIndicatorInstance = {
        instanceId: `ind-${indicatorId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        indicatorId,
        params: { ...buildDefaultParams(def), ...(customParams ?? {}) },
        color: customColor || def.defaultColor,
        visible: true,
      };
      const next = [...current, instance];
      persistState(next, get().favoriteIds);
      set({ activeIndicators: next });
      return { ok: true };
    },

    removeIndicator: (instanceId) => {
      const next = get().activeIndicators.filter(
        (i) => i.instanceId !== instanceId
      );
      persistState(next, get().favoriteIds);
      set({ activeIndicators: next });
    },

    toggleVisibility: (instanceId) => {
      const next = get().activeIndicators.map((i) =>
        i.instanceId === instanceId ? { ...i, visible: !i.visible } : i
      );
      persistState(next, get().favoriteIds);
      set({ activeIndicators: next });
    },

    updateParams: (instanceId, nextParams, nextColor) => {
      const next = get().activeIndicators.map((i) =>
        i.instanceId === instanceId
          ? {
              ...i,
              params: { ...i.params, ...nextParams },
              color: nextColor ?? i.color,
            }
          : i
      );
      persistState(next, get().favoriteIds);
      set({ activeIndicators: next });
    },

    toggleFavorite: (indicatorId) => {
      const prev = get().favoriteIds;
      const exists = prev.includes(indicatorId);
      const nextFavs = exists
        ? prev.filter((id) => id !== indicatorId)
        : [indicatorId, ...prev];
      persistState(get().activeIndicators, nextFavs);
      set({ favoriteIds: nextFavs });
    },

    applyTemplate: (templateId) => {
      const tpl = INDICATOR_TEMPLATES.find((t) => t.id === templateId);
      if (!tpl) return;
      const next: ActiveIndicatorInstance[] = [];
      tpl.items.forEach((item, idx) => {
        const def = INDICATOR_MAP[item.indicatorId];
        if (!def) return;
        next.push({
          instanceId: `tpl-${templateId}-${idx}-${Date.now()}`,
          indicatorId: item.indicatorId,
          params: { ...buildDefaultParams(def), ...(item.params ?? {}) },
          color: item.color || def.defaultColor,
          visible: true,
        });
      });
      persistState(next, get().favoriteIds);
      set({ activeIndicators: next });
    },

    clearAllIndicators: () => {
      persistState([], get().favoriteIds);
      set({ activeIndicators: [] });
    },

    resetDefaultIndicators: () => {
      persistState(DEFAULT_ACTIVE, get().favoriteIds);
      set({ activeIndicators: DEFAULT_ACTIVE });
    },
  })
);
