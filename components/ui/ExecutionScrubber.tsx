'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
} from 'lucide-react';

export interface ExecutionScrubberProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  playbackSpeed: number;
  stepLabel?: string;
  speedOptions?: number[];
  disabled?: boolean;
  onStepChange: (step: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onReset?: () => void;
}

const DEFAULT_SPEEDS = [0.5, 1, 1.5, 2];

export function ExecutionScrubber({
  currentStep,
  totalSteps,
  isPlaying,
  playbackSpeed,
  stepLabel,
  speedOptions = DEFAULT_SPEEDS,
  disabled = false,
  onStepChange,
  onTogglePlay,
  onSpeedChange,
  onReset,
}: ExecutionScrubberProps) {
  const maxStep = Math.max(0, totalSteps - 1);
  const clampedStep = Math.min(Math.max(0, currentStep), maxStep);
  const hasSteps = totalSteps > 0;
  const progressPercent = maxStep > 0 ? (clampedStep / maxStep) * 100 : 0;

  const canStepBack = hasSteps && !disabled && clampedStep > 0;
  const canStepForward = hasSteps && !disabled && clampedStep < maxStep;

  return (
    <section
      aria-label="Execution timeline controls"
      className="rounded-2xl border-2 border-ink bg-surface p-4 text-primary shadow-brutal-md"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border-2 border-ink bg-surface-muted px-2.5 py-1 font-mono text-xs font-bold text-primary">
              STEP {hasSteps ? String(clampedStep + 1).padStart(2, '0') : '00'} /{' '}
              {String(totalSteps).padStart(2, '0')}
            </span>
            {stepLabel && (
              <span className="truncate font-mono text-xs font-medium text-secondary">
                {stepLabel}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Playback speed"
            className="flex flex-wrap items-center gap-1.5"
          >
            <span className="mr-1 font-mono text-xs font-bold text-secondary uppercase">
              Speed
            </span>
            {speedOptions.map((speed) => {
              const isSelected = playbackSpeed === speed;
              return (
                <button
                  key={speed}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSpeedChange(speed)}
                  aria-pressed={isSelected}
                  className={`min-h-[36px] min-w-[44px] rounded-lg border-2 border-ink px-2.5 py-1 font-mono text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-50 ${
                    isSelected
                      ? 'bg-accent-yellow text-on-accent shadow-brutal-sm'
                      : 'bg-surface text-primary hover:bg-surface-muted'
                  }`}
                >
                  {speed}x
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex h-8 items-center">
          <div className="h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-muted">
            <div
              className="h-full bg-accent-mint transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={maxStep}
            step={1}
            value={clampedStep}
            disabled={!hasSteps || disabled}
            aria-label="Scrub execution step"
            aria-valuemin={0}
            aria-valuemax={maxStep}
            aria-valuenow={clampedStep}
            onChange={(event) => onStepChange(Number(event.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <div
            aria-hidden="true"
            style={{ left: `calc(${progressPercent}% - 10px)` }}
            className="pointer-events-none absolute h-5 w-5 rounded-md border-2 border-ink bg-accent-lime shadow-brutal-sm transition-[left] duration-150"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canStepBack}
              onClick={() => onStepChange(0)}
              aria-label="Jump to first step"
              title="First step"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canStepBack}
              onClick={() => onStepChange(clampedStep - 1)}
              aria-label="Previous step"
              title="Previous step"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!hasSteps || disabled}
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause execution' : 'Play execution'}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border-2 border-ink bg-accent-lime px-4 py-2 font-sans text-sm font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!canStepForward}
              onClick={() => onStepChange(clampedStep + 1)}
              aria-label="Next step"
              title="Next step"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!canStepForward}
              onClick={() => onStepChange(maxStep)}
              aria-label="Jump to final step"
              title="Final step"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-ink bg-surface text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {onReset && (
            <button
              type="button"
              disabled={disabled}
              onClick={onReset}
              aria-label="Reset trace"
              className="flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-ink bg-surface-muted px-3.5 py-2 font-sans text-sm font-semibold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}