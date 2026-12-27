"use client";

import * as React from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type AutoscaleInfo,
  type IChartApi,
  type ISeriesApi,
  type MouseEventParams,
  type SeriesType,
  type Time,
} from "lightweight-charts";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  Bell,
  Camera,
  Eye,
  EyeOff,
  Loader2,
  Magnet,
  Maximize2,
  Minimize2,
  Minus,
  MousePointer2,
  PencilRuler,
  Radio,
  RefreshCw,
  SlidersHorizontal,
  Square,
  Trash2,
  TrendingDown,
  TrendingUp,
  Undo2,
  Wallet,
  X,
} from "lucide-react";
import { formatPercent, formatRupiah } from "@/data/stocksCatalog";
import { fetchChartApi } from "@/lib/apiClient";
import { useT, translateSession } from "@/lib/i18n";
import {
  INDICATOR_MAP,
  INDICATOR_REGISTRY,
  computeIndicator,
  formatIndicatorChipLabel,
} from "@/lib/indicators/registry";
import type { ActiveIndicatorInstance } from "@/lib/indicators/types";
import { computeTechnicalConsensus } from "@/lib/technicalIndicators";
import { ChartDrawingOverlay } from "@/components/shared/ChartDrawingOverlay";
import { IndicatorLibraryModal } from "@/components/shared/IndicatorLibraryModal";
import {
  useChartDrawingsStore,
  type DrawingToolType,
} from "@/store/useChartDrawingsStore";
import { useChartIndicatorsStore } from "@/store/useChartIndicatorsStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import {
  usePaperTradingStore,
  type DemoPosition,
} from "@/store/usePaperTradingStore";
import {
  usePriceAlertsStore,
  type PriceAlertItem,
} from "@/store/usePriceAlertsStore";
import { useStockStore } from "@/store/useStockStore";
import type {
  ChartApiResponse,
  ChartOhlcvBar,
  ChartTimeframe,
  PriceZonesApi,
  StreamQuoteTick,
} from "@/types/fundamental";
import { cn } from "@/lib/utils";

type ChartViewMode = "price-zone" | "compare-pct";
type PriceStyle = "area" | "candle";

const TIMEFRAMES: ChartTimeframe[] = ["1D", "5D", "1M", "3M", "1Y", "5Y"];

const COMPARE_PALETTE_LIGHT = [
  "#047857",
  "#1D4ED8",
  "#B45309",
  "#BE123C",
  "#6D28D9",
];

const COMPARE_PALETTE_DARK = [
  "#34D399",
  "#60A5FA",
  "#FBBF24",
  "#FB7185",
  "#A78BFA",
];

const emptySubscribe = () => () => {};

interface CrosshairPriceReadout {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  changePct: number;
}

interface CompareLegendItem {
  ticker: string;
  color: string;
  isBenchmark?: boolean;
  latestPct: number;
  hoverPct: number | null;
}

function formatChartTimeId(timeVal: string | number): string {
  if (typeof timeVal === "number") {
    try {
      return (
        new Intl.DateTimeFormat("id-ID", {
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Jakarta",
        }).format(new Date(timeVal * 1000)) + " WIB"
      );
    } catch {
      return String(timeVal);
    }
  }
  const parts = String(timeVal).split("-");
  if (parts.length !== 3) return String(timeVal);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const mIdx = Number(parts[1]) - 1;
  return `${parts[2]} ${months[mIdx] ?? parts[1]} ${parts[0]}`;
}

function formatCompactVol(vol: number): string {
  if (vol >= 1_000_000_000) return `${(vol / 1_000_000_000).toFixed(1).replace(".", ",")}B`;
  if (vol >= 1_000_000) return `${(vol / 1_000_000).toFixed(1).replace(".", ",")}M`;
  if (vol >= 1_000) return `${(vol / 1_000).toFixed(1).replace(".", ",")}K`;
  return String(vol);
}

interface ChartSurfaceProps {
  heightClass: string;
  chartData: ChartApiResponse;
  priceZones: PriceZonesApi | null;
  demoPosition: DemoPosition | undefined;
  activeAlerts: PriceAlertItem[];
  viewMode: ChartViewMode;
  priceStyle: PriceStyle;
  activeIndicators: ActiveIndicatorInstance[];
  showVolume: boolean;
  showZones: boolean;
  includeIhsg: boolean;
  isDark: boolean;
  liveTick: StreamQuoteTick | undefined;
  chartApiExportRef: React.MutableRefObject<IChartApi | null>;
  onPriceReadout: (readout: CrosshairPriceReadout | null) => void;
  onCompareHover: (map: Record<string, number> | null) => void;
}

