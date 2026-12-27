"use client";

import * as React from "react";
import { ShieldCheck } from "lucide-react";
import { TopHeader } from "@/components/layout/TopHeader";
import { MarketPulseBar } from "@/components/layout/MarketPulseBar";
import { HamburgerDrawer } from "@/components/layout/HamburgerDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { SmartStockModal } from "@/components/modal/SmartStockModal";
import { QuickTradeModal } from "@/components/modal/QuickTradeModal";
import { PriceAlertModal } from "@/components/shared/PriceAlertModal";
import { LiveToastContainer } from "@/components/shared/LiveToastContainer";
import { UrlStockSync } from "@/components/sync/UrlStockSync";
import { useT } from "@/lib/i18n";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useT();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink transition-colors">
      <UrlStockSync />
      <TopHeader />
      <MarketPulseBar />
      <HamburgerDrawer />
      <SmartStockModal />
      <QuickTradeModal />
      <PriceAlertModal />
      <LiveToastContainer />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-24 md:px-7 md:pt-6 md:pb-12">
        {children}
      </main>
      <footer className="web-footer border-t border-border-subtle bg-surface/50 pb-20 text-xs text-ink-muted md:pb-0 print:hidden">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-2.5 px-4 py-4 md:flex-row md:items-center md:px-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display text-xs font-bold tracking-tight text-ink">
              EquiLens Enterprise
            </span>
            <span className="font-mono text-[10px] text-ink-muted">
              {t.footer.tagline}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-elevated/60 px-2 py-0.5 font-mono text-[10px] font-medium text-ink-secondary">
              <ShieldCheck className="h-3 w-3 text-positive" />
              <span>TV • YF • GF • IDX</span>
            </span>
          </div>
          <p className="text-[11px] text-ink-muted">{t.footer.disclaimer}</p>
        </div>
      </footer>
      <MobileBottomNav />
    </div>
  );
}
