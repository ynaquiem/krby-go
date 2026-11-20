'use client';

import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Lightbulb,
  RotateCcw,
  Target,
} from 'lucide-react';

export type ChallengeStatus = 'idle' | 'in-progress' | 'success' | 'error';

export interface ChallengeStatusBannerProps {
  status: ChallengeStatus;
  challengeTitle: string;
  objective: string;
  movesCount?: number;
  optimalMoves?: number;
  feedbackMessage?: string;
  onHint?: () => void;
  onResetChallenge?: () => void;
  onViewProof?: () => void;
}

const STATUS_STYLES: Record<
  ChallengeStatus,
  {
    label: string;
    badgeClass: string;
    stripClass: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  idle: {
    label: 'Ready',
    badgeClass: 'bg-accent-sky text-on-accent',
    stripClass: 'bg-accent-sky',
    icon: Target,
  },
  'in-progress': {
    label: 'In Progress',
    badgeClass: 'bg-accent-yellow text-on-accent',
    stripClass: 'bg-accent-yellow',
    icon: Target,
  },
  success: {
    label: 'Solved',
    badgeClass: 'bg-accent-lime text-on-accent',
    stripClass: 'bg-accent-lime',
    icon: CheckCircle2,
  },
  error: {
    label: 'Check Constraint',
    badgeClass: 'bg-accent-coral text-on-accent',
    stripClass: 'bg-accent-coral',
    icon: AlertTriangle,
  },
};

export function ChallengeStatusBanner({
  status,
  challengeTitle,
  objective,
  movesCount,
  optimalMoves,
  feedbackMessage,
  onHint,
  onResetChallenge,
  onViewProof,
}: ChallengeStatusBannerProps) {
  const current = STATUS_STYLES[status];
  const StatusIcon = current.icon;

  return (
    <section
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-2xl border-2 border-ink bg-surface text-primary shadow-brutal-md"
    >
      <div className={`h-2 w-full border-b-2 border-ink ${current.stripClass}`} aria-hidden="true" />
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-ink px-2.5 py-0.5 font-mono text-xs font-bold uppercase shadow-brutal-sm ${current.badgeClass}`}
            >
              <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
              <span>{current.label}</span>
            </span>

            <h2 className="font-display text-base font-bold text-primary md:text-lg">
              {challengeTitle}
            </h2>

            {typeof movesCount === 'number' && (
              <span className="rounded-lg border-2 border-ink bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                Moves: {movesCount}
                {typeof optimalMoves === 'number' ? ` / Optimal: ${optimalMoves}` : ''}
              </span>
            )}
          </div>

          <p className="font-sans text-sm text-secondary">{objective}</p>

          {feedbackMessage && (
            <p className="rounded-xl border-2 border-ink bg-surface-muted px-3 py-2 font-mono text-xs font-semibold text-primary">
              {feedbackMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onHint && (
            <button
              type="button"
              onClick={onHint}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-ink bg-accent-yellow px-3.5 py-2 font-sans text-sm font-semibold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Hint</span>
            </button>
          )}

          {onViewProof && (
            <button
              type="button"
              onClick={onViewProof}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-ink bg-accent-lime px-3.5 py-2 font-sans text-sm font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <Award className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>View Proof</span>
            </button>
          )}

          {onResetChallenge && (
            <button
              type="button"
              onClick={onResetChallenge}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-ink bg-surface px-3.5 py-2 font-sans text-sm font-semibold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}