function ChartCanvas({
  heightClass,
  chartData,
  priceZones,
  demoPosition,
  activeAlerts,
  viewMode,
  priceStyle,
  activeIndicators,
  showVolume,
  showZones,
  includeIhsg,
  isDark,
  liveTick,
  chartApiExportRef,
  onPriceReadout,
  onCompareHover,
}: ChartSurfaceProps) {
  const mainContainerRef = React.useRef<HTMLDivElement | null>(null);
  const paneContainersRef = React.useRef<(HTMLDivElement | null)[]>([]);

  const mainSeriesRef = React.useRef<ISeriesApi<SeriesType> | null>(null);
  const volumeSeriesRef = React.useRef<ISeriesApi<SeriesType> | null>(null);
  const lastBarRef = React.useRef<ChartOhlcvBar | null>(null);

  const [chartHandles, setChartHandles] = React.useState<{
    chart: IChartApi | null;
    series: ISeriesApi<SeriesType> | null;
  }>({ chart: null, series: null });

  const onPriceReadoutRef = React.useRef(onPriceReadout);
  const onCompareHoverRef = React.useRef(onCompareHover);

  React.useEffect(() => {
    onPriceReadoutRef.current = onPriceReadout;
    onCompareHoverRef.current = onCompareHover;
  }, [onPriceReadout, onCompareHover]);

  const visibleOverlays = React.useMemo(
    () =>
      activeIndicators.filter(
        (i) => i.visible && INDICATOR_MAP[i.indicatorId]?.placement === "overlay"
      ),
    [activeIndicators]
  );

  const visiblePanes = React.useMemo(
    () =>
      activeIndicators
        .filter(
          (i) => i.visible && INDICATOR_MAP[i.indicatorId]?.placement === "pane"
        )
        .slice(0, 3),
    [activeIndicators]
  );

  // Build / rebuild main chart + up to 3 stacked synchronized oscillator sub-panes
  React.useEffect(() => {
    const mainEl = mainContainerRef.current;
    if (!mainEl) return;

    const palette = isDark ? COMPARE_PALETTE_DARK : COMPARE_PALETTE_LIGHT;
    const isIntraday = Boolean(chartData.isIntraday);

    const textColor = isDark ? "#7E8A9E" : "#667085";
    const gridColor = isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(15, 23, 42, 0.055)";
    const borderColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.09)";
    const positive = isDark ? "#10B981" : "#059669";
    const negative = isDark ? "#F43F5E" : "#E11D48";
    const infoColor = isDark ? "#D4B26A" : "#9A7B2C";
    const crosshairColor = isDark ? "rgba(212, 178, 106, 0.45)" : "#94A3B8";

    const mainChart: IChartApi = createChart(mainEl, {
      width: mainEl.clientWidth,
      height: mainEl.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor,
        fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: gridColor },
        horzLines: { color: gridColor },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: crosshairColor,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: isDark ? "#1E293B" : "#0F172A",
        },
        horzLine: {
          color: crosshairColor,
          width: 1,
          style: LineStyle.Dashed,
          labelBackgroundColor: isDark ? "#1E293B" : "#0F172A",
        },
      },
      rightPriceScale: {
        borderColor,
        scaleMargins: {
          top: 0.08,
          bottom: showVolume && viewMode === "price-zone" ? 0.22 : 0.08,
        },
      },
      timeScale: {
        borderColor,
        timeVisible: isIntraday,
        secondsVisible: false,
        rightOffset: 6,
        fixLeftEdge: true,
        tickMarkFormatter: isIntraday
          ? (time: Time) => {
              if (typeof time === "number") {
                return new Intl.DateTimeFormat("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                  timeZone: "Asia/Jakarta",
                }).format(new Date(time * 1000));
              }
              return String(time);
            }
          : undefined,
      },
      localization: {
        locale: "id-ID",
        timeFormatter: (time: Time) => formatChartTimeId(time as string | number),
        priceFormatter:
          viewMode === "compare-pct"
            ? (p: number) => `${p > 0 ? "+" : ""}${p.toFixed(1).replace(".", ",")}%`
            : (p: number) => Math.round(p).toLocaleString("id-ID"),
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    chartApiExportRef.current = mainChart;

    const barByTime = new Map<string | number, ChartOhlcvBar>();
    const prevCloseByTime = new Map<string | number, number>();
    const compareSeriesMap = new Map<string, ISeriesApi<SeriesType>>();
    let createdPriceSeries: ISeriesApi<SeriesType> | null = null;
    let createdVolSeries: ISeriesApi<SeriesType> | null = null;

    if (viewMode === "price-zone") {
      const bars = chartData.bars;
      bars.forEach((bar, i) => {
        barByTime.set(bar.time, bar);
        prevCloseByTime.set(bar.time, i > 0 ? bars[i - 1].close : bar.open);
      });
      lastBarRef.current = bars.length > 0 ? { ...bars[bars.length - 1] } : null;

      const zoneAutoscaleProvider = (
        original: () => AutoscaleInfo | null
      ): AutoscaleInfo | null => {
        const res = original();
        if (!res || !res.priceRange || !priceZones || !showZones || isIntraday) {
          return res;
        }
        const baseMin = res.priceRange.minValue;
        const baseMax = res.priceRange.maxValue;
        const targetMin = Math.min(baseMin, priceZones.cutLoss, priceZones.entryLow);
        const targetMax = Math.max(
          baseMax,
          priceZones.fairValueTarget,
          priceZones.entryHigh
        );
        const span = Math.max(targetMax - targetMin, targetMax * 0.04, 1);
        const pad = span * 0.05;
        return {
          ...res,
          priceRange: {
            minValue: Math.max(0, targetMin - pad),
            maxValue: targetMax + pad,
          },
        };
      };

      if (priceStyle === "candle") {
        const candleSeries = mainChart.addSeries(CandlestickSeries, {
          upColor: positive,
          downColor: negative,
          borderVisible: false,
          wickUpColor: positive,
          wickDownColor: negative,
          autoscaleInfoProvider: zoneAutoscaleProvider,
        });
        candleSeries.setData(
          bars.map((b) => ({
            time: b.time as Time,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
          }))
        );
        createdPriceSeries = candleSeries;
      } else {
        const areaSeries = mainChart.addSeries(AreaSeries, {
          lineColor: positive,
          topColor: isDark ? "rgba(52, 211, 153, 0.28)" : "rgba(4, 120, 87, 0.18)",
          bottomColor: isDark ? "rgba(52, 211, 153, 0.01)" : "rgba(4, 120, 87, 0.01)",
          lineWidth: 2,
          crosshairMarkerRadius: 4,
          autoscaleInfoProvider: zoneAutoscaleProvider,
        });
        areaSeries.setData(
          bars.map((b) => ({
            time: b.time as Time,
            value: b.close,
          }))
        );
        createdPriceSeries = areaSeries;
      }

      // Decision Price Zones
      if (priceZones && showZones && createdPriceSeries) {
        createdPriceSeries.createPriceLine({
          price: priceZones.fairValueTarget,
          color: infoColor,
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `Fair Value (${priceZones.fairValueTarget.toLocaleString("id-ID")})`,
        });
        createdPriceSeries.createPriceLine({
          price: priceZones.entryHigh,
          color: positive,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: "Entry High",
        });
        createdPriceSeries.createPriceLine({
          price: priceZones.entryLow,
          color: positive,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: "Entry Low",
        });
        createdPriceSeries.createPriceLine({
          price: priceZones.cutLoss,
          color: negative,
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: `Cut Loss (${priceZones.cutLoss.toLocaleString("id-ID")})`,
        });
      }

      // Active Demo Trading Position Lines (Avg Buy, SL, TP)
      if (demoPosition && createdPriceSeries) {
        createdPriceSeries.createPriceLine({
          price: Math.round(demoPosition.avgPrice),
          color: "#0EA5E9",
          lineWidth: 2,
          lineStyle: LineStyle.Solid,
          axisLabelVisible: true,
          title: `DEMO POS (${demoPosition.lots} lot @ ${Math.round(demoPosition.avgPrice).toLocaleString("id-ID")})`,
        });
        if (demoPosition.stopLoss) {
          createdPriceSeries.createPriceLine({
            price: demoPosition.stopLoss,
            color: "#F43F5E",
            lineWidth: 1,
            lineStyle: LineStyle.LargeDashed,
            axisLabelVisible: true,
            title: `DEMO SL`,
          });
        }
        if (demoPosition.takeProfit) {
          createdPriceSeries.createPriceLine({
            price: demoPosition.takeProfit,
            color: "#10B981",
            lineWidth: 1,
            lineStyle: LineStyle.LargeDashed,
            axisLabelVisible: true,
            title: `DEMO TP`,
          });
        }
      }

      // Active Price Alert Lines
      if (createdPriceSeries) {
        for (const alrt of activeAlerts) {
          createdPriceSeries.createPriceLine({
            price: alrt.targetPrice,
            color: "#F59E0B",
            lineWidth: 1,
            lineStyle: LineStyle.SparseDotted,
            axisLabelVisible: true,
            title: `ALERT ${alrt.condition === "above" ? "≥" : "≤"}`,
          });
        }
      }

      // Dynamic 88-Indicator Overlays Engine
      for (const inst of visibleOverlays) {
        const res = computeIndicator(inst, bars);
        for (const s of res.series) {
          if (s.kind === "price_line" && s.priceValue !== undefined && createdPriceSeries) {
            createdPriceSeries.createPriceLine({
              price: s.priceValue,
              color: s.color,
              lineWidth: 1,
              lineStyle: LineStyle.SparseDotted,
              axisLabelVisible: false,
              title: `${s.label} (${s.priceValue.toLocaleString("id-ID")})`,
            });
          } else if (s.kind === "line" && s.points && s.points.length > 0) {
            const lineSeries = mainChart.addSeries(LineSeries, {
              color: s.color,
              lineWidth: s.lineWidth ?? 2,
              lineStyle: s.dashed ? LineStyle.Dashed : LineStyle.Solid,
              priceLineVisible: false,
              lastValueVisible: false,
              crosshairMarkerVisible: false,
            });
            lineSeries.setData(
              s.points.map((pt) => ({ time: pt.time as Time, value: pt.value }))
            );
          }
        }
      }

      if (showVolume) {
        const volSeries = mainChart.addSeries(HistogramSeries, {
          priceFormat: { type: "volume" },
          priceScaleId: "",
          lastValueVisible: false,
          priceLineVisible: false,
        });
        volSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.82, bottom: 0 },
        });
        volSeries.setData(
          bars.map((b) => ({
            time: b.time as Time,
            value: b.volume,
            color:
              b.close >= b.open
                ? isDark
                  ? "rgba(52, 211, 153, 0.25)"
                  : "rgba(4, 120, 87, 0.2)"
                : isDark
                  ? "rgba(251, 113, 133, 0.25)"
                  : "rgba(190, 18, 60, 0.2)",
          }))
        );
        createdVolSeries = volSeries;
      }
    } else {
      const activeCompare = chartData.compareSeries.filter(
        (s) => !s.isBenchmark || includeIhsg
      );
      activeCompare.forEach((seriesItem, idx) => {
        const isBench = Boolean(seriesItem.isBenchmark);
        const color = isBench
          ? isDark
            ? "#94A3B8"
            : "#475569"
          : palette[idx % palette.length];
        const lineSeries = mainChart.addSeries(LineSeries, {
          color,
          lineWidth: isBench ? 1 : 2,
          lineStyle: isBench ? LineStyle.Dashed : LineStyle.Solid,
          priceLineVisible: false,
          lastValueVisible: true,
          title: seriesItem.ticker,
        });
        lineSeries.setData(
          seriesItem.points.map((p) => ({
            time: p.time as Time,
            value: p.value,
          }))
        );
        compareSeriesMap.set(seriesItem.ticker, lineSeries);
      });
    }

    mainChart.timeScale().fitContent();
    mainSeriesRef.current = createdPriceSeries;
    volumeSeriesRef.current = createdVolSeries;

    const frameId = window.requestAnimationFrame(() => {
      setChartHandles({ chart: mainChart, series: createdPriceSeries });
    });

    const handleCrosshair = (param: MouseEventParams<Time>) => {
      if (!param.time || !param.point) {
        onPriceReadoutRef.current(null);
        onCompareHoverRef.current(null);
        return;
      }
      if (viewMode === "price-zone") {
        const key =
          typeof param.time === "number" ? param.time : String(param.time);
        const bar = barByTime.get(key);
        if (!bar) {
          onPriceReadoutRef.current(null);
          return;
        }
        const prevClose = prevCloseByTime.get(key) ?? bar.open;
        const changePct =
          prevClose > 0 ? ((bar.close - prevClose) / prevClose) * 100 : 0;
        onPriceReadoutRef.current({
          date: formatChartTimeId(bar.time),
          open: bar.open,
          high: bar.high,
          low: bar.low,
          close: bar.close,
          volume: bar.volume,
          changePct,
        });
      } else {
        const map: Record<string, number> = {};
        compareSeriesMap.forEach((seriesApi, ticker) => {
          const val = param.seriesData.get(seriesApi) as
            | { value?: number }
            | undefined;
          if (val && typeof val.value === "number") {
            map[ticker] = val.value;
          }
        });
        onCompareHoverRef.current(Object.keys(map).length > 0 ? map : null);
      }
    };

    mainChart.subscribeCrosshairMove(handleCrosshair);

    // Up to 3 Stacked Synchronized Oscillator Sub-Panes (from 88-Indicator Engine)
    const paneCharts: { el: HTMLDivElement; chart: IChartApi }[] = [];
    let isSyncingRange = false;

    if (viewMode === "price-zone") {
      visiblePanes.forEach((inst, idx) => {
        const paneEl = paneContainersRef.current[idx];
        if (!paneEl) return;

        const pChart = createChart(paneEl, {
          width: paneEl.clientWidth,
          height: paneEl.clientHeight,
          layout: {
            background: { type: ColorType.Solid, color: "transparent" },
            textColor,
            fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
            fontSize: 10,
            attributionLogo: false,
          },
          grid: {
            vertLines: { color: gridColor },
            horzLines: { color: gridColor },
          },
          crosshair: {
            mode: CrosshairMode.Normal,
            vertLine: { color: crosshairColor, style: LineStyle.Dashed },
            horzLine: { color: crosshairColor, style: LineStyle.Dashed },
          },
          rightPriceScale: {
            borderColor,
            scaleMargins: { top: 0.12, bottom: 0.12 },
          },
          timeScale: {
            borderColor,
            visible: false,
            rightOffset: 6,
            fixLeftEdge: true,
          },
        });

        const computed = computeIndicator(inst, chartData.bars);
        let firstSeries: ISeriesApi<SeriesType> | null = null;

        for (const s of computed.series) {
          if (s.kind === "histogram" && s.histogram && s.histogram.length > 0) {
            const hSeries = pChart.addSeries(HistogramSeries, {
              priceLineVisible: false,
              lastValueVisible: false,
            });
            hSeries.setData(
              s.histogram.map((pt) => ({
                time: pt.time as Time,
                value: pt.value,
                color: pt.color,
              }))
            );
            if (!firstSeries) firstSeries = hSeries;
          } else if (s.kind === "line" && s.points && s.points.length > 0) {
            const lSeries = pChart.addSeries(LineSeries, {
              color: s.color,
              lineWidth: s.lineWidth ?? 2,
              lineStyle: s.dashed ? LineStyle.Dashed : LineStyle.Solid,
              priceLineVisible: false,
              lastValueVisible: true,
              title: s.label,
            });
            lSeries.setData(
              s.points.map((pt) => ({ time: pt.time as Time, value: pt.value }))
            );
            if (!firstSeries) firstSeries = lSeries;
          }
        }

        if (firstSeries && computed.refLines) {
          for (const rl of computed.refLines) {
            firstSeries.createPriceLine({
              price: rl.value,
              color: rl.color,
              lineWidth: 1,
              lineStyle: LineStyle.Dashed,
              axisLabelVisible: true,
              title: rl.label ?? "",
            });
          }
        }

        pChart.timeScale().fitContent();

        pChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
          if (!range || isSyncingRange) return;
          isSyncingRange = true;
          mainChart.timeScale().setVisibleLogicalRange(range);
          for (const other of paneCharts) {
            if (other.chart !== pChart) {
              other.chart.timeScale().setVisibleLogicalRange(range);
            }
          }
          isSyncingRange = false;
        });

        paneCharts.push({ el: paneEl, chart: pChart });
      });

      if (paneCharts.length > 0) {
        mainChart.timeScale().subscribeVisibleLogicalRangeChange((range) => {
          if (!range || isSyncingRange) return;
          isSyncingRange = true;
          for (const p of paneCharts) {
            p.chart.timeScale().setVisibleLogicalRange(range);
          }
          isSyncingRange = false;
        });
      }
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width <= 0 || height <= 0) continue;
        if (entry.target === mainEl) {
          mainChart.applyOptions({ width, height });
        } else {
          const found = paneCharts.find((p) => p.el === entry.target);
          found?.chart.applyOptions({ width, height });
        }
      }
    });

    resizeObserver.observe(mainEl);
    for (const p of paneCharts) resizeObserver.observe(p.el);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      mainChart.unsubscribeCrosshairMove(handleCrosshair);
      mainSeriesRef.current = null;
      volumeSeriesRef.current = null;
      chartApiExportRef.current = null;
      mainChart.remove();
      for (const p of paneCharts) p.chart.remove();
    };
  }, [
    chartData,
    priceZones,
    demoPosition,
    activeAlerts,
    viewMode,
    priceStyle,
    visibleOverlays,
    visiblePanes,
    showVolume,
    showZones,
    includeIhsg,
    isDark,
    chartApiExportRef,
  ]);

  // Smooth Live Breathing Candle Update via SSE
  React.useEffect(() => {
    if (
      viewMode !== "price-zone" ||
      !liveTick ||
      !mainSeriesRef.current ||
      !lastBarRef.current
    ) {
      return;
    }

    const last = lastBarRef.current;
    const nextPrice = liveTick.price;
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) return;

    const updated: ChartOhlcvBar = {
      ...last,
      close: nextPrice,
      high: Math.max(last.high, nextPrice),
      low: Math.min(last.low, nextPrice),
      volume: Math.max(last.volume, liveTick.volume || last.volume),
    };
    lastBarRef.current = updated;

    try {
      if (priceStyle === "candle") {
        mainSeriesRef.current.update({
          time: updated.time as Time,
          open: updated.open,
          high: updated.high,
          low: updated.low,
          close: updated.close,
        });
      } else {
        mainSeriesRef.current.update({
          time: updated.time as Time,
          value: updated.close,
        });
      }
      if (volumeSeriesRef.current && showVolume) {
        volumeSeriesRef.current.update({
          time: updated.time as Time,
          value: updated.volume,
          color:
            updated.close >= updated.open
              ? isDark
                ? "rgba(52, 211, 153, 0.25)"
                : "rgba(4, 120, 87, 0.2)"
              : isDark
                ? "rgba(251, 113, 133, 0.25)"
                : "rgba(190, 18, 60, 0.2)",
        });
      }
    } catch {
      // ignore edge transitions
    }
  }, [liveTick, viewMode, priceStyle, showVolume, isDark]);

  return (
    <div className="flex flex-1 flex-col gap-2">
      <div className={cn("relative w-full flex-1", heightClass)}>
        <div
          ref={mainContainerRef}
          className="h-full w-full"
          aria-label="Kanvas grafik harga live"
        />
        {viewMode === "price-zone" && (
          <ChartDrawingOverlay
            ticker={chartData.ticker}
            chartApi={chartHandles.chart}
            priceSeries={chartHandles.series}
            bars={chartData.bars}
            isDark={isDark}
          />
        )}
      </div>

      {viewMode === "price-zone" &&
        visiblePanes.map((paneInst, idx) => (
          <div
            key={paneInst.instanceId}
            className="rounded-xl border border-border-subtle bg-canvas/50 pt-1"
          >
            <div className="flex items-center justify-between px-2.5 text-[10px] font-mono text-ink-muted">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink-secondary">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: paneInst.color }}
                />
                {formatIndicatorChipLabel(paneInst)}
              </span>
              <span>Pane {idx + 1}</span>
            </div>
            <div
              ref={(el) => {
                paneContainersRef.current[idx] = el;
              }}
              className="h-[108px] w-full"
              aria-label={`Sub-panel ${formatIndicatorChipLabel(paneInst)}`}
            />
          </div>
        ))}
    </div>
  );
}

