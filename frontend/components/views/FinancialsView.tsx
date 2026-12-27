"use client";

import * as React from "react";
import {
  AlertTriangle,
  BarChart3,
  Coins,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import { fetchFinancialsApi, searchStocksApi } from "@/lib/apiClient";
import {
  formatBillionIdr,
  formatIdNumber,
  formatSyncTimestamp,
} from "@/lib/fundamentalEngine";
import {
  getFinancialsUi,
  localizeFinancialRowLabel,
  useT,
} from "@/lib/i18n";
import { useStockStore } from "@/store/useStockStore";
import type {
  FinancialStatementRow,
  FinancialStatementTable,
  FinancialsApiResponse,
  SearchStockResultItem,
} from "@/types/fundamental";
import { cn } from "@/lib/utils";

function findRow(
  table: FinancialStatementTable,
  matchers: string[]
): FinancialStatementRow | null {
  for (const row of table.rows) {
    const key = row.key.toLowerCase();
    const label = row.label.toLowerCase();
    if (matchers.some((m) => key.includes(m) || label.includes(m))) {
      return row;
    }
  }
  return null;
}

interface BarSeriesSpec {
  label: string;
  color: string;
  values: (number | null)[];
}

function GroupedFinancialBarChart({
  title,
  subtitle,
  periods,
  series,
  headerRight,
  footerHint,
}: {
  title: string;
  subtitle: string;
  periods: string[];
  series: BarSeriesSpec[];
  headerRight?: React.ReactNode;
  footerHint?: (periodIndex: number) => string | null;
}) {
  // Reverse chronological periods so chart reads left (oldest) -> right (newest)
  const orderedIndices = React.useMemo(
    () => periods.map((_, idx) => idx).reverse(),
    [periods]
  );
  const [hoveredOrderIdx, setHoveredOrderIdx] = React.useState<number | null>(
    null
  );

  const activeOrderIdx =
    hoveredOrderIdx !== null && hoveredOrderIdx < orderedIndices.length
      ? hoveredOrderIdx
      : orderedIndices.length - 1;
  const activeOrigIdx = orderedIndices[activeOrderIdx] ?? 0;

  const allValues = series.flatMap((s) =>
    s.values.filter((v): v is number => v !== null && Number.isFinite(v))
  );

  if (periods.length === 0 || allValues.length === 0) {
    return (
      <div className="flex min-h-[240px] flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-4 sm:p-5">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
        </div>
        <div className="my-auto text-center text-xs text-ink-muted">
          Data grafik belum tersedia untuk periode ini.
        </div>
      </div>
    );
  }

  const maxVal = Math.max(0, ...allValues);
  const minVal = Math.min(0, ...allValues);
  const span = maxVal - minVal || 1;

  const svgWidth = 420;
  const svgHeight = 160;
  const padTop = 14;
  const padBottom = 26;
  const padX = 12;
  const plotHeight = svgHeight - padTop - padBottom;
  const zeroY = padTop + (maxVal / span) * plotHeight;

  const groupCount = orderedIndices.length;
  const groupWidth = (svgWidth - padX * 2) / Math.max(1, groupCount);
  const barGap = 4;
  const barWidth = Math.min(
    26,
    Math.max(10, (groupWidth - 18 - barGap * (series.length - 1)) / series.length)
  );

  const extraHint = footerHint ? footerHint(activeOrigIdx) : null;

  return (
    <section className="luxury-panel flex flex-col justify-between rounded-2xl p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-ink">{title}</h3>
          <p className="mt-0.5 text-[11px] text-ink-muted">{subtitle}</p>
        </div>
        {headerRight}
      </div>

      {/* Legend & Active Period Readout */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-[11px]">
        <span className="font-mono font-bold text-ink">
          {periods[activeOrigIdx]}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => {
            const val = s.values[activeOrigIdx];
            return (
              <span key={s.label} className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-ink-muted">{s.label}:</span>
                <span className="font-sans font-bold text-ink tabular-nums">
                  {val !== null && Number.isFinite(val)
                    ? formatBillionIdr(val)
                    : "—"}
                </span>
              </span>
            );
          })}
          {extraHint && (
            <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">
              {extraHint}
            </span>
          )}
        </div>
      </div>

      {/* Interactive Grouped Bar SVG */}
      <div className="mt-3 w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-[170px] w-full overflow-visible"
          role="img"
          aria-label={title}
        >
          {/* Subtle gridlines */}
          <line
            x1={padX}
            y1={padTop}
            x2={svgWidth - padX}
            y2={padTop}
            stroke="var(--border-subtle)"
            strokeDasharray="3 3"
          />
          <line
            x1={padX}
            y1={zeroY}
            x2={svgWidth - padX}
            y2={zeroY}
            stroke="var(--border-strong)"
            strokeWidth="1"
          />

          {orderedIndices.map((origIdx, orderPos) => {
            const groupCenterX = padX + groupWidth * (orderPos + 0.5);
            const totalBarsW =
              series.length * barWidth + (series.length - 1) * barGap;
            const startX = groupCenterX - totalBarsW / 2;
            const isActive = orderPos === activeOrderIdx;

            return (
              <g
                key={`${periods[origIdx]}-${origIdx}`}
                onMouseEnter={() => setHoveredOrderIdx(orderPos)}
                onClick={() => setHoveredOrderIdx(orderPos)}
                className="cursor-pointer"
              >
                {/* Hover column backdrop */}
                <rect
                  x={padX + groupWidth * orderPos + 2}
                  y={padTop - 4}
                  width={Math.max(0, groupWidth - 4)}
                  height={plotHeight + 8}
                  rx="6"
                  fill="var(--bg-elevated)"
                  opacity={isActive ? 0.55 : 0}
                />

                {series.map((s, sIdx) => {
                  const val = s.values[origIdx];
                  if (val === null || !Number.isFinite(val)) return null;
                  const yVal = padTop + ((maxVal - val) / span) * plotHeight;
                  const barY = Math.min(yVal, zeroY);
                  const barH = Math.max(2, Math.abs(zeroY - yVal));
                  const barX = startX + sIdx * (barWidth + barGap);

                  return (
                    <rect
                      key={`${s.label}-${origIdx}`}
                      x={barX}
                      y={barY}
                      width={barWidth}
                      height={barH}
                      rx="3"
                      fill={s.color}
                      opacity={isActive ? 1 : 0.78}
                    />
                  );
                })}

                <text
                  x={groupCenterX}
                  y={svgHeight - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill={isActive ? "var(--ink-primary)" : "var(--ink-muted)"}
                  fontWeight={isActive ? "700" : "500"}
                >
                  {periods[origIdx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}

function FinancialTrendCharts({ data }: { data: FinancialsApiResponse }) {
  const { t, locale } = useT();
  const finUi = getFinancialsUi(locale);
  const [rightMode, setRightMode] = React.useState<"cashflow" | "balance">(
    "cashflow"
  );

  const revenueRow = findRow(data.incomeStatement, [
    "revenue",
    "pendapatan",
    "total_revenue",
  ]);
  const netIncomeRow = findRow(data.incomeStatement, [
    "net_income",
    "laba bersih",
    "netincome",
  ]);

  const ocfRow = findRow(data.cashFlow, [
    "ocf",
    "operating",
    "arus kas operasi",
  ]);
  const fcfRow = findRow(data.cashFlow, ["fcf", "free_cash", "arus kas bebas"]);

  const assetsRow = findRow(data.balanceSheet, ["total_assets", "total aset"]);
  const liabRow = findRow(data.balanceSheet, [
    "total_liab",
    "total liabilitas",
    "liabilitas",
  ]);
  const equityRow = findRow(data.balanceSheet, [
    "equity",
    "ekuitas",
    "stockholders",
  ]);

  const incomeSeries: BarSeriesSpec[] = [
    ...(revenueRow
      ? [
          {
            label: finUi.revenueSeries,
            color: "var(--info)",
            values: revenueRow.valuesBillionIdr,
          },
        ]
      : []),
    ...(netIncomeRow
      ? [
          {
            label: finUi.netIncomeSeries,
            color: "var(--positive)",
            values: netIncomeRow.valuesBillionIdr,
          },
        ]
      : []),
  ];

  const cashFlowSeries: BarSeriesSpec[] = [
    ...(ocfRow
      ? [
          {
            label: "OCF",
            color: "var(--info)",
            values: ocfRow.valuesBillionIdr,
          },
        ]
      : []),
    ...(fcfRow
      ? [
          {
            label: "FCF",
            color: "var(--positive)",
            values: fcfRow.valuesBillionIdr,
          },
        ]
      : []),
  ];

  const balanceSeries: BarSeriesSpec[] = [
    ...(assetsRow
      ? [
          {
            label: finUi.assetsSeries,
            color: "var(--info)",
            values: assetsRow.valuesBillionIdr,
          },
        ]
      : []),
    ...(liabRow
      ? [
          {
            label: finUi.liabilitiesSeries,
            color: "var(--negative)",
            values: liabRow.valuesBillionIdr,
          },
        ]
      : []),
    ...(equityRow
      ? [
          {
            label: finUi.equitySeries,
            color: "var(--positive)",
            values: equityRow.valuesBillionIdr,
          },
        ]
      : []),
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <GroupedFinancialBarChart
        title={t.financials.revProfitChart}
        subtitle={`${data.period === "annual" ? t.financials.annual : t.financials.quarterly} (IDR)`}
        periods={data.incomeStatement.periods}
        series={incomeSeries}
        headerRight={
          <span className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-elevated px-2 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">
            <TrendingUp className="h-3 w-3 text-positive" />
            <span>{finUi.profitabilityBadge}</span>
          </span>
        }
        footerHint={(idx) => {
          const rev = revenueRow?.valuesBillionIdr[idx];
          const ni = netIncomeRow?.valuesBillionIdr[idx];
          if (rev && ni !== null && ni !== undefined && rev > 0) {
            const npm = (ni / rev) * 100;
            return `NPM ${formatIdNumber(npm, 1)}%`;
          }
          return null;
        }}
      />

      <GroupedFinancialBarChart
        title={
          rightMode === "cashflow"
            ? t.financials.cashFlowChart
            : t.financials.balanceChart
        }
        subtitle={
          rightMode === "cashflow" ? finUi.cashFlowSub : finUi.balanceSub
        }
        periods={
          rightMode === "cashflow"
            ? data.cashFlow.periods
            : data.balanceSheet.periods
        }
        series={rightMode === "cashflow" ? cashFlowSeries : balanceSeries}
        headerRight={
          <div className="inline-flex rounded-lg border border-border-subtle bg-elevated p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setRightMode("cashflow")}
              className={cn(
                "rounded-md px-2 py-0.5 font-semibold transition-colors",
                rightMode === "cashflow"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {finUi.cashFlowTab}
            </button>
            <button
              type="button"
              onClick={() => setRightMode("balance")}
              className={cn(
                "rounded-md px-2 py-0.5 font-semibold transition-colors",
                rightMode === "balance"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {finUi.balanceTab}
            </button>
          </div>
        }
      />
    </div>
  );
}

function StatementTableCard({
  title,
  subtitle,
  table,
}: {
  title: string;
  subtitle: string;
  table: FinancialStatementTable;
}) {
  const { locale } = useT();
  const finUi = getFinancialsUi(locale);

  return (
    <section className="luxury-panel overflow-hidden rounded-2xl">
      <div className="border-b border-border-subtle bg-canvas/70 px-5 py-3.5">
        <h2 className="font-display text-sm font-bold text-ink sm:text-base">
          {title}
        </h2>
        <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>
      </div>

      {table.periods.length === 0 || table.rows.length === 0 ? (
        <div className="px-5 py-6 text-xs text-ink-muted">
          {finUi.noTableData}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="border-b border-border-subtle bg-elevated/40 text-[11px] font-semibold tracking-wider text-ink-secondary uppercase">
                <th className="sticky left-0 z-10 bg-surface px-5 py-3">
                  {finUi.lineItemCol}
                </th>
                {table.periods.map((p) => (
                  <th
                    key={p}
                    className="px-4 py-3 text-right font-mono whitespace-nowrap"
                  >
                    {p}
                  </th>
                ))}
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  {finUi.latestChangeCol}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle text-xs">
              {table.rows.map((row) => {
                const chg = row.latestChangePct;
                return (
                  <tr
                    key={row.key}
                    className="transition-colors hover:bg-canvas/70"
                  >
                    <td className="sticky left-0 z-10 bg-surface px-5 py-3 font-medium text-ink">
                      {localizeFinancialRowLabel(row.key, row.label, locale)}
                    </td>
                    {row.valuesBillionIdr.map((val, idx) => (
                      <td
                        key={`${row.key}-${idx}`}
                        className={cn(
                          "px-4 py-3 text-right font-sans font-semibold whitespace-nowrap tabular-nums",
                          val !== null && val < 0
                            ? "text-negative"
                            : "text-ink"
                        )}
                      >
                        {val !== null && Number.isFinite(val)
                          ? formatBillionIdr(val)
                          : "—"}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right font-sans font-semibold whitespace-nowrap tabular-nums">
                      {chg !== null && Number.isFinite(chg) ? (
                        <span
                          className={cn(
                            "inline-flex rounded-md border px-2 py-0.5 text-[11px]",
                            chg >= 0
                              ? "border-positive-border bg-positive-soft text-positive"
                              : "border-negative-border bg-negative-soft text-negative"
                          )}
                        >
                          {chg > 0 ? "+" : ""}
                          {formatIdNumber(chg, 1)}%
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function FinancialsView() {
  const { t, ui, locale } = useT();
  const finUi = getFinancialsUi(locale);
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);

  const [selectedTicker, setSelectedTicker] = React.useState(
    focusedTicker || activeTickers[0] || "BBCA"
  );
  const [period, setPeriod] = React.useState<"annual" | "quarterly">("annual");
  const [data, setData] = React.useState<FinancialsApiResponse | null>(null);
  const [loadedKey, setLoadedKey] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  const [query, setQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<
    SearchStockResultItem[]
  >([]);

  const requestKey = `${selectedTicker}:${period}:${refreshTick}`;
  const loading = loadedKey !== requestKey && !error;

  React.useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetchFinancialsApi(
          selectedTicker,
          period,
          controller.signal
        );
        if (cancelled) return;
        setData(res);
        setError(null);
        setLoadedKey(requestKey);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setError(
          err instanceof Error
            ? err.message
            : `Gagal memuat laporan keuangan ${selectedTicker}.`
        );
        setLoadedKey(requestKey);
      }
    };

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [selectedTicker, period, refreshTick, requestKey]);

  React.useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchStocksApi(q, "", 6, controller.signal);
        setSearchResults(res.items);
      } catch {
        setSearchResults([]);
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const visibleSearchResults = query.trim() ? searchResults : [];
  const quickTickers = Array.from(new Set([selectedTicker, ...activeTickers]));

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="luxury-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-elevated text-ink">
                <BarChart3 className="h-4 w-4" />
              </span>
              <h1 className="font-display text-xl font-bold tracking-tight text-ink">
                {t.financials.title}
              </h1>
              <span className="rounded-md border border-border-subtle bg-elevated px-2 py-0.5 font-mono text-xs font-bold text-ink">
                {selectedTicker}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-ink-secondary">
              {data?.companyName ? `${data.companyName} — ` : ""}
              {t.financials.subtitle}
            </p>
          </div>

          {/* Period Switcher + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5">
              {(
                [
                  { id: "annual", label: t.financials.annual },
                  { id: "quarterly", label: t.financials.quarterly },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setError(null);
                    setPeriod(opt.id);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                    period === opt.id
                      ? "bg-cta text-cta-fg"
                      : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setError(null);
                setRefreshTick((t) => t + 1);
              }}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-elevated disabled:opacity-60"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              />
              <span>{t.financials.reload}</span>
            </button>
          </div>
        </div>

        {/* Stock Pills + Any-BEI Search */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-ink-muted">
              {t.financials.activeIssuers}
            </span>
            {quickTickers.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setError(null);
                  setSelectedTicker(t);
                }}
                className={cn(
                  "rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition-colors",
                  t === selectedTicker
                    ? "border-ink bg-cta text-cta-fg"
                    : "border-border-subtle bg-canvas text-ink-secondary hover:border-border-strong hover:text-ink"
                )}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <div className="flex items-center gap-2 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 focus-within:border-ink">
              <Search className="h-3.5 w-3.5 text-ink-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.financials.searchPlaceholder}
                className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
              />
            </div>

            {visibleSearchResults.length > 0 && (
              <div className="absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-xl">
                {visibleSearchResults.map((item) => (
                  <button
                    key={item.ticker}
                    type="button"
                    onClick={() => {
                      setError(null);
                      setSelectedTicker(item.ticker);
                      setQuery("");
                      setSearchResults([]);
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-elevated"
                  >
                    <span className="font-mono font-bold text-ink">
                      {item.ticker}
                    </span>
                    <span className="truncate text-ink-secondary">
                      {item.name}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* FX Conversion Transparency Note */}
        {data && data.reportingCurrency !== "IDR" && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-info-border bg-info-soft/60 px-3.5 py-2.5 text-xs text-info">
            <Coins className="h-4 w-4 shrink-0" />
            <span>
              <strong>{finUi.fxNoticePrefix}</strong> {data.ticker}{" "}
              {finUi.fxNoticeMiddle}{" "}
              <strong className="font-mono">{data.reportingCurrency}</strong>.{" "}
              {finUi.fxNoticeRate}{" "}
              <strong className="font-mono">
                1 {data.reportingCurrency} = Rp{" "}
                {formatIdNumber(data.fxRateApplied, 0)}
              </strong>
              .
            </span>
          </div>
        )}
      </div>

      {/* Loading / Error / Charts + Statement Tables */}
      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="h-60 animate-pulse rounded-2xl border border-border-subtle bg-surface" />
            <div className="h-60 animate-pulse rounded-2xl border border-border-subtle bg-surface" />
          </div>
          <div className="h-64 animate-pulse rounded-2xl border border-border-subtle bg-surface" />
        </div>
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-negative-border bg-negative-soft/60 p-5 text-xs">
          <div className="flex items-center gap-2.5 text-negative">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setRefreshTick((t) => t + 1);
            }}
            className="rounded-lg bg-cta px-3 py-1.5 font-semibold text-cta-fg"
          >
            {ui.common.retry}
          </button>
        </div>
      ) : data ? (
        <div className="space-y-5">
          {/* Interactive SVG Financial Trend Charts */}
          <FinancialTrendCharts data={data} />

          <StatementTableCard
            title={t.financials.incomeTitle}
            subtitle={`${data.source} • Sync ${formatSyncTimestamp(data.syncedAt)}`}
            table={data.incomeStatement}
          />
          <StatementTableCard
            title={t.financials.balanceTitle}
            subtitle={`${data.ticker} (${data.displayCurrency})`}
            table={data.balanceSheet}
          />
          <StatementTableCard
            title={t.financials.cashFlowTitle}
            subtitle={`${data.ticker} (${data.displayCurrency})`}
            table={data.cashFlow}
          />
        </div>
      ) : null}
    </div>
  );
}
