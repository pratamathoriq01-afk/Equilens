import type { ChartLinePoint, ChartOhlcvBar } from "@/types/fundamental";

export type NumSeries = (number | null)[];

export function closesOf(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => b.close);
}

export function highsOf(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => b.high);
}

export function lowsOf(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => b.low);
}

export function volsOf(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => Math.max(0, b.volume || 0));
}

export function hlc3Of(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => (b.high + b.low + b.close) / 3);
}

export function hl2Of(bars: ChartOhlcvBar[]): number[] {
  return bars.map((b) => (b.high + b.low) / 2);
}

export function toLinePoints(
  bars: ChartOhlcvBar[],
  values: NumSeries,
  decimals = 2
): ChartLinePoint[] {
  const out: ChartLinePoint[] = [];
  const mult = Math.pow(10, decimals);
  for (let i = 0; i < bars.length; i++) {
    const v = values[i];
    if (v !== null && v !== undefined && Number.isFinite(v)) {
      out.push({ time: bars[i].time, value: Math.round(v * mult) / mult });
    }
  }
  return out;
}

export function calcSMA(src: NumSeries, period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  if (n < p) return out;

  for (let i = p - 1; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (let j = i - p + 1; j <= i; j++) {
      const v = src[j];
      if (v === null || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) out[i] = sum / p;
  }
  return out;
}

export function calcEMA(src: NumSeries, period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  const k = 2 / (p + 1);

  let start = -1;
  for (let i = 0; i <= n - p; i++) {
    let ok = true;
    let sum = 0;
    for (let j = i; j < i + p; j++) {
      const v = src[j];
      if (v === null || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) {
      start = i + p - 1;
      out[start] = sum / p;
      break;
    }
  }
  if (start === -1) return out;

  for (let i = start + 1; i < n; i++) {
    const v = src[i];
    const prev = out[i - 1];
    if (v !== null && Number.isFinite(v) && prev !== null) {
      out[i] = v * k + prev * (1 - k);
    } else {
      out[i] = prev;
    }
  }
  return out;
}

export function calcRMA(src: NumSeries, period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  const alpha = 1 / p;

  let start = -1;
  for (let i = 0; i <= n - p; i++) {
    let ok = true;
    let sum = 0;
    for (let j = i; j < i + p; j++) {
      const v = src[j];
      if (v === null || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v;
    }
    if (ok) {
      start = i + p - 1;
      out[start] = sum / p;
      break;
    }
  }
  if (start === -1) return out;

  for (let i = start + 1; i < n; i++) {
    const v = src[i];
    const prev = out[i - 1];
    if (v !== null && Number.isFinite(v) && prev !== null) {
      out[i] = alpha * v + (1 - alpha) * prev;
    } else {
      out[i] = prev;
    }
  }
  return out;
}

export function calcWMA(src: NumSeries, period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  const denom = (p * (p + 1)) / 2;

  for (let i = p - 1; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (let j = 0; j < p; j++) {
      const v = src[i - p + 1 + j];
      if (v === null || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v * (j + 1);
    }
    if (ok) out[i] = sum / denom;
  }
  return out;
}

export function calcHMA(src: NumSeries, period: number): NumSeries {
  const p = Math.max(2, Math.round(period));
  const half = Math.max(1, Math.floor(p / 2));
  const sqrtP = Math.max(1, Math.round(Math.sqrt(p)));
  const wmaHalf = calcWMA(src, half);
  const wmaFull = calcWMA(src, p);
  const diff: NumSeries = src.map((_, i) =>
    wmaHalf[i] !== null && wmaFull[i] !== null
      ? 2 * wmaHalf[i]! - wmaFull[i]!
      : null
  );
  return calcWMA(diff, sqrtP);
}

export function calcDEMA(src: NumSeries, period: number): NumSeries {
  const e1 = calcEMA(src, period);
  const e2 = calcEMA(e1, period);
  return src.map((_, i) =>
    e1[i] !== null && e2[i] !== null ? 2 * e1[i]! - e2[i]! : null
  );
}

export function calcTEMA(src: NumSeries, period: number): NumSeries {
  const e1 = calcEMA(src, period);
  const e2 = calcEMA(e1, period);
  const e3 = calcEMA(e2, period);
  return src.map((_, i) =>
    e1[i] !== null && e2[i] !== null && e3[i] !== null
      ? 3 * e1[i]! - 3 * e2[i]! + e3[i]!
      : null
  );
}

export function calcZLEMA(src: NumSeries, period: number): NumSeries {
  const p = Math.max(2, Math.round(period));
  const lag = Math.max(1, Math.floor((p - 1) / 2));
  const adjusted: NumSeries = src.map((v, i) => {
    if (v === null || i < lag || src[i - lag] === null) return v;
    return v + (v - src[i - lag]!);
  });
  return calcEMA(adjusted, p);
}

export function calcKAMA(src: NumSeries, period = 10, fast = 2, slow = 30): NumSeries {
  const n = src.length;
  const p = Math.max(2, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  if (n <= p) return out;
  const fastSC = 2 / (fast + 1);
  const slowSC = 2 / (slow + 1);

  out[p - 1] = src[p - 1];
  for (let i = p; i < n; i++) {
    const cur = src[i];
    const prev = out[i - 1];
    const past = src[i - p];
    if (cur === null || prev === null || past === null) continue;
    const change = Math.abs(cur - past);
    let volatility = 0;
    for (let j = i - p + 1; j <= i; j++) {
      if (src[j] !== null && src[j - 1] !== null) {
        volatility += Math.abs(src[j]! - src[j - 1]!);
      }
    }
    const er = volatility > 0 ? change / volatility : 0;
    const sc = Math.pow(er * (fastSC - slowSC) + slowSC, 2);
    out[i] = prev + sc * (cur - prev);
  }
  return out;
}

export function calcALMA(
  src: NumSeries,
  period = 9,
  offset = 0.85,
  sigma = 6
): NumSeries {
  const n = src.length;
  const p = Math.max(2, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  const m = offset * (p - 1);
  const s = p / Math.max(0.1, sigma);
  const weights: number[] = [];
  let wSum = 0;
  for (let j = 0; j < p; j++) {
    const w = Math.exp(-((j - m) * (j - m)) / (2 * s * s));
    weights.push(w);
    wSum += w;
  }

  for (let i = p - 1; i < n; i++) {
    let acc = 0;
    let ok = true;
    for (let j = 0; j < p; j++) {
      const v = src[i - p + 1 + j];
      if (v === null) {
        ok = false;
        break;
      }
      acc += v * weights[j];
    }
    if (ok && wSum > 0) out[i] = acc / wSum;
  }
  return out;
}

export function calcLSMA(src: NumSeries, period: number): {
  values: NumSeries;
  slopes: NumSeries;
  stdErrs: NumSeries;
} {
  const n = src.length;
  const p = Math.max(2, Math.round(period));
  const values: NumSeries = new Array(n).fill(null);
  const slopes: NumSeries = new Array(n).fill(null);
  const stdErrs: NumSeries = new Array(n).fill(null);

  const sumX = (p * (p - 1)) / 2;
  const sumX2 = ((p - 1) * p * (2 * p - 1)) / 6;
  const denom = p * sumX2 - sumX * sumX;

  for (let i = p - 1; i < n; i++) {
    let sumY = 0;
    let sumXY = 0;
    let ok = true;
    for (let x = 0; x < p; x++) {
      const y = src[i - p + 1 + x];
      if (y === null || !Number.isFinite(y)) {
        ok = false;
        break;
      }
      sumY += y;
      sumXY += x * y;
    }
    if (!ok || denom === 0) continue;
    const slope = (p * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / p;
    values[i] = intercept + slope * (p - 1);
    slopes[i] = slope;

    let resSq = 0;
    for (let x = 0; x < p; x++) {
      const y = src[i - p + 1 + x]!;
      const pred = intercept + slope * x;
      const d = y - pred;
      resSq += d * d;
    }
    stdErrs[i] = Math.sqrt(resSq / p);
  }
  return { values, slopes, stdErrs };
}

export function calcStdev(src: NumSeries, period: number): NumSeries {
  const n = src.length;
  const p = Math.max(2, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  const sma = calcSMA(src, p);
  for (let i = p - 1; i < n; i++) {
    const mean = sma[i];
    if (mean === null) continue;
    let acc = 0;
    let ok = true;
    for (let j = i - p + 1; j <= i; j++) {
      const v = src[j];
      if (v === null) {
        ok = false;
        break;
      }
      const d = v - mean;
      acc += d * d;
    }
    if (ok) out[i] = Math.sqrt(acc / p);
  }
  return out;
}

export function calcTrueRange(bars: ChartOhlcvBar[]): NumSeries {
  return bars.map((b, i) => {
    if (i === 0) return b.high - b.low;
    const pc = bars[i - 1].close;
    return Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
  });
}

export function calcATR(bars: ChartOhlcvBar[], period = 14): NumSeries {
  return calcRMA(calcTrueRange(bars), period);
}

export function calcHighest(src: number[], period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  for (let i = p - 1; i < n; i++) {
    let hi = -Infinity;
    for (let j = i - p + 1; j <= i; j++) {
      if (src[j] > hi) hi = src[j];
    }
    out[i] = hi;
  }
  return out;
}

export function calcLowest(src: number[], period: number): NumSeries {
  const n = src.length;
  const p = Math.max(1, Math.round(period));
  const out: NumSeries = new Array(n).fill(null);
  for (let i = p - 1; i < n; i++) {
    let lo = Infinity;
    for (let j = i - p + 1; j <= i; j++) {
      if (src[j] < lo) lo = src[j];
    }
    out[i] = lo;
  }
  return out;
}
