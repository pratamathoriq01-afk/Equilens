"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useT } from "@/lib/i18n";

const emptySubscribe = () => () => {};

type ThemeChoice = "dark" | "light" | "system";

export function ThemeSwitcher() {
  const { ui } = useT();
  const { theme, setTheme } = useTheme();
  const isMounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const currentTheme: ThemeChoice =
    isMounted && (theme === "light" || theme === "dark" || theme === "system")
      ? theme
      : "dark";

  const cycleTheme = () => {
    const order: ThemeChoice[] = ["dark", "light", "system"];
    const nextIndex = (order.indexOf(currentTheme) + 1) % order.length;
    setTheme(order[nextIndex]);
  };

  const label =
    currentTheme === "dark"
      ? ui.common.themeDark
      : currentTheme === "light"
        ? ui.common.themeLight
        : ui.common.themeSystem;

  const ActiveIcon =
    currentTheme === "dark" ? Moon : currentTheme === "light" ? Sun : Monitor;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={label}
      title={`${label} (Dark / Light / System)`}
      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border-subtle bg-canvas/60 text-ink-secondary transition-colors hover:border-border-strong hover:text-ink"
    >
      <ActiveIcon className="h-3.5 w-3.5" />
    </button>
  );
}
