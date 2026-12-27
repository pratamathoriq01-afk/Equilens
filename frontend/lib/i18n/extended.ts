import type { LocaleCode } from "./types";

export interface ExtendedUiDict {
  common: {
    loading: string;
    retry: string;
    save: string;
    cancel: string;
    delete: string;
    close: string;
    search: string;
    reset: string;
    all: string;
    active: string;
    apply: string;
    exportExcel: string;
    printPdf: string;
    offlineTitle: string;
    offlineDesc: string;
    reconnect: string;
    noData: string;
    updated: string;
    tools: string;
    openAnalysis: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    loadingPulse: string;
    moreTools: string;
    liveData: string;
    back: string;
    confirm: string;
    lots: string;
    shares: string;
    price: string;
    status: string;
    time: string;
    ticker: string;
    issuer: string;
    sector: string;
    change: string;
    volume: string;
    marketCap: string;
  };
  auth: {
    signInGoogle: string;
    signInShort: string;
    signOut: string;
    cloudSyncActive: string;
    localMode: string;
    demoCloudAccount: string;
    encryptedBadge: string;
    cloudBannerTitle: string;
    cloudBannerDesc: string;
    guestBadge: string;
    traderAlias: string;
    syncReady: string;
    popupTitle: string;
    popupSubtitle: string;
    fallbackOAuth: string;
  };
  workbench: {
    fundamentalMatrix: string;
    marketNews: string;
    orderbookFlow: string;
    subtitle: string;
  };
  inspector: {
    tabOverview: string;
    tabPlan: string;
    tabStats: string;
    pricePositionMap: string;
    capitalLabel: string;
    estimatedLots: string;
    estimatedShares: string;
    allocatedCapital: string;
    potentialUpside: string;
    maxRisk: string;
    openPrice: string;
    dayRange: string;
    week52Range: string;
    bidAsk: string;
    sourceConsensus: string;
    fullReasons: string;
    noProfile: string;
  };
  paper: {
    cloudSynced: string;
    syncOfflineHint: string;
    blotterPositions: string;
    blotterQueue: string;
    blotterHistory: string;
    blotterCurve: string;
    dockOrderTicket: string;
    dockOrderbook: string;
    orderModeMarket: string;
    orderModeLimit: string;
    inputByNominal: string;
    inputByLot: string;
    nominalLabel: string;
    lotLabel: string;
    limitPriceLabel: string;
    autoSlLabel: string;
    autoTpLabel: string;
    estimatedTotal: string;
    idxFeeLabel: string;
    netTotalLabel: string;
    buyingPower: string;
    ownedLots: string;
    submitBuy: string;
    submitSell: string;
    queueNotice: string;
    emptyPositions: string;
    emptyQueue: string;
    emptyHistory: string;
    emptyCurve: string;
    avgPrice: string;
    marketPrice: string;
    unrealizedPnl: string;
    actionSell: string;
    cancelOrder: string;
    resetConfirm: string;
    feeToggleOn: string;
    feeToggleOff: string;
    selectTickerPrompt: string;
    slTpActive: string;
    maxBtn: string;
    halfBtn: string;
    quarterBtn: string;
    queueOpenBadge: string;
    tradeSideBuy: string;
    tradeSideSell: string;
    realizedLabel: string;
    equityCurveTitle: string;
  };
  orderbook: {
    title: string;
    livePressure: string;
    buyPressure: string;
    sellPressure: string;
    communityOrderbook: string;
    runningTrade: string;
    bidQueue: string;
    askQueue: string;
    traderCol: string;
    priceCol: string;
    lotsCol: string;
    emptyBook: string;
    emptyTape: string;
    cloudConnected: string;
    localDemoOnly: string;
    transparentNotice: string;
  };
  modals: {
    searchStockTitle: string;
    swapStockTitle: string;
    searchStockPlaceholder: string;
    popularPresets: string;
    allSectors: string;
    noMatches: string;
    alreadyAdded: string;
    indicatorLibraryTitle: string;
    indicatorSearchPlaceholder: string;
    activeIndicators: string;
    resetIndicators: string;
    maxSubPanesNote: string;
    catOverlay: string;
    catMomentum: string;
    catTrend: string;
    catVolatility: string;
    catVolume: string;
    indicatorSettingsTitle: string;
    showAll: string;
    hideAll: string;
    priceAlertTitle: string;
    targetPriceLabel: string;
    conditionAbove: string;
    conditionBelow: string;
    createAlertBtn: string;
    activeAlertsList: string;
    noActiveAlerts: string;
    quickTradeTitle: string;
    tripleCheckTitle: string;
    tripleCheckSubtitle: string;
    consensusSpread: string;
    sourceLabel: string;
    valueLabel: string;
    formulaLabel: string;
    benchmarkNote: string;
  };
  matrixExtra: {
    indicatorCol: string;
    syncPrefix: string;
    benchmarkCol: string;
    singleAutoBadge: string;
    bankHealthTitle: string;
    bankHealthSub: string;
    bankOjkWait: string;
    allHiddenMsg: string;
    legendConsensus: string;
    legendMinor: string;
    legendAnchor: string;
    legendReactive: string;
    clickAuditHint: string;
    mobilePinLabel: string;
    mobileSwipeHint: string;
    customizeBtn: string;
    offlineTitle: string;
    reloadLive: string;
  };
  journalExtra: {
    selectIssuer: string;
    livePrice: string;
    scoreVerdict: string;
    entryZone: string;
    fairTarget: string;
    cutLossRr: string;
    styleStrategy: string;
    thesisNoteLabel: string;
    maxEntriesHint: string;
    historyTitle: string;
    lockedPrice: string;
    openLiveAnalysis: string;
    loadCompareHint: string;
  };
  watchlistExtra: {
    addBtn: string;
    removeTooltip: string;
    compareAllBtn: string;
    liveScoreCol: string;
    signalCol: string;
    actionsCol: string;
  };
  report: {
    demoTitle: string;
    compareTitle: string;
    generatedAt: string;
    verifiedBadge: string;
    disclaimer: string;
    positionsSection: string;
    historySection: string;
    matrixSection: string;
  };
}

