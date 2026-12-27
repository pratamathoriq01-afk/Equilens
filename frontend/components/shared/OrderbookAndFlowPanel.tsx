"use client";

import * as React from "react";
import {
  Activity,
  BarChart2,
  Info,
  Layers,
  RefreshCw,
  Users,
} from "lucide-react";
import { formatRupiah } from "@/data/stocksCatalog";
import { fetchChartApi } from "@/lib/apiClient";
import { useT } from "@/lib/i18n";
import { snapToIdxTick } from "@/lib/idxMarketRules";
import {
  fetchCommunityOrderbookAndTape,
  type CommunityOrderRow,
  type CommunityTradeRow,
} from "@/lib/supabase/userSync";
import { useAuthStore } from "@/store/useAuthStore";
import { usePaperTradingStore } from "@/store/usePaperTradingStore";
import type { ChartOhlcvBar } from "@/types/fundamental";
import { cn } from "@/lib/utils";

interface VolumeProfileLevel {
  price: number;
  buyVol: number;
  sellVol: number;
  totalVol: number;
}

function formatCompactVol(v: number): string {
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
  return String(Math.round(v));
}

export function OrderbookAndFlowPanel({
  ticker,
  livePrice,
  onSelectPrice,
  embedded = false,
}: {
  ticker: string;
  livePrice: number;
  onSelectPrice?: (price: number) => void;
  embedded?: boolean;
}) {
  const { ui } = useT();
  const traderAlias = useAuthStore((s) => s.traderAlias);
  const localPending = usePaperTradingStore((s) => s.pendingOrders);
  const localTrades = usePaperTradingStore((s) => s.tradeHistory);

  const [tab, setTab] = React.useState<"orderbook" | "volume">("orderbook");
  const [refreshTick, setRefreshTick] = React.useState(0);

  const [communityOrders, setCommunityOrders] = React.useState<
    CommunityOrderRow[]
  >([]);
  const [communityTrades, setCommunityTrades] = React.useState<
    CommunityTradeRow[]
  >([]);
  const [intradayBars, setIntradayBars] = React.useState<ChartOhlcvBar[]>([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setLoading(true);
      try {
        const [comm, chartRes] = await Promise.all([
          fetchCommunityOrderbookAndTape(ticker),
          fetchChartApi(ticker, "1D", [], controller.signal).catch(() => null),
        ]);
        if (cancelled) return;
        setCommunityOrders(comm.orders);
        setCommunityTrades(comm.trades);
        setIntradayBars(chartRes?.bars ?? []);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    const id = window.setInterval(() => void load(), 15_000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      controller.abort();
    };
  }, [ticker, refreshTick]);

  const mergedOrders = React.useMemo(() => {
    const map = new Map<string, CommunityOrderRow>();
    for (const o of communityOrders) map.set(o.id, o);
    for (const lo of localPending) {
      if (lo.ticker !== ticker) continue;
      if (!map.has(lo.id)) {
        map.set(lo.id, {
          id: lo.id,
          trader_alias: traderAlias === "GUEST" ? ui.orderbook.localDemoOnly : traderAlias,
          ticker: lo.ticker,
          side: lo.side,
          lots: lo.lots,
          limit_price: lo.limitPrice,
          status: "OPEN",
          created_at: lo.createdAt,
        });
      }
    }
    return Array.from(map.values());
  }, [communityOrders, localPending, ticker, traderAlias, ui.orderbook.localDemoOnly]);

  const bidQueue = React.useMemo(
    () =>
      mergedOrders
        .filter((o) => o.side === "BUY")
        .sort((a, b) => Number(b.limit_price) - Number(a.limit_price)),
    [mergedOrders]
  );

  const askQueue = React.useMemo(
    () =>
      mergedOrders
        .filter((o) => o.side === "SELL")
        .sort((a, b) => Number(a.limit_price) - Number(b.limit_price)),
    [mergedOrders]
  );

  const mergedTrades = React.useMemo(() => {
    const map = new Map<string, CommunityTradeRow>();
    for (const tr of communityTrades) map.set(tr.id, tr);
    for (const lt of localTrades) {
      if (lt.ticker !== ticker) continue;
      if (!map.has(lt.id)) {
        map.set(lt.id, {
          id: lt.id,
          trader_alias: traderAlias === "GUEST" ? ui.orderbook.localDemoOnly : traderAlias,
          ticker: lt.ticker,
          side: lt.side,
          order_type: lt.orderType,
          lots: lt.lots,
          price: lt.price,
          executed_at: lt.executedAt,
        });
      }
    }
    return Array.from(map.values()).slice(0, 20);
  }, [communityTrades, localTrades, ticker, traderAlias, ui.orderbook.localDemoOnly]);

  const volumeAnalysis = React.useMemo(() => {
    let buyVol = 0;
    let sellVol = 0;
    const bucketMap = new Map<number, VolumeProfileLevel>();

    for (const b of intradayBars) {
      const vol = Math.max(0, b.volume || 0);
      const isBuy = b.close >= b.open;
      if (isBuy) buyVol += vol;
      else sellVol += vol;

      const lvl = snapToIdxTick(b.close);
      const cur = bucketMap.get(lvl) ?? {
        price: lvl,
        buyVol: 0,
        sellVol: 0,
        totalVol: 0,
      };
      if (isBuy) cur.buyVol += vol;
      else cur.sellVol += vol;
      cur.totalVol += vol;
      bucketMap.set(lvl, cur);
    }

    const total = buyVol + sellVol || 1;
    const levels = Array.from(bucketMap.values())
      .sort((a, b) => b.totalVol - a.totalVol)
      .slice(0, 6)
      .sort((a, b) => b.price - a.price);
    const maxLevelVol = Math.max(1, ...levels.map((l) => l.totalVol));

    return {
      buyVol,
      sellVol,
      buyPct: Math.round((buyVol / total) * 100),
      sellPct: Math.round((sellVol / total) * 100),
      levels,
      maxLevelVol,
    };
  }, [intradayBars]);

  return (
    <section
      className={cn(
        embedded ? "space-y-3" : "luxury-panel rounded-2xl p-5"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-accent" />
          <h3 className="font-display text-sm font-bold tracking-tight text-ink">
            {ui.orderbook.title} — {ticker}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setTab("orderbook")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors",
                tab === "orderbook"
                  ? "bg-elevated text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <Users className="h-3 w-3" />
              <span>{ui.orderbook.communityOrderbook}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("volume")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition-colors",
                tab === "volume"
                  ? "bg-elevated text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              <BarChart2 className="h-3 w-3" />
              <span>{ui.orderbook.livePressure}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setRefreshTick((v) => v + 1)}
            disabled={loading}
            aria-label={ui.common.retry}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
          >
            <RefreshCw className={cn("h-3 w-3", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {tab === "orderbook" ? (
        <div className="mt-3 space-y-3">
          <div
            className={cn(
              "grid gap-3",
              embedded ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"
            )}
          >
            {/* BID Queue */}
            <div className="rounded-xl border border-positive-border/45 bg-canvas/70 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-positive">
                <span>
                  {ui.orderbook.bidQueue} ({bidQueue.length})
                </span>
                <span className="font-mono text-[10px] font-normal text-ink-muted">
                  {ui.orderbook.traderCol} • {ui.orderbook.lotsCol} •{" "}
                  {ui.orderbook.priceCol}
                </span>
              </div>
              {bidQueue.length === 0 ? (
                <p className="py-3 text-center text-[11px] text-ink-muted">
                  {ui.orderbook.emptyBook}
                  {livePrice > 0 ? ` (${formatRupiah(livePrice)})` : ""}
                </p>
              ) : (
                <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
                  {bidQueue.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onSelectPrice?.(Number(o.limit_price))}
                      className="flex w-full items-center justify-between rounded-md bg-positive-soft/60 px-2 py-1 text-left transition-colors hover:bg-positive-soft"
                    >
                      <span className="truncate font-mono text-[10px] font-semibold text-ink-secondary">
                        {o.trader_alias}
                      </span>
                      <span className="font-mono font-bold text-ink tabular-nums">
                        {o.lots} {ui.common.lots}
                      </span>
                      <span className="font-mono font-bold text-positive tabular-nums">
                        {formatRupiah(Number(o.limit_price))}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* OFFER Queue */}
            <div className="rounded-xl border border-negative-border/45 bg-canvas/70 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-negative">
                <span>
                  {ui.orderbook.askQueue} ({askQueue.length})
                </span>
                <span className="font-mono text-[10px] font-normal text-ink-muted">
                  {ui.orderbook.priceCol} • {ui.orderbook.lotsCol} •{" "}
                  {ui.orderbook.traderCol}
                </span>
              </div>
              {askQueue.length === 0 ? (
                <p className="py-3 text-center text-[11px] text-ink-muted">
                  {ui.orderbook.emptyBook}
                </p>
              ) : (
                <div className="max-h-36 space-y-1 overflow-y-auto text-[11px]">
                  {askQueue.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => onSelectPrice?.(Number(o.limit_price))}
                      className="flex w-full items-center justify-between rounded-md bg-negative-soft/60 px-2 py-1 text-left transition-colors hover:bg-negative-soft"
                    >
                      <span className="font-mono font-bold text-negative tabular-nums">
                        {formatRupiah(Number(o.limit_price))}
                      </span>
                      <span className="font-mono font-bold text-ink tabular-nums">
                        {o.lots} {ui.common.lots}
                      </span>
                      <span className="truncate font-mono text-[10px] font-semibold text-ink-secondary">
                        {o.trader_alias}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Running Trade Tape */}
          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                <Activity className="h-3.5 w-3.5 text-accent" />
                <span>
                  {ui.orderbook.runningTrade} ({mergedTrades.length})
                </span>
              </span>
              <span className="font-mono text-[10px] text-ink-muted">
                {ui.orderbook.traderCol} • {ui.orderbook.lotsCol} •{" "}
                {ui.orderbook.priceCol}
              </span>
            </div>

            {mergedTrades.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-ink-muted">
                {ui.orderbook.emptyTape}
              </p>
            ) : (
              <div className="max-h-36 divide-y divide-border-subtle overflow-y-auto text-[11px]">
                {mergedTrades.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-2 py-1.5"
                  >
                    <span className="font-mono text-[10px] font-semibold text-ink-secondary">
                      {tr.trader_alias}
                    </span>
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 font-mono text-[10px] font-bold",
                        tr.side === "BUY"
                          ? "bg-positive-soft text-positive"
                          : "bg-negative-soft text-negative"
                      )}
                    >
                      {tr.side === "BUY"
                        ? ui.paper.tradeSideBuy
                        : ui.paper.tradeSideSell}{" "}
                      ({tr.order_type})
                    </span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {tr.lots} {ui.common.lots}
                    </span>
                    <span className="font-mono font-bold text-ink tabular-nums">
                      {formatRupiah(Number(tr.price))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-start gap-1.5 rounded-lg border border-border-subtle bg-canvas/50 px-2.5 py-2 text-[10px] leading-relaxed text-ink-muted">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
            <span>{ui.orderbook.transparentNotice}</span>
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-positive tabular-nums">
                {ui.orderbook.buyPressure} {volumeAnalysis.buyPct}% (
                {formatCompactVol(volumeAnalysis.buyVol)})
              </span>
              <span className="text-negative tabular-nums">
                {ui.orderbook.sellPressure} {volumeAnalysis.sellPct}% (
                {formatCompactVol(volumeAnalysis.sellVol)})
              </span>
            </div>
            <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-elevated">
              <div
                className="h-full bg-positive transition-all"
                style={{ width: `${volumeAnalysis.buyPct}%` }}
              />
              <div
                className="h-full bg-negative transition-all"
                style={{ width: `${volumeAnalysis.sellPct}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-ink-secondary">
              <span>{ui.orderbook.livePressure} (5m IDX)</span>
              <span className="font-mono text-[10px] text-ink-muted">
                {ui.orderbook.priceCol}
              </span>
            </div>
            {volumeAnalysis.levels.length === 0 ? (
              <p className="py-3 text-center text-[11px] text-ink-muted">
                {ui.common.loading}
              </p>
            ) : (
              <div className="space-y-1.5">
                {volumeAnalysis.levels.map((lvl) => {
                  const pct = Math.max(
                    6,
                    Math.round((lvl.totalVol / volumeAnalysis.maxLevelVol) * 100)
                  );
                  const isBullDom = lvl.buyVol >= lvl.sellVol;
                  return (
                    <button
                      key={lvl.price}
                      type="button"
                      onClick={() => onSelectPrice?.(lvl.price)}
                      className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-elevated"
                    >
                      <span className="w-20 shrink-0 text-left font-mono font-bold text-ink tabular-nums">
                        {formatRupiah(lvl.price)}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded bg-elevated">
                        <div
                          className={cn(
                            "h-full rounded",
                            isBullDom ? "bg-positive/75" : "bg-negative/75"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-14 shrink-0 text-right font-mono text-[11px] text-ink-secondary tabular-nums">
                        {formatCompactVol(lvl.totalVol)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
