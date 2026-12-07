'use client';

import React, { useId, useMemo, useSyncExternalStore } from 'react'; // CHANGED: added useMemo, useSyncExternalStore
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CaseStudySlug } from '@/core/types/dsa.types';
// ADDED: imports for live data
import { getChallengesByCaseStudy } from '@/core/dsa/challengeGrader';
import { useLearnerProgress } from '@/hooks/useLearnerProgress';

export interface ModuleProgressPoint {
  moduleId: CaseStudySlug;
  moduleName: string;
  shortLabel: string;
  completedChallenges: number;
  totalChallenges: number;
  completionPct: number;
  bestEfficiencyPct: number; // CHANGED: now holds XP-earned %, name kept so the type doesn't change
}

export interface LabProgressChartProps {
  data?: ModuleProgressPoint[]; // CHANGED: now optional; omit to use live learner state
  metric?: 'completion' | 'both';
  className?: string;
}

// ADDED: the five case studies, in display order
const MODULES: readonly { id: CaseStudySlug; name: string; short: string }[] = [
  { id: 'stack-parking', name: 'Stack Parking', short: 'Stack' },
  { id: 'queue-parking', name: 'Queue Parking', short: 'Queue' },
  { id: 'binary-tree', name: 'Binary Tree', short: 'Tree' },
  { id: 'bst', name: 'Binary Search Tree', short: 'BST' },
  { id: 'hanoi', name: 'Towers of Hanoi', short: 'Hanoi' },
];

// ADDED: pure function that builds the module rows from completions (exported for unit tests)
// completionPct     = unique challenges completed / challenges in the module
// bestEfficiencyPct = XP of completed challenges / total XP in the module
export function buildModuleProgress(
  completions: readonly { challengeId: string }[]
): ModuleProgressPoint[] {
  const done = new Set(completions.map((c) => c.challengeId)); // Set: repeat completions count once

  return MODULES.map(({ id, name, short }) => {
    const challenges = getChallengesByCaseStudy(id);
    const completed = challenges.filter((c) => done.has(c.id));
    const totalXp = challenges.reduce((sum, c) => sum + c.xpReward, 0);
    const earnedXp = completed.reduce((sum, c) => sum + c.xpReward, 0);

    return {
      moduleId: id,
      moduleName: name,
      shortLabel: short,
      completedChallenges: completed.length,
      totalChallenges: challenges.length,
      completionPct: challenges.length
        ? Math.round((completed.length / challenges.length) * 100)
        : 0,
      bestEfficiencyPct: totalXp ? Math.round((earnedXp / totalXp) * 100) : 0,
    };
  });
}

export function LabProgressChart({
  data,
  metric = 'both',
  className = '',
}: LabProgressChartProps) {
  const headingId = useId();

  // ADDED: false on the server and during hydration, true once mounted (no flicker)
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  // ADDED: live learner state (hooks must be called unconditionally)
  const { profile } = useLearnerProgress();
  const { challengeCompletions } = profile;

  // ADDED: recompute only when completions change
  const liveData = useMemo(
    () => buildModuleProgress(challengeCompletions),
    [challengeCompletions]
  );

  // ADDED: explicit `data` prop wins; otherwise use live data
  const chartData = data ?? liveData;
  const usingLive = data === undefined;

  // ADDED: same-height placeholder until localStorage is read (no hydration flicker)
  if (usingLive && !isHydrated) {
    return (
      <div
        aria-busy="true"
        className={`min-h-[280px] animate-pulse rounded-2xl border-2 border-ink bg-surface-muted ${className}`}
      />
    );
  }

  // ADDED: starter state when nothing is completed yet
  if (usingLive && challengeCompletions.length === 0) {
    return (
      <div
        className={`flex min-h-[280px] flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-6 text-center ${className}`}
      >
        <p className="font-display text-base font-bold text-primary">
          Your progress starts here
        </p>
        <p className="font-sans text-sm font-semibold text-secondary">
          Complete a challenge in any case study to see your module mastery.
        </p>
      </div>
    );
  }

  if (chartData.length === 0) { // CHANGED: was data.length
    return (
      <div
        className={`flex min-h-[280px] items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-6 text-center ${className}`}
      >
        <p className="font-sans text-sm font-semibold text-secondary">
          No module analytics match the current filter.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className={`rounded-2xl border-2 border-ink bg-surface p-4 shadow-brutal-md md:p-5 ${className}`}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id={headingId} className="font-display text-lg font-bold text-primary">
            Module Mastery &amp; Completion
          </h2>
          <p className="font-sans text-xs text-secondary">
            {/* CHANGED: was "optimal efficiency score" */}
            Challenge completion percentage vs. XP earned per data structure
          </p>
        </div>
      </div>

      <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData} // CHANGED: was `data`
            margin={{ top: 12, right: 16, left: -12, bottom: 8 }}
            barGap={6}
          >
            <CartesianGrid
              strokeDasharray="4 4"
              vertical={false}
              stroke="var(--border-ink)"
              strokeOpacity={0.2}
            />
            <XAxis
              dataKey="shortLabel"
              tick={{ fill: 'var(--text-primary)', fontSize: 12, fontWeight: 700 }}
              axisLine={{ stroke: 'var(--border-ink)', strokeWidth: 2 }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              unit="%"
              tick={{ fill: 'var(--text-secondary)', fontSize: 11, fontWeight: 600 }}
              axisLine={{ stroke: 'var(--border-ink)', strokeWidth: 2 }}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'var(--bg-surface-muted)', opacity: 0.6 }}
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                border: '2px solid var(--border-ink)',
                borderRadius: '14px',
                boxShadow: '3px 3px 0px 0px var(--border-ink)',
                color: 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: 600,
              }}
              formatter={(value, name) => [`${value}%`, String(name)]}
            />
            <Legend
              wrapperStyle={{
                paddingTop: '12px',
                fontSize: '12px',
                fontWeight: 700,
              }}
            />
            <Bar
              dataKey="completionPct"
              name="Completion (%)"
              fill="var(--accent-indigo)"
              stroke="var(--border-ink)"
              strokeWidth={2}
              radius={[8, 8, 0, 0]}
              maxBarSize={42}
            />
            {metric === 'both' && (
              <Bar
                dataKey="bestEfficiencyPct"
                name="XP Earned (%)" // CHANGED: was "Best Efficiency (%)"
                fill="var(--accent-mint)"
                stroke="var(--border-ink)"
                strokeWidth={2}
                radius={[8, 8, 0, 0]}
                maxBarSize={42}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}