const ID_EXT: ExtendedUiDict = {
  common: {
    loading: "Memuat data...",
    retry: "Coba Lagi",
    save: "Simpan",
    cancel: "Batal",
    delete: "Hapus",
    close: "Tutup",
    search: "Cari",
    reset: "Reset",
    all: "Semua",
    active: "Aktif",
    apply: "Terapkan",
    exportExcel: "Excel (.xls)",
    printPdf: "Cetak PDF",
    offlineTitle: "Backend Live FastAPI (Port 8000) Tidak Terjangkau.",
    offlineDesc: "EquiLens tidak pernah menampilkan angka palsu. Pastikan server backend aktif lalu coba sambungkan ulang.",
    reconnect: "Sambungkan Ulang",
    noData: "Data belum tersedia",
    updated: "Update",
    tools: "Alat",
    openAnalysis: "Buka Analisis",
    themeLight: "Terang",
    themeDark: "Gelap",
    themeSystem: "Sistem",
    loadingPulse: "Memuat pulse pasar global & IHSG...",
    moreTools: "Alat",
    liveData: "Live",
    back: "Kembali",
    confirm: "Konfirmasi",
    lots: "Lot",
    shares: "Lembar",
    price: "Harga",
    status: "Status",
    time: "Waktu",
    ticker: "Kode",
    issuer: "Emiten",
    sector: "Sektor",
    change: "Perubahan",
    volume: "Volume",
    marketCap: "Kap. Pasar",
  },
  auth: {
    signInGoogle: "Masuk dengan Google",
    signInShort: "Masuk",
    signOut: "Keluar",
    cloudSyncActive: "Cloud Sync Aktif",
    localMode: "Mode Lokal Browser",
    demoCloudAccount: "Akun Demo Cloud",
    encryptedBadge: "Terenkripsi TLS 1.3 + Supabase RLS",
    cloudBannerTitle: "Sinkronisasi Cloud Akun Demo",
    cloudBannerDesc: "Masuk dengan Google agar saldo Rp 100 Jt, portofolio, dan riwayat trading tersimpan aman di database Supabase.",
    guestBadge: "Mode Tamu",
    traderAlias: "Alias",
    syncReady: "Tersinkronisasi ke Cloud",
    popupTitle: "Masuk ke EquiLens",
    popupSubtitle: "Gunakan akun Google Anda untuk menyimpan portofolio & jurnal secara aman.",
    fallbackOAuth: "Atau lanjutkan via OAuth Redirect",
  },
  workbench: {
    fundamentalMatrix: "Matriks Fundamental (30)",
    marketNews: "Berita & Sentimen Live",
    orderbookFlow: "Orderbook & Aliran Dana",
    subtitle: "Workbench Analitik Mendalam",
  },
  inspector: {
    tabOverview: "Ringkasan",
    tabPlan: "Rencana & Lot",
    tabStats: "Statistik",
    pricePositionMap: "Peta Posisi Harga vs Nilai Wajar",
    capitalLabel: "Modal Simulasi (Rp)",
    estimatedLots: "Estimasi Lot",
    estimatedShares: "Jumlah Lembar",
    allocatedCapital: "Modal Terpakai",
    potentialUpside: "Potensi Profit",
    maxRisk: "Risiko Maksimal",
    openPrice: "Pembukaan",
    dayRange: "Rentang Harian",
    week52Range: "Rentang 52 Minggu",
    bidAsk: "Estimasi Bid / Offer",
    sourceConsensus: "Konsensus Sumber",
    fullReasons: "Detail Alasan",
    noProfile: "Pilih emiten aktif untuk melihat ringkasan keputusan.",
  },
  paper: {
    cloudSynced: "Cloud RLS Aktif",
    syncOfflineHint: "Tersimpan lokal — login Google untuk sync antar perangkat",
    blotterPositions: "Posisi Aktif",
    blotterQueue: "Antrean Limit",
    blotterHistory: "Riwayat Transaksi",
    blotterCurve: "Kurva Ekuitas",
    dockOrderTicket: "Order Ticket",
    dockOrderbook: "Orderbook & Tape",
    orderModeMarket: "Market (Instan)",
    orderModeLimit: "Limit (Antre)",
    inputByNominal: "Nominal (Rp)",
    inputByLot: "Jumlah Lot",
    nominalLabel: "Nominal Pembelian (Rp)",
    lotLabel: "Jumlah Lot (1 Lot = 100 Lembar)",
    limitPriceLabel: "Harga Limit (Fraksi BEI)",
    autoSlLabel: "Auto Stop Loss (%)",
    autoTpLabel: "Auto Take Profit (%)",
    estimatedTotal: "Nilai Transaksi",
    idxFeeLabel: "Biaya Broker BEI",
    netTotalLabel: "Total Bersih",
    buyingPower: "Kas Tersedia",
    ownedLots: "Dimiliki",
    submitBuy: "Eksekusi Beli",
    submitSell: "Eksekusi Jual",
    queueNotice: "Order Limit di bawah harga pasar otomatis masuk Antrean sampai harga live menyentuh target.",
    emptyPositions: "Belum ada posisi saham aktif. Mulai beli emiten pertama Anda di panel kanan.",
    emptyQueue: "Tidak ada antrean Limit Order yang sedang menunggu.",
    emptyHistory: "Belum ada riwayat transaksi tereksekusi.",
    emptyCurve: "Kurva ekuitas akan terbentuk setelah transaksi pertama Anda.",
    avgPrice: "Harga Rata-Rata",
    marketPrice: "Harga Live",
    unrealizedPnl: "Floating P&L",
    actionSell: "Jual",
    cancelOrder: "Batalkan",
    resetConfirm: "Reset saldo demo kembali ke Rp 100.000.000?",
    feeToggleOn: "Fee BEI Aktif (0,15% / 0,25%)",
    feeToggleOff: "Tanpa Fee",
    selectTickerPrompt: "Pilih Emiten BEI",
    slTpActive: "SL / TP Aktif",
    maxBtn: "Maks",
    halfBtn: "50%",
    quarterBtn: "25%",
    queueOpenBadge: "ANTRE",
    tradeSideBuy: "BELI",
    tradeSideSell: "JUAL",
    realizedLabel: "Realized P&L",
    equityCurveTitle: "Pertumbuhan Ekuitas Virtual",
  },
  orderbook: {
    title: "Orderbook & Aliran Transaksi",
    livePressure: "Tekanan Volume Live",
    buyPressure: "Beli",
    sellPressure: "Jual",
    communityOrderbook: "Antrean Orderbook Komunitas",
    runningTrade: "Running Trade Terbaru",
    bidQueue: "Antrean Beli (Bid)",
    askQueue: "Antrean Jual (Offer)",
    traderCol: "Trader",
    priceCol: "Harga",
    lotsCol: "Lot",
    emptyBook: "Belum ada antrean Limit Order terbuka untuk emiten ini.",
    emptyTape: "Belum ada transaksi komunitas tercatat untuk emiten ini.",
    cloudConnected: "Live Cloud Orderbook",
    localDemoOnly: "Mode Lokal",
    transparentNotice: "Orderbook & Running Trade menampilkan order real dari pengguna EquiLens — bebas data broker palsu.",
  },
  modals: {
    searchStockTitle: "Tambah Emiten ke Komparasi",
    swapStockTitle: "Ganti Emiten",
    searchStockPlaceholder: "Ketik kode saham (BBCA, BBRI) atau nama perusahaan...",
    popularPresets: "Preset Populer",
    allSectors: "Semua Sektor",
    noMatches: "Tidak ada emiten yang cocok dengan pencarian.",
    alreadyAdded: "Sudah Aktif",
    indicatorLibraryTitle: "Pustaka 88 Indikator Teknikal",
    indicatorSearchPlaceholder: "Cari indikator (EMA, RSI, MACD, Supertrend, VWAP)...",
    activeIndicators: "Aktif",
    resetIndicators: "Reset Default",
    maxSubPanesNote: "Klik 1x untuk langsung aktif/nonaktif. Maksimal 3 sub-panel osilator.",
    catOverlay: "Overlay Harga",
    catMomentum: "Momentum",
    catTrend: "Tren",
    catVolatility: "Volatilitas",
    catVolume: "Volume",
    indicatorSettingsTitle: "Kustomisasi 30 Indikator Fundamental",
    showAll: "Tampilkan Semua",
    hideAll: "Sembunyikan Semua",
    priceAlertTitle: "Atur Peringatan Harga Live",
    targetPriceLabel: "Target Harga (Rp)",
    conditionAbove: "Naik Menembus (≥)",
    conditionBelow: "Turun Menyentuh (≤)",
    createAlertBtn: "Aktifkan Peringatan",
    activeAlertsList: "Peringatan Aktif",
    noActiveAlerts: "Belum ada peringatan harga aktif.",
    quickTradeTitle: "Order Cepat Demo BEI",
    tripleCheckTitle: "Audit Triple-Check 4 Kanal",
    tripleCheckSubtitle: "Verifikasi silang real-time TradingView • Yahoo Finance • Google Finance • BEI",
    consensusSpread: "Selisih Antar Sumber",
    sourceLabel: "Sumber Data",
    valueLabel: "Nilai Terukur",
    formulaLabel: "Rumus Perhitungan",
    benchmarkNote: "Acuan Sektor",
  },
  matrixExtra: {
    indicatorCol: "Indikator & Acuan",
    syncPrefix: "Sync",
    benchmarkCol: "Pembanding Acuan",
    singleAutoBadge: "Auto Benchmark Sektor & Historis",
    bankHealthTitle: "Ringkasan Kesehatan Khusus Perbankan (Standar OJK/BEI)",
    bankHealthSub: "Current/Quick Ratio, ICR, Altman Z & Zmijewski X otomatis N/A (Bank)",
    bankOjkWait: "CAR/NPL/CASA menunggu impor resmi OJK/BEI.",
    allHiddenMsg: "Semua indikator di kategori ini sedang disembunyikan.",
    legendConsensus: "Konsensus 4-Kanal (≤ 1,5%)",
    legendMinor: "Selisih Minor / Failover",
    legendAnchor: "Jangkar Laporan BEI / Quant",
    legendReactive: "Reaktif Harga Live",
    clickAuditHint: "Klik sel mana pun untuk Audit TV • YF • GF • BEI",
    mobilePinLabel: "Emiten Utama (Pin)",
    mobileSwipeHint: "Geser atau pilih pembanding di kanan",
    customizeBtn: "Atur Indikator",
    offlineTitle: "Matriks Fundamental Live Tidak Tersedia (Backend Offline)",
    reloadLive: "Muat Ulang Live",
  },
  journalExtra: {
    selectIssuer: "Pilih Emiten Live untuk Dikunci",
    livePrice: "Harga Live",
    scoreVerdict: "Skor & Keputusan",
    entryZone: "Zona Cicil",
    fairTarget: "Target Wajar",
    cutLossRr: "Cut-Loss • R:R",
    styleStrategy: "Gaya Strategi",
    thesisNoteLabel: "Catatan Tesis / Alasan Masuk & Skenario Batal",
    maxEntriesHint: "Maksimal 100 catatan tersimpan permanen di perangkat ini.",
    historyTitle: "Riwayat Catatan",
    lockedPrice: "Harga Kunci",
    openLiveAnalysis: "Buka Analisis Live",
    loadCompareHint: "Muat saham di tab Komparasi agar snapshot live dapat direkam.",
  },
  watchlistExtra: {
    addBtn: "Tambah",
    removeTooltip: "Hapus dari Watchlist",
    compareAllBtn: "Bandingkan Pilihan",
    liveScoreCol: "Skor Quant",
    signalCol: "Sinyal",
    actionsCol: "Aksi",
  },
  report: {
    demoTitle: "EquiLens — Laporan Performa Portofolio Demo",
    compareTitle: "EquiLens — Lembar Riset Fundamental Ekuitas",
    generatedAt: "Waktu Cetak",
    verifiedBadge: "Data Terverifikasi Multi-Sumber (BEI / IDX)",
    disclaimer: "Dokumen ini bersifat edukatif & riset kuantitatif non-transaksional.",
    positionsSection: "Posisi Portofolio Aktif",
    historySection: "Riwayat Transaksi Tereksekusi",
    matrixSection: "Ringkasan Komparasi Fundamental",
  },
};

