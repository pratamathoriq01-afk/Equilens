/**
 * Institutional Formatted Excel (.xls) & UTF-8 BOM CSV Export Utilities.
 *
 * Uses Microsoft Excel-compatible HTML SpreadsheetML (.xls) so Windows/Mac Excel,
 * LibreOffice Calc, and Google Sheets open EVERY report with:
 *   - Styled navy executive header banner & metadata
 *   - Colored column headers, crisp cell borders & zebra striping
 *   - Zero comma-vs-semicolon column corruption on Indonesian Windows Excel!
 *   - Clean right-alignment for numbers/Rupiah and semantic green/red highlights
 */

import { formatRupiah } from "@/data/stocksCatalog";
import type { EvaluatedComparisonMatrix } from "@/types/fundamental";

function escapeHtml(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? "" : String(val);
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface ExcelTableColumn {
  label: string;
  align?: "left" | "right" | "center";
  widthPx?: number;
}

export interface ExcelTableRow {
  cells: {
    value: string | number;
    tone?: "positive" | "negative" | "bold" | "muted";
    align?: "left" | "right" | "center";
  }[];
  isSectionHeader?: boolean;
}

export interface ExcelSheetSection {
  title: string;
  columns: ExcelTableColumn[];
  rows: ExcelTableRow[];
}

export function downloadFormattedExcel(params: {
  filename: string;
  reportTitle: string;
  subtitle: string;
  metadata?: { label: string; value: string }[];
  sections: ExcelSheetSection[];
}): void {
  if (typeof window === "undefined") return;

  const maxCols = Math.max(
    4,
    ...params.sections.map((s) => s.columns.length)
  );

  const metaHtml =
    params.metadata && params.metadata.length > 0
      ? `<tr><td colspan="${maxCols}" style="background:#F1F5F9;border:1px solid #CBD5E1;padding:8px 10px;font-size:11px;color:#334155;">${params.metadata
          .map(
            (m) =>
              `<b style="color:#0F172A;">${escapeHtml(m.label)}:</b> ${escapeHtml(m.value)}`
          )
          .join(" &nbsp;&nbsp;|&nbsp;&nbsp; ")}</td></tr>`
      : "";

  const sectionsHtml = params.sections
    .map((sec) => {
      const colSpan = sec.columns.length;
      const headCells = sec.columns
        .map(
          (col) =>
            `<th style="background:#1E293B;color:#FFFFFF;font-weight:bold;font-size:11px;padding:7px 10px;border:1px solid #334155;text-align:${
              col.align ?? "left"
            };${col.widthPx ? `width:${col.widthPx}px;` : ""}">${escapeHtml(
              col.label
            )}</th>`
        )
        .join("");

      const bodyRows = sec.rows
        .map((row, rIdx) => {
          if (row.isSectionHeader) {
            return `<tr><td colspan="${colSpan}" style="background:#E2E8F0;color:#0F172A;font-weight:bold;font-size:11px;padding:6px 10px;border:1px solid #CBD5E1;">${escapeHtml(
              row.cells[0]?.value ?? ""
            )}</td></tr>`;
          }
          const bg = rIdx % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
          const tds = row.cells
            .map((cell, cIdx) => {
              const align = cell.align ?? sec.columns[cIdx]?.align ?? "left";
              const color =
                cell.tone === "positive"
                  ? "#047857"
                  : cell.tone === "negative"
                    ? "#BE123C"
                    : cell.tone === "muted"
                      ? "#64748B"
                      : "#0F172A";
              const weight =
                cell.tone === "bold" ||
                cell.tone === "positive" ||
                cell.tone === "negative"
                  ? "bold"
                  : "normal";
              return `<td style="background:${bg};color:${color};font-weight:${weight};font-size:11px;padding:6px 10px;border:1px solid #E2E8F0;text-align:${align};mso-number-format:'\\@';">${escapeHtml(
                cell.value
              )}</td>`;
            })
            .join("");
          return `<tr>${tds}</tr>`;
        })
        .join("");

      return `
        <tr><td colspan="${maxCols}" style="height:10px;border:none;"></td></tr>
        <tr><td colspan="${colSpan}" style="background:#0F172A;color:#FFFFFF;font-weight:bold;font-size:12px;padding:7px 10px;border:1px solid #0F172A;">${escapeHtml(
          sec.title
        )}</td></tr>
        <tr>${headCells}</tr>
        ${bodyRows}
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="UTF-8" />
  <style>
    body { font-family: Calibri, Arial, sans-serif; color: #0F172A; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <table>
    <tr>
      <td colspan="${maxCols}" style="background:#0F172A;color:#FFFFFF;font-size:16px;font-weight:bold;padding:12px 12px 4px 12px;border:none;">
        ${escapeHtml(params.reportTitle)}
      </td>
    </tr>
    <tr>
      <td colspan="${maxCols}" style="background:#0F172A;color:#CBD5E1;font-size:11px;padding:0 12px 10px 12px;border:none;">
        ${escapeHtml(params.subtitle)}
      </td>
    </tr>
    ${metaHtml}
    ${sectionsHtml}
    <tr><td colspan="${maxCols}" style="height:10px;border:none;"></td></tr>
    <tr>
      <td colspan="${maxCols}" style="font-size:10px;color:#64748B;border:none;padding:4px 2px;">
        Generated by EquiLens Enterprise — Multi-Source Verified IDX Quantitative Research Platform (Non-Transactional).
      </td>
    </tr>
  </table>
</body>
</html>`;

  const blob = new Blob(["\uFEFF" + html], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const cleanName = params.filename.replace(/\.(csv|xls|xlsx)$/i, "");
  link.download = `${cleanName}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportComparisonMatrixExcel(
  matrix: EvaluatedComparisonMatrix,
  activeTickers: string[]
): void {
  const columns: ExcelTableColumn[] = [
    { label: "Indikator Fundamental", align: "left", widthPx: 220 },
    { label: "Rumus / Metodologi", align: "left", widthPx: 190 },
    ...matrix.columns.map((c) => ({
      label:
        c.livePrice !== null
          ? `${c.label} (${formatRupiah(c.livePrice)})`
          : c.label,
      align: "right" as const,
      widthPx: 135,
    })),
    { label: "Unggul", align: "center", widthPx: 110 },
  ];

  const rows: ExcelTableRow[] = [];
  for (const group of matrix.categories) {
    rows.push({
      isSectionHeader: true,
      cells: [
        {
          value: `${group.category.numberLabel} ${group.category.title}${
            group.winnerLabel ? ` — Unggul: ${group.winnerLabel}` : ""
          }`,
        },
      ],
    });
    for (const row of group.rows) {
      const winnerLabels = row.winnerColumnIds
        .map((id) => matrix.columns.find((c) => c.id === id)?.label ?? id)
        .join(" / ");
      rows.push({
        cells: [
          { value: row.metric.label, tone: "bold", align: "left" },
          { value: row.metric.formula, tone: "muted", align: "left" },
          ...matrix.columns.map((c) => {
            const cell = row.cells[c.id];
            if (!cell) {
              return { value: "—", tone: "muted" as const, align: "right" as const };
            }
            const tone: "positive" | "negative" | "muted" | undefined =
              cell.isNotApplicable
                ? "muted"
                : cell.isWinner
                  ? "positive"
                  : cell.isWarning
                    ? "negative"
                    : undefined;
            return {
              value: cell.formattedValue,
              tone,
              align: "right" as const,
            };
          }),
          {
            value: winnerLabels || "—",
            tone: winnerLabels ? "positive" : "muted",
            align: "center",
          },
        ],
      });
    }
  }

  const summaryWinners = [
    matrix.overallSummary.valuasiWinner
      ? `Valuasi: ${matrix.overallSummary.valuasiWinner}`
      : null,
    matrix.overallSummary.profitabilitasWinner
      ? `Profitabilitas: ${matrix.overallSummary.profitabilitasWinner}`
      : null,
    matrix.overallSummary.kesehatanWinner
      ? `Kesehatan: ${matrix.overallSummary.kesehatanWinner}`
      : null,
    matrix.overallSummary.dividenWinner
      ? `Dividen: ${matrix.overallSummary.dividenWinner}`
      : null,
  ]
    .filter(Boolean)
    .join(" • ");

  downloadFormattedExcel({
    filename: `equilens-komparasi-${activeTickers.join("-")}`,
    reportTitle: "EquiLens — Equity Fundamental Comparison Matrix",
    subtitle: `Multi-Source Verified IDX Quantitative Research (${activeTickers.join(" vs ")})`,
    metadata: [
      { label: "Emiten Aktif", value: activeTickers.join(", ") },
      {
        label: "Cakupan Indikator",
        value: `${matrix.visibleMetrics}/${matrix.totalMetrics} Rasio`,
      },
      { label: "Waktu Sinkronisasi", value: matrix.generatedAt },
      ...(summaryWinners
        ? [{ label: "Ringkasan Keunggulan", value: summaryWinners }]
        : []),
    ],
    sections: [
      {
        title: "MATRIKS KOMPARASI 30 INDIKATOR FUNDAMENTAL (BEI / IDX)",
        columns,
        rows,
      },
    ],
  });
}

export function downloadExcelCsv(csvBody: string, filename: string): void {
  if (typeof window === "undefined") return;
  const bomCsv = "\uFEFF" + csvBody;
  const blob = new Blob([bomCsv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
