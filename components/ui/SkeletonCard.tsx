import React from 'react';

export type SkeletonVariant = 'card' | 'row' | 'chart' | 'podium';

export interface SkeletonCardProps {
  variant?: SkeletonVariant;
  className?: string;
}

export function SkeletonCard({ variant = 'card', className = '' }: SkeletonCardProps) {
  if (variant === 'chart') {
    return (
      <div
        aria-busy="true"
        className={`rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md md:p-5 ${className}`}
      >
        <span className="sr-only">Loading content</span>
        <div aria-hidden="true" className="space-y-4 animate-pulse">
          <div className="space-y-2">
            <div className="h-5 w-52 rounded-lg bg-surface-muted" />
            <div className="h-3.5 w-80 max-w-full rounded-lg bg-surface-muted" />
          </div>
          <div className="flex h-[300px] items-end gap-4 rounded-xl border-2 border-ink/20 bg-surface-muted/50 p-6 sm:h-[340px]">
            <div className="h-3/4 flex-1 rounded-t-lg bg-surface-muted" />
            <div className="h-1/2 flex-1 rounded-t-lg bg-surface-muted" />
            <div className="h-5/6 flex-1 rounded-t-lg bg-surface-muted" />
            <div className="h-2/5 flex-1 rounded-t-lg bg-surface-muted" />
            <div className="h-full flex-1 rounded-t-lg bg-surface-muted" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'podium') {
    return (
      <div
        aria-busy="true"
        className={`overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-brutal-md ${className}`}
      >
        <span className="sr-only">Loading content</span>
        <div aria-hidden="true" className="animate-pulse">
          <div className="h-10 border-b-2 border-ink bg-surface-muted" />
          <div className="space-y-3 p-4">
            <div className="h-5 w-36 rounded-lg bg-surface-muted" />
            <div className="h-3.5 w-44 rounded-lg bg-surface-muted" />
            <div className="flex items-center justify-between pt-1">
              <div className="h-6 w-24 rounded-full bg-surface-muted" />
              <div className="h-4 w-12 rounded-lg bg-surface-muted" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'row') {
    return (
      <div
        aria-busy="true"
        className={`flex items-center justify-between gap-4 rounded-xl border-2 border-ink/25 bg-surface px-4 py-3 ${className}`}
      >
        <span className="sr-only">Loading content</span>
        <div aria-hidden="true" className="flex w-full animate-pulse items-center gap-4">
          <div className="h-4 w-10 rounded bg-surface-muted" />
          <div className="h-4 w-32 rounded bg-surface-muted" />
          <div className="h-4 flex-1 rounded bg-surface-muted" />
          <div className="h-6 w-16 rounded-full bg-surface-muted" />
          <div className="h-4 w-14 rounded bg-surface-muted" />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-busy="true"
      className={`rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md ${className}`}
    >
      <span className="sr-only">Loading content</span>
      <div aria-hidden="true" className="animate-pulse space-y-3">
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-28 rounded bg-surface-muted" />
          <div className="h-5 w-5 rounded-full bg-surface-muted" />
        </div>
        <div className="h-8 w-24 rounded-lg bg-surface-muted" />
      </div>
    </div>
  );
}