const EN_EXT: ExtendedUiDict = {
  common: {
    loading: "Loading live data...",
    retry: "Retry",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    close: "Close",
    search: "Search",
    reset: "Reset",
    all: "All",
    active: "Active",
    apply: "Apply",
    exportExcel: "Excel (.xls)",
    printPdf: "Print PDF",
    offlineTitle: "Live FastAPI Backend (Port 8000) Unreachable.",
    offlineDesc: "EquiLens never displays fabricated prices. Ensure the backend service is running and reconnect.",
    reconnect: "Reconnect",
    noData: "Data unavailable",
    updated: "Updated",
    tools: "Tools",
    openAnalysis: "Open Analysis",
    themeLight: "Light",
    themeDark: "Dark",
    themeSystem: "System",
    loadingPulse: "Loading global & IDX market pulse...",
    moreTools: "Tools",
    liveData: "Live",
    back: "Back",
    confirm: "Confirm",
    lots: "Lots",
    shares: "Shares",
    price: "Price",
    status: "Status",
    time: "Time",
    ticker: "Ticker",
    issuer: "Issuer",
    sector: "Sector",
    change: "Change",
    volume: "Volume",
    marketCap: "Market Cap",
  },
  auth: {
    signInGoogle: "Sign in with Google",
    signInShort: "Sign In",
    signOut: "Sign Out",
    cloudSyncActive: "Cloud Sync Active",
    localMode: "Local Browser Mode",
    demoCloudAccount: "Cloud Demo Account",
    encryptedBadge: "TLS 1.3 Encrypted + Supabase RLS",
    cloudBannerTitle: "Cloud Portfolio Synchronization",
    cloudBannerDesc: "Sign in with Google to securely persist your Rp 100M balance, holdings, and trade history in Supabase.",
    guestBadge: "Guest Mode",
    traderAlias: "Alias",
    syncReady: "Synced to Cloud",
    popupTitle: "Sign in to EquiLens",
    popupSubtitle: "Use your Google account to securely sync your demo portfolio & research journal.",
    fallbackOAuth: "Or continue via OAuth Redirect",
  },
  workbench: {
    fundamentalMatrix: "Fundamental Matrix (30)",
    marketNews: "Live News & Sentiment",
    orderbookFlow: "Orderbook & Flow",
    subtitle: "Deep Quantitative Workbench",
  },
  inspector: {
    tabOverview: "Overview",
    tabPlan: "Plan & Lot",
    tabStats: "Stats",
    pricePositionMap: "Price Position vs Fair Value",
    capitalLabel: "Simulated Capital (IDR)",
    estimatedLots: "Estimated Lots",
    estimatedShares: "Total Shares",
    allocatedCapital: "Allocated Capital",
    potentialUpside: "Potential Upside",
    maxRisk: "Maximum Risk",
    openPrice: "Open",
    dayRange: "Day Range",
    week52Range: "52-Week Range",
    bidAsk: "Est. Bid / Ask",
    sourceConsensus: "Source Consensus",
    fullReasons: "Full Rationale",
    noProfile: "Select an active stock to view executive decision insights.",
  },
  paper: {
    cloudSynced: "Cloud RLS Active",
    syncOfflineHint: "Saved locally — sign in with Google to sync across devices",
    blotterPositions: "Positions",
    blotterQueue: "Limit Queue",
    blotterHistory: "Trade History",
    blotterCurve: "Equity Curve",
    dockOrderTicket: "Order Ticket",
    dockOrderbook: "Orderbook & Tape",
    orderModeMarket: "Market (Instant)",
    orderModeLimit: "Limit (Queue)",
    inputByNominal: "Amount (IDR)",
    inputByLot: "Lot Quantity",
    nominalLabel: "Order Amount (IDR)",
    lotLabel: "Lots (1 Lot = 100 Shares)",
    limitPriceLabel: "Limit Price (IDX Tick)",
    autoSlLabel: "Auto Stop Loss (%)",
    autoTpLabel: "Auto Take Profit (%)",
    estimatedTotal: "Order Value",
    idxFeeLabel: "IDX Broker Fee",
    netTotalLabel: "Net Total",
    buyingPower: "Buying Power",
    ownedLots: "Owned",
    submitBuy: "Place Buy Order",
    submitSell: "Place Sell Order",
    queueNotice: "Limit orders below market enter the live queue automatically until price touches your target.",
    emptyPositions: "No open stock positions yet. Place your first trade from the ticket panel.",
    emptyQueue: "No open Limit Orders waiting in the queue.",
    emptyHistory: "No executed trades recorded yet.",
    emptyCurve: "Your virtual equity curve will populate after your first trade.",
    avgPrice: "Avg Price",
    marketPrice: "Live Price",
    unrealizedPnl: "Floating P&L",
    actionSell: "Sell",
    cancelOrder: "Cancel",
    resetConfirm: "Reset virtual balance back to Rp 100,000,000?",
    feeToggleOn: "IDX Fee On (0.15% / 0.25%)",
    feeToggleOff: "Zero Fee",
    selectTickerPrompt: "Select IDX Ticker",
    slTpActive: "SL / TP Active",
    maxBtn: "Max",
    halfBtn: "50%",
    quarterBtn: "25%",
    queueOpenBadge: "OPEN",
    tradeSideBuy: "BUY",
    tradeSideSell: "SELL",
    realizedLabel: "Realized P&L",
    equityCurveTitle: "Virtual Equity Growth",
  },
  orderbook: {
    title: "Orderbook & Trade Flow",
    livePressure: "Live Volume Pressure",
    buyPressure: "Buy",
    sellPressure: "Sell",
    communityOrderbook: "Community Limit Orderbook",
    runningTrade: "Latest Running Trades",
    bidQueue: "Bid Queue",
    askQueue: "Offer Queue",
    traderCol: "Trader",
    priceCol: "Price",
    lotsCol: "Lots",
    emptyBook: "No open Limit Orders for this stock yet.",
    emptyTape: "No community trades recorded for this stock yet.",
    cloudConnected: "Live Cloud Orderbook",
    localDemoOnly: "Local Mode",
    transparentNotice: "Displays real anonymized EquiLens user orders — zero fabricated broker codes.",
  },
  modals: {
    searchStockTitle: "Add Stock to Comparison",
    swapStockTitle: "Swap Stock",
    searchStockPlaceholder: "Search ticker (BBCA, BBRI) or company name...",
    popularPresets: "Popular Presets",
    allSectors: "All Sectors",
    noMatches: "No matching IDX stocks found.",
    alreadyAdded: "Active",
    indicatorLibraryTitle: "88 Technical Indicators Library",
    indicatorSearchPlaceholder: "Search indicators (EMA, RSI, MACD, Supertrend, VWAP)...",
    activeIndicators: "Active",
    resetIndicators: "Reset Defaults",
    maxSubPanesNote: "Single click to toggle immediately. Up to 3 oscillator sub-panes.",
    catOverlay: "Price Overlay",
    catMomentum: "Momentum",
    catTrend: "Trend",
    catVolatility: "Volatility",
    catVolume: "Volume",
    indicatorSettingsTitle: "Customize 30 Fundamental Indicators",
    showAll: "Show All",
    hideAll: "Hide All",
    priceAlertTitle: "Configure Live Price Alert",
    targetPriceLabel: "Target Price (IDR)",
    conditionAbove: "Crosses Above (≥)",
    conditionBelow: "Drops Below (≤)",
    createAlertBtn: "Activate Alert",
    activeAlertsList: "Active Alerts",
    noActiveAlerts: "No active price alerts yet.",
    quickTradeTitle: "Quick IDX Demo Order",
    tripleCheckTitle: "4-Channel Triple-Check Audit",
    tripleCheckSubtitle: "Real-time cross-verification across TradingView • Yahoo Finance • Google Finance • IDX",
    consensusSpread: "Cross-Source Spread",
    sourceLabel: "Data Source",
    valueLabel: "Measured Value",
    formulaLabel: "Formula",
    benchmarkNote: "Sector Benchmark",
  },
  matrixExtra: {
    indicatorCol: "Indicator & Benchmark",
    syncPrefix: "Sync",
    benchmarkCol: "Reference Benchmark",
    singleAutoBadge: "Auto Sector & Historical Benchmark",
    bankHealthTitle: "Banking Health Summary (OJK / IDX Standard)",
    bankHealthSub: "Current/Quick Ratio, ICR, Altman Z & Zmijewski X auto-marked N/A (Bank)",
    bankOjkWait: "CAR/NPL/CASA pending official OJK/IDX filing import.",
    allHiddenMsg: "All indicators in this category are currently hidden.",
    legendConsensus: "4-Channel Consensus (≤ 1.5%)",
    legendMinor: "Minor Diff / Failover",
    legendAnchor: "IDX Statement / Quant Anchor",
    legendReactive: "Live Price Reactive",
    clickAuditHint: "Click any cell for TV • YF • GF • IDX Audit",
    mobilePinLabel: "Pinned Stock",
    mobileSwipeHint: "Swipe or select comparison on the right",
    customizeBtn: "Customize",
    offlineTitle: "Live Fundamental Matrix Unavailable (Backend Offline)",
    reloadLive: "Reload Live",
  },
  journalExtra: {
    selectIssuer: "Select Live Stock to Snapshot",
    livePrice: "Live Price",
    scoreVerdict: "Score & Verdict",
    entryZone: "Entry Zone",
    fairTarget: "Fair Value",
    cutLossRr: "Cut-Loss • R:R",
    styleStrategy: "Strategy Style",
    thesisNoteLabel: "Investment Thesis / Entry Rationale & Invalidation",
    maxEntriesHint: "Up to 100 entries persisted locally on this browser.",
    historyTitle: "Saved Entries",
    lockedPrice: "Entry Price",
    openLiveAnalysis: "Open Live Analysis",
    loadCompareHint: "Load stocks in Compare view first to capture a live snapshot.",
  },
  watchlistExtra: {
    addBtn: "Add",
    removeTooltip: "Remove from Watchlist",
    compareAllBtn: "Compare Selected",
    liveScoreCol: "Quant Score",
    signalCol: "Signal",
    actionsCol: "Actions",
  },
  report: {
    demoTitle: "EquiLens — Demo Portfolio Performance Report",
    compareTitle: "EquiLens — Equity Fundamental Research Fact Sheet",
    generatedAt: "Printed At",
    verifiedBadge: "Multi-Source Verified Market Data (IDX)",
    disclaimer: "Educational & non-transactional quantitative research document.",
    positionsSection: "Active Portfolio Positions",
    historySection: "Executed Trade History",
    matrixSection: "Fundamental Comparison Summary",
  },
};

