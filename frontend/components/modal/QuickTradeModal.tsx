"use client";

import * as React from "react";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  Minus,
  Plus,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { formatRupiah } from "@/data/stocksCatalog";
import { useT } from "@/lib/i18n";
import {
  SHARES_PER_LOT,
  calculateOrderBreakdown,
  getIdxTickSize,
  snapToIdxTick,
  stepIdxTick,
} from "@/lib/idxMarketRules";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import {
  resolveTriggerFromPct,
  usePaperTradingStore,
} from "@/store/usePaperTradingStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

const SL_PRESETS = [3, 5, 7, 10];
const TP_PRESETS = [5, 10, 15, 25];
const NOMINAL_PRESETS = [
  { label: "1 Jt", value: 1_000_000 },
  { label: "5 Jt", value: 5_000_000 },
  { label: "10 Jt", value: 10_000_000 },
  { label: "25 Jt", value: 25_000_000 },
];

export function QuickTradeModal() {
  const ticker = usePaperTradingStore((s) => s.quickTradeTicker);
  const initialSide = usePaperTradingStore((s) => s.quickTradeSide);
  if (!ticker) return null;
  return (
    <QuickTradeModalInner
      key={`${ticker}-${initialSide}`}
      ticker={ticker}
      initialSide={initialSide}
    />
  );
}

