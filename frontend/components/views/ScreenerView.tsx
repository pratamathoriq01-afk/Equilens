"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  ACCOUNTING_TYPE_META,
  formatPercent,
  formatRupiah,
} from "@/data/stocksCatalog";
import { localizeSectorName, useT } from "@/lib/i18n";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { MAX_STOCKS, useStockStore } from "@/store/useStockStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { ScreenerApiResponse, ScreenerStockItem } from "@/types/fundamental";
import { cn } from "@/lib/utils";

type ScreenerSort = ScreenerApiResponse["sort"];

function formatMarketCap(mcap: number | null): string {
  if (mcap === null || !Number.isFinite(mcap) || mcap <= 0) return "—";
  if (mcap >= 1e12) {
    return `Rp ${(mcap / 1e12).toFixed(1).replace(".", ",")} T`;
  }
  if (mcap >= 1e9) {
    return `Rp ${(mcap / 1e9).toFixed(0)} M`;
  }
  return formatRupiah(mcap);
}

function formatCompactVolume(vol: number): string {
  if (!Number.isFinite(vol) || vol <= 0) return "—";
  if (vol >= 1e9) return `${(vol / 1e9).toFixed(2).replace(".", ",")} B`;
  if (vol >= 1e6) return `${(vol / 1e6).toFixed(1).replace(".", ",")} Jt`;
  if (vol >= 1e3) return `${(vol / 1e3).toFixed(0)} Rb`;
  return String(Math.round(vol));
}

function getScoreBadgeClass(score: number | null): string {
  if (score === null) return "border-border-subtle bg-elevated text-ink-muted";
  if (score >= 74) return "border-positive-border bg-positive-soft text-positive";
  if (score >= 60) return "border-caution-border bg-caution-soft text-caution";
  return "border-negative-border bg-negative-soft text-negative";
}

