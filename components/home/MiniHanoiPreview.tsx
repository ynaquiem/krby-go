'use client';

import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { LabIllustration } from '@/components/ui/LabIllustration';

export interface MiniHanoiPreviewProps {
  className?: string;
}

export function MiniHanoiPreview({ className = '' }: MiniHanoiPreviewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const advanceDemo = () => {
    setStepIndex((prev) => (prev >= 3 ? 0 : prev + 1));
  };

  useEffect(() => {
    if (!isPlaying) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev >= 3 ? 0 : prev + 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  return (
    <div
      className={`overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-canvas shadow-brutal-lg md:rotate-1 ${className}`}
    >
      {/* Window Top Chrome */}
      <header className="flex h-10 items-center gap-2.5 border-b-2 border-ink bg-surface-muted px-3.5">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-coral" />
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-yellow" />
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-mint" />
        </span>
        <strong className="font-mono text-xs font-bold text-primary">
          hanoi.demo
        </strong>
        <code className="ml-auto font-mono text-xs font-bold text-secondary">
          STEP {stepIndex} / 3
        </code>
      </header>

      {/* Lavender Illustration Stage */}
      <div className="flex h-60 items-center justify-center bg-accent-lavender p-3 sm:h-64">
        <LabIllustration kind="hanoi" className="h-full w-full max-w-[330px]" />
      </div>

      {/* Bottom Transport Controls */}
      <footer className="flex min-h-[56px] items-center justify-center gap-2.5 border-t-2 border-ink bg-surface px-3 py-2.5">
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-2 border-ink bg-accent-lime px-4 font-subheading text-xs font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          onClick={advanceDemo}
          className="inline-flex min-h-[38px] items-center rounded-full border-2 border-ink bg-surface px-4 font-subheading text-xs font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          Step
        </button>

        <button
          type="button"
          onClick={() => {
            setIsPlaying(false);
            setStepIndex(0);
          }}
          className="inline-flex min-h-[38px] items-center rounded-full border-2 border-ink bg-surface px-4 font-subheading text-xs font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          Replay
        </button>
      </footer>
    </div>
  );
}

export default MiniHanoiPreview;