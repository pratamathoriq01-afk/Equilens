"use client";

import * as React from "react";
import {
  Check,
  Eye,
  EyeOff,
  Layers,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  INDICATOR_MAP,
  INDICATOR_REGISTRY,
  INDICATOR_TEMPLATES,
  formatIndicatorChipLabel,
} from "@/lib/indicators/registry";
import type {
  ActiveIndicatorInstance,
  IndicatorCategory,
} from "@/lib/indicators/types";
import {
  MAX_PANE_INDICATORS,
  useChartIndicatorsStore,
} from "@/store/useChartIndicatorsStore";
import { cn } from "@/lib/utils";

interface IndicatorLibraryModalProps {
  open: boolean;
  onClose: () => void;
  initialEditInstanceId?: string | null;
  lang?: string;
}

type SidebarTab =
  | "all"
  | "favorites"
  | "active"
  | "templates"
  | IndicatorCategory;

const COLOR_SWATCHES = [
  "#F59E0B",
  "#3B82F6",
  "#10B981",
  "#F43F5E",
  "#A78BFA",
  "#38BDF8",
  "#EC4899",
  "#14B8A6",
  "#94A3B8",
];

const CATEGORY_LABELS: Record<
  IndicatorCategory,
  { id: string; en: string }
> = {
  moving_averages: { id: "Moving Averages & Trend", en: "Moving Averages & Trend" },
  channels_sr: { id: "Channels, Bands & S/R", en: "Channels, Bands & S/R" },
  momentum: { id: "Momentum & Oscillators", en: "Momentum & Oscillators" },
  trend_strength: { id: "Trend Strength", en: "Trend Strength" },
  volatility: { id: "Volatility", en: "Volatility" },
  volume: { id: "Volume & Money Flow", en: "Volume & Money Flow" },
};

