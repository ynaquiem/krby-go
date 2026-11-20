"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

interface ThemeToggleProps {
  collapsed?: boolean;
}

const emptySubscribe = () => () => {};

export function ThemeToggle({ collapsed = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const baseClasses =
    "flex min-h-[44px] min-w-[44px] w-full items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface px-3 py-2 text-sm font-semibold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo";

  if (!mounted) {
    return (
      <button type="button" aria-label="Toggle color theme" className={baseClasses}>
        <span className="h-4 w-4" aria-hidden="true" />
        {!collapsed && <span>Theme</span>}
      </button>
    );
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={baseClasses}
    >
      {isDark ? (
        <Sun className="h-4 w-4 shrink-0 text-accent-yellow" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      )}
      {!collapsed && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
    </button>
  );
}