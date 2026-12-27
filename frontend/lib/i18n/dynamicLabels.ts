import { formatRupiah, type AccountingType } from "@/data/stocksCatalog";
import type { FundamentalCategoryId, ScoreBreakdownPillar } from "@/types/fundamental";
import type { LocaleCode } from "./types";

const FINANCIAL_ROW_LABELS: Record<string, Record<LocaleCode, string>> = {
  total_revenue: {
    id: "Total Pendapatan (Revenue)",
    en: "Total Revenue",
    zh: "营业总收入 (Revenue)",
    ja: "売上高 (Revenue)",
    ko: "매출액 (Revenue)",
    ar: "إجمالي الإيرادات (Revenue)",
    es: "Ingresos Totales (Revenue)",
    ms: "Jumlah Hasil (Revenue)",
  },
  gross_profit: {
    id: "Laba Kotor (Gross Profit)",
    en: "Gross Profit",
    zh: "毛利润 (Gross Profit)",
    ja: "売上総利益 (Gross Profit)",
    ko: "매출총이익 (Gross Profit)",
    ar: "إجمالي الربح (Gross Profit)",
    es: "Beneficio Bruto (Gross Profit)",
    ms: "Untung Kasar (Gross Profit)",
  },
  operating_income: {
    id: "Laba Operasional (EBIT)",
    en: "Operating Income (EBIT)",
    zh: "营业利润 (EBIT)",
    ja: "営業利益 (EBIT)",
    ko: "영업이익 (EBIT)",
    ar: "الدخل التشغيلي (EBIT)",
    es: "Resultado Operativo (EBIT)",
    ms: "Untung Operasi (EBIT)",
  },
  ebitda: {
    id: "EBITDA",
    en: "EBITDA",
    zh: "息税折旧摊销前利润 (EBITDA)",
    ja: "EBITDA",
    ko: "EBITDA",
    ar: "EBITDA",
    es: "EBITDA",
    ms: "EBITDA",
  },
  interest_expense: {
    id: "Beban Bunga",
    en: "Interest Expense",
    zh: "利息费用",
    ja: "支払利息",
    ko: "이자비용",
    ar: "مصروفات الفوائد",
    es: "Gastos por Intereses",
    ms: "Perbelanjaan Faedah",
  },
  net_income: {
    id: "Laba Bersih (Net Income)",
    en: "Net Income",
    zh: "净利润 (Net Income)",
    ja: "純利益 (Net Income)",
    ko: "당기순이익 (Net Income)",
    ar: "صافي الدخل (Net Income)",
    es: "Beneficio Neto (Net Income)",
    ms: "Untung Bersih (Net Income)",
  },
  total_assets: {
    id: "Total Aset",
    en: "Total Assets",
    zh: "总资产",
    ja: "総資産",
    ko: "총자산",
    ar: "إجمالي الأصول",
    es: "Activos Totales",
    ms: "Jumlah Aset",
  },
  current_assets: {
    id: "Aset Lancar",
    en: "Current Assets",
    zh: "流动资产",
    ja: "流動資産",
    ko: "유동자산",
    ar: "الأصول المتداولة",
    es: "Activos Corrientes",
    ms: "Aset Semasa",
  },
  cash_equivalents: {
    id: "Kas & Setara Kas",
    en: "Cash & Cash Equivalents",
    zh: "现金及现金等价物",
    ja: "現金及び現金同等物",
    ko: "현금 및 현금성자산",
    ar: "النقد وما يعادله",
    es: "Efectivo y Equivalentes",
    ms: "Tunai & Kesetaraan Tunai",
  },
  total_liabilities: {
    id: "Total Liabilitas",
    en: "Total Liabilities",
    zh: "总负债",
    ja: "総負債",
    ko: "총부채",
    ar: "إجمالي الالتزامات",
    es: "Pasivos Totales",
    ms: "Jumlah Liabiliti",
  },
  current_liabilities: {
    id: "Liabilitas Jangka Pendek",
    en: "Current Liabilities",
    zh: "流动负债",
    ja: "流動負債",
    ko: "유동부채",
    ar: "الالتزامات المتداولة",
    es: "Pasivos Corrientes",
    ms: "Liabiliti Semasa",
  },
  total_debt: {
    id: "Total Utang Berbunga",
    en: "Total Interest-Bearing Debt",
    zh: "总有息负债",
    ja: "有利子負債合計",
    ko: "총차입금",
    ar: "إجمالي الديون",
    es: "Deuda Financiera Total",
    ms: "Jumlah Hutang",
  },
  stockholders_equity: {
    id: "Total Ekuitas",
    en: "Total Stockholders' Equity",
    zh: "股东权益合计",
    ja: "自己資本合計",
    ko: "자본총계",
    ar: "إجمالي حقوق المساهمين",
    es: "Patrimonio Neto",
    ms: "Jumlah Ekuiti",
  },
  operating_cashflow: {
    id: "Arus Kas Operasi (OCF)",
    en: "Operating Cash Flow (OCF)",
    zh: "经营活动现金流 (OCF)",
    ja: "営業キャッシュフロー (OCF)",
    ko: "영업활동 현금흐름 (OCF)",
    ar: "التدفق النقدي التشغيلي (OCF)",
    es: "Flujo de Caja Operativo (OCF)",
    ms: "Aliran Tunai Operasi (OCF)",
  },
  capex: {
    id: "Belanja Modal (CapEx)",
    en: "Capital Expenditure (CapEx)",
    zh: "资本性支出 (CapEx)",
    ja: "設備投資 (CapEx)",
    ko: "자본적 지출 (CapEx)",
    ar: "النفقات الرأسمالية (CapEx)",
    es: "Inversión de Capital (CapEx)",
    ms: "Perbelanjaan Modal (CapEx)",
  },
  free_cashflow: {
    id: "Arus Kas Bebas (FCF)",
    en: "Free Cash Flow (FCF)",
    zh: "自由现金流 (FCF)",
    ja: "フリーキャッシュフロー (FCF)",
    ko: "잉여현금흐름 (FCF)",
    ar: "التدفق النقدي الحر (FCF)",
    es: "Flujo de Caja Libre (FCF)",
    ms: "Aliran Tunai Bebas (FCF)",
  },
  dividends_paid: {
    id: "Dividen Tunai Dibayarkan",
    en: "Cash Dividends Paid",
    zh: "已支付现金股利",
    ja: "配当金支払額",
    ko: "현금배당 지급액",
    ar: "توزيعات الأرباح النقدية",
    es: "Dividendos Pagados",
    ms: "Dividen Tunai Dibayar",
  },
};

