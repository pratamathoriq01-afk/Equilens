/**
 * 34 Pure-Math Overlay Indicators:
 *   - 20 Moving Averages & Trend Overlays
 *   - 14 Channels, Bands & Support/Resistance
 */

import type { ChartOhlcvBar } from "@/types/fundamental";
import type { IndicatorComputeFn, IndicatorComputeResult } from "./types";
import {
  calcALMA,
  calcATR,
  calcDEMA,
  calcEMA,
  calcHMA,
  calcHighest,
  calcKAMA,
  calcLSMA,
  calcLowest,
  calcRMA,
  calcSMA,
  calcStdev,
  calcTEMA,
  calcWMA,
  calcZLEMA,
  closesOf,
  highsOf,
  hl2Of,
  hlc3Of,
  lowsOf,
  toLinePoints,
  volsOf,
  type NumSeries,
} from "./mathCore";

function singleLine(
  id: string,
  label: string,
  bars: ChartOhlcvBar[],
  vals: NumSeries,
  color: string,
  lineWidth: 1 | 2 | 3 = 2,
  dashed = false
): IndicatorComputeResult {
  return {
    series: [
      {
        id,
        label,
        kind: "line",
        color,
        lineWidth,
        dashed,
        points: toLinePoints(bars, vals),
      },
    ],
  };
}

function getPivotBase(bars: ChartOhlcvBar[]): { h: number; l: number; c: number } | null {
  if (bars.length < 5) return null;
  const win = bars.slice(-Math.min(22, bars.length - 1), -1);
  if (win.length === 0) return null;
  let h = -Infinity;
  let l = Infinity;
  for (const b of win) {
    if (b.high > h) h = b.high;
    if (b.low < l) l = b.low;
  }
  const c = win[win.length - 1].close;
  if (!Number.isFinite(h) || !Number.isFinite(l) || h <= 0) return null;
  return { h, l, c };
}

