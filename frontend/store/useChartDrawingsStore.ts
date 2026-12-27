import { create } from "zustand";

export type DrawingToolType =
  | "cursor"
  | "trendline"
  | "hline"
  | "fib"
  | "rect"
  | "long_pos"
  | "short_pos";

export interface ChartAnchorPoint {
  time: string | number;
  price: number;
}

export interface ChartDrawingObject {
  id: string;
  ticker: string;
  type: Exclude<DrawingToolType, "cursor">;
  p1: ChartAnchorPoint;
  p2?: ChartAnchorPoint;
  /** Optional 3rd anchor or stop-loss price for Long/Short R:R Position boxes */
  stopPrice?: number;
  color?: string;
  createdAt: number;
}

const DRAWINGS_STORAGE_KEY = "equilens_chart_drawings_v1";

function persistDrawings(byTicker: Record<string, ChartDrawingObject[]>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAWINGS_STORAGE_KEY, JSON.stringify(byTicker));
  } catch {
    // ignore storage quota errors
  }
}

interface ChartDrawingsState {
  activeTool: DrawingToolType;
  magnetEnabled: boolean;
  drawingsByTicker: Record<string, ChartDrawingObject[]>;
  hydrated: boolean;

  hydrateDrawings: () => void;
  setActiveTool: (tool: DrawingToolType) => void;
  toggleMagnet: () => void;
  addDrawing: (ticker: string, drawing: ChartDrawingObject) => void;
  undoDrawing: (ticker: string) => void;
  removeDrawing: (ticker: string, id: string) => void;
  clearTickerDrawings: (ticker: string) => void;
}

export const useChartDrawingsStore = create<ChartDrawingsState>((set, get) => ({
  activeTool: "cursor",
  magnetEnabled: true,
  drawingsByTicker: {},
  hydrated: false,

  hydrateDrawings: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = window.localStorage.getItem(DRAWINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, ChartDrawingObject[]>;
        if (parsed && typeof parsed === "object") {
          set({ drawingsByTicker: parsed, hydrated: true });
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    set({ hydrated: true });
  },

  setActiveTool: (tool) => set({ activeTool: tool }),

  toggleMagnet: () => set((s) => ({ magnetEnabled: !s.magnetEnabled })),

  addDrawing: (rawTicker, drawing) =>
    set((state) => {
      const ticker = rawTicker.trim().toUpperCase();
      const prev = state.drawingsByTicker[ticker] ?? [];
      const nextMap = {
        ...state.drawingsByTicker,
        [ticker]: [...prev, drawing].slice(-40),
      };
      persistDrawings(nextMap);
      return {
        drawingsByTicker: nextMap,
        activeTool: "cursor",
      };
    }),

  undoDrawing: (rawTicker) =>
    set((state) => {
      const ticker = rawTicker.trim().toUpperCase();
      const prev = state.drawingsByTicker[ticker] ?? [];
      if (prev.length === 0) return state;
      const nextMap = {
        ...state.drawingsByTicker,
        [ticker]: prev.slice(0, -1),
      };
      persistDrawings(nextMap);
      return { drawingsByTicker: nextMap };
    }),

  removeDrawing: (rawTicker, id) =>
    set((state) => {
      const ticker = rawTicker.trim().toUpperCase();
      const prev = state.drawingsByTicker[ticker] ?? [];
      const nextMap = {
        ...state.drawingsByTicker,
        [ticker]: prev.filter((d) => d.id !== id),
      };
      persistDrawings(nextMap);
      return { drawingsByTicker: nextMap };
    }),

  clearTickerDrawings: (rawTicker) =>
    set((state) => {
      const ticker = rawTicker.trim().toUpperCase();
      const nextMap = { ...state.drawingsByTicker, [ticker]: [] };
      persistDrawings(nextMap);
      return { drawingsByTicker: nextMap, activeTool: "cursor" };
    }),
}));