export function ScreenerView() {
  const { t, locale } = useT();
  const activeTickers = useStockStore((s) => s.activeTickers);
  const addStock = useStockStore((s) => s.addStock);
  const focusSingleStock = useStockStore((s) => s.focusSingleStock);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const data = useMarketDataStore((s) => s.screenerSnapshot);
  const isLoading = useMarketDataStore((s) => s.screenerLoading);
  const error = useMarketDataStore((s) => s.screenerError);
  const loadScreenerSnapshot = useMarketDataStore(
    (s) => s.loadScreenerSnapshot
  );

  const [sort, setSort] = React.useState<ScreenerSort>("score");
  const [sector, setSector] = React.useState<string>("");
  const [searchFilter, setSearchFilter] = React.useState("");
  const [visibleLimit, setVisibleLimit] = React.useState(50);

  React.useEffect(() => {
    void loadScreenerSnapshot(false);
  }, [loadScreenerSnapshot]);

  const sortTabs: { id: ScreenerSort; label: string }[] = [
    { id: "score", label: t.screener.sortScore },
    { id: "gainers", label: t.screener.sortGainers },
    { id: "losers", label: t.screener.sortLosers },
    { id: "mcap", label: t.screener.sortMcap },
    { id: "active", label: t.screener.sortActive },
  ];

  // 100% Instant Client-Side Filter + Sort (0-2ms, zero network round-trips!)
  const filteredAndSorted = React.useMemo(() => {
    const base = data?.items ?? [];
    const q = searchFilter.trim().toLowerCase();
    const secLow = sector.trim().toLowerCase();

    const matched = base.filter((item) => {
      if (secLow && !item.sector.toLowerCase().includes(secLow)) return false;
      if (q) {
        return (
          item.ticker.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.sector.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...matched];
    if (sort === "score") {
      sorted.sort((a, b) => {
        const sa = a.quantScore ?? -1;
        const sb = b.quantScore ?? -1;
        if (sb !== sa) return sb - sa;
        return (b.marketCap ?? 0) - (a.marketCap ?? 0);
      });
    } else if (sort === "gainers") {
      sorted.sort((a, b) => b.changePercent - a.changePercent);
    } else if (sort === "losers") {
      sorted.sort((a, b) => a.changePercent - b.changePercent);
    } else if (sort === "active") {
      sorted.sort((a, b) => b.volume - a.volume);
    } else {
      sorted.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
    }
    return sorted;
  }, [data, sort, sector, searchFilter]);

  const visibleItems = filteredAndSorted.slice(0, visibleLimit);

  const handleCompare = (ticker: string) => {
    addStock(ticker);
    setActiveTab("komparasi");
  };

  const handleAnalyzeSingle = (ticker: string) => {
    focusSingleStock(ticker);
    setActiveTab("komparasi");
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls Card */}
      <section className="luxury-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-elevated text-ink">
                <Compass className="h-4 w-4" />
              </span>
              <h1 className="font-display text-xl font-bold tracking-tight text-ink">
                {t.screener.title}
              </h1>
              {data && (
                <span className="rounded-full border border-positive-border bg-positive-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-positive">
                  {data.totalUniverse.toLocaleString("id-ID")} IDX
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              {t.screener.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadScreenerSnapshot(true)}
            disabled={isLoading}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-elevated disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            <span>{t.screener.refreshBtn}</span>
          </button>
        </div>

        {/* Sort Tabs + Instant Search */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {sortTabs.map((tab) => {
              const active = sort === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSort(tab.id);
                    setVisibleLimit(50);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap",
                    active
                      ? "border-ink bg-cta text-cta-fg"
                      : "border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink"
                  )}
                >
                  {tab.id === "score" && <Sparkles className="h-3.5 w-3.5" />}
                  {tab.id === "gainers" && (
                    <TrendingUp className="h-3.5 w-3.5 text-positive" />
                  )}
                  {tab.id === "losers" && (
                    <TrendingDown className="h-3.5 w-3.5 text-negative" />
                  )}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex w-full items-center gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 focus-within:border-ink sm:w-64">
            <Search className="h-3.5 w-3.5 text-ink-muted" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => {
                setSearchFilter(e.target.value);
                setVisibleLimit(50);
              }}
              placeholder={t.header.searchPlaceholder}
              className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
            />
          </div>
        </div>

        {/* Sector Filter Pills */}
        {data && data.sectors.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
              <Filter className="h-3 w-3" />
            </span>
            <button
              type="button"
              onClick={() => {
                setSector("");
                setVisibleLimit(50);
              }}
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                sector === ""
                  ? "border-ink bg-cta text-cta-fg"
                  : "border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink"
              )}
            >
              All ({data.items.length})
            </button>
            {data.sectors.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setSector(sec);
                  setVisibleLimit(50);
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                  sector === sec
                    ? "border-ink bg-cta text-cta-fg"
                    : "border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink"
                )}
              >
                {localizeSectorName(sec, locale)}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Results Table */}
      {isLoading && !data ? (
        <div className="h-96 animate-pulse rounded-2xl border border-border-subtle bg-surface" />
      ) : error && !data ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-negative-border bg-negative-soft/50 p-5 text-xs">
          <div className="flex items-center gap-2 text-negative">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadScreenerSnapshot(true)}
            className="rounded-lg bg-cta px-3 py-1.5 font-semibold text-cta-fg"
          >
            {t.screener.refreshBtn}
          </button>
        </div>
      ) : (
        <section className="luxury-panel overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas/70 px-5 py-3 text-xs">
            <span className="font-semibold text-ink">
              {visibleItems.length} /{" "}
              {filteredAndSorted.length.toLocaleString("id-ID")} IDX
            </span>
            {data?.syncedAt && (
              <span className="font-mono text-[11px] text-ink-muted">
                Sync: {data.syncedAt}
              </span>
            )}
          </div>

          {visibleItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-muted">—</div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle bg-elevated/40 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                      <th className="w-10 px-4 py-3 text-center">#</th>
                      <th className="px-4 py-3">Ticker</th>
                      <th className="px-3 py-3">Sector</th>
                      <th className="px-3 py-3 text-right">Price</th>
                      <th className="px-3 py-3 text-right">Δ%</th>
                      <th className="px-3 py-3 text-right">Market Cap</th>
                      <th className="px-3 py-3 text-right">Volume</th>
                      <th className="px-3 py-3 text-center">Quant Score</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {visibleItems.map((item: ScreenerStockItem, idx: number) => {
                      const isUp = item.changePercent >= 0;
                      const alreadyActive = activeTickers.includes(item.ticker);
                      const isFull = activeTickers.length >= MAX_STOCKS;
                      const acctMeta =
                        ACCOUNTING_TYPE_META[item.accountingType] ??
                        ACCOUNTING_TYPE_META.general;

                      return (
                        <tr
                          key={item.ticker}
                          className="transition-colors hover:bg-canvas/70"
                        >
                          <td className="px-4 py-3 text-center font-mono text-[11px] text-ink-muted">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleAnalyzeSingle(item.ticker)}
                                className="font-mono text-sm font-bold text-ink hover:text-info"
                              >
                                {item.ticker}
                              </button>
                              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                                {acctMeta.shortLabel}
                              </span>
                            </div>
                            <p
                              className="mt-0.5 max-w-[220px] truncate text-[11px] text-ink-muted"
                              title={item.name}
                            >
                              {item.name}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-ink-secondary">
                            <span className="inline-block rounded bg-elevated px-2 py-0.5 text-[11px] font-medium">
                              {localizeSectorName(item.sector, locale)}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-sans font-bold text-ink tabular-nums whitespace-nowrap">
                            {item.price > 0 ? formatRupiah(item.price) : "—"}
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex rounded border px-1.5 py-0.5 font-sans text-[11px] font-semibold tabular-nums",
                                isUp
                                  ? "border-positive-border bg-positive-soft text-positive"
                                  : "border-negative-border bg-negative-soft text-negative"
                              )}
                            >
                              {formatPercent(item.changePercent)}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-right font-sans font-medium text-ink-secondary tabular-nums whitespace-nowrap">
                            {formatMarketCap(item.marketCap)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-[11px] text-ink-muted tabular-nums whitespace-nowrap">
                            {formatCompactVolume(item.volume)}
                          </td>
                          <td className="px-3 py-3 text-center whitespace-nowrap">
                            <span
                              className={cn(
                                "inline-flex rounded-md border px-2 py-0.5 font-mono text-xs font-bold tabular-nums",
                                getScoreBadgeClass(item.quantScore)
                              )}
                            >
                              {item.quantScore !== null
                                ? `${item.quantScore}/100`
                                : "—"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleCompare(item.ticker)}
                                disabled={!alreadyActive && isFull}
                                className={cn(
                                  "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition-colors",
                                  alreadyActive
                                    ? "border-positive-border bg-positive-soft text-positive"
                                    : "border-border-subtle bg-canvas text-ink hover:border-ink hover:bg-elevated disabled:opacity-45"
                                )}
                              >
                                <Plus className="h-3 w-3" />
                                <span>{t.screener.compareBtn}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleAnalyzeSingle(item.ticker)}
                                className="inline-flex h-7 items-center gap-1 rounded-md bg-cta px-2.5 text-[11px] font-semibold text-cta-fg transition-colors hover:bg-cta-hover"
                              >
                                <span>{t.screener.analyzeBtn}</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {visibleItems.length < filteredAndSorted.length && (
                <div className="border-t border-border-subtle p-3 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 50)}
                    className="rounded-lg border border-border-subtle bg-canvas px-4 py-1.5 text-xs font-semibold text-ink hover:bg-elevated"
                  >
                    + 50 ({filteredAndSorted.length - visibleItems.length} more)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}