const DRAW_TOOLS: {
  id: DrawingToolType;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "cursor", label: "Cursor / Pan Chart (Esc)", Icon: MousePointer2 },
  { id: "trendline", label: "Trendline (2 Points)", Icon: TrendingUp },
  { id: "hline", label: "Support / Resistance Line", Icon: Minus },
  { id: "fib", label: "Fibonacci Retracement", Icon: SlidersHorizontal },
  { id: "rect", label: "Demand / Supply Zone", Icon: Square },
  { id: "long_pos", label: "Long Position R:R Box", Icon: TrendingUp },
  { id: "short_pos", label: "Short Position R:R Box", Icon: TrendingDown },
];

export function InteractiveCharts() {
  const { locale, t, ui } = useT();
  const activeTickers = useStockStore((s) => s.activeTickers);
  const focusedTicker = useStockStore((s) => s.focusedTicker);
  const isSingleStockMode = useStockStore((s) => s.isSingleStockMode);

  const compareData = useMarketDataStore((s) => s.compareData);
  const liveTicks = useMarketDataStore((s) => s.liveTicks);
  const streamConnected = useMarketDataStore((s) => s.streamConnected);
  const marketSession = useMarketDataStore((s) => s.marketSession);

  const activeIndicators = useChartIndicatorsStore((s) => s.activeIndicators);
  const toggleIndicatorVis = useChartIndicatorsStore((s) => s.toggleVisibility);
  const removeIndicator = useChartIndicatorsStore((s) => s.removeIndicator);

  const demoPositions = usePaperTradingStore((s) => s.positions);
  const openQuickTrade = usePaperTradingStore((s) => s.openQuickTrade);

  const alerts = usePriceAlertsStore((s) => s.alerts);
  const openAlertModal = usePriceAlertsStore((s) => s.openAlertModal);

  const activeTool = useChartDrawingsStore((s) => s.activeTool);
  const magnetEnabled = useChartDrawingsStore((s) => s.magnetEnabled);
  const drawingsByTicker = useChartDrawingsStore((s) => s.drawingsByTicker);
  const setActiveTool = useChartDrawingsStore((s) => s.setActiveTool);
  const toggleMagnet = useChartDrawingsStore((s) => s.toggleMagnet);
  const undoDrawing = useChartDrawingsStore((s) => s.undoDrawing);
  const clearTickerDrawings = useChartDrawingsStore((s) => s.clearTickerDrawings);

  const { resolvedTheme } = useTheme();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const isDark = isMounted && resolvedTheme === "dark";

  const [viewMode, setViewMode] = React.useState<ChartViewMode>("price-zone");
  const [timeframe, setTimeframe] = React.useState<ChartTimeframe>("1Y");
  const [priceStyle, setPriceStyle] = React.useState<PriceStyle>("candle");
  const [showVolume, setShowVolume] = React.useState(true);
  const [showZones, setShowZones] = React.useState(true);
  const [showDrawBar, setShowDrawBar] = React.useState(true);
  const [includeIhsg, setIncludeIhsg] = React.useState(true);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const [isIndModalOpen, setIsIndModalOpen] = React.useState(false);
  const [editingIndId, setEditingIndId] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const chartApiExportRef = React.useRef<IChartApi | null>(null);

  const [chartState, setChartState] = React.useState<{
    data: ChartApiResponse | null;
    loading: boolean;
    error: string | null;
  }>({ data: null, loading: true, error: null });

  const [hoverPriceState, setHoverPriceState] = React.useState<{
    key: string;
    value: CrosshairPriceReadout;
  } | null>(null);
  const [hoverCompareState, setHoverCompareState] = React.useState<{
    key: string;
    value: Record<string, number>;
  } | null>(null);

  // Alt+I shortcut to open 88-Indicator Library Modal
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === "i") {
        e.preventDefault();
        setEditingIndId(null);
        setIsIndModalOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const peersKey = activeTickers.join(",");

  React.useEffect(() => {
    if (!focusedTicker) return;
    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      await Promise.resolve();
      if (cancelled) return;
      setChartState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const peers = peersKey.split(",").filter(Boolean);
        const res = await fetchChartApi(
          focusedTicker,
          timeframe,
          peers,
          controller.signal
        );
        if (cancelled) return;
        setChartState({ data: res, loading: false, error: null });
      } catch (err: unknown) {
        if (cancelled) return;
        if (err instanceof Error && err.name === "AbortError") return;
        setChartState({
          data: null,
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : "Gagal memuat grafik live dari backend.",
        });
      }
    };

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [focusedTicker, timeframe, peersKey, reloadNonce]);

  React.useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeTool === "cursor") {
        setIsFullscreen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen, activeTool]);

  const contextKey = `${focusedTicker}:${timeframe}:${viewMode}`;
  const hoverPrice =
    hoverPriceState?.key === contextKey ? hoverPriceState.value : null;
  const hoverCompare =
    hoverCompareState?.key === contextKey ? hoverCompareState.value : null;

  const handlePriceReadout = React.useCallback(
    (readout: CrosshairPriceReadout | null) => {
      setHoverPriceState(readout ? { key: contextKey, value: readout } : null);
    },
    [contextKey]
  );

  const handleCompareHover = React.useCallback(
    (map: Record<string, number> | null) => {
      setHoverCompareState(map ? { key: contextKey, value: map } : null);
    },
    [contextKey]
  );

  const handleSnapshotPng = () => {
    const api = chartApiExportRef.current;
    if (!api) return;
    try {
      const canvas = api.takeScreenshot();
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `equilens-${focusedTicker}-${timeframe}.png`;
      link.click();
    } catch {
      // ignore screenshot failure
    }
  };

  const chartData = chartState.data;
  const focusedStock = compareData?.stocks?.find(
    (s) => s.ticker === focusedTicker
  );
  const liveTick = liveTicks[focusedTicker];
  const priceZones: PriceZonesApi | null =
    compareData?.decisionProfiles?.[focusedTicker]?.priceZones ??
    chartData?.priceZones ??
    null;

  const demoPosition = demoPositions[focusedTicker];
  const activeTickerAlerts = React.useMemo(
    () => alerts.filter((a) => a.ticker === focusedTicker && a.active),
    [alerts, focusedTicker]
  );

  const latestBar = chartData?.bars?.[chartData.bars.length - 1];
  const prevBar =
    chartData && chartData.bars.length >= 2
      ? chartData.bars[chartData.bars.length - 2]
      : latestBar;

  const effectiveClose =
    liveTick?.price ?? latestBar?.close ?? focusedStock?.price ?? 0;
  const effectiveChangePct =
    liveTick?.changePercent ??
    focusedStock?.changePercent ??
    (latestBar && prevBar && prevBar.close > 0
      ? ((latestBar.close - prevBar.close) / prevBar.close) * 100
      : 0);

  const displayReadout: CrosshairPriceReadout | null = hoverPrice
    ? hoverPrice
    : latestBar
      ? {
          date: formatChartTimeId(latestBar.time),
          open: latestBar.open,
          high: Math.max(latestBar.high, effectiveClose),
          low: Math.min(latestBar.low, effectiveClose),
          close: effectiveClose,
          volume: Math.max(latestBar.volume, liveTick?.volume ?? 0),
          changePct: effectiveChangePct,
        }
      : null;

  const techConsensus = React.useMemo(
    () => (chartData?.bars ? computeTechnicalConsensus(chartData.bars) : null),
    [chartData]
  );

  const palette = isDark ? COMPARE_PALETTE_DARK : COMPARE_PALETTE_LIGHT;
  const compareLegend: CompareLegendItem[] = React.useMemo(() => {
    if (!chartData) return [];
    return chartData.compareSeries
      .filter((s) => !s.isBenchmark || includeIhsg)
      .map((s, idx) => ({
        ticker: s.ticker,
        isBenchmark: s.isBenchmark,
        color: s.isBenchmark
          ? isDark
            ? "#94A3B8"
            : "#475569"
          : palette[idx % palette.length],
        latestPct: s.latestPct,
        hoverPct: hoverCompare?.[s.ticker] ?? null,
      }));
  }, [chartData, includeIhsg, isDark, palette, hoverCompare]);

  const tickerDrawingsCount = (drawingsByTicker[focusedTicker] ?? []).length;

  const renderChartBody = (fullscreenMode: boolean) => (
    <div className="flex flex-1 flex-col">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold tracking-tight text-ink sm:text-lg">
              {viewMode === "price-zone" ? (
                <>
                  <span className="font-mono">{focusedTicker}</span>
                  <span className="ml-2 text-sm font-medium text-ink-muted">
                    {focusedStock?.name ?? ""}
                  </span>
                </>
              ) : (
                <span>{t.chart.comparePct}</span>
              )}
            </h2>

            {/* Live Stream Pulse Pill */}
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold",
                marketSession?.isOpen && streamConnected
                  ? "border-positive-border bg-positive-soft text-positive"
                  : "border-border-subtle bg-elevated text-ink-secondary"
              )}
            >
              <Radio
                className={cn(
                  "h-3 w-3",
                  marketSession?.isOpen && streamConnected && "animate-pulse"
                )}
              />
              <span>
                {marketSession?.isOpen
                  ? "SSE Live"
                  : translateSession(marketSession?.status, t)}
              </span>
            </span>

            {viewMode === "price-zone" && techConsensus && (
              <span
                title={techConsensus.tags.join(" • ")}
                className={cn(
                  "hidden rounded-full border px-2 py-0.5 text-[11px] font-semibold sm:inline-flex",
                  techConsensus.bias === "Bullish"
                    ? "border-positive-border bg-positive-soft text-positive"
                    : techConsensus.bias === "Bearish"
                      ? "border-negative-border bg-negative-soft text-negative"
                      : "border-border-subtle bg-elevated text-ink-secondary"
                )}
              >
                {techConsensus.bias}
              </span>
            )}
          </div>

          {viewMode === "price-zone" && displayReadout ? (
            <div
              key={`${focusedTicker}-${liveTick?.tickSeq ?? 0}`}
              className={cn(
                "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md text-xs",
                !hoverPrice &&
                  liveTick?.direction === "up" &&
                  "animate-tick-up",
                !hoverPrice &&
                  liveTick?.direction === "down" &&
                  "animate-tick-down"
              )}
            >
              <span className="font-mono text-[11px] text-ink-muted">
                {displayReadout.date}
              </span>
              <span className="font-sans text-sm font-bold text-ink tabular-nums">
                {formatRupiah(Math.round(displayReadout.close))}
              </span>
              <span
                className={cn(
                  "font-sans text-xs font-semibold tabular-nums",
                  displayReadout.changePct >= 0 ? "text-positive" : "text-negative"
                )}
              >
                {formatPercent(displayReadout.changePct)}
              </span>
              <span className="hidden text-[11px] text-ink-muted sm:inline tabular-nums">
                O {Math.round(displayReadout.open).toLocaleString("id-ID")} • H{" "}
                {Math.round(displayReadout.high).toLocaleString("id-ID")} • L{" "}
                {Math.round(displayReadout.low).toLocaleString("id-ID")} • Vol{" "}
                {formatCompactVol(displayReadout.volume)}
              </span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-ink-muted">
              {isSingleStockMode
                ? `${focusedTicker} vs IHSG (^JKSE) — ${timeframe}`
                : `${activeTickers.join(" • ")} (${timeframe})`}
            </p>
          )}
        </div>

        {/* Mode Switcher + Snapshot + Fullscreen */}
        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="Chart View Mode"
            className="inline-flex rounded-lg border border-border-subtle bg-elevated p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode("price-zone")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors whitespace-nowrap",
                viewMode === "price-zone"
                  ? "bg-surface font-semibold text-ink shadow-xs"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {t.chart.proChart}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("compare-pct")}
              className={cn(
                "rounded-md px-2.5 py-1 transition-colors whitespace-nowrap",
                viewMode === "compare-pct"
                  ? "bg-surface font-semibold text-ink shadow-xs"
                  : "font-medium text-ink-muted hover:text-ink"
              )}
            >
              {t.chart.comparePct}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSnapshotPng}
            title={t.chart.snapshot}
            aria-label={t.chart.snapshot}
            className="hidden h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary hover:bg-elevated hover:text-ink sm:inline-flex"
          >
            <Camera className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            aria-label={t.chart.fullscreen}
            title={t.chart.fullscreen}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-surface text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
          >
            {fullscreenMode ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Pro Controls Toolbar */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-y border-border-subtle py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Timeframe"
            className="inline-flex rounded-lg border border-border-subtle bg-elevated p-0.5"
          >
            {TIMEFRAMES.map((tf) => {
              const active = timeframe === tf;
              const isIntra = tf === "1D" || tf === "5D";
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={cn(
                    "rounded-md px-2 py-1 font-mono text-[11px] transition-colors",
                    active
                      ? "bg-surface font-bold text-ink shadow-xs"
                      : "font-medium text-ink-muted hover:text-ink",
                    isIntra && !active && "text-info/80"
                  )}
                >
                  {tf}
                </button>
              );
            })}
          </div>

          {viewMode === "price-zone" && (
            <div className="inline-flex rounded-lg border border-border-subtle bg-elevated p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPriceStyle("candle")}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] transition-colors",
                  priceStyle === "candle"
                    ? "bg-surface font-semibold text-ink shadow-xs"
                    : "font-medium text-ink-muted hover:text-ink"
                )}
              >
                Candle
              </button>
              <button
                type="button"
                onClick={() => setPriceStyle("area")}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] transition-colors",
                  priceStyle === "area"
                    ? "bg-surface font-semibold text-ink shadow-xs"
                    : "font-medium text-ink-muted hover:text-ink"
                )}
              >
                Area
              </button>
            </div>
          )}
        </div>

        {/* Right Action Controls: 88 Indicators Library, Zones, Vol, Draw, Alert, Demo Trade */}
        <div className="flex flex-wrap items-center gap-1.5">
          {viewMode === "price-zone" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingIndId(null);
                  setIsIndModalOpen(true);
                }}
                title={`${t.chart.indicators} (${INDICATOR_REGISTRY.length}) — Alt+I`}
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors",
                  activeIndicators.length > 0
                    ? "border-info-border bg-info-soft text-info"
                    : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                )}
              >
                <span className="font-mono text-[11px]">ƒx</span>
                <span>{t.chart.indicators}</span>
                <span className="rounded bg-info/20 px-1 font-mono text-[10px]">
                  {activeIndicators.length}/{INDICATOR_REGISTRY.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowZones((v) => !v)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                  showZones
                    ? "border-positive-border bg-positive-soft text-positive"
                    : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                )}
              >
                {t.chart.priceZones}
              </button>

              <button
                type="button"
                onClick={() => setShowVolume((v) => !v)}
                className={cn(
                  "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors",
                  showVolume
                    ? "border-border-strong bg-elevated text-ink"
                    : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                )}
              >
                {t.chart.volume}
              </button>

              <button
                type="button"
                onClick={() => setShowDrawBar((v) => !v)}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors",
                  showDrawBar || tickerDrawingsCount > 0
                    ? "border-info-border bg-info-soft text-info"
                    : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                )}
              >
                <PencilRuler className="h-3 w-3" />
                <span className="hidden sm:inline">{t.chart.draw}</span>
              </button>

              <button
                type="button"
                onClick={() => openAlertModal(focusedTicker)}
                title={`${t.chart.alert} (Alt+A)`}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition-colors",
                  activeTickerAlerts.length > 0
                    ? "border-caution-border bg-caution-soft text-caution"
                    : "border-border-subtle bg-surface text-ink-secondary hover:text-ink"
                )}
              >
                <Bell className="h-3 w-3" />
                <span className="hidden md:inline">{t.chart.alert}</span>
                {activeTickerAlerts.length > 0 && (
                  <span className="font-mono text-[10px]">
                    {activeTickerAlerts.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => openQuickTrade(focusedTicker, "BUY")}
                title={`${t.chart.demoTrade} (Alt+T)`}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border-strong bg-elevated px-2.5 text-[11px] font-semibold text-ink transition-colors hover:border-accent/70 hover:text-accent"
              >
                <Wallet className="h-3 w-3 text-positive" />
                <span>{t.chart.demoTrade}</span>
              </button>
            </>
          ) : (
            isSingleStockMode && (
              <button
                type="button"
                onClick={() => setIncludeIhsg((v) => !v)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  includeIhsg
                    ? "border-border-strong bg-elevated text-ink"
                    : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                )}
              >
                vs IHSG
              </button>
            )
          )}
        </div>
      </div>

      {/* Active Indicator Legend Chips (TradingView-Style quick toggle/edit/remove) */}
      {viewMode === "price-zone" && activeIndicators.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {activeIndicators.map((inst) => (
            <div
              key={inst.instanceId}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[10px] transition-opacity",
                !inst.visible && "opacity-45"
              )}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: inst.color }}
              />
              <span className="font-semibold text-ink">
                {formatIndicatorChipLabel(inst)}
              </span>
              <button
                type="button"
                onClick={() => toggleIndicatorVis(inst.instanceId)}
                title="Hide / Show"
                className="ml-0.5 text-ink-muted hover:text-ink"
              >
                {inst.visible ? (
                  <Eye className="h-3 w-3" />
                ) : (
                  <EyeOff className="h-3 w-3" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingIndId(inst.instanceId);
                  setIsIndModalOpen(true);
                }}
                title="Edit Parameters"
                className="text-ink-muted hover:text-info"
              >
                <SlidersHorizontal className="h-2.5 w-2.5" />
              </button>
              <button
                type="button"
                onClick={() => removeIndicator(inst.instanceId)}
                title="Remove"
                className="text-ink-muted hover:text-negative"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Compare Legend Strip */}
      {viewMode === "compare-pct" && compareLegend.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          {compareLegend.map((item) => {
            const val = item.hoverPct ?? item.latestPct;
            return (
              <div
                key={item.ticker}
                className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-canvas px-2 py-1 text-xs"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="font-mono font-semibold text-ink">
                  {item.ticker}
                </span>
                <span
                  className={cn(
                    "font-sans font-semibold tabular-nums",
                    val >= 0 ? "text-positive" : "text-negative"
                  )}
                >
                  {formatPercent(val)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Main Chart Body + Optional Left Vertical Drawing Toolbar */}
      <div className="relative mt-3 flex flex-1 gap-2">
        {viewMode === "price-zone" && showDrawBar && (
          <div
            aria-label="Toolbar alat gambar analisis teknikal"
            className="hidden shrink-0 flex-col items-center gap-1 rounded-xl border border-border-subtle bg-canvas/80 p-1.5 sm:flex"
          >
            {DRAW_TOOLS.map(({ id, label, Icon }) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTool(id)}
                  title={label}
                  aria-label={label}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                    active
                      ? "bg-cta text-cta-fg shadow-xs"
                      : "text-ink-secondary hover:bg-elevated hover:text-ink"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}

            <div className="my-0.5 h-px w-5 bg-border-subtle" />

            <button
              type="button"
              onClick={toggleMagnet}
              title="Magnet OHLC Snap"
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
                magnetEnabled
                  ? "bg-info-soft text-info"
                  : "text-ink-muted hover:bg-elevated hover:text-ink"
              )}
            >
              <Magnet className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => undoDrawing(focusedTicker)}
              disabled={tickerDrawingsCount === 0}
              title="Undo"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary hover:bg-elevated hover:text-ink disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => clearTickerDrawings(focusedTicker)}
              disabled={tickerDrawingsCount === 0}
              title="Clear Drawings"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-negative-soft hover:text-negative disabled:opacity-35"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="relative flex min-w-0 flex-1 flex-col">
          {chartState.loading && !chartData ? (
            <div className="flex min-h-[340px] flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-border-subtle bg-canvas/60 text-xs text-ink-muted">
              <Loader2 className="h-5 w-5 animate-spin text-ink-secondary" />
              <span>
                {locale === "id"
                  ? `Memuat grafik live ${focusedTicker} (${timeframe})...`
                  : `Loading live chart ${focusedTicker} (${timeframe})...`}
              </span>
            </div>
          ) : chartState.error ? (
            <div className="flex min-h-[320px] flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-negative-border bg-negative-soft/40 p-6 text-center">
              <AlertTriangle className="h-6 w-6 text-negative" />
              <p className="text-sm font-semibold text-ink">
                {locale === "id"
                  ? `Grafik Live ${focusedTicker} Sementara Tidak Tersedia`
                  : `Live Chart for ${focusedTicker} Temporarily Unavailable`}
              </p>
              <p className="max-w-md text-xs text-ink-secondary">
                {chartState.error}
              </p>
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-cta px-3 py-1.5 text-xs font-semibold text-cta-fg"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{ui.common.retry}</span>
              </button>
            </div>
          ) : chartData && chartData.bars.length > 0 ? (
            <ChartCanvas
              heightClass={
                fullscreenMode
                  ? "min-h-[55vh]"
                  : "min-h-[380px] sm:min-h-[430px]"
              }
              chartData={chartData}
              priceZones={priceZones}
              demoPosition={demoPosition}
              activeAlerts={activeTickerAlerts}
              viewMode={viewMode}
              priceStyle={priceStyle}
              activeIndicators={activeIndicators}
              showVolume={showVolume}
              showZones={showZones}
              includeIhsg={includeIhsg}
              isDark={isDark}
              liveTick={liveTick}
              chartApiExportRef={chartApiExportRef}
              onPriceReadout={handlePriceReadout}
              onCompareHover={handleCompareHover}
            />
          ) : null}
        </div>
      </div>

      {/* Footer Info Strip */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
        <span className="font-mono">
          {chartData?.source ?? "Yahoo Finance + TradingView"} •{" "}
          {chartData?.bars.length ?? 0} bars • {INDICATOR_REGISTRY.length}{" "}
          {t.chart.indicators}
        </span>
        {activeTool !== "cursor" && (
          <span className="font-semibold text-accent">
            {t.chart.draw}: {DRAW_TOOLS.find((d) => d.id === activeTool)?.label} (Esc)
          </span>
        )}
      </div>
    </div>
  );

  return (
    <>
      <section
        aria-label={`${t.chart.proChart} ${focusedTicker}`}
        className="luxury-panel flex flex-1 flex-col rounded-2xl p-4 sm:p-5"
      >
        {renderChartBody(false)}
      </section>

      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${t.chart.proChart} ${focusedTicker}`}
          className="fixed inset-0 z-50 flex flex-col bg-canvas p-4 sm:p-6"
        >
          <div className="luxury-panel flex flex-1 flex-col overflow-y-auto rounded-2xl p-4 sm:p-6">
            {renderChartBody(true)}
          </div>
        </div>
      )}

      <IndicatorLibraryModal
        open={isIndModalOpen}
        onClose={() => {
          setIsIndModalOpen(false);
          setEditingIndId(null);
        }}
        initialEditInstanceId={editingIndId}
        lang={locale}
      />
    </>
  );
}
