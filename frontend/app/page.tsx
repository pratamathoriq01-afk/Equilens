"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Newspaper,
  RefreshCw,
  Table2,
} from "lucide-react";
import { StockStrip } from "@/components/desktop/StockStrip";
import { FundamentalMatrixDesktop } from "@/components/desktop/FundamentalMatrixDesktop";
import { MobileTickerAndTabs } from "@/components/mobile/MobileTickerAndTabs";
import { FundamentalMatrixMobile } from "@/components/mobile/FundamentalMatrixMobile";
import { InteractiveCharts } from "@/components/shared/InteractiveCharts";
import { DecisionPanel } from "@/components/shared/DecisionPanel";
import { MarketNewsFeed } from "@/components/shared/MarketNewsFeed";
import { OrderbookAndFlowPanel } from "@/components/shared/OrderbookAndFlowPanel";
import { PrintableReportSheet } from "@/components/reports/PrintableReportSheet";
import { ScreenerView } from "@/components/views/ScreenerView";
import { PaperTradingView } from "@/components/views/PaperTradingView";
import { WatchlistView } from "@/components/views/WatchlistView";
import { FinancialsView } from "@/components/views/FinancialsView";
import { JournalView } from "@/components/views/JournalView";
import { formatRupiah } from "@/data/stocksCatalog";
import { translateVerdict, useT } from "@/lib/i18n";
import { useStockStore } from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

type WorkbenchTab = "matrix" | "news" | "orderbook";

