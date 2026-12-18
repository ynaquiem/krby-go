'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { fetchWithClientId } from '@/lib/apiClient';
import { getPlayerProfile } from '@/hooks/learnerStore';

interface ChallengeScoreRow {
  playerName?: string;
  challengeId?: string;
  caseStudy?: string;
  difficulty?: string;
  xpEarned?: number;
  isYou?: boolean;
}

interface LearnerStanding {
  rank: string;
  name: string;
  initials: string;
  completed: string;
  xp: string;
  isYou: boolean;
}

interface HanoiScoreRow {
  id: string;
  playerName: string;
  diskCount: number;
  movesUsed: number;
  optimalMoves: number;
  durationSeconds: number;
}

interface SavedTreeRow {
  id: string;
  playerName: string;
  treeType: 'BINARY_TREE' | 'BST';
  title: string;
}

function getEffectiveClientId(): string {
  const stored = getPlayerProfile().clientId;
  if (stored) return stored;
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('dsa_client_id');
  if (!id) {
    id = `client_${crypto.randomUUID()}`;
    localStorage.setItem('dsa_client_id', id);
  }
  return id;
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function buildStandings(rows: ChallengeScoreRow[]): LearnerStanding[] {
  const totals = new Map<
    string,
    { xp: number; challenges: Set<string>; isYou: boolean }
  >();

  for (const row of rows) {
    const name = row.playerName?.trim();
    if (!name) continue;
    const entry = totals.get(name) ?? {
      xp: 0,
      challenges: new Set<string>(),
      isYou: false,
    };
    entry.xp += typeof row.xpEarned === 'number' ? row.xpEarned : 0;
    if (row.challengeId) entry.challenges.add(row.challengeId);
    if (row.isYou) entry.isYou = true;
    totals.set(name, entry);
  }

  return [...totals.entries()]
    .sort(([, a], [, b]) => b.xp - a.xp)
    .map(([name, { xp, challenges, isYou }], idx) => ({
      rank: String(idx + 1).padStart(2, '0'),
      name: isYou ? `${name} (You)` : name,
      initials: name.slice(0, 2).toUpperCase(),
      completed: `${challenges.size} ${challenges.size === 1 ? 'lab' : 'labs'}`,
      xp: xp.toLocaleString('en-US'),
      isYou,
    }));
}

export default function LeaderboardPage() {
  const [leaderFilter, setLeaderFilter] = useState<'Case Study' | 'Difficulty' | 'Challenge'>(
    'Case Study'
  );
  const [leaderSearch, setLeaderSearch] = useState('');
  const [disks, setDisks] = useState<number>(3);
  const [challengeRows, setChallengeRows] = useState<ChallengeScoreRow[]>([]);
  const [liveSpeedruns, setLiveSpeedruns] = useState<HanoiScoreRow[]>([]);
  const [liveTrees, setLiveTrees] = useState<SavedTreeRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const clientId = getEffectiveClientId();

    const loadAllLeaderboards = async () => {
      try {
        const [challengesRes, scoresRes, treesRes] = await Promise.all([
          fetchWithClientId('/api/challenge-scores', clientId),
          fetchWithClientId(`/api/scores?diskCount=${disks}`, clientId),
          fetchWithClientId('/api/trees', clientId),
        ]);
        if (!active) return;

        if (challengesRes.ok) {
          const rows: unknown = await challengesRes.json();
          if (active && Array.isArray(rows)) setChallengeRows(rows as ChallengeScoreRow[]);
        }
        if (scoresRes.ok) {
          const scoreRows: unknown = await scoresRes.json();
          if (active && Array.isArray(scoreRows)) {
            setLiveSpeedruns((scoreRows as HanoiScoreRow[]).slice(0, 3));
          }
        }
        if (treesRes.ok) {
          const treeRows: unknown = await treesRes.json();
          if (active && Array.isArray(treeRows)) {
            setLiveTrees((treeRows as SavedTreeRow[]).slice(0, 3));
          }
        }
      } catch {
        // Offline / server error: keep empty arrays instead of fake names
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadAllLeaderboards();
    return () => {
      active = false;
    };
  }, [disks, refreshTick]);

  useEffect(() => {
    const onQueueFlushed = () => triggerRefresh();
    window.addEventListener('dsa:queue-flushed', onQueueFlushed);
    return () => window.removeEventListener('dsa:queue-flushed', onQueueFlushed);
  }, [triggerRefresh]);

  const standings = useMemo(() => buildStandings(challengeRows), [challengeRows]);

  const visibleLearners = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    if (!q) return standings;
    return standings.filter((person) => person.name.toLowerCase().includes(q));
  }, [standings, leaderSearch]);

  const hallEntries = useMemo(
    () =>
      liveSpeedruns.map((row) => ({
        name: row.playerName,
        moves: `${row.movesUsed} moves`,
        time: formatSeconds(row.durationSeconds),
      })),
    [liveSpeedruns]
  );

  const savedTreeCards = useMemo(() => {
    const tones = ['bg-accent-lavender', 'bg-accent-mint', 'bg-accent-pink'] as const;
    return liveTrees.map((t, idx) => ({
      id: t.id,
      title: t.title,
      nodesLabel: `${t.treeType === 'BST' ? 'BST' : 'Binary'} · by ${t.playerName}`,
      href: t.treeType === 'BST' ? '/case-studies/bst' : '/case-studies/binary-tree',
      bg: tones[idx % tones.length],
    }));
  }, [liveTrees]);

  // Podium order: [2nd place (left), 1st place (center elevated), 3rd place (right)]
  const podiumSlots = [
    { person: standings[1], fallbackRank: '02', cardBg: 'bg-surface-muted', heightClass: 'h-36' },
    {
      person: standings[0],
      fallbackRank: '01',
      cardBg: 'bg-accent-yellow text-on-accent',
      heightClass: 'h-44',
    },
    {
      person: standings[2],
      fallbackRank: '03',
      cardBg: 'bg-accent-pink text-on-accent',
      heightClass: 'h-36',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <header className="space-y-1.5">
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-primary md:text-4xl">
          Leaderboard
        </h1>
        <p className="max-w-xl font-sans text-sm leading-relaxed text-secondary">
          Celebrate consistency, smart solutions, and the learners pushing the lab forward.
        </p>
      </header>

      {/* Toolbar: Filter Pills + Search Learners */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {(['Case Study', 'Difficulty', 'Challenge'] as const).map((tab) => {
            const isActive = leaderFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setLeaderFilter(tab)}
                className={`min-h-[42px] rounded-full border-2 border-ink px-4 py-1.5 font-subheading text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                  isActive
                    ? 'bg-surface-muted text-primary shadow-brutal-sm'
                    : 'bg-surface text-primary hover:bg-surface-muted/70'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <label className="ml-auto flex h-10 w-full items-center rounded-full border-2 border-ink bg-surface px-3.5 focus-within:ring-4 focus-within:ring-accent-indigo sm:w-56">
          <input
            type="search"
            value={leaderSearch}
            onChange={(e) => setLeaderSearch(e.target.value)}
            placeholder="Search learners"
            aria-label="Search learners"
            className="w-full min-w-0 bg-transparent font-sans text-sm text-primary outline-none placeholder:text-secondary"
          />
          <Search className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
        </label>
      </div>

      {/* 3-Place Podium */}
      {standings.length > 0 && (
        <section aria-label="Top three podium" className="flex items-end justify-center gap-3 pt-2">
          {podiumSlots.map((slot) =>
            slot.person ? (
              <article
                key={slot.person.rank}
                className={`relative flex w-1/3 flex-col items-center justify-center rounded-t-[18px] rounded-b-[7px] border-[2.5px] border-ink px-2 py-3 text-center shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 ${slot.cardBg} ${slot.heightClass}`}
              >
                <span className="absolute left-3 top-2.5 font-mono text-xs font-bold">
                  {slot.person.rank}
                </span>
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-canvas font-mono text-xs font-bold text-on-accent">
                  {slot.person.initials}
                </div>
                <h2 className="mt-2 max-w-full truncate font-display text-xs font-bold sm:text-sm">
                  {slot.person.name}
                </h2>
                <strong className="mt-0.5 font-mono text-[13px] font-bold">
                  {slot.person.xp} XP
                </strong>
              </article>
            ) : (
              <div
                key={slot.fallbackRank}
                aria-hidden="true"
                className={`relative flex w-1/3 flex-col items-center justify-center rounded-t-[18px] rounded-b-[7px] border-[2.5px] border-dashed border-ink/40 bg-surface-muted/40 px-2 py-3 text-center ${slot.heightClass}`}
              >
                <span className="absolute left-3 top-2.5 font-mono text-xs font-bold text-secondary">
                  {slot.fallbackRank}
                </span>
                <span className="font-mono text-xs text-secondary">Open spot</span>
              </div>
            )
          )}
        </section>
      )}

      {/* Ranked Leaderboard Table */}
      <section
        aria-label="Full learner rankings"
        className="overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-surface shadow-brutal-md"
      >
        <div className="grid grid-cols-[56px_1.5fr_1fr_100px] items-center gap-2 border-b-2 border-ink bg-surface-muted px-4 py-3 font-subheading text-sm font-bold text-primary">
          <span>Rank</span>
          <span>Learner</span>
          <span>Completed</span>
          <span className="text-right">Score</span>
        </div>

        <div className="divide-y divide-ink/15">
          {visibleLearners.map((person) => (
            <div
              key={person.rank}
              className="grid min-h-[52px] grid-cols-[56px_1.5fr_1fr_100px] items-center gap-2 px-4 py-2.5 text-sm text-primary"
            >
              <code className="font-mono font-bold">{person.rank}</code>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-accent-mint font-mono text-xs font-bold text-on-accent">
                  {person.initials}
                </span>
                <strong className="truncate font-subheading font-semibold">
                  {person.name}
                </strong>
              </div>
              <span className="font-sans text-secondary">{person.completed}</span>
              <code className="text-right font-mono font-bold">{person.xp} XP</code>
            </div>
          ))}
          {visibleLearners.length === 0 && (
            <p className="py-6 text-center font-sans text-xs text-secondary">
              {isLoading
                ? 'Loading rankings...'
                : standings.length === 0
                  ? 'No ranked learners yet. Complete a challenge in Challenge Arena to claim #1!'
                  : 'No matching learners found.'}
            </p>
          )}
        </div>
      </section>

      {/* Hanoi Hall of Fame */}
      <section aria-label="Hanoi Hall of Fame" className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight text-primary">
            Hanoi Hall of Fame
          </h2>
          <Link
            href="/case-studies/hanoi"
            className="ml-auto font-mono text-[13px] font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo rounded"
          >
            See all
          </Link>
          <div className="flex gap-1.5" role="group" aria-label="Select disk count">
            {[3, 4, 5, 6, 7].map((count) => {
              const isSelected = disks === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => setDisks(count)}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink font-mono text-sm font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                    isSelected
                      ? 'bg-accent-lime text-on-accent shadow-brutal-sm'
                      : 'bg-surface text-primary hover:bg-surface-muted'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>

        {hallEntries.length > 0 ? (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {hallEntries.map((row, idx) => (
              <article
                key={`${row.name}-${idx}`}
                className="flex min-h-[68px] items-center gap-2.5 rounded-[14px] border-2 border-ink bg-surface p-2.5 shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-accent-yellow font-mono text-xs font-bold text-on-accent">
                  0{idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block truncate font-subheading text-sm font-bold text-primary">
                    {row.name}
                  </strong>
                  <p className="mt-0.5 font-sans text-[13px] text-secondary">
                    {row.moves}
                  </p>
                </div>
                <code className="shrink-0 font-mono text-[13px] font-bold text-primary">
                  {row.time}
                </code>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[14px] border-2 border-dashed border-ink/40 bg-surface p-4 text-center font-sans text-xs text-secondary">
            {isLoading
              ? 'Loading Hanoi records...'
              : `No Hanoi speedruns recorded for ${disks} disks yet.`}
          </div>
        )}
      </section>

      {/* Saved Trees */}
      <section aria-label="Saved Trees" className="space-y-3 pt-1">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-primary">
            Saved Trees
          </h2>
          <Link
            href="/case-studies/bst"
            className="font-mono text-[13px] font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo rounded"
          >
            See all
          </Link>
        </div>

        {savedTreeCards.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {savedTreeCards.map((tree) => (
              <article
                key={tree.id}
                className="overflow-hidden rounded-[16px] border-2 border-ink bg-surface p-2.5 shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md"
              >
                <div
                  className={`relative mb-2.5 h-20 overflow-hidden rounded-[10px] border-[1.5px] border-ink ${tree.bg}`}
                >
                  <svg viewBox="0 0 180 80" className="h-full w-full" aria-hidden="true">
                    <path
                      d="M90 18 L52 46 M90 18 L128 46 M52 46 L28 66 M128 46 L152 66"
                      stroke="#2b2a26"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {[
                      [90, 18],
                      [52, 46],
                      [128, 46],
                      [28, 66],
                      [152, 66],
                    ].map(([cx, cy], i) => (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r="7"
                        className="fill-accent-yellow"
                        stroke="#2b2a26"
                        strokeWidth="2"
                      />
                    ))}
                  </svg>
                </div>

                <h3 className="truncate font-display text-sm font-bold text-primary">
                  {tree.title}
                </h3>
                <p className="mt-0.5 mb-3 font-sans text-[13px] text-secondary">
                  {tree.nodesLabel}
                </p>

                <Link
                  href={tree.href}
                  className="flex min-h-[40px] w-full items-center justify-center rounded-full border-2 border-ink bg-canvas py-2 text-center font-subheading text-[13px] font-bold text-primary transition hover:bg-accent-lime hover:text-on-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
                >
                  Open in Visualizer
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[14px] border-2 border-dashed border-ink/40 bg-surface p-4 text-center font-sans text-xs text-secondary">
            {isLoading
              ? 'Loading saved trees...'
              : 'No saved trees yet. Build and save a tree in the Binary Tree or BST lab!'}
          </div>
        )}
      </section>
    </div>
  );
}