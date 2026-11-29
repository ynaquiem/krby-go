'use client';

import React, { useId } from 'react';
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

export interface ModuleProgressPoint {
  moduleId: CaseStudySlug;
  moduleName: string;
  shortLabel: string;
  completedChallenges: number;
  totalChallenges: number;
  completionPct: number;
  bestEfficiencyPct: number;
}

export interface LabProgressChartProps {
  data: ModuleProgressPoint[];
  metric?: 'completion' | 'both';
  className?: string;
}

export function LabProgressChart({
  data,
  metric = 'both',
  className = '',
}: LabProgressChartProps) {
  const headingId = useId();

  if (data.length === 0) {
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
            Challenge completion percentage vs. optimal efficiency score per data structure
          </p>
        </div>
      </div>

      <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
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
                name="Best Efficiency (%)"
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