const ZH_EXT: ExtendedUiDict = {
  ...EN_EXT,
  common: {
    ...EN_EXT.common,
    loading: "正在加载实时数据...",
    retry: "重试",
    save: "保存",
    cancel: "取消",
    delete: "删除",
    close: "关闭",
    search: "搜索",
    reset: "重置",
    all: "全部",
    active: "活跃",
    apply: "应用",
    exportExcel: "导出 Excel (.xls)",
    printPdf: "打印 PDF",
    offlineTitle: "实时 FastAPI 后端（端口 8000）无法连接。",
    offlineDesc: "EquiLens 绝不显示虚假价格。请确认后端已启动后重试。",
    reconnect: "重新连接",
    noData: "暂无数据",
    updated: "更新",
    tools: "工具",
    openAnalysis: "打开分析",
    themeLight: "浅色",
    themeDark: "深色",
    themeSystem: "系统",
    loadingPulse: "正在加载全球与印尼市场脉搏...",
    moreTools: "工具",
    lots: "手",
    shares: "股",
    price: "价格",
    status: "状态",
    time: "时间",
    ticker: "代码",
    issuer: "公司",
    sector: "板块",
    change: "涨跌幅",
    volume: "成交量",
    marketCap: "市值",
  },
  auth: {
    signInGoogle: "使用 Google 登录",
    signInShort: "登录",
    signOut: "退出登录",
    cloudSyncActive: "云端同步已开启",
    localMode: "本地浏览器模式",
    demoCloudAccount: "云端模拟账户",
    encryptedBadge: "TLS 1.3 加密 + Supabase RLS",
    cloudBannerTitle: "模拟账户云端同步",
    cloudBannerDesc: "使用 Google 登录以在 Supabase 安全保存您的 1 亿印尼盾模拟资金与交易记录。",
    guestBadge: "访客模式",
    traderAlias: "交易别名",
    syncReady: "已同步至云端",
    popupTitle: "登录 EquiLens",
    popupSubtitle: "使用 Google 账号安全同步模拟仓位与研究日志。",
    fallbackOAuth: "或通过 OAuth 重定向登录",
  },
  workbench: {
    fundamentalMatrix: "基本面矩阵 (30项)",
    marketNews: "实时资讯与情绪",
    orderbookFlow: "盘口与资金流",
    subtitle: "深度量化工作台",
  },
  inspector: {
    ...EN_EXT.inspector,
    tabOverview: "概览",
    tabPlan: "计划与手数",
    tabStats: "市场统计",
    pricePositionMap: "当前股价 vs 合理估值区间",
    capitalLabel: "模拟投入资金 (IDR)",
    estimatedLots: "预计手数",
    estimatedShares: "总股数",
    allocatedCapital: "占用资金",
    potentialUpside: "潜在收益",
    maxRisk: "最大风险",
    openPrice: "开盘价",
    dayRange: "日内区间",
    week52Range: "52周区间",
    bidAsk: "预估买/卖价",
    sourceConsensus: "多源共识",
    fullReasons: "完整依据",
    noProfile: "请选择活跃股票以查看决策分析。",
  },
  paper: {
    ...EN_EXT.paper,
    cloudSynced: "云端 RLS 已启用",
    syncOfflineHint: "当前为本地保存 — 登录 Google 以跨设备同步",
    blotterPositions: "当前持仓",
    blotterQueue: "限价挂单",
    blotterHistory: "成交记录",
    blotterCurve: "净值曲线",
    dockOrderTicket: "交易委托单",
    dockOrderbook: "盘口与逐笔",
    orderModeMarket: "市价单 (即时)",
    orderModeLimit: "限价单 (排队)",
    inputByNominal: "按金额 (IDR)",
    inputByLot: "按手数",
    nominalLabel: "委托金额 (IDR)",
    lotLabel: "手数 (1手 = 100股)",
    limitPriceLabel: "限价价格",
    autoSlLabel: "自动止损 (%)",
    autoTpLabel: "自动止盈 (%)",
    estimatedTotal: "委托金额",
    idxFeeLabel: "IDX 券商费用",
    netTotalLabel: "净总额",
    buyingPower: "可用资金",
    ownedLots: "持有手数",
    submitBuy: "提交买入",
    submitSell: "提交卖出",
    queueNotice: "低于市价的限价买单将自动进入排队，待实时价格触及时成交。",
    emptyPositions: "暂无持仓，请在右侧交易面板下单。",
    emptyQueue: "暂无等待成交的限价挂单。",
    emptyHistory: "暂无历史成交记录。",
    emptyCurve: "首笔交易完成后将生成净值曲线。",
    avgPrice: "持仓均价",
    marketPrice: "实时价格",
    unrealizedPnl: "浮动盈亏",
    actionSell: "卖出",
    cancelOrder: "撤单",
    resetConfirm: "确认将模拟资金重置为 Rp 100,000,000？",
    feeToggleOn: "开启 IDX 费用 (0.15% / 0.25%)",
    feeToggleOff: "免手续费",
    selectTickerPrompt: "选择印尼股票",
    slTpActive: "止损/止盈已设",
    maxBtn: "全仓",
    queueOpenBadge: "挂单中",
    tradeSideBuy: "买入",
    tradeSideSell: "卖出",
    realizedLabel: "已实现盈亏",
    equityCurveTitle: "虚拟账户净值增长",
  },
  orderbook: {
    ...EN_EXT.orderbook,
    title: "盘口与成交流",
    livePressure: "实时成交量压力",
    buyPressure: "买盘",
    sellPressure: "卖盘",
    communityOrderbook: "社区限价盘口",
    runningTrade: "最新逐笔成交",
    bidQueue: "买单队列",
    askQueue: "卖单队列",
    traderCol: "交易员",
    priceCol: "价格",
    lotsCol: "手数",
    emptyBook: "该股票暂无开放限价挂单。",
    emptyTape: "该股票暂无社区成交记录。",
    cloudConnected: "实时云端盘口",
    localDemoOnly: "本地模式",
    transparentNotice: "仅展示 EquiLens 真实匿名用户挂单，零伪造券商代码。",
  },
  modals: {
    ...EN_EXT.modals,
    searchStockTitle: "添加股票至对比",
    swapStockTitle: "替换股票",
    searchStockPlaceholder: "搜索代码（BBCA、BBRI）或公司名...",
    popularPresets: "热门组合",
    allSectors: "全部板块",
    noMatches: "未找到匹配的印尼股票。",
    alreadyAdded: "已添加",
    indicatorLibraryTitle: "88 项技术指标库",
    indicatorSearchPlaceholder: "搜索指标（EMA、RSI、MACD、Supertrend）...",
    activeIndicators: "已启用",
    resetIndicators: "恢复默认",
    maxSubPanesNote: "单击即可开启/关闭，最多支持 3 个副图振荡器。",
    catOverlay: "主图叠加",
    catMomentum: "动量",
    catTrend: "趋势",
    catVolatility: "波动率",
    catVolume: "成交量",
    indicatorSettingsTitle: "自定义 30 项基本面指标",
    showAll: "全部显示",
    hideAll: "全部隐藏",
    priceAlertTitle: "设置实时价格预警",
    targetPriceLabel: "目标价格 (IDR)",
    conditionAbove: "上穿 (≥)",
    conditionBelow: "下破 (≤)",
    createAlertBtn: "启用预警",
    activeAlertsList: "已启用预警",
    noActiveAlerts: "暂无价格预警。",
    quickTradeTitle: "快捷模拟下单",
    tripleCheckTitle: "4 通道交叉验证审计",
    tripleCheckSubtitle: "TradingView • Yahoo Finance • Google Finance • IDX 实时核验",
    consensusSpread: "多源偏差",
    sourceLabel: "数据源",
    valueLabel: "实测值",
    formulaLabel: "计算公式",
    benchmarkNote: "行业基准",
  },
  matrixExtra: {
    ...EN_EXT.matrixExtra,
    indicatorCol: "指标与基准",
    benchmarkCol: "参考基准",
    singleAutoBadge: "自动行业与历史基准",
    bankHealthTitle: "银行业专项健康指标 (OJK / IDX 标准)",
    customizeBtn: "自定义指标",
    offlineTitle: "实时基本面矩阵不可用（后端离线）",
    reloadLive: "重新加载",
  },
  journalExtra: {
    ...EN_EXT.journalExtra,
    selectIssuer: "选择要记录快照的股票",
    livePrice: "实时股价",
    scoreVerdict: "评分与结论",
    entryZone: "理想建仓区",
    fairTarget: "合理目标价",
    cutLossRr: "止损 • 盈亏比",
    styleStrategy: "投资风格",
    thesisNoteLabel: "投资逻辑 / 入场理由与失效条件",
    historyTitle: "历史记录",
    lockedPrice: "记录价格",
    openLiveAnalysis: "打开实时分析",
  },
  report: {
    demoTitle: "EquiLens — 模拟投资组合表现报告",
    compareTitle: "EquiLens — 股票基本面研究简报",
    generatedAt: "打印时间",
    verifiedBadge: "多源验证市场数据 (IDX)",
    disclaimer: "仅供量化研究与教学用途，不构成投资建议。",
    positionsSection: "当前持仓明细",
    historySection: "历史成交记录",
    matrixSection: "基本面对比摘要",
  },
};

