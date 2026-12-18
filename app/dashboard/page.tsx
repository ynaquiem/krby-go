'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Binary,
  Car,
  Disc3,
  GitFork,
  Route,
  Search,
  Zap,
} from 'lucide-react';
import type { ModuleProgressPoint } from '@/components/dashboard/LabProgressChart';
// LIVE DATA: new imports for learner state + hydration gate
import { useHydrated } from '@/components/layout/WelcomeNicknameModal';
import { useLearnerProgress } from '@/hooks/useLearnerProgress';
import type { ChallengeCompletionRecord, OfflineTreeRecord } from '@/hooks/learnerStore';

export interface DashboardModuleRecord extends ModuleProgressPoint {
  category: 'linear' | 'trees' | 'recursion';
  status: 'completed' | 'in-progress' | 'not-started';
  xpEarned: number;
  lastPracticedLabel: string;
}

type ChartLabKey = 'Stack' | 'Queue' | 'Binary' | 'BST' | 'Hanoi';

const TOTAL_CHALLENGES = 15;
const TOTAL_CHALLENGES_PER_LAB = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

const CHART_LAB_SLUGS: Record<ChartLabKey, string> = {
  Stack: 'stack-parking',
  Queue: 'queue-parking',
  Binary: 'binary-tree',
  BST: 'bst',
  Hanoi: 'hanoi',
};

function normalizeChallengeSlug(challengeId: string): string {
  return challengeId
    .replace(/-(beginner|intermediate|advanced|boss)-\d+$/, '')
    .replace(/-\d+$/, '');
}

function pctToChartY(pct: number): number {
  return 140 - (pct / 100) * 125;
}

function buildChartSeries(
  completions: ChallengeCompletionRecord[],
  slug: string
): { path: string; endY: number; pct: number } {
  const now = Date.now();
  const cutoffs = [
    now - 21 * DAY_MS, // Week 1
    now - 14 * DAY_MS, // Week 2
    now - 7 * DAY_MS,  // Week 3
    now,               // Today
  ];
  const xs = [8, 108, 208, 310];

  const labCompletions = completions.filter(
    (c) => normalizeChallengeSlug(c.challengeId) === slug
  );

  const pcts = cutoffs.map((cutoff) => {
    const uniqueIds = new Set<string>();
    for (const c of labCompletions) {
      const ts = Date.parse(c.completedAt);
      if (Number.isNaN(ts) || ts <= cutoff) {
        uniqueIds.add(c.challengeId);
      }
    }
    return Math.min(100, Math.round((uniqueIds.size / TOTAL_CHALLENGES_PER_LAB) * 100));
  });

  const points = xs.map((x, i) => ({ x, y: pctToChartY(pcts[i]) }));
  const segments = points.slice(1).map((pt, i) => {
    const prev = points[i];
    const midX = (prev.x + pt.x) / 2;
    return `C${midX} ${prev.y} ${midX} ${pt.y} ${pt.x} ${pt.y}`;
  });

  return {
    path: `M${points[0].x} ${points[0].y} ${segments.join(' ')}`,
    endY: points[points.length - 1].y,
    pct: pcts[pcts.length - 1],
  };
}

const MASTERY_BADGES = [
  {
    label: 'LIFO Master',
    caseStudy: 'stack-parking',
    bg: 'bg-accent-yellow',
    icon: Car,
  },
  {
    label: 'FIFO Traffic Controller',
    caseStudy: 'queue-parking',
    bg: 'bg-accent-mint',
    icon: Route,
  },
  {
    label: 'Tree Walker',
    caseStudy: 'binary-tree',
    bg: 'bg-accent-pink',
    icon: Binary,
  },
  {
    label: 'Balanced Architect',
    caseStudy: 'bst',
    bg: 'bg-accent-lavender',
    icon: GitFork,
  },
  {
    label: 'Optimal Recursion 2^N - 1',
    caseStudy: 'hanoi',
    bg: 'bg-accent-lime',
    icon: Disc3,
  },
] as const;

// LIVE DATA: replaces the hardcoded ACTIVITY_ITEMS array
interface FeedItem {
  id: string;
  kind: 'challenge' | 'tree';
  title: string;
  detail: string;
  metric: string;
  at: string;
}

function buildActivityFeed(
  completions: ChallengeCompletionRecord[],
  trees: OfflineTreeRecord[]
): FeedItem[] {
  const items: FeedItem[] = [
    ...completions.map((c) => ({
      id: `c-${c.challengeId}-${c.completedAt}`,
      kind: 'challenge' as const,
      title: 'Challenge solved',
      detail: c.challengeId,
      metric: `+${c.xpEarned} XP`,
      at: c.completedAt,
    })),
    ...trees.map((t) => ({
      id: `t-${t.id}`,
      kind: 'tree' as const,
      title: 'Saved tree',
      detail: t.caseStudy,
      metric: 'saved',
      at: t.savedAt,
    })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);
}

// LIVE DATA: skeleton shown until localStorage is hydrated (no SSR flicker)
function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <span className="sr-only">Loading dashboard</span>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-[17px] border-[2.5px] border-ink/30 bg-surface-muted"
          />
        ))}
      </div>
      <div className="h-64 animate-pulse rounded-[18px] border-[2.5px] border-ink/30 bg-surface-muted" />
    </div>
  );
}