export function localizeFinancialRowLabel(
  key: string,
  fallbackLabel: string,
  locale: LocaleCode
): string {
  return FINANCIAL_ROW_LABELS[key]?.[locale] ?? FINANCIAL_ROW_LABELS[key]?.en ?? fallbackLabel;
}

export interface FinancialsUiLabels {
  lineItemCol: string;
  latestChangeCol: string;
  revenueSeries: string;
  netIncomeSeries: string;
  assetsSeries: string;
  liabilitiesSeries: string;
  equitySeries: string;
  profitabilityBadge: string;
  cashFlowTab: string;
  balanceTab: string;
  cashFlowSub: string;
  balanceSub: string;
  noTableData: string;
  fxNoticePrefix: string;
  fxNoticeMiddle: string;
  fxNoticeRate: string;
}

const FINANCIALS_UI: Record<LocaleCode, FinancialsUiLabels> = {
  id: {
    lineItemCol: "Pos Laporan Keuangan",
    latestChangeCol: "Perubahan Terkini",
    revenueSeries: "Pendapatan",
    netIncomeSeries: "Laba Bersih",
    assetsSeries: "Aset",
    liabilitiesSeries: "Liabilitas",
    equitySeries: "Ekuitas",
    profitabilityBadge: "Profitabilitas",
    cashFlowTab: "Arus Kas",
    balanceTab: "Neraca",
    cashFlowSub: "Kualitas konversi kas riil terhadap laba akuntansi",
    balanceSub: "Perbandingan skala aset, utang, dan modal bersih",
    noTableData: "Data tabel ini belum tersedia dari feed publik untuk emiten & periode ini.",
    fxNoticePrefix: "Konversi Mata Uang Otomatis:",
    fxNoticeMiddle: "melaporkan keuangan asli dalam",
    fxNoticeRate: "Dikonversi ke IDR dengan kurs live",
  },
  en: {
    lineItemCol: "Financial Line Item",
    latestChangeCol: "Latest Change",
    revenueSeries: "Revenue",
    netIncomeSeries: "Net Income",
    assetsSeries: "Assets",
    liabilitiesSeries: "Liabilities",
    equitySeries: "Equity",
    profitabilityBadge: "Profitability",
    cashFlowTab: "Cash Flow",
    balanceTab: "Balance Sheet",
    cashFlowSub: "Real cash conversion quality vs accounting earnings",
    balanceSub: "Scale comparison of assets, liabilities, and net equity",
    noTableData: "Statement table data is not yet available from public feeds for this issuer & period.",
    fxNoticePrefix: "Automatic FX Conversion:",
    fxNoticeMiddle: "reports original financials in",
    fxNoticeRate: "Converted to IDR using live rate",
  },
  zh: {
    lineItemCol: "财务报表科目",
    latestChangeCol: "最新变动",
    revenueSeries: "营收",
    netIncomeSeries: "净利润",
    assetsSeries: "总资产",
    liabilitiesSeries: "总负债",
    equitySeries: "净资产",
    profitabilityBadge: "盈利能力",
    cashFlowTab: "现金流",
    balanceTab: "资产负债表",
    cashFlowSub: "真实经营现金转化质量对比",
    balanceSub: "资产、负债与股东权益规模对比",
    noTableData: "该标的及周期的公开财报数据暂不可用。",
    fxNoticePrefix: "自动汇率换算：",
    fxNoticeMiddle: "原始财报币种为",
    fxNoticeRate: "已按实时汇率换算为 IDR",
  },
  ja: {
    lineItemCol: "財務項目",
    latestChangeCol: "直近変化率",
    revenueSeries: "売上高",
    netIncomeSeries: "純利益",
    assetsSeries: "資産",
    liabilitiesSeries: "負債",
    equitySeries: "純資産",
    profitabilityBadge: "収益性",
    cashFlowTab: "キャッシュフロー",
    balanceTab: "貸借対照表",
    cashFlowSub: "会計利益に対する実キャッシュ創出力",
    balanceSub: "資産・負債・自己資本の規模比較",
    noTableData: "この銘柄・期間の財務データは公開フィードから取得できません。",
    fxNoticePrefix: "自動為替換算：",
    fxNoticeMiddle: "の元の報告通貨は",
    fxNoticeRate: "リアルタイムレートで IDR に換算済み",
  },
  ko: {
    lineItemCol: "재무제표 항목",
    latestChangeCol: "최근 변동률",
    revenueSeries: "매출액",
    netIncomeSeries: "순이익",
    assetsSeries: "자산",
    liabilitiesSeries: "부채",
    equitySeries: "자본",
    profitabilityBadge: "수익성",
    cashFlowTab: "현금흐름",
    balanceTab: "재무상태표",
    cashFlowSub: "회계 이익 대비 실제 현금 창출 품질",
    balanceSub: "자산, 부채 및 순자본 규모 비교",
    noTableData: "해당 종목 및 기간의 공개 재무 데이터가 아직 없습니다.",
    fxNoticePrefix: "자동 환율 변환:",
    fxNoticeMiddle: "원본 보고 통화:",
    fxNoticeRate: "실시간 환율로 IDR 변환 완료",
  },
  ar: {
    lineItemCol: "بند القوائم المالية",
    latestChangeCol: "أحدث تغير",
    revenueSeries: "الإيرادات",
    netIncomeSeries: "صافي الربح",
    assetsSeries: "الأصول",
    liabilitiesSeries: "الالتزامات",
    equitySeries: "حقوق الملكية",
    profitabilityBadge: "الربحية",
    cashFlowTab: "التدفق النقدي",
    balanceTab: "الميزانية",
    cashFlowSub: "جودة التحويل النقدي مقابل الأرباح المحاسبية",
    balanceSub: "مقارنة الأصول والالتزامات وحقوق المساهمين",
    noTableData: "بيانات هذه القائمة غير متوفرة حالياً من المصادر العامة.",
    fxNoticePrefix: "تحويل تلقائي للعملة:",
    fxNoticeMiddle: "يُفصح عن قوائمه الأصلية بعملة",
    fxNoticeRate: "تم التحويل إلى IDR بسعر الصرف المباشر",
  },
  es: {
    lineItemCol: "Partida Financiera",
    latestChangeCol: "Cambio Reciente",
    revenueSeries: "Ingresos",
    netIncomeSeries: "Beneficio Neto",
    assetsSeries: "Activos",
    liabilitiesSeries: "Pasivos",
    equitySeries: "Patrimonio",
    profitabilityBadge: "Rentabilidad",
    cashFlowTab: "Flujo de Caja",
    balanceTab: "Balance",
    cashFlowSub: "Calidad de conversión de efectivo frente a ganancias",
    balanceSub: "Escala de activos, pasivos y patrimonio neto",
    noTableData: "Los datos de este estado financiero no están disponibles para este período.",
    fxNoticePrefix: "Conversión FX Automática:",
    fxNoticeMiddle: "reporta originalmente en",
    fxNoticeRate: "Convertido a IDR con tipo de cambio en vivo",
  },
  ms: {
    lineItemCol: "Item Penyata Kewangan",
    latestChangeCol: "Perubahan Terkini",
    revenueSeries: "Hasil",
    netIncomeSeries: "Untung Bersih",
    assetsSeries: "Aset",
    liabilitiesSeries: "Liabiliti",
    equitySeries: "Ekuiti",
    profitabilityBadge: "Keuntungan",
    cashFlowTab: "Aliran Tunai",
    balanceTab: "Kunci Kira-Kira",
    cashFlowSub: "Kualiti penukaran tunai sebenar berbanding untung",
    balanceSub: "Perbandingan skala aset, liabiliti dan ekuiti",
    noTableData: "Data jadual ini belum tersedia bagi tempoh ini.",
    fxNoticePrefix: "Penukaran Mata Wang Automatik:",
    fxNoticeMiddle: "melaporkan kewangan asal dalam",
    fxNoticeRate: "Ditukar ke IDR menggunakan kadar langsung",
  },
};