const JA_EXT: ExtendedUiDict = {
  ...EN_EXT,
  common: {
    ...EN_EXT.common,
    loading: "リアルタイム読込中...",
    retry: "再試行",
    save: "保存",
    cancel: "キャンセル",
    delete: "削除",
    close: "閉じる",
    search: "検索",
    reset: "リセット",
    all: "すべて",
    active: "有効",
    apply: "適用",
    exportExcel: "Excel (.xls)",
    printPdf: "PDF 印刷",
    offlineTitle: "FastAPI バックエンド (Port 8000) に接続できません。",
    offlineDesc: "EquiLens は架空の価格を表示しません。バックエンドを起動して再接続してください。",
    reconnect: "再接続",
    noData: "データなし",
    updated: "更新",
    tools: "ツール",
    openAnalysis: "分析を開く",
    themeLight: "ライト",
    themeDark: "ダーク",
    themeSystem: "システム",
    loadingPulse: "グローバル・IDX市場データ読込中...",
    moreTools: "ツール",
    lots: "ロット",
    shares: "株",
    price: "価格",
    status: "状態",
    time: "時刻",
    ticker: "銘柄",
    issuer: "企業名",
    sector: "セクター",
    change: "騰落率",
    volume: "出来高",
    marketCap: "時価総額",
  },
  auth: {
    signInGoogle: "Google でログイン",
    signInShort: "ログイン",
    signOut: "ログアウト",
    cloudSyncActive: "クラウド同期中",
    localMode: "ローカルモード",
    demoCloudAccount: "クラウドデモ口座",
    encryptedBadge: "TLS 1.3 暗号化 + Supabase RLS",
    cloudBannerTitle: "デモ口座クラウド同期",
    cloudBannerDesc: "Google ログインで仮想残高 1 億ルピアと取引履歴を Supabase に安全保存。",
    guestBadge: "ゲスト",
    traderAlias: "エイリアス",
    syncReady: "クラウド同期済み",
    popupTitle: "EquiLens にログイン",
    popupSubtitle: "Google アカウントでポートフォリオと分析日誌を安全に同期します。",
    fallbackOAuth: "または OAuth リダイレクトで続行",
  },
  workbench: {
    fundamentalMatrix: "ファンダメンタル行列 (30)",
    marketNews: "ライブニュース＆センチメント",
    orderbookFlow: "板情報＆歩み値",
    subtitle: "クオンツ分析ワークベンチ",
  },
  inspector: {
    ...EN_EXT.inspector,
    tabOverview: "概要",
    tabPlan: "計画＆ロット",
    tabStats: "市場統計",
    pricePositionMap: "現在株価 vs 適正株価レンジ",
    capitalLabel: "シミュレーション資金 (IDR)",
    estimatedLots: "推定ロット",
    estimatedShares: "株数",
    allocatedCapital: "使用資金",
    potentialUpside: "上昇余地",
    maxRisk: "最大リスク",
    openPrice: "始値",
    dayRange: "日中レンジ",
    week52Range: "52週レンジ",
    bidAsk: "気配値",
    sourceConsensus: "データ照合",
    fullReasons: "詳細根拠",
    noProfile: "銘柄を選択すると意思決定分析が表示されます。",
  },
  paper: {
    ...EN_EXT.paper,
    cloudSynced: "クラウド RLS 有効",
    syncOfflineHint: "ローカル保存中 — Google ログインで複数端末同期",
    blotterPositions: "保有ポジション",
    blotterQueue: "指値待機",
    blotterHistory: "約定履歴",
    blotterCurve: "資産推移",
    dockOrderTicket: "注文チケット",
    dockOrderbook: "板・歩み値",
    orderModeMarket: "成行 (即時)",
    orderModeLimit: "指値 (待機)",
    inputByNominal: "金額指定 (IDR)",
    inputByLot: "ロット指定",
    nominalLabel: "注文金額 (IDR)",
    lotLabel: "ロット数 (1ロット=100株)",
    limitPriceLabel: "指値価格",
    autoSlLabel: "自動損切り (%)",
    autoTpLabel: "自動利確 (%)",
    estimatedTotal: "概算約定代金",
    idxFeeLabel: "IDX 手数料",
    netTotalLabel: "合計金額",
    buyingPower: "買付余力",
    ownedLots: "保有数",
    submitBuy: "買い注文を実行",
    submitSell: "売り注文を実行",
    queueNotice: "市場価格より低い指値買いは待機列に入り、到達時に自動約定します。",
    emptyPositions: "保有ポジションはまだありません。",
    emptyQueue: "待機中の指値注文はありません。",
    emptyHistory: "約定履歴はまだありません。",
    emptyCurve: "最初の取引後に資産曲線が描画されます。",
    avgPrice: "平均取得単価",
    marketPrice: "現在値",
    unrealizedPnl: "評価損益",
    actionSell: "売却",
    cancelOrder: "取消",
    resetConfirm: "仮想残高を Rp 100,000,000 にリセットしますか？",
    feeToggleOn: "IDX 手数料 ON",
    feeToggleOff: "手数料なし",
    selectTickerPrompt: "IDX銘柄を選択",
    slTpActive: "SL/TP 設定済",
    maxBtn: "最大",
    queueOpenBadge: "待機",
    tradeSideBuy: "買",
    tradeSideSell: "売",
    realizedLabel: "実現損益",
    equityCurveTitle: "仮想資産推移",
  },
  orderbook: {
    ...EN_EXT.orderbook,
    title: "板情報＆フロー",
    livePressure: "リアルタイム出来高圧力",
    buyPressure: "買い",
    sellPressure: "売り",
    communityOrderbook: "コミュニティ指値板",
    runningTrade: "最新歩み値",
    bidQueue: "買い気配",
    askQueue: "売り気配",
    traderCol: "トレーダー",
    priceCol: "価格",
    lotsCol: "ロット",
    emptyBook: "この銘柄の待機注文はまだありません。",
    emptyTape: "この銘柄の約定履歴はまだありません。",
    cloudConnected: "ライブクラウド板",
    localDemoOnly: "ローカル",
    transparentNotice: "EquiLens 実ユーザーの匿名注文のみを表示します。",
  },
  modals: {
    ...EN_EXT.modals,
    searchStockTitle: "比較に銘柄を追加",
    swapStockTitle: "銘柄を入れ替え",
    searchStockPlaceholder: "銘柄コード (BBCA, BBRI) または社名で検索...",
    popularPresets: "人気プリセット",
    allSectors: "全セクター",
    noMatches: "一致する銘柄が見つかりません。",
    alreadyAdded: "選択済",
    indicatorLibraryTitle: "88 テクニカル指標ライブラリ",
    indicatorSearchPlaceholder: "指標を検索 (EMA, RSI, MACD, Supertrend)...",
    activeIndicators: "適用中",
    resetIndicators: "初期設定へ",
    maxSubPanesNote: "1クリックで切替可能。サブパネル最大3段。",
    indicatorSettingsTitle: "30 ファンダメンタル指標の設定",
    showAll: "すべて表示",
    hideAll: "すべて非表示",
    priceAlertTitle: "価格アラート設定",
    targetPriceLabel: "目標価格 (IDR)",
    conditionAbove: "以上になったら (≥)",
    conditionBelow: "以下になったら (≤)",
    createAlertBtn: "アラートを有効化",
    activeAlertsList: "有効なアラート",
    noActiveAlerts: "有効なアラートはありません。",
    quickTradeTitle: "クイックデモ注文",
    tripleCheckTitle: "4チャネル検証監査",
  },
  matrixExtra: {
    ...EN_EXT.matrixExtra,
    indicatorCol: "指標＆ベンチマーク",
    customizeBtn: "指標設定",
    offlineTitle: "ライブ行列は利用できません（オフライン）",
    reloadLive: "再読込",
  },
  journalExtra: {
    ...EN_EXT.journalExtra,
    selectIssuer: "スナップショット銘柄を選択",
    livePrice: "現在株価",
    scoreVerdict: "スコア＆判定",
    styleStrategy: "投資スタイル",
    thesisNoteLabel: "投資根拠・撤退条件メモ",
    historyTitle: "保存済み日誌",
    openLiveAnalysis: "ライブ分析を開く",
  },
  report: {
    demoTitle: "EquiLens — デモポートフォリオ実績レポート",
    compareTitle: "EquiLens — 株式ファンダメンタル調査シート",
    generatedAt: "出力日時",
    verifiedBadge: "マルチソース検証済データ (IDX)",
    disclaimer: "教育・定量的調査目的の非取引レポートです。",
    positionsSection: "保有ポジション",
    historySection: "約定履歴",
    matrixSection: "ファンダメンタル比較要約",
  },
};

