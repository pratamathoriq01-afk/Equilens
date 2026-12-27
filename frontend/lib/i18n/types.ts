export type LocaleCode = "id" | "en" | "zh" | "ja" | "ko" | "ar" | "es" | "ms";

export interface LocaleMeta {
  code: LocaleCode;
  shortLabel: string;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
  intlLocale: string;
}

export const LOCALES_LIST: LocaleMeta[] = [
  { code: "id", shortLabel: "ID", nativeName: "Bahasa Indonesia", englishName: "Indonesian", dir: "ltr", intlLocale: "id-ID" },
  { code: "en", shortLabel: "EN", nativeName: "English", englishName: "English", dir: "ltr", intlLocale: "en-US" },
  { code: "zh", shortLabel: "中文", nativeName: "中文 (简体)", englishName: "Chinese", dir: "ltr", intlLocale: "zh-CN" },
  { code: "ja", shortLabel: "日本語", nativeName: "日本語", englishName: "Japanese", dir: "ltr", intlLocale: "ja-JP" },
  { code: "ko", shortLabel: "한국어", nativeName: "한국어", englishName: "Korean", dir: "ltr", intlLocale: "ko-KR" },
  { code: "ar", shortLabel: "العربية", nativeName: "العربية", englishName: "Arabic (RTL)", dir: "rtl", intlLocale: "ar-SA" },
  { code: "es", shortLabel: "ES", nativeName: "Español", englishName: "Spanish", dir: "ltr", intlLocale: "es-ES" },
  { code: "ms", shortLabel: "MS", nativeName: "Bahasa Melayu", englishName: "Malay", dir: "ltr", intlLocale: "ms-MY" },
];

export const LOCALE_META_MAP: Record<LocaleCode, LocaleMeta> =
  Object.fromEntries(LOCALES_LIST.map((m) => [m.code, m])) as Record<
    LocaleCode,
    LocaleMeta
  >;

export interface TranslationDictionary {
  nav: {
    komparasi: string;
    screener: string;
    demo: string;
    watchlist: string;
    keuangan: string;
    jurnal: string;
  };
  header: {
    searchPlaceholder: string;
    liveOnline: string;
    liveOffline: string;
    connecting: string;
    exportBtn: string;
    exportCsv: string;
    exportCsvSub: string;
    printPdf: string;
    printPdfSub: string;
    languageLabel: string;
  };
  strip: {
    singleMode: string;
    crossSector: string;
    peerSector: string;
    refreshLive: string;
    stocksCount: string;
    reset: string;
    addStock: string;
    focusBadge: string;
    scoreLabel: string;
  };
  chart: {
    proChart: string;
    comparePct: string;
    indicators: string;
    priceZones: string;
    volume: string;
    draw: string;
    demoTrade: string;
    alert: string;
    snapshot: string;
    fullscreen: string;
  };
  decision: {
    title: string;
    simpleMode: string;
    investorView: string;
    modelSignal: string;
    explainScore: string;
    reasonsSimple: string;
    reasonsInvestor: string;
    calculatorTitle: string;
    executionPlan: string;
    entryArea: string;
    fairValueTarget: string;
    cutLoss: string;
    riskReward: string;
    invalidation: string;
    saveJournal: string;
    saved: string;
    addWatchlist: string;
    inWatchlist: string;
    demoTradeBtn: string;
  };
  news: {
    title: string;
    subtitle: string;
    allScope: string;
    stockScope: string;
    nationalScope: string;
    internationalScope: string;
    autoUpdate: string;
    paused: string;
    positive: string;
    neutral: string;
    negative: string;
    searchPlaceholder: string;
    readSource: string;
    breaking: string;
  };
  screener: {
    title: string;
    subtitle: string;
    sortScore: string;
    sortGainers: string;
    sortLosers: string;
    sortMcap: string;
    sortActive: string;
    compareBtn: string;
    analyzeBtn: string;
    refreshBtn: string;
  };
  demo: {
    title: string;
    subtitle: string;
    totalEquity: string;
    cashAvailable: string;
    holdingsPnl: string;
    realizedPnl: string;
    winRate: string;
    orderTicket: string;
    buy: string;
    sell: string;
    resetBalance: string;
  };
  verdict: {
    accumulate: string;
    waitPullback: string;
    cautionAvoid: string;
  };
  session: {
    open1: string;
    open2: string;
    breakTime: string;
    preOpen: string;
    closed: string;
  };
  footer: {
    tagline: string;
    disclaimer: string;
  };
  matrix: {
    title: string;
    subtitle: string;
    expandAll: string;
    collapseAll: string;
    customize: string;
    exportCsv: string;
    winnerLabel: string;
    categories: {
      valuasi: string;
      profitabilitas: string;
      kesehatan: string;
      aruskas: string;
      dividen: string;
      teknikal: string;
    };
  };
  watchlist: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    refreshBtn: string;
    emptyText: string;
  };
  financials: {
    title: string;
    subtitle: string;
    annual: string;
    quarterly: string;
    reload: string;
    activeIssuers: string;
    searchPlaceholder: string;
    incomeTitle: string;
    balanceTitle: string;
    cashFlowTitle: string;
    revProfitChart: string;
    cashFlowChart: string;
    balanceChart: string;
  };
  journal: {
    title: string;
    subtitle: string;
    saveBtn: string;
    savedNotice: string;
    exportCsv: string;
    filterAll: string;
    notePlaceholder: string;
    emptyText: string;
  };
  xai: {
    title: string;
    totalScore: string;
    modelDecision: string;
    rulesTitle: string;
    methodologyTitle: string;
  };
  drawer: {
    sectorsTitle: string;
    presetsTitle: string;
    telemetryTitle: string;
  };
}