export function getFinancialsUi(locale: LocaleCode): FinancialsUiLabels {
  return FINANCIALS_UI[locale] ?? FINANCIALS_UI.en;
}

const PILLAR_TITLES: Record<ScoreBreakdownPillar["key"], Record<LocaleCode, string>> = {
  valuation: {
    id: "Valuasi & Harga Wajar",
    en: "Valuation & Fair Value",
    zh: "估值与合理价值",
    ja: "バリュエーション",
    ko: "밸류에이션 & 적정가",
    ar: "التقييم والقيمة العادلة",
    es: "Valoración y Valor Justo",
    ms: "Penilaian & Nilai Saksama",
  },
  profitability: {
    id: "Profitabilitas & Arus Kas",
    en: "Profitability & Cash Flow",
    zh: "盈利能力与现金流",
    ja: "収益性＆キャッシュフロー",
    ko: "수익성 & 현금흐름",
    ar: "الربحية والتدفق النقدي",
    es: "Rentabilidad y Flujo",
    ms: "Keuntungan & Aliran Tunai",
  },
  health: {
    id: "Kesehatan Bisnis & Distress",
    en: "Financial Health & Solvency",
    zh: "财务健康与偿债能力",
    ja: "財務健全性＆安全性",
    ko: "재무 건전성 & 안정성",
    ar: "الملاءة المالية والصحة",
    es: "Salud Financiera",
    ms: "Kesihatan Kewangan",
  },
  technical: {
    id: "Momentum Teknikal & Risiko",
    en: "Technical Momentum & Risk",
    zh: "技术动量与风险",
    ja: "テクニカル＆リスク",
    ko: "기술적 모멘텀 & 리스크",
    ar: "الزخم الفني والمخاطر",
    es: "Momentum Técnico y Riesgo",
    ms: "Momentum Teknikal & Risiko",
  },
};

