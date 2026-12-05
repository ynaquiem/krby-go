'use client';

import React, { useId } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft, BookOpen, Compass, Keyboard, Target } from 'lucide-react';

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
  { id: 'explore', label: 'Visualizer', icon: Compass },
  { id: 'challenge', label: 'Challenge', icon: Target },
  { id: 'theory', label: 'Theory & Proof', icon: BookOpen },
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
    <header className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-subheading text-xs font-bold text-primary transition hover:text-accent-indigo focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenShortcuts && (
            <button
              type="button"
              onClick={onOpenShortcuts}
              aria-label="Open keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border-2 border-ink bg-surface px-3.5 py-1.5 font-subheading text-xs font-semibold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <Keyboard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Shortcuts</span>
            </button>
          )}
          {rightSlot}
        </div>
      </div>

      {/* Eyebrow, Title & Description */}
      <div className="space-y-1">
        {badge && (
          <span className="block font-mono text-[10px] font-bold tracking-[1.7px] text-accent-indigo uppercase">
            {badge}
          </span>
        )}
        <h1 className="font-display text-3xl font-bold tracking-tight text-primary md:text-4xl">
          {title}
        </h1>
        {subtitle && (
          <p className="max-w-2xl font-sans text-xs leading-relaxed text-secondary md:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {/* 3-Tab Mode Pill Bar */}
      <div
        role="tablist"
        aria-label="Case study mode"
        className="flex w-full gap-1.5 rounded-full border-2 border-ink bg-surface-muted p-1"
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
              className={`relative flex min-h-[38px] flex-1 items-center justify-center gap-2 rounded-full px-3 py-1.5 font-subheading text-xs font-semibold text-primary transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                isActive ? '' : 'hover:bg-surface/60'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId={`mode-pill-${pillId}`}
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-full border-[1.5px] border-ink bg-surface shadow-brutal-sm"
                />
              )}
              <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden={true} />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
