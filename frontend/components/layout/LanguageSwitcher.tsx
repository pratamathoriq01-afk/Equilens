"use client";

import * as React from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LOCALES_LIST, LOCALE_META_MAP, useT } from "@/lib/i18n";
import { useLocaleStore } from "@/store/useLocaleStore";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useT();
  const setLocale = useLocaleStore((s) => s.setLocale);
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const activeMeta = LOCALE_META_MAP[locale];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={t.header.languageLabel}
        title={t.header.languageLabel}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface text-xs font-semibold text-ink transition-colors hover:bg-elevated",
          compact ? "px-2" : "px-2.5"
        )}
      >
        <Globe className="h-3.5 w-3.5 text-ink-secondary" />
        <span className="font-mono text-[11px]">{activeMeta.shortLabel}</span>
        <ChevronDown
          className={cn(
            "h-3 w-3 text-ink-muted transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t.header.languageLabel}
          className="absolute right-0 z-50 mt-1.5 w-56 overflow-hidden rounded-xl border border-border-subtle bg-surface p-1 shadow-2xl"
        >
          <div className="px-2.5 py-1.5 text-[10px] font-bold tracking-wider text-ink-muted uppercase">
            {t.header.languageLabel} (8)
          </div>
          {LOCALES_LIST.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setLocale(item.code);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors",
                  active
                    ? "bg-elevated font-semibold text-ink"
                    : "text-ink-secondary hover:bg-canvas hover:text-ink"
                )}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink">
                      {item.shortLabel}
                    </span>
                    <span className="truncate text-ink">{item.nativeName}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.dir === "rtl" && (
                    <span className="rounded bg-info-soft px-1 py-0.5 font-mono text-[9px] font-bold text-info">
                      RTL
                    </span>
                  )}
                  {active && <Check className="h-3.5 w-3.5 text-positive" />}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