export default function HomePage() {
  const { t, ui } = useT();
  const activeTab = useWorkspaceStore((s) => s.activeTab);
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const mobileActiveTab = useStockStore((s) => s.mobileActiveTab);
  const setMobileActiveTab = useStockStore((s) => s.setMobileActiveTab);

  const compareData = useMarketDataStore((s) => s.compareData);
  const backendOnline = useMarketDataStore((s) => s.backendOnline);
  const compareError = useMarketDataStore((s) => s.compareError);
  const compareRefreshing = useMarketDataStore((s) => s.compareRefreshing);
  const loadCompare = useMarketDataStore((s) => s.loadCompare);
  const loadSourcesHealth = useMarketDataStore((s) => s.loadSourcesHealth);

  const [workbenchTab, setWorkbenchTab] =
    React.useState<WorkbenchTab>("matrix");

  const focusedProfile = compareData?.decisionProfiles?.[focusedTicker] ?? null;

  const showChartsOnMobile = mobileActiveTab === "charts";
  const showDecisionOnMobile = mobileActiveTab === "keputusan";
  const showMatrixOnMobile = mobileActiveTab === "komparasi";

  const handleRetryBackend = () => {
    void loadSourcesHealth();
    void loadCompare(activeTickers, true);
  };

  const focusedStock = compareData?.stocks?.find(
    (s) => s.ticker === focusedTicker
  );

  return (
    <>
      <PrintableReportSheet />
      <div className="space-y-6 print:hidden">
        {/* Honest Offline Banner — Zero Simulation Fallback */}
        {backendOnline === false && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-negative-border bg-negative-soft/70 px-4 py-3 text-xs print:hidden"
          >
            <div className="flex items-start gap-2.5 text-negative">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong className="font-semibold">
                  {ui.common.offlineTitle}
                </strong>{" "}
                <span className="text-ink-secondary">
                  {compareError ?? ui.common.offlineDesc}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleRetryBackend}
              disabled={compareRefreshing}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-cta px-3 text-xs font-semibold text-cta-fg transition-colors hover:bg-cta-hover disabled:opacity-60"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5",
                  compareRefreshing && "animate-spin"
                )}
              />
              <span>{ui.common.reconnect}</span>
            </button>
          </div>
        )}

        {/* Multi-View Navigation Router */}
        {activeTab === "screener" ? (
          <ScreenerView />
        ) : activeTab === "demo" ? (
          <PaperTradingView />
        ) : activeTab === "watchlist" ? (
          <WatchlistView />
        ) : activeTab === "keuangan" ? (
          <FinancialsView />
        ) : activeTab === "jurnal" ? (
          <JournalView />
        ) : (
          <>
            {/* ZONA 1 — Precision Ticker Dock */}
            <StockStrip />
            <MobileTickerAndTabs />

            {/* ZONA 2 — Hero Split Terminal (Left 68% Pro Chart | Right 32% Tabbed Executive Inspector) */}
            <section
              aria-label="Hero trading chart and executive inspector"
              className={cn(
                "grid-cols-1 items-stretch gap-5 lg:grid lg:grid-cols-12",
                showChartsOnMobile || showDecisionOnMobile
                  ? "grid"
                  : "hidden lg:grid"
              )}
            >
              <div
                className={cn(
                  "flex h-full flex-col gap-4 lg:col-span-8",
                  showChartsOnMobile ? "flex" : "hidden lg:flex"
                )}
              >
                <InteractiveCharts />

                {/* Mobile-only compact 1-row Live Decision Summary Strip */}
                {focusedProfile && (
                  <div className="luxury-panel flex items-center justify-between gap-3 rounded-xl p-3.5 lg:hidden">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink">
                          {focusedTicker}
                        </span>
                        <span
                          className={cn(
                            "truncate rounded border px-1.5 py-0.5 text-[10px] font-bold",
                            focusedProfile.verdictStatus ===
                              "AKUMULASI BERTAHAP"
                              ? "border-positive-border bg-positive-soft text-positive"
                              : focusedProfile.verdictStatus ===
                                  "TUNGGU KOREKSI"
                                ? "border-caution-border bg-caution-soft text-caution"
                                : "border-negative-border bg-negative-soft text-negative"
                          )}
                        >
                          {translateVerdict(focusedProfile.verdictStatus, t)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted tabular-nums">
                        {t.strip.scoreLabel} {focusedProfile.quantScore}/100 •{" "}
                        {formatRupiah(
                          focusedProfile.priceZones.fairValueTarget
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileActiveTab("keputusan")}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-cta px-3 py-2 text-xs font-semibold text-cta-fg whitespace-nowrap"
                    >
                      <span>{ui.inspector.fullReasons}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div
                className={cn(
                  "flex h-full flex-col lg:col-span-4",
                  showDecisionOnMobile ? "flex" : "hidden lg:flex"
                )}
              >
                <DecisionPanel />
              </div>
            </section>

            {/* ZONA 3 — Institutional Lower Segmented Workbench (Zero Vertical Overload!) */}
            <section aria-label={ui.workbench.subtitle} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
                <div
                  role="tablist"
                  className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-border-subtle bg-surface p-1"
                >
                  {(
                    [
                      {
                        id: "matrix",
                        label: ui.workbench.fundamentalMatrix,
                        Icon: Table2,
                      },
                      {
                        id: "news",
                        label: ui.workbench.marketNews,
                        Icon: Newspaper,
                      },
                      {
                        id: "orderbook",
                        label: ui.workbench.orderbookFlow,
                        Icon: Activity,
                      },
                    ] as const
                  ).map(({ id, label, Icon }) => {
                    const active = workbenchTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setWorkbenchTab(id)}
                        className={cn(
                          "inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs transition-all whitespace-nowrap",
                          active
                            ? "bg-elevated font-semibold text-ink shadow-xs"
                            : "font-medium text-ink-muted hover:text-ink"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-3.5 w-3.5",
                            active ? "text-accent" : "opacity-70"
                          )}
                        />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <span className="hidden font-mono text-[11px] text-ink-muted md:inline">
                  {focusedTicker} • {ui.workbench.subtitle}
                </span>
              </div>

              {workbenchTab === "matrix" && (
                <>
                  <FundamentalMatrixDesktop />
                  {showMatrixOnMobile && <FundamentalMatrixMobile />}
                  <div className="lg:hidden">
                    {!showMatrixOnMobile && <FundamentalMatrixMobile />}
                  </div>
                </>
              )}

              {workbenchTab === "news" && <MarketNewsFeed />}

              {workbenchTab === "orderbook" && (
                <OrderbookAndFlowPanel
                  ticker={focusedTicker}
                  livePrice={focusedStock?.price ?? 0}
                />
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
}