const KO_EXT: ExtendedUiDict = {
  ...EN_EXT,
  common: {
    ...EN_EXT.common,
    loading: "실시간 데이터 불러오는 중...",
    retry: "재시도",
    save: "저장",
    cancel: "취소",
    delete: "삭제",
    close: "닫기",
    search: "검색",
    reset: "초기화",
    all: "전체",
    active: "활성",
    apply: "적용",
    exportExcel: "Excel (.xls)",
    printPdf: "PDF 인쇄",
    offlineTitle: "FastAPI 백엔드(포트 8000)에 연결할 수 없습니다.",
    offlineDesc: "EquiLens는 가짜 시세를 표시하지 않습니다. 백엔드를 실행 후 재연결하세요.",
    reconnect: "재연결",
    noData: "데이터 없음",
    updated: "업데이트",
    tools: "도구",
    openAnalysis: "분석 열기",
    themeLight: "라이트",
    themeDark: "다크",
    themeSystem: "시스템",
    loadingPulse: "글로벌 & IDX 시장 현황 불러오는 중...",
    moreTools: "도구",
    lots: "랏",
    shares: "주",
    price: "가격",
    status: "상태",
    time: "시간",
    ticker: "종목코드",
    issuer: "기업명",
    sector: "섹터",
    change: "등락률",
    volume: "거래량",
    marketCap: "시가총액",
  },
  auth: {
    signInGoogle: "Google로 로그인",
    signInShort: "로그인",
    signOut: "로그아웃",
    cloudSyncActive: "클라우드 동기화 활성",
    localMode: "로컬 브라우저 모드",
    demoCloudAccount: "클라우드 모의계좌",
    encryptedBadge: "TLS 1.3 암호화 + Supabase RLS",
    cloudBannerTitle: "모의투자 클라우드 동기화",
    cloudBannerDesc: "Google 로그인으로 1억 루피아 모의 잔고와 매매 기록을 안전하게 저장하세요.",
    guestBadge: "게스트",
    traderAlias: "별칭",
    syncReady: "클라우드 동기화됨",
    popupTitle: "EquiLens 로그인",
    popupSubtitle: "Google 계정으로 포트폴리오와 리서치 일지를 동기화합니다.",
    fallbackOAuth: "또는 OAuth 리디렉션으로 계속",
  },
  workbench: {
    fundamentalMatrix: "펀더멘털 매트릭스 (30)",
    marketNews: "실시간 뉴스 & 심리",
    orderbookFlow: "호가창 & 체결 흐름",
    subtitle: "퀀트 심층 워크벤치",
  },
  inspector: {
    ...EN_EXT.inspector,
    tabOverview: "요약",
    tabPlan: "전략 & 랏",
    tabStats: "시장 통계",
    pricePositionMap: "현재가 vs 적정가 구간",
    capitalLabel: "시뮬레이션 자금 (IDR)",
    estimatedLots: "예상 랏수",
    estimatedShares: "총 주식수",
    allocatedCapital: "투입 자금",
    potentialUpside: "상승 여력",
    maxRisk: "최대 리스크",
    openPrice: "시가",
    dayRange: "당일 범위",
    week52Range: "52주 범위",
    bidAsk: "매수/매도 호가",
    sourceConsensus: "소스 교차검증",
    fullReasons: "상세 근거",
  },
  paper: {
    ...EN_EXT.paper,
    cloudSynced: "클라우드 RLS 활성",
    syncOfflineHint: "로컬 저장 중 — Google 로그인 시 기기 간 동기화",
    blotterPositions: "보유 종목",
    blotterQueue: "지정가 대기",
    blotterHistory: "체결 내역",
    blotterCurve: "자산 곡선",
    dockOrderTicket: "주문 티켓",
    dockOrderbook: "호가 & 체결",
    orderModeMarket: "시장가 (즉시)",
    orderModeLimit: "지정가 (대기)",
    inputByNominal: "금액 입력 (IDR)",
    inputByLot: "랏수 입력",
    nominalLabel: "주문 금액 (IDR)",
    lotLabel: "랏수 (1랏 = 100주)",
    limitPriceLabel: "지정 가격",
    autoSlLabel: "자동 손절 (%)",
    autoTpLabel: "자동 익절 (%)",
    estimatedTotal: "주문 금액",
    idxFeeLabel: "IDX 수수료",
    netTotalLabel: "순 합계",
    buyingPower: "매수 가능액",
    ownedLots: "보유 랏",
    submitBuy: "매수 주문",
    submitSell: "매도 주문",
    emptyPositions: "보유 중인 종목이 없습니다.",
    emptyQueue: "대기 중인 지정가 주문이 없습니다.",
    emptyHistory: "체결된 거래 내역이 없습니다.",
    avgPrice: "평균단가",
    marketPrice: "현재가",
    unrealizedPnl: "평가손익",
    actionSell: "매도",
    cancelOrder: "취소",
    resetConfirm: "모의 잔고를 Rp 100,000,000으로 초기화할까요?",
    selectTickerPrompt: "IDX 종목 선택",
    maxBtn: "최대",
    queueOpenBadge: "대기",
    tradeSideBuy: "매수",
    tradeSideSell: "매도",
    realizedLabel: "실현손익",
    equityCurveTitle: "가상 자산 추이",
  },
  orderbook: {
    ...EN_EXT.orderbook,
    title: "호가창 & 체결 흐름",
    livePressure: "실시간 거래량 압력",
    buyPressure: "매수",
    sellPressure: "매도",
    communityOrderbook: "커뮤니티 지정가 호가",
    runningTrade: "최신 체결 테이프",
    bidQueue: "매수 대기",
    askQueue: "매도 대기",
  },
  modals: {
    ...EN_EXT.modals,
    searchStockTitle: "비교 종목 추가",
    swapStockTitle: "종목 교체",
    searchStockPlaceholder: "종목코드(BBCA, BBRI) 또는 기업명 검색...",
    indicatorLibraryTitle: "88개 기술적 지표 라이브러리",
    indicatorSettingsTitle: "30개 펀더멘털 지표 설정",
    priceAlertTitle: "실시간 가격 알림 설정",
    quickTradeTitle: "빠른 모의 주문",
    tripleCheckTitle: "4채널 트리플체크 감사",
  },
  matrixExtra: {
    ...EN_EXT.matrixExtra,
    indicatorCol: "지표 & 벤치마크",
    customizeBtn: "지표 설정",
  },
  journalExtra: {
    ...EN_EXT.journalExtra,
    selectIssuer: "스냅샷 기록 종목 선택",
    styleStrategy: "투자 스타일",
    historyTitle: "저장된 일지",
    openLiveAnalysis: "실시간 분석 열기",
  },
  report: {
    demoTitle: "EquiLens — 모의 포트폴리오 성과 리포트",
    compareTitle: "EquiLens — 주식 펀더멘털 리서치 리포트",
    generatedAt: "출력 시각",
    verifiedBadge: "다중 소스 검증 데이터 (IDX)",
    disclaimer: "교육 및 정량 리서치 목적의 비거래 문서입니다.",
    positionsSection: "보유 포지션",
    historySection: "체결 거래 내역",
    matrixSection: "펀더멘털 비교 요약",
  },
};

