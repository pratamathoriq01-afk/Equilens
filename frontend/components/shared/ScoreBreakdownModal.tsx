"use client";

import * as React from "react";
import {
  Activity,
  BookOpenCheck,
  CheckCircle2,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import type {
  DecisionProfileApi,
  ScoreBreakdownFactor,
  ScoreBreakdownPillar,
} from "@/types/fundamental";
import {
  localizePillarTitle,
  localizeSectorName,
  translateVerdict,
  useT,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ScoreBreakdownModalProps {
  open: boolean;
  onClose: () => void;
  ticker: string;
  companyName: string;
  sector: string;
  profile: DecisionProfileApi;
}

const PILLAR_ICON: Record<
  ScoreBreakdownPillar["key"],
  React.ComponentType<{ className?: string }>
> = {
  valuation: Scale,
  profitability: TrendingUp,
  health: ShieldCheck,
  technical: Activity,
};

function formatDelta(delta: number): string {
  const fixed = Math.abs(delta).toFixed(1).replace(".", ",");
  if (delta > 0) return `+${fixed}`;
  if (delta < 0) return `-${fixed}`;
  return "0,0";
}

function getBarColorClass(ratio: number): string {
  if (ratio >= 0.72) return "bg-positive";
  if (ratio >= 0.48) return "bg-caution";
  return "bg-negative";
}

function getFactorBadgeClass(status: ScoreBreakdownFactor["status"]): string {
  if (status === "positive") {
    return "border-positive-border bg-positive-soft text-positive";
  }
  if (status === "negative") {
    return "border-negative-border bg-negative-soft text-negative";
  }
  return "border-border-subtle bg-elevated text-ink-secondary";
}

export function ScoreBreakdownModal({
  open,
  onClose,
  ticker,
  companyName,
  sector,
  profile,
}: ScoreBreakdownModalProps) {
  const { t, ui, locale } = useT();
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const pillars = profile.scoreBreakdown ?? [];
  const pillarTotal = pillars.reduce((sum, p) => sum + p.score, 0);
  const verdictTone =
    profile.verdictStatus === "AKUMULASI BERTAHAP"
      ? "border-positive-border bg-positive-soft text-positive"
      : profile.verdictStatus === "TUNGGU KOREKSI"
        ? "border-caution-border bg-caution-soft text-caution"
        : "border-negative-border bg-negative-soft text-negative";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="xai-score-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/65 backdrop-blur-md"
      />

      <div className="luxury-panel relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl">
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border-subtle bg-canvas/80 px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-strong bg-elevated text-accent">
                <BookOpenCheck className="h-4 w-4" />
              </span>
              <h2
                id="xai-score-modal-title"
                className="font-display text-base font-bold tracking-tight text-ink sm:text-lg"
              >
                {t.xai.title}
              </h2>
              <span className="rounded border border-border-subtle bg-elevated px-2 py-0.5 font-mono text-xs font-bold text-ink">
                {ticker}
              </span>
            </div>
            <p className="mt-1 truncate text-xs text-ink-secondary">
              {companyName} • {localizeSectorName(sector, locale)}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={ui.common.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Audit Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Executive Summary Banner */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border-subtle bg-canvas p-4 md:grid-cols-12">
            <div className="flex items-center justify-between gap-4 md:col-span-5 md:border-r md:border-border-subtle md:pr-4">
              <div>
                <span className="block text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  {t.xai.totalScore}
                </span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="font-sans text-4xl font-bold tracking-tight text-ink tabular-nums">
                    {profile.quantScore}
                  </span>
                  <span className="text-sm font-medium text-ink-muted">
                    / 100
                  </span>
                </div>
                <span className="mt-1 block font-mono text-[11px] text-ink-muted">
                  Σ 4 Pilar = {pillarTotal.toFixed(1).replace(".", ",")} pts
                </span>
              </div>

              <div className="text-right">
                <span className="block text-[11px] font-medium text-ink-muted">
                  {t.xai.modelDecision}
                </span>
                <span
                  className={cn(
                    "mt-1.5 inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-bold",
                    verdictTone
                  )}
                >
                  {translateVerdict(profile.verdictStatus, t)}
                </span>
              </div>
            </div>

            {/* 4-Pillar Progress Summary */}
            <div className="grid grid-cols-2 gap-3 md:col-span-7">
              {pillars.map((pillar) => {
                const ratio =
                  pillar.maxScore > 0 ? pillar.score / pillar.maxScore : 0;
                const Icon = PILLAR_ICON[pillar.key];
                return (
                  <div
                    key={pillar.key}
                    className="rounded-lg border border-border-subtle bg-surface p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                        <Icon className="h-3.5 w-3.5 text-ink-muted" />
                        {localizePillarTitle(pillar.key, pillar.title, locale)}
                      </span>
                      <span className="font-mono text-xs font-bold text-ink tabular-nums">
                        {pillar.score.toFixed(1).replace(".", ",")}/
                        {pillar.maxScore}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          getBarColorClass(ratio)
                        )}
                        style={{
                          width: `${Math.max(4, Math.min(100, ratio * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Transparent Threshold Rules */}
          <div className="rounded-xl border border-info-border bg-info-soft/50 p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-info">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>{t.xai.rulesTitle}</span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 text-[11px] text-ink-secondary sm:grid-cols-3">
              <div className="rounded-lg border border-positive-border bg-surface/90 p-2.5">
                <strong className="font-semibold text-positive">
                  {t.verdict.accumulate}
                </strong>
                <p className="mt-0.5 leading-relaxed">
                  {locale === "id"
                    ? "Quant Score ≥ 74, Upside Nilai Wajar ≥ +6%, dan bebas bendera distress keuangan."
                    : "Quant Score ≥ 74, Fair Value Upside ≥ +6%, and zero financial distress flags."}
                </p>
              </div>
              <div className="rounded-lg border border-caution-border bg-surface/90 p-2.5">
                <strong className="font-semibold text-caution">
                  {t.verdict.waitPullback}
                </strong>
                <p className="mt-0.5 leading-relaxed">
                  {locale === "id"
                    ? "Quant Score 60–73 atau kualitas bagus namun harga pasar sudah mendekati nilai wajar."
                    : "Quant Score 60–73 or strong quality trading close to intrinsic fair value."}
                </p>
              </div>
              <div className="rounded-lg border border-negative-border bg-surface/90 p-2.5">
                <strong className="font-semibold text-negative">
                  {t.verdict.cautionAvoid}
                </strong>
                <p className="mt-0.5 leading-relaxed">
                  {locale === "id"
                    ? "Quant Score < 60, harga overvalued (Upside < 0%), atau terdeteksi sinyal distress (Zmijewski X > 0 / Altman Z < 1,8)."
                    : "Quant Score < 60, overvalued price (Upside < 0%), or distress flag (Zmijewski X > 0 / Altman Z < 1.8)."}
                </p>
              </div>
            </div>
          </div>

          {/* Detailed Rule-by-Rule Pillar Breakdowns */}
          {pillars.length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-canvas p-6 text-center text-xs text-ink-muted">
              {locale === "id"
                ? 'Rincian faktor belum tersedia. Klik "Refresh Live" untuk memuat ulang kalkulasi XAI terbaru dari backend.'
                : 'Factor breakdown is not available yet. Click "Refresh Live" to reload the latest XAI calculation from the backend.'}
            </div>
          ) : (
            <div className="space-y-4">
              {pillars.map((pillar) => {
                const Icon = PILLAR_ICON[pillar.key];
                const factorSum = pillar.factors.reduce(
                  (acc, f) => acc + f.delta,
                  0
                );

                return (
                  <section
                    key={pillar.key}
                    className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-canvas/70 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-ink-secondary" />
                        <h3 className="font-display text-sm font-bold text-ink">
                          {localizePillarTitle(pillar.key, pillar.title, locale)}
                        </h3>
                        <span className="rounded bg-elevated px-2 py-0.5 font-mono text-[11px] text-ink-muted">
                          {locale === "id"
                            ? `Bobot Maks ${pillar.maxScore} pts`
                            : `Max ${pillar.maxScore} pts`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 font-mono text-xs">
                        <span className="text-ink-muted">
                          {locale === "id"
                            ? `Base ${pillar.baseScore} + Faktor ${formatDelta(factorSum)} =`
                            : `Base ${pillar.baseScore} + Factors ${formatDelta(factorSum)} =`}
                        </span>
                        <span className="rounded-md border border-border-strong bg-surface px-2 py-0.5 font-bold text-ink tabular-nums">
                          {pillar.score.toFixed(1).replace(".", ",")} /{" "}
                          {pillar.maxScore}
                        </span>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-border-subtle bg-elevated/40 text-[11px] font-semibold text-ink-muted uppercase">
                            <th className="px-4 py-2">
                              {locale === "id" ? "Indikator" : "Metric"}
                            </th>
                            <th className="px-3 py-2">
                              {locale === "id" ? "Nilai Aktual" : "Observed"}
                            </th>
                            <th className="px-3 py-2">
                              {locale === "id" ? "Patokan / Benchmark" : "Benchmark"}
                            </th>
                            <th className="px-3 py-2 text-right">
                              {locale === "id" ? "Dampak Poin" : "Score Impact"}
                            </th>
                            <th className="px-4 py-2">
                              {locale === "id" ? "Penjelasan Evaluasi" : "Evaluation Note"}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {pillar.factors.map((factor, idx) => (
                            <tr
                              key={`${pillar.key}-${idx}`}
                              className="hover:bg-canvas/50"
                            >
                              <td className="px-4 py-2.5 font-semibold text-ink whitespace-nowrap">
                                {factor.metric}
                              </td>
                              <td className="px-3 py-2.5 font-sans font-semibold text-ink tabular-nums whitespace-nowrap">
                                {factor.observed}
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-ink-secondary whitespace-nowrap">
                                {factor.benchmark}
                              </td>
                              <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                <span
                                  className={cn(
                                    "inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums",
                                    getFactorBadgeClass(factor.status)
                                  )}
                                >
                                  {formatDelta(factor.delta)} pts
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-ink-secondary">
                                {factor.note}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          {/* Academic Methodology Footer Note */}
          <div className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-canvas p-3.5 text-[11px] leading-relaxed text-ink-muted">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-positive" />
            <p>
              <strong className="font-semibold text-ink-secondary">
                {locale === "id"
                  ? "Metodologi Akademik & Sektor-Aware:"
                  : "Academic & Sector-Aware Methodology:"}
              </strong>{" "}
              {locale === "id"
                ? "Bobot penilaian disusun mengikuti prinsip CFA Equity Valuation, Benjamin Graham Margin of Safety, dan model kesehatan keuangan Altman Z-Score / Zmijewski X-Score. Untuk sektor Perbankan, indikator korporasi non-bank (DER, Current Ratio, OCF/FCF) tidak dipenalti karena sifat intermediasi Dana Pihak Ketiga (DPK)."
                : "Scoring weights follow CFA Equity Valuation principles, Benjamin Graham Margin of Safety, and Altman Z-Score / Zmijewski X-Score distress models. For Banking issuers, non-bank corporate ratios (DER, Current Ratio, OCF/FCF) are not penalized due to third-party deposit intermediation structure."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
