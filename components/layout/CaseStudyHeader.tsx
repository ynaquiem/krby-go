'use client';

import React, { useId } from 'react';
import { motion } from 'motion/react';
import { BookOpen, Compass, Keyboard, Target } from 'lucide-react';

export type CaseStudyMode = 'explore' | 'challenge' | 'theory';

export interface CaseStudyHeaderProps {
  title: string;
  subtitle?: string;
  badge?: string;
  mode: CaseStudyMode;
  onModeChange: (mode: CaseStudyMode) => void;
  onOpenShortcuts?: () => void;
  rightSlot?: React.ReactNode;
}

const MODE_OPTIONS: {
  id: CaseStudyMode;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}[] = [
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'challenge', label: 'Guided Challenge', icon: Target },
  { id: 'theory', label: 'Theory', icon: BookOpen },
];

export function CaseStudyHeader({
  title,
  subtitle,
  badge,
  mode,
  onModeChange,
  onOpenShortcuts,
  rightSlot,
}: CaseStudyHeaderProps) {
  const pillId = useId();

  return (
    <header className="rounded-2xl border-[3px] border-ink bg-surface p-4 text-primary shadow-brutal-md md:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1">
          {badge && (
            <span className="inline-block rounded-lg border-2 border-ink bg-accent-lavender px-2.5 py-0.5 font-mono text-xs font-bold tracking-wider text-on-accent uppercase shadow-brutal-sm">
              {badge}
            </span>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-primary md:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="font-sans text-sm text-secondary md:text-base">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="Case study mode"
            className="inline-flex flex-wrap gap-1.5 rounded-xl border-2 border-ink bg-surface-muted p-1.5"
          >
            {MODE_OPTIONS.map(({ id, label, icon: Icon }) => {
              const isActive = mode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onModeChange(id)}
                  className={`relative flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 py-2 font-sans text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                    isActive ? 'text-on-accent' : 'text-primary hover:bg-surface/70'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`mode-pill-${pillId}`}
                      transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-lg border-2 border-ink bg-accent-lime shadow-brutal-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden={true} />
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              aria-label="Open keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-xl border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <Keyboard className="h-4 w-4 shrink-0" aria-hidden={true} />
              <span className="hidden sm:inline">Shortcuts</span>
            </button>
          )}

          {rightSlot}
        </div>
      </div>
    </header>
  );
}