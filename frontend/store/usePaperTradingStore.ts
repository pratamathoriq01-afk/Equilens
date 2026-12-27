import { create } from "zustand";
import {
  SHARES_PER_LOT,
  calculateOrderBreakdown,
  snapToIdxTick,
} from "@/lib/idxMarketRules";
import {
  loadDemoAccountFromCloud,
  publishCommunityOrder,
  publishCommunityTrade,
  saveDemoAccountToCloud,
  updateCommunityOrderStatus,
} from "@/lib/supabase/userSync";
import { useAuthStore } from "@/store/useAuthStore";
import type { StreamQuoteTick } from "@/types/fundamental";

const STORAGE_KEY = "equilens_paper_trading_v4";
export const DEFAULT_DEMO_BALANCE = 100_000_000; // Rp 100.000.000

export interface DemoPosition {
  ticker: string;
  companyName: string;
  lots: number;
  avgPrice: number;
  lastPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  stopLossPct?: number | null;
  takeProfitPct?: number | null;
  openedAt: string;
}

export interface DemoPendingOrder {
  id: string;
  ticker: string;
  companyName: string;
  side: "BUY" | "SELL";
  lots: number;
  limitPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  stopLossPct?: number | null;
  takeProfitPct?: number | null;
  reservedCash: number;
  createdAt: string;
}

export interface DemoTradeRecord {
  id: string;
  executedAt: string;
  ticker: string;
  companyName: string;
  side: "BUY" | "SELL";
  orderType: "MARKET" | "LIMIT" | "STOP_LOSS" | "TAKE_PROFIT";
  lots: number;
  price: number;
  grossAmount: number;
  feeAmount: number;
  netAmount: number;
  realizedPnl: number | null;
  realizedPnlPct: number | null;
  note: string;
}

export interface DemoEquityPoint {
  timestamp: string;
  equity: number;
  cash: number;
}

export interface DemoExecutionEvent {
  title: string;
  detail: string;
  tone: "positive" | "negative" | "info";
}

interface PersistedDemoPayload {
  initialBalance: number;
  cashBalance: number;
  feeEnabled: boolean;
  studentName: string;
  positions: Record<string, DemoPosition>;
  pendingOrders: DemoPendingOrder[];
  tradeHistory: DemoTradeRecord[];
  equityCurve: DemoEquityPoint[];
}

function saveDemo(payload: PersistedDemoPayload): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota
    }
  }
  const auth = useAuthStore.getState();
  if (auth.user?.id) {
    void saveDemoAccountToCloud(auth.user.id, payload);
  }
}

