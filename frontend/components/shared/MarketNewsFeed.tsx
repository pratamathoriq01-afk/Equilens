"use client";

import * as React from "react";
import {
  AlertTriangle,
  ExternalLink,
  Globe2,
  Newspaper,
  Pause,
  Play,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { fetchNewsApi } from "@/lib/apiClient";
import { useT } from "@/lib/i18n";
import { useStockStore } from "@/store/useStockStore";
import type {
  MarketNewsApiResponse,
  MarketNewsItem,
  NewsScope,
} from "@/types/fundamental";
import { cn } from "@/lib/utils";

function getSentimentMeta(sentiment: MarketNewsItem["sentiment"]): {
  label: string;
  badgeClass: string;
  dotClass: string;
} {
  if (sentiment === "positive") {
    return {
      label: "Positif",
      badgeClass: "border-positive-border bg-positive-soft text-positive",
      dotClass: "bg-positive",
    };
  }
  if (sentiment === "negative") {
    return {
      label: "Waspada",
      badgeClass: "border-negative-border bg-negative-soft text-negative",
      dotClass: "bg-negative",
    };
  }
  return {
    label: "Netral",
    badgeClass: "border-border-subtle bg-elevated text-ink-secondary",
    dotClass: "bg-ink-muted",
  };
}

export function MarketNewsFeed() {
  const { t, ui } = useT();
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const [scope, setScope] = React.useState<NewsScope>("all");
  const [sentimentFilter, setSentimentFilter] = React.useState<
    "all" | "positive" | "negative"
  >("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [autoRefresh, setAutoRefresh] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [forceNext, setForceNext] = React.useState(false);

  const [data, setData] = React.useState<MarketNewsApiResponse | null>(null);
  const [loadedKey, setLoadedKey] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);

  const requestKey = `${scope}:${focusedTicker}:${refreshTick}`;
  const isLoading = loadedKey !== requestKey && !error;

  React.useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetchNewsApi(
          focusedTicker,
          scope,
          12,
          controller.signal,
          forceNext
        );
        if (cancelled) return;
        setData(res);
        setError(null);
        setLoadedKey(requestKey);
        if (forceNext) setForceNext(false);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat berita pasar live."
        );
        setLoadedKey(requestKey);
        if (forceNext) setForceNext(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [focusedTicker, scope, refreshTick, requestKey, forceNext]);

  // Real-Time 60-Second Auto-Refresh Loop
  React.useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setRefreshTick((t) => t + 1);
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [autoRefresh]);

  const filteredItems = React.useMemo(() => {
    const list = data?.items ?? [];
    const q = searchQuery.trim().toLowerCase();
    return list.filter((item) => {
      if (sentimentFilter !== "all" && item.sentiment !== sentimentFilter) {
        return false;
      }
      if (q) {
        return (
          item.title.toLowerCase().includes(q) ||
          item.publisher.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, sentimentFilter, searchQuery]);

  const summary = data?.sentimentSummary ?? {
    positive: 0,
    neutral: 0,
    negative: 0,
  };
  const totalSentiment =
    summary.positive + summary.neutral + summary.negative || 1;
  const posPct = Math.round((summary.positive / totalSentiment) * 100);
  const negPct = Math.round((summary.negative / totalSentiment) * 100);
  const neuPct = Math.max(0, 100 - posPct - negPct);

  const scopes: { id: NewsScope; label: string }[] = [
    { id: "all", label: t.news.allScope },
    { id: "stock", label: `${t.news.stockScope} ${focusedTicker}` },
    { id: "national", label: t.news.nationalScope },
    { id: "international", label: t.news.internationalScope },
  ];

  return (
    <section
      aria-label={t.news.title}
      className="luxury-panel rounded-2xl p-5 print:hidden"
    >
      {/* Header + 4-Scope Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-elevated text-ink">
              <Newspaper className="h-4 w-4" />
            </span>
            <h2 className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
              {t.news.title}
            </h2>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                autoRefresh
                  ? "border-positive-border bg-positive-soft text-positive"
                  : "border-border-subtle bg-elevated text-ink-muted"
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full bg-current",
                  autoRefresh && "animate-pulse"
                )}
              />
              <span>{autoRefresh ? t.news.autoUpdate : t.news.paused}</span>
            </span>
          </div>
          <p className="mt-1 text-xs text-ink-secondary">{t.news.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter cakupan berita"
            className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-lg border border-border-subtle bg-elevated p-0.5 text-xs"
          >
            {scopes.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setError(null);
                  setScope(s.id);
                }}
                className={cn(
                  "rounded-md px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap",
                  scope === s.id
                    ? "bg-surface font-semibold text-ink shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            title={autoRefresh ? "Jeda auto-update" : "Aktifkan auto-update 60s"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            {autoRefresh ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setForceNext(true);
              setRefreshTick((t) => t + 1);
            }}
            disabled={isLoading}
            title="Paksa muat ulang berita terbaru sekarang"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-2.5 text-xs font-medium text-ink-secondary transition-colors hover:bg-elevated hover:text-ink disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Sentiment Distribution + Quick Filter & Search */}
      {data && data.items.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSentimentFilter("all")}
              className={cn(
                "rounded-md px-2 py-0.5 font-semibold transition-colors",
                sentimentFilter === "all"
                  ? "bg-cta text-cta-fg"
                  : "text-ink-secondary hover:bg-elevated"
              )}
            >
              {ui.common.all} ({data.items.length})
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter("positive")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold transition-colors tabular-nums",
                sentimentFilter === "positive"
                  ? "bg-positive-soft text-positive ring-1 ring-positive-border"
                  : "text-positive hover:bg-positive-soft/60"
              )}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              {summary.positive} {t.news.positive}
            </button>
            <button
              type="button"
              onClick={() => setSentimentFilter("negative")}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold transition-colors tabular-nums",
                sentimentFilter === "negative"
                  ? "bg-negative-soft text-negative ring-1 ring-negative-border"
                  : "text-negative hover:bg-negative-soft/60"
              )}
            >
              <TrendingDown className="h-3.5 w-3.5" />
              {summary.negative} {t.news.negative}
            </button>

            <div className="hidden h-2 w-24 overflow-hidden rounded-full bg-elevated sm:flex">
              {posPct > 0 && (
                <div className="h-full bg-positive" style={{ width: `${posPct}%` }} />
              )}
              {neuPct > 0 && (
                <div
                  className="h-full bg-border-strong"
                  style={{ width: `${neuPct}%` }}
                />
              )}
              {negPct > 0 && (
                <div className="h-full bg-negative" style={{ width: `${negPct}%` }} />
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-2.5 py-1">
              <Search className="h-3 w-3 text-ink-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.news.searchPlaceholder}
                className="w-32 bg-transparent text-[11px] text-ink placeholder:text-ink-muted focus:outline-none sm:w-40"
              />
            </div>
            <span className="hidden font-mono text-[10px] text-ink-muted md:inline">
              {data.syncedAt}
            </span>
          </div>
        </div>
      )}

      {/* Body */}
      {isLoading && !data ? (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-xl border border-border-subtle bg-canvas"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-negative-border bg-negative-soft/50 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-negative">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setForceNext(true);
              setRefreshTick((t) => t + 1);
            }}
            className="rounded-lg bg-cta px-3 py-1.5 font-semibold text-cta-fg"
          >
            {ui.common.retry}
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-4 rounded-xl border border-border-subtle bg-canvas px-4 py-6 text-center text-xs text-ink-muted">
          {ui.common.noData}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {filteredItems.map((item, idx) => {
            const meta = getSentimentMeta(item.sentiment);
            const isGlobal = item.region === "GLOBAL";
            return (
              <a
                key={`${item.url}-${idx}`}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-xl border border-border-subtle bg-canvas/70 p-3.5 transition-all hover:border-border-strong hover:bg-surface hover:shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 font-semibold",
                        meta.badgeClass
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("h-1.5 w-1.5 rounded-full", meta.dotClass)}
                      />
                      {item.sentiment === "positive"
                        ? t.news.positive
                        : item.sentiment === "negative"
                          ? t.news.negative
                          : t.news.neutral}
                    </span>

                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold",
                        isGlobal
                          ? "bg-info-soft text-info"
                          : "bg-elevated text-ink-secondary"
                      )}
                    >
                      {isGlobal && <Globe2 className="h-2.5 w-2.5" />}
                      <span>{isGlobal ? "GLOBAL" : "RI"}</span>
                    </span>

                    {item.isBreaking && (
                      <span className="shrink-0 rounded bg-negative px-1.5 py-0.5 font-mono text-[9px] font-bold text-white uppercase">
                        {t.news.breaking}
                      </span>
                    )}

                    <span className="truncate font-medium text-ink-secondary">
                      {item.publisher}
                    </span>
                  </div>

                  <span className="shrink-0 font-mono text-[10px] text-ink-muted whitespace-nowrap">
                    {item.relativeTime}
                  </span>
                </div>

                <h3 className="mt-2 line-clamp-2 text-xs font-semibold leading-snug text-ink transition-colors group-hover:text-info sm:text-[13px]">
                  {item.title}
                </h3>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="font-mono text-[10px]">
                    {item.publishedAt ?? "Live RSS"}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-ink-secondary group-hover:text-info">
                    <span>{t.news.readSource}</span>
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </section>
  );
}
