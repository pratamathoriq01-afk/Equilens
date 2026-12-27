import type { ChartOhlcvBar } from "@/types/fundamental";
import type {
  ActiveIndicatorInstance,
  IndicatorComputeResult,
  IndicatorDefinition,
  IndicatorParamSpec,
  IndicatorTemplate,
} from "./types";
import { OVERLAY_COMPUTERS } from "./trendOverlay";
import { OSCILLATOR_COMPUTERS } from "./oscillators";

const P = (
  key: string,
  label: string,
  defaultValue: number,
  min = 2,
  max = 300,
  step = 1
): IndicatorParamSpec => ({ key, label, defaultValue, min, max, step });

export const INDICATOR_REGISTRY: IndicatorDefinition[] = [
  // === 1. Moving Averages & Trend Overlays (20) ===
  { id: "sma", shortName: "SMA", name: "Simple Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#3B82F6", descriptionId: "Rata-rata harga penutupan sederhana untuk melihat tren utama.", descriptionEn: "Simple arithmetic mean of closing prices to identify primary trend.", params: [P("period", "Period", 20, 2, 300)] },
  { id: "ema", shortName: "EMA", name: "Exponential Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#F59E0B", descriptionId: "Rata-rata eksponensial yang lebih responsif terhadap harga terbaru.", descriptionEn: "Exponential moving average reacting faster to recent price changes.", params: [P("period", "Period", 21, 2, 300)] },
  { id: "wma", shortName: "WMA", name: "Weighted Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#38BDF8", descriptionId: "Memberi bobot linear lebih tinggi pada candle terakhir.", descriptionEn: "Assigns linearly higher weight to the most recent candles.", params: [P("period", "Period", 20, 2, 200)] },
  { id: "hma", shortName: "HMA", name: "Hull Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#10B981", descriptionId: "Moving average super halus dengan lag minimal untuk entry cepat.", descriptionEn: "Ultra-smooth, low-lag moving average built for faster entries.", params: [P("period", "Period", 16, 4, 200)] },
  { id: "dema", shortName: "DEMA", name: "Double Exponential MA", category: "moving_averages", placement: "overlay", defaultColor: "#A78BFA", descriptionId: "Mengurangi keterlambatan EMA klasik dengan pembobotan ganda.", descriptionEn: "Reduces classic EMA lag via double exponential smoothing.", params: [P("period", "Period", 20, 2, 200)] },
  { id: "tema", shortName: "TEMA", name: "Triple Exponential MA", category: "moving_averages", placement: "overlay", defaultColor: "#EC4899", descriptionId: "Respons cepat terhadap pembalikan arah dengan smoothing tiga lapis.", descriptionEn: "Triple-smoothed exponential average for rapid trend turns.", params: [P("period", "Period", 20, 2, 200)] },
  { id: "smma", shortName: "SMMA", name: "Smoothed Moving Average (RMA)", category: "moving_averages", placement: "overlay", defaultColor: "#14B8A6", descriptionId: "Rata-rata halus gaya Wilder yang menyaring noise jangka pendek.", descriptionEn: "Wilder-style smoothed average filtering short-term market noise.", params: [P("period", "Period", 20, 2, 200)] },
  { id: "vwma", shortName: "VWMA", name: "Volume Weighted Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#8B5CF6", descriptionId: "Moving average berbobot volume untuk melacak harga institusi.", descriptionEn: "Volume-weighted moving average tracking institutional participation.", params: [P("period", "Period", 20, 2, 200)] },
  { id: "kama", shortName: "KAMA", name: "Kaufman Adaptive MA", category: "moving_averages", placement: "overlay", defaultColor: "#06B6D4", descriptionId: "Menyesuaikan kecepatan secara adaptif saat pasar trending vs sideways.", descriptionEn: "Adapts smoothing speed dynamically between trending and choppy markets.", params: [P("period", "Period", 10, 2, 100)] },
  { id: "zlema", shortName: "ZLEMA", name: "Zero-Lag EMA", category: "moving_averages", placement: "overlay", defaultColor: "#22C55E", descriptionId: "Menghilangkan lag EMA dengan koreksi momentum harga.", descriptionEn: "Eliminates EMA lag using momentum-adjusted price input.", params: [P("period", "Period", 20, 4, 200)] },
  { id: "alma", shortName: "ALMA", name: "Arnaud Legoux MA", category: "moving_averages", placement: "overlay", defaultColor: "#EAB308", descriptionId: "Filter kurva Gaussian untuk menjaga keseimbangan respons dan kehalusan.", descriptionEn: "Gaussian-weighted moving average balancing smoothness and responsiveness.", params: [P("period", "Period", 14, 4, 150), P("offset", "Offset", 0.85, 0.1, 0.99, 0.05), P("sigma", "Sigma", 6, 1, 15, 1)] },
  { id: "lsma", shortName: "LSMA", name: "Linear Regression Curve (LSMA)", category: "moving_averages", placement: "overlay", defaultColor: "#F97316", descriptionId: "Garis regresi linear kuadrat terkecil untuk memproyeksikan arah tren.", descriptionEn: "Least-squares linear regression curve projecting trend direction.", params: [P("period", "Period", 25, 5, 200)] },
  { id: "mcginley", shortName: "MD", name: "McGinley Dynamic", category: "moving_averages", placement: "overlay", defaultColor: "#6366F1", descriptionId: "Garis dinamis yang otomatis mengikuti percepatan/perlambatan pasar.", descriptionEn: "Self-adjusting dynamic line tracking market acceleration cleanly.", params: [P("period", "Period", 14, 3, 100)] },
  { id: "tma", shortName: "TMA", name: "Triangular Moving Average", category: "moving_averages", placement: "overlay", defaultColor: "#0EA5E9", descriptionId: "Double-smoothed SMA dengan bobot terbesar di tengah periode.", descriptionEn: "Double-smoothed SMA weighting the middle of the lookback window.", params: [P("period", "Period", 20, 4, 200)] },
  { id: "ema_ribbon", shortName: "Ribbon", name: "EMA Trend Ribbon (5-Line)", category: "moving_averages", placement: "overlay", defaultColor: "#38BDF8", descriptionId: "Pita 5 EMA bertingkat untuk menilai kekuatan dan perluasan tren.", descriptionEn: "5-tier EMA ribbon visualizing trend strength and expansion.", params: [P("period", "Base EMA", 8, 3, 50)] },
  { id: "golden_cross", shortName: "50/200", name: "Golden / Death Cross (SMA 50/200)", category: "moving_averages", placement: "overlay", defaultColor: "#F59E0B", descriptionId: "Pasangan klasik SMA 50 & SMA 200 untuk mendeteksi tren jangka panjang.", descriptionEn: "Classic SMA 50 & SMA 200 pair tracking major institutional cycles.", params: [P("fast", "Fast SMA", 50, 5, 150), P("slow", "Slow SMA", 200, 20, 300)] },
  { id: "supertrend", shortName: "SuperTrend", name: "SuperTrend (ATR Trend)", category: "moving_averages", placement: "overlay", defaultColor: "#10B981", descriptionId: "Indikator trailing stop-and-reverse berbasis ATR yang populer di trader pro.", descriptionEn: "ATR-based trend-following trailing line flipping between bullish & bearish.", params: [P("period", "ATR Period", 10, 3, 50), P("multiplier", "Multiplier", 3, 1, 6, 0.5)] },
  { id: "psar", shortName: "PSAR", name: "Parabolic SAR", category: "moving_averages", placement: "overlay", defaultColor: "#F59E0B", descriptionId: "Stop-and-Reverse untuk menentukan trailing stop saat tren kuat.", descriptionEn: "Wilder's Stop-and-Reverse levels for trailing trend exits.", params: [P("step", "Step", 0.02, 0.01, 0.1, 0.01), P("maxStep", "Max Step", 0.2, 0.1, 0.5, 0.05)] },
  { id: "ichimoku", shortName: "Ichimoku", name: "Ichimoku Cloud (9/26/52)", category: "moving_averages", placement: "overlay", defaultColor: "#38BDF8", descriptionId: "Sistem Jepang lengkap: Tenkan, Kijun, dan Awan Senkou A/B.", descriptionEn: "Complete Japanese equilibrium system: Tenkan, Kijun, and Senkou Cloud.", params: [P("tenkan", "Tenkan", 9, 4, 30), P("kijun", "Kijun", 26, 10, 60), P("senkouB", "Senkou B", 52, 20, 120)] },
  { id: "alligator", shortName: "Alligator", name: "Williams Alligator (13/8/5)", category: "moving_averages", placement: "overlay", defaultColor: "#10B981", descriptionId: "Tiga garis Jaw, Teeth, dan Lips karya Bill Williams untuk deteksi breakout.", descriptionEn: "Bill Williams' Jaw, Teeth, and Lips smoothed lines for breakout detection.", params: [] },

  // === 2. Channels, Bands & Support/Resistance (14) ===
  { id: "bb", shortName: "BB", name: "Bollinger Bands", category: "channels_sr", placement: "overlay", defaultColor: "#94A3B8", descriptionId: "Pita volatilitas standar deviasi untuk membaca squeeze & overextension.", descriptionEn: "Standard deviation volatility bands highlighting squeezes & extremes.", params: [P("period", "Period", 20, 5, 100), P("multiplier", "StdDev", 2, 1, 4, 0.5)] },
  { id: "keltner", shortName: "KC", name: "Keltner Channels", category: "channels_sr", placement: "overlay", defaultColor: "#38BDF8", descriptionId: "Kanal berbasis EMA + ATR untuk mendeteksi breakout tren bersih.", descriptionEn: "EMA + ATR envelope capturing clean volatility breakouts.", params: [P("period", "Period", 20, 5, 100), P("multiplier", "ATR Mult", 2, 1, 5, 0.5)] },
  { id: "donchian", shortName: "DC", name: "Donchian Channels", category: "channels_sr", placement: "overlay", defaultColor: "#10B981", descriptionId: "Batas High/Low N-periode strategi legendaris Turtle Traders.", descriptionEn: "N-period Highest High / Lowest Low breakout channel (Turtle strategy).", params: [P("period", "Period", 20, 5, 100)] },
  { id: "envelopes", shortName: "Env", name: "Moving Average Envelopes", category: "channels_sr", placement: "overlay", defaultColor: "#A78BFA", descriptionId: "Kanal persentase tetap di atas dan di bawah SMA.", descriptionEn: "Fixed-percentage upper and lower bands around an SMA.", params: [P("period", "Period", 20, 5, 100), P("percent", "Band %", 5, 1, 20, 0.5)] },
  { id: "price_channel", shortName: "PC", name: "Price Channel (High/Low)", category: "channels_sr", placement: "overlay", defaultColor: "#F59E0B", descriptionId: "Batas atas dan bawah rentang harga tertinggi-terendah.", descriptionEn: "Simple dynamic resistance and support channel from rolling extremes.", params: [P("period", "Period", 14, 4, 100)] },
  { id: "accel_bands", shortName: "ABands", name: "Acceleration Bands", category: "channels_sr", placement: "overlay", defaultColor: "#EC4899", descriptionId: "Pita akselerasi harga untuk menangkap ledakan momentum breakout.", descriptionEn: "Price-acceleration envelope identifying breakout surges.", params: [P("period", "Period", 20, 5, 100)] },
  { id: "linreg_channel", shortName: "LRC", name: "Linear Regression Channel", category: "channels_sr", placement: "overlay", defaultColor: "#60A5FA", descriptionId: "Kanal regresi linear ±σ untuk mendeteksi batas tren statistik.", descriptionEn: "Statistical linear regression trendline with ±σ channel bounds.", params: [P("period", "Period", 50, 10, 200), P("multiplier", "Sigma", 2, 1, 4, 0.5)] },
  { id: "stderr_bands", shortName: "SEB", name: "Standard Error Bands", category: "channels_sr", placement: "overlay", defaultColor: "#14B8A6", descriptionId: "Pita standar error yang menyempit saat tren stabil & lurus.", descriptionEn: "Standard error envelope narrowing during steady directional trends.", params: [P("period", "Period", 21, 5, 100), P("multiplier", "Mult", 2, 1, 4, 0.5)] },
  { id: "vwap", shortName: "VWAP", name: "VWAP (Volume Weighted Avg Price)", category: "channels_sr", placement: "overlay", defaultColor: "#EC4899", descriptionId: "Harga rata-rata wajar berbobot volume yang jadi patokan bandar/institusi.", descriptionEn: "Volume-weighted benchmark price widely tracked by institutional desks.", params: [] },
  { id: "vwap_bands", shortName: "VWAP±σ", name: "VWAP Standard Deviation Bands", category: "channels_sr", placement: "overlay", defaultColor: "#F472B6", descriptionId: "VWAP lengkap dengan batas atas/bawah deviasi standar.", descriptionEn: "VWAP with upper and lower standard deviation bands.", params: [P("multiplier", "StdDev", 1.5, 0.5, 3, 0.5)] },
  { id: "pivot_classic", shortName: "Pivots", name: "Classic Pivot Points (P/R1/R2/S1/S2)", category: "channels_sr", placement: "overlay", defaultColor: "#10B981", descriptionId: "Level support & resistance otomatis menggunakan rumus floor trader klasik.", descriptionEn: "Automatic floor-trader support and resistance horizontal levels.", params: [] },
  { id: "pivot_fib", shortName: "FibPiv", name: "Fibonacci Pivot Points", category: "channels_sr", placement: "overlay", defaultColor: "#F59E0B", descriptionId: "Pivot points berbasis rasio Fibonacci 38,2% dan 61,8%.", descriptionEn: "Pivot support/resistance scaled by 38.2% and 61.8% Fibonacci ratios.", params: [] },
  { id: "pivot_camarilla", shortName: "CamPiv", name: "Camarilla Pivot Points (R3/R4/S3/S4)", category: "channels_sr", placement: "overlay", defaultColor: "#FB7185", descriptionId: "Level intraday presisi untuk mean-reversion & breakout cepat.", descriptionEn: "High-precision intraday Camarilla breakout & reversal pivots.", params: [] },
  { id: "fractals", shortName: "Fractals", name: "Williams Swing Fractals (S/R)", category: "channels_sr", placement: "overlay", defaultColor: "#F43F5E", descriptionId: "Menandai garis swing high & swing low 5-bar secara otomatis.", descriptionEn: "Automatically plots recent 5-bar Bill Williams swing highs & lows.", params: [] },

  // === 3. Momentum & Oscillators (24) ===
  { id: "rsi", shortName: "RSI", name: "Relative Strength Index (Wilder)", category: "momentum", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Mengukur kondisi jenuh beli (>70) & jenuh jual (<30).", descriptionEn: "Measures overbought (>70) and oversold (<30) momentum.", params: [P("period", "Period", 14, 2, 100)] },
  { id: "stoch", shortName: "Stoch", name: "Stochastic Oscillator (%K/%D)", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Membandingkan harga penutupan dengan rentang high-low periode.", descriptionEn: "Compares close against rolling high-low range to spot turns.", params: [P("kPeriod", "%K", 14, 3, 60), P("dPeriod", "%D", 3, 2, 20)] },
  { id: "stoch_rsi", shortName: "StochRSI", name: "Stochastic RSI", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Osilator RSI yang dinormalisasi lebih sensitif untuk sinyal cepat.", descriptionEn: "High-sensitivity stochastic oscillator applied on RSI values.", params: [P("period", "Period", 14, 5, 60)] },
  { id: "macd", shortName: "MACD", name: "MACD (12, 26, 9)", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Konvergensi/divergensi 2 EMA + histogram momentum.", descriptionEn: "Moving average convergence/divergence with signal & histogram.", params: [P("fast", "Fast", 12, 2, 50), P("slow", "Slow", 26, 5, 100), P("signal", "Signal", 9, 2, 50)] },
  { id: "ppo", shortName: "PPO", name: "Percentage Price Oscillator", category: "momentum", placement: "pane", defaultColor: "#818CF8", descriptionId: "Versi persentase dari MACD agar sebanding lintas harga saham.", descriptionEn: "Percentage-normalized MACD comparable across different price levels.", params: [P("fast", "Fast", 12, 2, 50), P("slow", "Slow", 26, 5, 100), P("signal", "Signal", 9, 2, 50)] },
  { id: "cci", shortName: "CCI", name: "Commodity Channel Index", category: "momentum", placement: "pane", defaultColor: "#F59E0B", descriptionId: "Mendeteksi siklus tren baru saat menembus +100 / -100.", descriptionEn: "Identifies cyclical trends and extremes beyond ±100.", params: [P("period", "Period", 20, 5, 100)] },
  { id: "willr", shortName: "Will%R", name: "Williams %R", category: "momentum", placement: "pane", defaultColor: "#EC4899", descriptionId: "Osilator momentum cepat pada skala 0 hingga -100.", descriptionEn: "Fast momentum oscillator bounded from 0 to -100.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "mom", shortName: "MOM", name: "Momentum", category: "momentum", placement: "pane", defaultColor: "#10B981", descriptionId: "Selisih absolut harga saat ini dibanding N candle sebelumnya.", descriptionEn: "Absolute price change over N periods measuring acceleration.", params: [P("period", "Period", 10, 2, 100)] },
  { id: "roc", shortName: "ROC", name: "Rate of Change (%)", category: "momentum", placement: "pane", defaultColor: "#06B6D4", descriptionId: "Persentase kecepatan perubahan harga dalam N periode.", descriptionEn: "Percentage rate of price change over N bars.", params: [P("period", "Period", 12, 2, 100)] },
  { id: "ao", shortName: "AO", name: "Awesome Oscillator", category: "momentum", placement: "pane", defaultColor: "#10B981", descriptionId: "Histogram selisih SMA 5 & SMA 34 median price karya Bill Williams.", descriptionEn: "Bill Williams histogram of 5 vs 34 median-price SMAs.", params: [] },
  { id: "ac", shortName: "AC", name: "Accelerator Oscillator", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Mengukur percepatan momentum sebelum harga berbalik arah.", descriptionEn: "Measures acceleration of Awesome Oscillator momentum.", params: [] },
  { id: "uo", shortName: "UO", name: "Ultimate Oscillator", category: "momentum", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Menggabungkan 3 timeframe (7/14/28) untuk mengurangi sinyal palsu.", descriptionEn: "Blends 7, 14, and 28-bar buying pressure to reduce whipsaws.", params: [] },
  { id: "tsi", shortName: "TSI", name: "True Strength Index", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Momentum double-smoothed yang sangat bersih terhadap noise.", descriptionEn: "Double-smoothed momentum oscillator with clean signal crossovers.", params: [P("long", "Long", 25, 5, 80), P("short", "Short", 13, 3, 50)] },
  { id: "trix", shortName: "TRIX", name: "TRIX (Triple EMA ROC)", category: "momentum", placement: "pane", defaultColor: "#F97316", descriptionId: "Laju perubahan Triple EMA untuk menyaring fluktuasi kecil.", descriptionEn: "Rate-of-change of a triple-smoothed EMA filtering minor cycles.", params: [P("period", "Period", 15, 3, 60)] },
  { id: "coppock", shortName: "Coppock", name: "Coppock Curve", category: "momentum", placement: "pane", defaultColor: "#22C55E", descriptionId: "Indikator momentum jangka panjang untuk mendeteksi bottom pasar.", descriptionEn: "Long-term momentum curve famous for spotting major market bottoms.", params: [] },
  { id: "dpo", shortName: "DPO", name: "Detrended Price Oscillator", category: "momentum", placement: "pane", defaultColor: "#EAB308", descriptionId: "Menghilangkan tren utama agar siklus puncak-lembah lebih terlihat.", descriptionEn: "Strips long-term trend to isolate short-term price cycles.", params: [P("period", "Period", 20, 5, 100)] },
  { id: "fisher", shortName: "Fisher", name: "Fisher Transform", category: "momentum", placement: "pane", defaultColor: "#06B6D4", descriptionId: "Mengubah distribusi harga ke kurva Gaussian untuk titik balik tajam.", descriptionEn: "Transforms prices into a Gaussian curve for sharp reversal signals.", params: [P("period", "Period", 9, 3, 50)] },
  { id: "cmo", shortName: "CMO", name: "Chande Momentum Oscillator", category: "momentum", placement: "pane", defaultColor: "#8B5CF6", descriptionId: "Mengukur momentum murni naik vs turun pada skala -100 hingga +100.", descriptionEn: "Pure up-vs-down momentum oscillator scaled -100 to +100.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "rvi", shortName: "RVI", name: "Relative Vigor Index", category: "momentum", placement: "pane", defaultColor: "#10B981", descriptionId: "Menilai energi penutupan relatif terhadap rentang harian candle.", descriptionEn: "Evaluates close-vs-open conviction relative to candle range.", params: [P("period", "Period", 10, 3, 50)] },
  { id: "bop", shortName: "BOP", name: "Balance of Power", category: "momentum", placement: "pane", defaultColor: "#10B981", descriptionId: "Mengukur dominasi kekuatan pembeli vs penjual tiap candle.", descriptionEn: "Measures buyer vs seller control strength across candles.", params: [] },
  { id: "crsi", shortName: "CRSI", name: "Connors RSI", category: "momentum", placement: "pane", defaultColor: "#EC4899", descriptionId: "Kombinasi RSI jangka pendek & streak arah untuk mean-reversion.", descriptionEn: "Short-term mean-reversion composite combining RSI and streak length.", params: [] },
  { id: "stc", shortName: "STC", name: "Schaff Trend Cycle", category: "momentum", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Kombinasi MACD + Stochastic untuk menangkap siklus tren lebih awal.", descriptionEn: "MACD + Stochastic hybrid capturing trend cycles earlier.", params: [] },
  { id: "kdj", shortName: "KDJ", name: "KDJ Indicator (Random Index)", category: "momentum", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Pengembangan Stochastic dengan garis J yang sangat populer di Asia.", descriptionEn: "Stochastic extension with J-line widely used across Asian equities.", params: [P("period", "Period", 9, 3, 40)] },
  { id: "elder_ray", shortName: "ElderRay", name: "Elder-Ray Index (Bull/Bear Power)", category: "momentum", placement: "pane", defaultColor: "#10B981", descriptionId: "Memisahkan daya dorong Bull Power & tekanan Bear Power dari EMA 13.", descriptionEn: "Separates Bull Power and Bear Power relative to EMA 13.", params: [P("period", "EMA Period", 13, 5, 50)] },

  // === 4. Trend Strength & Directional (10) ===
  { id: "adx", shortName: "ADX", name: "ADX (+DI / -DI)", category: "trend_strength", placement: "pane", defaultColor: "#F59E0B", descriptionId: "Mengukur kekuatan tren (>25 kuat) beserta arah +DI & -DI.", descriptionEn: "Quantifies trend strength (>25 strong) alongside +DI/-DI direction.", params: [P("period", "Period", 14, 5, 60)] },
  { id: "aroon", shortName: "Aroon", name: "Aroon (Up & Down)", category: "trend_strength", placement: "pane", defaultColor: "#10B981", descriptionId: "Mengukur berapa lama sejak harga mencetak puncak/lembah baru.", descriptionEn: "Measures time elapsed since recent highs and lows.", params: [P("period", "Period", 14, 5, 60)] },
  { id: "aroon_osc", shortName: "AroonOsc", name: "Aroon Oscillator", category: "trend_strength", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Selisih Aroon Up dikurangi Aroon Down pada skala ±100.", descriptionEn: "Single-line Aroon Up minus Aroon Down oscillator (±100).", params: [P("period", "Period", 14, 5, 60)] },
  { id: "vortex", shortName: "Vortex", name: "Vortex Indicator (VI+/VI-)", category: "trend_strength", placement: "pane", defaultColor: "#10B981", descriptionId: "Persilangan VI+ dan VI- untuk mendeteksi awal tren baru.", descriptionEn: "VI+ / VI- crossovers signaling the emergence of new trends.", params: [P("period", "Period", 14, 5, 60)] },
  { id: "mass_index", shortName: "Mass", name: "Mass Index", category: "trend_strength", placement: "pane", defaultColor: "#F43F5E", descriptionId: "Mendeteksi potensi pembalikan tren (reversal bulge > 27).", descriptionEn: "Detects trend reversal bulges when range expansion exceeds 27.", params: [P("period", "Sum Period", 25, 10, 60)] },
  { id: "chop", shortName: "CHOP", name: "Choppiness Index", category: "trend_strength", placement: "pane", defaultColor: "#F59E0B", descriptionId: "Membedakan fase sideways (>61,8) vs fase tren kuat (<38,2).", descriptionEn: "Distinguishes choppy consolidation (>61.8) from strong trends (<38.2).", params: [P("period", "Period", 14, 5, 60)] },
  { id: "kst", shortName: "KST", name: "Know Sure Thing (KST)", category: "trend_strength", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Osilator multi-siklus berbobot karya Martin Pring.", descriptionEn: "Martin Pring's multi-timeframe smoothed rate-of-change oscillator.", params: [] },
  { id: "linreg_slope", shortName: "LRSlope", name: "Linear Regression Slope", category: "trend_strength", placement: "pane", defaultColor: "#60A5FA", descriptionId: "Kemiringan tren statistik per candle (positif = uptrend).", descriptionEn: "Statistical slope of linear regression per bar (>0 uptrend).", params: [P("period", "Period", 14, 5, 100)] },
  { id: "tii", shortName: "TII", name: "Trend Intensity Index", category: "trend_strength", placement: "pane", defaultColor: "#10B981", descriptionId: "Menilai intensitas tren di atas/bawah rata-rata bergerak (>80 kuat).", descriptionEn: "Measures trend intensity relative to moving average (>80 strong).", params: [P("period", "Period", 30, 10, 100)] },
  { id: "vhf", shortName: "VHF", name: "Vertical Horizontal Filter", category: "trend_strength", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Menilai apakah harga sedang trending atau bergerak mendatar.", descriptionEn: "Determines whether price action is trending or range-bound.", params: [P("period", "Period", 28, 10, 100)] },

  // === 5. Volatility (8) ===
  { id: "atr", shortName: "ATR", name: "Average True Range", category: "volatility", placement: "pane", defaultColor: "#F59E0B", descriptionId: "Mengukur lebar rentang volatilitas Rupiah untuk menentukan Stop-Loss.", descriptionEn: "Measures absolute price volatility for position sizing & stop-loss.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "natr", shortName: "NATR", name: "Normalized ATR (%)", category: "volatility", placement: "pane", defaultColor: "#FB7185", descriptionId: "Volatilitas ATR dalam persentase harga agar mudah dibandingkan.", descriptionEn: "ATR expressed as a percentage of closing price.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "bbw", shortName: "BBW", name: "Bollinger Band Width (%)", category: "volatility", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Mendeteksi Bollinger Squeeze (penyempitan ekstrem jelang breakout).", descriptionEn: "Spots Bollinger Squeezes preceding major volatility expansions.", params: [P("period", "Period", 20, 5, 100), P("multiplier", "StdDev", 2, 1, 4, 0.5)] },
  { id: "bb_pctb", shortName: "%B", name: "Bollinger %B", category: "volatility", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Posisi relatif harga terhadap pita Bollinger (1 = atas, 0 = bawah).", descriptionEn: "Normalizes price location inside Bollinger Bands (0 to 1).", params: [P("period", "Period", 20, 5, 100), P("multiplier", "StdDev", 2, 1, 4, 0.5)] },
  { id: "hv", shortName: "HV", name: "Historical Volatility (Annualized %)", category: "volatility", placement: "pane", defaultColor: "#F97316", descriptionId: "Volatilitas log-return tahunan untuk mengukur risiko saham.", descriptionEn: "Annualized standard deviation of log returns measuring risk.", params: [P("period", "Period", 20, 5, 100)] },
  { id: "chaikin_vol", shortName: "ChVol", name: "Chaikin Volatility", category: "volatility", placement: "pane", defaultColor: "#14B8A6", descriptionId: "Laju perubahan pelebaran rentang High-Low candle.", descriptionEn: "Rate of change of the smoothed High-Low price spread.", params: [P("period", "Period", 10, 4, 50)] },
  { id: "rvi_vol", shortName: "RVIVol", name: "Relative Volatility Index", category: "volatility", placement: "pane", defaultColor: "#8B5CF6", descriptionId: "RSI berbasis standar deviasi untuk konfirmasi arah volatilitas.", descriptionEn: "Standard-deviation RSI confirming directional volatility.", params: [P("period", "Period", 14, 4, 60)] },
  { id: "ulcer", shortName: "Ulcer", name: "Ulcer Index (Downside Risk)", category: "volatility", placement: "pane", defaultColor: "#F43F5E", descriptionId: "Mengukur kedalaman dan durasi risiko penurunan (drawdown).", descriptionEn: "Measures depth and duration of downside drawdown stress.", params: [P("period", "Period", 14, 5, 60)] },

  // === 6. Volume & Money Flow (12) ===
  { id: "obv", shortName: "OBV", name: "On-Balance Volume", category: "volume", placement: "pane", defaultColor: "#10B981", descriptionId: "Akumulasi volume beli vs jual untuk mendeteksi divergensi bandar.", descriptionEn: "Cumulative directional volume spotting smart-money accumulation.", params: [] },
  { id: "adl", shortName: "A/D", name: "Accumulation / Distribution Line", category: "volume", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Aliran uang kumulatif berdasarkan posisi close dalam rentang candle.", descriptionEn: "Cumulative money flow weighted by close location in bar range.", params: [] },
  { id: "cmf", shortName: "CMF", name: "Chaikin Money Flow", category: "volume", placement: "pane", defaultColor: "#22C55E", descriptionId: "Mengukur tekanan beli (>0) atau distribusi (<0) dalam N periode.", descriptionEn: "Oscillator of buying (>0) vs selling (<0) money-flow pressure.", params: [P("period", "Period", 20, 5, 60)] },
  { id: "mfi", shortName: "MFI", name: "Money Flow Index (Volume RSI)", category: "volume", placement: "pane", defaultColor: "#F59E0B", descriptionId: "RSI berbobot volume untuk mendeteksi arus dana jenuh beli/jual.", descriptionEn: "Volume-weighted RSI measuring capital inflow exhaustion.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "vol_osc", shortName: "VolOsc", name: "Volume Oscillator (%)", category: "volume", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Selisih persentase EMA volume cepat vs lambat.", descriptionEn: "Percentage difference between fast and slow volume EMAs.", params: [P("fast", "Fast", 5, 2, 30), P("slow", "Slow", 10, 5, 60)] },
  { id: "emv", shortName: "EMV", name: "Ease of Movement", category: "volume", placement: "pane", defaultColor: "#A78BFA", descriptionId: "Menilai seberapa mudah harga naik dengan volume yang kecil.", descriptionEn: "Relates price advance ease to volume required.", params: [P("period", "Period", 14, 3, 60)] },
  { id: "force_index", shortName: "Force", name: "Elder Force Index", category: "volume", placement: "pane", defaultColor: "#10B981", descriptionId: "Mengalikan perubahan harga × volume untuk mendeteksi dorongan besar.", descriptionEn: "Combines price change and volume to measure breakout force.", params: [P("period", "Period", 13, 2, 60)] },
  { id: "kvo", shortName: "KVO", name: "Klinger Volume Oscillator", category: "volume", placement: "pane", defaultColor: "#38BDF8", descriptionId: "Mendeteksi arus dana jangka panjang sambil peka pada pembalikan pendek.", descriptionEn: "Long-term money flow trend with short-term reversal sensitivity.", params: [] },
  { id: "nvi", shortName: "NVI", name: "Negative Volume Index", category: "volume", placement: "pane", defaultColor: "#60A5FA", descriptionId: "Melacak pergerakan harga saat volume turun (smart money senyap).", descriptionEn: "Tracks price changes on lower-volume quiet accumulation days.", params: [] },
  { id: "pvi", shortName: "PVI", name: "Positive Volume Index", category: "volume", placement: "pane", defaultColor: "#F97316", descriptionId: "Melacak pergerakan harga saat volume melonjak (euforia ritel).", descriptionEn: "Tracks price changes on expanding-volume crowd-driven days.", params: [] },
  { id: "pvt", shortName: "PVT", name: "Price Volume Trend", category: "volume", placement: "pane", defaultColor: "#14B8A6", descriptionId: "Seperti OBV namun dibobot berdasarkan persentase kenaikan harga.", descriptionEn: "Cumulative volume weighted by percentage price change.", params: [] },
  { id: "vroc", shortName: "VROC", name: "Volume Rate of Change (%)", category: "volume", placement: "pane", defaultColor: "#EC4899", descriptionId: "Mendeteksi lonjakan volume mendadak jelang breakout/distribusi.", descriptionEn: "Measures sudden volume surges signaling breakouts or climaxes.", params: [P("period", "Period", 14, 2, 60)] },
];

export const INDICATOR_MAP: Record<string, IndicatorDefinition> =
  Object.fromEntries(INDICATOR_REGISTRY.map((d) => [d.id, d]));

export const INDICATOR_TEMPLATES: IndicatorTemplate[] = [
  {
    id: "swing-pro",
    nameId: "Swing Trader Pro",
    nameEn: "Swing Trader Pro",
    subtitleId: "EMA 21 + SMA 200 + Bollinger Bands + RSI 14 + MACD",
    subtitleEn: "EMA 21 + SMA 200 + Bollinger Bands + RSI 14 + MACD",
    items: [
      { indicatorId: "ema", params: { period: 21 }, color: "#F59E0B" },
      { indicatorId: "sma", params: { period: 200 }, color: "#3B82F6" },
      { indicatorId: "bb", params: { period: 20, multiplier: 2 }, color: "#94A3B8" },
      { indicatorId: "rsi", params: { period: 14 }, color: "#A78BFA" },
      { indicatorId: "macd", params: { fast: 12, slow: 26, signal: 9 }, color: "#38BDF8" },
    ],
  },
  {
    id: "scalping-intraday",
    nameId: "Scalping Intraday",
    nameEn: "Intraday Scalping",
    subtitleId: "EMA 9 + VWAP + SuperTrend + Stochastic",
    subtitleEn: "EMA 9 + VWAP + SuperTrend + Stochastic",
    items: [
      { indicatorId: "ema", params: { period: 9 }, color: "#38BDF8" },
      { indicatorId: "vwap", color: "#EC4899" },
      { indicatorId: "supertrend", params: { period: 10, multiplier: 3 }, color: "#10B981" },
      { indicatorId: "stoch", params: { kPeriod: 14, dPeriod: 3 }, color: "#38BDF8" },
    ],
  },
  {
    id: "trend-following",
    nameId: "Trend Follower Institusional",
    nameEn: "Institutional Trend Follower",
    subtitleId: "Ichimoku Cloud + Golden Cross 50/200 + ADX 14",
    subtitleEn: "Ichimoku Cloud + Golden Cross 50/200 + ADX 14",
    items: [
      { indicatorId: "ichimoku", params: { tenkan: 9, kijun: 26, senkouB: 52 } },
      { indicatorId: "golden_cross", params: { fast: 50, slow: 200 } },
      { indicatorId: "adx", params: { period: 14 } },
    ],
  },
  {
    id: "smart-money-volume",
    nameId: "Bandarmologi & Arus Dana",
    nameEn: "Smart Money & Volume Flow",
    subtitleId: "VWMA 20 + Auto Pivots + OBV + Chaikin Money Flow + MFI",
    subtitleEn: "VWMA 20 + Auto Pivots + OBV + Chaikin Money Flow + MFI",
    items: [
      { indicatorId: "vwma", params: { period: 20 }, color: "#8B5CF6" },
      { indicatorId: "pivot_classic" },
      { indicatorId: "obv", color: "#10B981" },
      { indicatorId: "cmf", params: { period: 20 }, color: "#22C55E" },
      { indicatorId: "mfi", params: { period: 14 }, color: "#F59E0B" },
    ],
  },
];

export function buildDefaultParams(def: IndicatorDefinition): Record<string, number> {
  const out: Record<string, number> = {};
  for (const spec of def.params) {
    out[spec.key] = spec.defaultValue;
  }
  return out;
}

export function formatIndicatorChipLabel(instance: ActiveIndicatorInstance): string {
  const def = INDICATOR_MAP[instance.indicatorId];
  if (!def) return instance.indicatorId.toUpperCase();
  const vals = def.params.map((spec) => instance.params[spec.key] ?? spec.defaultValue);
  if (vals.length === 0) return def.shortName;
  return `${def.shortName}(${vals.join(",")})`;
}

export function computeIndicator(
  instance: ActiveIndicatorInstance,
  bars: ChartOhlcvBar[]
): IndicatorComputeResult {
  const def = INDICATOR_MAP[instance.indicatorId];
  if (!def || bars.length === 0) return { series: [] };
  const fn =
    OVERLAY_COMPUTERS[instance.indicatorId] ??
    OSCILLATOR_COMPUTERS[instance.indicatorId];
  if (!fn) return { series: [] };
  return fn(bars, instance.params, instance.color || def.defaultColor);
}
