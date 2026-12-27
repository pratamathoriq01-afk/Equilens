"use client";

import * as React from "react";
import { Bell, BellRing, Plus, Trash2, X } from "lucide-react";
import { formatRupiah } from "@/data/stocksCatalog";
import { useT } from "@/lib/i18n";
import { snapToIdxTick } from "@/lib/idxMarketRules";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { usePriceAlertsStore } from "@/store/usePriceAlertsStore";
import { cn } from "@/lib/utils";

export function PriceAlertModal() {
  const ticker = usePriceAlertsStore((s) => s.alertModalTicker);
  if (!ticker) return null;
  return <PriceAlertModalInner key={ticker} ticker={ticker} />;
}

function PriceAlertModalInner({ ticker }: { ticker: string }) {
  const { ui } = useT();
  const alerts = usePriceAlertsStore((s) => s.alerts);
  const closeAlertModal = usePriceAlertsStore((s) => s.closeAlertModal);
  const addAlert = usePriceAlertsStore((s) => s.addAlert);
  const removeAlert = usePriceAlertsStore((s) => s.removeAlert);
  const toggleAlert = usePriceAlertsStore((s) => s.toggleAlert);

  const compareData = useMarketDataStore((s) => s.compareData);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);

  const stock = compareData?.stocks?.find((s) => s.ticker === ticker) ?? null;
  const livePrice = liveTicks[ticker]?.price ?? stock?.price ?? 0;

  const [condition, setCondition] = React.useState<"above" | "below">("above");
  const [targetPrice, setTargetPrice] = React.useState<string>(() =>
    livePrice > 0 ? String(snapToIdxTick(livePrice * 1.03)) : ""
  );
  const [note, setNote] = React.useState<string>("");

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAlertModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeAlertModal]);

  const tickerAlerts = alerts.filter((a) => a.ticker === ticker);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetPrice);
    if (!Number.isFinite(num) || num <= 0) return;
    addAlert({ ticker, condition, targetPrice: num, note });
    setNote("");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${ui.modals.priceAlertTitle} ${ticker}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={closeAlertModal}
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
      />

      <div className="luxury-panel relative w-full max-w-md overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-border-subtle bg-canvas/70 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-bold tracking-tight text-ink">
              {ui.modals.priceAlertTitle} — {ticker}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAlertModal}
            aria-label={ui.common.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-muted">{ui.journalExtra.livePrice}:</span>
              <span className="font-mono font-bold text-ink tabular-nums">
                {livePrice > 0 ? formatRupiah(livePrice) : "—"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCondition("above")}
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                  condition === "above"
                    ? "border-positive-border bg-positive-soft text-positive"
                    : "border-border-subtle bg-canvas text-ink-secondary"
                )}
              >
                {ui.modals.conditionAbove}
              </button>
              <button
                type="button"
                onClick={() => setCondition("below")}
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs font-semibold transition-colors",
                  condition === "below"
                    ? "border-negative-border bg-negative-soft text-negative"
                    : "border-border-subtle bg-canvas text-ink-secondary"
                )}
              >
                {ui.modals.conditionBelow}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={1}
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={ui.modals.targetPriceLabel}
                className="h-9 rounded-lg border border-border-subtle bg-canvas px-3 font-mono text-xs font-bold text-ink focus:border-accent focus:outline-none"
              />
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Note (Breakout R1)"
                className="h-9 rounded-lg border border-border-subtle bg-canvas px-3 text-xs text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-cta text-xs font-semibold text-cta-fg hover:bg-cta-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{ui.modals.createAlertBtn}</span>
            </button>
          </form>

          <div className="border-t border-border-subtle pt-3">
            <h3 className="mb-2 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              {ui.modals.activeAlertsList} ({tickerAlerts.length})
            </h3>
            {tickerAlerts.length === 0 ? (
              <p className="rounded-xl border border-border-subtle bg-canvas/70 p-4 text-center text-xs text-ink-muted">
                {ui.modals.noActiveAlerts}
              </p>
            ) : (
              <div className="max-h-48 space-y-2 overflow-y-auto">
                {tickerAlerts.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-canvas/70 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Bell
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            a.active ? "text-accent" : "text-ink-muted opacity-50"
                          )}
                        />
                        <span className="font-mono font-bold text-ink tabular-nums">
                          {a.condition === "above" ? "≥" : "≤"}{" "}
                          {formatRupiah(a.targetPrice)}
                        </span>
                        {a.triggeredAt && (
                          <span className="rounded bg-positive-soft px-1.5 py-0.5 font-mono text-[10px] text-positive">
                            {a.triggeredAt}
                          </span>
                        )}
                      </div>
                      {a.note && (
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                          {a.note}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleAlert(a.id)}
                        className="rounded border border-border-subtle bg-surface px-2 py-0.5 text-[10px] font-semibold text-ink-secondary hover:text-ink"
                      >
                        {a.active ? "ON" : "OFF"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAlert(a.id)}
                        aria-label={ui.common.delete}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-negative"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
