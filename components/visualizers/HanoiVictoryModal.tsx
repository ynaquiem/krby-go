'use client';

/**
 * HanoiVictoryModal: shown when the player solves the puzzle.
 *
 * - Compares the player's move count with the optimal 2^n - 1.
 * - Asks before publishing. The page owns the network call; this modal only calls
 *   `onSubmitScore()` (no name argument) and shows the result the page passes back.
 * - Shows "Submitting as <name>" with a Change button. There is no free-text input.
 */

import Link from 'next/link';
import { Check, Trophy } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { BadgeVariant } from '@/components/ui/Badge';
import type { ScoreSubmissionResult } from '@/core/types/dsa.types';

export interface HanoiVictoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  diskCount: number;
  movesUsed: number;
  durationSeconds: number;
  playerName: string;
  /** Opens the nickname modal. */
  onChangeName: () => void;
  /** Publishes the score. The page decides how, and calls `ensurePlayerName()` first. */
  onSubmitScore: () => void | Promise<void>;
  isSubmitting?: boolean;
  /** Set by the page once the score has been published (or queued offline). */
  submission?: ScoreSubmissionResult | null;
  /** Optional grader message, e.g. "Challenge cleared (+100 XP)". */
  challengeFeedback?: string | null;
  onPlayAgain: () => void;
  /** Leave undefined at the maximum disk count to hide the button. */
  onNextLevel?: () => void;
}

export interface VictorySummary {
  optimalMoves: number;
  extraMoves: number;
  /** 0 to 100. 100 means the optimal solution. */
  efficiencyPct: number;
  isOptimal: boolean;
  rating: { label: string; variant: BadgeVariant };
}

/** Optimal Towers of Hanoi move count for n disks. */
export function getOptimalMoves(diskCount: number): number {
  return 2 ** diskCount - 1;
}

export function getVictorySummary(diskCount: number, movesUsed: number): VictorySummary {
  const optimalMoves = getOptimalMoves(diskCount);
  const moves = Math.max(movesUsed, 1);
  const extraMoves = Math.max(0, moves - optimalMoves);
  const efficiencyPct = Math.min(100, Math.round((optimalMoves / moves) * 100));
  const isOptimal = moves <= optimalMoves;
  const rating = isOptimal
    ? { label: 'Perfect run', variant: 'lime' as const }
    : efficiencyPct >= 75
      ? { label: 'Great run', variant: 'mint' as const }
      : { label: 'Solved', variant: 'yellow' as const };
  return { optimalMoves, extraMoves, efficiencyPct, isOptimal, rating };
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

function submissionMessage(result: ScoreSubmissionResult): string {
  if (result.queuedOffline) return 'Saved on this device. It will sync when you are back online.';
  if (result.status === 'improved') return 'New personal best! Your score is on the leaderboard.';
  if (result.status === 'kept_best') return 'Your earlier score is still better, so it was kept.';
  return 'Score published to the leaderboard.';
}

export function HanoiVictoryModal({
  isOpen,
  onClose,
  diskCount,
  movesUsed,
  durationSeconds,
  playerName,
  onChangeName,
  onSubmitScore,
  isSubmitting = false,
  submission = null,
  challengeFeedback = null,
  onPlayAgain,
  onNextLevel,
}: HanoiVictoryModalProps) {
  const { optimalMoves, extraMoves, efficiencyPct, isOptimal, rating } = getVictorySummary(
    diskCount,
    movesUsed
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Puzzle Solved!">
      <div className="space-y-5">
        <p className="font-sans text-sm font-medium text-secondary">
          {diskCount} disks moved from Peg A to Peg C
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={rating.variant} icon={<Trophy size={14} aria-hidden="true" />}>
            {rating.label}
          </Badge>
          <p className="font-sans text-sm text-secondary">
            {isOptimal
              ? 'You matched the minimum possible number of moves.'
              : `${extraMoves} more ${extraMoves === 1 ? 'move' : 'moves'} than the minimum.`}
          </p>
        </div>

        {challengeFeedback && (
          <p className="rounded-xl border-2 border-ink bg-surface-muted p-3 font-sans text-sm font-bold text-primary">
            {challengeFeedback}
          </p>
        )}

        <section aria-label="Move count compared with optimal" className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border-2 border-ink bg-surface p-3 shadow-brutal-sm">
              <div className="font-mono text-xs text-secondary">Your moves</div>
              <div className="font-display text-2xl font-extrabold text-primary">{movesUsed}</div>
            </div>
            <div
              className="rounded-xl border-2 border-ink p-3 shadow-brutal-sm"
              style={{ background: 'var(--state-optimal)' }}
            >
              <div className="font-mono text-xs text-on-accent">Optimal (2ⁿ − 1)</div>
              <div className="font-display text-2xl font-extrabold text-on-accent">
                {optimalMoves}
              </div>
            </div>
            <div className="rounded-xl border-2 border-ink bg-surface p-3 shadow-brutal-sm">
              <div className="font-mono text-xs text-secondary">Time</div>
              <div className="font-display text-2xl font-extrabold text-primary">
                {formatDuration(durationSeconds)}
              </div>
            </div>
          </div>

          <p className="font-mono text-xs text-secondary">
            2<sup>{diskCount}</sup> − 1 = {optimalMoves} moves for {diskCount} disks
          </p>

          <div>
            <div className="mb-1 flex items-center justify-between font-mono text-xs font-bold text-primary">
              <span>Efficiency</span>
              <span>{efficiencyPct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Efficiency compared with the optimal solution"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={efficiencyPct}
              className="h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-muted"
            >
              <div
                className="h-full border-r-2 border-ink"
                style={{
                  width: `${efficiencyPct}%`,
                  background: isOptimal ? 'var(--state-optimal)' : 'var(--state-active)',
                }}
              />
            </div>
          </div>
        </section>

        <section
          aria-label="Score submission"
          className="space-y-3 rounded-xl border-2 border-ink bg-surface-muted p-4"
        >
          {submission ? (
            <p
              role="status"
              className="flex items-start gap-2 font-sans text-sm font-bold text-primary"
            >
              <Check size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              {submissionMessage(submission)}
            </p>
          ) : (
            <>
              <div>
                <h3 className="font-display text-base font-bold text-primary">
                  Submit your score to the leaderboard?
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-1 font-sans text-sm text-secondary">
                  <span>
                    Submitting as <strong className="text-primary">{playerName}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={onChangeName}
                    disabled={isSubmitting}
                    className="inline-flex min-h-[44px] items-center px-2 font-bold text-primary underline underline-offset-2 hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Change
                  </button>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() => void onSubmitScore()}
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                >
                  {isSubmitting ? 'Submitting…' : 'Submit Score'}
                </Button>
                <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
                  Not now
                </Button>
              </div>
            </>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {submission && (
            <Link
              href="/leaderboard"
              className="mr-auto inline-flex min-h-[44px] items-center px-2 font-display text-sm font-bold text-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              View leaderboard
            </Link>
          )}
          <Button variant="surface" onClick={onPlayAgain}>
            Play Again
          </Button>
          {onNextLevel && (
            <Button variant="primary" onClick={onNextLevel}>
              Next Level ({diskCount + 1} Disks)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}