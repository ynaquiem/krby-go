'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Flame,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  LabProgressChart,
  type ModuleProgressPoint,
} from '@/components/dashboard/LabProgressChart';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SkeletonCard } from '@/components/ui/SkeletonCard';

export interface DashboardModuleRecord extends ModuleProgressPoint {
  category: 'linear' | 'trees' | 'recursion';
  status: 'completed' | 'in-progress' | 'not-started';
  xpEarned: number;
  lastPracticedLabel: string;
}

const DEFAULT_MODULES: DashboardModuleRecord[] = [
  {
    moduleId: 'stack-parking',
    moduleName: 'LIFO Parking Stack',
    shortLabel: 'Stack',
    category: 'linear',
    completedChallenges: 3,
    totalChallenges: 3,
    completionPct: 100,
    bestEfficiencyPct: 96,
    status: 'completed',
    xpEarned: 300,
    lastPracticedLabel: 'Today',
  },
  {
    moduleId: 'queue-parking',
    moduleName: 'FIFO Parking Queue',
    shortLabel: 'Queue',
    category: 'linear',
    completedChallenges: 2,
    totalChallenges: 3,
    completionPct: 67,
    bestEfficiencyPct: 88,
    status: 'in-progress',
    xpEarned: 200,
    lastPracticedLabel: 'Yesterday',
  },
  {
    moduleId: 'binary-tree',
    moduleName: 'Binary Tree & AST Traversals',
    shortLabel: 'Binary Tree',
    category: 'trees',
    completedChallenges: 2,
    totalChallenges: 3,
    completionPct: 67,
    bestEfficiencyPct: 92,
    status: 'in-progress',
    xpEarned: 220,
    lastPracticedLabel: '2 days ago',
  },
  {
    moduleId: 'bst',
    moduleName: 'Binary Search Tree (BST)',
    shortLabel: 'BST',
    category: 'trees',
    completedChallenges: 1,
    totalChallenges: 3,
    completionPct: 33,
    bestEfficiencyPct: 84,
    status: 'in-progress',
    xpEarned: 100,
    lastPracticedLabel: '4 days ago',
  },
  {
    moduleId: 'hanoi',
    moduleName: 'Towers of Hanoi Recursion',
    shortLabel: 'Hanoi',
    category: 'recursion',
    completedChallenges: 3,
    totalChallenges: 3,
    completionPct: 100,
    bestEfficiencyPct: 100,
    status: 'completed',
    xpEarned: 350,
    lastPracticedLabel: 'Today',
  },
];

const STATUS_BADGE: Record<
  DashboardModuleRecord['status'],
  { label: string; variant: BadgeVariant }
> = {
  completed: { label: 'Mastered', variant: 'lime' },
  'in-progress': { label: 'In Progress', variant: 'yellow' },
  'not-started': { label: 'Not Started', variant: 'muted' },
};

export interface DashboardPageProps {
  isProfileLoaded?: boolean;
  modules?: DashboardModuleRecord[];
}

