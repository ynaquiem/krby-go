'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import type { CaseStudySlug } from '@/core/types/dsa.types';

type ChallengeTier = 'Beginner' | 'Intermediate' | 'Boss';

interface ArenaChallengeItem {
  number: string;
  id: string;
  title: string;
  labName: string;
  slug: CaseStudySlug;
  tier: ChallengeTier;
  xp: number;
  badgeBg: string;
}

const ARENA_CHALLENGES: ArenaChallengeItem[] = [
  {
    number: '01',
    id: 'stack-01',
    title: 'Reverse the Garage',
    labName: 'Stack Garage',
    slug: 'stack-parking',
    tier: 'Beginner',
    xp: 120,
    badgeBg: 'bg-accent-lavender',
  },
  {
    number: '02',
    id: 'stack-02',
    title: 'Min Stack',
    labName: 'Stack Garage',
    slug: 'stack-parking',
    tier: 'Intermediate',
    xp: 180,
    badgeBg: 'bg-accent-yellow',
  },
  {
    number: '03',
    id: 'stack-03',
    title: 'Stack Underflow',
    labName: 'Stack Garage',
    slug: 'stack-parking',
    tier: 'Boss',
    xp: 350,
    badgeBg: 'bg-accent-mint',
  },
  {
    number: '04',
    id: 'queue-01',
    title: 'Morning Traffic',
    labName: 'Queue Lane',
    slug: 'queue-parking',
    tier: 'Beginner',
    xp: 100,
    badgeBg: 'bg-accent-pink',
  },
  {
    number: '05',
    id: 'queue-02',
    title: 'Priority Detour',
    labName: 'Queue Lane',
    slug: 'queue-parking',
    tier: 'Intermediate',
    xp: 200,
    badgeBg: 'bg-accent-lavender',
  },
  {
    number: '06',
    id: 'queue-03',
    title: 'Gridlock',
    labName: 'Queue Lane',
    slug: 'queue-parking',
    tier: 'Boss',
    xp: 400,
    badgeBg: 'bg-accent-yellow',
  },
  {
    number: '07',
    id: 'binary-tree-01',
    title: 'Level Order Walk',
    labName: 'Binary Tree',
    slug: 'binary-tree',
    tier: 'Beginner',
    xp: 140,
    badgeBg: 'bg-accent-mint',
  },
  {
    number: '08',
    id: 'binary-tree-02',
    title: 'Mirror the Tree',
    labName: 'Binary Tree',
    slug: 'binary-tree',
    tier: 'Intermediate',
    xp: 240,
    badgeBg: 'bg-accent-pink',
  },
  {
    number: '09',
    id: 'binary-tree-03',
    title: 'Deepest Leaf',
    labName: 'Binary Tree',
    slug: 'binary-tree',
    tier: 'Boss',
    xp: 420,
    badgeBg: 'bg-accent-lavender',
  },
  {
    number: '10',
    id: 'bst-01',
    title: 'Find the Key',
    labName: 'Search Tree (BST)',
    slug: 'bst',
    tier: 'Beginner',
    xp: 150,
    badgeBg: 'bg-accent-yellow',
  },
  {
    number: '11',
    id: 'bst-02',
    title: 'Balanced Insert',
    labName: 'Search Tree (BST)',
    slug: 'bst',
    tier: 'Intermediate',
    xp: 260,
    badgeBg: 'bg-accent-mint',
  },
  {
    number: '12',
    id: 'bst-03',
    title: 'Delete the Root',
    labName: 'Search Tree (BST)',
    slug: 'bst',
    tier: 'Boss',
    xp: 450,
    badgeBg: 'bg-accent-pink',
  },
  {
    number: '13',
    id: 'hanoi-01',
    title: 'Three Disk Start',
    labName: 'Towers of Hanoi',
    slug: 'hanoi',
    tier: 'Beginner',
    xp: 160,
    badgeBg: 'bg-accent-lavender',
  },
  {
    number: '14',
    id: 'hanoi-02',
    title: 'Move in Minimum',
    labName: 'Towers of Hanoi',
    slug: 'hanoi',
    tier: 'Intermediate',
    xp: 300,
    badgeBg: 'bg-accent-yellow',
  },
  {
    number: '15',
    id: 'hanoi-03',
    title: 'Seven Disk Trial',
    labName: 'Towers of Hanoi',
    slug: 'hanoi',
    tier: 'Boss',
    xp: 600,
    badgeBg: 'bg-accent-mint',
  },
];

const FILTER_TABS: { label: 'All' | ChallengeTier; count: number }[] = [
  { label: 'All', count: 15 },
  { label: 'Beginner', count: 5 },
  { label: 'Intermediate', count: 5 },
  { label: 'Boss', count: 5 },
];

export default function GuidedChallengeArenaPage() {
  const [filter, setFilter] = useState<'All' | ChallengeTier>('All');

  const visibleChallenges = useMemo(() => {
    if (filter === 'All') return ARENA_CHALLENGES;
    return ARENA_CHALLENGES.filter((item) => item.tier === filter);
  }, [filter]);

  return (
    <div className="space-y-6">
      {/* Page Intro */}
      <header className="space-y-1.5">
        <span className="font-mono text-[10px] font-bold tracking-[1.7px] text-accent-indigo uppercase">
          TEST YOUR LOGIC
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-primary md:text-4xl">
          Challenge Arena
        </h1>
        <p className="max-w-xl font-sans text-xs leading-relaxed text-secondary md:text-sm">
          Short, focused problems designed to stretch your algorithmic thinking.
        </p>
      </header>

      {/* Filter Pills */}
      <div
        role="group"
        aria-label="Filter challenges by difficulty"
        className="flex flex-wrap gap-2"
      >
        {FILTER_TABS.map(({ label, count }) => {
          const isActive = filter === label;
          return (
            <button
              key={label}
              type="button"
              aria-pressed={isActive}
              onClick={() => setFilter(label)}
              className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3.5 py-1.5 font-subheading text-xs font-semibold transition ${
                isActive
                  ? 'bg-accent-lime text-on-accent shadow-brutal-sm'
                  : 'bg-surface text-primary hover:bg-surface-muted'
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[10px] font-bold">{count}</span>
            </button>
          );
        })}
      </div>

      {/* 2-Column Challenge Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {visibleChallenges.map((item) => (
          <Link
            key={item.id}
            href={`/case-studies/${item.slug}?mode=challenge`}
            className="group relative flex min-h-[126px] flex-col justify-between rounded-[17px] border-[2.5px] border-ink bg-surface p-3.5 shadow-brutal-md transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-brutal-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            <div className="flex items-start gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink font-mono text-xs font-bold text-on-accent ${item.badgeBg}`}
              >
                {item.number}
              </span>
              <div className="min-w-0 flex-1">
                <span className="block font-sans text-[11px] text-secondary">
                  {item.labName}
                </span>
                <h2 className="mt-0.5 font-display text-sm font-bold text-primary">
                  {item.title}
                </h2>
              </div>
            </div>

            <footer className="mt-4 flex items-center gap-2 pl-[52px]">
              <code className="rounded-full border border-ink px-2.5 py-0.5 font-mono text-[10px] font-bold text-primary">
                {item.tier}
              </code>
              <strong className="ml-auto font-mono text-xs font-bold text-primary">
                {item.xp} XP
              </strong>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-accent-lime text-on-accent transition group-hover:scale-105">
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              </span>
            </footer>
          </Link>
        ))}
      </div>
    </div>
  );
}
