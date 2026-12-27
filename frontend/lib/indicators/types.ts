import type { ChartLinePoint, ChartOhlcvBar } from "@/types/fundamental";

export type IndicatorCategory =
  | "moving_averages"
  | "channels_sr"
  | "momentum"
  | "trend_strength"
  | "volatility"
  | "volume";

export type IndicatorPlacement = "overlay" | "pane";

export interface IndicatorParamSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
}

export interface IndicatorDefinition {
  id: string;
  shortName: string;
  name: string;
  category: IndicatorCategory;
  placement: IndicatorPlacement;
  defaultColor: string;
  descriptionId: string;
  descriptionEn: string;
  params: IndicatorParamSpec[];
}

export interface ActiveIndicatorInstance {
  instanceId: string;
  indicatorId: string;
  params: Record<string, number>;
  color: string;
  visible: boolean;
}

export interface IndicatorHistogramPoint {
  time: string | number;
  value: number;
  color: string;
}

export interface IndicatorPlotSeries {
  id: string;
  label: string;
  kind: "line" | "histogram" | "price_line";
  color: string;
  lineWidth?: 1 | 2 | 3;
  dashed?: boolean;
  points?: ChartLinePoint[];
  histogram?: IndicatorHistogramPoint[];
  priceValue?: number;
}

export interface IndicatorComputeResult {
  series: IndicatorPlotSeries[];
  refLines?: { value: number; color: string; label?: string }[];
}

export interface IndicatorTemplate {
  id: string;
  nameId: string;
  nameEn: string;
  subtitleId: string;
  subtitleEn: string;
  items: { indicatorId: string; params?: Record<string, number>; color?: string }[];
}

export type IndicatorComputeFn = (
  bars: ChartOhlcvBar[],
  params: Record<string, number>,
  primaryColor: string
) => IndicatorComputeResult;
