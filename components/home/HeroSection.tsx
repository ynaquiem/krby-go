'use client';

import React from 'react';
import { ArrowDownRight, Cpu, Layers, Sparkles, Swords, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export interface HeroSectionProps {
  onLaunchLab: () => void;
  onEnterArena: () => void;
  previewSlot: React.ReactNode;
}

const STAT_PILLS = [
  {
    label: '5 Interactive Labs',
    detail: 'Stack, Queue, Tree, BST, Hanoi',
    bg: 'bg-accent-yellow',
    icon: Layers,
  },
  {
    label: '15 Graded Challenges',
    detail: 'Auto-verified optimal moves',
    bg: 'bg-accent-mint',
    icon: Trophy,
  },
  {
    label: 'Live Call Stack & Trace',
    detail: 'Step-by-step execution',
    bg: 'bg-accent-sky',
    icon: Cpu,
  },
] as const;

export function HeroSection({
  onLaunchLab,
  onEnterArena,
  previewSlot,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="flex min-h-[calc(100dvh-4rem)] flex-col justify-center py-2 md:py-4"
    >
      <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border-[3px] border-ink bg-surface p-5 shadow-brutal-xl sm:p-8 lg:grid-cols-[3fr_2fr] lg:gap-10 lg:p-10">
        {/* Left Column: Copy, 3 Stat Pills, & Primary/Secondary CTAs */}
        <div className="flex flex-col items-start gap-6">
          <Badge
            variant="lavender"
            icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Interactive DSA Workbench • SCR-01
          </Badge>

          <div className="space-y-4">
            <h1
              id="hero-heading"
              className="font-display text-3xl font-extrabold tracking-tight text-primary sm:text-4xl xl:text-5xl"
            >
              See Data Structures{' '}
              <span className="inline-block rounded-2xl border-2 border-ink bg-accent-lime px-3 py-0.5 text-on-accent shadow-brutal-sm">
                Think
              </span>{' '}
              One Step at a Time.
            </h1>

            <p className="max-w-2xl font-sans text-base leading-relaxed text-secondary sm:text-lg">
              Manipulate LIFO parking stacks, FIFO toll queues, binary tree traversals,
              BST rotations, and recursive Towers of Hanoi with live memory frames and
              instant challenge grading.
            </p>
          </div>

          {/* 3 Tactile Stat Pills */}
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
            {STAT_PILLS.map(({ label, detail, bg, icon: Icon }) => (
              <div
                key={label}
                className={`flex items-start gap-2.5 rounded-2xl border-2 border-ink p-3 text-on-accent shadow-brutal-sm ${bg}`}
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="font-subheading text-xs font-extrabold leading-tight">
                    {label}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] font-semibold opacity-85">
                    {detail}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex w-full flex-col gap-3 pt-1 sm:w-auto sm:flex-row sm:flex-wrap">
            <Button
              size="lg"
              variant="primary" className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
              onClick={onLaunchLab}
              rightIcon={<ArrowDownRight className="h-5 w-5" aria-hidden="true" />}
            >
              Launch Learning Lab
            </Button>

            <Button
              size="lg"
              variant="surface"
              onClick={onEnterArena}
              leftIcon={<Swords className="h-5 w-5" aria-hidden="true" />}
            >
              Enter Challenge Arena
            </Button>
          </div>
        </div>

        {/* Right Column: Live MiniHanoiPreview Slot */}
        <div className="min-w-0 w-full">{previewSlot}</div>
      </div>
    </section>
  );
}