const AR_EXT: ExtendedUiDict = {
  ...EN_EXT,
  common: {
    ...EN_EXT.common,
    loading: "جارٍ تحميل البيانات الحية...",
    retry: "إعادة المحاولة",
    save: "حفظ",
    cancel: "إلغاء",
    delete: "حذف",
    close: "إغلاق",
    search: "بحث",
    reset: "إعادة ضبط",
    all: "الكل",
    active: "نشط",
    apply: "تطبيق",
    exportExcel: "Excel (.xls)",
    printPdf: "طباعة PDF",
    offlineTitle: "خادم FastAPI المباشر غير متصل.",
    offlineDesc: "لا تعرض EquiLens أسعاراً وهمية أبداً. تأكد من تشغيل الخادم ثم أعد الاتصال.",
    reconnect: "إعادة الاتصال",
    noData: "لا توجد بيانات",
    updated: "تحديث",
    tools: "أدوات",
    openAnalysis: "فتح التحليل",
    themeLight: "فاتح",
    themeDark: "داكن",
    themeSystem: "النظام",
    loadingPulse: "جارٍ تحميل نبض السوق العالمي والإندونيسي...",
    moreTools: "أدوات",
    lots: "لوت",
    shares: "سهم",
    price: "السعر",
    status: "الحالة",
    time: "الوقت",
    ticker: "الرمز",
    issuer: "الشركة",
    sector: "القطاع",
    change: "التغير",
    volume: "الحجم",
    marketCap: "القيمة السوقية",
  },
  auth: {
    signInGoogle: "تسجيل الدخول عبر Google",
    signInShort: "دخول",
    signOut: "تسجيل الخروج",
    cloudSyncActive: "المزامنة السحابية نشطة",
    localMode: "الوضع المحلي",
    demoCloudAccount: "الحساب التجريبي السحابي",
    encryptedBadge: "تشفير TLS 1.3 + Supabase RLS",
    cloudBannerTitle: "مزامنة الحساب التجريبي سحابياً",
    cloudBannerDesc: "سجّل الدخول بحساب Google لحفظ رصيدك الافتراضي 100 مليون روبية ومحفظتك بأمان.",
    guestBadge: "وضع الضيف",
    traderAlias: "المعرّف",
    syncReady: "متزامن مع السحابة",
    popupTitle: "تسجيل الدخول إلى EquiLens",
    popupSubtitle: "استخدم حساب Google لمزامنة محفظتك وسجل أبحاثك بأمان.",
    fallbackOAuth: "أو المتابعة عبر OAuth",
  },
  workbench: {
    fundamentalMatrix: "مصفوفة الأساسيات (30)",
    marketNews: "الأخبار والمشاعر المباشرة",
    orderbookFlow: "دفتر الأوامر والتدفق",
    subtitle: "مساحة التحليل الكمي",
  },
  inspector: {
    ...EN_EXT.inspector,
    tabOverview: "نظرة عامة",
    tabPlan: "الخطة واللوت",
    tabStats: "الإحصاءات",
    pricePositionMap: "موقع السعر مقابل القيمة العادلة",
    capitalLabel: "رأس المال المحاكى (IDR)",
    estimatedLots: "اللوت المقدر",
    estimatedShares: "إجمالي الأسهم",
    allocatedCapital: "المبلغ المستخدم",
    potentialUpside: "العائد المتوقع",
    maxRisk: "أقصى مخاطرة",
    openPrice: "الافتتاح",
    dayRange: "نطاق اليوم",
    week52Range: "نطاق 52 أسبوعاً",
    bidAsk: "العرض / الطلب",
    sourceConsensus: "توافق المصادر",
    fullReasons: "التفاصيل الكاملة",
  },
  paper: {
    ...EN_EXT.paper,
    cloudSynced: "مزامنة RLS نشطة",
    syncOfflineHint: "محفوظ محلياً — سجّل الدخول بـ Google للمزامنة",
    blotterPositions: "المراكز المفتوحة",
    blotterQueue: "أوامر محددة",
    blotterHistory: "سجل الصفقات",
    blotterCurve: "منحنى رأس المال",
    dockOrderTicket: "تذكرة الأمر",
    dockOrderbook: "دفتر الأوامر",
    orderModeMarket: "سوق (فوري)",
    orderModeLimit: "محدد (قائمة انتظار)",
    inputByNominal: "المبلغ (IDR)",
    inputByLot: "عدد اللوت",
    nominalLabel: "قيمة الأمر (IDR)",
    lotLabel: "اللوت (1 لوت = 100 سهم)",
    limitPriceLabel: "السعر المحدد",
    autoSlLabel: "وقف خسارة تلقائي (%)",
    autoTpLabel: "جني أرباح تلقائي (%)",
    submitBuy: "تنفيذ الشراء",
    submitSell: "تنفيذ البيع",
    emptyPositions: "لا توجد مراكز مفتوحة بعد.",
    emptyQueue: "لا توجد أوامر محددة قيد الانتظار.",
    emptyHistory: "لا توجد صفقات منفذة بعد.",
    actionSell: "بيع",
    cancelOrder: "إلغاء",
    maxBtn: "الحد الأقصى",
    queueOpenBadge: "مفتوح",
    tradeSideBuy: "شراء",
    tradeSideSell: "بيع",
  },
  orderbook: {
    ...EN_EXT.orderbook,
    title: "دفتر الأوامر والتدفق",
    livePressure: "ضغط الحجم المباشر",
    buyPressure: "شراء",
    sellPressure: "بيع",
    communityOrderbook: "دفتر أوامر المجتمع",
    runningTrade: "أحدث الصفقات",
  },
  modals: {
    ...EN_EXT.modals,
    searchStockTitle: "إضافة سهم للمقارنة",
    swapStockTitle: "استبدال السهم",
    searchStockPlaceholder: "ابحث بالرمز (BBCA) أو اسم الشركة...",
    indicatorLibraryTitle: "مكتبة 88 مؤشراً فنياً",
    indicatorSettingsTitle: "تخصيص 30 مؤشراً أساسياً",
    priceAlertTitle: "تنبيه السعر المباشر",
    quickTradeTitle: "أمر تجريبي سريع",
    tripleCheckTitle: "تدقيق التحقق الرباعي",
  },
  report: {
    demoTitle: "EquiLens — تقرير أداء المحفظة التجريبية",
    compareTitle: "EquiLens — ورقة أبحاث الأساسيات",
    generatedAt: "تاريخ الطباعة",
    verifiedBadge: "بيانات سوق موثقة من عدة مصادر (IDX)",
    disclaimer: "وثيقة بحث كمي وتعليمية غير تداولية.",
    positionsSection: "المراكز النشطة",
    historySection: "سجل الصفقات المنفذة",
    matrixSection: "ملخص المقارنة الأساسية",
  },
};

