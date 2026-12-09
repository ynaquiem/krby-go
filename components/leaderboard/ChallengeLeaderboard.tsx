'use client';

import React, { useMemo, useState } from 'react';
import { Medal, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { SkeletonCard } from '@/components/ui/SkeletonCard';
import type { ChallengeLeaderboardEntry } from '@/core/types/dsa.types';

export interface ChallengeLeaderboardProps {
  entries: ChallengeLeaderboardEntry[];
  currentPlayerName?: string;
  isLoading?: boolean;
}

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
}

export function ChallengeLeaderboard({
  entries,
  currentPlayerName,
  isLoading = false,
}: ChallengeLeaderboardProps) {
  const [selectedCaseStudy, setSelectedCaseStudy] = useState<string>('all');

  const caseStudyOptions = useMemo(() => {
    const set = new Set<string>();
    for (const row of entries) {
      if (row.caseStudy) set.add(row.caseStudy);
    }
    return Array.from(set);
  }, [entries]);

  const rankedRows = useMemo(() => {
    const filtered =
      selectedCaseStudy === 'all'
        ? entries
        : entries.filter((row) => row.caseStudy === selectedCaseStudy);

    return [...filtered].sort((a, b) => {
      if (b.xpEarned !== a.xpEarned) return b.xpEarned - a.xpEarned;
      const movesA = typeof a.movesUsed === 'number' ? a.movesUsed : Number.POSITIVE_INFINITY;
      const movesB = typeof b.movesUsed === 'number' ? b.movesUsed : Number.POSITIVE_INFINITY;
      if (movesA !== movesB) return movesA - movesB;
      return a.durationSeconds - b.durationSeconds;
    });
  }, [entries, selectedCaseStudy]);

  return (
    <section
      aria-label="Challenge rankings"
      className="overflow-hidden rounded-2xl border-2 border-ink bg-surface shadow-brutal-md"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-surface-muted px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-accent-indigo" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-primary">Challenge Leaderboard</h2>
        </div>

        <select
          aria-label="Filter leaderboard by case study"
          value={selectedCaseStudy}
          onChange={(e) => setSelectedCaseStudy(e.target.value)}
          className="min-h-[40px] rounded-xl border-2 border-ink bg-surface px-3 font-sans text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          <option value="all">All Modules</option>
          {caseStudyOptions.map((slug) => (
            <option key={slug} value={slug}>
              {slug}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="space-y-2 p-4">
          {[1, 2, 3, 4].map((n) => (
            <SkeletonCard key={n} variant="row" />
          ))}
        </div>
      ) : rankedRows.length === 0 ? (
        <div className="p-8 text-center font-sans text-sm font-semibold text-secondary">
          No challenge runs recorded yet. Complete a challenge to claim #1!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left font-sans text-sm">
            <thead>
              <tr className="border-b-2 border-ink bg-surface-muted font-mono text-xs uppercase text-secondary">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Player</th>
                <th className="px-4 py-3">Challenge</th>
                <th className="px-4 py-3">Difficulty</th>
                <th className="px-4 py-3">Moves</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/15">
              {rankedRows.map((row, idx) => {
                const rank = idx + 1;
                const isYou =
                  Boolean(row.isYou) ||
                  (Boolean(currentPlayerName) &&
                    row.playerName.toLowerCase() === currentPlayerName!.toLowerCase());

                return (
                  <tr
                    key={row.id}
                    className={isYou ? 'bg-accent-yellow/25 font-semibold' : 'hover:bg-surface-muted/50'}
                  >
                    <td className="px-4 py-3 font-mono font-bold text-primary">
                      {rank <= 3 ? (
                        <span className="inline-flex items-center gap-1">
                          <Medal
                            className={`h-4 w-4 ${
                              rank === 1
                                ? 'text-accent-yellow'
                                : rank === 2
                                  ? 'text-accent-sky'
                                  : 'text-accent-coral'
                            }`}
                            aria-hidden="true"
                          />
                          #{rank}
                        </span>
                      ) : (
                        `#${rank}`
                      )}
                    </td>
                    <td className="px-4 py-3 font-subheading font-bold text-primary">
                      <span>{row.playerName}</span>
                      {isYou && (
                        <Badge variant="yellow" className="ml-2">
                          You
                        </Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-secondary">{row.challengeTitle}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          row.difficulty === 'Advanced'
                            ? 'coral'
                            : row.difficulty === 'Intermediate'
                              ? 'yellow'
                              : 'mint'
                        }
                      >
                        {row.difficulty}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-primary">
                      {typeof row.movesUsed === 'number' ? row.movesUsed : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-primary">
                      {formatSeconds(row.durationSeconds)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold text-primary">
                      +{row.xpEarned} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}