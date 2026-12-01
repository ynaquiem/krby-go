'use client';

import React from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Lightbulb,
  Pencil,
  RotateCcw,
  Target,
} from 'lucide-react';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export type ChallengeStatus = 'idle' | 'in-progress' | 'success' | 'error';

export interface ChallengeStatusBannerProps {
  status: ChallengeStatus;
  challengeTitle: string;
  objective: string;
  movesCount?: number;
  optimalMoves?: number;
  feedbackMessage?: string;
  /** UI plan: shows "Playing as <name>" with an Edit name button when provided. */
  playerName?: string;
  onEditName?: () => void;
  onHint?: () => void;
  onResetChallenge?: () => void;
  onViewProof?: () => void;
}

const STATUS_STYLES: Record<
  ChallengeStatus,
  {
    label: string;
    badge: BadgeVariant;
    stripClass: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  }
> = {
  idle: { label: 'Ready', badge: 'sky', stripClass: 'bg-accent-sky', icon: Target },
  'in-progress': { label: 'In Progress', badge: 'yellow', stripClass: 'bg-accent-yellow', icon: Target },
  success: { label: 'Solved', badge: 'lime', stripClass: 'bg-accent-lime', icon: CheckCircle2 },
  error: { label: 'Check Constraint', badge: 'coral', stripClass: 'bg-accent-coral', icon: AlertTriangle },
};

export function ChallengeStatusBanner({
  status,
  challengeTitle,
  objective,
  movesCount,
  optimalMoves,
  feedbackMessage,
  playerName,
  onEditName,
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
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={current.badge}
              icon={<StatusIcon className="h-3.5 w-3.5" aria-hidden={true} />}
            >
              {current.label}
            </Badge>

            <h2 className="font-subheading text-base font-semibold text-primary md:text-lg">
              {challengeTitle}
            </h2>

            {typeof movesCount === 'number' && (
              <Badge variant="muted" className="font-mono">
                Moves: {movesCount}
                {typeof optimalMoves === 'number' ? ` / Optimal: ${optimalMoves}` : ''}
              </Badge>
            )}
          </div>

          <p className="font-sans text-sm text-secondary">{objective}</p>

          {playerName && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium">
                Playing as <span className="font-subheading font-semibold">{playerName}</span>
              </span>
              {onEditName && (
                <Button
                  size="sm"
                  variant="surface"
                  onClick={onEditName}
                  leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Edit name
                </Button>
              )}
            </div>
          )}

          {feedbackMessage && (
            <p className="rounded-xl border-2 border-ink bg-surface-muted px-3 py-2 font-mono text-xs font-semibold text-primary">
              {feedbackMessage}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onHint && (
            <Button
              size="sm"
              variant="yellow"
              onClick={onHint}
              leftIcon={<Lightbulb className="h-4 w-4" aria-hidden="true" />}
            >
              Hint
            </Button>
          )}
          {onViewProof && (
            <Button
              size="sm"
              variant="primary" className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
              onClick={onViewProof}
              leftIcon={<Award className="h-4 w-4" aria-hidden="true" />}
            >
              View Proof
            </Button>
          )}
          {onResetChallenge && (
            <Button
              size="sm"
              variant="surface"
              onClick={onResetChallenge}
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Reset
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}