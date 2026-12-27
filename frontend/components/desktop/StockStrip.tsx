"use client";

import * as React from "react";
import {
  ChevronDown,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { formatPercent, formatRupiah } from "@/data/stocksCatalog";
import { localizeSectorName, useT } from "@/lib/i18n";
import { MAX_STOCKS, useStockStore } from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

function MiniSparkline({
  points,
  ticker,
}: {
  points: number[];
  ticker: string;
}) {
  if (!points || points.length < 2) return null;

  const width = 76;
  const height = 24;
  const padY = 2.5;
  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const span = maxVal - minVal || 1;

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width;
    const y = padY + (1 - (val - minVal) / span) * (height - padY * 2);
    return { x, y };
  });

  const polylinePoints = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");
  const areaPath = [
    `M ${coords[0].x.toFixed(1)} ${height}`,
    ...coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`),
    `L ${coords[coords.length - 1].x.toFixed(1)} ${height} Z`,
  ].join(" ");

  const isUp = points[points.length - 1] >= points[0];
  const stroke = isUp ? "var(--positive)" : "var(--negative)";
  const gradId = `spark-grad-${ticker}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-6 w-[74px] shrink-0 overflow-visible opacity-90"
      aria-label={`30D trend ${ticker}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polylinePoints}
      />
    </svg>
  );
}

export function StockStrip() {
  const { t, ui, locale } = useT();
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const isSingleStockMode = useStockStore((s) => s.isSingleStockMode);
  const setFocusedTicker = useStockStore((s) => s.setFocusedTicker);
  const removeStock = useStockStore((s) => s.removeStock);
  const resetComparison = useStockStore((s) => s.resetComparison);

  const compareData = useMarketDataStore((s) => s.compareData);
  const compareLoading = useMarketDataStore((s) => s.compareLoading);
  const compareRefreshing = useMarketDataStore((s) => s.compareRefreshing);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);
  const loadCompare = useMarketDataStore((s) => s.loadCompare);

  const openAddStockModal = useWorkspaceStore((s) => s.openAddStockModal);
  const openSwapStockModal = useWorkspaceStore((s) => s.openSwapStockModal);

  const canAddMore = activeTickers.length < MAX_STOCKS;

  const stockMap = React.useMemo(() => {
    const map: Record<
      string,
      NonNullable<typeof compareData>["stocks"][number]
    > = {};
    for (const s of compareData?.stocks ?? []) {
      map[s.ticker] = s;
    }
    return map;
  }, [compareData]);

  const focusedItem = stockMap[focusedTicker];
  const isCrossSector = compareData?.isCrossSector ?? activeTickers.length > 1;

  const totalSlots = Math.min(
    MAX_STOCKS,
    activeTickers.length + (canAddMore ? 1 : 0)
  );

  const gridColsClass =
    totalSlots <= 2
      ? "grid-cols-2"
      : totalSlots === 3
        ? "grid-cols-3"
        : totalSlots === 4
          ? "grid-cols-4"
          : "grid-cols-5";

  return (
    <section aria-label="Precision ticker dock" className="hidden space-y-2.5 lg:block">
      {/* Quiet Top Meta Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-ink-muted">
          {isSingleStockMode ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              <span>{t.strip.singleMode}</span>
            </span>
          ) : isCrossSector ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              <span>{t.strip.crossSector}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary">
              <span className="h-1.5 w-1.5 rounded-full bg-positive" />
              <span>
                {t.strip.peerSector}:{" "}
                {focusedItem?.sector
                  ? localizeSectorName(focusedItem.sector, locale)
                  : "IDX"}
              </span>
            </span>
          )}

          {compareData?.syncedAt && (
            <>
              <span className="text-border-strong">•</span>
              <span className="font-mono text-[11px] text-ink-muted">
                {ui.common.updated} {compareData.syncedAt}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void loadCompare(activeTickers, true)}
            disabled={compareRefreshing}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-2.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink disabled:opacity-50"
          >
            <RefreshCw
              className={cn("h-3 w-3", compareRefreshing && "animate-spin")}
            />
            <span>{t.strip.refreshLive}</span>
          </button>

          <span className="rounded-lg border border-border-subtle bg-surface/60 px-2 py-1 font-mono text-[11px] text-ink-muted">
            {activeTickers.length}/{MAX_STOCKS} {t.strip.stocksCount}
          </span>

          {!isSingleStockMode && (
            <button
              type="button"
              onClick={resetComparison}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border-subtle bg-surface px-2.5 text-[11px] font-medium text-ink-muted transition-colors hover:border-border-strong hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.strip.reset}</span>
            </button>
          )}
        </div>
      </div>

      {/* Sleek Precision Ticker Tiles */}
      <div className={cn("grid gap-3", gridColsClass)}>
        {activeTickers.map((ticker) => {
          const stock = stockMap[ticker];
          const liveTick = liveTicks[ticker];
          const snap = compareData?.liveSnapshots?.[ticker];
          const isFocused = ticker === focusedTicker;
          const displayPrice =
            liveTick && liveTick.price > 0 ? liveTick.price : stock?.price;
          const displayChangePct =
            liveTick && Number.isFinite(liveTick.changePercent)
              ? liveTick.changePercent
              : (stock?.changePercent ?? 0);
          const isPositive = displayChangePct >= 0;
          const scoreTone =
            (stock?.quantScore ?? 0) >= 74
              ? "text-positive"
              : (stock?.quantScore ?? 0) >= 60
                ? "text-caution"
                : "text-negative";

          const tickFlashClass =
            liveTick?.direction === "up"
              ? "animate-tick-up"
              : liveTick?.direction === "down"
                ? "animate-tick-down"
                : "";

          return (
            <div
              key={ticker}
              role="button"
              tabIndex={0}
              aria-pressed={isFocused}
              onClick={() => setFocusedTicker(ticker)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setFocusedTicker(ticker);
                }
              }}
              className={cn(
                "luxury-panel group relative flex min-w-0 cursor-pointer flex-col justify-between rounded-xl px-3.5 py-3 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                isFocused
                  ? "enterprise-card-glow border-accent/60"
                  : "hover:border-border-strong"
              )}
            >
              {/* Subtle top gold indicator bar for focused stock */}
              {isFocused && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 right-4 left-4 h-[2px] rounded-b-full bg-accent"
                />
              )}

              {/* Row 1: Ticker + Name + Quant Score + Hover Actions */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openSwapStockModal(ticker);
                      }}
                      className="-ml-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 font-mono text-sm font-bold tracking-tight text-ink transition-colors hover:bg-elevated"
                    >
                      <span>{ticker}</span>
                      <ChevronDown className="h-3 w-3 text-ink-muted" />
                    </button>

                    {stock && (
                      <span
                        className={cn(
                          "rounded-md bg-elevated/90 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
                          scoreTone
                        )}
                      >
                        {stock.quantScore}
                      </span>
                    )}
                  </div>

                  <p
                    className="mt-0.5 truncate text-[11px] text-ink-muted"
                    title={stock?.name ?? ticker}
                  >
                    {stock?.name ?? (compareLoading ? ui.common.loading : ticker)}
                  </p>
                </div>

                {isSingleStockMode ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openSwapStockModal(ticker);
                    }}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                    title={ui.modals.swapStockTitle}
                  >
                    <RefreshCw className="h-3 w-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeStock(ticker);
                    }}
                    aria-label={ui.common.delete}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted opacity-40 transition-all group-hover:opacity-100 hover:bg-negative-soft hover:text-negative"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Row 2: Live Price + % Delta + Inline Sparkline */}
              <div className="mt-3 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  {displayPrice !== undefined ? (
                    <div
                      key={`${ticker}-${liveTick?.tickSeq ?? 0}`}
                      className={cn("rounded px-0.5 -mx-0.5", tickFlashClass)}
                    >
                      <div className="font-sans text-[15px] font-bold tracking-tight text-ink tabular-nums whitespace-nowrap">
                        {formatRupiah(displayPrice)}
                      </div>
                      <div
                        className={cn(
                          "font-mono text-[11px] font-semibold tabular-nums",
                          isPositive ? "text-positive" : "text-negative"
                        )}
                      >
                        {formatPercent(displayChangePct)}
                      </div>
                    </div>
                  ) : (
                    <div className="h-8 w-24 animate-pulse rounded bg-elevated" />
                  )}
                </div>

                {snap?.sparkline30d && snap.sparkline30d.length >= 2 && (
                  <MiniSparkline points={snap.sparkline30d} ticker={ticker} />
                )}
              </div>
            </div>
          );
        })}

        {canAddMore && (
          <button
            type="button"
            onClick={openAddStockModal}
            className="flex min-h-[104px] flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border-strong bg-surface/35 px-3 py-3 text-center transition-all hover:border-accent/70 hover:bg-surface/80"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-subtle bg-elevated text-ink-secondary">
              <Plus className="h-3.5 w-3.5" />
            </span>
            <span className="text-xs font-semibold text-ink">
              {t.strip.addStock}
            </span>
            <span className="font-mono text-[10px] text-ink-muted">
              841+ IDX • ⌘K
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
