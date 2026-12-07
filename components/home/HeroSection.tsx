'use client';

import React from 'react';

export interface HeroSectionProps {
  onLaunchLab: () => void;
  onEnterArena: () => void;
  previewSlot: React.ReactNode;
}

const HERO_PILLS = [
  '5 Interactive Labs',
  '15 Guided Challenges',
  '0 Login Walls',
] as const;

export function HeroSection({
  onLaunchLab,
  onEnterArena,
  previewSlot,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-[24px] border-[2.5px] border-ink bg-surface p-6 shadow-brutal-lg sm:p-10 lg:p-12"
    >
      {/* Decorative Bottom-Left Yellow Ring */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-24 h-56 w-56 rounded-full border-[32px] border-accent-yellow opacity-90"
      />

      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        {/* Left Column */}
        <div className="flex flex-col items-start">

          <h1
            id="hero-heading"
            className="flex flex-col items-start gap-1.5 font-display text-3xl font-bold uppercase leading-[1.02] tracking-[-1.5px] text-primary sm:text-4xl xl:text-[44px]"
          >
            <span>SEE</span>
            <span className="inline-block border-2 border-ink bg-accent-indigo px-3 py-1 text-white shadow-brutal-sm">
              ALGORITHMS
            </span>
            <span>THINK.</span>
            <span className="inline-block border-2 border-ink bg-accent-yellow px-3 py-1 text-on-accent shadow-brutal-sm">
              STEP BY STEP.
            </span>
          </h1>

          {/* Primary & Secondary CTAs */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLaunchLab}
              className="min-h-[42px] rounded-full border-2 border-ink bg-accent-lime px-5 py-2 font-subheading text-xs font-semibold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              Launch Learning Lab
            </button>

            <button
              type="button"
              onClick={onEnterArena}
              className="min-h-[42px] rounded-full border-2 border-ink bg-surface px-5 py-2 font-subheading text-xs font-semibold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              Enter Challenge Arena
            </button>
          </div>

          {/* 3 Compact Pill Chips */}
          <div className="mt-5 flex flex-wrap gap-2">
            {HERO_PILLS.map((pill) => (
              <span
                key={pill}
                className="rounded-full border-[1.5px] border-ink bg-canvas px-3.5 py-1.5 font-subheading text-xs font-semibold text-primary"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Right Column: Tilted Demo Window Slot */}
        <div className="min-w-0 w-full">{previewSlot}</div>
      </div>
    </section>
  );
}