export function localizePillarTitle(
  key: ScoreBreakdownPillar["key"],
  fallback: string,
  locale: LocaleCode
): string {
  return PILLAR_TITLES[key]?.[locale] ?? PILLAR_TITLES[key]?.en ?? fallback;
}

export function localizeInvalidationRule(
  ticker: string,
  accountingType: AccountingType | undefined,
  cutLoss: number,
  fallbackIdRule: string,
  locale: LocaleCode
): string {
  if (locale === "id") return fallbackIdRule;
  const cl = formatRupiah(cutLoss);
  if (accountingType === "banking") {
    if (locale === "zh") return `若 ${ticker} 不良贷款率 (NPL) 突破 >3.5%、资本充足率 (CAR) <16% 或跌破 ${cl}，需重新评估逻辑。`;
    if (locale === "ja") return `${ticker} の不良債権比率 >3.5%、自己資本比率 <16%、または ${cl} 割れで前提を見直し。`;
    if (locale === "ko") return `${ticker} NPL >3.5%, CAR <16% 또는 ${cl} 하향 이탈 시 투자 논리를 재검토하세요.`;
    if (locale === "ar") return `تُراجع أطروحة ${ticker} إذا تجاوزت القروض المتعثرة 3.5% أو هبطت كفاية رأس المال دون 16% أو كسر السعر ${cl}.`;
    if (locale === "es") return `Reevaluar la tesis de ${ticker} si el NPL supera 3.5%, CAR cae <16%, o el precio rompe por debajo de ${cl}.`;
    if (locale === "ms") return `Tesis ${ticker} perlu disemak semula jika NPL >3.5%, CAR <16%, atau harga jatuh di bawah ${cl}.`;
    return `Re-evaluate ${ticker} thesis if Gross NPL exceeds 3.5%, CAR falls below 16%, or price breaks decisively below ${cl}.`;
  }
  if (accountingType === "commodity") {
    if (locale === "zh") return `若因商品周期下行导致 ${ticker} 自由现金流同比萎缩 >30% 或跌破 ${cl}，则当前逻辑失效。`;
    if (locale === "ja") return `市況悪化で ${ticker} のFCFが前年比30%超減、または ${cl} を下抜けた場合は無効化。`;
    if (locale === "ko") return `원자재 하락으로 ${ticker} FCF가 전년 대비 30% 이상 감소하거나 ${cl} 하회 시 논리 무효화.`;
    if (locale === "ar") return `تبطل أطروحة ${ticker} إذا انكمش التدفق النقدي الحر بأكثر من 30% سنوياً أو هبط السعر دون ${cl}.`;
    if (locale === "es") return `La tesis de ${ticker} se invalida si el FCF cae >30% interanual o el precio perfora ${cl}.`;
    if (locale === "ms") return `Tesis ${ticker} terbatal jika FCF menyusut >30% YoY atau harga jatuh di bawah ${cl}.`;
    return `${ticker} thesis is invalidated if Free Cash Flow contracts >30% YoY due to commodity downturns or price breaks below ${cl}.`;
  }
  if (locale === "zh") return `若 ${ticker} 净利润连续两季负增长、Zmijewski X ≥ 0 或股价跌破 ${cl}，需重新审视。`;
  if (locale === "ja") return `${ticker} が2四半期連続減益、Zmijewski X ≥ 0、または ${cl} 割れで前提を再検証。`;
  if (locale === "ko") return `${ticker} 순이익 2분기 연속 역성장, Zmijewski X ≥ 0 또는 ${cl} 이탈 시 재검토하세요.`;
  if (locale === "ar") return `تُراجع أطروحة ${ticker} إذا انكمش صافي الربح لربعين متتاليين أو وصل Zmijewski X ≥ 0 أو كسر السعر ${cl}.`;
  if (locale === "es") return `Reevaluar ${ticker} si el beneficio neto cae 2 trimestres seguidos, Zmijewski X ≥ 0, o rompe bajo ${cl}.`;
  if (locale === "ms") return `Semak semula ${ticker} jika untung bersih menyusut 2 suku berturut-turut, Zmijewski X ≥ 0, atau harga bawah ${cl}.`;
  return `Re-evaluate ${ticker} thesis if net income contracts for 2 consecutive quarters, Zmijewski X reaches ≥ 0, or price breaks below ${cl}.`;
}

