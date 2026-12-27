/**
 * Real-Time Client Technical Indicator Engine (100% Pure Math from Live OHLCV Bars).
 * Zero fake signals — computes authentic EMA, SMA, Bollinger Bands (20, 2σ), VWAP,
 * Classic Pivot Points, MACD (12, 26, 9), Wilder RSI (14), Stochastic (%K 14, %D 3),
 * and Technical Signal Consensus.
 */

import type { ChartLinePoint, ChartOhlcvBar } from "@/types/fundamental";

export interface BollingerBundle {
  upper: ChartLinePoint[];
  middle: ChartLinePoint[];
  lower: ChartLinePoint[];
}

export interface MacdBundle {
  macd: ChartLinePoint[];
  signal: ChartLinePoint[];
  histogram: { time: string | number; value: number; isPositive: boolean }[];
}

export interface StochasticBundle {
  k: ChartLinePoint[];
  d: ChartLinePoint[];
}

export interface PivotLevels {
  p: number;
  r1: number;
  r2: number;
  s1: number;
  s2: number;
}

export interface TechnicalConsensus {
  bias: "Bullish" | "Netral" | "Bearish";
  bullishCount: number;
  bearishCount: number;
  tags: string[];
}

export function computeSMA(bars: ChartOhlcvBar[], period: number): ChartLinePoint[] {
  const out: ChartLinePoint[] = [];
  if (bars.length < period || period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < bars.length; i++) {
    sum += bars[i].close;
    if (i >= period) sum -= bars[i - period].close;
    if (i >= period - 1) {
      out.push({
        time: bars[i].time,
        value: Number((sum / period).toFixed(2)),
      });
    }
  }
  return out;
}

export function computeEMA(bars: ChartOhlcvBar[], period: number): ChartLinePoint[] {
  const out: ChartLinePoint[] = [];
  if (bars.length < period || period <= 0) return out;
  const k = 2 / (period + 1);
  let ema = 0;
  for (let i = 0; i < period; i++) ema += bars[i].close;
  ema /= period;
  out.push({ time: bars[period - 1].time, value: Number(ema.toFixed(2)) });

  for (let i = period; i < bars.length; i++) {
    ema = bars[i].close * k + ema * (1 - k);
    out.push({ time: bars[i].time, value: Number(ema.toFixed(2)) });
  }
  return out;
}

export function computeBollingerBands(
  bars: ChartOhlcvBar[],
  period = 20,
  stdDevMult = 2
): BollingerBundle {
  const upper: ChartLinePoint[] = [];
  const middle: ChartLinePoint[] = [];
  const lower: ChartLinePoint[] = [];
  if (bars.length < period) return { upper, middle, lower };

  for (let i = period - 1; i < bars.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += bars[j].close;
    const mean = sum / period;
    let varSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = bars[j].close - mean;
      varSum += diff * diff;
    }
    const sd = Math.sqrt(varSum / period);
    const t = bars[i].time;
    middle.push({ time: t, value: Number(mean.toFixed(2)) });
    upper.push({ time: t, value: Number((mean + stdDevMult * sd).toFixed(2)) });
    lower.push({ time: t, value: Number(Math.max(0, mean - stdDevMult * sd).toFixed(2)) });
  }
  return { upper, middle, lower };
}

export function computeVWAP(bars: ChartOhlcvBar[]): ChartLinePoint[] {
  const out: ChartLinePoint[] = [];
  let cumPV = 0;
  let cumV = 0;
  for (const bar of bars) {
    const typical = (bar.high + bar.low + bar.close) / 3;
    const vol = Math.max(bar.volume, 1);
    cumPV += typical * vol;
    cumV += vol;
    out.push({
      time: bar.time,
      value: Number((cumPV / cumV).toFixed(2)),
    });
  }
  return out;
}

export function computeClassicPivots(bars: ChartOhlcvBar[]): PivotLevels | null {
  if (bars.length < 5) return null;
  // Use recent 20-bar swing window for daily or full prior segment for intraday
  const windowBars = bars.slice(-Math.min(22, bars.length - 1), -1);
  if (windowBars.length === 0) return null;
  let h = -Infinity;
  let l = Infinity;
  for (const b of windowBars) {
    if (b.high > h) h = b.high;
    if (b.low < l) l = b.low;
  }
  const c = windowBars[windowBars.length - 1].close;
  if (!Number.isFinite(h) || !Number.isFinite(l) || h <= 0) return null;

  const p = (h + l + c) / 3;
  const r1 = 2 * p - l;
  const s1 = 2 * p - h;
  const r2 = p + (h - l);
  const s2 = Math.max(1, p - (h - l));
  return {
    p: Math.round(p),
    r1: Math.round(r1),
    r2: Math.round(r2),
    s1: Math.round(s1),
    s2: Math.round(s2),
  };
}

