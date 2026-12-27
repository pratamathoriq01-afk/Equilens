"use client";

import * as React from "react";
import { Clock, Globe2 } from "lucide-react";
import { useT, translateSession } from "@/lib/i18n";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import type { MarketPulseItem } from "@/types/fundamental";
import { cn } from "@/lib/utils";

function formatPulsePrice(item: MarketPulseItem): string {
  if (item.unit === "idr") {
    return `Rp ${Math.round(item.price).toLocaleString("id-ID")}`;
  }
  if (item.unit === "usd") {
    return `$${item.price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return item.price.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function MarketPulseBar() {
  const { t, ui } = useT();
  const marketPulse = useMarketDataStore((s) => s.marketPulse);
  const marketSession = useMarketDataStore((s) => s.marketSession);
  const streamConnected = useMarketDataStore((s) => s.streamConnected);

  const items = marketPulse?.items ?? [];
  const session = marketSession ?? marketPulse?.marketSession ?? null;

  return (
    <div
      aria-label="Global & IDX market pulse tape"
      className="border-b border-border-subtle bg-canvas/95 print:hidden"
    >
      <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-between gap-4 px-4 md:px-7">
        {/* Left: Minimal Institutional Session Indicator */}
        <div className="flex shrink-0 items-center gap-2.5 text-[11px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink-secondary whitespace-nowrap">
            <span
              aria-hidden="true"
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                session?.isOpen
                  ? "animate-pulse bg-positive"
                  : session?.status === "break" || session?.status === "pre_open"
                    ? "bg-caution"
                    : "bg-ink-muted/60"
              )}
            />
            <span>{session ? translateSession(session.status, t) : "IDX"}</span>
          </span>

          {session?.wibTime && (
            <span className="hidden items-center gap-1 font-mono text-[10px] text-ink-muted sm:inline-flex whitespace-nowrap">
              <Clock className="h-2.5 w-2.5 opacity-70" />
              <span>{session.wibTime}</span>
            </span>
          )}

          {streamConnected && (
            <span className="hidden font-mono text-[9px] font-semibold tracking-wider text-positive/85 uppercase md:inline">
              • SSE
            </span>
          )}
        </div>

        {/* Right: Quiet Monochrome-First Macro Ticker Tape */}
        <div className="no-scrollbar flex min-w-0 flex-1 items-center justify-end gap-5 overflow-x-auto">
          {items.length === 0 ? (
            <div className="flex items-center gap-1.5 text-[11px] text-ink-muted">
              <Globe2 className="h-3 w-3 animate-pulse opacity-70" />
              <span>{ui.common.loadingPulse}</span>
            </div>
          ) : (
            items.map((item) => {
              const isUp = item.changePercent >= 0;
              return (
                <div
                  key={item.id}
                  className="flex shrink-0 items-baseline gap-1.5 text-[11px] whitespace-nowrap"
                >
                  <span className="font-mono text-[10px] font-medium tracking-wide text-ink-muted uppercase">
                    {item.label}
                  </span>
                  <span className="font-sans font-semibold text-ink tabular-nums">
                    {formatPulsePrice(item)}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-[10px] font-semibold tabular-nums",
                      isUp ? "text-positive" : "text-negative"
                    )}
                  >
                    {isUp ? "+" : ""}
                    {item.changePercent.toFixed(2)}%
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