const CATEGORY_DESCS: Record<FundamentalCategoryId, Partial<Record<LocaleCode, string>>> = {
  valuasi: {
    en: "Fair price multiples, intrinsic value & margin of safety",
    zh: "估值倍数、内在价值与安全边际",
    ja: "適正株価倍率・理論株価・安全域",
    ko: "밸류에이션 배수, 적정가치 및 안전마진",
    ar: "مضاعفات التقييم والقيمة الجوهرية وهامش الأمان",
    es: "Múltiplos de valoración, valor intrínseco y margen de seguridad",
    ms: "Gandaan penilaian, nilai intrinsik & margin keselamatan",
  },
  profitabilitas: {
    en: "Capital return efficiency, margins & earnings growth",
    zh: "资本回报效率、利润率与盈利增速",
    ja: "資本効率・利益率・利益成長",
    ko: "자본 수익성, 마진 및 이익 성장률",
    ar: "كفاءة العائد على رأس المال والهوامش والنمو",
    es: "Eficiencia de capital, márgenes y crecimiento",
    ms: "Kecekapan pulangan modal, margin & pertumbuhan untung",
  },
  kesehatan: {
    en: "Balance sheet leverage, liquidity & distress screening",
    zh: "资产负债杠杆、流动性与财务困境排查",
    ja: "財務レバレッジ・流動性・倒産リスク判定",
    ko: "부채 비율, 유동성 및 재무 건전성 평가",
    ar: "الرافعة المالية والسيولة وفحص المخاطر",
    es: "Apalancamiento, liquidez y riesgo financiero",
    ms: "Leveraj kunci kira-kira, kecairan & kesolvenan",
  },
  aruskas: {
    en: "Operating cash flow, free cash flow & capex discipline",
    zh: "经营现金流、自由现金流与资本开支纪律",
    ja: "営業CF・フリーCF・設備投資規律",
    ko: "영업현금흐름, 잉여현금흐름 및 자본지출",
    ar: "التدفق النقدي التشغيلي والحر والإنفاق الرأسمالي",
    es: "Flujo operativo, flujo libre y disciplina de CapEx",
    ms: "Aliran tunai operasi, aliran tunai bebas & CapEx",
  },
  dividen: {
    en: "Cash yield sustainability & shareholder payout ratio",
    zh: "股息收益率可持续性与分红比例",
    ja: "配当利回りの持続性と配当性向",
    ko: "배당수익률 지속 가능성 및 배당성향",
    ar: "استدامة عائد التوزيعات ونسبة الدفع",
    es: "Sostenibilidad del dividendo y payout ratio",
    ms: "Kelestarian hasil dividen & nisbah pembayaran",
  },
  teknikal: {
    en: "Trend positioning, RSI momentum, volatility & drawdown",
    zh: "趋势位置、RSI动量、波动率与回撤风险",
    ja: "トレンド位置・RSI・ボラティリティ・最大下落幅",
    ko: "추세 위치, RSI 모멘텀, 변동성 및 낙폭",
    ar: "الاتجاه الفني وزخم RSI والتقلب والتراجع",
    es: "Tendencia, momentum RSI, volatilidad y drawdown",
    ms: "Kedudukan trend, momentum RSI, volatiliti & risiko",
  },
};

