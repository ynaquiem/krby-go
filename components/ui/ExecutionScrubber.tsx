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
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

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

// UI plan: playback runs from 0.5x to 3x.
const DEFAULT_SPEEDS = [0.5, 1, 1.5, 2, 3];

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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <Badge variant="default" font-mono>
              STEP {hasSteps ? String(clampedStep + 1).padStart(2, '0') : '00'} /{' '}
              {String(totalSteps).padStart(2, '0')}
            </Badge>
            {stepLabel && (
              <span className="truncate font-mono text-xs font-medium text-secondary">
                {stepLabel}
              </span>
            )}
          </div>

          <div role="group" aria-label="Playback speed" className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-subheading text-sm font-semibold text-secondary">Speed</span>
            {speedOptions.map((speed) => {
              const isSelected = playbackSpeed === speed;
              return (
                <button
                  key={speed}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSpeedChange(speed)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] min-w-[48px] rounded-full border-2 border-ink px-3 py-1 font-mono text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo disabled:pointer-events-none disabled:opacity-50 ${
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

        {/* Pill track + round thumb. The native range input sits on top, invisible but focusable. */}
        <div className="relative flex h-8 items-center">
          <div className="h-4 w-full overflow-hidden rounded-full border-2 border-ink bg-surface-muted">
            <div
              className="h-full rounded-full bg-accent-indigo transition-[width] duration-150 motion-reduce:transition-none"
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
            aria-valuetext={`Step ${hasSteps ? clampedStep + 1 : 0} of ${totalSteps}`}
            onChange={(event) => onStepChange(Number(event.target.value))}
            className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          <div
            aria-hidden="true"
            style={{ left: `calc((100% - 24px) * ${progressPercent / 100})` }}
            className="pointer-events-none absolute h-6 w-6 rounded-full border-2 border-ink bg-accent-yellow shadow-brutal-sm transition-[left] duration-150 motion-reduce:transition-none peer-focus-visible:ring-4 peer-focus-visible:ring-accent-indigo"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="surface"
              size="icon"
              disabled={!canStepBack}
              onClick={() => onStepChange(0)}
              aria-label="Jump to first step"
              title="First step"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="surface"
              size="icon"
              disabled={!canStepBack}
              onClick={() => onStepChange(clampedStep - 1)}
              aria-label="Previous step"
              title="Previous step"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button
              variant="primary"
              className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
              disabled={!hasSteps || disabled}
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause execution' : 'Play execution'}
              leftIcon={
                isPlaying ? (
                  <Pause className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4" aria-hidden="true" />
                )
              }
            >
              {isPlaying ? 'Pause' : 'Play'}
            </Button>
            <Button
              variant="surface"
              size="icon"
              disabled={!canStepForward}
              onClick={() => onStepChange(clampedStep + 1)}
              aria-label="Next step"
              title="Next step"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Button>
            <Button
              variant="surface"
              size="icon"
              disabled={!canStepForward}
              onClick={() => onStepChange(maxStep)}
              aria-label="Jump to final step"
              title="Final step"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {onReset && (
            <Button
              variant="primary"
              disabled={disabled}
              onClick={onReset}
              aria-label="Reset trace"
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Reset
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}