"use client";

import * as React from "react";
import { BellRing, CheckCircle2, ShieldAlert, X } from "lucide-react";
import { usePriceAlertsStore } from "@/store/usePriceAlertsStore";
import { cn } from "@/lib/utils";

export function LiveToastContainer() {
  const toasts = usePriceAlertsStore((s) => s.toasts);
  const dismissToast = usePriceAlertsStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 md:bottom-5 print:hidden"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border bg-surface p-3.5 shadow-2xl",
            t.tone === "positive"
              ? "border-positive-border"
              : t.tone === "negative"
                ? "border-negative-border"
                : "border-info-border"
          )}
        >
          {t.tone === "positive" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
          ) : t.tone === "negative" ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-negative" />
          ) : (
            <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          )}
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-ink">{t.title}</div>
            <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">
              {t.detail}
            </p>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-ink-muted hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
