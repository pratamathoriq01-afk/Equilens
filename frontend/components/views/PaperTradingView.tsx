"use client";

import * as React from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  Cloud,
  FileSpreadsheet,
  Minus,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { formatPercent, formatRupiah } from "@/data/stocksCatalog";
import { OrderbookAndFlowPanel } from "@/components/shared/OrderbookAndFlowPanel";
import { searchStocksApi } from "@/lib/apiClient";
import { downloadFormattedExcel } from "@/lib/exportUtils";
import { useT } from "@/lib/i18n";
import {
  SHARES_PER_LOT,
  calculateOrderBreakdown,
  getIdxTickSize,
  snapToIdxTick,
  stepIdxTick,
} from "@/lib/idxMarketRules";
import { useAuthStore } from "@/store/useAuthStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import {
  resolveTriggerFromPct,
  usePaperTradingStore,
  type DemoEquityPoint,
} from "@/store/usePaperTradingStore";
import { useStockStore } from "@/store/useStockStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { SearchStockResultItem } from "@/types/fundamental";
import { cn } from "@/lib/utils";

const BALANCE_PRESETS = [
  { label: "Rp 10M", value: 10_000_000 },
  { label: "Rp 50M", value: 50_000_000 },
  { label: "Rp 100M", value: 100_000_000 },
  { label: "Rp 500M", value: 500_000_000 },
];

const NOMINAL_PRESETS = [
  { label: "1M", value: 1_000_000 },
  { label: "5M", value: 5_000_000 },
  { label: "10M", value: 10_000_000 },
  { label: "25M", value: 25_000_000 },
];

const SL_PRESETS = [3, 5, 7, 10];
const TP_PRESETS = [5, 10, 15, 25];

