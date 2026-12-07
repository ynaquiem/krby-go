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
  Trophy,
  Zap,
} from 'lucide-react';
import type { ModuleProgressPoint } from '@/components/dashboard/LabProgressChart';

export interface DashboardModuleRecord extends ModuleProgressPoint {
  category: 'linear' | 'trees' | 'recursion';
  status: 'completed' | 'in-progress' | 'not-started';
  xpEarned: number;
  lastPracticedLabel: string;
}

type ChartLabKey = 'Stack' | 'Queue' | 'Binary' | 'BST' | 'Hanoi';

const CHART_PATHS: Record<ChartLabKey, { path: string; endY: number; pct: number }> = {
  Stack: {
    path: 'M8 118 C48 112 68 92 102 96 S156 58 196 68 S252 30 310 28',
    endY: 28,
    pct: 78,
  },
  Queue: {
    path: 'M8 128 C45 126 72 108 108 110 S160 85 202 78 S260 62 310 45',
    endY: 45,
    pct: 67,
  },
  Binary: {
    path: 'M8 135 C48 124 65 120 104 112 S154 102 198 80 S252 72 310 58',
    endY: 58,
    pct: 60,
  },
  BST: {
    path: 'M8 138 C46 136 73 126 105 120 S160 95 201 94 S254 69 310 62',
    endY: 62,
    pct: 54,
  },
  Hanoi: {
    path: 'M8 142 C45 140 73 132 106 126 S155 118 199 105 S254 88 310 74',
    endY: 74,
    pct: 48,
  },
};

const MASTERY_BADGES = [
  {
    label: 'LIFO Master',
    status: 'Earned',
    bg: 'bg-accent-yellow',
    icon: Car,
  },
  {
    label: 'FIFO Traffic Controller',
    status: 'Earned',
    bg: 'bg-accent-mint',
    icon: Route,
  },
  {
    label: 'Tree Walker',
    status: 'Earned',
    bg: 'bg-accent-pink',
    icon: Binary,
  },
  {
    label: 'Balanced Architect',
    status: 'In progress',
    bg: 'bg-accent-lavender',
    icon: GitFork,
  },
  {
    label: 'Optimal Recursion 2^N - 1',
    status: 'In progress',
    bg: 'bg-accent-lime',
    icon: Disc3,
  },
] as const;

const ACTIVITY_ITEMS = [
  {
    title: 'Completed',
    detail: 'Stack Garage',
    metric: '+120 XP',
    bg: 'bg-accent-lavender',
    icon: Zap,
  },
  {
    title: 'Personal best',
    detail: 'Towers of Hanoi',
    metric: '31 moves',
    bg: 'bg-accent-yellow',
    icon: Trophy,
  },
  {
    title: 'Challenge solved',
    detail: 'Mirror the Tree',
    metric: '+240 XP',
    bg: 'bg-accent-mint',
    icon: Zap,
  },
  {
    title: 'Saved tree',
    detail: 'Balanced BST',
    metric: '12 nodes',
    bg: 'bg-accent-pink',
    icon: GitFork,
  },
] as const;

export default function DashboardPage() {
  const [chartLab, setChartLab] = useState<ChartLabKey>('Stack');
  const [activitySearch, setActivitySearch] = useState('');

  const filteredActivities = useMemo(() => {
    const q = activitySearch.trim().toLowerCase();
    if (!q) return ACTIVITY_ITEMS;
    return ACTIVITY_ITEMS.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.metric.toLowerCase().includes(q)
    );
  }, [activitySearch]);

  const activeChart = CHART_PATHS[chartLab];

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
            9 / 15
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            60% complete
          </small>
        </article>

        <article className="relative overflow-hidden rounded-[17px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md">
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-4 h-12 w-12 rounded-full border-2 border-ink bg-accent-lavender"
          />
          <p className="font-sans text-sm font-medium text-secondary">Total XP</p>
          <strong className="mt-1.5 block font-mono text-2xl font-bold text-primary">
            3,260
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            Top 12%
          </small>
        </article>

        <article className="relative overflow-hidden rounded-[17px] border-[2.5px] border-ink bg-surface p-4 shadow-brutal-md">
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-4 h-12 w-12 rounded-full border-2 border-ink bg-accent-yellow"
          />
          <p className="font-sans text-sm font-medium text-secondary">Daily Study Streak</p>
          <strong className="mt-1.5 block font-mono text-2xl font-bold text-primary">
            7 days
          </strong>
          <small className="mt-1 block font-mono text-[13px] font-bold text-accent-indigo">
            Personal best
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
            return (
              <article
                key={badge.label}
                className={`flex min-h-[118px] flex-col items-center rounded-[15px] border-2 border-ink bg-surface px-3 py-3.5 text-center shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-md ${idx < 3 ? "lg:col-span-2" : "lg:col-span-3"}`}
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
                  {badge.status}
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
          {filteredActivities.map((item) => {
            const ActivityIcon = item.icon;
            return (
              <div
                key={`${item.title}-${item.detail}`}
                className="flex min-h-[48px] items-center gap-3 py-2"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-[1.5px] border-ink text-on-accent ${item.bg}`}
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
              No matching activity.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
