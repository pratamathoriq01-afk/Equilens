"use client";

import * as React from "react";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  Menu,
  Printer,
  Search,
} from "lucide-react";
import { AuthButton } from "@/components/auth/AuthButton";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/layout/ThemeSwitcher";
import { exportComparisonMatrixExcel } from "@/lib/exportUtils";
import { evaluateLiveComparisonMatrix } from "@/lib/fundamentalEngine";
import { useT } from "@/lib/i18n";
import { useStockStore } from "@/store/useStockStore";
import { useMarketDataStore } from "@/store/useMarketDataStore";
import { useWorkspaceStore, type NavTab } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export function TopHeader() {
  const { t, ui } = useT();
  const activeTab = useWorkspaceStore((s) => s.activeTab);
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab);
  const toggleDrawer = useWorkspaceStore((s) => s.toggleDrawer);
  const isDrawerOpen = useWorkspaceStore((s) => s.isDrawerOpen);
  const openAddStockModal = useWorkspaceStore((s) => s.openAddStockModal);

  const backendOnline = useMarketDataStore((s) => s.backendOnline);
  const compareRefreshing = useMarketDataStore((s) => s.compareRefreshing);
  const loadCompare = useMarketDataStore((s) => s.loadCompare);
  const loadSourcesHealth = useMarketDataStore((s) => s.loadSourcesHealth);

  const [isExportOpen, setIsExportOpen] = React.useState(false);
  const exportMenuRef = React.useRef<HTMLDivElement | null>(null);

  const navItems: { id: NavTab; label: string }[] = [
    { id: "komparasi", label: t.nav.komparasi },
    { id: "screener", label: t.nav.screener },
    { id: "demo", label: t.nav.demo },
    { id: "watchlist", label: t.nav.watchlist },
    { id: "keuangan", label: t.nav.keuangan },
    { id: "jurnal", label: t.nav.jurnal },
  ];

  React.useEffect(() => {
    if (!isExportOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setIsExportOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsExportOpen(false);
    };
    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isExportOpen]);

  const handleExportExcel = () => {
    const { activeTickers, hiddenMetricIds } = useStockStore.getState();
    const { compareData } = useMarketDataStore.getState();
    const matrix = evaluateLiveComparisonMatrix(
      compareData,
      activeTickers,
      hiddenMetricIds
    );
    exportComparisonMatrixExcel(matrix, activeTickers);
    setIsExportOpen(false);
  };

  const handlePrintPdf = () => {
    setIsExportOpen(false);
    window.setTimeout(() => window.print(), 120);
  };

  const handleStatusRefresh = () => {
    const { activeTickers } = useStockStore.getState();
    void loadSourcesHealth();
    void loadCompare(activeTickers, true);
  };

  const statusTooltip =
    backendOnline === false
      ? t.header.liveOffline
      : backendOnline === true
        ? t.header.liveOnline
        : t.header.connecting;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-surface/85 backdrop-blur-xl transition-colors print:hidden">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-7">
        {/* Left: Drawer Trigger + Institutional Brand + Restrained Nav Tabs */}
        <div className="flex min-w-0 items-center gap-3 md:gap-5">
          <button
            type="button"
            onClick={toggleDrawer}
            aria-label="Open menu"
            aria-expanded={isDrawerOpen}
            aria-controls="equilens-drawer"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
          >
            <Menu className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("komparasi")}
            className="rounded-md py-1"
          >
            <BrandLogo />
          </button>

          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-border-subtle lg:inline-block"
          />

          <nav
            aria-label="Primary navigation"
            className="hidden h-14 items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex h-full items-center px-3 text-[13px] tracking-[-0.01em] transition-colors whitespace-nowrap",
                    isActive
                      ? "font-semibold text-ink"
                      : "font-medium text-ink-muted hover:text-ink"
                  )}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute right-2.5 bottom-0 left-2.5 h-[2px] rounded-full bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Sleek Command Search + Quiet Live Dot + Compact Utilities + Auth */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={openAddStockModal}
            aria-label={t.header.searchPlaceholder}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-elevated/60 text-ink-secondary transition-colors hover:border-border-strong hover:text-ink xl:hidden"
          >
            <Search className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={openAddStockModal}
            aria-label={t.header.searchPlaceholder}
            className="hidden h-8 w-52 items-center justify-between rounded-lg border border-border-subtle bg-canvas/80 px-2.5 text-xs text-ink-muted transition-colors hover:border-border-strong hover:text-ink xl:inline-flex"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0 opacity-75" />
              <span className="truncate">{t.header.searchPlaceholder}</span>
            </span>
            <kbd className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted">
              ⌘K
            </kbd>
          </button>

          {/* Whisper-Quiet Live Status Indicator */}
          <button
            type="button"
            onClick={handleStatusRefresh}
            title={statusTooltip}
            aria-label={statusTooltip}
            className="hidden h-8 items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas/60 px-2 text-[11px] font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink md:inline-flex"
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 rounded-full",
                backendOnline === false
                  ? "bg-negative"
                  : backendOnline === true
                    ? cn("bg-positive", compareRefreshing && "animate-ping")
                    : "animate-pulse bg-caution"
              )}
            />
            <span className="hidden font-mono text-[10px] uppercase tracking-wider 2xl:inline">
              {backendOnline === false ? "OFF" : ui.common.liveData}
            </span>
          </button>

          <LanguageSwitcher compact />
          <ThemeSwitcher />

          {/* Compact Export Menu */}
          <div ref={exportMenuRef} className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setIsExportOpen((prev) => !prev)}
              aria-expanded={isExportOpen}
              aria-haspopup="menu"
              title={t.header.exportBtn}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-subtle bg-canvas/60 px-2 text-xs font-medium text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
            >
              <Download className="h-3.5 w-3.5" />
              <ChevronDown
                className={cn(
                  "h-3 w-3 opacity-70 transition-transform",
                  isExportOpen && "rotate-180"
                )}
              />
            </button>

            {isExportOpen && (
              <div
                role="menu"
                className="luxury-panel absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl p-1.5"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportExcel}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <FileSpreadsheet className="h-4 w-4 text-positive" />
                  <div>
                    <span className="block font-semibold">
                      {ui.common.exportExcel}
                    </span>
                    <span className="block text-[10px] text-ink-muted">
                      {t.header.exportCsvSub}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handlePrintPdf}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-ink transition-colors hover:bg-elevated"
                >
                  <Printer className="h-4 w-4 text-info" />
                  <div>
                    <span className="block font-semibold">
                      {ui.common.printPdf}
                    </span>
                    <span className="block text-[10px] text-ink-muted">
                      {t.header.printPdfSub}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <AuthButton />
        </div>
      </div>
    </header>
  );
}
