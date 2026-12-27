"use client";

import * as React from "react";
import {
  AlertTriangle,
  BookmarkPlus,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Loader2,
  NotebookPen,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { formatPercent, formatRupiah } from "@/data/stocksCatalog";
import { LiveMarketSummaryStrip } from "@/components/shared/LiveMarketSummaryStrip";
import { ScoreBreakdownModal } from "@/components/shared/ScoreBreakdownModal";
import {
  buildLocalizedDecisionReasons,
  localizeInvalidationRule,
  localizePillarTitle,
  localizeSectorName,
  translateVerdict,
  useT,
} from "@/lib/i18n";
import { usePaperTradingStore } from "@/store/usePaperTradingStore";
import { useStockStore } from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { DecisionProfileApi } from "@/types/fundamental";
import { cn } from "@/lib/utils";

type InspectorTab = "overview" | "plan" | "stats";

function createQuickJournalId(ticker: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${ticker}-${crypto.randomUUID()}`;
  }
  return `${ticker}-${Math.random().toString(36).slice(2, 10)}`;
}

const CAPITAL_PRESETS = [
  { label: "1M", value: 1_000_000 },
  { label: "5M", value: 5_000_000 },
  { label: "10M", value: 10_000_000 },
  { label: "50M", value: 50_000_000 },
];

function getVerdictStyles(status: DecisionProfileApi["verdictStatus"]): {
  badgeClass: string;
  dotClass: string;
  scoreClass: string;
  strokeColor: string;
} {
  if (status === "AKUMULASI BERTAHAP") {
    return {
      badgeClass: "border-positive-border bg-positive-soft text-positive",
      dotClass: "bg-positive",
      scoreClass: "text-positive",
      strokeColor: "var(--positive)",
    };
  }
  if (status === "TUNGGU KOREKSI") {
    return {
      badgeClass: "border-caution-border bg-caution-soft text-caution",
      dotClass: "bg-caution",
      scoreClass: "text-caution",
      strokeColor: "var(--caution)",
    };
  }
  return {
    badgeClass: "border-negative-border bg-negative-soft text-negative",
    dotClass: "bg-negative",
    scoreClass: "text-negative",
    strokeColor: "var(--negative)",
  };
}

function RadialScoreGauge({
  score,
  strokeColor,
  scoreClass,
}: {
  score: number;
  strokeColor: string;
  scoreClass: string;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="relative flex h-[78px] w-[78px] shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 78 78"
        className="h-full w-full -rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="39"
          cy="39"
          r={radius}
          fill="none"
          stroke="var(--border-subtle)"
          strokeWidth="5.5"
        />
        <circle
          cx="39"
          cy="39"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={cn(
            "font-sans text-[22px] font-bold leading-none tracking-tight tabular-nums",
            scoreClass
          )}
        >
          {score}
        </span>
        <span className="mt-0.5 font-mono text-[9px] text-ink-muted">/100</span>
      </div>
    </div>
  );
}

function ValuationRuler({
  cutLoss,
  entryLow,
  entryHigh,
  currentPrice,
  fairValueTarget,
  title,
}: {
  cutLoss: number;
  entryLow: number;
  entryHigh: number;
  currentPrice: number;
  fairValueTarget: number;
  title: string;
}) {
  const values = [
    cutLoss,
    entryLow,
    entryHigh,
    currentPrice,
    fairValueTarget,
  ].filter((v) => Number.isFinite(v) && v > 0);
  if (values.length < 2) return null;

  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max((rawMax - rawMin) * 0.08, rawMin * 0.02);
  const minVal = Math.max(0, rawMin - pad);
  const maxVal = rawMax + pad;
  const span = maxVal - minVal || 1;

  const toPct = (v: number) =>
    Math.max(3, Math.min(97, ((v - minVal) / span) * 100));

  const cutPct = toPct(cutLoss);
  const entryLeftPct = toPct(Math.min(entryLow, entryHigh));
  const entryRightPct = toPct(Math.max(entryLow, entryHigh));
  const nowPct = toPct(currentPrice);
  const targetPct = toPct(fairValueTarget);

  return (
    <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-medium text-ink-secondary">{title}</span>
        <span className="font-mono text-[10px] text-ink-muted tabular-nums">
          {formatRupiah(currentPrice)}
        </span>
      </div>

      <div className="relative h-5 w-full">
        <div className="absolute top-1/2 right-0 left-0 h-1 -translate-y-1/2 rounded-full bg-elevated" />
        <div
          className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-positive/30 ring-1 ring-positive/45"
          style={{
            left: `${entryLeftPct}%`,
            width: `${Math.max(4, entryRightPct - entryLeftPct)}%`,
          }}
        />
        <span
          className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-negative"
          style={{ left: `${cutPct}%` }}
          title={`Cut Loss: ${formatRupiah(cutLoss)}`}
        />
        <span
          className="absolute top-1/2 h-2.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-info"
          style={{ left: `${targetPct}%` }}
          title={`Target: ${formatRupiah(fairValueTarget)}`}
        />
        <span
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-accent shadow-xs"
          style={{ left: `${nowPct}%` }}
          title={`Live: ${formatRupiah(currentPrice)}`}
        />
      </div>

      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-muted tabular-nums">
        <span className="text-negative">CL {formatRupiah(cutLoss)}</span>
        <span className="text-positive">
          FV {formatRupiah(fairValueTarget)}
        </span>
      </div>
    </div>
  );
}

/**
 * EquiLens v6 Executive Inspector (3 Clean Tabs: Overview & XAI | Plan & Lot | Market Stats).
 * Eliminates the 1,000px vertical overload while preserving 100% of every quantitative tool.
 */
export function DecisionPanel() {
  const { t, ui, locale } = useT();
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const decisionMode = useStockStore((s) => s.decisionMode);
  const setDecisionMode = useStockStore((s) => s.setDecisionMode);
  const openQuickTrade = usePaperTradingStore((s) => s.openQuickTrade);

  const compareData = useMarketDataStore((s) => s.compareData);
  const compareLoading = useMarketDataStore((s) => s.compareLoading);
  const compareError = useMarketDataStore((s) => s.compareError);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);
  const addToWatchlist = useMarketDataStore((s) => s.addToWatchlist);
  const watchlistTickers = useMarketDataStore((s) => s.watchlistTickers);
  const addJournalEntry = useMarketDataStore((s) => s.addJournalEntry);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const [inspectorTab, setInspectorTab] =
    React.useState<InspectorTab>("overview");
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [isBreakdownOpen, setIsBreakdownOpen] = React.useState(false);
  const [capitalRp, setCapitalRp] = React.useState<number>(10_000_000);

  const stock = compareData?.stocks?.find((s) => s.ticker === focusedTicker);
  const profile = compareData?.decisionProfiles?.[focusedTicker];
  const liveTick = liveTicks[focusedTicker];
  const isInWatchlist = watchlistTickers.includes(focusedTicker);

  if (compareLoading && !profile) {
    return (
      <aside className="luxury-panel flex h-full min-h-[540px] flex-col items-center justify-center gap-2 rounded-2xl p-6 text-xs text-ink-muted">
        <Loader2 className="h-5 w-5 animate-spin text-accent" />
        <span>
          {ui.common.loading} ({focusedTicker})
        </span>
      </aside>
    );
  }

  if (!profile || !stock) {
    return (
      <aside className="luxury-panel flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border-negative-border/60 p-6 text-center">
        <AlertTriangle className="h-6 w-6 text-negative" />
        <p className="mt-2 text-sm font-semibold text-ink">
          {ui.inspector.noProfile}
        </p>
        <p className="mt-1 text-xs text-ink-secondary">
          {compareError ?? ui.common.offlineDesc}
        </p>
      </aside>
    );
  }

  const livePrice =
    liveTick && liveTick.price > 0 ? liveTick.price : stock.price;
  const styles = getVerdictStyles(profile.verdictStatus);
  const { priceZones, simpleNarrative, investorNarrative } = profile;
  const reasons =
    locale !== "id"
      ? buildLocalizedDecisionReasons(profile, focusedTicker, locale)
      : decisionMode === "simple"
        ? simpleNarrative.reasons
        : investorNarrative.reasons;

  const costPerLot = Math.max(100, livePrice * 100);
  const lotCount = Math.floor(capitalRp / costPerLot);
  const sharesCount = lotCount * 100;
  const deployedCapital = sharesCount * livePrice;
  const estCutLossRp =
    lotCount > 0
      ? Math.round(sharesCount * Math.min(0, priceZones.cutLoss - livePrice))
      : 0;
  const estTargetProfitRp =
    lotCount > 0
      ? Math.round(sharesCount * (priceZones.fairValueTarget - livePrice))
      : 0;

  const pillars = profile.scoreBreakdown ?? [];

  const handleQuickSaveJournal = () => {
    addJournalEntry({
      id: createQuickJournalId(focusedTicker),
      createdAt: new Date().toISOString(),
      ticker: stock.ticker,
      companyName: stock.name,
      sector: stock.sector,
      priceAtAnalysis: livePrice,
      quantScore: profile.quantScore,
      verdictStatus: profile.verdictStatus,
      entryLow: priceZones.entryLow,
      entryHigh: priceZones.entryHigh,
      fairValueTarget: priceZones.fairValueTarget,
      cutLoss: priceZones.cutLoss,
      riskRewardRatio: priceZones.riskRewardRatio,
      styleTag: "Value",
      note: reasons[0] ?? "",
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <>
      <aside
        aria-label={`${t.decision.title} ${focusedTicker}`}
        className="luxury-panel flex h-full flex-col justify-between rounded-2xl p-5"
      >
        <div>
          {/* Top Header */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[15px] font-bold tracking-[-0.02em] text-ink">
                {t.decision.title}
              </h2>
              <span className="rounded-md border border-border-subtle bg-elevated px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                {focusedTicker}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsBreakdownOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-canvas/80 px-2 py-1 text-[11px] font-semibold text-ink-secondary transition-colors hover:border-accent/60 hover:text-ink"
            >
              <BookOpenCheck className="h-3 w-3 text-accent" />
              <span>XAI</span>
            </button>
          </div>

          {/* 3-Tab Executive Inspector Switcher */}
          <div
            role="tablist"
            className="mt-3.5 grid grid-cols-3 rounded-xl border border-border-subtle bg-canvas/90 p-1 text-xs"
          >
            {(
              [
                { id: "overview", label: ui.inspector.tabOverview },
                { id: "plan", label: ui.inspector.tabPlan },
                { id: "stats", label: ui.inspector.tabStats },
              ] as const
            ).map((tab) => {
              const active = inspectorTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setInspectorTab(tab.id)}
                  className={cn(
                    "rounded-lg py-1.5 text-[11px] transition-all whitespace-nowrap",
                    active
                      ? "bg-surface font-semibold text-ink shadow-xs"
                      : "font-medium text-ink-muted hover:text-ink"
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1 — OVERVIEW & EXPLAINABLE SCORE */}
          {inspectorTab === "overview" && (
            <div className="mt-4 space-y-3.5">
              {/* Gauge + Verdict Card */}
              <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                      {t.decision.modelSignal} •{" "}
                      {localizeSectorName(stock.sector, locale)}
                    </span>
                    <span
                      className={cn(
                        "mt-1.5 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-bold tracking-tight",
                        styles.badgeClass
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("h-1.5 w-1.5 rounded-full", styles.dotClass)}
                      />
                      {translateVerdict(profile.verdictStatus, t)}
                    </span>

                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDecisionMode("simple")}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors",
                          decisionMode === "simple"
                            ? "bg-elevated text-ink"
                            : "text-ink-muted hover:text-ink"
                        )}
                      >
                        {t.decision.simpleMode}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDecisionMode("investor")}
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors",
                          decisionMode === "investor"
                            ? "bg-elevated text-ink"
                            : "text-ink-muted hover:text-ink"
                        )}
                      >
                        {t.decision.investorView}
                      </button>
                    </div>
                  </div>

                  <RadialScoreGauge
                    score={profile.quantScore}
                    strokeColor={styles.strokeColor}
                    scoreClass={styles.scoreClass}
                  />
                </div>

                {pillars.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-border-subtle pt-2.5">
                    {pillars.map((p) => {
                      const ratio = p.maxScore > 0 ? p.score / p.maxScore : 0;
                      const barTone =
                        ratio >= 0.72
                          ? "bg-positive"
                          : ratio >= 0.48
                            ? "bg-caution"
                            : "bg-negative";
                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setIsBreakdownOpen(true)}
                          className="rounded-lg border border-border-subtle/70 bg-surface/60 px-2 py-1.5 text-left transition-colors hover:border-border-strong"
                        >
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="truncate text-ink-secondary">
                              {localizePillarTitle(p.key, p.title, locale)}
                            </span>
                            <span className="ml-1 font-mono font-bold text-ink tabular-nums">
                              {Math.round(p.score)}/{p.maxScore}
                            </span>
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-elevated">
                            <div
                              className={cn("h-full rounded-full", barTone)}
                              style={{
                                width: `${Math.max(4, Math.min(100, ratio * 100))}%`,
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Valuation Position Ruler */}
              <ValuationRuler
                cutLoss={priceZones.cutLoss}
                entryLow={priceZones.entryLow}
                entryHigh={priceZones.entryHigh}
                currentPrice={livePrice}
                fairValueTarget={priceZones.fairValueTarget}
                title={ui.inspector.pricePositionMap}
              />

              {/* Concise 3 Evidence Points */}
              <ul className="space-y-1.5">
                {reasons.map((reason, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-border-subtle bg-canvas/50 px-3 py-2.5"
                  >
                    {profile.verdictStatus === "WASPADA / HINDARI" ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-negative" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-positive" />
                    )}
                    <p className="text-[11.5px] leading-relaxed text-ink-secondary">
                      {reason}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* TAB 2 — EXECUTION PLAN & INTERACTIVE LOT CALCULATOR */}
          {inspectorTab === "plan" && (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
                  <span className="text-[10px] font-medium text-ink-muted uppercase">
                    {t.decision.entryArea}
                  </span>
                  <span className="mt-1 block font-sans text-xs font-bold text-ink tabular-nums">
                    {formatRupiah(priceZones.entryLow)}–
                    {priceZones.entryHigh.toLocaleString("id-ID")}
                  </span>
                </div>

                <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
                  <span className="text-[10px] font-medium text-ink-muted uppercase">
                    {t.decision.fairValueTarget}
                  </span>
                  <span className="mt-1 block font-sans text-xs font-bold text-positive tabular-nums">
                    {formatRupiah(priceZones.fairValueTarget)}{" "}
                    <span className="font-mono text-[10px]">
                      ({formatPercent(priceZones.upsidePct)})
                    </span>
                  </span>
                </div>

                <div className="rounded-xl border border-negative-border/60 bg-negative-soft/40 p-3">
                  <span className="text-[10px] font-medium text-negative uppercase">
                    {t.decision.cutLoss}
                  </span>
                  <span className="mt-1 block font-sans text-xs font-bold text-negative tabular-nums">
                    &lt; {formatRupiah(priceZones.cutLoss)} (
                    {formatPercent(priceZones.riskPct)})
                  </span>
                </div>

                <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3">
                  <span className="text-[10px] font-medium text-ink-muted uppercase">
                    {t.decision.riskReward}
                  </span>
                  <span className="mt-1 block font-mono text-xs font-bold text-ink">
                    1 : {priceZones.riskRewardRatio.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Interactive IDX Capital & Lot Simulator */}
              <div className="rounded-xl border border-border-subtle bg-canvas/70 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                    <Calculator className="h-3.5 w-3.5 text-accent" />
                    {t.decision.calculatorTitle}
                  </span>
                  <span className="font-mono text-xs font-bold text-ink tabular-nums">
                    {formatRupiah(capitalRp)}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CAPITAL_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setCapitalRp(preset.value)}
                      className={cn(
                        "rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                        capitalRp === preset.value
                          ? "border-accent bg-accent-soft text-accent"
                          : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                      )}
                    >
                      Rp {preset.label}
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  aria-label={ui.inspector.capitalLabel}
                  min={1_000_000}
                  max={100_000_000}
                  step={1_000_000}
                  value={capitalRp}
                  onChange={(e) => setCapitalRp(Number(e.target.value))}
                  className="mt-2.5 h-1.5 w-full cursor-pointer accent-accent"
                />

                <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5">
                    <span className="block text-[10px] text-ink-muted">
                      {ui.inspector.estimatedLots}
                    </span>
                    <span className="font-sans font-bold text-ink tabular-nums">
                      {lotCount.toLocaleString("id-ID")} {ui.common.lots}
                    </span>
                    <span className="block font-mono text-[10px] text-ink-muted tabular-nums">
                      {formatRupiah(deployedCapital)}
                    </span>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5">
                    <span className="block text-[10px] text-ink-muted">
                      {ui.inspector.potentialUpside} / {ui.inspector.maxRisk}
                    </span>
                    <span className="block font-sans font-bold tabular-nums">
                      <span
                        className={
                          estTargetProfitRp >= 0
                            ? "text-positive"
                            : "text-negative"
                        }
                      >
                        {estTargetProfitRp >= 0 ? "+" : ""}
                        {formatRupiah(estTargetProfitRp)}
                      </span>
                    </span>
                    <span className="block font-mono text-[10px] text-negative tabular-nums">
                      {formatRupiah(estCutLossRp)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-caution-border/60 bg-caution-soft/45 p-3">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-caution" />
                <p className="text-[11px] leading-relaxed text-ink-secondary">
                  <strong className="font-semibold text-caution">
                    {t.decision.invalidation}
                  </strong>{" "}
                  {localizeInvalidationRule(
                    stock.ticker,
                    stock.accountingType,
                    priceZones.cutLoss,
                    profile.invalidationRule,
                    locale
                  )}
                </p>
              </div>
            </div>
          )}

          {/* TAB 3 — LIVE MARKET STATS & 3-SOURCE CONSENSUS */}
          {inspectorTab === "stats" && (
            <div className="mt-4">
              <LiveMarketSummaryStrip compact />
            </div>
          )}
        </div>

        {/* Clean Bottom Action Dock (1 Primary CTA + 2 Quiet Ghost Buttons) */}
        <div className="mt-4 space-y-2 border-t border-border-subtle pt-3.5 text-xs">
          <button
            type="button"
            onClick={() => openQuickTrade(focusedTicker, "BUY")}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-cta px-3 text-xs font-semibold text-cta-fg transition-colors hover:bg-cta-hover"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span>
              {t.decision.demoTradeBtn} ({focusedTicker})
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleQuickSaveJournal}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-canvas/60 px-2.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              <span>
                {savedNotice ? t.decision.saved : t.decision.saveJournal}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                addToWatchlist(focusedTicker);
                setActiveTab("watchlist");
              }}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border-subtle bg-canvas/60 px-2.5 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-positive" />
              <span>
                {isInWatchlist
                  ? t.decision.inWatchlist
                  : t.decision.addWatchlist}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-ink-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-positive" />
              <span>TV • YF • GF • IDX</span>
            </span>
            <span>{compareData?.syncedAt ?? "Live"}</span>
          </div>
        </div>
      </aside>

      <ScoreBreakdownModal
        open={isBreakdownOpen}
        onClose={() => setIsBreakdownOpen(false)}
        ticker={stock.ticker}
        companyName={stock.name}
        sector={stock.sector}
        profile={profile}
      />
    </>
  );
}
