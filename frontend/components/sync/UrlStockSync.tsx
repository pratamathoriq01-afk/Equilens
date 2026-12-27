"use client";

import * as React from "react";
import { fetchQuotesBatchApi } from "@/lib/apiClient";
import { useStockStore, sanitizeTickers } from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useChartDrawingsStore } from "@/store/useChartDrawingsStore";
import { useChartIndicatorsStore } from "@/store/useChartIndicatorsStore";
import { usePaperTradingStore } from "@/store/usePaperTradingStore";
import { usePriceAlertsStore } from "@/store/usePriceAlertsStore";
import { useLocaleStore } from "@/store/useLocaleStore";
import { useAuthStore } from "@/store/useAuthStore";
import type { StreamTickEnvelope } from "@/types/fundamental";

/**
 * Unified Live Orchestration Layer:
 *   1. Hydrates URL stocks, Watchlist, Journal, Drawings, 88 Indicators, Paper Trading Demo, & Price Alerts.
 *   2. Subscribes to `/api/stream/quotes` SSE (up to 15 tickers: active + demo positions + pending orders + alerts).
 *   3. Smart Fallback Polling: if SSE fails 3x (e.g., strict campus proxy), seamlessly switches to 8s batch polling.
 *   4. Feeds every live tick into Paper Trading auto-execution (Limit / SL / TP) & Price Alert Evaluator + Toasts.
 *   5. Registers Pro Trader keyboard shortcuts (`Alt+T` Quick Demo Trade, `Alt+A` Price Alert).
 */