export const OVERLAY_COMPUTERS: Record<string, IndicatorComputeFn> = {
  // === 1–20: Moving Averages & Trend Overlays ===
  sma: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("sma", `SMA(${len})`, bars, calcSMA(closesOf(bars), len), color);
  },

  ema: (bars, p, color) => {
    const len = p.period ?? 21;
    return singleLine("ema", `EMA(${len})`, bars, calcEMA(closesOf(bars), len), color);
  },

  wma: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("wma", `WMA(${len})`, bars, calcWMA(closesOf(bars), len), color);
  },

  hma: (bars, p, color) => {
    const len = p.period ?? 16;
    return singleLine("hma", `HMA(${len})`, bars, calcHMA(closesOf(bars), len), color);
  },

  dema: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("dema", `DEMA(${len})`, bars, calcDEMA(closesOf(bars), len), color);
  },

  tema: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("tema", `TEMA(${len})`, bars, calcTEMA(closesOf(bars), len), color);
  },

  smma: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("smma", `SMMA(${len})`, bars, calcRMA(closesOf(bars), len), color);
  },

  vwma: (bars, p, color) => {
    const len = Math.max(1, Math.round(p.period ?? 20));
    const closes = closesOf(bars);
    const vols = volsOf(bars);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len - 1; i < bars.length; i++) {
      let pv = 0;
      let vSum = 0;
      for (let j = i - len + 1; j <= i; j++) {
        const v = Math.max(vols[j], 1);
        pv += closes[j] * v;
        vSum += v;
      }
      out[i] = vSum > 0 ? pv / vSum : closes[i];
    }
    return singleLine("vwma", `VWMA(${len})`, bars, out, color);
  },

  kama: (bars, p, color) => {
    const len = p.period ?? 10;
    return singleLine("kama", `KAMA(${len})`, bars, calcKAMA(closesOf(bars), len), color);
  },

  zlema: (bars, p, color) => {
    const len = p.period ?? 20;
    return singleLine("zlema", `ZLEMA(${len})`, bars, calcZLEMA(closesOf(bars), len), color);
  },

  alma: (bars, p, color) => {
    const len = p.period ?? 14;
    const offset = p.offset ?? 0.85;
    const sigma = p.sigma ?? 6;
    return singleLine("alma", `ALMA(${len})`, bars, calcALMA(closesOf(bars), len, offset, sigma), color);
  },

  lsma: (bars, p, color) => {
    const len = p.period ?? 25;
    return singleLine("lsma", `LSMA(${len})`, bars, calcLSMA(closesOf(bars), len).values, color);
  },

  mcginley: (bars, p, color) => {
    const len = Math.max(2, p.period ?? 14);
    const closes = closesOf(bars);
    const out: NumSeries = new Array(bars.length).fill(null);
    if (bars.length > 0) {
      out[0] = closes[0];
      for (let i = 1; i < bars.length; i++) {
        const prev = out[i - 1] ?? closes[i];
        const ratio = prev > 0 ? closes[i] / prev : 1;
        const denom = Math.max(0.01, len * Math.pow(ratio, 4));
        out[i] = prev + (closes[i] - prev) / denom;
      }
    }
    return singleLine("mcginley", `McGinley(${len})`, bars, out, color);
  },

  tma: (bars, p, color) => {
    const len = Math.max(2, Math.round(p.period ?? 20));
    const half = Math.ceil((len + 1) / 2);
    const s1 = calcSMA(closesOf(bars), half);
    const s2 = calcSMA(s1, half);
    return singleLine("tma", `TMA(${len})`, bars, s2, color);
  },

  ema_ribbon: (bars, p) => {
    const base = Math.max(3, Math.round(p.period ?? 8));
    const closes = closesOf(bars);
    const periods = [base, base + 5, base + 13, base + 26, base + 47];
    const colors = ["#38BDF8", "#60A5FA", "#818CF8", "#A78BFA", "#C084FC"];
    return {
      series: periods.map((len, idx) => ({
        id: `ribbon_${len}`,
        label: `EMA ${len}`,
        kind: "line",
        color: colors[idx],
        lineWidth: 1,
        points: toLinePoints(bars, calcEMA(closes, len)),
      })),
    };
  },

  golden_cross: (bars, p) => {
    const fast = Math.round(p.fast ?? 50);
    const slow = Math.round(p.slow ?? 200);
    const closes = closesOf(bars);
    return {
      series: [
        {
          id: "gc_fast",
          label: `SMA ${fast}`,
          kind: "line",
          color: "#F59E0B",
          lineWidth: 2,
          points: toLinePoints(bars, calcSMA(closes, fast)),
        },
        {
          id: "gc_slow",
          label: `SMA ${slow}`,
          kind: "line",
          color: "#3B82F6",
          lineWidth: 2,
          points: toLinePoints(bars, calcSMA(closes, slow)),
        },
      ],
    };
  },

  supertrend: (bars, p) => {
    const len = Math.round(p.period ?? 10);
    const mult = p.multiplier ?? 3;
    const atr = calcATR(bars, len);
    const bull: NumSeries = new Array(bars.length).fill(null);
    const bear: NumSeries = new Array(bars.length).fill(null);

    let finalUpper = 0;
    let finalLower = 0;
    let trend = 1; // 1 = up, -1 = down

    for (let i = 0; i < bars.length; i++) {
      const a = atr[i];
      if (a === null) continue;
      const hl2 = (bars[i].high + bars[i].low) / 2;
      const basicUpper = hl2 + mult * a;
      const basicLower = hl2 - mult * a;

      if (i === 0 || atr[i - 1] === null) {
        finalUpper = basicUpper;
        finalLower = basicLower;
      } else {
        finalUpper =
          basicUpper < finalUpper || bars[i - 1].close > finalUpper
            ? basicUpper
            : finalUpper;
        finalLower =
          basicLower > finalLower || bars[i - 1].close < finalLower
            ? basicLower
            : finalLower;
      }

      if (trend === 1 && bars[i].close < finalLower) {
        trend = -1;
      } else if (trend === -1 && bars[i].close > finalUpper) {
        trend = 1;
      }

      if (trend === 1) bull[i] = finalLower;
      else bear[i] = finalUpper;
    }

    return {
      series: [
        {
          id: "st_bull",
          label: "SuperTrend Up",
          kind: "line",
          color: "#10B981",
          lineWidth: 2,
          points: toLinePoints(bars, bull),
        },
        {
          id: "st_bear",
          label: "SuperTrend Down",
          kind: "line",
          color: "#F43F5E",
          lineWidth: 2,
          points: toLinePoints(bars, bear),
        },
      ],
    };
  },

  psar: (bars, p, color) => {
    const step = p.step ?? 0.02;
    const maxStep = p.maxStep ?? 0.2;
    const out: NumSeries = new Array(bars.length).fill(null);
    if (bars.length < 3) return singleLine("psar", "PSAR", bars, out, color, 1, true);

    let isUp = bars[1].close >= bars[0].close;
    let af = step;
    let ep = isUp ? bars[0].high : bars[0].low;
    let sar = isUp ? bars[0].low : bars[0].high;

    for (let i = 1; i < bars.length; i++) {
      sar = sar + af * (ep - sar);
      if (isUp) {
        sar = Math.min(sar, bars[i - 1].low, i >= 2 ? bars[i - 2].low : bars[i - 1].low);
        if (bars[i].low < sar) {
          isUp = false;
          sar = ep;
          ep = bars[i].low;
          af = step;
        } else if (bars[i].high > ep) {
          ep = bars[i].high;
          af = Math.min(maxStep, af + step);
        }
      } else {
        sar = Math.max(sar, bars[i - 1].high, i >= 2 ? bars[i - 2].high : bars[i - 1].high);
        if (bars[i].high > sar) {
          isUp = true;
          sar = ep;
          ep = bars[i].high;
          af = step;
        } else if (bars[i].low < ep) {
          ep = bars[i].low;
          af = Math.min(maxStep, af + step);
        }
      }
      out[i] = sar;
    }

    return singleLine("psar", "Parabolic SAR", bars, out, color, 1, true);
  },

  ichimoku: (bars, p) => {
    const conv = Math.round(p.tenkan ?? 9);
    const base = Math.round(p.kijun ?? 26);
    const spanB = Math.round(p.senkouB ?? 52);
    const highs = highsOf(bars);
    const lows = lowsOf(bars);

    const hiConv = calcHighest(highs, conv);
    const loConv = calcLowest(lows, conv);
    const hiBase = calcHighest(highs, base);
    const loBase = calcLowest(lows, base);
    const hiB = calcHighest(highs, spanB);
    const loB = calcLowest(lows, spanB);

    const tenkan: NumSeries = bars.map((_, i) =>
      hiConv[i] !== null && loConv[i] !== null ? (hiConv[i]! + loConv[i]!) / 2 : null
    );
    const kijun: NumSeries = bars.map((_, i) =>
      hiBase[i] !== null && loBase[i] !== null ? (hiBase[i]! + loBase[i]!) / 2 : null
    );
    const senkouA: NumSeries = bars.map((_, i) =>
      tenkan[i] !== null && kijun[i] !== null ? (tenkan[i]! + kijun[i]!) / 2 : null
    );
    const senkouB: NumSeries = bars.map((_, i) =>
      hiB[i] !== null && loB[i] !== null ? (hiB[i]! + loB[i]!) / 2 : null
    );

    return {
      series: [
        { id: "ichi_tenkan", label: "Tenkan", kind: "line", color: "#38BDF8", lineWidth: 1, points: toLinePoints(bars, tenkan) },
        { id: "ichi_kijun", label: "Kijun", kind: "line", color: "#F43F5E", lineWidth: 1, points: toLinePoints(bars, kijun) },
        { id: "ichi_sa", label: "Senkou A", kind: "line", color: "#10B981", lineWidth: 1, dashed: true, points: toLinePoints(bars, senkouA) },
        { id: "ichi_sb", label: "Senkou B", kind: "line", color: "#F59E0B", lineWidth: 1, dashed: true, points: toLinePoints(bars, senkouB) },
      ],
    };
  },

  alligator: (bars) => {
    const hl2 = hl2Of(bars);
    return {
      series: [
        { id: "alli_jaw", label: "Jaw (13)", kind: "line", color: "#3B82F6", lineWidth: 1, points: toLinePoints(bars, calcRMA(hl2, 13)) },
        { id: "alli_teeth", label: "Teeth (8)", kind: "line", color: "#F43F5E", lineWidth: 1, points: toLinePoints(bars, calcRMA(hl2, 8)) },
        { id: "alli_lips", label: "Lips (5)", kind: "line", color: "#10B981", lineWidth: 1, points: toLinePoints(bars, calcRMA(hl2, 5)) },
      ],
    };
  },

  // === 21–34: Channels, Bands & Support/Resistance ===
  bb: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const mult = p.multiplier ?? 2;
    const closes = closesOf(bars);
    const mid = calcSMA(closes, len);
    const sd = calcStdev(closes, len);
    const up: NumSeries = mid.map((m, i) => (m !== null && sd[i] !== null ? m + mult * sd[i]! : null));
    const lo: NumSeries = mid.map((m, i) => (m !== null && sd[i] !== null ? Math.max(0, m - mult * sd[i]!) : null));
    return {
      series: [
        { id: "bb_up", label: "BB Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "bb_mid", label: "BB Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, mid) },
        { id: "bb_lo", label: "BB Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  keltner: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const mult = p.multiplier ?? 2;
    const mid = calcEMA(closesOf(bars), len);
    const atr = calcATR(bars, len);
    const up = mid.map((m, i) => (m !== null && atr[i] !== null ? m + mult * atr[i]! : null));
    const lo = mid.map((m, i) => (m !== null && atr[i] !== null ? Math.max(0, m - mult * atr[i]!) : null));
    return {
      series: [
        { id: "kc_up", label: "KC Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "kc_mid", label: "KC Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, mid) },
        { id: "kc_lo", label: "KC Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  donchian: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const up = calcHighest(highsOf(bars), len);
    const lo = calcLowest(lowsOf(bars), len);
    const mid = up.map((u, i) => (u !== null && lo[i] !== null ? (u + lo[i]!) / 2 : null));
    return {
      series: [
        { id: "dc_up", label: "DC High", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, up) },
        { id: "dc_mid", label: "DC Mid", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, mid) },
        { id: "dc_lo", label: "DC Low", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, lo) },
      ],
    };
  },

  envelopes: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const pct = (p.percent ?? 5) / 100;
    const mid = calcSMA(closesOf(bars), len);
    const up = mid.map((m) => (m !== null ? m * (1 + pct) : null));
    const lo = mid.map((m) => (m !== null ? m * (1 - pct) : null));
    return {
      series: [
        { id: "env_up", label: "Env Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "env_mid", label: "Env Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, mid) },
        { id: "env_lo", label: "Env Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  price_channel: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const up = calcHighest(highsOf(bars), len);
    const lo = calcLowest(lowsOf(bars), len);
    return {
      series: [
        { id: "pc_up", label: "PC High", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, up) },
        { id: "pc_lo", label: "PC Low", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, lo) },
      ],
    };
  },

  accel_bands: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const rawUp: NumSeries = bars.map((b) => {
      const denom = b.high + b.low;
      return denom > 0 ? b.high * (1 + (4 * (b.high - b.low)) / denom) : b.high;
    });
    const rawLo: NumSeries = bars.map((b) => {
      const denom = b.high + b.low;
      return denom > 0 ? Math.max(0, b.low * (1 - (4 * (b.high - b.low)) / denom)) : b.low;
    });
    const up = calcSMA(rawUp, len);
    const mid = calcSMA(closesOf(bars), len);
    const lo = calcSMA(rawLo, len);
    return {
      series: [
        { id: "ab_up", label: "AB Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "ab_mid", label: "AB Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, mid) },
        { id: "ab_lo", label: "AB Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  linreg_channel: (bars, p, color) => {
    const len = Math.round(p.period ?? 50);
    const mult = p.multiplier ?? 2;
    const { values, stdErrs } = calcLSMA(closesOf(bars), len);
    const up = values.map((v, i) => (v !== null && stdErrs[i] !== null ? v + mult * stdErrs[i]! : null));
    const lo = values.map((v, i) => (v !== null && stdErrs[i] !== null ? Math.max(0, v - mult * stdErrs[i]!) : null));
    return {
      series: [
        { id: "lrc_up", label: "LR Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "lrc_mid", label: "LR Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, values) },
        { id: "lrc_lo", label: "LR Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  stderr_bands: (bars, p, color) => {
    const len = Math.round(p.period ?? 21);
    const mult = p.multiplier ?? 2;
    const { values, stdErrs } = calcLSMA(closesOf(bars), len);
    const smoothMid = calcSMA(values, 3);
    const smoothErr = calcSMA(stdErrs, 3);
    const up = smoothMid.map((v, i) => (v !== null && smoothErr[i] !== null ? v + mult * smoothErr[i]! : null));
    const lo = smoothMid.map((v, i) => (v !== null && smoothErr[i] !== null ? Math.max(0, v - mult * smoothErr[i]!) : null));
    return {
      series: [
        { id: "seb_up", label: "SE Upper", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "seb_mid", label: "SE Mid", kind: "line", color, lineWidth: 1, points: toLinePoints(bars, smoothMid) },
        { id: "seb_lo", label: "SE Lower", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  vwap: (bars, _p, color) => {
    const out: NumSeries = [];
    let cumPV = 0;
    let cumV = 0;
    for (const b of bars) {
      const tp = (b.high + b.low + b.close) / 3;
      const v = Math.max(b.volume, 1);
      cumPV += tp * v;
      cumV += v;
      out.push(cumPV / cumV);
    }
    return singleLine("vwap", "VWAP", bars, out, color, 2, true);
  },

  vwap_bands: (bars, p, color) => {
    const mult = p.multiplier ?? 1.5;
    const mid: NumSeries = [];
    const up: NumSeries = [];
    const lo: NumSeries = [];
    let cumPV = 0;
    let cumV = 0;
    let cumPV2 = 0;
    for (const b of bars) {
      const tp = (b.high + b.low + b.close) / 3;
      const v = Math.max(b.volume, 1);
      cumPV += tp * v;
      cumPV2 += tp * tp * v;
      cumV += v;
      const mean = cumPV / cumV;
      const variance = Math.max(0, cumPV2 / cumV - mean * mean);
      const sd = Math.sqrt(variance);
      mid.push(mean);
      up.push(mean + mult * sd);
      lo.push(Math.max(0, mean - mult * sd));
    }
    return {
      series: [
        { id: "vb_up", label: "VWAP +σ", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, up) },
        { id: "vb_mid", label: "VWAP", kind: "line", color, lineWidth: 2, points: toLinePoints(bars, mid) },
        { id: "vb_lo", label: "VWAP -σ", kind: "line", color, lineWidth: 1, dashed: true, points: toLinePoints(bars, lo) },
      ],
    };
  },

  pivot_classic: (bars) => {
    const base = getPivotBase(bars);
    if (!base) return { series: [] };
    const p = (base.h + base.l + base.c) / 3;
    const r1 = 2 * p - base.l;
    const s1 = 2 * p - base.h;
    const r2 = p + (base.h - base.l);
    const s2 = Math.max(1, p - (base.h - base.l));
    return {
      series: [
        { id: "piv_r2", label: "R2", kind: "price_line", color: "#FB7185", dashed: true, priceValue: Math.round(r2) },
        { id: "piv_r1", label: "R1", kind: "price_line", color: "#F43F5E", dashed: true, priceValue: Math.round(r1) },
        { id: "piv_p", label: "Pivot P", kind: "price_line", color: "#94A3B8", dashed: true, priceValue: Math.round(p) },
        { id: "piv_s1", label: "S1", kind: "price_line", color: "#10B981", dashed: true, priceValue: Math.round(s1) },
        { id: "piv_s2", label: "S2", kind: "price_line", color: "#34D399", dashed: true, priceValue: Math.round(s2) },
      ],
    };
  },

  pivot_fib: (bars) => {
    const base = getPivotBase(bars);
    if (!base) return { series: [] };
    const p = (base.h + base.l + base.c) / 3;
    const diff = base.h - base.l;
    return {
      series: [
        { id: "fp_r2", label: "Fib R2 (61.8%)", kind: "price_line", color: "#FB7185", dashed: true, priceValue: Math.round(p + 0.618 * diff) },
        { id: "fp_r1", label: "Fib R1 (38.2%)", kind: "price_line", color: "#F59E0B", dashed: true, priceValue: Math.round(p + 0.382 * diff) },
        { id: "fp_p", label: "Fib Pivot", kind: "price_line", color: "#94A3B8", dashed: true, priceValue: Math.round(p) },
        { id: "fp_s1", label: "Fib S1 (38.2%)", kind: "price_line", color: "#38BDF8", dashed: true, priceValue: Math.round(p - 0.382 * diff) },
        { id: "fp_s2", label: "Fib S2 (61.8%)", kind: "price_line", color: "#10B981", dashed: true, priceValue: Math.round(Math.max(1, p - 0.618 * diff)) },
      ],
    };
  },

  pivot_camarilla: (bars) => {
    const base = getPivotBase(bars);
    if (!base) return { series: [] };
    const diff = base.h - base.l;
    return {
      series: [
        { id: "cam_r4", label: "Cam R4", kind: "price_line", color: "#F43F5E", dashed: true, priceValue: Math.round(base.c + (diff * 1.1) / 2) },
        { id: "cam_r3", label: "Cam R3", kind: "price_line", color: "#FB7185", dashed: true, priceValue: Math.round(base.c + (diff * 1.1) / 4) },
        { id: "cam_s3", label: "Cam S3", kind: "price_line", color: "#34D399", dashed: true, priceValue: Math.round(Math.max(1, base.c - (diff * 1.1) / 4)) },
        { id: "cam_s4", label: "Cam S4", kind: "price_line", color: "#10B981", dashed: true, priceValue: Math.round(Math.max(1, base.c - (diff * 1.1) / 2)) },
      ],
    };
  },

  fractals: (bars) => {
    const swHigh: NumSeries = new Array(bars.length).fill(null);
    const swLow: NumSeries = new Array(bars.length).fill(null);
    let lastHi: number | null = null;
    let lastLo: number | null = null;
    for (let i = 2; i < bars.length - 2; i++) {
      const h = bars[i].high;
      const l = bars[i].low;
      if (h > bars[i - 1].high && h > bars[i - 2].high && h > bars[i + 1].high && h > bars[i + 2].high) {
        lastHi = h;
      }
      if (l < bars[i - 1].low && l < bars[i - 2].low && l < bars[i + 1].low && l < bars[i + 2].low) {
        lastLo = l;
      }
      swHigh[i] = lastHi;
      swLow[i] = lastLo;
    }
    if (bars.length >= 2) {
      swHigh[bars.length - 2] = lastHi;
      swHigh[bars.length - 1] = lastHi;
      swLow[bars.length - 2] = lastLo;
      swLow[bars.length - 1] = lastLo;
    }
    const _unused = hlc3Of(bars);
    void _unused;
    return {
      series: [
        { id: "frac_hi", label: "Fractal High", kind: "line", color: "#F43F5E", lineWidth: 1, dashed: true, points: toLinePoints(bars, swHigh) },
        { id: "frac_lo", label: "Fractal Low", kind: "line", color: "#10B981", lineWidth: 1, dashed: true, points: toLinePoints(bars, swLow) },
      ],
    };
  },
};
