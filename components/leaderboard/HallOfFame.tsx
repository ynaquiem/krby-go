'use client';

import React from 'react';
import { Crown, Sparkles, Timer } from 'lucide-react';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/SkeletonCard';

export interface HallOfFameEntry {
  id: string;
  playerName: string;
  diskCount: number;
  movesUsed: number;
  optimalMoves: number;
  durationSeconds: number;
  achievedAt: string;
  isYou?: boolean;
}

export interface HallOfFameProps {
  entries: HallOfFameEntry[];
  isLoading?: boolean;
}

const PODIUM_STYLES: Array<{
  rankLabel: string;
  headerBg: string;
  badgeVariant: BadgeVariant;
}> = [
  { rankLabel: '1st Place • Grandmaster', headerBg: 'bg-accent-yellow', badgeVariant: 'lime' },
  { rankLabel: '2nd Place • Tactician', headerBg: 'bg-accent-lavender', badgeVariant: 'mint' },
  { rankLabel: '3rd Place • Contender', headerBg: 'bg-accent-sky', badgeVariant: 'sky' },
];

export function HallOfFame({ entries, isLoading = false }: HallOfFameProps) {
  const topThree = entries.slice(0, 3);

  if (isLoading) {
    return (
      <section aria-label="Loading Hall of Fame" className="space-y-3">
        <div className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-accent-indigo" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-primary">Hall of Fame Podium</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SkeletonCard variant="podium" />
          <SkeletonCard variant="podium" />
          <SkeletonCard variant="podium" />
        </div>
      </section>
    );
  }

  if (topThree.length === 0) {
    return (
      <section
        aria-label="Hall of Fame"
        className="rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-6 text-center"
      >
        <p className="font-sans text-sm font-semibold text-secondary">
          No Hall of Fame champions yet. Solve Towers of Hanoi in optimal moves to appear here!
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Hall of Fame podium" className="space-y-3">
      <div className="flex items-center gap-2">
        <Crown className="h-5 w-5 text-accent-indigo" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold text-primary">Hall of Fame Podium</h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {topThree.map((entry, idx) => {
          const style = PODIUM_STYLES[idx] ?? PODIUM_STYLES[2];
          const isOptimal = entry.movesUsed <= entry.optimalMoves;

          return (
            <article
              key={entry.id}
              className="overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-brutal-md"
            >
              <div
                className={`flex items-center justify-between border-b-2 border-ink px-4 py-2.5 text-on-accent ${style.headerBg}`}
              >
                <span className="font-mono text-xs font-bold uppercase">{style.rankLabel}</span>
                <Crown className="h-4 w-4" aria-hidden="true" />
              </div>

              <div className="space-y-3 p-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-display text-lg font-extrabold text-primary">
                      {entry.playerName}
                    </h3>
                    {entry.isYou && <Badge variant="yellow">You</Badge>}
                  </div>
                  <p className="font-mono text-xs text-secondary">
                    {entry.diskCount}-Disk Hanoi • {entry.movesUsed} moves
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Badge
                    variant={style.badgeVariant}
                    icon={<Sparkles className="h-3 w-3" aria-hidden="true" />}
                  >
                    {isOptimal ? 'Optimal 2ⁿ−1' : `${entry.movesUsed}/${entry.optimalMoves} moves`}
                  </Badge>

                  <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-primary">
                    <Timer className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
                    {entry.durationSeconds}s
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}