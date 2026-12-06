'use client';

import React, { useId } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';

export type CaseStudyMode = 'explore' | 'challenge' | 'theory';

export interface CaseStudyHeaderProps {
  title: string;
  subtitle?: string;
  /** Uppercase category label above the title, e.g. "STACKS LAB" or "RECURSION LAB". */
  category?: string;
  badge?: string;
  timeComplexity?: string;
  spaceComplexity?: string;
  mode: CaseStudyMode;
  onModeChange: (mode: CaseStudyMode) => void;
  onOpenShortcuts?: () => void;
  rightSlot?: React.ReactNode;
}

const MODE_OPTIONS: { id: CaseStudyMode; label: string }[] = [
  { id: 'explore', label: 'Visualizer' },
  { id: 'challenge', label: 'Challenge' },
  { id: 'theory', label: 'Theory & Proof' },
];

export function CaseStudyHeader({
  title,
  subtitle,
  category,
  badge,
  timeComplexity,
  spaceComplexity,
  mode,
  onModeChange,
  rightSlot,
}: CaseStudyHeaderProps) {
  const pillId = useId();
  const eyebrow = category ?? badge;

  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-secondary transition hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </Link>
        {rightSlot}
      </div>

      <div className="space-y-1">
        {eyebrow && (
          <p className="font-mono text-[11px] font-extrabold tracking-widest text-accent-indigo uppercase">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary md:text-4xl">
          {title}
        </h1>
        {subtitle && (
          <p className="font-sans text-sm text-secondary">{subtitle}</p>
        )}
      </div>

      {(timeComplexity || spaceComplexity) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-full border-2 border-ink bg-surface-muted px-4 py-2">
          <span className="font-mono text-[11px] font-bold tracking-wider text-secondary uppercase">
            COMPLEXITY
          </span>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-primary">
            {timeComplexity && (
              <span className="rounded-full border-[1.5px] border-ink bg-surface px-3 py-0.5">
                <span className="font-normal text-secondary">Time </span>
                {timeComplexity}
              </span>
            )}
            {spaceComplexity && (
              <span className="rounded-full border-[1.5px] border-ink bg-surface px-3 py-0.5">
                <span className="font-normal text-secondary">Aux Space </span>
                {spaceComplexity}
              </span>
            )}
          </div>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Case study mode"
        className="grid w-full grid-cols-3 gap-1.5 rounded-full border-2 border-ink bg-surface-muted p-1"
      >
        {MODE_OPTIONS.map(({ id, label }) => {
          const isActive = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onModeChange(id)}
              className="relative flex min-h-[40px] items-center justify-center rounded-full px-3 py-1.5 font-subheading text-xs font-bold text-primary transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo sm:text-sm"
            >
              {isActive && (
                <motion.span
                  layoutId={`mode-pill-${pillId}`}
                  transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-full border-2 border-ink bg-surface shadow-brutal-sm"
                />
              )}
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
}
