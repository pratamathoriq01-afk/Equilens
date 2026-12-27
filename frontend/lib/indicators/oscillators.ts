/**
 * 54 Pure-Math Sub-Pane Indicators:
 *   - 24 Momentum & Oscillators
 *   - 10 Trend Strength & Directional
 *   - 8 Volatility Indicators
 *   - 12 Volume & Money Flow Indicators
 */

import type { ChartOhlcvBar } from "@/types/fundamental";
import type {
  IndicatorComputeFn,
  IndicatorComputeResult,
  IndicatorHistogramPoint,
} from "./types";
import {
  calcATR,
  calcEMA,
  calcHighest,
  calcLSMA,
  calcLowest,
  calcRMA,
  calcSMA,
  calcStdev,
  calcTrueRange,
  closesOf,
  highsOf,
  hl2Of,
  hlc3Of,
  lowsOf,
  toLinePoints,
  volsOf,
  type NumSeries,
} from "./mathCore";

function calcRSISeries(src: NumSeries, period = 14): NumSeries {
  const n = src.length;
  const p = Math.max(2, Math.round(period));
  const gains: NumSeries = new Array(n).fill(null);
  const losses: NumSeries = new Array(n).fill(null);
  for (let i = 1; i < n; i++) {
    if (src[i] === null || src[i - 1] === null) continue;
    const d = src[i]! - src[i - 1]!;
    gains[i] = d > 0 ? d : 0;
    losses[i] = d < 0 ? -d : 0;
  }
  const avgG = calcRMA(gains, p);
  const avgL = calcRMA(losses, p);
  return src.map((_, i) => {
    if (avgG[i] === null || avgL[i] === null) return null;
    if (avgL[i] === 0) return 100;
    return 100 - 100 / (1 + avgG[i]! / avgL[i]!);
  });
}

function toHistogram(
  bars: ChartOhlcvBar[],
  vals: NumSeries,
  posColor = "rgba(16, 185, 129, 0.72)",
  negColor = "rgba(244, 63, 94, 0.72)"
): IndicatorHistogramPoint[] {
  const out: IndicatorHistogramPoint[] = [];
  for (let i = 0; i < bars.length; i++) {
    const v = vals[i];
    if (v !== null && Number.isFinite(v)) {
      out.push({
        time: bars[i].time,
        value: Math.round(v * 1000) / 1000,
        color: v >= 0 ? posColor : negColor,
      });
    }
  }
  return out;
}

function paneLine(
  id: string,
  label: string,
  bars: ChartOhlcvBar[],
  vals: NumSeries,
  color: string,
  refLines?: { value: number; color: string; label?: string }[]
): IndicatorComputeResult {
  return {
    series: [
      {
        id,
        label,
        kind: "line",
        color,
        lineWidth: 2,
        points: toLinePoints(bars, vals, 3),
      },
    ],
    refLines,
  };
}