export function UrlStockSync() {
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const hydrateFromUrl = useStockStore((s) => s.hydrateFromUrl);

  const loadCompare = useMarketDataStore((s) => s.loadCompare);
  const loadSourcesHealth = useMarketDataStore((s) => s.loadSourcesHealth);
  const loadPresets = useMarketDataStore((s) => s.loadPresets);
  const loadMarketPulse = useMarketDataStore((s) => s.loadMarketPulse);
  const loadScreenerSnapshot = useMarketDataStore((s) => s.loadScreenerSnapshot);
  const applyStreamEnvelope = useMarketDataStore((s) => s.applyStreamEnvelope);
  const setStreamConnected = useMarketDataStore((s) => s.setStreamConnected);
  const hydrateUserLists = useMarketDataStore((s) => s.hydrateUserLists);

  const hydrateDrawings = useChartDrawingsStore((s) => s.hydrateDrawings);
  const hydrateIndicators = useChartIndicatorsStore((s) => s.hydrateIndicators);
  const hydrateDemo = usePaperTradingStore((s) => s.hydrateDemo);
  const syncDemoFromCloud = usePaperTradingStore((s) => s.syncFromCloud);
  const demoPositions = usePaperTradingStore((s) => s.positions);
  const demoPendingOrders = usePaperTradingStore((s) => s.pendingOrders);
  const processLiveQuotes = usePaperTradingStore((s) => s.processLiveQuotes);
  const openQuickTrade = usePaperTradingStore((s) => s.openQuickTrade);

  const hydrateAlerts = usePriceAlertsStore((s) => s.hydrateAlerts);
  const alerts = usePriceAlertsStore((s) => s.alerts);
  const evaluateQuotes = usePriceAlertsStore((s) => s.evaluateQuotes);
  const pushToast = usePriceAlertsStore((s) => s.pushToast);
  const openAlertModal = usePriceAlertsStore((s) => s.openAlertModal);
  const hydrateLocale = useLocaleStore((s) => s.hydrateLocale);
  const hydrateAuth = useAuthStore((s) => s.hydrateAuth);
  const setAuthNotice = useAuthStore((s) => s.setAuthNotice);
  const authUser = useAuthStore((s) => s.user);

  const pendingUrlTickersRef = React.useRef<string | null>(null);

  // 1. Hydrate URL query parameters + all persisted stores ONCE on mount
  React.useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const rawStocks = params.get("stocks");
    const rawFocus = params.get("focus");
    const authErrorParam = params.get("auth_error");

    if (authErrorParam) {
      setAuthNotice(`Google OAuth callback error: ${authErrorParam}`);
      params.delete("auth_error");
      params.delete("auth");
      const cleanUrl = `${window.location.pathname}${
        params.toString() ? `?${params.toString()}` : ""
      }${window.location.hash}`;
      window.history.replaceState(null, "", cleanUrl);
    }

    if (rawStocks) {
      let decoded = rawStocks;
      try {
        decoded = decodeURIComponent(rawStocks);
      } catch {
        decoded = rawStocks;
      }
      const parsed = sanitizeTickers(decoded.split(","));
      if (parsed.length > 0) {
        const expectedKey = parsed.join(",");
        const currentKey = useStockStore.getState().activeTickers.join(",");
        if (expectedKey !== currentKey) {
          pendingUrlTickersRef.current = expectedKey;
        }
        hydrateFromUrl(parsed, rawFocus ? rawFocus.trim().toUpperCase() : null);
      }
    }

    hydrateUserLists();
    hydrateDrawings();
    hydrateIndicators();
    hydrateDemo();
    hydrateAlerts();
    hydrateLocale();
    void hydrateAuth();
    void loadSourcesHealth();
    void loadPresets();
    void loadMarketPulse();

    // Gently pre-warm Screener 841-issuer snapshot so clicking Jelajah BEI is 0ms instant
    const prewarmTimer = window.setTimeout(() => {
      void loadScreenerSnapshot(false);
    }, 1200);

    const pulseInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadMarketPulse();
      }
    }, 60_000);

    return () => {
      window.clearTimeout(prewarmTimer);
      window.clearInterval(pulseInterval);
    };
  }, [
    hydrateFromUrl,
    hydrateUserLists,
    hydrateDrawings,
    hydrateIndicators,
    hydrateDemo,
    hydrateAlerts,
    hydrateLocale,
    hydrateAuth,
    setAuthNotice,
    loadSourcesHealth,
    loadPresets,
    loadMarketPulse,
    loadScreenerSnapshot,
  ]);

  // Sync user's Demo Trading account from Supabase Cloud whenever signed in via Google
  React.useEffect(() => {
    if (authUser?.id) {
      void syncDemoFromCloud(authUser.id);
    }
  }, [authUser, syncDemoFromCloud]);

  // Global Trader Keyboard Shortcuts (Alt+T Quick Trade, Alt+A Price Alert)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "t") {
        e.preventDefault();
        openQuickTrade(useStockStore.getState().focusedTicker, "BUY");
      } else if (key === "a") {
        e.preventDefault();
        openAlertModal(useStockStore.getState().focusedTicker);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openQuickTrade, openAlertModal]);

  // 2. Keep URL cleanly synced without clobbering hydrated multi-stock params
  const tickersKey = activeTickers.join(",");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      pendingUrlTickersRef.current !== null &&
      tickersKey !== pendingUrlTickersRef.current
    ) {
      return;
    }
    pendingUrlTickersRef.current = null;

    const nextParams = new URLSearchParams(window.location.search);
    if (
      nextParams.get("stocks") !== tickersKey ||
      nextParams.get("focus") !== focusedTicker
    ) {
      nextParams.set("stocks", tickersKey);
      nextParams.set("focus", focusedTicker);
      const nextUrl = `${window.location.pathname}?${nextParams.toString()}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }, [tickersKey, focusedTicker]);

  // Build unified stream ticker list (Active Compare + Demo Holdings + Pending Orders + Active Alerts, max 15)
  const streamTickersKey = React.useMemo(() => {
    const set = new Set<string>(activeTickers);
    for (const code of Object.keys(demoPositions)) set.add(code);
    for (const ord of demoPendingOrders) set.add(ord.ticker);
    for (const alrt of alerts) {
      if (alrt.active) set.add(alrt.ticker);
    }
    return Array.from(set).slice(0, 15).join(",");
  }, [activeTickers, demoPositions, demoPendingOrders, alerts]);

  // 3. Fetch /api/compare on active ticker changes
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      pendingUrlTickersRef.current !== null &&
      tickersKey !== pendingUrlTickersRef.current
    ) {
      return;
    }
    const tickersList = tickersKey.split(",").filter(Boolean);
    if (tickersList.length === 0) return;

    void loadCompare(tickersList, false);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadCompare(tickersList, false);
        void loadSourcesHealth();
      }
    }, 60_000);

    return () => window.clearInterval(intervalId);
  }, [tickersKey, loadCompare, loadSourcesHealth]);

  // 4. Subscribe to Shared SSE Quote Stream + Smart Polling Fallback (campus Wi-Fi safe)
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const list = streamTickersKey.split(",").filter(Boolean);
    if (list.length === 0) return;

    let eventSource: EventSource | null = null;
    let fallbackTimer: number | null = null;
    let sseErrorCount = 0;

    const handleEnvelope = (envelope: StreamTickEnvelope) => {
      applyStreamEnvelope(envelope);
      if (envelope.quotes) {
        const demoEvents = processLiveQuotes(envelope.quotes);
        for (const ev of demoEvents) {
          pushToast(ev);
        }
        evaluateQuotes(envelope.quotes);
      }
    };

    const startFallbackPolling = () => {
      if (fallbackTimer !== null) return;
      const poll = async () => {
        if (document.visibilityState !== "visible") return;
        try {
          const env = await fetchQuotesBatchApi(list);
          handleEnvelope(env);
        } catch {
          // ignore transient poll failure
        }
      };
      void poll();
      fallbackTimer = window.setInterval(() => void poll(), 8_000);
    };

    try {
      const streamUrl = `/api/stream/quotes?tickers=${encodeURIComponent(streamTickersKey)}`;
      eventSource = new EventSource(streamUrl);
      eventSource.addEventListener("tick", (ev: MessageEvent) => {
        sseErrorCount = 0;
        try {
          const parsed = JSON.parse(String(ev.data)) as StreamTickEnvelope;
          handleEnvelope(parsed);
        } catch {
          // ignore malformed chunk
        }
      });
      eventSource.onopen = () => {
        sseErrorCount = 0;
        setStreamConnected(true);
      };
      eventSource.onerror = () => {
        setStreamConnected(false);
        sseErrorCount += 1;
        if (sseErrorCount >= 3) {
          eventSource?.close();
          eventSource = null;
          startFallbackPolling();
        }
      };
    } catch {
      setStreamConnected(false);
      startFallbackPolling();
    }

    return () => {
      if (eventSource) eventSource.close();
      if (fallbackTimer !== null) window.clearInterval(fallbackTimer);
      setStreamConnected(false);
    };
  }, [
    streamTickersKey,
    applyStreamEnvelope,
    setStreamConnected,
    processLiveQuotes,
    evaluateQuotes,
    pushToast,
  ]);

  return null;
}