function QuickTradeModalInner({
  ticker,
  initialSide,
}: {
  ticker: string;
  initialSide: "BUY" | "SELL";
}) {
  const { t, ui } = useT();
  const closeQuickTrade = usePaperTradingStore((s) => s.closeQuickTrade);
  const cashBalance = usePaperTradingStore((s) => s.cashBalance);
  const feeEnabled = usePaperTradingStore((s) => s.feeEnabled);
  const positions = usePaperTradingStore((s) => s.positions);
  const submitSmartOrder = usePaperTradingStore((s) => s.submitSmartOrder);

  const compareData = useMarketDataStore((s) => s.compareData);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const stock = compareData?.stocks?.find((s) => s.ticker === ticker) ?? null;
  const heldPos = positions[ticker];
  const livePrice =
    liveTicks[ticker]?.price ?? stock?.price ?? heldPos?.lastPrice ?? 0;

  const [side, setSide] = React.useState<"BUY" | "SELL">(initialSide);
  const [orderMode, setOrderMode] = React.useState<"LIMIT" | "MARKET">("LIMIT");
  const [inputMode, setInputMode] = React.useState<"lot" | "nominal">("lot");

  const [lotStr, setLotStr] = React.useState<string>(
    initialSide === "SELL" && heldPos ? String(heldPos.lots) : "10"
  );
  const [nominalStr, setNominalStr] = React.useState<string>("5000000");
  const [limitPriceStr, setLimitPriceStr] = React.useState<string>(() =>
    String(snapToIdxTick(livePrice || 1000))
  );
  const [slPctStr, setSlPctStr] = React.useState<string>("5");
  const [tpPctStr, setTpPctStr] = React.useState<string>("10");
  const [feedback, setFeedback] = React.useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeQuickTrade();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeQuickTrade]);

  const parsedLimit = Math.max(1, Number(limitPriceStr) || livePrice || 1000);
  const execPrice = orderMode === "LIMIT" ? parsedLimit : livePrice;
  const costPerLotWithFee =
    Math.max(1, execPrice) * SHARES_PER_LOT * (feeEnabled && side === "BUY" ? 1.0015 : 1);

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

  const willQueue =
    orderMode === "LIMIT" &&
    livePrice > 0 &&
    ((side === "BUY" && parsedLimit < livePrice) ||
      (side === "SELL" && parsedLimit > livePrice));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitSmartOrder({
      ticker,
      companyName: stock?.name ?? heldPos?.companyName ?? ticker,
      side,
      orderMode,
      lots: effectiveLots,
      livePrice,
      limitPrice: parsedLimit,
      stopLossPct: slPctNum && slPctNum > 0 ? slPctNum : null,
      takeProfitPct: tpPctNum && tpPctNum > 0 ? tpPctNum : null,
    });
    setFeedback({ ok: res.ok, message: res.message });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick Demo Trade ${ticker}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={closeQuickTrade}
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
      />

      <form
        onSubmit={handleSubmit}
        className="luxury-panel relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border-subtle bg-canvas/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-bold text-ink">
              {ui.modals.quickTradeTitle} — {ticker}
            </h2>
            <span className="rounded bg-elevated px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
              {livePrice > 0 ? formatRupiah(livePrice) : "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={closeQuickTrade}
            aria-label={ui.common.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 p-5">
          {/* Buy / Sell Tabs */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setSide("BUY");
                setFeedback(null);
              }}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors",
                side === "BUY"
                  ? "border-positive bg-positive text-white"
                  : "border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
              )}
            >
              <ArrowUpCircle className="h-4 w-4" />
              <span>{t.demo.buy}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSide("SELL");
                setFeedback(null);
              }}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors",
                side === "SELL"
                  ? "border-negative bg-negative text-white"
                  : "border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
              )}
            >
              <ArrowDownCircle className="h-4 w-4" />
              <span>{t.demo.sell}</span>
            </button>
          </div>

          {/* Limit vs Market + Cash Info */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-border-subtle bg-canvas p-0.5">
              {(["LIMIT", "MARKET"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setOrderMode(m)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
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
            <span className="font-mono text-[11px] text-ink-muted tabular-nums">
              {side === "BUY"
                ? formatRupiah(cashBalance)
                : `${maxSellLots} ${ui.common.lots}`}
            </span>
          </div>

          {/* Limit Price Stepper + Queue Status Indicator */}
          {orderMode === "LIMIT" && (
            <div>
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>
                  {ui.paper.limitPriceLabel} (Rp {getIdxTickSize(parsedLimit)})
                </span>
                <button
                  type="button"
                  onClick={() => setLimitPriceStr(String(snapToIdxTick(livePrice)))}
                  className="font-mono font-semibold text-accent hover:underline"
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
                  value={limitPriceStr}
                  onChange={(e) =>
                    setLimitPriceStr(e.target.value.replace(/[^\d]/g, ""))
                  }
                  onBlur={() =>
                    setLimitPriceStr(String(snapToIdxTick(parsedLimit)))
                  }
                  className="h-9 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-center font-mono text-sm font-bold text-ink focus:border-ink focus:outline-none"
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
              <div
                className={cn(
                  "mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold",
                  willQueue
                    ? "bg-caution-soft text-caution"
                    : "bg-positive-soft text-positive"
                )}
              >
                <Clock className="h-3 w-3" />
                <span>
                  {willQueue ? ui.paper.queueOpenBadge : "MATCH"}
                </span>
              </div>
            </div>
          )}

          {/* Dual Input Mode: Lot <-> Nominal Rupiah */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <div className="inline-flex rounded-md border border-border-subtle bg-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => setInputMode("lot")}
                  className={cn(
                    "rounded px-2 py-0.5 font-semibold",
                    inputMode === "lot"
                      ? "bg-elevated text-ink shadow-xs"
                      : "text-ink-muted"
                  )}
                >
                  {ui.paper.inputByLot}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode("nominal")}
                  className={cn(
                    "rounded px-2 py-0.5 font-semibold",
                    inputMode === "nominal"
                      ? "bg-elevated text-ink shadow-xs"
                      : "text-ink-muted"
                  )}
                >
                  {ui.paper.inputByNominal}
                </button>
              </div>
              <span className="font-mono text-ink-muted">
                {ui.paper.maxBtn}: {side === "BUY" ? maxBuyLots : maxSellLots}{" "}
                {ui.common.lots}
              </span>
            </div>

            {inputMode === "lot" ? (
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
                    placeholder="Jumlah lot"
                    className="h-9 flex-1 rounded-lg border border-border-subtle bg-canvas px-3 text-center font-mono text-sm font-bold text-ink focus:border-ink focus:outline-none"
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
                        const maxL = side === "BUY" ? maxBuyLots : maxSellLots;
                        setLotStr(
                          String(Math.max(1, Math.floor((maxL * pct) / 100)))
                        );
                      }}
                      className="rounded-md border border-border-subtle bg-canvas py-1 font-mono text-[11px] font-semibold text-ink-secondary hover:text-ink"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <input
                  type="text"
                  inputMode="numeric"
                  value={nominalStr}
                  onChange={(e) =>
                    setNominalStr(e.target.value.replace(/[^\d]/g, ""))
                  }
                  placeholder="Nominal Rupiah (mis. 5000000)"
                  className="h-9 w-full rounded-lg border border-border-subtle bg-canvas px-3 font-mono text-sm font-bold text-ink focus:border-ink focus:outline-none"
                />
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {NOMINAL_PRESETS.map((np) => (
                    <button
                      key={np.value}
                      type="button"
                      onClick={() => setNominalStr(String(np.value))}
                      className="rounded-md border border-border-subtle bg-canvas py-1 font-mono text-[11px] font-semibold text-ink-secondary hover:text-ink"
                    >
                      {np.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1 font-mono text-[11px] text-info">
                  ≈ {effectiveLots} Lot ({(effectiveLots * 100).toLocaleString("id-ID")} lembar)
                </p>
              </>
            )}
          </div>

          {/* Percentage-Based Auto Stop-Loss & Take-Profit */}
          {side === "BUY" && (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-border-subtle bg-canvas p-2.5">
              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-negative">Auto SL (%)</span>
                  <span className="font-mono text-ink-muted">
                    {triggers.stopLoss ? formatRupiah(triggers.stopLoss) : "Off"}
                  </span>
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={slPctStr}
                  onChange={(e) => setSlPctStr(e.target.value)}
                  placeholder="0 = Off"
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
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-positive">Auto TP (%)</span>
                  <span className="font-mono text-ink-muted">
                    {triggers.takeProfit ? formatRupiah(triggers.takeProfit) : "Off"}
                  </span>
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="200"
                  value={tpPctStr}
                  onChange={(e) => setTpPctStr(e.target.value)}
                  placeholder="0 = Off"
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
              </div>
            </div>
          )}

          {/* Breakdown */}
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

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={effectiveLots <= 0}
              className={cn(
                "inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50",
                side === "BUY" ? "bg-positive" : "bg-negative"
              )}
            >
              <Sparkles className="h-4 w-4" />
              <span>
                {side === "BUY" ? ui.paper.submitBuy : ui.paper.submitSell} (
                {effectiveLots} {ui.common.lots})
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeQuickTrade();
                setActiveTab("demo");
              }}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink hover:bg-elevated"
            >
              {t.nav.demo}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
