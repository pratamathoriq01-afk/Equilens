"use client";

import * as React from "react";
import type { IChartApi, ISeriesApi, SeriesType, Time } from "lightweight-charts";
import {
  useChartDrawingsStore,
  type ChartAnchorPoint,
  type ChartDrawingObject,
  type DrawingToolType,
} from "@/store/useChartDrawingsStore";
import type { ChartOhlcvBar } from "@/types/fundamental";

const FIB_LEVELS = [
  { ratio: 0, label: "0%" },
  { ratio: 0.236, label: "23,6%" },
  { ratio: 0.382, label: "38,2%" },
  { ratio: 0.5, label: "50%" },
  { ratio: 0.618, label: "61,8%" },
  { ratio: 0.786, label: "78,6%" },
  { ratio: 1, label: "100%" },
];

function createDrawingId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `drw-${crypto.randomUUID()}`;
  }
  return `drw-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function fmtRpShort(price: number): string {
  return `Rp ${Math.round(price).toLocaleString("id-ID")}`;
}

interface ChartDrawingOverlayProps {
  ticker: string;
  chartApi: IChartApi | null;
  priceSeries: ISeriesApi<SeriesType> | null;
  bars: ChartOhlcvBar[];
  isDark: boolean;
  disabled?: boolean;
}

/**
 * Interactive SVG Drawing Overlay synchronized to Lightweight Charts v5 price & time scales.
 * Zero interference when `activeTool === "cursor"` (pointer-events-none).
 * Supports Trendline, Horizontal S/R, Fibonacci Retracement, Demand/Supply Zone,
 * and Long/Short Risk-Reward Position Boxes with OHLC Magnet Snap & localStorage persistence.
 */
export function ChartDrawingOverlay({
  ticker,
  chartApi,
  priceSeries,
  bars,
  isDark,
  disabled = false,
}: ChartDrawingOverlayProps) {
  const activeTool = useChartDrawingsStore((s) => s.activeTool);
  const magnetEnabled = useChartDrawingsStore((s) => s.magnetEnabled);
  const drawingsByTicker = useChartDrawingsStore((s) => s.drawingsByTicker);
  const addDrawing = useChartDrawingsStore((s) => s.addDrawing);
  const setActiveTool = useChartDrawingsStore((s) => s.setActiveTool);

  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [renderNonce, setRenderNonce] = React.useState(0);
  const [size, setSize] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [draftP1, setDraftP1] = React.useState<ChartAnchorPoint | null>(null);
  const [hoverPoint, setHoverPoint] = React.useState<ChartAnchorPoint | null>(
    null
  );

  const drawings = drawingsByTicker[ticker.toUpperCase()] ?? [];
  const barByTime = React.useMemo(() => {
    const map = new Map<string | number, ChartOhlcvBar>();
    for (const b of bars) map.set(b.time, b);
    return map;
  }, [bars]);

  // Repaint drawings smoothly on chart pan/zoom/resize
  React.useEffect(() => {
    if (!chartApi) return;
    const bump = () => setRenderNonce((n) => n + 1);
    chartApi.timeScale().subscribeVisibleLogicalRangeChange(bump);
    const el = svgRef.current;
    let ro: ResizeObserver | null = null;
    if (el) {
      ro = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) {
          setSize({ w: rect.width, h: rect.height });
          bump();
        }
      });
      ro.observe(el);
    }
    return () => {
      try {
        chartApi.timeScale().unsubscribeVisibleLogicalRangeChange(bump);
      } catch {
        // chart already disposed
      }
      ro?.disconnect();
    };
  }, [chartApi]);

  // Escape cancels active draft or returns to cursor
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDraftP1(null);
        setHoverPoint(null);
        setActiveTool("cursor");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setActiveTool]);

  const isDrawingMode = !disabled && activeTool !== "cursor";

  const coordsToAnchor = React.useCallback(
    (clientX: number, clientY: number): ChartAnchorPoint | null => {
      if (!chartApi || !priceSeries || !svgRef.current || bars.length === 0) {
        return null;
      }
      const rect = svgRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const rawPrice = priceSeries.coordinateToPrice(y);
      if (rawPrice === null || !Number.isFinite(rawPrice)) return null;
      let price: number = Number(rawPrice);

      let timeVal: string | number | null = null;
      const rawTime = chartApi.timeScale().coordinateToTime(x);
      if (rawTime !== null && rawTime !== undefined) {
        if (typeof rawTime === "string" || typeof rawTime === "number") {
          timeVal = rawTime;
        }
      }
      // Fallback to nearest bar by logical index if clicked in right whitespace
      if (timeVal === null) {
        const logical = chartApi.timeScale().coordinateToLogical(x);
        if (logical !== null) {
          const idx = Math.max(0, Math.min(bars.length - 1, Math.round(logical)));
          timeVal = bars[idx].time;
        } else {
          timeVal = bars[bars.length - 1].time;
        }
      }

      // Magnet snap to nearest OHLC of the bar at `timeVal`
      if (magnetEnabled) {
        const bar = barByTime.get(timeVal);
        if (bar) {
          const candidates = [bar.open, bar.high, bar.low, bar.close];
          let closest = price;
          let minDist = Infinity;
          for (const c of candidates) {
            const cY = priceSeries.priceToCoordinate(c);
            if (cY !== null && Math.abs(cY - y) < 16 && Math.abs(cY - y) < minDist) {
              minDist = Math.abs(cY - y);
              closest = c;
            }
          }
          price = closest;
        }
      }

      return { time: timeVal, price: Number(price.toFixed(2)) };
    },
    [chartApi, priceSeries, bars, barByTime, magnetEnabled]
  );

  const anchorToXY = React.useCallback(
    (pt: ChartAnchorPoint): { x: number; y: number } | null => {
      if (!chartApi || !priceSeries) return null;
      const x = chartApi.timeScale().timeToCoordinate(pt.time as Time);
      const y = priceSeries.priceToCoordinate(pt.price);
      if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) {
        return null;
      }
      return { x, y };
    },
    [chartApi, priceSeries]
  );

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawingMode) return;
    const pt = coordsToAnchor(e.clientX, e.clientY);
    if (pt) setHoverPoint(pt);
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDrawingMode) return;
    e.stopPropagation();
    const pt = coordsToAnchor(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === "hline") {
      addDrawing(ticker, {
        id: createDrawingId(),
        ticker: ticker.toUpperCase(),
        type: "hline",
        p1: pt,
        createdAt: Date.now(),
      });
      setDraftP1(null);
      setHoverPoint(null);
      return;
    }

    if (!draftP1) {
      setDraftP1(pt);
      setHoverPoint(pt);
      return;
    }

    // Second click finalizes 2-point tools
    const toolType = activeTool as Exclude<DrawingToolType, "cursor">;
    let stopPrice: number | undefined;
    if (toolType === "long_pos") {
      const targetDiff = Math.max(Math.abs(pt.price - draftP1.price), draftP1.price * 0.04);
      stopPrice = Math.max(1, Number((draftP1.price - targetDiff * 0.5).toFixed(2)));
    } else if (toolType === "short_pos") {
      const targetDiff = Math.max(Math.abs(draftP1.price - pt.price), draftP1.price * 0.04);
      stopPrice = Number((draftP1.price + targetDiff * 0.5).toFixed(2));
    }

    addDrawing(ticker, {
      id: createDrawingId(),
      ticker: ticker.toUpperCase(),
      type: toolType,
      p1: draftP1,
      p2: pt,
      stopPrice,
      createdAt: Date.now(),
    });
    setDraftP1(null);
    setHoverPoint(null);
  };

  // Combine persisted drawings + live rubber-band draft preview
  const allToRender: (ChartDrawingObject & { isDraft?: boolean })[] = [
    ...drawings,
  ];
  if (isDrawingMode && draftP1 && hoverPoint && activeTool !== "hline") {
    const toolType = activeTool as Exclude<DrawingToolType, "cursor">;
    let stopPrice: number | undefined;
    if (toolType === "long_pos") {
      const targetDiff = Math.max(
        Math.abs(hoverPoint.price - draftP1.price),
        draftP1.price * 0.04
      );
      stopPrice = Math.max(1, Number((draftP1.price - targetDiff * 0.5).toFixed(2)));
    } else if (toolType === "short_pos") {
      const targetDiff = Math.max(
        Math.abs(draftP1.price - hoverPoint.price),
        draftP1.price * 0.04
      );
      stopPrice = Number((draftP1.price + targetDiff * 0.5).toFixed(2));
    }
    allToRender.push({
      id: "__draft__",
      ticker: ticker.toUpperCase(),
      type: toolType,
      p1: draftP1,
      p2: hoverPoint,
      stopPrice,
      createdAt: 0,
      isDraft: true,
    });
  }

  // Trigger dependency on renderNonce cleanly
  void renderNonce;

  const lineAccent = isDark ? "#38BDF8" : "#0284C7";
  const fibGold = isDark ? "rgba(251, 191, 36, 0.14)" : "rgba(217, 119, 6, 0.12)";
  const zoneFill = isDark ? "rgba(96, 165, 250, 0.14)" : "rgba(37, 99, 235, 0.12)";
  const zoneStroke = isDark ? "#60A5FA" : "#2563EB";
  const labelBg = isDark ? "#0F172A" : "#FFFFFF";
  const labelInk = isDark ? "#E2E8F0" : "#0F172A";

  return (
    <svg
      ref={svgRef}
      onPointerMove={handlePointerMove}
      onClick={handleClick}
      className={
        isDrawingMode
          ? "absolute inset-0 z-20 h-full w-full cursor-crosshair select-none"
          : "pointer-events-none absolute inset-0 z-10 h-full w-full select-none"
      }
    >
      {/* Active Tool Helper Pill */}
      {isDrawingMode && (
        <g>
          <rect
            x={10}
            y={8}
            width={245}
            height={22}
            rx={6}
            fill={isDark ? "rgba(15,23,42,0.88)" : "rgba(255,255,255,0.92)"}
            stroke={lineAccent}
            strokeWidth={1}
          />
          <text
            x={18}
            y={22}
            fontSize={10.5}
            fontWeight={600}
            fill={labelInk}
            fontFamily="var(--font-ibm-plex-mono), monospace"
          >
            {activeTool === "hline"
              ? "Klik 1 titik untuk Garis S/R • Esc batal"
              : draftP1
                ? "Klik titik ke-2 untuk selesai • Esc batal"
                : "Klik titik awal pada grafik • Esc batal"}
          </text>
        </g>
      )}

      {/* Render Horizontal Line Hover Preview */}
      {isDrawingMode &&
        activeTool === "hline" &&
        hoverPoint &&
        priceSeries &&
        (() => {
          const y = priceSeries.priceToCoordinate(hoverPoint.price);
          if (y === null || !Number.isFinite(y)) return null;
          return (
            <g opacity={0.75}>
              <line
                x1={0}
                y1={y}
                x2={Math.max(size.w - 58, 0)}
                y2={y}
                stroke={isDark ? "#FBBF24" : "#D97706"}
                strokeWidth={1.25}
                strokeDasharray="4 4"
              />
            </g>
          );
        })()}

      {/* Render All Persisted + Draft Drawings */}
      {allToRender.map((d) => {
        if (d.type === "hline") {
          const y = priceSeries?.priceToCoordinate(d.p1.price);
          if (y === null || y === undefined || !Number.isFinite(y)) return null;
          const stroke = isDark ? "#FBBF24" : "#D97706";
          return (
            <g key={d.id}>
              <line
                x1={0}
                y1={y}
                x2={Math.max(size.w - 64, 0)}
                y2={y}
                stroke={stroke}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <rect
                x={Math.max(size.w - 134, 8)}
                y={y - 10}
                width={68}
                height={18}
                rx={4}
                fill={stroke}
              />
              <text
                x={Math.max(size.w - 100, 42)}
                y={y + 3}
                textAnchor="middle"
                fontSize={10}
                fontWeight={700}
                fill="#0B0F19"
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                {Math.round(d.p1.price).toLocaleString("id-ID")}
              </text>
            </g>
          );
        }

        if (!d.p2) return null;
        const a = anchorToXY(d.p1);
        const b = anchorToXY(d.p2);
        if (!a || !b) return null;

        if (d.type === "trendline") {
          const pct =
            d.p1.price > 0
              ? ((d.p2.price - d.p1.price) / d.p1.price) * 100
              : 0;
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2 - 12;
          return (
            <g key={d.id} opacity={d.isDraft ? 0.85 : 1}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={lineAccent}
                strokeWidth={2}
              />
              <circle cx={a.x} cy={a.y} r={3.5} fill={lineAccent} />
              <circle cx={b.x} cy={b.y} r={3.5} fill={lineAccent} />
              <rect
                x={midX - 28}
                y={midY - 9}
                width={56}
                height={17}
                rx={4}
                fill={labelBg}
                stroke={lineAccent}
                strokeWidth={0.9}
              />
              <text
                x={midX}
                y={midY + 3}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill={pct >= 0 ? (isDark ? "#34D399" : "#047857") : (isDark ? "#FB7185" : "#BE123C")}
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                {pct >= 0 ? "+" : ""}
                {pct.toFixed(1)}%
              </text>
            </g>
          );
        }

        if (d.type === "rect") {
          const rx = Math.min(a.x, b.x);
          const ry = Math.min(a.y, b.y);
          const rw = Math.max(4, Math.abs(b.x - a.x));
          const rh = Math.max(4, Math.abs(b.y - a.y));
          const hi = Math.max(d.p1.price, d.p2.price);
          const lo = Math.min(d.p1.price, d.p2.price);
          return (
            <g key={d.id} opacity={d.isDraft ? 0.8 : 1}>
              <rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                fill={zoneFill}
                stroke={zoneStroke}
                strokeWidth={1.25}
              />
              <text
                x={rx + 6}
                y={ry + 13}
                fontSize={9.5}
                fontWeight={600}
                fill={zoneStroke}
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                Zona {Math.round(lo).toLocaleString("id-ID")}–
                {Math.round(hi).toLocaleString("id-ID")}
              </text>
            </g>
          );
        }

        if (d.type === "fib") {
          const leftX = Math.min(a.x, b.x);
          const rightX = Math.max(a.x, b.x, leftX + 110);
          const diff = d.p2.price - d.p1.price;
          const y50 = priceSeries?.priceToCoordinate(d.p1.price + diff * 0.5);
          const y618 = priceSeries?.priceToCoordinate(d.p1.price + diff * 0.618);

          return (
            <g key={d.id} opacity={d.isDraft ? 0.8 : 1}>
              {/* Golden Pocket shaded highlight (50% - 61.8%) */}
              {y50 !== null &&
                y50 !== undefined &&
                y618 !== null &&
                y618 !== undefined && (
                  <rect
                    x={leftX}
                    y={Math.min(y50, y618)}
                    width={rightX - leftX}
                    height={Math.abs(y618 - y50)}
                    fill={fibGold}
                  />
                )}
              {/* Diagonal anchor */}
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={isDark ? "rgba(148,163,184,0.45)" : "rgba(100,116,139,0.45)"}
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {FIB_LEVELS.map((lvl) => {
                const lvlPrice = d.p1.price + diff * lvl.ratio;
                const ly = priceSeries?.priceToCoordinate(lvlPrice);
                if (ly === null || ly === undefined || !Number.isFinite(ly)) {
                  return null;
                }
                const isGolden = lvl.ratio === 0.618 || lvl.ratio === 0.5;
                const strokeColor = isGolden
                  ? isDark
                    ? "#FBBF24"
                    : "#D97706"
                  : isDark
                    ? "rgba(148,163,184,0.65)"
                    : "rgba(71,85,105,0.6)";
                return (
                  <g key={lvl.label}>
                    <line
                      x1={leftX}
                      y1={ly}
                      x2={rightX}
                      y2={ly}
                      stroke={strokeColor}
                      strokeWidth={isGolden ? 1.4 : 1}
                    />
                    <text
                      x={leftX + 4}
                      y={ly - 3}
                      fontSize={9.5}
                      fontWeight={isGolden ? 700 : 500}
                      fill={strokeColor}
                      fontFamily="var(--font-ibm-plex-mono), monospace"
                    >
                      {lvl.label} ({Math.round(lvlPrice).toLocaleString("id-ID")})
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }

        if (d.type === "long_pos" || d.type === "short_pos") {
          const entry = d.p1.price;
          const target = d.p2.price;
          const stop =
            d.stopPrice ??
            (d.type === "long_pos" ? entry * 0.95 : entry * 1.05);
          const yEntry = a.y;
          const yTarget = b.y;
          const yStop = priceSeries?.priceToCoordinate(stop);
          if (yStop === null || yStop === undefined) return null;

          const leftX = Math.min(a.x, b.x);
          const width = Math.max(96, Math.abs(b.x - a.x));
          const rewardPct =
            entry > 0 ? (Math.abs(target - entry) / entry) * 100 : 0;
          const riskPct =
            entry > 0 ? (Math.abs(entry - stop) / entry) * 100 : 0;
          const rr = riskPct > 0 ? rewardPct / riskPct : 0;

          return (
            <g key={d.id} opacity={d.isDraft ? 0.85 : 1}>
              {/* Profit Zone (Green) */}
              <rect
                x={leftX}
                y={Math.min(yEntry, yTarget)}
                width={width}
                height={Math.max(4, Math.abs(yTarget - yEntry))}
                fill={isDark ? "rgba(16,185,129,0.22)" : "rgba(4,120,87,0.16)"}
                stroke={isDark ? "#34D399" : "#047857"}
                strokeWidth={1.2}
              />
              {/* Risk Zone (Red) */}
              <rect
                x={leftX}
                y={Math.min(yEntry, yStop)}
                width={width}
                height={Math.max(4, Math.abs(yStop - yEntry))}
                fill={isDark ? "rgba(244,63,94,0.22)" : "rgba(190,18,60,0.16)"}
                stroke={isDark ? "#FB7185" : "#BE123C"}
                strokeWidth={1.2}
              />
              {/* Entry Line */}
              <line
                x1={leftX}
                y1={yEntry}
                x2={leftX + width}
                y2={yEntry}
                stroke={labelInk}
                strokeWidth={1.4}
              />
              {/* Center R:R Pill */}
              <rect
                x={leftX + 4}
                y={yEntry - 10}
                width={Math.max(92, width - 8)}
                height={19}
                rx={4}
                fill={labelBg}
                stroke={isDark ? "#334155" : "#CBD5E1"}
                strokeWidth={1}
              />
              <text
                x={leftX + width / 2}
                y={yEntry + 3}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={700}
                fill={labelInk}
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                {d.type === "long_pos" ? "LONG" : "SHORT"} • R:R 1:
                {rr.toFixed(2)}
              </text>
              {/* Target & Stop labels */}
              <text
                x={leftX + 6}
                y={Math.min(yEntry, yTarget) + 12}
                fontSize={9}
                fontWeight={700}
                fill={isDark ? "#34D399" : "#047857"}
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                TP {fmtRpShort(target)} (+{rewardPct.toFixed(1)}%)
              </text>
              <text
                x={leftX + 6}
                y={Math.max(yEntry, yStop) - 4}
                fontSize={9}
                fontWeight={700}
                fill={isDark ? "#FB7185" : "#BE123C"}
                fontFamily="var(--font-ibm-plex-mono), monospace"
              >
                SL {fmtRpShort(stop)} (-{riskPct.toFixed(1)}%)
              </text>
            </g>
          );
        }

        return null;
      })}
    </svg>
  );
}