function nowStamp(): string {
  return new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function computeTotalEquity(
  cash: number,
  positions: Record<string, DemoPosition>,
  pendingOrders: DemoPendingOrder[]
): number {
  const reserved = pendingOrders.reduce((s, o) => s + o.reservedCash, 0);
  const holdingsVal = Object.values(positions).reduce(
    (s, pos) => s + pos.lots * SHARES_PER_LOT * pos.lastPrice,
    0
  );
  return Math.round(cash + reserved + holdingsVal);
}

export function resolveTriggerFromPct(
  basePrice: number,
  slPct: number | null | undefined,
  tpPct: number | null | undefined
): { stopLoss: number | null; takeProfit: number | null } {
  const stopLoss =
    slPct && slPct > 0 && basePrice > 0
      ? snapToIdxTick(Math.max(1, basePrice * (1 - slPct / 100)))
      : null;
  const takeProfit =
    tpPct && tpPct > 0 && basePrice > 0
      ? snapToIdxTick(basePrice * (1 + tpPct / 100))
      : null;
  return { stopLoss, takeProfit };
}

interface PaperTradingState extends PersistedDemoPayload {
  hydrated: boolean;
  cloudLoadedUserId: string | null;
  quickTradeTicker: string | null;
  quickTradeSide: "BUY" | "SELL";

  hydrateDemo: () => void;
  syncFromCloud: (userId: string) => Promise<void>;
  openQuickTrade: (ticker: string, side?: "BUY" | "SELL") => void;
  closeQuickTrade: () => void;
  setStudentName: (name: string) => void;
  setFeeEnabled: (enabled: boolean) => void;

  submitSmartOrder: (params: {
    ticker: string;
    companyName?: string;
    side: "BUY" | "SELL";
    orderMode: "MARKET" | "LIMIT";
    lots: number;
    livePrice: number;
    limitPrice?: number;
    stopLossPct?: number | null;
    takeProfitPct?: number | null;
    stopLoss?: number | null;
    takeProfit?: number | null;
    note?: string;
  }) => { ok: boolean; status: "MATCHED" | "OPEN" | "REJECTED"; message: string };

  executeMarketOrder: (params: {
    ticker: string;
    companyName?: string;
    side: "BUY" | "SELL";
    lots: number;
    livePrice: number;
    stopLoss?: number | null;
    takeProfit?: number | null;
    stopLossPct?: number | null;
    takeProfitPct?: number | null;
    note?: string;
    orderType?: DemoTradeRecord["orderType"];
  }) => { ok: boolean; message: string };

  placeLimitOrder: (params: {
    ticker: string;
    companyName?: string;
    side: "BUY" | "SELL";
    lots: number;
    limitPrice: number;
    stopLoss?: number | null;
    takeProfit?: number | null;
    stopLossPct?: number | null;
    takeProfitPct?: number | null;
  }) => { ok: boolean; message: string };

  matchPendingOrderNow: (
    orderId: string,
    overridePrice?: number
  ) => { ok: boolean; message: string };

  cancelOrder: (orderId: string) => void;
  updatePositionSlTp: (
    ticker: string,
    stopLoss: number | null,
    takeProfit: number | null,
    stopLossPct?: number | null,
    takeProfitPct?: number | null
  ) => void;
  processLiveQuotes: (
    quotes: Record<string, StreamQuoteTick>
  ) => DemoExecutionEvent[];
  resetAccount: (startingBalance?: number) => void;
  exportPayloadJson: () => string;
  importPayloadJson: (rawJson: string) => { ok: boolean; message: string };
}

export const usePaperTradingStore = create<PaperTradingState>((set, get) => ({
  initialBalance: DEFAULT_DEMO_BALANCE,
  cashBalance: DEFAULT_DEMO_BALANCE,
  feeEnabled: true,
  studentName: "",
  positions: {},
  pendingOrders: [],
  tradeHistory: [],
  equityCurve: [
    {
      timestamp: "Start",
      equity: DEFAULT_DEMO_BALANCE,
      cash: DEFAULT_DEMO_BALANCE,
    },
  ],
  hydrated: false,
  cloudLoadedUserId: null,
  quickTradeTicker: null,
  quickTradeSide: "BUY",

  hydrateDemo: () => {
    if (typeof window === "undefined" || get().hydrated) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedDemoPayload>;
        if (
          typeof parsed.cashBalance === "number" &&
          typeof parsed.initialBalance === "number"
        ) {
          set({
            initialBalance: parsed.initialBalance,
            cashBalance: parsed.cashBalance,
            feeEnabled: parsed.feeEnabled ?? true,
            studentName: parsed.studentName ?? "",
            positions: parsed.positions ?? {},
            pendingOrders: Array.isArray(parsed.pendingOrders)
              ? parsed.pendingOrders
              : [],
            tradeHistory: Array.isArray(parsed.tradeHistory)
              ? parsed.tradeHistory
              : [],
            equityCurve:
              Array.isArray(parsed.equityCurve) && parsed.equityCurve.length > 0
                ? parsed.equityCurve
                : [
                    {
                      timestamp: "Start",
                      equity: parsed.initialBalance,
                      cash: parsed.initialBalance,
                    },
                  ],
            hydrated: true,
          });
          return;
        }
      }
    } catch {
      // ignore corrupted storage
    }
    set({ hydrated: true });
  },

  syncFromCloud: async (userId) => {
    if (!userId || get().cloudLoadedUserId === userId) return;
    const cloud = await loadDemoAccountFromCloud(userId);
    if (cloud && typeof cloud.cash_balance !== "undefined") {
      const initBal = Number(cloud.initial_balance) || DEFAULT_DEMO_BALANCE;
      const cashBal = Number(cloud.cash_balance) || initBal;
      const payload: PersistedDemoPayload = {
        initialBalance: initBal,
        cashBalance: cashBal,
        feeEnabled: Boolean(cloud.fee_enabled ?? true),
        studentName: String(cloud.student_name ?? ""),
        positions: (cloud.positions as Record<string, DemoPosition>) ?? {},
        pendingOrders: (cloud.pending_orders as DemoPendingOrder[]) ?? [],
        tradeHistory: (cloud.trade_history as DemoTradeRecord[]) ?? [],
        equityCurve:
          Array.isArray(cloud.equity_curve) && cloud.equity_curve.length > 0
            ? (cloud.equity_curve as DemoEquityPoint[])
            : [{ timestamp: "Start", equity: initBal, cash: initBal }],
      };
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch {
          // ignore
        }
      }
      set({ ...payload, cloudLoadedUserId: userId });
    } else {
      // First login for this user — seed cloud with current local state
      const s = get();
      await saveDemoAccountToCloud(userId, {
        initialBalance: s.initialBalance,
        cashBalance: s.cashBalance,
        feeEnabled: s.feeEnabled,
        studentName: s.studentName,
        positions: s.positions,
        pendingOrders: s.pendingOrders,
        tradeHistory: s.tradeHistory,
        equityCurve: s.equityCurve,
      });
      set({ cloudLoadedUserId: userId });
    }
  },

  openQuickTrade: (ticker, side = "BUY") =>
    set({
      quickTradeTicker: ticker.trim().toUpperCase(),
      quickTradeSide: side,
    }),

  closeQuickTrade: () => set({ quickTradeTicker: null }),

  setStudentName: (studentName) => {
    const s = get();
    const payload: PersistedDemoPayload = {
      initialBalance: s.initialBalance,
      cashBalance: s.cashBalance,
      feeEnabled: s.feeEnabled,
      studentName,
      positions: s.positions,
      pendingOrders: s.pendingOrders,
      tradeHistory: s.tradeHistory,
      equityCurve: s.equityCurve,
    };
    saveDemo(payload);
    set({ studentName });
  },

  setFeeEnabled: (feeEnabled) => {
    const s = get();
    const payload: PersistedDemoPayload = {
      initialBalance: s.initialBalance,
      cashBalance: s.cashBalance,
      feeEnabled,
      studentName: s.studentName,
      positions: s.positions,
      pendingOrders: s.pendingOrders,
      tradeHistory: s.tradeHistory,
      equityCurve: s.equityCurve,
    };
    saveDemo(payload);
    set({ feeEnabled });
  },

  submitSmartOrder: ({
    ticker,
    companyName,
    side,
    orderMode,
    lots,
    livePrice,
    limitPrice,
    stopLossPct = null,
    takeProfitPct = null,
    stopLoss = null,
    takeProfit = null,
    note = "",
  }) => {
    const cleanLots = Math.floor(lots);
    if (cleanLots <= 0) {
      return {
        ok: false,
        status: "REJECTED",
        message: "Jumlah lot minimal 1 lot (100 lembar).",
      };
    }

    if (orderMode === "MARKET") {
      if (!Number.isFinite(livePrice) || livePrice <= 0) {
        return {
          ok: false,
          status: "REJECTED",
          message: "Harga live sedang dimuat, tunggu sebentar.",
        };
      }
      const derived = resolveTriggerFromPct(livePrice, stopLossPct, takeProfitPct);
      const res = get().executeMarketOrder({
        ticker,
        companyName,
        side,
        lots: cleanLots,
        livePrice,
        stopLoss: stopLoss ?? derived.stopLoss,
        takeProfit: takeProfit ?? derived.takeProfit,
        stopLossPct,
        takeProfitPct,
        note,
        orderType: "MARKET",
      });
      return {
        ok: res.ok,
        status: res.ok ? "MATCHED" : "REJECTED",
        message: res.message,
      };
    }

    // Realistic IDX Limit Order Matching Logic:
    // BUY Limit >= Market -> Instant MATCH (HAKA) at best price (livePrice)
    // BUY Limit < Market -> OPEN queue (Antre Beli) until live price drops <= limit
    // SELL Limit <= Market -> Instant MATCH (HAKI) at best price (livePrice)
    // SELL Limit > Market -> OPEN queue (Antre Jual) until live price rises >= limit
    const snappedLimit = snapToIdxTick(limitPrice || livePrice || 1000);
    const shouldInstantMatch =
      livePrice > 0 &&
      ((side === "BUY" && snappedLimit >= livePrice) ||
        (side === "SELL" && snappedLimit <= livePrice));

    if (shouldInstantMatch) {
      const execPrice = livePrice;
      const derived = resolveTriggerFromPct(execPrice, stopLossPct, takeProfitPct);
      const res = get().executeMarketOrder({
        ticker,
        companyName,
        side,
        lots: cleanLots,
        livePrice: execPrice,
        stopLoss: stopLoss ?? derived.stopLoss,
        takeProfit: takeProfit ?? derived.takeProfit,
        stopLossPct,
        takeProfitPct,
        note:
          note ||
          (side === "BUY"
            ? `Limit HAKA match @ Rp ${Math.round(execPrice).toLocaleString("id-ID")}`
            : `Limit HAKI match @ Rp ${Math.round(execPrice).toLocaleString("id-ID")}`),
        orderType: "LIMIT",
      });
      return {
        ok: res.ok,
        status: res.ok ? "MATCHED" : "REJECTED",
        message: res.ok
          ? `MATCHED (${side === "BUY" ? "HAKA" : "HAKI"}): ${cleanLots} lot ${ticker} @ Rp ${Math.round(execPrice).toLocaleString("id-ID")}`
          : res.message,
      };
    }

    const derived = resolveTriggerFromPct(snappedLimit, stopLossPct, takeProfitPct);
    const res = get().placeLimitOrder({
      ticker,
      companyName,
      side,
      lots: cleanLots,
      limitPrice: snappedLimit,
      stopLoss: stopLoss ?? derived.stopLoss,
      takeProfit: takeProfit ?? derived.takeProfit,
      stopLossPct,
      takeProfitPct,
    });
    return {
      ok: res.ok,
      status: res.ok ? "OPEN" : "REJECTED",
      message: res.message,
    };
  },

  executeMarketOrder: ({
    ticker,
    companyName,
    side,
    lots,
    livePrice,
    stopLoss = null,
    takeProfit = null,
    stopLossPct = null,
    takeProfitPct = null,
    note = "",
    orderType = "MARKET",
  }) => {
    const code = ticker.trim().toUpperCase();
    const cleanLots = Math.floor(lots);
    if (!code || cleanLots <= 0 || !Number.isFinite(livePrice) || livePrice <= 0) {
      return { ok: false, message: "Jumlah lot atau harga live tidak valid." };
    }

    const state = get();
    const execPrice = Math.round(livePrice);
    const calc = calculateOrderBreakdown(side, execPrice, cleanLots, state.feeEnabled);
    const nextPositions = { ...state.positions };
    let nextCash = state.cashBalance;
    let realizedPnl: number | null = null;
    let realizedPnlPct: number | null = null;

    if (side === "BUY") {
      if (calc.netAmount > nextCash) {
        return {
          ok: false,
          message: `Saldo kas tidak cukup. Dibutuhkan Rp ${calc.netAmount.toLocaleString("id-ID")}.`,
        };
      }
      nextCash -= calc.netAmount;
      const existing = nextPositions[code];
      if (existing) {
        const totalShares = (existing.lots + cleanLots) * SHARES_PER_LOT;
        const prevCost = existing.lots * SHARES_PER_LOT * existing.avgPrice;
        const newAvg = (prevCost + calc.netAmount) / totalShares;
        nextPositions[code] = {
          ...existing,
          lots: existing.lots + cleanLots,
          avgPrice: Number(newAvg.toFixed(2)),
          lastPrice: execPrice,
          stopLoss: stopLoss ?? existing.stopLoss,
          takeProfit: takeProfit ?? existing.takeProfit,
          stopLossPct: stopLossPct ?? existing.stopLossPct ?? null,
          takeProfitPct: takeProfitPct ?? existing.takeProfitPct ?? null,
        };
      } else {
        const unitCost = calc.netAmount / calc.shares;
        nextPositions[code] = {
          ticker: code,
          companyName: companyName || code,
          lots: cleanLots,
          avgPrice: Number(unitCost.toFixed(2)),
          lastPrice: execPrice,
          stopLoss,
          takeProfit,
          stopLossPct,
          takeProfitPct,
          openedAt: nowStamp(),
        };
      }
    } else {
      const existing = nextPositions[code];
      if (!existing || existing.lots < cleanLots) {
        return {
          ok: false,
          message: `Kepemilikan ${code} tidak cukup (tersedia ${existing?.lots ?? 0} lot).`,
        };
      }
      const costBasis = cleanLots * SHARES_PER_LOT * existing.avgPrice;
      realizedPnl = Math.round(calc.netAmount - costBasis);
      realizedPnlPct =
        costBasis > 0 ? Number(((realizedPnl / costBasis) * 100).toFixed(2)) : 0;
      nextCash += calc.netAmount;

      const remLots = existing.lots - cleanLots;
      if (remLots <= 0) {
        delete nextPositions[code];
      } else {
        nextPositions[code] = {
          ...existing,
          lots: remLots,
          lastPrice: execPrice,
        };
      }
    }

    const record: DemoTradeRecord = {
      id: `trd-${code}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      executedAt: nowStamp(),
      ticker: code,
      companyName: companyName || state.positions[code]?.companyName || code,
      side,
      orderType,
      lots: cleanLots,
      price: execPrice,
      grossAmount: calc.grossAmount,
      feeAmount: calc.feeAmount,
      netAmount: calc.netAmount,
      realizedPnl,
      realizedPnlPct,
      note,
    };

    const nextHistory = [record, ...state.tradeHistory].slice(0, 250);
    const totalEq = computeTotalEquity(nextCash, nextPositions, state.pendingOrders);
    const nextCurve = [
      ...state.equityCurve,
      { timestamp: record.executedAt, equity: totalEq, cash: Math.round(nextCash) },
    ].slice(-80);

    const payload: PersistedDemoPayload = {
      initialBalance: state.initialBalance,
      cashBalance: Math.round(nextCash),
      feeEnabled: state.feeEnabled,
      studentName: state.studentName,
      positions: nextPositions,
      pendingOrders: state.pendingOrders,
      tradeHistory: nextHistory,
      equityCurve: nextCurve,
    };
    saveDemo(payload);
    set(payload);

    const auth = useAuthStore.getState();
    if (auth.user?.id) {
      void publishCommunityTrade(auth.user.id, auth.traderAlias, {
        id: record.id,
        ticker: code,
        side,
        orderType,
        lots: cleanLots,
        price: execPrice,
      });
    }

    return {
      ok: true,
      message: `${side} ${cleanLots} lot ${code} @ Rp ${execPrice.toLocaleString("id-ID")} berhasil.`,
    };
  },

  placeLimitOrder: ({
    ticker,
    companyName,
    side,
    lots,
    limitPrice,
    stopLoss = null,
    takeProfit = null,
    stopLossPct = null,
    takeProfitPct = null,
  }) => {
    const code = ticker.trim().toUpperCase();
    const cleanLots = Math.floor(lots);
    const snapped = snapToIdxTick(limitPrice);
    if (!code || cleanLots <= 0 || snapped <= 0) {
      return { ok: false, message: "Parameter Limit Order tidak valid." };
    }

    const state = get();
    let nextCash = state.cashBalance;
    let reservedCash = 0;

    if (side === "BUY") {
      const calc = calculateOrderBreakdown("BUY", snapped, cleanLots, state.feeEnabled);
      if (calc.netAmount > nextCash) {
        return {
          ok: false,
          message: `Saldo tidak cukup untuk antre beli Rp ${calc.netAmount.toLocaleString("id-ID")}.`,
        };
      }
      nextCash -= calc.netAmount;
      reservedCash = calc.netAmount;
    } else {
      const pos = state.positions[code];
      const alreadyPendingSell = state.pendingOrders
        .filter((o) => o.ticker === code && o.side === "SELL")
        .reduce((s, o) => s + o.lots, 0);
      if (!pos || pos.lots - alreadyPendingSell < cleanLots) {
        return {
          ok: false,
          message: `Lot bebas ${code} tidak cukup untuk antre jual.`,
        };
      }
    }

    const order: DemoPendingOrder = {
      id: `ord-${code}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      ticker: code,
      companyName: companyName || code,
      side,
      lots: cleanLots,
      limitPrice: snapped,
      stopLoss,
      takeProfit,
      stopLossPct,
      takeProfitPct,
      reservedCash,
      createdAt: nowStamp(),
    };

    const nextOrders = [order, ...state.pendingOrders];
    const payload: PersistedDemoPayload = {
      initialBalance: state.initialBalance,
      cashBalance: Math.round(nextCash),
      feeEnabled: state.feeEnabled,
      studentName: state.studentName,
      positions: state.positions,
      pendingOrders: nextOrders,
      tradeHistory: state.tradeHistory,
      equityCurve: state.equityCurve,
    };
    saveDemo(payload);
    set(payload);

    const auth = useAuthStore.getState();
    if (auth.user?.id) {
      void publishCommunityOrder(auth.user.id, auth.traderAlias, {
        id: order.id,
        ticker: code,
        side,
        lots: cleanLots,
        limitPrice: snapped,
      });
    }

    return {
      ok: true,
      message: `OPEN (ANTRE): Limit ${side} ${cleanLots} lot ${code} @ Rp ${snapped.toLocaleString("id-ID")} menunggu harga pasar menyentuh target.`,
    };
  },

  matchPendingOrderNow: (orderId, overridePrice) => {
    const state = get();
    const ord = state.pendingOrders.find((o) => o.id === orderId);
    if (!ord) return { ok: false, message: "Order antrean tidak ditemukan." };
    const execPrice =
      overridePrice && overridePrice > 0 ? overridePrice : ord.limitPrice;
    get().cancelOrder(ord.id);
    void updateCommunityOrderStatus(ord.id, "MATCHED");
    return get().executeMarketOrder({
      ticker: ord.ticker,
      companyName: ord.companyName,
      side: ord.side,
      lots: ord.lots,
      livePrice: execPrice,
      stopLoss: ord.stopLoss,
      takeProfit: ord.takeProfit,
      stopLossPct: ord.stopLossPct,
      takeProfitPct: ord.takeProfitPct,
      orderType: "LIMIT",
      note: `Eksekusi manual antrean @ Rp ${Math.round(execPrice).toLocaleString("id-ID")}`,
    });
  },

  cancelOrder: (orderId) => {
    const state = get();
    const target = state.pendingOrders.find((o) => o.id === orderId);
    if (!target) return;
    const nextOrders = state.pendingOrders.filter((o) => o.id !== orderId);
    const nextCash = state.cashBalance + target.reservedCash;
    const payload: PersistedDemoPayload = {
      initialBalance: state.initialBalance,
      cashBalance: Math.round(nextCash),
      feeEnabled: state.feeEnabled,
      studentName: state.studentName,
      positions: state.positions,
      pendingOrders: nextOrders,
      tradeHistory: state.tradeHistory,
      equityCurve: state.equityCurve,
    };
    saveDemo(payload);
    set(payload);
    void updateCommunityOrderStatus(orderId, "CANCELLED");
  },

  updatePositionSlTp: (
    ticker,
    stopLoss,
    takeProfit,
    stopLossPct = null,
    takeProfitPct = null
  ) => {
    const code = ticker.trim().toUpperCase();
    const state = get();
    const pos = state.positions[code];
    if (!pos) return;
    const nextPositions = {
      ...state.positions,
      [code]: {
        ...pos,
        stopLoss: stopLoss && stopLoss > 0 ? snapToIdxTick(stopLoss) : null,
        takeProfit: takeProfit && takeProfit > 0 ? snapToIdxTick(takeProfit) : null,
        stopLossPct,
        takeProfitPct,
      },
    };
    const payload: PersistedDemoPayload = {
      initialBalance: state.initialBalance,
      cashBalance: state.cashBalance,
      feeEnabled: state.feeEnabled,
      studentName: state.studentName,
      positions: nextPositions,
      pendingOrders: state.pendingOrders,
      tradeHistory: state.tradeHistory,
      equityCurve: state.equityCurve,
    };
    saveDemo(payload);
    set(payload);
  },

  processLiveQuotes: (quotes) => {
    const events: DemoExecutionEvent[] = [];
    const state = get();

    let positionsDirty = false;
    const updatedPositions = { ...state.positions };
    for (const [code, pos] of Object.entries(updatedPositions)) {
      const tick = quotes[code];
      if (tick && tick.price > 0 && tick.price !== pos.lastPrice) {
        updatedPositions[code] = { ...pos, lastPrice: tick.price };
        positionsDirty = true;
      }
    }

    if (positionsDirty) {
      set({ positions: updatedPositions });
    }

    // Evaluate Pending Limit Orders against live price
    for (const ord of [...get().pendingOrders]) {
      const tick = quotes[ord.ticker];
      if (!tick || tick.price <= 0) continue;
      const triggered =
        (ord.side === "BUY" && tick.price <= ord.limitPrice) ||
        (ord.side === "SELL" && tick.price >= ord.limitPrice);
      if (!triggered) continue;

      get().cancelOrder(ord.id);
      void updateCommunityOrderStatus(ord.id, "MATCHED");
      const res = get().executeMarketOrder({
        ticker: ord.ticker,
        companyName: ord.companyName,
        side: ord.side,
        lots: ord.lots,
        livePrice: ord.limitPrice,
        stopLoss: ord.stopLoss,
        takeProfit: ord.takeProfit,
        stopLossPct: ord.stopLossPct,
        takeProfitPct: ord.takeProfitPct,
        orderType: "LIMIT",
        note: `Auto-matched Limit @ Rp ${ord.limitPrice.toLocaleString("id-ID")}`,
      });
      if (res.ok) {
        events.push({
          title: `Limit ${ord.side} ${ord.ticker} MATCHED!`,
          detail: `${ord.lots} lot @ Rp ${ord.limitPrice.toLocaleString("id-ID")}`,
          tone: "info",
        });
      }
    }

    // Evaluate Auto Stop-Loss & Take-Profit
    for (const pos of Object.values({ ...get().positions })) {
      const tick = quotes[pos.ticker];
      if (!tick || tick.price <= 0) continue;

      if (pos.stopLoss && tick.price <= pos.stopLoss) {
        const res = get().executeMarketOrder({
          ticker: pos.ticker,
          companyName: pos.companyName,
          side: "SELL",
          lots: pos.lots,
          livePrice: tick.price,
          orderType: "STOP_LOSS",
          note: `Auto Stop-Loss (${pos.stopLossPct ? `-${pos.stopLossPct}%` : `≤ Rp ${pos.stopLoss.toLocaleString("id-ID")}`})`,
        });
        if (res.ok) {
          events.push({
            title: `Auto Stop-Loss ${pos.ticker}`,
            detail: `Menutup ${pos.lots} lot @ Rp ${Math.round(tick.price).toLocaleString("id-ID")}`,
            tone: "negative",
          });
        }
      } else if (pos.takeProfit && tick.price >= pos.takeProfit) {
        const res = get().executeMarketOrder({
          ticker: pos.ticker,
          companyName: pos.companyName,
          side: "SELL",
          lots: pos.lots,
          livePrice: tick.price,
          orderType: "TAKE_PROFIT",
          note: `Auto Take-Profit (${pos.takeProfitPct ? `+${pos.takeProfitPct}%` : `≥ Rp ${pos.takeProfit.toLocaleString("id-ID")}`})`,
        });
        if (res.ok) {
          events.push({
            title: `Auto Take-Profit ${pos.ticker}`,
            detail: `Profit terkunci ${pos.lots} lot @ Rp ${Math.round(tick.price).toLocaleString("id-ID")}`,
            tone: "positive",
          });
        }
      }
    }

    if (positionsDirty && events.length === 0) {
      const s = get();
      saveDemo({
        initialBalance: s.initialBalance,
        cashBalance: s.cashBalance,
        feeEnabled: s.feeEnabled,
        studentName: s.studentName,
        positions: s.positions,
        pendingOrders: s.pendingOrders,
        tradeHistory: s.tradeHistory,
        equityCurve: s.equityCurve,
      });
    }

    return events;
  },

  resetAccount: (startingBalance = DEFAULT_DEMO_BALANCE) => {
    const cleanBal = Math.max(1_000_000, Math.round(startingBalance));
    const payload: PersistedDemoPayload = {
      initialBalance: cleanBal,
      cashBalance: cleanBal,
      feeEnabled: get().feeEnabled,
      studentName: get().studentName,
      positions: {},
      pendingOrders: [],
      tradeHistory: [],
      equityCurve: [{ timestamp: nowStamp(), equity: cleanBal, cash: cleanBal }],
    };
    saveDemo(payload);
    set(payload);
  },

  exportPayloadJson: () => {
    const s = get();
    const payload: PersistedDemoPayload = {
      initialBalance: s.initialBalance,
      cashBalance: s.cashBalance,
      feeEnabled: s.feeEnabled,
      studentName: s.studentName,
      positions: s.positions,
      pendingOrders: s.pendingOrders,
      tradeHistory: s.tradeHistory,
      equityCurve: s.equityCurve,
    };
    return JSON.stringify(payload, null, 2);
  },

  importPayloadJson: (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PersistedDemoPayload>;
      if (
        typeof parsed.cashBalance !== "number" ||
        typeof parsed.initialBalance !== "number"
      ) {
        return { ok: false, message: "Format file backup akun demo tidak valid." };
      }
      const payload: PersistedDemoPayload = {
        initialBalance: parsed.initialBalance,
        cashBalance: parsed.cashBalance,
        feeEnabled: parsed.feeEnabled ?? true,
        studentName: parsed.studentName ?? "",
        positions: parsed.positions ?? {},
        pendingOrders: Array.isArray(parsed.pendingOrders)
          ? parsed.pendingOrders
          : [],
        tradeHistory: Array.isArray(parsed.tradeHistory)
          ? parsed.tradeHistory
          : [],
        equityCurve:
          Array.isArray(parsed.equityCurve) && parsed.equityCurve.length > 0
            ? parsed.equityCurve
            : [
                {
                  timestamp: "Restored",
                  equity: parsed.initialBalance,
                  cash: parsed.cashBalance,
                },
              ],
      };
      saveDemo(payload);
      set(payload);
      return { ok: true, message: "Akun demo berhasil dipulihkan." };
    } catch {
      return { ok: false, message: "Gagal membaca JSON backup akun demo." };
    }
  },
}));