export default function DashboardPage({
  isProfileLoaded = true,
  modules = DEFAULT_MODULES,
}: DashboardPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'linear' | 'trees' | 'recursion'>(
    'all'
  );
  const [statusFilter, setStatusFilter] = useState<'all' | DashboardModuleRecord['status']>('all');

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return modules.filter((mod) => {
      const matchesCategory = categoryFilter === 'all' || mod.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || mod.status === statusFilter;
      const matchesQuery =
        q.length === 0 ||
        mod.moduleName.toLowerCase().includes(q) ||
        mod.shortLabel.toLowerCase().includes(q);
      return matchesCategory && matchesStatus && matchesQuery;
    });
  }, [modules, searchQuery, categoryFilter, statusFilter]);

  const summary = useMemo(() => {
    const totalXp = modules.reduce((sum, m) => sum + m.xpEarned, 0);
    const totalSolved = modules.reduce((sum, m) => sum + m.completedChallenges, 0);
    const totalChallenges = modules.reduce((sum, m) => sum + m.totalChallenges, 0);
    const avgEfficiency = Math.round(
      modules.reduce((sum, m) => sum + m.bestEfficiencyPct, 0) / Math.max(1, modules.length)
    );
    return { totalXp, totalSolved, totalChallenges, avgEfficiency };
  }, [modules]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || categoryFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      {/* Header Banner */}
      <header className="flex flex-col justify-between gap-4 rounded-3xl border-[3px] border-ink bg-surface p-5 shadow-brutal-lg md:flex-row md:items-center md:p-6">
        <div className="space-y-1.5">
          <Badge variant="lavender" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Learner Analytics (SCR-06)
          </Badge>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-primary md:text-3xl">
            Your DSA.LAB Progress
          </h1>
          <p className="font-sans text-sm text-secondary">
            Track challenge completion, optimal move efficiency, and XP across every case study lab.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/challenges">
            <Button variant="lime" rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}>
              Challenge Arena
            </Button>
          </Link>
          <Link href="/leaderboard">
            <Button variant="surface" rightIcon={<Award className="h-4 w-4" aria-hidden="true" />}>
              Leaderboard
            </Button>
          </Link>
        </div>
      </header>

      {!isProfileLoaded ? (
        <>
          <section aria-label="Loading progress summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SkeletonCard variant="card" />
            <SkeletonCard variant="card" />
            <SkeletonCard variant="card" />
          </section>
          <SkeletonCard variant="chart" />
        </>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <section aria-label="Progress summary" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase text-secondary">
                  Challenges Solved
                </span>
                <CheckCircle2 className="h-5 w-5 text-accent-indigo" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-primary">
                {summary.totalSolved}
                <span className="text-lg font-bold text-secondary"> / {summary.totalChallenges}</span>
              </p>
            </div>

            <div className="rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase text-secondary">
                  Avg. Optimal Efficiency
                </span>
                <Flame className="h-5 w-5 text-accent-coral" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-primary">
                {summary.avgEfficiency}%
              </p>
            </div>

            <div className="rounded-2xl border-2 border-ink bg-accent-yellow p-4 text-on-accent shadow-brutal-md">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold uppercase">Total XP Earned</span>
                <Award className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold">{summary.totalXp} XP</p>
            </div>
          </section>

          {/* Filter & Search Toolbar */}
          <section
            aria-label="Filter modules"
            className="flex flex-col gap-3 rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-sm lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="relative min-w-0 flex-1 max-w-md">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-secondary"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search modules (e.g. Stack, BST, Hanoi)..."
                aria-label="Search modules"
                className="min-h-[44px] w-full rounded-xl border-2 border-ink bg-surface-muted pl-10 pr-3 font-sans text-sm text-primary placeholder:text-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', 'All Topics'],
                  ['linear', 'Linear'],
                  ['trees', 'Trees'],
                  ['recursion', 'Recursion'],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  size="sm"
                  variant={categoryFilter === id ? 'primary' : 'surface'}
                  onClick={() => setCategoryFilter(id)}
                >
                  {label}
                </Button>
              ))}

              <select
                aria-label="Filter by completion status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="min-h-[38px] rounded-xl border-2 border-ink bg-surface-muted px-3 font-sans text-xs font-bold text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Mastered</option>
                <option value="in-progress">In Progress</option>
                <option value="not-started">Not Started</option>
              </select>

              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={resetFilters}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Clear
                </Button>
              )}
            </div>
          </section>

          {/* Recharts Analytics Chart */}
          <LabProgressChart data={filteredModules} />

          {/* Per-Module Breakdown Grid */}
          <section aria-label="Module breakdown" className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredModules.map((mod) => {
              const badge = STATUS_BADGE[mod.status];
              return (
                <article
                  key={mod.moduleId}
                  className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-subheading text-base font-bold text-primary">
                        {mod.moduleName}
                      </h3>
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-secondary">
                      <span>
                        Solved: <strong className="text-primary">{mod.completedChallenges}</strong>/
                        {mod.totalChallenges}
                      </span>
                      <span>•</span>
                      <span>
                        Efficiency: <strong className="text-primary">{mod.bestEfficiencyPct}%</strong>
                      </span>
                      <span>•</span>
                      <span>
                        Earned: <strong className="text-primary">{mod.xpEarned} XP</strong>
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div
                      role="progressbar"
                      aria-label={`${mod.moduleName} completion`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={mod.completionPct}
                      className="h-3 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-muted"
                    >
                      <div
                        className="h-full bg-accent-indigo transition-all"
                        style={{ width: `${mod.completionPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-ink/15 pt-3">
                    <span className="font-mono text-xs text-secondary">
                      Last active: {mod.lastPracticedLabel}
                    </span>
                    <Link href={`/case-studies/${mod.moduleId}`}>
                      <Button
                        size="sm"
                        variant="surface"
                        rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
                      >
                        Open Lab
                      </Button>
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}