export default function DashboardPage() {
  const [chartLab, setChartLab] = useState<ChartLabKey>('Stack');
  const [activitySearch, setActivitySearch] = useState('');

  // LIVE DATA: learner state from the store
  const isHydrated = useHydrated();
  const { profile, getCachedTrees } = useLearnerProgress();
  const { xp, streakDays, challengeCompletions } = profile;

  // LIVE DATA: replays are appended, so count unique challenge IDs (was hardcoded 9 / 15)
  const completedCount = new Set(challengeCompletions.map((c) => c.challengeId)).size;
  const masteryPct = Math.round((completedCount / TOTAL_CHALLENGES) * 100);

  const earnedCaseStudies = useMemo(() => {
    const set = new Set<string>();
    for (const c of challengeCompletions) {
      set.add(normalizeChallengeSlug(c.challengeId));
    }
    return set;
  }, [challengeCompletions]);

  const activeChart = useMemo(
    () => buildChartSeries(challengeCompletions, CHART_LAB_SLUGS[chartLab]),
    [challengeCompletions, chartLab]
  );

  const feed = useMemo(
    () => buildActivityFeed(challengeCompletions, [...getCachedTrees()]),
    [challengeCompletions, getCachedTrees]
  );

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return feed;
    return feed.filter((item) =>
      `${item.title} ${item.detail} ${item.metric}`.toLowerCase().includes(q)
    );
  }, [feed, activitySearch]);

  // LIVE DATA: wait for hydration before rendering real numbers
  if (!isHydrated) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <header className="space-y-1.5">
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-tight text-primary md:text-4xl">
          Dashboard
        </h1>
        <p className="max-w-xl font-sans text-sm leading-relaxed text-secondary">
          A clear view of your learning rhythm, skills, and milestones.
        </p>
      </header>

      {/* 3 Corner-Circle Stat Cards */}
      <section
        aria-label="Progress summary"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
      >
        <article className="relative overflow-hidden rounded-[17px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md">
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-4 h-12 w-12 rounded-full border-2 border-ink bg-accent-lime"
          />
          <p className="font-sans text-sm font-medium text-secondary">Mastery</p>
          <strong className="mt-1.5 block font-mono text-2xl font-bold text-primary">
            {completedCount} / {TOTAL_CHALLENGES}
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            {masteryPct}% complete
          </small>
        </article>

        <article className="relative overflow-hidden rounded-[17px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md">
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-4 h-12 w-12 rounded-full border-2 border-ink bg-accent-lavender"
          />
          <p className="font-sans text-sm font-medium text-secondary">Total XP</p>
          <strong className="mt-1.5 block font-mono text-2xl font-bold text-primary">
            {xp.toLocaleString('en-US')}
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            {challengeCompletions.length}{' '}
            {challengeCompletions.length === 1 ? 'completion' : 'completions'}
          </small>
        </article>

        <article className="relative overflow-hidden rounded-[17px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md">
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-4 h-12 w-12 rounded-full border-2 border-ink bg-accent-yellow"
          />
          <p className="font-sans text-sm font-medium text-secondary">Daily Study Streak</p>
          <strong className="mt-1.5 block font-mono text-2xl font-bold text-primary">
            {streakDays} {streakDays === 1 ? 'day' : 'days'}
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            {profile.lastActiveDate ? `Last active ${profile.lastActiveDate}` : 'Start today'}
          </small>
        </article>
      </section>

      {/* Completion Over Time Line Chart Panel */}
      <section
        aria-label="Completion over time"
        className="rounded-[18px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md md:p-5"
      >
        <div className="mb-3 flex flex-wrap items-baseline gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight text-primary">
            Completion over time
          </h2>
          <Link
            href="/challenges"
            className="ml-auto font-mono text-[13px] font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo rounded"
          >
            See all
          </Link>
          <strong className="font-mono text-sm font-bold text-primary">
            {chartLab} · {activeChart.pct}%
          </strong>
        </div>

        {/* Lab Selector Pills */}
        <div className="mb-3 flex flex-wrap gap-1.5">
          {(['Stack', 'Queue', 'Binary', 'BST', 'Hanoi'] as const).map((name) => {
            const isActive = chartLab === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => setChartLab(name)}
                className={`min-h-[40px] rounded-full border-2 border-ink px-3.5 py-1.5 font-subheading text-[13px] font-semibold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                  isActive
                    ? 'bg-accent-lime text-on-accent shadow-brutal-sm'
                    : 'bg-canvas text-primary hover:bg-surface-muted'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>

        {/* Smooth SVG Line Chart */}
        <div className="relative h-44 pb-5 pl-10 pr-2 pt-2">
          <div
            aria-hidden="true"
            className="absolute bottom-6 left-0 top-2 flex flex-col justify-between font-mono text-xs font-bold text-secondary"
          >
            <span>100%</span>
            <span>50%</span>
            <span>0%</span>
          </div>

          <svg
            viewBox="0 0 320 150"
            preserveAspectRatio="none"
            aria-label={`${chartLab} completion percentage chart`}
            className="h-36 w-full overflow-visible"
          >
            <path
              d="M0 15H320M0 75H320M0 140H320"
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <path
              d={activeChart.path}
              fill="none"
              className="stroke-accent-indigo"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <circle
              cx="310"
              cy={activeChart.endY}
              r="5"
              className="fill-accent-yellow stroke-ink"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          <div
            aria-hidden="true"
            className="absolute bottom-0 left-10 right-2 flex justify-between font-mono text-xs font-bold text-secondary"
          >
            <span>Week 1</span>
            <span>Week 2</span>
            <span>Week 3</span>
            <span>Today</span>
          </div>
        </div>
      </section>

      {/* Mastery Badges */}
      <section aria-label="Mastery badges" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-xl font-bold tracking-tight text-primary">
            Mastery badges
          </h2>
          <Link
            href="/leaderboard"
            className="font-mono text-[13px] font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo rounded"
          >
            See all
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {MASTERY_BADGES.map((badge, idx) => {
            const BadgeIcon = badge.icon;
            const isEarned = earnedCaseStudies.has(badge.caseStudy);
            return (
              <article
                key={badge.label}
                className={`flex min-h-[118px] flex-col items-center rounded-[15px] border-2 border-ink bg-surface px-3 py-3.5 text-center shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md ${idx < 3 ? 'lg:col-span-2' : 'lg:col-span-3'}`}
              >
                <span
                  className={`mb-2 flex h-9 w-9 items-center justify-center rounded-full border-[1.5px] border-ink text-on-accent ${badge.bg}`}
                >
                  <BadgeIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <strong className="font-subheading text-sm font-bold leading-snug text-primary">
                  {badge.label}
                </strong>
                <small className="mt-auto pt-2 font-mono text-[13px] font-bold text-secondary">
                  {isEarned ? 'Earned' : 'In progress'}
                </small>
              </article>
            );
          })}
        </div>
      </section>

      {/* Activity Feed */}
      <section
        aria-label="Activity feed"
        className="rounded-[18px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md md:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="font-display text-xl font-bold tracking-tight text-primary">
            Activity feed
          </h2>
          <Link
            href="/leaderboard"
            className="ml-auto font-mono text-[13px] font-semibold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo rounded"
          >
            See all
          </Link>
          <label className="flex h-10 w-full items-center rounded-full border-2 border-ink bg-canvas px-3.5 focus-within:ring-4 focus-within:ring-accent-indigo sm:w-56">
            <input
              type="search"
              value={activitySearch}
              onChange={(event) => setActivitySearch(event.target.value)}
              placeholder="Search activity"
              aria-label="Search activity"
              className="w-full min-w-0 bg-transparent font-sans text-sm text-primary outline-none placeholder:text-secondary"
            />
            <Search className="h-3.5 w-3.5 shrink-0 text-secondary" aria-hidden="true" />
          </label>
        </div>

        <div className="divide-y divide-ink/15">
          {/* LIVE DATA: rows now come from learner completions + saved trees */}
          {filteredActivities.map((item) => {
            const isTree = item.kind === 'tree';
            const ActivityIcon = isTree ? GitFork : Zap;
            return (
              <div
                key={item.id}
                className="flex min-h-[48px] items-center gap-3 py-2"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ink text-on-accent ${
                    isTree ? 'bg-accent-pink' : 'bg-accent-mint'
                  }`}
                >
                  <ActivityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block font-subheading text-sm font-bold text-primary">
                    {item.title}
                  </strong>
                  <p className="truncate font-sans text-[13px] text-secondary">
                    {item.detail}
                  </p>
                </div>
                <code className="shrink-0 font-mono text-[13px] font-bold text-primary">
                  {item.metric}
                </code>
              </div>
            );
          })}
          {filteredActivities.length === 0 && (
            <p className="py-4 text-center font-sans text-xs text-secondary">
              {feed.length === 0
                ? 'No activity yet. Try a challenge!'
                : 'No matching activity.'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}