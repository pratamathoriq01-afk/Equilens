"use client";

import * as React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  NotebookPen,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { formatRupiah } from "@/data/stocksCatalog";
import { downloadFormattedExcel } from "@/lib/exportUtils";
import { formatIdNumber, formatSyncTimestamp } from "@/lib/fundamentalEngine";
import { localizeSectorName, translateVerdict, useT } from "@/lib/i18n";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useStockStore } from "@/store/useStockStore";
import { useWorkspaceStore } from "@/store/useWorkspaceStore";
import type { JournalEntry } from "@/types/fundamental";
import { cn } from "@/lib/utils";

const STYLE_TAGS: JournalEntry["styleTag"][] = [
  "Value",
  "Growth",
  "Dividend",
  "Swing",
];

function createJournalEntryId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `jrn-${crypto.randomUUID()}`;
  }
  return `jrn-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function JournalView() {
  const { t, ui, locale } = useT();
  const compareData = useMarketDataStore((s) => s.compareData);
  const journalEntries = useMarketDataStore((s) => s.journalEntries);
  const addJournalEntry = useMarketDataStore((s) => s.addJournalEntry);
  const removeJournalEntry = useMarketDataStore((s) => s.removeJournalEntry);

  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const focusSingleStock = useStockStore((s) => s.focusSingleStock);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);

  const loadedStocks = compareData?.stocks ?? [];
  const [selectedTicker, setSelectedTicker] = React.useState(focusedTicker);
  const [styleTag, setStyleTag] =
    React.useState<JournalEntry["styleTag"]>("Value");
  const [note, setNote] = React.useState("");
  const [filterTag, setFilterTag] = React.useState<
    "ALL" | JournalEntry["styleTag"]
  >("ALL");
  const [savedFeedback, setSavedFeedback] = React.useState(false);

  const effectiveTicker = loadedStocks.some((s) => s.ticker === selectedTicker)
    ? selectedTicker
    : (loadedStocks.find((s) => s.ticker === focusedTicker)?.ticker ??
      loadedStocks[0]?.ticker ??
      focusedTicker);

  const targetStock = loadedStocks.find((s) => s.ticker === effectiveTicker);
  const targetProfile = effectiveTicker
    ? compareData?.decisionProfiles?.[effectiveTicker]
    : undefined;

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStock || !targetProfile) return;

    const entry: JournalEntry = {
      id: createJournalEntryId(),
      createdAt: new Date().toISOString(),
      ticker: targetStock.ticker,
      companyName: targetStock.name,
      sector: targetStock.sector,
      priceAtAnalysis: targetStock.price,
      quantScore: targetProfile.quantScore,
      verdictStatus: targetProfile.verdictStatus,
      entryLow: targetProfile.priceZones.entryLow,
      entryHigh: targetProfile.priceZones.entryHigh,
      fairValueTarget: targetProfile.priceZones.fairValueTarget,
      cutLoss: targetProfile.priceZones.cutLoss,
      riskRewardRatio: targetProfile.priceZones.riskRewardRatio,
      styleTag,
      note:
        note.trim() ||
        `${targetStock.ticker}: ${translateVerdict(targetProfile.verdictStatus, t)} (${targetProfile.quantScore}/100).`,
    };

    addJournalEntry(entry);
    setNote("");
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2600);
  };

  const handleExportJournalExcel = () => {
    downloadFormattedExcel({
      filename: "equilens-investor-journal",
      reportTitle: "EquiLens — Investor Decision Journal Report",
      subtitle: ui.report.verifiedBadge,
      metadata: [
        { label: "Total", value: `${journalEntries.length}` },
        { label: ui.report.generatedAt, value: new Date().toLocaleString("id-ID") },
      ],
      sections: [
        {
          title: t.journal.title.toUpperCase(),
          columns: [
            { label: ui.common.time, align: "left", widthPx: 135 },
            { label: ui.common.ticker, align: "left", widthPx: 75 },
            { label: ui.common.issuer, align: "left", widthPx: 185 },
            { label: ui.journalExtra.styleStrategy, align: "center", widthPx: 80 },
            { label: ui.journalExtra.lockedPrice, align: "right", widthPx: 110 },
            { label: t.strip.scoreLabel, align: "right", widthPx: 65 },
            { label: ui.common.status, align: "center", widthPx: 145 },
            { label: ui.journalExtra.entryZone, align: "right", widthPx: 140 },
            { label: ui.journalExtra.fairTarget, align: "right", widthPx: 115 },
            { label: t.decision.cutLoss, align: "right", widthPx: 110 },
            { label: "R:R", align: "center", widthPx: 70 },
            { label: ui.journalExtra.thesisNoteLabel, align: "left", widthPx: 280 },
          ],
          rows: journalEntries.map((item) => ({
            cells: [
              { value: formatSyncTimestamp(item.createdAt), tone: "muted" },
              { value: item.ticker, tone: "bold" },
              { value: item.companyName },
              { value: item.styleTag, align: "center" },
              { value: formatRupiah(item.priceAtAnalysis), align: "right" },
              {
                value: `${item.quantScore}/100`,
                tone:
                  item.quantScore >= 70
                    ? "positive"
                    : item.quantScore < 45
                      ? "negative"
                      : "bold",
                align: "right",
              },
              {
                value: translateVerdict(item.verdictStatus, t),
                tone:
                  item.verdictStatus === "AKUMULASI BERTAHAP"
                    ? "positive"
                    : item.verdictStatus === "WASPADA / HINDARI"
                      ? "negative"
                      : undefined,
                align: "center",
              },
              {
                value: `${formatRupiah(item.entryLow)} - ${item.entryHigh.toLocaleString("id-ID")}`,
                align: "right",
              },
              {
                value: formatRupiah(item.fairValueTarget),
                tone: "positive",
                align: "right",
              },
              {
                value: formatRupiah(item.cutLoss),
                tone: "negative",
                align: "right",
              },
              { value: `1:${item.riskRewardRatio}`, align: "center" },
              { value: item.note },
            ],
          })),
        },
      ],
    });
  };

  const visibleEntries =
    filterTag === "ALL"
      ? journalEntries
      : journalEntries.filter((e) => e.styleTag === filterTag);

  return (
    <div className="space-y-6">
      {/* Top Snapshot Composer */}
      <section className="luxury-panel rounded-2xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border-strong bg-elevated text-accent">
                <NotebookPen className="h-4 w-4" />
              </span>
              <div>
                <h1 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                  {t.journal.title}
                </h1>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {t.journal.subtitle}
                </p>
              </div>
            </div>
          </div>

          {journalEntries.length > 0 && (
            <button
              type="button"
              onClick={handleExportJournalExcel}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-3 text-xs font-semibold text-ink transition-colors hover:border-border-strong"
            >
              <Download className="h-3.5 w-3.5 text-positive" />
              <span>{ui.common.exportExcel}</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSaveSnapshot} className="mt-5 space-y-4">
          <div className="rounded-xl border border-border-subtle bg-canvas/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-wider text-ink-muted uppercase">
                {ui.journalExtra.selectIssuer}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {loadedStocks.map((st) => (
                  <button
                    key={st.ticker}
                    type="button"
                    onClick={() => setSelectedTicker(st.ticker)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 font-mono text-xs font-bold transition-colors",
                      st.ticker === effectiveTicker
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                    )}
                  >
                    {st.ticker}
                  </button>
                ))}
              </div>
            </div>

            {targetStock && targetProfile ? (
              <div className="mt-3 grid grid-cols-2 gap-3 border-t border-border-subtle pt-3 sm:grid-cols-5">
                <div>
                  <span className="block text-[10px] text-ink-muted">
                    {ui.journalExtra.livePrice}
                  </span>
                  <strong className="font-sans text-sm font-bold text-ink tabular-nums">
                    {formatRupiah(targetStock.price)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-muted">
                    {ui.journalExtra.scoreVerdict}
                  </span>
                  <strong className="font-mono text-xs font-bold text-ink">
                    {targetProfile.quantScore}/100 •{" "}
                    {translateVerdict(targetProfile.verdictStatus, t)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-muted">
                    {ui.journalExtra.entryZone}
                  </span>
                  <strong className="font-sans text-xs font-semibold text-ink tabular-nums">
                    {formatRupiah(targetProfile.priceZones.entryLow)} –{" "}
                    {targetProfile.priceZones.entryHigh.toLocaleString("id-ID")}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-muted">
                    {ui.journalExtra.fairTarget}
                  </span>
                  <strong className="font-sans text-xs font-semibold text-positive tabular-nums">
                    {formatRupiah(targetProfile.priceZones.fairValueTarget)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[10px] text-ink-muted">
                    {ui.journalExtra.cutLossRr}
                  </span>
                  <strong className="font-sans text-xs font-semibold text-negative tabular-nums">
                    {formatRupiah(targetProfile.priceZones.cutLoss)} • 1:
                    {formatIdNumber(targetProfile.priceZones.riskRewardRatio, 2)}
                  </strong>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-ink-muted">
                {ui.journalExtra.loadCompareHint}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <span className="mb-1.5 block text-xs font-semibold text-ink">
                {ui.journalExtra.styleStrategy}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {STYLE_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setStyleTag(tag)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                      styleTag === tag
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border-subtle bg-canvas text-ink-secondary hover:text-ink"
                    )}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-8">
              <label
                htmlFor="journal-thesis-note"
                className="mb-1.5 block text-xs font-semibold text-ink"
              >
                {ui.journalExtra.thesisNoteLabel}
              </label>
              <textarea
                id="journal-thesis-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.journal.notePlaceholder}
                className="w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {savedFeedback ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-positive">
                <CheckCircle2 className="h-4 w-4" />
                {t.journal.savedNotice}
              </span>
            ) : (
              <span className="text-[11px] text-ink-muted">
                {ui.journalExtra.maxEntriesHint}
              </span>
            )}

            <button
              type="submit"
              disabled={!targetStock || !targetProfile}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-cta px-4 text-xs font-semibold text-cta-fg transition-colors hover:bg-cta-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              <span>{t.journal.saveBtn}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Filter Bar + Saved Entries */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold text-ink">
            {ui.journalExtra.historyTitle} ({visibleEntries.length})
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", ...STYLE_TAGS] as const).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setFilterTag(tag)}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  filterTag === tag
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                )}
              >
                {tag === "ALL" ? t.journal.filterAll : tag}
              </button>
            ))}
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="luxury-panel rounded-2xl p-10 text-center">
            <NotebookPen className="mx-auto h-7 w-7 text-ink-muted opacity-70" />
            <p className="mt-3 text-xs text-ink-muted">{t.journal.emptyText}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {visibleEntries.map((entry) => (
              <article
                key={entry.id}
                className="luxury-panel flex flex-col justify-between rounded-2xl p-4"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-base font-bold text-ink">
                          {entry.ticker}
                        </span>
                        <span className="rounded-md border border-border-subtle bg-elevated px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                          {entry.styleTag}
                        </span>
                        <span
                          className={cn(
                            "rounded-md border px-2 py-0.5 text-[10px] font-bold",
                            entry.verdictStatus === "AKUMULASI BERTAHAP"
                              ? "border-positive-border bg-positive-soft text-positive"
                              : entry.verdictStatus === "TUNGGU KOREKSI"
                                ? "border-caution-border bg-caution-soft text-caution"
                                : "border-negative-border bg-negative-soft text-negative"
                          )}
                        >
                          {translateVerdict(entry.verdictStatus, t)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        {entry.companyName} •{" "}
                        {localizeSectorName(entry.sector, locale)}
                      </p>
                    </div>

                    <span className="font-mono text-[10px] text-ink-muted">
                      {formatSyncTimestamp(entry.createdAt)}
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-border-subtle bg-canvas/70 p-3 text-xs leading-relaxed text-ink">
                    {entry.note}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-lg border border-border-subtle bg-canvas/50 px-2.5 py-2">
                      <span className="block text-[10px] text-ink-muted">
                        {ui.journalExtra.lockedPrice}
                      </span>
                      <strong className="font-sans font-bold text-ink tabular-nums">
                        {formatRupiah(entry.priceAtAnalysis)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-canvas/50 px-2.5 py-2">
                      <span className="block text-[10px] text-ink-muted">
                        {ui.journalExtra.fairTarget}
                      </span>
                      <strong className="font-sans font-bold text-positive tabular-nums">
                        {formatRupiah(entry.fairValueTarget)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-canvas/50 px-2.5 py-2">
                      <span className="block text-[10px] text-ink-muted">
                        {t.decision.cutLoss}
                      </span>
                      <strong className="font-sans font-bold text-negative tabular-nums">
                        {formatRupiah(entry.cutLoss)}
                      </strong>
                    </div>
                    <div className="rounded-lg border border-border-subtle bg-canvas/50 px-2.5 py-2">
                      <span className="block text-[10px] text-ink-muted">
                        {t.strip.scoreLabel} • R:R
                      </span>
                      <strong className="font-mono font-bold text-ink">
                        {entry.quantScore} • 1:
                        {formatIdNumber(entry.riskRewardRatio, 2)}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3">
                  <button
                    type="button"
                    onClick={() => {
                      focusSingleStock(entry.ticker);
                      setActiveTab("komparasi");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-accent"
                  >
                    <span>
                      {ui.journalExtra.openLiveAnalysis} {entry.ticker}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => removeJournalEntry(entry.id)}
                    aria-label={ui.common.delete}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-ink-muted transition-colors hover:border-negative-border hover:bg-negative-soft hover:text-negative"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