export function localizeCategoryDescription(
  id: FundamentalCategoryId,
  fallbackIdDesc: string,
  locale: LocaleCode
): string {
  if (locale === "id") return fallbackIdDesc;
  return CATEGORY_DESCS[id]?.[locale] ?? CATEGORY_DESCS[id]?.en ?? fallbackIdDesc;
}

const SUBLABEL_MAP: Record<string, string> = {
  "Data belum tersedia": "Data unavailable",
  "Rugi Bersih": "Net Loss",
  "Ekuitas Negatif": "Negative Equity",
  "EBITDA/EV Negatif": "Negative EBITDA/EV",
  "Model Intrinsik Live": "Live Intrinsic Model",
  "Diskon Menarik": "Attractive Discount",
  "Diskon Tipis": "Modest Discount",
  "Premium / Mahal": "Premium Valuation",
  "Rugi Ekuitas": "Negative ROE",
  "Ekuitas Tipis": "Thin Equity Base",
  "Negatif": "Negative",
  "ROA Bank Elit": "Elite Bank ROA",
  "ROA Bank Sehat": "Healthy Bank ROA",
  "Aset Efisien": "Efficient Assets",
  "Moderat": "Moderate",
  "Margin Negatif": "Negative Margin",
  "Kompetitif": "Competitive",
  "Rugi Operasi": "Operating Loss",
  "Margin Tebal": "Strong Margin",
  "Stabil": "Stable",
  "Profitabel": "Profitable",
  "Kontraksi YoY": "YoY Contraction",
  "Tumbuh Kuat": "Strong Growth",
  "Tumbuh Stabil": "Steady Growth",
  "Struktur DPK Bank": "Bank Deposit Structure",
  "Leverage Tinggi": "High Leverage",
  "Utang Konservatif": "Conservative Debt",
  "Likuiditas Ketat": "Tight Liquidity",
  "Sangat Likuid": "Highly Liquid",
  "Cukup Likuid": "Adequate Liquidity",
  "Kas Ketat": "Tight Cash",
  "Bantalan Kuat": "Strong Buffer",
  "Memadai": "Adequate",
  "Beban Bunga Berat": "Heavy Interest Load",
  "Sangat Aman": "Very Safe",
  "Terkendali": "Well Covered",
  "Zona Aman": "Safe Zone",
  "Zona Distress": "Distress Zone",
  "Sehat (Non-Distress)": "Healthy (Non-Distress)",
  "Risiko Distress": "Distress Risk",
  "Ekspansi Kredit Bank": "Bank Credit Expansion",
  "Arus Kas Negatif": "Negative Cash Flow",
  "Kas Operasi Positif": "Positive OCF",
  "Struktur Arus Kas Bank": "Bank Cash Structure",
  "FCF Negatif": "Negative FCF",
  "Surplus Kas Bebas": "Free Cash Surplus",
  "Belanja Modal": "CapEx Outflow",
  "SGR Negatif": "Negative SGR",
  "Tumbuh Mandiri": "Self-Sustaining Growth",
  "Tidak Bagi Dividen": "No Dividend",
  "Yield Tinggi": "High Yield",
  "Yield Menarik": "Attractive Yield",
  "Yield Moderat": "Moderate Yield",
  "Payout Berlebih": "Elevated Payout",
  "Payout Sehat": "Healthy Payout",
  "Reinvestasi Laba": "Earnings Reinvestment",
  "Di Atas Tren": "Above Trend",
  "Di Bawah Tren": "Below Trend",
  "Jenuh Beli": "Overbought",
  "Jenuh Jual": "Oversold",
  "Netral": "Neutral",
  "Volatilitas Tinggi": "High Volatility",
  "Volatilitas Sedang": "Moderate Volatility",
  "Volatilitas Rendah": "Low Volatility",
  "Drawdown Dalam": "Deep Drawdown",
  "Drawdown Terkendali": "Controlled Drawdown",
};

export function localizeMatrixSubLabel(
  raw: string | undefined,
  locale: LocaleCode
): string | undefined {
  if (!raw || locale === "id") return raw;
  if (SUBLABEL_MAP[raw]) return SUBLABEL_MAP[raw];
  return raw
    .replace(/\bSektor\b/g, "Sector")
    .replace(/\bdari OCF\b/g, "of OCF")
    .replace(/\bDPK Bank\b/g, "Bank Deposits")
    .replace(/\bPerbandingan Acuan\b/g, "Benchmark");
}
