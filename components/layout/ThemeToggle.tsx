"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export interface ThemeToggleProps {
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

  const layoutClasses = collapsed
    ? "justify-center px-2"
    : "justify-start gap-2.5 px-3.5";

  const baseClasses = `flex min-h-[44px] min-w-[44px] w-full items-center rounded-full border-2 border-ink bg-surface py-2 font-subheading text-xs font-semibold leading-4 text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${layoutClasses}`;

  if (!mounted) {
    return (
      <button type="button" aria-label="Toggle color theme" className={baseClasses}>
        <span className="h-4 w-4 shrink-0" aria-hidden="true" />
        {!collapsed && (
          <>
            <span className="truncate">Theme</span>
            <span
              aria-hidden="true"
              className="ml-auto h-2.5 w-2.5 shrink-0 rounded-sm border border-ink bg-accent-lavender"
            />
          </>
        )}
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
        <Sun className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      )}
      {!collapsed && (
        <>
          <span className="truncate">{isDark ? "Light mode" : "Dark mode"}</span>
          <span
            aria-hidden="true"
            className="ml-auto h-2.5 w-2.5 shrink-0 rounded-sm border border-ink bg-accent-lavender"
          />
        </>
      )}
    </button>
  );
}