export const OSCILLATOR_COMPUTERS: Record<string, IndicatorComputeFn> = {
  // === 1–24: Momentum & Oscillators ===
  rsi: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    return paneLine("rsi", `RSI(${len})`, bars, calcRSISeries(closesOf(bars), len), color, [
      { value: 70, color: "#F43F5E", label: "OB 70" },
      { value: 30, color: "#10B981", label: "OS 30" },
    ]);
  },

  stoch: (bars, p) => {
    const kLen = Math.round(p.kPeriod ?? 14);
    const dLen = Math.round(p.dPeriod ?? 3);
    const hi = calcHighest(highsOf(bars), kLen);
    const lo = calcLowest(lowsOf(bars), kLen);
    const kRaw: NumSeries = bars.map((b, i) => {
      if (hi[i] === null || lo[i] === null) return null;
      const span = hi[i]! - lo[i]!;
      return span > 0 ? ((b.close - lo[i]!) / span) * 100 : 50;
    });
    const kSmooth = calcSMA(kRaw, 3);
    const dLine = calcSMA(kSmooth, dLen);
    return {
      series: [
        { id: "st_k", label: "%K", kind: "line", color: "#38BDF8", lineWidth: 2, points: toLinePoints(bars, kSmooth) },
        { id: "st_d", label: "%D", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, dLine) },
      ],
      refLines: [
        { value: 80, color: "#F43F5E" },
        { value: 20, color: "#10B981" },
      ],
    };
  },

  stoch_rsi: (bars, p) => {
    const rsiLen = Math.round(p.period ?? 14);
    const rsi = calcRSISeries(closesOf(bars), rsiLen);
    const stochRsi: NumSeries = new Array(bars.length).fill(null);
    for (let i = rsiLen - 1; i < bars.length; i++) {
      let hi = -Infinity;
      let lo = Infinity;
      let ok = true;
      for (let j = i - rsiLen + 1; j <= i; j++) {
        if (rsi[j] === null) {
          ok = false;
          break;
        }
        if (rsi[j]! > hi) hi = rsi[j]!;
        if (rsi[j]! < lo) lo = rsi[j]!;
      }
      if (ok) {
        const span = hi - lo;
        stochRsi[i] = span > 0 ? ((rsi[i]! - lo) / span) * 100 : 50;
      }
    }
    const k = calcSMA(stochRsi, 3);
    const d = calcSMA(k, 3);
    return {
      series: [
        { id: "srsi_k", label: "StochRSI K", kind: "line", color: "#38BDF8", lineWidth: 2, points: toLinePoints(bars, k) },
        { id: "srsi_d", label: "StochRSI D", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, d) },
      ],
      refLines: [{ value: 80, color: "#F43F5E" }, { value: 20, color: "#10B981" }],
    };
  },

  macd: (bars, p) => {
    const fast = Math.round(p.fast ?? 12);
    const slow = Math.round(p.slow ?? 26);
    const sig = Math.round(p.signal ?? 9);
    const closes = closesOf(bars);
    const ef = calcEMA(closes, fast);
    const es = calcEMA(closes, slow);
    const macd: NumSeries = bars.map((_, i) =>
      ef[i] !== null && es[i] !== null ? ef[i]! - es[i]! : null
    );
    const signal = calcEMA(macd, sig);
    const hist: NumSeries = bars.map((_, i) =>
      macd[i] !== null && signal[i] !== null ? macd[i]! - signal[i]! : null
    );
    return {
      series: [
        { id: "macd_hist", label: "Hist", kind: "histogram", color: "#10B981", histogram: toHistogram(bars, hist) },
        { id: "macd_line", label: "MACD", kind: "line", color: "#38BDF8", lineWidth: 2, points: toLinePoints(bars, macd) },
        { id: "macd_sig", label: "Signal", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, signal) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  ppo: (bars, p) => {
    const fast = Math.round(p.fast ?? 12);
    const slow = Math.round(p.slow ?? 26);
    const sig = Math.round(p.signal ?? 9);
    const closes = closesOf(bars);
    const ef = calcEMA(closes, fast);
    const es = calcEMA(closes, slow);
    const ppo: NumSeries = bars.map((_, i) =>
      ef[i] !== null && es[i] !== null && es[i]! !== 0 ? ((ef[i]! - es[i]!) / es[i]!) * 100 : null
    );
    const signal = calcEMA(ppo, sig);
    const hist: NumSeries = bars.map((_, i) =>
      ppo[i] !== null && signal[i] !== null ? ppo[i]! - signal[i]! : null
    );
    return {
      series: [
        { id: "ppo_hist", label: "PPO Hist", kind: "histogram", color: "#10B981", histogram: toHistogram(bars, hist) },
        { id: "ppo_line", label: "PPO %", kind: "line", color: "#818CF8", lineWidth: 2, points: toLinePoints(bars, ppo) },
        { id: "ppo_sig", label: "Signal", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, signal) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  cci: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const tp = hlc3Of(bars);
    const sma = calcSMA(tp, len);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len - 1; i < bars.length; i++) {
      const m = sma[i];
      if (m === null) continue;
      let md = 0;
      for (let j = i - len + 1; j <= i; j++) md += Math.abs(tp[j] - m);
      md /= len;
      out[i] = md > 0 ? (tp[i] - m) / (0.015 * md) : 0;
    }
    return paneLine("cci", `CCI(${len})`, bars, out, color, [
      { value: 100, color: "#F43F5E" },
      { value: -100, color: "#10B981" },
    ]);
  },

  willr: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const hi = calcHighest(highsOf(bars), len);
    const lo = calcLowest(lowsOf(bars), len);
    const out: NumSeries = bars.map((b, i) => {
      if (hi[i] === null || lo[i] === null) return null;
      const span = hi[i]! - lo[i]!;
      return span > 0 ? ((hi[i]! - b.close) / span) * -100 : -50;
    });
    return paneLine("willr", `Williams %R(${len})`, bars, out, color, [
      { value: -20, color: "#F43F5E" },
      { value: -80, color: "#10B981" },
    ]);
  },

  mom: (bars, p, color) => {
    const len = Math.round(p.period ?? 10);
    const out: NumSeries = bars.map((b, i) => (i >= len ? b.close - bars[i - len].close : null));
    return paneLine("mom", `Momentum(${len})`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  roc: (bars, p, color) => {
    const len = Math.round(p.period ?? 12);
    const out: NumSeries = bars.map((b, i) => {
      if (i < len || bars[i - len].close === 0) return null;
      return ((b.close - bars[i - len].close) / bars[i - len].close) * 100;
    });
    return paneLine("roc", `ROC(${len}) %`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  ao: (bars) => {
    const hl2 = hl2Of(bars);
    const s5 = calcSMA(hl2, 5);
    const s34 = calcSMA(hl2, 34);
    const ao: NumSeries = bars.map((_, i) =>
      s5[i] !== null && s34[i] !== null ? s5[i]! - s34[i]! : null
    );
    return {
      series: [{ id: "ao", label: "AO", kind: "histogram", color: "#10B981", histogram: toHistogram(bars, ao) }],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  ac: (bars) => {
    const hl2 = hl2Of(bars);
    const s5 = calcSMA(hl2, 5);
    const s34 = calcSMA(hl2, 34);
    const ao: NumSeries = bars.map((_, i) =>
      s5[i] !== null && s34[i] !== null ? s5[i]! - s34[i]! : null
    );
    const aoSma = calcSMA(ao, 5);
    const ac: NumSeries = bars.map((_, i) =>
      ao[i] !== null && aoSma[i] !== null ? ao[i]! - aoSma[i]! : null
    );
    return {
      series: [{ id: "ac", label: "AC", kind: "histogram", color: "#38BDF8", histogram: toHistogram(bars, ac) }],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  uo: (bars, _p, color) => {
    const bp: NumSeries = bars.map((b, i) => {
      const pc = i > 0 ? bars[i - 1].close : b.open;
      return b.close - Math.min(b.low, pc);
    });
    const tr = calcTrueRange(bars);
    const out: NumSeries = new Array(bars.length).fill(null);
    const sumRange = (arr: NumSeries, idx: number, len: number) => {
      let s = 0;
      for (let j = idx - len + 1; j <= idx; j++) s += arr[j] ?? 0;
      return s;
    };
    for (let i = 27; i < bars.length; i++) {
      const a7 = sumRange(bp, i, 7) / Math.max(1e-6, sumRange(tr, i, 7));
      const a14 = sumRange(bp, i, 14) / Math.max(1e-6, sumRange(tr, i, 14));
      const a28 = sumRange(bp, i, 28) / Math.max(1e-6, sumRange(tr, i, 28));
      out[i] = (100 * (4 * a7 + 2 * a14 + a28)) / 7;
    }
    return paneLine("uo", "Ultimate Osc", bars, out, color, [
      { value: 70, color: "#F43F5E" },
      { value: 30, color: "#10B981" },
    ]);
  },

  tsi: (bars, p, color) => {
    const longLen = Math.round(p.long ?? 25);
    const shortLen = Math.round(p.short ?? 13);
    const pc: NumSeries = bars.map((b, i) => (i > 0 ? b.close - bars[i - 1].close : null));
    const apc: NumSeries = pc.map((v) => (v !== null ? Math.abs(v) : null));
    const num = calcEMA(calcEMA(pc, longLen), shortLen);
    const den = calcEMA(calcEMA(apc, longLen), shortLen);
    const tsi: NumSeries = bars.map((_, i) =>
      num[i] !== null && den[i] !== null && den[i]! !== 0 ? (100 * num[i]!) / den[i]! : null
    );
    const sig = calcEMA(tsi, 7);
    return {
      series: [
        { id: "tsi", label: "TSI", kind: "line", color, lineWidth: 2, points: toLinePoints(bars, tsi) },
        { id: "tsi_s", label: "Signal", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, sig) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  trix: (bars, p, color) => {
    const len = Math.round(p.period ?? 15);
    const e3 = calcEMA(calcEMA(calcEMA(closesOf(bars), len), len), len);
    const out: NumSeries = e3.map((v, i) =>
      v !== null && i > 0 && e3[i - 1] !== null && e3[i - 1]! !== 0
        ? ((v - e3[i - 1]!) / e3[i - 1]!) * 100
        : null
    );
    return paneLine("trix", `TRIX(${len})`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  coppock: (bars, _p, color) => {
    const closes = closesOf(bars);
    const roc14: NumSeries = closes.map((c, i) => (i >= 14 && closes[i - 14] > 0 ? ((c - closes[i - 14]) / closes[i - 14]) * 100 : null));
    const roc11: NumSeries = closes.map((c, i) => (i >= 11 && closes[i - 11] > 0 ? ((c - closes[i - 11]) / closes[i - 11]) * 100 : null));
    const sum: NumSeries = closes.map((_, i) => (roc14[i] !== null && roc11[i] !== null ? roc14[i]! + roc11[i]! : null));
    const out = calcEMA(sum, 10);
    return paneLine("coppock", "Coppock Curve", bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  dpo: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const shift = Math.floor(len / 2) + 1;
    const sma = calcSMA(closesOf(bars), len);
    const out: NumSeries = bars.map((b, i) =>
      i >= shift && sma[i - shift] !== null ? b.close - sma[i - shift]! : null
    );
    return paneLine("dpo", `DPO(${len})`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  fisher: (bars, p, color) => {
    const len = Math.round(p.period ?? 9);
    const hl2 = hl2Of(bars);
    const hi = calcHighest(hl2, len);
    const lo = calcLowest(hl2, len);
    const fish: NumSeries = new Array(bars.length).fill(null);
    const trig: NumSeries = new Array(bars.length).fill(null);
    let val = 0;
    let prevFish = 0;
    for (let i = 0; i < bars.length; i++) {
      if (hi[i] === null || lo[i] === null) continue;
      const span = Math.max(1e-6, hi[i]! - lo[i]!);
      let raw = 0.66 * ((hl2[i] - lo[i]!) / span - 0.5) + 0.67 * val;
      raw = Math.max(-0.999, Math.min(0.999, raw));
      val = raw;
      const f = 0.5 * Math.log((1 + raw) / (1 - raw)) + 0.5 * prevFish;
      trig[i] = prevFish;
      fish[i] = f;
      prevFish = f;
    }
    return {
      series: [
        { id: "fish", label: "Fisher", kind: "line", color, lineWidth: 2, points: toLinePoints(bars, fish, 3) },
        { id: "fish_t", label: "Trigger", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, trig, 3) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  cmo: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let up = 0;
      let dn = 0;
      for (let j = i - len + 1; j <= i; j++) {
        const d = bars[j].close - bars[j - 1].close;
        if (d > 0) up += d;
        else dn += -d;
      }
      const tot = up + dn;
      out[i] = tot > 0 ? ((up - dn) / tot) * 100 : 0;
    }
    return paneLine("cmo", `CMO(${len})`, bars, out, color, [
      { value: 50, color: "#F43F5E" },
      { value: -50, color: "#10B981" },
    ]);
  },

  rvi: (bars, p, color) => {
    const len = Math.round(p.period ?? 10);
    const numRaw: NumSeries = bars.map((b) => b.close - b.open);
    const denRaw: NumSeries = bars.map((b) => Math.max(1e-6, b.high - b.low));
    const sNum = calcSMA(numRaw, len);
    const sDen = calcSMA(denRaw, len);
    const rvi: NumSeries = bars.map((_, i) =>
      sNum[i] !== null && sDen[i] !== null && sDen[i]! > 0 ? sNum[i]! / sDen[i]! : null
    );
    const sig = calcSMA(rvi, 4);
    return {
      series: [
        { id: "rvi", label: "RVI", kind: "line", color, lineWidth: 2, points: toLinePoints(bars, rvi, 3) },
        { id: "rvi_s", label: "Signal", kind: "line", color: "#F43F5E", lineWidth: 1, points: toLinePoints(bars, sig, 3) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  bop: (bars) => {
    const bop: NumSeries = bars.map((b) => {
      const span = b.high - b.low;
      return span > 0 ? (b.close - b.open) / span : 0;
    });
    const smooth = calcSMA(bop, 5);
    return {
      series: [{ id: "bop", label: "BOP", kind: "histogram", color: "#10B981", histogram: toHistogram(bars, smooth) }],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  crsi: (bars, _p, color) => {
    const closes = closesOf(bars);
    const rsi3 = calcRSISeries(closes, 3);
    const streak: NumSeries = new Array(bars.length).fill(0);
    for (let i = 1; i < bars.length; i++) {
      if (closes[i] > closes[i - 1]) streak[i] = Math.max(1, (streak[i - 1] ?? 0) + 1);
      else if (closes[i] < closes[i - 1]) streak[i] = Math.min(-1, (streak[i - 1] ?? 0) - 1);
      else streak[i] = 0;
    }
    const rsiStreak = calcRSISeries(streak, 2);
    const out: NumSeries = bars.map((_, i) =>
      rsi3[i] !== null && rsiStreak[i] !== null ? (rsi3[i]! + rsiStreak[i]!) / 2 : null
    );
    return paneLine("crsi", "Connors RSI", bars, out, color, [
      { value: 80, color: "#F43F5E" },
      { value: 20, color: "#10B981" },
    ]);
  },

  stc: (bars, _p, color) => {
    const closes = closesOf(bars);
    const e23 = calcEMA(closes, 23);
    const e50 = calcEMA(closes, 50);
    const macd: NumSeries = closes.map((_, i) => (e23[i] !== null && e50[i] !== null ? e23[i]! - e50[i]! : null));
    const stc: NumSeries = new Array(bars.length).fill(null);
    for (let i = 10; i < bars.length; i++) {
      let hi = -Infinity;
      let lo = Infinity;
      let ok = true;
      for (let j = i - 9; j <= i; j++) {
        if (macd[j] === null) {
          ok = false;
          break;
        }
        if (macd[j]! > hi) hi = macd[j]!;
        if (macd[j]! < lo) lo = macd[j]!;
      }
      if (ok) {
        const span = hi - lo;
        stc[i] = span > 0 ? ((macd[i]! - lo) / span) * 100 : 50;
      }
    }
    const smooth = calcEMA(stc, 3);
    return paneLine("stc", "Schaff Trend Cycle", bars, smooth, color, [
      { value: 75, color: "#F43F5E" },
      { value: 25, color: "#10B981" },
    ]);
  },

  kdj: (bars, p) => {
    const len = Math.round(p.period ?? 9);
    const hi = calcHighest(highsOf(bars), len);
    const lo = calcLowest(lowsOf(bars), len);
    const kArr: NumSeries = new Array(bars.length).fill(null);
    const dArr: NumSeries = new Array(bars.length).fill(null);
    const jArr: NumSeries = new Array(bars.length).fill(null);
    let k = 50;
    let d = 50;
    for (let i = 0; i < bars.length; i++) {
      if (hi[i] === null || lo[i] === null) continue;
      const span = hi[i]! - lo[i]!;
      const rsv = span > 0 ? ((bars[i].close - lo[i]!) / span) * 100 : 50;
      k = (2 / 3) * k + (1 / 3) * rsv;
      d = (2 / 3) * d + (1 / 3) * k;
      kArr[i] = k;
      dArr[i] = d;
      jArr[i] = 3 * k - 2 * d;
    }
    return {
      series: [
        { id: "kdj_k", label: "K", kind: "line", color: "#38BDF8", lineWidth: 1, points: toLinePoints(bars, kArr) },
        { id: "kdj_d", label: "D", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, dArr) },
        { id: "kdj_j", label: "J", kind: "line", color: "#A78BFA", lineWidth: 2, points: toLinePoints(bars, jArr) },
      ],
      refLines: [{ value: 80, color: "#F43F5E" }, { value: 20, color: "#10B981" }],
    };
  },

  elder_ray: (bars, p) => {
    const len = Math.round(p.period ?? 13);
    const ema = calcEMA(closesOf(bars), len);
    const bull: NumSeries = bars.map((b, i) => (ema[i] !== null ? b.high - ema[i]! : null));
    const bear: NumSeries = bars.map((b, i) => (ema[i] !== null ? b.low - ema[i]! : null));
    return {
      series: [
        { id: "er_bull", label: "Bull Power", kind: "line", color: "#10B981", lineWidth: 2, points: toLinePoints(bars, bull) },
        { id: "er_bear", label: "Bear Power", kind: "line", color: "#F43F5E", lineWidth: 2, points: toLinePoints(bars, bear) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  // === 25–34: Trend Strength & Directional ===
  adx: (bars, p) => {
    const len = Math.round(p.period ?? 14);
    const tr = calcTrueRange(bars);
    const plusDm: NumSeries = bars.map((b, i) => {
      if (i === 0) return 0;
      const up = b.high - bars[i - 1].high;
      const dn = bars[i - 1].low - b.low;
      return up > dn && up > 0 ? up : 0;
    });
    const minusDm: NumSeries = bars.map((b, i) => {
      if (i === 0) return 0;
      const up = b.high - bars[i - 1].high;
      const dn = bars[i - 1].low - b.low;
      return dn > up && dn > 0 ? dn : 0;
    });
    const sTr = calcRMA(tr, len);
    const sPlus = calcRMA(plusDm, len);
    const sMinus = calcRMA(minusDm, len);
    const diPlus: NumSeries = bars.map((_, i) => (sTr[i] && sPlus[i] !== null ? (100 * sPlus[i]!) / sTr[i]! : null));
    const diMinus: NumSeries = bars.map((_, i) => (sTr[i] && sMinus[i] !== null ? (100 * sMinus[i]!) / sTr[i]! : null));
    const dx: NumSeries = bars.map((_, i) => {
      if (diPlus[i] === null || diMinus[i] === null) return null;
      const sum = diPlus[i]! + diMinus[i]!;
      return sum > 0 ? (100 * Math.abs(diPlus[i]! - diMinus[i]!)) / sum : 0;
    });
    const adx = calcRMA(dx, len);
    return {
      series: [
        { id: "adx", label: `ADX(${len})`, kind: "line", color: "#F59E0B", lineWidth: 2, points: toLinePoints(bars, adx) },
        { id: "di_p", label: "+DI", kind: "line", color: "#10B981", lineWidth: 1, points: toLinePoints(bars, diPlus) },
        { id: "di_m", label: "-DI", kind: "line", color: "#F43F5E", lineWidth: 1, points: toLinePoints(bars, diMinus) },
      ],
      refLines: [{ value: 25, color: "#64748B", label: "Trend 25" }],
    };
  },

  aroon: (bars, p) => {
    const len = Math.round(p.period ?? 14);
    const up: NumSeries = new Array(bars.length).fill(null);
    const dn: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let hiIdx = i;
      let loIdx = i;
      for (let j = i - len; j <= i; j++) {
        if (bars[j].high >= bars[hiIdx].high) hiIdx = j;
        if (bars[j].low <= bars[loIdx].low) loIdx = j;
      }
      up[i] = ((len - (i - hiIdx)) / len) * 100;
      dn[i] = ((len - (i - loIdx)) / len) * 100;
    }
    return {
      series: [
        { id: "ar_up", label: "Aroon Up", kind: "line", color: "#10B981", lineWidth: 2, points: toLinePoints(bars, up) },
        { id: "ar_dn", label: "Aroon Down", kind: "line", color: "#F43F5E", lineWidth: 2, points: toLinePoints(bars, dn) },
      ],
      refLines: [{ value: 70, color: "#64748B" }, { value: 30, color: "#64748B" }],
    };
  },

  aroon_osc: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const osc: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let hiIdx = i;
      let loIdx = i;
      for (let j = i - len; j <= i; j++) {
        if (bars[j].high >= bars[hiIdx].high) hiIdx = j;
        if (bars[j].low <= bars[loIdx].low) loIdx = j;
      }
      osc[i] = (((len - (i - hiIdx)) - (len - (i - loIdx))) / len) * 100;
    }
    return paneLine("aroon_osc", `Aroon Osc(${len})`, bars, osc, color, [{ value: 0, color: "#64748B" }]);
  },

  vortex: (bars, p) => {
    const len = Math.round(p.period ?? 14);
    const vmP: NumSeries = bars.map((b, i) => (i > 0 ? Math.abs(b.high - bars[i - 1].low) : 0));
    const vmM: NumSeries = bars.map((b, i) => (i > 0 ? Math.abs(b.low - bars[i - 1].high) : 0));
    const tr = calcTrueRange(bars);
    const viP: NumSeries = new Array(bars.length).fill(null);
    const viM: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let sp = 0, sm = 0, st = 0;
      for (let j = i - len + 1; j <= i; j++) {
        sp += vmP[j] ?? 0;
        sm += vmM[j] ?? 0;
        st += tr[j] ?? 0;
      }
      if (st > 0) {
        viP[i] = sp / st;
        viM[i] = sm / st;
      }
    }
    return {
      series: [
        { id: "vi_p", label: "VI+", kind: "line", color: "#10B981", lineWidth: 2, points: toLinePoints(bars, viP, 3) },
        { id: "vi_m", label: "VI-", kind: "line", color: "#F43F5E", lineWidth: 2, points: toLinePoints(bars, viM, 3) },
      ],
      refLines: [{ value: 1, color: "#64748B" }],
    };
  },

  mass_index: (bars, p, color) => {
    const sumLen = Math.round(p.period ?? 25);
    const hl: NumSeries = bars.map((b) => Math.max(1e-6, b.high - b.low));
    const e1 = calcEMA(hl, 9);
    const e2 = calcEMA(e1, 9);
    const ratio: NumSeries = bars.map((_, i) => (e1[i] && e2[i] ? e1[i]! / e2[i]! : null));
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = sumLen - 1; i < bars.length; i++) {
      let s = 0;
      let ok = true;
      for (let j = i - sumLen + 1; j <= i; j++) {
        if (ratio[j] === null) { ok = false; break; }
        s += ratio[j]!;
      }
      if (ok) out[i] = s;
    }
    return paneLine("mass_index", "Mass Index", bars, out, color, [{ value: 27, color: "#F43F5E" }]);
  },

  chop: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const tr = calcTrueRange(bars);
    const hi = calcHighest(highsOf(bars), len);
    const lo = calcLowest(lowsOf(bars), len);
    const out: NumSeries = new Array(bars.length).fill(null);
    const logLen = Math.log10(Math.max(2, len));
    for (let i = len; i < bars.length; i++) {
      let trSum = 0;
      for (let j = i - len + 1; j <= i; j++) trSum += tr[j] ?? 0;
      const span = (hi[i] ?? 0) - (lo[i] ?? 0);
      if (span > 0 && trSum > 0) {
        out[i] = (100 * Math.log10(trSum / span)) / logLen;
      }
    }
    return paneLine("chop", `CHOP(${len})`, bars, out, color, [
      { value: 61.8, color: "#F59E0B" },
      { value: 38.2, color: "#10B981" },
    ]);
  },

  kst: (bars) => {
    const closes = closesOf(bars);
    const roc = (n: number): NumSeries =>
      closes.map((c, i) => (i >= n && closes[i - n] > 0 ? ((c - closes[i - n]) / closes[i - n]) * 100 : null));
    const r1 = calcSMA(roc(10), 10);
    const r2 = calcSMA(roc(15), 10);
    const r3 = calcSMA(roc(20), 10);
    const r4 = calcSMA(roc(30), 15);
    const kst: NumSeries = bars.map((_, i) =>
      r1[i] !== null && r2[i] !== null && r3[i] !== null && r4[i] !== null
        ? r1[i]! + 2 * r2[i]! + 3 * r3[i]! + 4 * r4[i]!
        : null
    );
    const sig = calcSMA(kst, 9);
    return {
      series: [
        { id: "kst", label: "KST", kind: "line", color: "#38BDF8", lineWidth: 2, points: toLinePoints(bars, kst) },
        { id: "kst_s", label: "Signal", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, sig) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  linreg_slope: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const { slopes } = calcLSMA(closesOf(bars), len);
    return paneLine("lrs", `LR Slope(${len})`, bars, slopes, color, [{ value: 0, color: "#64748B" }]);
  },

  tii: (bars, p, color) => {
    const len = Math.round(p.period ?? 30);
    const sma = calcSMA(closesOf(bars), len);
    const half = Math.max(2, Math.floor(len / 2));
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len + half; i < bars.length; i++) {
      let pos = 0;
      let neg = 0;
      for (let j = i - half + 1; j <= i; j++) {
        if (sma[j] === null) continue;
        const d = bars[j].close - sma[j]!;
        if (d > 0) pos += d;
        else neg += -d;
      }
      out[i] = pos + neg > 0 ? (pos / (pos + neg)) * 100 : 50;
    }
    return paneLine("tii", `TII(${len})`, bars, out, color, [
      { value: 80, color: "#10B981" },
      { value: 20, color: "#F43F5E" },
    ]);
  },

  vhf: (bars, p, color) => {
    const len = Math.round(p.period ?? 28);
    const closes = closesOf(bars);
    const hi = calcHighest(closes, len);
    const lo = calcLowest(closes, len);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let sumD = 0;
      for (let j = i - len + 1; j <= i; j++) sumD += Math.abs(closes[j] - closes[j - 1]);
      if (sumD > 0 && hi[i] !== null && lo[i] !== null) {
        out[i] = Math.abs(hi[i]! - lo[i]!) / sumD;
      }
    }
    return paneLine("vhf", `VHF(${len})`, bars, out, color);
  },

  // === 35–42: Volatility ===
  atr: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    return paneLine("atr", `ATR(${len})`, bars, calcATR(bars, len), color);
  },

  natr: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const atr = calcATR(bars, len);
    const out: NumSeries = atr.map((a, i) => (a !== null && bars[i].close > 0 ? (a / bars[i].close) * 100 : null));
    return paneLine("natr", `NATR(${len}) %`, bars, out, color);
  },

  bbw: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const mult = p.multiplier ?? 2;
    const closes = closesOf(bars);
    const mid = calcSMA(closes, len);
    const sd = calcStdev(closes, len);
    const out: NumSeries = mid.map((m, i) =>
      m && sd[i] !== null ? ((2 * mult * sd[i]!) / m) * 100 : null
    );
    return paneLine("bbw", `BB Width(${len}) %`, bars, out, color);
  },

  bb_pctb: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const mult = p.multiplier ?? 2;
    const closes = closesOf(bars);
    const mid = calcSMA(closes, len);
    const sd = calcStdev(closes, len);
    const out: NumSeries = mid.map((m, i) => {
      if (m === null || sd[i] === null) return null;
      const up = m + mult * sd[i]!;
      const lo = m - mult * sd[i]!;
      return up > lo ? (closes[i] - lo) / (up - lo) : 0.5;
    });
    return paneLine("bb_pctb", `BB %B(${len})`, bars, out, color, [
      { value: 1, color: "#F43F5E" },
      { value: 0, color: "#10B981" },
    ]);
  },

  hv: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const logRet: NumSeries = bars.map((b, i) =>
      i > 0 && bars[i - 1].close > 0 && b.close > 0 ? Math.log(b.close / bars[i - 1].close) : null
    );
    const sd = calcStdev(logRet, len);
    const ann = sd.map((s) => (s !== null ? s * Math.sqrt(252) * 100 : null));
    return paneLine("hv", `Hist Vol(${len}) %`, bars, ann, color);
  },

  chaikin_vol: (bars, p, color) => {
    const len = Math.round(p.period ?? 10);
    const hl: NumSeries = bars.map((b) => b.high - b.low);
    const emaHl = calcEMA(hl, len);
    const out: NumSeries = emaHl.map((v, i) =>
      v !== null && i >= len && emaHl[i - len] && emaHl[i - len]! > 0
        ? ((v - emaHl[i - len]!) / emaHl[i - len]!) * 100
        : null
    );
    return paneLine("chaikin_vol", `Chaikin Vol(${len})`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  rvi_vol: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const sd = calcStdev(closesOf(bars), 10);
    const upSd: NumSeries = sd.map((s, i) => (s !== null && i > 0 && bars[i].close >= bars[i - 1].close ? s : 0));
    const dnSd: NumSeries = sd.map((s, i) => (s !== null && i > 0 && bars[i].close < bars[i - 1].close ? s : 0));
    const avgUp = calcRMA(upSd, len);
    const avgDn = calcRMA(dnSd, len);
    const out: NumSeries = bars.map((_, i) => {
      if (avgUp[i] === null || avgDn[i] === null) return null;
      const tot = avgUp[i]! + avgDn[i]!;
      return tot > 0 ? (100 * avgUp[i]!) / tot : 50;
    });
    return paneLine("rvi_vol", `Rel Vol Index(${len})`, bars, out, color, [
      { value: 60, color: "#10B981" },
      { value: 40, color: "#F43F5E" },
    ]);
  },

  ulcer: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len - 1; i < bars.length; i++) {
      let maxC = -Infinity;
      let sumSq = 0;
      for (let j = i - len + 1; j <= i; j++) {
        if (bars[j].close > maxC) maxC = bars[j].close;
        const dd = maxC > 0 ? ((bars[j].close - maxC) / maxC) * 100 : 0;
        sumSq += dd * dd;
      }
      out[i] = Math.sqrt(sumSq / len);
    }
    return paneLine("ulcer", `Ulcer Index(${len})`, bars, out, color);
  },

  // === 43–54: Volume & Money Flow ===
  obv: (bars, _p, color) => {
    const out: NumSeries = new Array(bars.length).fill(0);
    for (let i = 1; i < bars.length; i++) {
      const prev = out[i - 1] ?? 0;
      if (bars[i].close > bars[i - 1].close) out[i] = prev + bars[i].volume;
      else if (bars[i].close < bars[i - 1].close) out[i] = prev - bars[i].volume;
      else out[i] = prev;
    }
    return paneLine("obv", "OBV", bars, out, color);
  },

  adl: (bars, _p, color) => {
    const out: NumSeries = new Array(bars.length).fill(0);
    let acc = 0;
    for (let i = 0; i < bars.length; i++) {
      const b = bars[i];
      const span = b.high - b.low;
      const mfm = span > 0 ? ((b.close - b.low) - (b.high - b.close)) / span : 0;
      acc += mfm * b.volume;
      out[i] = acc;
    }
    return paneLine("adl", "Accum/Dist", bars, out, color);
  },

  cmf: (bars, p, color) => {
    const len = Math.round(p.period ?? 20);
    const mfv: number[] = bars.map((b) => {
      const span = b.high - b.low;
      const mfm = span > 0 ? ((b.close - b.low) - (b.high - b.close)) / span : 0;
      return mfm * b.volume;
    });
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len - 1; i < bars.length; i++) {
      let sMfv = 0;
      let sVol = 0;
      for (let j = i - len + 1; j <= i; j++) {
        sMfv += mfv[j];
        sVol += bars[j].volume;
      }
      out[i] = sVol > 0 ? sMfv / sVol : 0;
    }
    return paneLine("cmf", `CMF(${len})`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },

  mfi: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const tp = hlc3Of(bars);
    const out: NumSeries = new Array(bars.length).fill(null);
    for (let i = len; i < bars.length; i++) {
      let pos = 0;
      let neg = 0;
      for (let j = i - len + 1; j <= i; j++) {
        const mf = tp[j] * Math.max(bars[j].volume, 1);
        if (tp[j] > tp[j - 1]) pos += mf;
        else if (tp[j] < tp[j - 1]) neg += mf;
      }
      out[i] = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
    }
    return paneLine("mfi", `MFI(${len})`, bars, out, color, [
      { value: 80, color: "#F43F5E" },
      { value: 20, color: "#10B981" },
    ]);
  },

  vol_osc: (bars, p) => {
    const fast = Math.round(p.fast ?? 5);
    const slow = Math.round(p.slow ?? 10);
    const vols = volsOf(bars);
    const ef = calcEMA(vols, fast);
    const es = calcEMA(vols, slow);
    const out: NumSeries = bars.map((_, i) =>
      ef[i] !== null && es[i] !== null && es[i]! > 0 ? ((ef[i]! - es[i]!) / es[i]!) * 100 : null
    );
    return {
      series: [{ id: "vol_osc", label: "Vol Osc %", kind: "histogram", color: "#38BDF8", histogram: toHistogram(bars, out) }],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  emv: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const raw: NumSeries = bars.map((b, i) => {
      if (i === 0) return null;
      const dm = (b.high + b.low) / 2 - (bars[i - 1].high + bars[i - 1].low) / 2;
      const span = Math.max(1e-6, b.high - b.low);
      const box = Math.max(1e-6, b.volume / 1_000_000) / span;
      return dm / box;
    });
    return paneLine("emv", `EMV(${len})`, bars, calcSMA(raw, len), color, [{ value: 0, color: "#64748B" }]);
  },

  force_index: (bars, p, color) => {
    const len = Math.round(p.period ?? 13);
    const raw: NumSeries = bars.map((b, i) =>
      i > 0 ? (b.close - bars[i - 1].close) * b.volume : null
    );
    return paneLine("fi", `Force Index(${len})`, bars, calcEMA(raw, len), color, [{ value: 0, color: "#64748B" }]);
  },

  kvo: (bars) => {
    const hlc = hlc3Of(bars);
    const vf: NumSeries = bars.map((b, i) => {
      if (i === 0) return 0;
      const trend = hlc[i] >= hlc[i - 1] ? 1 : -1;
      return trend * b.volume;
    });
    const ef = calcEMA(vf, 34);
    const es = calcEMA(vf, 55);
    const kvo: NumSeries = bars.map((_, i) => (ef[i] !== null && es[i] !== null ? ef[i]! - es[i]! : null));
    const sig = calcEMA(kvo, 13);
    return {
      series: [
        { id: "kvo", label: "KVO", kind: "line", color: "#38BDF8", lineWidth: 2, points: toLinePoints(bars, kvo) },
        { id: "kvo_s", label: "Signal", kind: "line", color: "#F59E0B", lineWidth: 1, points: toLinePoints(bars, sig) },
      ],
      refLines: [{ value: 0, color: "#64748B" }],
    };
  },

  nvi: (bars, _p, color) => {
    const out: NumSeries = new Array(bars.length).fill(1000);
    for (let i = 1; i < bars.length; i++) {
      const prev = out[i - 1] ?? 1000;
      if (bars[i].volume < bars[i - 1].volume && bars[i - 1].close > 0) {
        out[i] = prev * (1 + (bars[i].close - bars[i - 1].close) / bars[i - 1].close);
      } else {
        out[i] = prev;
      }
    }
    return paneLine("nvi", "NVI", bars, out, color);
  },

  pvi: (bars, _p, color) => {
    const out: NumSeries = new Array(bars.length).fill(1000);
    for (let i = 1; i < bars.length; i++) {
      const prev = out[i - 1] ?? 1000;
      if (bars[i].volume > bars[i - 1].volume && bars[i - 1].close > 0) {
        out[i] = prev * (1 + (bars[i].close - bars[i - 1].close) / bars[i - 1].close);
      } else {
        out[i] = prev;
      }
    }
    return paneLine("pvi", "PVI", bars, out, color);
  },

  pvt: (bars, _p, color) => {
    const out: NumSeries = new Array(bars.length).fill(0);
    for (let i = 1; i < bars.length; i++) {
      const prev = out[i - 1] ?? 0;
      const pct = bars[i - 1].close > 0 ? (bars[i].close - bars[i - 1].close) / bars[i - 1].close : 0;
      out[i] = prev + pct * bars[i].volume;
    }
    return paneLine("pvt", "PVT", bars, out, color);
  },

  vroc: (bars, p, color) => {
    const len = Math.round(p.period ?? 14);
    const out: NumSeries = bars.map((b, i) => {
      if (i < len || bars[i - len].volume <= 0) return null;
      return ((b.volume - bars[i - len].volume) / bars[i - len].volume) * 100;
    });
    return paneLine("vroc", `Volume ROC(${len}) %`, bars, out, color, [{ value: 0, color: "#64748B" }]);
  },
};