function EquityCurveChart({
  points,
  initialBalance,
  title,
  emptyLabel,
}: {
  points: DemoEquityPoint[];
  initialBalance: number;
  title: string;
  emptyLabel: string;
}) {
  if (points.length < 2) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-border-subtle bg-canvas/70 px-6 text-center text-xs text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  const width = 560;
  const height = 176;
  const padX = 12;
  const padY = 16;
  const values = points.map((p) => p.equity);
  const minVal = Math.min(initialBalance, ...values);
  const maxVal = Math.max(initialBalance, ...values);
  const span = Math.max(1, maxVal - minVal);

  const coords = points.map((pt, idx) => {
    const x = padX + (idx / (points.length - 1)) * (width - padX * 2);
    const y = padY + (1 - (pt.equity - minVal) / span) * (height - padY * 2);
    return { x, y };
  });

  const baseY =
    padY + (1 - (initialBalance - minVal) / span) * (height - padY * 2);
  const latest = values[values.length - 1];
  const isUp = latest >= initialBalance;
  const stroke = isUp ? "var(--positive)" : "var(--negative)";
  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
  const area = [
    `M ${coords[0].x.toFixed(1)} ${height - padY}`,
    ...coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`),
    `L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} Z`,
  ].join(" ");

  return (
    <div className="rounded-xl border border-border-subtle bg-canvas/70 p-4">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-ink">{title}</span>
        <span className="font-mono text-[11px] text-ink-muted tabular-nums">
          Base: {formatRupiah(initialBalance)}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id="demo-eq-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.26" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <line
          x1={padX}
          y1={baseY}
          x2={width - padX}
          y2={baseY}
          stroke="var(--border-strong)"
          strokeDasharray="4 4"
        />
        <path d={area} fill="url(#demo-eq-grad)" />
        <polyline
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={poly}
        />
      </svg>
    </div>
  );
}

/**
 * EquiLens v6 Institutional Brokerage Paper Trading Desk:
 *   - Unified Top Account Strip (5 KPI metrics + inline Cloud Sync + Reset + Export)
 *   - Balanced 12-Col Desk:
 *       Left 8 cols  -> 4-Tab Portfolio Blotter (Positions | Limit Queue | History | Equity Curve)
 *       Right 4 cols -> 2-Tab Execution Dock (Order Ticket | Orderbook & Tape)
 */
export function PaperTradingView() {
  const { t, ui } = useT();
  const user = useAuthStore((s) => s.user);
  const displayName = useAuthStore((s) => s.displayName);
  const traderAlias = useAuthStore((s) => s.traderAlias);
  const authNotice = useAuthStore((s) => s.authNotice);
  const authLoading = useAuthStore((s) => s.loading);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const clearAuthNotice = useAuthStore((s) => s.clearAuthNotice);

  const initialBalance = usePaperTradingStore((s) => s.initialBalance);
  const cashBalance = usePaperTradingStore((s) => s.cashBalance);
  const feeEnabled = usePaperTradingStore((s) => s.feeEnabled);
  const positions = usePaperTradingStore((s) => s.positions);
  const pendingOrders = usePaperTradingStore((s) => s.pendingOrders);
  const tradeHistory = usePaperTradingStore((s) => s.tradeHistory);
  const equityCurve = usePaperTradingStore((s) => s.equityCurve);

  const setFeeEnabled = usePaperTradingStore((s) => s.setFeeEnabled);
  const submitSmartOrder = usePaperTradingStore((s) => s.submitSmartOrder);
  const executeMarketOrder = usePaperTradingStore((s) => s.executeMarketOrder);
  const matchPendingOrderNow = usePaperTradingStore(
    (s) => s.matchPendingOrderNow
  );
  const cancelOrder = usePaperTradingStore((s) => s.cancelOrder);
  const updatePositionSlTp = usePaperTradingStore((s) => s.updatePositionSlTp);
  const resetAccount = usePaperTradingStore((s) => s.resetAccount);

  const compareData = useMarketDataStore((s) => s.compareData);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);
  const focusSingleStock = useStockStore((s) => s.focusSingleStock);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const [selectedTicker, setSelectedTicker] = React.useState(
    focusedTicker || "BBCA"
  );
  const [selectedName, setSelectedName] = React.useState("");
  const [selectedQuotedPrice, setSelectedQuotedPrice] =
    React.useState<number>(0);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<
    SearchStockResultItem[]
  >([]);

  const [side, setSide] = React.useState<"BUY" | "SELL">("BUY");
  const [orderMode, setOrderMode] = React.useState<"LIMIT" | "MARKET">("LIMIT");
  const [inputMode, setInputMode] = React.useState<"lot" | "nominal">("nominal");
  const [lotStr, setLotStr] = React.useState<string>("10");
  const [nominalStr, setNominalStr] = React.useState<string>("5000000");
  const [limitPriceStr, setLimitPriceStr] = React.useState<string>("");
  const [slPctStr, setSlPctStr] = React.useState<string>("5");
  const [tpPctStr, setTpPctStr] = React.useState<string>("10");
  const [note, setNote] = React.useState<string>("");
  const [feedback, setFeedback] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [blotterTab, setBlotterTab] = React.useState<
    "positions" | "orders" | "history" | "curve"
  >("positions");
  const [dockTab, setDockTab] = React.useState<"ticket" | "orderbook">(
    "ticket"
  );
  const [showResetBox, setShowResetBox] = React.useState(false);

  const compareStock = compareData?.stocks?.find(
    (s) => s.ticker === selectedTicker
  );
  const heldPos = positions[selectedTicker];
  const livePrice =
    liveTicks[selectedTicker]?.price ??
    compareStock?.price ??
    heldPos?.lastPrice ??
    selectedQuotedPrice ??
    0;

  React.useEffect(() => {
    const q = searchQuery.trim();
    if (!q) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchStocksApi(q, "", 6, controller.signal);
        setSearchResults(res.items);
      } catch {
        setSearchResults([]);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const visibleSearch = searchQuery.trim() ? searchResults : [];

  const positionList = Object.values(positions);
  const reservedCash = pendingOrders.reduce((s, o) => s + o.reservedCash, 0);
  const marketValue = positionList.reduce(
    (s, pos) =>
      s +
      pos.lots *
        SHARES_PER_LOT *
        (liveTicks[pos.ticker]?.price ?? pos.lastPrice),
    0
  );
  const costBasisTotal = positionList.reduce(
    (s, pos) => s + pos.lots * SHARES_PER_LOT * pos.avgPrice,
    0
  );
  const unrealizedPnl = Math.round(marketValue - costBasisTotal);
  const unrealizedPct =
    costBasisTotal > 0 ? (unrealizedPnl / costBasisTotal) * 100 : 0;

  const totalEquity = Math.round(cashBalance + reservedCash + marketValue);
  const totalReturn = totalEquity - initialBalance;
  const totalReturnPct =
    initialBalance > 0 ? (totalReturn / initialBalance) * 100 : 0;

  const closedTrades = tradeHistory.filter((tr) => tr.realizedPnl !== null);
  const realizedPnl = closedTrades.reduce(
    (s, tr) => s + (tr.realizedPnl ?? 0),
    0
  );
  const winningTrades = closedTrades.filter((tr) => (tr.realizedPnl ?? 0) > 0);
  const winRate =
    closedTrades.length > 0
      ? (winningTrades.length / closedTrades.length) * 100
      : 0;

  const parsedLimit =
    Number(limitPriceStr) > 0
      ? Number(limitPriceStr)
      : snapToIdxTick(livePrice || 1000);
  const execPrice = orderMode === "LIMIT" ? parsedLimit : livePrice;
  const costPerLotWithFee =
    Math.max(1, execPrice) *
    SHARES_PER_LOT *
    (feeEnabled && side === "BUY" ? 1.0015 : 1);

  const parsedNominal = Math.max(0, Number(nominalStr.replace(/\D/g, "")) || 0);
  const effectiveLots =
    inputMode === "nominal"
      ? Math.floor(parsedNominal / costPerLotWithFee)
      : Math.max(0, Math.floor(Number(lotStr) || 0));

  const breakdown = calculateOrderBreakdown(
    side,
    execPrice || 1,
    effectiveLots,
    feeEnabled
  );
  const maxBuyLots =
    execPrice > 0
      ? Math.floor(
          cashBalance / (execPrice * SHARES_PER_LOT * (feeEnabled ? 1.0015 : 1))
        )
      : 0;
  const maxSellLots = heldPos?.lots ?? 0;

  const slPctNum = slPctStr.trim() ? Number(slPctStr) : null;
  const tpPctNum = tpPctStr.trim() ? Number(tpPctStr) : null;
  const triggers = resolveTriggerFromPct(
    execPrice,
    slPctNum && slPctNum > 0 ? slPctNum : null,
    tpPctNum && tpPctNum > 0 ? tpPctNum : null
  );
  const estSlLossRp =
    triggers.stopLoss && effectiveLots > 0
      ? Math.round((triggers.stopLoss - execPrice) * effectiveLots * SHARES_PER_LOT)
      : 0;
  const estTpGainRp =
    triggers.takeProfit && effectiveLots > 0
      ? Math.round((triggers.takeProfit - execPrice) * effectiveLots * SHARES_PER_LOT)
      : 0;

  const willQueue =
    orderMode === "LIMIT" &&
    livePrice > 0 &&
    ((side === "BUY" && parsedLimit < livePrice) ||
      (side === "SELL" && parsedLimit > livePrice));

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const company =
      selectedName || compareStock?.name || heldPos?.companyName || selectedTicker;

    const res = submitSmartOrder({
      ticker: selectedTicker,
      companyName: company,
      side,
      orderMode,
      lots: effectiveLots,
      livePrice,
      limitPrice: parsedLimit,
      stopLossPct: slPctNum && slPctNum > 0 ? slPctNum : null,
      takeProfitPct: tpPctNum && tpPctNum > 0 ? tpPctNum : null,
      note,
    });
    setFeedback({ ok: res.ok, message: res.message });
    if (res.ok) {
      setNote("");
      if (res.status === "OPEN") setBlotterTab("orders");
      else if (res.status === "MATCHED") setBlotterTab("positions");
    }
  };

  const handleExportExcel = () => {
    downloadFormattedExcel({
      filename: `equilens-demo-portfolio-${new Date().toISOString().slice(0, 10)}.xls`,
      reportTitle: ui.report.demoTitle,
      subtitle: ui.report.verifiedBadge,
      metadata: [
        { label: "Account", value: displayName || "EquiLens Demo Trader" },
        { label: "Base", value: formatRupiah(initialBalance) },
        { label: t.demo.totalEquity, value: formatRupiah(totalEquity) },
        { label: "Return", value: formatPercent(totalReturnPct) },
        { label: t.demo.realizedPnl, value: formatRupiah(realizedPnl) },
        { label: t.demo.winRate, value: `${winRate.toFixed(1)}%` },
      ],
      sections: [
        {
          title: `${ui.report.positionsSection} (${positionList.length})`,
          columns: [
            { label: ui.common.ticker, align: "left", widthPx: 90 },
            { label: ui.common.issuer, align: "left", widthPx: 220 },
            { label: ui.common.lots, align: "right", widthPx: 70 },
            { label: ui.paper.avgPrice, align: "right", widthPx: 110 },
            { label: ui.paper.marketPrice, align: "right", widthPx: 110 },
            { label: "SL / TP", align: "center", widthPx: 140 },
            { label: ui.paper.unrealizedPnl, align: "right", widthPx: 130 },
          ],
          rows: positionList.map((pos) => {
            const live = liveTicks[pos.ticker]?.price ?? pos.lastPrice;
            const pnl = Math.round(
              (live - pos.avgPrice) * pos.lots * SHARES_PER_LOT
            );
            return {
              cells: [
                { value: pos.ticker, tone: "bold" },
                { value: pos.companyName },
                { value: pos.lots, align: "right" },
                { value: formatRupiah(Math.round(pos.avgPrice)), align: "right" },
                { value: formatRupiah(Math.round(live)), align: "right" },
                {
                  value: `${pos.stopLoss ? formatRupiah(pos.stopLoss) : "—"} / ${
                    pos.takeProfit ? formatRupiah(pos.takeProfit) : "—"
                  }`,
                  align: "center",
                },
                {
                  value: `${pnl >= 0 ? "+" : ""}${formatRupiah(pnl)}`,
                  tone: pnl >= 0 ? "positive" : "negative",
                  align: "right",
                },
              ],
            };
          }),
        },
        {
          title: `${ui.report.historySection} (${tradeHistory.length})`,
          columns: [
            { label: ui.common.time, align: "left", widthPx: 130 },
            { label: ui.common.ticker, align: "left", widthPx: 80 },
            { label: ui.common.status, align: "center", widthPx: 110 },
            { label: ui.common.lots, align: "right", widthPx: 65 },
            { label: ui.common.price, align: "right", widthPx: 105 },
            { label: ui.paper.idxFeeLabel, align: "right", widthPx: 95 },
            { label: ui.paper.netTotalLabel, align: "right", widthPx: 125 },
            { label: ui.paper.realizedLabel, align: "right", widthPx: 125 },
          ],
          rows: tradeHistory.map((tr) => ({
            cells: [
              { value: tr.executedAt },
              { value: tr.ticker, tone: "bold" },
              {
                value: `${tr.side} (${tr.orderType})`,
                tone: tr.side === "BUY" ? "positive" : "negative",
                align: "center",
              },
              { value: tr.lots, align: "right" },
              { value: formatRupiah(tr.price), align: "right" },
              { value: formatRupiah(tr.feeAmount), align: "right" },
              { value: formatRupiah(tr.netAmount), align: "right" },
              {
                value:
                  tr.realizedPnl !== null
                    ? `${tr.realizedPnl >= 0 ? "+" : ""}${formatRupiah(tr.realizedPnl)}`
                    : "—",
                tone:
                  (tr.realizedPnl ?? 0) > 0
                    ? "positive"
                    : (tr.realizedPnl ?? 0) < 0
                      ? "negative"
                      : "muted",
                align: "right",
              },
            ],
          })),
        },
      ],
    });
  };

  return (
    <div className="space-y-5">
      {/* Unified Top Account Equity Strip + Inline Cloud Sync */}
      <section className="luxury-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-strong bg-elevated text-accent">
              <Wallet className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                  {t.demo.title}
                </h1>
                {user ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-positive-border bg-positive-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-positive">
                    <Cloud className="h-3 w-3" />
                    <span>
                      {ui.paper.cloudSynced} • {traderAlias}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-elevated px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
                    <ShieldCheck className="h-3 w-3 text-accent" />
                    <span>{ui.auth.localMode}</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-ink-muted">{t.demo.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 print:hidden">
            {!user && (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void signInWithGoogle()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cta px-3 text-xs font-semibold text-cta-fg transition-colors hover:bg-cta-hover disabled:opacity-60"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>{ui.auth.signInGoogle}</span>
              </button>
            )}

            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 text-[11px] font-medium text-ink-secondary">
              <input
                type="checkbox"
                checked={feeEnabled}
                onChange={(e) => setFeeEnabled(e.target.checked)}
                className="accent-accent"
              />
              <span>
                {feeEnabled ? ui.paper.feeToggleOn : ui.paper.feeToggleOff}
              </span>
            </label>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={tradeHistory.length === 0 && positionList.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-border-strong disabled:opacity-45"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-positive" />
              <span>{ui.common.exportExcel}</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-border-strong"
            >
              <Printer className="h-3.5 w-3.5 text-info" />
              <span>{ui.common.printPdf}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowResetBox((v) => !v)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-canvas px-2.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.demo.resetBalance}</span>
            </button>
          </div>
        </div>

        {authNotice && (
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-caution-border bg-caution-soft/60 px-3 py-2 text-[11px] text-caution">
            <span>{authNotice}</span>
            <button
              type="button"
              onClick={clearAuthNotice}
              className="shrink-0 font-bold underline"
            >
              {ui.common.close}
            </button>
          </div>
        )}

        {showResetBox && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-caution-border/60 bg-caution-soft/40 p-3 text-xs print:hidden">
            <span className="font-semibold text-caution">
              {ui.paper.resetConfirm}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {BALANCE_PRESETS.map((bp) => (
                <button
                  key={bp.value}
                  type="button"
                  onClick={() => {
                    resetAccount(bp.value);
                    setShowResetBox(false);
                    setFeedback({ ok: true, message: `${t.demo.resetBalance}: ${bp.label}` });
                  }}
                  className="rounded-lg border border-border-strong bg-surface px-2.5 py-1 font-mono text-xs font-bold text-ink hover:bg-cta hover:text-cta-fg"
                >
                  {bp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 5 Crisp Institutional KPIs */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
            <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              {t.demo.totalEquity}
            </span>
            <div className="mt-1 font-sans text-lg font-bold text-ink tabular-nums">
              {formatRupiah(totalEquity)}
            </div>
            <span
              className={cn(
                "font-mono text-[11px] font-semibold tabular-nums",
                totalReturn >= 0 ? "text-positive" : "text-negative"
              )}
            >
              {totalReturn >= 0 ? "+" : ""}
              {formatRupiah(totalReturn)} ({formatPercent(totalReturnPct)})
            </span>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
            <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              {t.demo.cashAvailable}
            </span>
            <div className="mt-1 font-sans text-lg font-bold text-ink tabular-nums">
              {formatRupiah(cashBalance)}
            </div>
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {reservedCash > 0
                ? `${ui.paper.queueOpenBadge}: ${formatRupiah(reservedCash)}`
                : `Base ${formatRupiah(initialBalance)}`}
            </span>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
            <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              {t.demo.holdingsPnl}
            </span>
            <div className="mt-1 font-sans text-lg font-bold text-ink tabular-nums">
              {formatRupiah(Math.round(marketValue))}
            </div>
            <span
              className={cn(
                "font-mono text-[11px] font-semibold tabular-nums",
                unrealizedPnl >= 0 ? "text-positive" : "text-negative"
              )}
            >
              {unrealizedPnl >= 0 ? "+" : ""}
              {formatRupiah(unrealizedPnl)} ({formatPercent(unrealizedPct)})
            </span>
          </div>

          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
            <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              {t.demo.realizedPnl}
            </span>
            <div
              className={cn(
                "mt-1 font-sans text-lg font-bold tabular-nums",
                realizedPnl >= 0 ? "text-positive" : "text-negative"
              )}
            >
              {realizedPnl >= 0 ? "+" : ""}
              {formatRupiah(realizedPnl)}
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              {closedTrades.length} closed
            </span>
          </div>

          <div className="col-span-2 rounded-xl border border-border-subtle bg-canvas/70 p-3.5 lg:col-span-1">
            <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
              {t.demo.winRate}
            </span>
            <div className="mt-1 font-sans text-lg font-bold text-ink tabular-nums">
              {winRate.toFixed(1)}%
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              {tradeHistory.length} trades
            </span>
          </div>
        </div>
      </section>

      {/* Main 12-Col Brokerage Desk: Left 8-Col Blotter | Right 4-Col Execution Dock */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* LEFT (8 Cols): 4-Tab Portfolio Blotter */}
        <section className="luxury-panel overflow-hidden rounded-2xl lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas/60 px-4 py-3">
            <div
              role="tablist"
              className="inline-flex flex-wrap gap-1 rounded-xl border border-border-subtle bg-surface p-1 text-xs"
            >
              {(
                [
                  {
                    id: "positions",
                    label: `${ui.paper.blotterPositions} (${positionList.length})`,
                  },
                  {
                    id: "orders",
                    label: `${ui.paper.blotterQueue} (${pendingOrders.length})`,
                  },
                  {
                    id: "history",
                    label: `${ui.paper.blotterHistory} (${tradeHistory.length})`,
                  },
                  {
                    id: "curve",
                    label: ui.paper.blotterCurve,
                  },
                ] as const
              ).map((tabItem) => (
                <button
                  key={tabItem.id}
                  type="button"
                  role="tab"
                  aria-selected={blotterTab === tabItem.id}
                  onClick={() => setBlotterTab(tabItem.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-[11px] transition-all whitespace-nowrap",
                    blotterTab === tabItem.id
                      ? "bg-elevated font-semibold text-ink shadow-xs"
                      : "font-medium text-ink-muted hover:text-ink"
                  )}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>

            <span className="font-mono text-[11px] text-ink-muted">
              {selectedTicker} • {livePrice > 0 ? formatRupiah(livePrice) : "—"}
            </span>
          </div>

          {blotterTab === "curve" ? (
            <div className="p-4">
              <EquityCurveChart
                points={equityCurve}
                initialBalance={initialBalance}
                title={ui.paper.equityCurveTitle}
                emptyLabel={ui.paper.emptyCurve}
              />
            </div>
          ) : blotterTab === "positions" ? (
            positionList.length === 0 ? (
              <div className="p-12 text-center text-xs text-ink-muted">
                {ui.paper.emptyPositions}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border-subtle bg-canvas/40 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                      <th className="px-4 py-3">{ui.common.issuer}</th>
                      <th className="px-3 py-3 text-right">{ui.common.lots}</th>
                      <th className="px-3 py-3 text-right">{ui.paper.avgPrice}</th>
                      <th className="px-3 py-3 text-right">{ui.paper.marketPrice}</th>
                      <th className="px-3 py-3 text-right">{ui.paper.unrealizedPnl}</th>
                      <th className="px-3 py-3 text-center">SL / TP</th>
                      <th className="px-4 py-3 text-right print:hidden">
                        {ui.watchlistExtra.actionsCol}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    {positionList.map((pos) => {
                      const live = liveTicks[pos.ticker]?.price ?? pos.lastPrice;
                      const shares = pos.lots * SHARES_PER_LOT;
                      const pnl = Math.round((live - pos.avgPrice) * shares);
                      const pnlPct =
                        pos.avgPrice > 0
                          ? ((live - pos.avgPrice) / pos.avgPrice) * 100
                          : 0;
                      return (
                        <tr
                          key={pos.ticker}
                          className="transition-colors hover:bg-elevated/40"
                        >
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                focusSingleStock(pos.ticker);
                                setActiveTab("komparasi");
                              }}
                              className="font-mono text-sm font-bold text-ink hover:text-accent"
                            >
                              {pos.ticker}
                            </button>
                            <div className="max-w-[160px] truncate text-[11px] text-ink-muted">
                              {pos.companyName}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-ink tabular-nums">
                            {pos.lots}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-ink-secondary tabular-nums">
                            {formatRupiah(Math.round(pos.avgPrice))}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold text-ink tabular-nums">
                            {formatRupiah(Math.round(live))}
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-bold tabular-nums">
                            <div
                              className={
                                pnl >= 0 ? "text-positive" : "text-negative"
                              }
                            >
                              {pnl >= 0 ? "+" : ""}
                              {formatRupiah(pnl)}
                            </div>
                            <div className="text-[10px] opacity-80">
                              {formatPercent(pnlPct)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center font-mono text-[10px]">
                            <div className="text-negative">
                              SL:{" "}
                              {pos.stopLoss
                                ? `${formatRupiah(pos.stopLoss)}${pos.stopLossPct ? ` (-${pos.stopLossPct}%)` : ""}`
                                : "—"}
                            </div>
                            <div className="text-positive">
                              TP:{" "}
                              {pos.takeProfit
                                ? `${formatRupiah(pos.takeProfit)}${pos.takeProfitPct ? ` (+${pos.takeProfitPct}%)` : ""}`
                                : "—"}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap print:hidden">
                            <div className="inline-flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const nextSlPct = window.prompt(
                                    `${ui.paper.autoSlLabel} (${pos.ticker}):`,
                                    pos.stopLossPct ? String(pos.stopLossPct) : "5"
                                  );
                                  if (nextSlPct === null) return;
                                  const nextTpPct = window.prompt(
                                    `${ui.paper.autoTpLabel} (${pos.ticker}):`,
                                    pos.takeProfitPct ? String(pos.takeProfitPct) : "10"
                                  );
                                  if (nextTpPct === null) return;
                                  const slP = nextSlPct.trim()
                                    ? Number(nextSlPct)
                                    : null;
                                  const tpP = nextTpPct.trim()
                                    ? Number(nextTpPct)
                                    : null;
                                  const nextTrig = resolveTriggerFromPct(
                                    pos.avgPrice,
                                    slP,
                                    tpP
                                  );
                                  updatePositionSlTp(
                                    pos.ticker,
                                    nextTrig.stopLoss,
                                    nextTrig.takeProfit,
                                    slP,
                                    tpP
                                  );
                                }}
                                className="rounded-md border border-border-subtle bg-canvas px-2 py-1 text-[11px] font-semibold text-ink hover:border-border-strong"
                              >
                                SL/TP
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  const res = executeMarketOrder({
                                    ticker: pos.ticker,
                                    companyName: pos.companyName,
                                    side: "SELL",
                                    lots: pos.lots,
                                    livePrice: live,
                                    note: "Close 100%",
                                  });
                                  setFeedback(res);
                                }}
                                className="rounded-md bg-negative/90 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-negative"
                              >
                                {ui.paper.actionSell} 100%
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : blotterTab === "orders" ? (
            pendingOrders.length === 0 ? (
              <div className="p-12 text-center text-xs text-ink-muted">
                {ui.paper.emptyQueue}
              </div>
            ) : (
              <div className="divide-y divide-border-subtle">
                {pendingOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded px-2 py-0.5 font-mono text-[10px] font-bold",
                          ord.side === "BUY"
                            ? "bg-positive-soft text-positive"
                            : "bg-negative-soft text-negative"
                        )}
                      >
                        {ui.paper.queueOpenBadge} {ord.side}
                      </span>
                      <span className="font-mono font-bold text-ink">
                        {ord.ticker}
                      </span>
                      <span className="text-ink-secondary">
                        {ord.lots} {ui.common.lots} @ {formatRupiah(ord.limitPrice)}
                      </span>
                      {ord.stopLossPct && (
                        <span className="font-mono text-[10px] text-negative">
                          SL -{ord.stopLossPct}%
                        </span>
                      )}
                      {ord.takeProfitPct && (
                        <span className="font-mono text-[10px] text-positive">
                          TP +{ord.takeProfitPct}%
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const res = matchPendingOrderNow(ord.id);
                          setFeedback(res);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-elevated px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent"
                      >
                        <Play className="h-3 w-3 text-positive" />
                        <span>Match</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelOrder(ord.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-negative-border bg-negative-soft/60 px-2.5 py-1 text-[11px] font-semibold text-negative"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{ui.paper.cancelOrder}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : tradeHistory.length === 0 ? (
            <div className="p-12 text-center text-xs text-ink-muted">
              {ui.paper.emptyHistory}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-canvas/40 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                    <th className="px-4 py-3">{ui.common.time}</th>
                    <th className="px-3 py-3">{ui.common.ticker}</th>
                    <th className="px-3 py-3">{ui.common.status}</th>
                    <th className="px-3 py-3 text-right">
                      {ui.common.lots} × {ui.common.price}
                    </th>
                    <th className="px-3 py-3 text-right">{ui.paper.idxFeeLabel}</th>
                    <th className="px-4 py-3 text-right">{ui.paper.realizedLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {tradeHistory.map((tr) => (
                    <tr
                      key={tr.id}
                      className="transition-colors hover:bg-elevated/40"
                    >
                      <td className="px-4 py-2.5 font-mono text-[11px] text-ink-muted whitespace-nowrap">
                        {tr.executedAt}
                      </td>
                      <td className="px-3 py-2.5 font-mono font-bold text-ink">
                        {tr.ticker}
                      </td>
                      <td className="px-3 py-2.5">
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
                          • {tr.orderType}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-ink tabular-nums whitespace-nowrap">
                        {tr.lots} × {formatRupiah(tr.price)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-ink-muted tabular-nums">
                        {formatRupiah(tr.feeAmount)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold tabular-nums">
                        {tr.realizedPnl !== null ? (
                          <span
                            className={
                              tr.realizedPnl >= 0
                                ? "text-positive"
                                : "text-negative"
                            }
                          >
                            {tr.realizedPnl >= 0 ? "+" : ""}
                            {formatRupiah(tr.realizedPnl)} (
                            {formatPercent(tr.realizedPnlPct ?? 0)})
                          </span>
                        ) : (
                          <span className="text-ink-muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RIGHT (4 Cols): 2-Tab Execution Dock (Order Ticket | Orderbook & Tape) */}
        <aside className="luxury-panel rounded-2xl p-5 lg:col-span-4 print:hidden">
          <div className="mb-4 grid grid-cols-2 rounded-xl border border-border-subtle bg-canvas p-1 text-xs">
            <button
              type="button"
              onClick={() => setDockTab("ticket")}
              className={cn(
                "rounded-lg py-1.5 text-[11px] transition-all",
                dockTab === "ticket"
                  ? "bg-elevated font-semibold text-ink shadow-xs"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {ui.paper.dockOrderTicket}
            </button>
            <button
              type="button"
              onClick={() => setDockTab("orderbook")}
              className={cn(
                "rounded-lg py-1.5 text-[11px] transition-all",
                dockTab === "orderbook"
                  ? "bg-elevated font-semibold text-ink shadow-xs"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {ui.paper.dockOrderbook}
            </button>
          </div>

          {dockTab === "orderbook" ? (
            <OrderbookAndFlowPanel
              embedded
              ticker={selectedTicker}
              livePrice={livePrice}
              onSelectPrice={(price) => {
                setOrderMode("LIMIT");
                setLimitPriceStr(String(snapToIdxTick(price)));
                setDockTab("ticket");
              }}
            />
          ) : (
            <form onSubmit={handleSubmitOrder} className="space-y-3.5">
              {/* Ticker Search */}
              <div className="relative">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2 focus-within:border-accent">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Search className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`${selectedTicker} — ${ui.paper.selectTickerPrompt}...`}
                      className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-ink tabular-nums">
                    {livePrice > 0 ? formatRupiah(livePrice) : "—"}
                  </span>
                </div>

                {visibleSearch.length > 0 && (
                  <div className="luxury-panel absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-xl">
                    {visibleSearch.map((item) => (
                      <button
                        key={item.ticker}
                        type="button"
                        onClick={() => {
                          setSelectedTicker(item.ticker);
                          setSelectedName(item.name);
                          setSelectedQuotedPrice(item.price ?? 0);
                          setLimitPriceStr(
                            String(snapToIdxTick(item.price ?? 1000))
                          );
                          setSearchQuery("");
                          setSearchResults([]);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-elevated"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-ink">
                            {item.ticker}
                          </span>
                          <span className="ml-2 truncate text-ink-muted">
                            {item.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono font-semibold text-ink tabular-nums">
                          {item.price ? formatRupiah(item.price) : "—"}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Buy / Sell */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSide("BUY")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors",
                    side === "BUY"
                      ? "border-positive bg-positive text-white"
                      : "border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
                  )}
                >
                  <ArrowUpCircle className="h-3.5 w-3.5" />
                  <span>{t.demo.buy}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSide("SELL")}
                  className={cn(
                    "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors",
                    side === "SELL"
                      ? "border-negative bg-negative text-white"
                      : "border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
                  )}
                >
                  <ArrowDownCircle className="h-3.5 w-3.5" />
                  <span>{t.demo.sell}</span>
                </button>
              </div>

              {/* Limit vs Market */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-border-subtle bg-canvas p-1 text-[11px]">
                {(["LIMIT", "MARKET"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setOrderMode(m)}
                    className={cn(
                      "rounded-lg py-1.5 font-semibold transition-colors",
                      orderMode === m
                        ? "bg-elevated text-ink shadow-xs"
                        : "text-ink-muted hover:text-ink"
                    )}
                  >
                    {m === "LIMIT"
                      ? ui.paper.orderModeLimit
                      : ui.paper.orderModeMarket}
                  </button>
                ))}
              </div>

              {/* Limit Price */}
              {orderMode === "LIMIT" && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <span>
                      {ui.paper.limitPriceLabel} (Rp {getIdxTickSize(parsedLimit)})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setLimitPriceStr(String(snapToIdxTick(livePrice)))
                      }
                      className="font-mono text-[10px] font-semibold text-accent hover:underline"
                    >
                      {formatRupiah(livePrice)}
                    </button>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setLimitPriceStr(String(stepIdxTick(parsedLimit, -1)))
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-elevated"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={limitPriceStr || String(parsedLimit)}
                      onChange={(e) =>
                        setLimitPriceStr(e.target.value.replace(/[^\d]/g, ""))
                      }
                      onBlur={() =>
                        setLimitPriceStr(String(snapToIdxTick(parsedLimit)))
                      }
                      className="h-9 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-center font-mono text-sm font-bold text-ink focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setLimitPriceStr(String(stepIdxTick(parsedLimit, 1)))
                      }
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-elevated"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {willQueue && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-caution-soft px-2 py-0.5 text-[10px] font-medium text-caution">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span>{ui.paper.queueOpenBadge}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Dual Nominal Rp <-> Lot */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px]">
                  <div className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5">
                    <button
                      type="button"
                      onClick={() => setInputMode("nominal")}
                      className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-semibold",
                        inputMode === "nominal"
                          ? "bg-elevated text-ink"
                          : "text-ink-muted"
                      )}
                    >
                      {ui.paper.inputByNominal}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInputMode("lot")}
                      className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-semibold",
                        inputMode === "lot"
                          ? "bg-elevated text-ink"
                          : "text-ink-muted"
                      )}
                    >
                      {ui.paper.inputByLot}
                    </button>
                  </div>
                  <span className="font-mono text-[10px] text-ink-muted">
                    {ui.paper.maxBtn}: {side === "BUY" ? maxBuyLots : maxSellLots}{" "}
                    {ui.common.lots}
                  </span>
                </div>

                {inputMode === "nominal" ? (
                  <>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={nominalStr}
                      onChange={(e) =>
                        setNominalStr(e.target.value.replace(/[^\d]/g, ""))
                      }
                      placeholder={ui.paper.nominalLabel}
                      className="h-9 w-full rounded-lg border border-border-subtle bg-canvas px-3 font-mono text-sm font-bold text-ink focus:border-accent focus:outline-none"
                    />
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {NOMINAL_PRESETS.map((np) => (
                        <button
                          key={np.value}
                          type="button"
                          onClick={() => setNominalStr(String(np.value))}
                          className="rounded-md border border-border-subtle bg-canvas py-1 font-mono text-[10px] font-semibold text-ink-secondary hover:border-border-strong hover:text-ink"
                        >
                          {np.label}
                        </button>
                      ))}
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-accent">
                      = <strong>{effectiveLots} {ui.common.lots}</strong> (
                      {(effectiveLots * 100).toLocaleString("id-ID")}{" "}
                      {ui.common.shares})
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setLotStr(String(Math.max(1, effectiveLots - 1)))
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-elevated"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={lotStr}
                        onChange={(e) =>
                          setLotStr(e.target.value.replace(/[^\d]/g, ""))
                        }
                        placeholder={ui.paper.lotLabel}
                        className="h-9 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-center font-mono text-sm font-bold text-ink focus:border-accent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setLotStr(String(effectiveLots + 1))}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink hover:bg-elevated"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                      {[25, 50, 75, 100].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            const maxL =
                              side === "BUY" ? maxBuyLots : maxSellLots;
                            setLotStr(
                              String(
                                Math.max(1, Math.floor((maxL * pct) / 100))
                              )
                            );
                          }}
                          className="rounded-md border border-border-subtle bg-canvas py-1 font-mono text-[10px] font-semibold text-ink-secondary hover:border-border-strong hover:text-ink"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Percentage Auto SL / TP */}
              {side === "BUY" && (
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-border-subtle bg-canvas/70 p-2.5">
                  <div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-negative">SL (%)</span>
                      <span className="font-mono text-ink-muted">
                        {triggers.stopLoss
                          ? formatRupiah(triggers.stopLoss)
                          : "Off"}
                      </span>
                    </div>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="50"
                      value={slPctStr}
                      onChange={(e) => setSlPctStr(e.target.value)}
                      className="mt-1 h-7 w-full rounded-md border border-border-subtle bg-surface px-2 font-mono text-xs text-ink"
                    />
                    <div className="mt-1 flex gap-1">
                      {SL_PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setSlPctStr(String(p))}
                          className={cn(
                            "flex-1 rounded py-0.5 font-mono text-[9px] font-bold",
                            Number(slPctStr) === p
                              ? "bg-negative text-white"
                              : "bg-elevated text-ink-secondary"
                          )}
                        >
                          -{p}%
                        </button>
                      ))}
                    </div>
                    {estSlLossRp < 0 && (
                      <p className="mt-1 font-mono text-[9px] text-negative">
                        {formatRupiah(estSlLossRp)}
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-positive">TP (%)</span>
                      <span className="font-mono text-ink-muted">
                        {triggers.takeProfit
                          ? formatRupiah(triggers.takeProfit)
                          : "Off"}
                      </span>
                    </div>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="200"
                      value={tpPctStr}
                      onChange={(e) => setTpPctStr(e.target.value)}
                      className="mt-1 h-7 w-full rounded-md border border-border-subtle bg-surface px-2 font-mono text-xs text-ink"
                    />
                    <div className="mt-1 flex gap-1">
                      {TP_PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setTpPctStr(String(p))}
                          className={cn(
                            "flex-1 rounded py-0.5 font-mono text-[9px] font-bold",
                            Number(tpPctStr) === p
                              ? "bg-positive text-white"
                              : "bg-elevated text-ink-secondary"
                          )}
                        >
                          +{p}%
                        </button>
                      ))}
                    </div>
                    {estTpGainRp > 0 && (
                      <p className="mt-1 font-mono text-[9px] text-positive">
                        +{formatRupiah(estTpGainRp)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Summary */}
              <div className="space-y-1 rounded-xl border border-border-subtle bg-canvas/70 p-3 text-xs">
                <div className="flex justify-between text-ink-muted">
                  <span>{ui.paper.estimatedTotal}</span>
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {formatRupiah(breakdown.grossAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>
                    {ui.paper.idxFeeLabel} ({(breakdown.feeRate * 100).toFixed(2)}%)
                  </span>
                  <span className="font-mono text-ink-secondary tabular-nums">
                    {formatRupiah(breakdown.feeAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border-subtle pt-1.5 font-bold text-ink">
                  <span>{ui.paper.netTotalLabel}</span>
                  <span className="font-mono tabular-nums">
                    {formatRupiah(breakdown.netAmount)}
                  </span>
                </div>
              </div>

              {feedback && (
                <div
                  className={cn(
                    "rounded-xl border px-3 py-2 text-xs font-medium",
                    feedback.ok
                      ? "border-positive-border bg-positive-soft text-positive"
                      : "border-negative-border bg-negative-soft text-negative"
                  )}
                >
                  {feedback.message}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  effectiveLots <= 0 ||
                  (livePrice <= 0 && orderMode === "MARKET")
                }
                className={cn(
                  "inline-flex h-10 w-full items-center justify-center rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50",
                  side === "BUY" ? "bg-positive" : "bg-negative"
                )}
              >
                {side === "BUY" ? ui.paper.submitBuy : ui.paper.submitSell} •{" "}
                {selectedTicker} ({effectiveLots} {ui.common.lots})
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