export function IndicatorLibraryModal({
  open,
  onClose,
  initialEditInstanceId = null,
  lang = "id",
}: IndicatorLibraryModalProps) {
  const isEn = lang !== "id" && lang !== "ms";

  const activeIndicators = useChartIndicatorsStore((s) => s.activeIndicators);
  const favoriteIds = useChartIndicatorsStore((s) => s.favoriteIds);
  const addIndicator = useChartIndicatorsStore((s) => s.addIndicator);
  const removeIndicator = useChartIndicatorsStore((s) => s.removeIndicator);
  const toggleVisibility = useChartIndicatorsStore((s) => s.toggleVisibility);
  const updateParams = useChartIndicatorsStore((s) => s.updateParams);
  const toggleFavorite = useChartIndicatorsStore((s) => s.toggleFavorite);
  const applyTemplate = useChartIndicatorsStore((s) => s.applyTemplate);
  const clearAllIndicators = useChartIndicatorsStore((s) => s.clearAllIndicators);
  const resetDefaultIndicators = useChartIndicatorsStore(
    (s) => s.resetDefaultIndicators
  );

  const [query, setQuery] = React.useState("");
  const [tab, setTab] = React.useState<SidebarTab>(
    initialEditInstanceId ? "active" : "all"
  );
  const [editingId, setEditingId] = React.useState<string | null>(
    initialEditInstanceId
  );
  const [notice, setNotice] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const activeCountsById = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const inst of activeIndicators) {
      map[inst.indicatorId] = (map[inst.indicatorId] ?? 0) + 1;
    }
    return map;
  }, [activeIndicators]);

  const activePaneCount = activeIndicators.filter(
    (i) => INDICATOR_MAP[i.indicatorId]?.placement === "pane"
  ).length;

  const filteredDefs = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDICATOR_REGISTRY.filter((def) => {
      if (tab === "favorites" && !favoriteIds.includes(def.id)) return false;
      if (
        tab !== "all" &&
        tab !== "favorites" &&
        tab !== "active" &&
        tab !== "templates" &&
        def.category !== tab
      ) {
        return false;
      }
      if (!q) return true;
      return (
        def.name.toLowerCase().includes(q) ||
        def.shortName.toLowerCase().includes(q) ||
        def.id.toLowerCase().includes(q) ||
        def.descriptionId.toLowerCase().includes(q) ||
        def.descriptionEn.toLowerCase().includes(q)
      );
    });
  }, [query, tab, favoriteIds]);

  const handleToggle = (indicatorId: string) => {
    const existing = activeIndicators.filter(
      (i) => i.indicatorId === indicatorId
    );
    if (existing.length > 0) {
      // 1-Click Toggle OFF: remove active indicator cleanly instead of duplicating!
      for (const inst of existing) {
        removeIndicator(inst.instanceId);
      }
      setNotice(null);
      return;
    }
    const res = addIndicator(indicatorId);
    if (!res.ok && res.reason) {
      setNotice(res.reason);
      window.setTimeout(() => setNotice(null), 2800);
    } else {
      setNotice(null);
    }
  };

  const handleAddExtraPeriod = (indicatorId: string) => {
    const res = addIndicator(indicatorId);
    if (!res.ok && res.reason) {
      setNotice(res.reason);
      window.setTimeout(() => setNotice(null), 2800);
    } else {
      setNotice(null);
    }
  };

  const MULTI_PERIOD_IDS = new Set(["sma", "ema", "wma", "hma"]);

  if (!open) return null;

  const categoryCounts = (cat: IndicatorCategory) =>
    INDICATOR_REGISTRY.filter((d) => d.category === cat).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Indicator Library"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-[3px]"
      />

      <div className="relative flex h-[86vh] max-h-[760px] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-canvas/80 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-info-border bg-info-soft font-mono text-sm font-bold text-info">
              ƒx
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                {isEn
                  ? `Technical Indicators Library (${INDICATOR_REGISTRY.length})`
                  : `Pustaka Indikator Teknikal (${INDICATOR_REGISTRY.length})`}
              </h2>
              <p className="text-[11px] text-ink-muted">
                {isEn
                  ? `Pure OHLCV math • Active: ${activeIndicators.length} • Sub-panes: ${activePaneCount}/${MAX_PANE_INDICATORS}`
                  : `100% Matematika OHLCV Live • Aktif: ${activeIndicators.length} • Panel Osilator: ${activePaneCount}/${MAX_PANE_INDICATORS}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search Input */}
        <div className="border-b border-border-subtle bg-surface px-5 py-3">
          <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2 focus-within:border-ink">
            <Search className="h-4 w-4 text-ink-muted" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (tab === "active" || tab === "templates") setTab("all");
              }}
              placeholder={
                isEn
                  ? "Search 88 indicators (e.g. SuperTrend, Ichimoku, RSI, MACD, ADX, OBV, Keltner)..."
                  : "Cari 88 indikator (mis. SuperTrend, Ichimoku, RSI, MACD, ADX, OBV, Keltner)..."
              }
              className="w-full bg-transparent text-xs text-ink placeholder:text-ink-muted focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {notice && (
            <p className="mt-2 rounded-lg border border-caution-border bg-caution-soft px-3 py-1.5 text-xs font-medium text-caution">
              {notice}
            </p>
          )}
        </div>

        {/* Body: Sidebar + Content */}
        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* Category Sidebar */}
          <nav className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-border-subtle bg-canvas/60 p-2 sm:w-56 sm:flex-col sm:overflow-y-auto sm:border-r sm:border-b-0 sm:p-3">
            {(
              [
                {
                  id: "all",
                  label: isEn ? "All Indicators" : "Semua Indikator",
                  count: INDICATOR_REGISTRY.length,
                },
                {
                  id: "favorites",
                  label: isEn ? "Favorites" : "Favorit",
                  count: favoriteIds.length,
                  icon: Star,
                },
                {
                  id: "active",
                  label: isEn ? "Active on Chart" : "Aktif di Chart",
                  count: activeIndicators.length,
                  icon: Layers,
                },
                {
                  id: "templates",
                  label: isEn ? "Pro Templates" : "Template Pro",
                  count: INDICATOR_TEMPLATES.length,
                  icon: Sparkles,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap",
                  tab === item.id
                    ? "bg-cta font-semibold text-cta-fg"
                    : "text-ink-secondary hover:bg-elevated hover:text-ink"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  {"icon" in item && item.icon && (
                    <item.icon className="h-3.5 w-3.5" />
                  )}
                  <span>{item.label}</span>
                </span>
                <span className="font-mono text-[10px] opacity-80">
                  {item.count}
                </span>
              </button>
            ))}

            <div className="my-1.5 hidden border-t border-border-subtle sm:block" />

            {(Object.keys(CATEGORY_LABELS) as IndicatorCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setTab(cat)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors whitespace-nowrap",
                  tab === cat
                    ? "bg-cta font-semibold text-cta-fg"
                    : "text-ink-secondary hover:bg-elevated hover:text-ink"
                )}
              >
                <span className="truncate">
                  {isEn ? CATEGORY_LABELS[cat].en : CATEGORY_LABELS[cat].id}
                </span>
                <span className="font-mono text-[10px] opacity-80">
                  {categoryCounts(cat)}
                </span>
              </button>
            ))}
          </nav>

          {/* Main List / Active Editor / Templates */}
          <div className="flex-1 overflow-y-auto p-4">
            {tab === "templates" ? (
              <div className="space-y-3">
                <p className="text-xs text-ink-muted">
                  {isEn
                    ? "Apply curated institutional indicator combinations in 1 click:"
                    : "Terapkan kombinasi indikator teruji dalam 1 klik:"}
                </p>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {INDICATOR_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex flex-col justify-between rounded-xl border border-border-subtle bg-canvas p-4"
                    >
                      <div>
                        <h3 className="font-display text-sm font-bold text-ink">
                          {isEn ? tpl.nameEn : tpl.nameId}
                        </h3>
                        <p className="mt-1 font-mono text-[11px] text-ink-secondary">
                          {isEn ? tpl.subtitleEn : tpl.subtitleId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          applyTemplate(tpl.id);
                          onClose();
                        }}
                        className="mt-3 inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-cta px-3 text-xs font-semibold text-cta-fg hover:bg-cta-hover"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{isEn ? "Apply Template" : "Terapkan Template"}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : tab === "active" ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ink-secondary">
                    {activeIndicators.length}{" "}
                    {isEn ? "active indicators" : "indikator aktif di chart"}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={resetDefaultIndicators}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2 text-[11px] font-medium text-ink-secondary hover:text-ink"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Default</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearAllIndicators}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-negative-border bg-negative-soft/60 px-2 text-[11px] font-medium text-negative"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>{isEn ? "Clear All" : "Hapus Semua"}</span>
                    </button>
                  </div>
                </div>

                {activeIndicators.length === 0 ? (
                  <div className="rounded-xl border border-border-subtle bg-canvas p-8 text-center text-xs text-ink-muted">
                    {isEn
                      ? "No active indicators. Choose any of the 88 indicators to add to your chart."
                      : "Belum ada indikator aktif. Pilih dari 88 indikator di sebelah kiri untuk ditambahkan ke chart."}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeIndicators.map((inst: ActiveIndicatorInstance) => {
                      const def = INDICATOR_MAP[inst.indicatorId];
                      if (!def) return null;
                      const isEditing = editingId === inst.instanceId;

                      return (
                        <div
                          key={inst.instanceId}
                          className="rounded-xl border border-border-subtle bg-canvas p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: inst.color }}
                              />
                              <span className="font-mono text-xs font-bold text-ink">
                                {formatIndicatorChipLabel(inst)}
                              </span>
                              <span className="truncate text-xs text-ink-muted">
                                {def.name}
                              </span>
                              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                                {def.placement === "overlay" ? "Overlay" : "Pane"}
                              </span>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => toggleVisibility(inst.instanceId)}
                                title="Hide / Show"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                              >
                                {inst.visible ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5 opacity-50" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingId(isEditing ? null : inst.instanceId)
                                }
                                title="Edit Parameters"
                                className={cn(
                                  "inline-flex h-7 w-7 items-center justify-center rounded-md border text-ink-secondary hover:text-ink",
                                  isEditing
                                    ? "border-info-border bg-info-soft text-info"
                                    : "border-border-subtle bg-surface"
                                )}
                              >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeIndicator(inst.instanceId)}
                                title="Remove"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-surface text-ink-muted hover:border-negative-border hover:text-negative"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Inline Parameter & Color Editor */}
                          {isEditing && (
                            <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
                              {def.params.length > 0 && (
                                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                                  {def.params.map((spec) => (
                                    <label
                                      key={spec.key}
                                      className="block text-[11px]"
                                    >
                                      <span className="font-medium text-ink-muted">
                                        {spec.label}
                                      </span>
                                      <input
                                        type="number"
                                        min={spec.min}
                                        max={spec.max}
                                        step={spec.step}
                                        value={
                                          inst.params[spec.key] ??
                                          spec.defaultValue
                                        }
                                        onChange={(e) => {
                                          const num = Number(e.target.value);
                                          if (Number.isFinite(num)) {
                                            const clamped = Math.max(
                                              spec.min,
                                              Math.min(spec.max, num)
                                            );
                                            updateParams(inst.instanceId, {
                                              [spec.key]: clamped,
                                            });
                                          }
                                        }}
                                        className="mt-1 w-full rounded-lg border border-border-subtle bg-surface px-2.5 py-1.5 font-mono text-xs text-ink focus:border-ink focus:outline-none"
                                      />
                                    </label>
                                  ))}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-medium text-ink-muted">
                                  {isEn ? "Color:" : "Warna:"}
                                </span>
                                {COLOR_SWATCHES.map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    onClick={() =>
                                      updateParams(inst.instanceId, {}, hex)
                                    }
                                    aria-label={`Color ${hex}`}
                                    className={cn(
                                      "h-5 w-5 rounded-full border-2 transition-transform",
                                      inst.color === hex
                                        ? "scale-110 border-ink"
                                        : "border-transparent"
                                    )}
                                    style={{ backgroundColor: hex }}
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredDefs.length === 0 ? (
                  <div className="rounded-xl border border-border-subtle bg-canvas p-8 text-center text-xs text-ink-muted">
                    {isEn
                      ? "No indicators matched your search."
                      : "Tidak ada indikator yang cocok dengan pencarian Anda."}
                  </div>
                ) : (
                  filteredDefs.map((def) => {
                    const isFav = favoriteIds.includes(def.id);
                    const count = activeCountsById[def.id] ?? 0;

                    return (
                      <div
                        key={def.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border-subtle bg-canvas/60 px-3 py-2.5 transition-colors hover:border-border-strong hover:bg-canvas"
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(def.id)}
                            title={isFav ? "Unfavorite" : "Favorite"}
                            className="mt-0.5 shrink-0 text-ink-muted hover:text-caution"
                          >
                            <Star
                              className={cn(
                                "h-4 w-4",
                                isFav && "fill-caution text-caution"
                              )}
                            />
                          </button>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: def.defaultColor }}
                              />
                              <span className="text-xs font-bold text-ink">
                                {def.name}
                              </span>
                              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary">
                                {def.shortName}
                              </span>
                              <span className="rounded border border-border-subtle px-1.5 py-0.5 font-mono text-[9px] text-ink-muted uppercase">
                                {def.placement}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-ink-muted">
                              {isEn ? def.descriptionEn : def.descriptionId}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          {count > 0 && MULTI_PERIOD_IDS.has(def.id) && (
                            <button
                              type="button"
                              onClick={() => handleAddExtraPeriod(def.id)}
                              title={
                                isEn
                                  ? `Add another ${def.shortName} with custom period`
                                  : `Tambah garis ${def.shortName} dengan periode lain`
                              }
                              className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-border-subtle bg-surface px-2 text-[11px] font-semibold text-ink-secondary hover:border-ink hover:text-ink whitespace-nowrap"
                            >
                              <Plus className="h-3 w-3" />
                              <span>{isEn ? "Period" : "Periode"}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggle(def.id)}
                            title={
                              count > 0
                                ? isEn
                                  ? "Click to remove from chart"
                                  : "Klik untuk menonaktifkan dari chart"
                                : isEn
                                  ? "Click to enable on chart"
                                  : "Klik untuk mengaktifkan di chart"
                            }
                            className={cn(
                              "inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap",
                              count > 0
                                ? "border-positive-border bg-positive-soft text-positive hover:border-negative-border hover:bg-negative-soft hover:text-negative"
                                : "border-border-subtle bg-surface text-ink hover:border-ink hover:bg-elevated"
                            )}
                          >
                            {count > 0 ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>{isEn ? "Active" : "Aktif"}</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                <span>{isEn ? "Add" : "Aktifkan"}</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
