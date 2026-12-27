"use client";

import * as React from "react";
import { Plus, RefreshCw, RotateCcw, Sparkles, X } from "lucide-react";
import { formatPercent } from "@/data/stocksCatalog";
import { useT } from "@/lib/i18n";
import {
  MAX_STOCKS,
  useStockStore,
  type MobileActiveTab,
} from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export function MobileTickerAndTabs() {
  const { t, ui } = useT();
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const isSingleStockMode = useStockStore((s) => s.isSingleStockMode);
  const mobileActiveTab = useStockStore((s) => s.mobileActiveTab);
  const setFocusedTicker = useStockStore((s) => s.setFocusedTicker);
  const removeStock = useStockStore((s) => s.removeStock);
  const resetComparison = useStockStore((s) => s.resetComparison);
  const setMobileActiveTab = useStockStore((s) => s.setMobileActiveTab);

  const compareData = useMarketDataStore((s) => s.compareData);
  const openAddStockModal = useWorkspaceStore((s) => s.openAddStockModal);
  const openSwapStockModal = useWorkspaceStore((s) => s.openSwapStockModal);

  const canAddMore = activeTickers.length < MAX_STOCKS;

  const mobileSegments: { id: MobileActiveTab; label: string }[] = [
    { id: "komparasi", label: t.nav.komparasi },
    { id: "charts", label: t.chart.proChart },
    { id: "keputusan", label: t.decision.title },
  ];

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

  return (
    <section
      aria-label="Mobile stock strip and tabs"
      className="space-y-2.5 lg:hidden"
    >
      <div className="flex items-center gap-2">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
          {activeTickers.map((ticker) => {
            const stock = stockMap[ticker];
            const isFocused = ticker === focusedTicker;
            const changePct = stock?.changePercent ?? null;
            const isPositive = (changePct ?? 0) >= 0;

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
                  "inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border pl-2.5 pr-1 transition-colors",
                  isFocused
                    ? "border-accent bg-surface text-ink shadow-xs"
                    : "border-border-subtle bg-elevated/60 text-ink-secondary hover:bg-surface hover:text-ink"
                )}
              >
                <span className="font-mono text-xs font-bold text-ink whitespace-nowrap">
                  {ticker}
                </span>
                {changePct !== null && (
                  <span
                    className={cn(
                      "font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap",
                      isPositive ? "text-positive" : "text-negative"
                    )}
                  >
                    {formatPercent(changePct)}
                  </span>
                )}

                {isSingleStockMode ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openSwapStockModal(ticker);
                    }}
                    aria-label={ui.modals.swapStockTitle}
                    className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-secondary hover:bg-elevated hover:text-ink"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeStock(ticker);
                    }}
                    aria-label={ui.common.delete}
                    className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-ink-muted hover:bg-negative-soft hover:text-negative"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isSingleStockMode && (
            <button
              type="button"
              onClick={resetComparison}
              aria-label={t.strip.reset}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-elevated hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}

          {canAddMore && (
            <button
              type="button"
              onClick={openAddStockModal}
              aria-label={t.strip.addStock}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-cta px-2.5 text-xs font-semibold text-cta-fg hover:bg-cta-hover whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="font-mono text-[11px]">
                {activeTickers.length}/{MAX_STOCKS}
              </span>
            </button>
          )}
        </div>
      </div>

      {isSingleStockMode && (
        <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" />
          <span className="truncate">{t.strip.singleMode}</span>
        </div>
      )}

      <div
        role="tablist"
        className="grid h-10 w-full grid-cols-3 rounded-xl border border-border-subtle bg-surface p-1"
      >
        {mobileSegments.map((tab) => {
          const isActive = mobileActiveTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setMobileActiveTab(tab.id)}
              className={cn(
                "flex items-center justify-center rounded-lg text-xs transition-all",
                isActive
                  ? "bg-elevated font-semibold text-ink shadow-xs"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
