"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Bookmark,
  Compass,
  NotebookPen,
  Wallet,
} from "lucide-react";
import { useT } from "@/lib/i18n";
import { useWorkspaceStore, type NavTab } from "@/store/useWorkspaceStore";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const { t } = useT();
  const { activeTab, setActiveTab } = useWorkspaceStore();

  const tabs: {
    id: NavTab;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "komparasi", label: t.nav.komparasi, Icon: ArrowLeftRight },
    { id: "screener", label: t.nav.screener, Icon: Compass },
    { id: "demo", label: t.nav.demo, Icon: Wallet },
    { id: "watchlist", label: t.nav.watchlist, Icon: Bookmark },
    { id: "keuangan", label: t.nav.keuangan, Icon: BarChart3 },
    { id: "jurnal", label: t.nav.jurnal, Icon: NotebookPen },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-surface/95 backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid h-[60px] max-w-lg grid-cols-6 items-center px-1 pb-[env(safe-area-inset-bottom,0px)]">
        {tabs.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-lg px-0.5 transition-colors",
                isActive ? "text-ink" : "text-ink-muted hover:text-ink-secondary"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "stroke-[2.25]" : "stroke-[1.75]"
                )}
              />
              <span
                className={cn(
                  "max-w-full truncate text-[10px] leading-none",
                  isActive ? "font-semibold" : "font-medium"
                )}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
