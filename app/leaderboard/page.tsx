'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { fetchWithClientId } from '@/lib/apiClient';

interface LearnerStanding {
  rank: string;
  name: string;
  initials: string;
  completed: string;
  xp: string;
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

const DEFAULT_LEARNERS: LearnerStanding[] = [
  { rank: '01', name: 'Maya Chen', initials: 'MC', completed: '24 labs', xp: '3,840' },
  { rank: '02', name: 'Noah Kim', initials: 'NK', completed: '22 labs', xp: '3,510' },
  { rank: '03', name: 'Alex Singh', initials: 'AS', completed: '18 labs', xp: '3,260' },
  { rank: '04', name: 'Iris Cole', initials: 'IC', completed: '20 labs', xp: '3,180' },
  { rank: '05', name: 'Omar Aziz', initials: 'OA', completed: '19 labs', xp: '2,960' },
  { rank: '06', name: 'Jun Park', initials: 'JP', completed: '17 labs', xp: '2,740' },
];

const SAVED_TREE_PREVIEWS = [
  {
    title: 'Balanced Search',
    nodesLabel: '8 nodes',
    href: '/case-studies/bst',
    bg: 'bg-accent-lavender',
  },
  {
    title: 'Traversal Practice',
    nodesLabel: '12 nodes',
    href: '/case-studies/binary-tree',
    bg: 'bg-accent-mint',
  },
  {
    title: 'Delete Cases',
    nodesLabel: '7 nodes',
    href: '/case-studies/bst',
    bg: 'bg-accent-pink',
  },
] as const;

function getClientId(): string {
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

export default function LeaderboardPage() {
  const [leaderFilter, setLeaderFilter] = useState<'Case Study' | 'Difficulty' | 'Challenge'>(
    'Case Study'
  );
  const [leaderSearch, setLeaderSearch] = useState('');
  const [disks, setDisks] = useState<number>(3);
  const [liveSpeedruns, setLiveSpeedruns] = useState<HanoiScoreRow[]>([]);
  const [liveTrees, setLiveTrees] = useState<SavedTreeRow[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const clientId = getClientId();

    const loadLiveStandings = async () => {
      try {
        const [scoresRes, treesRes] = await Promise.all([
          fetchWithClientId(`/api/scores?diskCount=${disks}`, clientId),
          fetchWithClientId('/api/trees', clientId),
        ]);
        if (!active) return;
        if (scoresRes.ok) {
          const scoreRows: HanoiScoreRow[] = await scoresRes.json();
          if (active && Array.isArray(scoreRows)) setLiveSpeedruns(scoreRows.slice(0, 3));
        }
        if (treesRes.ok) {
          const treeRows: SavedTreeRow[] = await treesRes.json();
          if (active && Array.isArray(treeRows)) setLiveTrees(treeRows.slice(0, 3));
        }
      } catch {
        // Offline / local fallback uses curated defaults seamlessly
      }
    };

    void loadLiveStandings();
    return () => {
      active = false;
    };
  }, [disks, refreshTick]);

  useEffect(() => {
    const onQueueFlushed = () => triggerRefresh();
    window.addEventListener('dsa:queue-flushed', onQueueFlushed);
    return () => window.removeEventListener('dsa:queue-flushed', onQueueFlushed);
  }, [triggerRefresh]);

  const visibleLearners = useMemo(() => {
    const q = leaderSearch.trim().toLowerCase();
    if (!q) return DEFAULT_LEARNERS;
    return DEFAULT_LEARNERS.filter((person) =>
      person.name.toLowerCase().includes(q)
    );
  }, [leaderSearch]);

  const hallEntries = useMemo(() => {
    if (liveSpeedruns.length > 0) {
      return liveSpeedruns.map((row) => ({
        name: row.playerName,
        moves: `${row.movesUsed} moves`,
        time: formatSeconds(row.durationSeconds),
      }));
    }
    const optimal = 2 ** disks - 1;
    return [
      { name: 'Maya Chen', moves: `${optimal} moves`, time: '00:42' },
      { name: 'Noah Kim', moves: `${optimal + 2} moves`, time: '00:48' },
      { name: 'Alex Singh', moves: `${optimal + 4} moves`, time: '00:55' },
    ];
  }, [disks, liveSpeedruns]);

  const savedTreeCards = useMemo(() => {
    if (liveTrees.length > 0) {
      const tones = ['bg-accent-lavender', 'bg-accent-mint', 'bg-accent-pink'] as const;
      return liveTrees.map((t, idx) => ({
        title: t.title,
        nodesLabel: t.treeType === 'BST' ? 'BST · Saved' : 'Binary · Saved',
        href: t.treeType === 'BST' ? '/case-studies/bst' : '/case-studies/binary-tree',
        bg: tones[idx % tones.length],
      }));
    }
    return SAVED_TREE_PREVIEWS;
  }, [liveTrees]);

  // Podium order: [2nd place (left), 1st place (center elevated), 3rd place (right)]
  const podiumOrder = [
    { ...DEFAULT_LEARNERS[1], cardBg: 'bg-surface-muted', heightClass: 'h-36' },
    { ...DEFAULT_LEARNERS[0], cardBg: 'bg-accent-yellow text-on-accent', heightClass: 'h-44' },
    { ...DEFAULT_LEARNERS[2], cardBg: 'bg-accent-pink text-on-accent', heightClass: 'h-36' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <header className="space-y-1.5">
        <span className="font-mono text-[10px] font-bold tracking-[1.7px] text-accent-indigo uppercase">
          THIS WEEK
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-primary md:text-4xl">
          Leaderboard
        </h1>
        <p className="max-w-xl font-sans text-xs leading-relaxed text-secondary md:text-sm">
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
                className={`rounded-full border-[1.5px] border-ink px-3.5 py-1.5 font-subheading text-xs font-semibold transition ${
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

        <label className="ml-auto flex h-9 w-full items-center rounded-full border-[1.5px] border-ink bg-surface px-3.5 sm:w-52">
          <input
            type="search"
            value={leaderSearch}
            onChange={(e) => setLeaderSearch(e.target.value)}
            placeholder="Search learners"
            aria-label="Search learners"
            className="w-full min-w-0 bg-transparent font-sans text-xs text-primary outline-none placeholder:text-secondary"
          />
          <Search className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
        </label>
      </div>

      {/* 3-Place Podium */}
      <section aria-label="Top three podium" className="flex items-end justify-center gap-3 pt-2">
        {podiumOrder.map((person) => (
          <article
            key={person.rank}
            className={`relative flex w-1/3 flex-col items-center justify-center rounded-t-[18px] rounded-b-[7px] border-[2.5px] border-ink px-2 py-3 text-center shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 ${person.cardBg} ${person.heightClass}`}
          >
            <span className="absolute left-2.5 top-2 font-mono text-[10px] font-bold">
              {person.rank}
            </span>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-ink bg-canvas font-mono text-xs font-bold text-on-accent">
              {person.initials}
            </div>
            <h2 className="mt-2 max-w-full truncate font-display text-xs font-bold sm:text-sm">
              {person.name}
            </h2>
            <strong className="mt-0.5 font-mono text-[11px] font-bold">
              {person.xp} XP
            </strong>
          </article>
        ))}
      </section>

      {/* Ranked Leaderboard Table */}
      <section
        aria-label="Full learner rankings"
        className="overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-surface shadow-brutal-md"
      >
        <div className="grid grid-cols-[52px_1.5fr_1fr_92px] items-center gap-2 border-b-2 border-ink bg-surface-muted px-4 py-2.5 font-subheading text-xs font-semibold text-primary">
          <span>Rank</span>
          <span>Learner</span>
          <span>Completed</span>
          <span className="text-right">Score</span>
        </div>

        <div className="divide-y divide-ink/15">
          {visibleLearners.map((person) => (
            <div
              key={person.rank}
              className="grid min-h-[48px] grid-cols-[52px_1.5fr_1fr_92px] items-center gap-2 px-4 py-2 text-xs text-primary"
            >
              <code className="font-mono font-bold">{person.rank}</code>
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-accent-mint font-mono text-[9px] font-bold text-on-accent">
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
            <p className="py-5 text-center font-sans text-xs text-secondary">
              No matching learners found.
            </p>
          )}
        </div>
      </section>

      {/* Hanoi Hall of Fame */}
      <section aria-label="Hanoi Hall of Fame" className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold text-primary">
            Hanoi Hall of Fame
          </h2>
          <Link
            href="/case-studies/hanoi"
            className="ml-auto font-mono text-[10px] font-medium text-primary underline"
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
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-[1.5px] border-ink font-mono text-xs font-bold transition ${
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

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {hallEntries.map((row, idx) => (
            <article
              key={`${row.name}-${idx}`}
              className="flex min-h-[68px] items-center gap-2.5 rounded-[14px] border-2 border-ink bg-surface p-2.5 shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-accent-yellow font-mono text-[10px] font-bold text-on-accent">
                0{idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <strong className="block truncate font-subheading text-xs font-semibold text-primary">
                  {row.name}
                </strong>
                <p className="mt-0.5 font-sans text-[11px] text-secondary">
                  {row.moves}
                </p>
              </div>
              <code className="shrink-0 font-mono text-[11px] font-bold text-primary">
                {row.time}
              </code>
            </article>
          ))}
        </div>
      </section>

      {/* Saved Trees */}
      <section aria-label="Saved Trees" className="space-y-3 pt-1">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold text-primary">
            Saved Trees
          </h2>
          <Link
            href="/case-studies/bst"
            className="font-mono text-[10px] font-medium text-primary underline"
          >
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {savedTreeCards.map((tree) => (
            <article
              key={tree.title}
              className="overflow-hidden rounded-[16px] border-2 border-ink bg-surface p-2.5 shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md"
            >
              {/* Mini Visual Tree Preview */}
              <div
                className={`relative mb-2.5 h-20 overflow-hidden rounded-[10px] border-[1.5px] border-ink ${tree.bg}`}
              >
                <svg
                  viewBox="0 0 180 80"
                  className="h-full w-full"
                  aria-hidden="true"
                >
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

              <h3 className="truncate font-display text-xs font-bold text-primary">
                {tree.title}
              </h3>
              <p className="mt-0.5 mb-2.5 font-sans text-[11px] text-secondary">
                {tree.nodesLabel}
              </p>

              <Link
                href={tree.href}
                className="block w-full rounded-full border-[1.5px] border-ink bg-canvas py-1.5 text-center font-subheading text-[11px] font-semibold text-primary transition hover:bg-accent-lime hover:text-on-accent"
              >
                Open in Visualizer
              </Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