const ES_EXT: ExtendedUiDict = {
  ...EN_EXT,
  common: {
    ...EN_EXT.common,
    loading: "Cargando datos en vivo...",
    retry: "Reintentar",
    save: "Guardar",
    cancel: "Cancelar",
    delete: "Eliminar",
    close: "Cerrar",
    search: "Buscar",
    reset: "Restablecer",
    all: "Todos",
    active: "Activo",
    apply: "Aplicar",
    exportExcel: "Excel (.xls)",
    printPdf: "Imprimir PDF",
    offlineTitle: "Backend FastAPI en vivo (Puerto 8000) inaccesible.",
    offlineDesc: "EquiLens nunca muestra precios simulados. Verifica el servidor y reconecta.",
    reconnect: "Reconectar",
    noData: "Sin datos",
    updated: "Actualizado",
    tools: "Herramientas",
    openAnalysis: "Abrir análisis",
    themeLight: "Claro",
    themeDark: "Oscuro",
    themeSystem: "Sistema",
    loadingPulse: "Cargando pulso global e IDX...",
    moreTools: "Herramientas",
    lots: "Lotes",
    shares: "Acciones",
    price: "Precio",
    status: "Estado",
    time: "Hora",
    ticker: "Código",
    issuer: "Emisor",
    sector: "Sector",
    change: "Cambio",
    volume: "Volumen",
    marketCap: "Cap. Bursátil",
  },
  auth: {
    signInGoogle: "Iniciar sesión con Google",
    signInShort: "Entrar",
    signOut: "Cerrar sesión",
    cloudSyncActive: "Sincronización Cloud Activa",
    localMode: "Modo Local",
    demoCloudAccount: "Cuenta Demo Cloud",
    encryptedBadge: "Cifrado TLS 1.3 + Supabase RLS",
    cloudBannerTitle: "Sincronización en la Nube",
    cloudBannerDesc: "Inicia sesión con Google para guardar tu saldo de Rp 100M y operaciones en Supabase.",
    guestBadge: "Invitado",
    traderAlias: "Alias",
    syncReady: "Sincronizado en la Nube",
    popupTitle: "Entrar en EquiLens",
    popupSubtitle: "Usa tu cuenta de Google para sincronizar tu cartera y diario.",
    fallbackOAuth: "O continuar vía OAuth",
  },
  workbench: {
    fundamentalMatrix: "Matriz Fundamental (30)",
    marketNews: "Noticias y Sentimiento",
    orderbookFlow: "Libro de Órdenes y Flujo",
    subtitle: "Espacio Cuantitativo",
  },
  inspector: {
    ...EN_EXT.inspector,
    tabOverview: "Resumen",
    tabPlan: "Plan y Lotes",
    tabStats: "Estadísticas",
    pricePositionMap: "Precio Actual vs Valor Justo",
    capitalLabel: "Capital Simulado (IDR)",
    estimatedLots: "Lotes Estimados",
    estimatedShares: "Total Acciones",
    allocatedCapital: "Capital Usado",
    potentialUpside: "Potencial Alcista",
    maxRisk: "Riesgo Máximo",
    openPrice: "Apertura",
    dayRange: "Rango Diario",
    week52Range: "Rango 52 Sem.",
  },
  paper: {
    ...EN_EXT.paper,
    cloudSynced: "Cloud RLS Activo",
    syncOfflineHint: "Guardado local — inicia sesión con Google para sincronizar",
    blotterPositions: "Posiciones",
    blotterQueue: "Cola Límite",
    blotterHistory: "Historial",
    blotterCurve: "Curva Equity",
    dockOrderTicket: "Ticket de Orden",
    dockOrderbook: "Libro y Cinta",
    orderModeMarket: "Mercado (Instante)",
    orderModeLimit: "Límite (Cola)",
    inputByNominal: "Monto (IDR)",
    inputByLot: "Cantidad Lotes",
    submitBuy: "Ejecutar Compra",
    submitSell: "Ejecutar Venta",
    actionSell: "Vender",
    cancelOrder: "Cancelar",
    maxBtn: "Máx",
    queueOpenBadge: "ABIERTA",
    tradeSideBuy: "COMPRA",
    tradeSideSell: "VENTA",
  },
  modals: {
    ...EN_EXT.modals,
    searchStockTitle: "Añadir Acción a Comparación",
    swapStockTitle: "Cambiar Acción",
    indicatorLibraryTitle: "Biblioteca de 88 Indicadores Técnicos",
    indicatorSettingsTitle: "Personalizar 30 Indicadores Fundamentales",
    priceAlertTitle: "Configurar Alerta de Precio",
    quickTradeTitle: "Orden Demo Rápida",
    tripleCheckTitle: "Auditoría Triple-Check 4 Canales",
  },
  report: {
    demoTitle: "EquiLens — Informe de Rendimiento Demo",
    compareTitle: "EquiLens — Ficha de Investigación Fundamental",
    generatedAt: "Impreso el",
    verifiedBadge: "Datos Verificados Multi-Fuente (IDX)",
    disclaimer: "Documento educativo y cuantitativo no transaccional.",
    positionsSection: "Posiciones Activas",
    historySection: "Historial de Operaciones",
    matrixSection: "Resumen Fundamental",
  },
};

const MS_EXT: ExtendedUiDict = {
  ...ID_EXT,
  common: {
    ...ID_EXT.common,
    loading: "Memuatkan data langsung...",
    retry: "Cuba Semula",
    save: "Simpan",
    cancel: "Batal",
    delete: "Padam",
    close: "Tutup",
    search: "Cari",
    reset: "Set Semula",
    all: "Semua",
    active: "Aktif",
    apply: "Guna",
    reconnect: "Sambung Semula",
    noData: "Tiada data",
    updated: "Dikemas kini",
    tools: "Alatan",
    openAnalysis: "Buka Analisis",
    themeLight: "Cerah",
    themeDark: "Gelap",
    themeSystem: "Sistem",
    loadingPulse: "Memuatkan nadi pasaran global & IDX...",
    moreTools: "Alatan",
    issuer: "Syarikat",
  },
  auth: {
    ...ID_EXT.auth,
    signInGoogle: "Log masuk dengan Google",
    signInShort: "Log Masuk",
    signOut: "Log Keluar",
    cloudSyncActive: "Segerak Awan Aktif",
    localMode: "Mod Pelayar Tempatan",
    demoCloudAccount: "Akaun Demo Awan",
    cloudBannerTitle: "Segerak Awan Akaun Demo",
    cloudBannerDesc: "Log masuk dengan Google supaya baki Rp 100J dan sejarah dagangan anda disimpan selamat di Supabase.",
    guestBadge: "Mod Tetamu",
    syncReady: "Disegerakkan ke Awan",
    popupTitle: "Log Masuk ke EquiLens",
    popupSubtitle: "Gunakan akaun Google anda untuk menyegerakkan portfolio & jurnal.",
    fallbackOAuth: "Atau teruskan melalui OAuth",
  },
  workbench: {
    fundamentalMatrix: "Matriks Asas (30)",
    marketNews: "Berita & Sentimen Langsung",
    orderbookFlow: "Buku Pesanan & Aliran",
    subtitle: "Ruang Kerja Kuantitatif",
  },
  inspector: {
    ...ID_EXT.inspector,
    tabOverview: "Ringkasan",
    tabPlan: "Pelan & Lot",
    tabStats: "Statistik",
  },
};

export const EXTENDED_UI_DICTS: Record<LocaleCode, ExtendedUiDict> = {
  id: ID_EXT,
  en: EN_EXT,
  zh: ZH_EXT,
  ja: JA_EXT,
  ko: KO_EXT,
  ar: AR_EXT,
  es: ES_EXT,
  ms: MS_EXT,
};

const SECTOR_TRANSLATIONS: Record<string, Partial<Record<LocaleCode, string>>> = {
  "Perbankan & Keuangan": {
    en: "Banking & Financials",
    zh: "银行与金融",
    ja: "銀行・金融",
    ko: "은행 및 금융",
    ar: "البنوك والمالية",
    es: "Banca y Finanzas",
    ms: "Perbankan & Kewangan",
  },
  "Energi & Tambang": {
    en: "Energy & Mining",
    zh: "能源与矿业",
    ja: "エネルギー・鉱業",
    ko: "에너지 및 광업",
    ar: "الطاقة والتعدين",
    es: "Energía y Minería",
    ms: "Tenaga & Perlombongan",
  },
  "Consumer Non-Cyclicals": {
    en: "Consumer Staples",
    zh: "必需消费品",
    ja: "生活必需品",
    ko: "필수소비재",
    ar: "السلع الاستهلاكية الأساسية",
    es: "Consumo Básico",
    ms: "Pengguna Bukan Kitaran",
  },
  "Consumer Cyclicals": {
    en: "Consumer Discretionary",
    zh: "可选消费品",
    ja: "一般消費財",
    ko: "임의소비재",
    ar: "السلع الكمالية",
    es: "Consumo Discrecional",
    ms: "Pengguna Kitaran",
  },
  Infrastruktur: {
    en: "Infrastructure",
    zh: "基础设施",
    ja: "インフラ",
    ko: "인프라",
    ar: "البنية التحتية",
    es: "Infraestructura",
    ms: "Infrastruktur",
  },
  Perindustrian: {
    en: "Industrials",
    zh: "工业",
    ja: "資本財・工業",
    ko: "산업재",
    ar: "الصناعات",
    es: "Industriales",
    ms: "Perindustrian",
  },
  "Barang Baku": {
    en: "Basic Materials",
    zh: "原材料",
    ja: "素材",
    ko: "소재",
    ar: "المواد الأساسية",
    es: "Materiales Básicos",
    ms: "Bahan Asas",
  },
  Kesehatan: {
    en: "Healthcare",
    zh: "医疗健康",
    ja: "ヘルスケア",
    ko: "헬스케어",
    ar: "الرعاية الصحية",
    es: "Salud",
    ms: "Kesihatan",
  },
  "Properti & Real Estat": {
    en: "Property & Real Estate",
    zh: "房地产",
    ja: "不動産",
    ko: "부동산",
    ar: "العقارات",
    es: "Inmobiliaria",
    ms: "Hartanah",
  },
  Teknologi: {
    en: "Technology",
    zh: "科技",
    ja: "テクノロジー",
    ko: "기술",
    ar: "التكنولوجيا",
    es: "Tecnología",
    ms: "Teknologi",
  },
  "Mode Lintas Sektor": {
    en: "Cross-Sector Mode",
    zh: "跨板块模式",
    ja: "クロスセクター",
    ko: "교차 섹터 모드",
    ar: "وضع متعدد القطاعات",
    es: "Modo Intersectorial",
    ms: "Mod Rentas Sektor",
  },
};

export function localizeSectorName(sector: string, locale: LocaleCode): string {
  if (locale === "id") return sector;
  return SECTOR_TRANSLATIONS[sector]?.[locale] ?? SECTOR_TRANSLATIONS[sector]?.en ?? sector;
}