export function computeMACD(
  bars: ChartOhlcvBar[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): MacdBundle {
  const macd: ChartLinePoint[] = [];
  const signal: ChartLinePoint[] = [];
  const histogram: { time: string | number; value: number; isPositive: boolean }[] = [];

  if (bars.length < slow + signalPeriod) return { macd, signal, histogram };

  const emaFast = computeEMA(bars, fast);
  const emaSlow = computeEMA(bars, slow);
  const fastMap = new Map(emaFast.map((p) => [p.time, p.value]));

  const macdRaw: ChartLinePoint[] = [];
  for (const s of emaSlow) {
    const f = fastMap.get(s.time);
    if (f !== undefined) {
      macdRaw.push({
        time: s.time,
        value: Number((f - s.value).toFixed(2)),
      });
    }
  }

  if (macdRaw.length < signalPeriod) return { macd: macdRaw, signal, histogram };

  const k = 2 / (signalPeriod + 1);
  let sig = 0;
  for (let i = 0; i < signalPeriod; i++) sig += macdRaw[i].value;
  sig /= signalPeriod;

  for (let i = 0; i < macdRaw.length; i++) {
    const pt = macdRaw[i];
    macd.push(pt);
    if (i === signalPeriod - 1) {
      signal.push({ time: pt.time, value: Number(sig.toFixed(2)) });
      const histVal = Number((pt.value - sig).toFixed(2));
      histogram.push({ time: pt.time, value: histVal, isPositive: histVal >= 0 });
    } else if (i >= signalPeriod) {
      sig = pt.value * k + sig * (1 - k);
      signal.push({ time: pt.time, value: Number(sig.toFixed(2)) });
      const histVal = Number((pt.value - sig).toFixed(2));
      histogram.push({ time: pt.time, value: histVal, isPositive: histVal >= 0 });
    }
  }

  return { macd, signal, histogram };
}

export function computeWilderRSI(bars: ChartOhlcvBar[], period = 14): ChartLinePoint[] {
  const out: ChartLinePoint[] = [];
  if (bars.length <= period) return out;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const delta = bars[i].close - bars[i - 1].close;
    if (delta > 0) gainSum += delta;
    else lossSum += -delta;
  }
  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;
  const firstRsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out.push({ time: bars[period].time, value: Number(firstRsi.toFixed(2)) });

  for (let i = period + 1; i < bars.length; i++) {
    const delta = bars[i].close - bars[i - 1].close;
    const g = delta > 0 ? delta : 0;
    const l = delta < 0 ? -delta : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    out.push({ time: bars[i].time, value: Number(rsi.toFixed(2)) });
  }
  return out;
}

export function computeStochastic(
  bars: ChartOhlcvBar[],
  kPeriod = 14,
  dPeriod = 3
): StochasticBundle {
  const kPts: ChartLinePoint[] = [];
  const dPts: ChartLinePoint[] = [];
  if (bars.length < kPeriod) return { k: kPts, d: dPts };

  for (let i = kPeriod - 1; i < bars.length; i++) {
    let high = -Infinity;
    let low = Infinity;
    for (let j = i - kPeriod + 1; j <= i; j++) {
      if (bars[j].high > high) high = bars[j].high;
      if (bars[j].low < low) low = bars[j].low;
    }
    const span = high - low;
    const val = span > 0 ? ((bars[i].close - low) / span) * 100 : 50;
    kPts.push({ time: bars[i].time, value: Number(val.toFixed(2)) });
  }

  for (let i = dPeriod - 1; i < kPts.length; i++) {
    let sum = 0;
    for (let j = i - dPeriod + 1; j <= i; j++) sum += kPts[j].value;
    dPts.push({
      time: kPts[i].time,
      value: Number((sum / dPeriod).toFixed(2)),
    });
  }

  return { k: kPts, d: dPts };
}

export function computeTechnicalConsensus(bars: ChartOhlcvBar[]): TechnicalConsensus {
  if (bars.length < 15) {
    return { bias: "Netral", bullishCount: 0, bearishCount: 0, tags: ["Data terbatas"] };
  }

  let bull = 0;
  let bear = 0;
  const tags: string[] = [];

  const ema9 = computeEMA(bars, 9);
  const ema21 = computeEMA(bars, 21);
  if (ema9.length > 0 && ema21.length > 0) {
    const e9 = ema9[ema9.length - 1].value;
    const e21 = ema21[ema21.length - 1].value;
    if (e9 > e21) {
      bull++;
      tags.push("EMA9 > EMA21");
    } else if (e9 < e21) {
      bear++;
      tags.push("EMA9 < EMA21");
    }
  }

  const macd = computeMACD(bars);
  if (macd.histogram.length > 0) {
    const h = macd.histogram[macd.histogram.length - 1].value;
    if (h > 0) {
      bull++;
      tags.push("MACD Bullish");
    } else if (h < 0) {
      bear++;
      tags.push("MACD Bearish");
    }
  }

  const rsi = computeWilderRSI(bars, 14);
  if (rsi.length > 0) {
    const r = rsi[rsi.length - 1].value;
    if (r >= 52 && r < 70) {
      bull++;
      tags.push(`RSI ${r.toFixed(0)} Sehat`);
    } else if (r < 35) {
      bull++;
      tags.push(`RSI ${r.toFixed(0)} Oversold`);
    } else if (r >= 70) {
      bear++;
      tags.push(`RSI ${r.toFixed(0)} Overbought`);
    } else {
      tags.push(`RSI ${r.toFixed(0)}`);
    }
  }

  const bias: TechnicalConsensus["bias"] =
    bull > bear ? "Bullish" : bear > bull ? "Bearish" : "Netral";

  return { bias, bullishCount: bull, bearishCount: bear, tags };
}
