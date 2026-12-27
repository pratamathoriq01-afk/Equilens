"use client";

import * as React from "react";
import { formatPercent, formatRupiah } from "@/data/stocksCatalog";
import {
  evaluateLiveComparisonMatrix,
  formatSyncTimestamp,
} from "@/lib/fundamentalEngine";
import { translateVerdict, useT } from "@/lib/i18n";
import { SHARES_PER_LOT } from "@/lib/idxMarketRules";
import { useAuthStore } from "@/store/useAuthStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { usePaperTradingStore } from "@/store/usePaperTradingStore";
import { useStockStore } from "@/store/useStockStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";

/**
 * Dedicated Clean A4 Institutional Report Sheet (visible ONLY on Print / Save as PDF).
 * Public & enterprise-ready — renders either:
 *   1. Virtual Portfolio Performance Report (when activeTab === "demo")
 *   2. Institutional Equity Research Fact Sheet & 30-Indicator Matrix (when on Compare / other tabs)
 */
export function PrintableReportSheet() {
  const { t, ui } = useT();
  const activeTab = useWorkspaceStore((s) => s.activeTab);
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const hiddenMetricIds = useStockStore((s) => s.hiddenMetricIds);

  const compareData = useMarketDataStore((s) => s.compareData);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);

  const displayName = useAuthStore((s) => s.displayName);
  const email = useAuthStore((s) => s.email);
  const traderAlias = useAuthStore((s) => s.traderAlias);

  const initialBalance = usePaperTradingStore((s) => s.initialBalance);
  const cashBalance = usePaperTradingStore((s) => s.cashBalance);
  const positions = usePaperTradingStore((s) => s.positions);
  const pendingOrders = usePaperTradingStore((s) => s.pendingOrders);
  const tradeHistory = usePaperTradingStore((s) => s.tradeHistory);

  const matrix = React.useMemo(
    () =>
      evaluateLiveComparisonMatrix(compareData, activeTickers, hiddenMetricIds),
    [compareData, activeTickers, hiddenMetricIds]
  );

  const [printStamp, setPrintStamp] = React.useState<string>("");

  React.useEffect(() => {
    const onBeforePrint = () => {
      setPrintStamp(
        new Date().toLocaleString("id-ID", {
          dateStyle: "long",
          timeStyle: "short",
        })
      );
    };
    window.addEventListener("beforeprint", onBeforePrint);
    return () => window.removeEventListener("beforeprint", onBeforePrint);
  }, []);

  const printedAt = printStamp || formatSyncTimestamp(compareData?.syncedAt);

  if (activeTab === "demo") {
    const posList = Object.values(positions);
    const reserved = pendingOrders.reduce((s, o) => s + o.reservedCash, 0);
    const marketVal = posList.reduce(
      (s, p) =>
        s +
        p.lots * SHARES_PER_LOT * (liveTicks[p.ticker]?.price ?? p.lastPrice),
      0
    );
    const totalEquity = Math.round(cashBalance + reserved + marketVal);
    const totalReturn = totalEquity - initialBalance;
    const totalReturnPct =
      initialBalance > 0 ? (totalReturn / initialBalance) * 100 : 0;
    const closed = tradeHistory.filter((tr) => tr.realizedPnl !== null);
    const realizedPnl = closed.reduce((s, tr) => s + (tr.realizedPnl ?? 0), 0);
    const wins = closed.filter((tr) => (tr.realizedPnl ?? 0) > 0).length;
    const winRate = closed.length > 0 ? (wins / closed.length) * 100 : 0;

    return (
      <article className="hidden space-y-5 bg-white text-slate-900 print:block">
        {/* Institutional Navy Masthead */}
        <div className="print-card flex items-center justify-between rounded-xl bg-slate-900 px-5 py-4 text-white">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="font-display text-lg font-bold tracking-tight">
                EquiLens
              </span>
              <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase">
                Portfolio Performance Report
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-300">
              <strong>{displayName || "EquiLens Demo Trader"}</strong>
              {email ? ` (${email})` : ""} • ID: {traderAlias}
            </p>
          </div>
          <div className="text-right font-mono text-[10px] text-slate-300">
            <div>
              {ui.report.generatedAt}: {printedAt}
            </div>
            <div>Indonesia Stock Exchange (IDX)</div>
          </div>
        </div>

        {/* Executive KPI Summary Strip */}
        <div className="print-card grid grid-cols-5 gap-2.5 text-xs">
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-500">Base</div>
            <div className="mt-0.5 font-mono text-xs font-bold text-slate-900">
              {formatRupiah(initialBalance)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-500">
              {t.demo.totalEquity}
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-slate-900">
              {formatRupiah(totalEquity)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-500">Return</div>
            <div
              className={`mt-0.5 font-mono text-xs font-bold ${
                totalReturn >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {formatPercent(totalReturnPct)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-500">
              {t.demo.realizedPnl}
            </div>
            <div
              className={`mt-0.5 font-mono text-xs font-bold ${
                realizedPnl >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {realizedPnl >= 0 ? "+" : ""}
              {formatRupiah(realizedPnl)}
            </div>
          </div>
          <div className="rounded-lg border border-slate-300 bg-slate-50 p-2.5">
            <div className="text-[10px] font-medium text-slate-500">
              {t.demo.winRate}
            </div>
            <div className="mt-0.5 font-mono text-xs font-bold text-slate-900">
              {winRate.toFixed(1)}% ({tradeHistory.length} tx)
            </div>
          </div>
        </div>

        {/* Active Positions */}
        <div>
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold tracking-wider text-slate-800 uppercase">
            1. {ui.report.positionsSection} ({posList.length})
          </h2>
          <table className="w-full border-collapse text-left text-[10.5px]">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="border border-slate-700 px-2.5 py-1.5">
                  {ui.common.ticker}
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-right">
                  {ui.common.lots}
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-right">
                  {ui.paper.avgPrice}
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-right">
                  {ui.paper.marketPrice}
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-right">
                  SL / TP
                </th>
                <th className="border border-slate-700 px-2.5 py-1.5 text-right">
                  {ui.paper.unrealizedPnl}
                </th>
              </tr>
            </thead>
            <tbody>
              {posList.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border border-slate-200 px-2.5 py-3 text-center text-slate-500"
                  >
                    {ui.paper.emptyPositions}
                  </td>
                </tr>
              ) : (
                posList.map((p, idx) => {
                  const px = liveTicks[p.ticker]?.price ?? p.lastPrice;
                  const pnl = Math.round((px - p.avgPrice) * p.lots * SHARES_PER_LOT);
                  return (
                    <tr
                      key={p.ticker}
                      className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                    >
                      <td className="border border-slate-200 px-2.5 py-1.5 font-mono font-bold">
                        {p.ticker}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-right font-mono">
                        {p.lots}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-right font-mono">
                        {formatRupiah(Math.round(p.avgPrice))}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-right font-mono">
                        {formatRupiah(Math.round(px))}
                      </td>
                      <td className="border border-slate-200 px-2.5 py-1.5 text-right font-mono text-[9.5px]">
                        {p.stopLoss ? formatRupiah(p.stopLoss) : "—"} /{" "}
                        {p.takeProfit ? formatRupiah(p.takeProfit) : "—"}
                      </td>
                      <td
                        className={`border border-slate-200 px-2.5 py-1.5 text-right font-mono font-bold ${
                          pnl >= 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {pnl >= 0 ? "+" : ""}
                        {formatRupiah(pnl)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Trade History Ledger */}
        <div>
          <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold tracking-wider text-slate-800 uppercase">
            2. {ui.report.historySection} ({tradeHistory.length})
          </h2>
          <table className="w-full border-collapse text-left text-[10px]">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="border border-slate-700 px-2 py-1.5">
                  {ui.common.time}
                </th>
                <th className="border border-slate-700 px-2 py-1.5">
                  {ui.common.ticker}
                </th>
                <th className="border border-slate-700 px-2 py-1.5">
                  {ui.common.status}
                </th>
                <th className="border border-slate-700 px-2 py-1.5 text-right">
                  {ui.common.lots} × {ui.common.price}
                </th>
                <th className="border border-slate-700 px-2 py-1.5 text-right">
                  {ui.paper.idxFeeLabel}
                </th>
                <th className="border border-slate-700 px-2 py-1.5 text-right">
                  {ui.paper.realizedLabel}
                </th>
                <th className="border border-slate-700 px-2 py-1.5">Note</th>
              </tr>
            </thead>
            <tbody>
              {tradeHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="border border-slate-200 px-2.5 py-3 text-center text-slate-500"
                  >
                    {ui.paper.emptyHistory}
                  </td>
                </tr>
              ) : (
                tradeHistory.map((tr, idx) => (
                  <tr
                    key={tr.id}
                    className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                  >
                    <td className="border border-slate-200 px-2 py-1 font-mono">
                      {tr.executedAt}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 font-mono font-bold">
                      {tr.ticker}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 font-mono">
                      {tr.side} ({tr.orderType})
                    </td>
                    <td className="border border-slate-200 px-2 py-1 text-right font-mono">
                      {tr.lots} × {formatRupiah(tr.price)}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 text-right font-mono">
                      {formatRupiah(tr.feeAmount)}
                    </td>
                    <td
                      className={`border border-slate-200 px-2 py-1 text-right font-mono font-bold ${
                        (tr.realizedPnl ?? 0) > 0
                          ? "text-emerald-700"
                          : (tr.realizedPnl ?? 0) < 0
                            ? "text-rose-700"
                            : "text-slate-600"
                      }`}
                    >
                      {tr.realizedPnl !== null
                        ? `${tr.realizedPnl >= 0 ? "+" : ""}${formatRupiah(tr.realizedPnl)}`
                        : "—"}
                    </td>
                    <td className="border border-slate-200 px-2 py-1 text-slate-600">
                      {tr.note || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-slate-300 pt-2 text-[9.5px] text-slate-500">
          EquiLens Enterprise — {ui.report.disclaimer}
        </div>
      </article>
    );
  }

  // Equity Research Fact Sheet (A4 Print Mode)
  const focusedStock = compareData?.stocks?.find(
    (s) => s.ticker === focusedTicker
  );
  const focusedProfile = compareData?.decisionProfiles?.[focusedTicker];

  return (
    <article className="hidden space-y-4 bg-white text-slate-900 print:block">
      {/* Institutional Navy Masthead */}
      <div className="print-card flex items-center justify-between rounded-xl bg-slate-900 px-5 py-4 text-white">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="font-display text-lg font-bold tracking-tight">
              EquiLens
            </span>
            <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase">
              Equity Research Fact Sheet
            </span>
          </div>
          <p className="mt-1 text-[11px] text-slate-300">
            <strong>{focusedTicker}</strong>{" "}
            {focusedStock ? `— ${focusedStock.name} (${focusedStock.sector})` : ""}{" "}
            | {activeTickers.join(" • ")}
          </p>
        </div>
        <div className="text-right font-mono text-[10px] text-slate-300">
          <div>
            {ui.report.generatedAt}: {printedAt}
          </div>
          <div>Sync: {formatSyncTimestamp(compareData?.syncedAt)}</div>
        </div>
      </div>

      {/* Executive Summary Card */}
      {focusedStock && focusedProfile && (
        <div className="print-card grid grid-cols-12 gap-4 rounded-xl border border-slate-300 bg-slate-50 p-4 text-xs">
          <div className="col-span-5 border-r border-slate-300 pr-4">
            <div className="text-[9.5px] font-bold tracking-wider text-slate-500 uppercase">
              {t.decision.modelSignal}
            </div>
            <div className="mt-1 text-base font-bold text-slate-900">
              {translateVerdict(focusedProfile.verdictStatus, t)}
            </div>
            <div className="mt-0.5 font-mono text-sm font-bold text-emerald-700">
              Quant Score: {focusedProfile.quantScore} / 100
            </div>
            <div className="mt-1 font-mono text-xs text-slate-700">
              {ui.journalExtra.livePrice}:{" "}
              <strong>{formatRupiah(focusedStock.price)}</strong> (
              {formatPercent(focusedStock.changePercent)})
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px]">
              {(focusedProfile.scoreBreakdown ?? []).map((p) => (
                <div
                  key={p.key}
                  className="rounded border border-slate-200 bg-white px-2 py-1"
                >
                  {p.title}:{" "}
                  <strong className="font-mono">
                    {p.score.toFixed(1)}/{p.maxScore}
                  </strong>
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-7 space-y-2.5">
            <div className="grid grid-cols-4 gap-2 text-[10.5px]">
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[9px] text-slate-500">
                  {t.decision.entryArea}
                </div>
                <div className="mt-0.5 font-mono font-bold text-slate-900">
                  {formatRupiah(focusedProfile.priceZones.entryLow)}–
                  {focusedProfile.priceZones.entryHigh.toLocaleString("id-ID")}
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[9px] text-slate-500">
                  {t.decision.fairValueTarget}
                </div>
                <div className="mt-0.5 font-mono font-bold text-emerald-700">
                  {formatRupiah(focusedProfile.priceZones.fairValueTarget)} (
                  {formatPercent(focusedProfile.priceZones.upsidePct)})
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[9px] text-slate-500">
                  {t.decision.cutLoss}
                </div>
                <div className="mt-0.5 font-mono font-bold text-rose-700">
                  {formatRupiah(focusedProfile.priceZones.cutLoss)}
                </div>
              </div>
              <div className="rounded border border-slate-200 bg-white p-2">
                <div className="text-[9px] text-slate-500">
                  {t.decision.riskReward}
                </div>
                <div className="mt-0.5 font-mono font-bold text-slate-900">
                  1 : {focusedProfile.priceZones.riskRewardRatio.toFixed(2)}
                </div>
              </div>
            </div>
            <ul className="list-disc space-y-1 pl-4 text-[10px] leading-relaxed text-slate-700">
              {focusedProfile.simpleNarrative.reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Clean Repeating-Header 30-Indicator Matrix */}
      <div>
        <h2 className="mb-2 border-b border-slate-300 pb-1 text-xs font-bold tracking-wider text-slate-800 uppercase">
          {ui.report.matrixSection} ({matrix.visibleMetrics})
        </h2>
        <table className="w-full border-collapse text-left text-[9.5px]">
          <thead>
            <tr className="bg-slate-800 text-white">
              <th className="border border-slate-700 px-2.5 py-1.5">
                {ui.matrixExtra.indicatorCol}
              </th>
              {matrix.columns.map((col) => (
                <th
                  key={col.id}
                  className="border border-slate-700 px-2.5 py-1.5 text-right font-mono"
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.categories.map((group) => (
              <React.Fragment key={group.category.id}>
                <tr className="bg-slate-200 font-bold text-slate-900">
                  <td
                    colSpan={matrix.columns.length + 1}
                    className="border border-slate-300 px-2.5 py-1"
                  >
                    {group.category.numberLabel}.{" "}
                    {t.matrix.categories[group.category.id]}
                  </td>
                </tr>
                {group.rows.map((row, rIdx) => (
                  <tr
                    key={row.metric.id}
                    className={rIdx % 2 === 0 ? "bg-white" : "bg-slate-50"}
                  >
                    <td className="border border-slate-200 px-2.5 py-1 text-slate-800">
                      {row.metric.label}
                    </td>
                    {matrix.columns.map((col) => {
                      const cell = row.cells[col.id];
                      return (
                        <td
                          key={col.id}
                          className={`border border-slate-200 px-2.5 py-1 text-right font-mono ${
                            cell?.isWinner
                              ? "font-bold text-emerald-700"
                              : cell?.isWarning
                                ? "font-semibold text-rose-700"
                                : "text-slate-800"
                          }`}
                        >
                          {cell?.formattedValue ?? "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-300 pt-2 text-[9px] text-slate-500">
        {ui.report.verifiedBadge} • {ui.report.disclaimer}
      </div>
    </article>
  );
}
