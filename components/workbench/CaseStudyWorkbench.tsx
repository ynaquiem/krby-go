'use client';

import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  Pause,
  Pencil,
  Play,
  RotateCcw,
} from 'lucide-react';
import type { CaseStudyMode } from '@/components/layout/CaseStudyHeader';
import { ProofModal, type ProofStep } from '@/components/layout/ProofModal';
import { ShortcutsModal } from '@/components/layout/ShortcutsModal';
import {
  openNicknameModal,
  PROFILE_UPDATED_EVENT,
  readStoredProfile,
} from '@/components/layout/WelcomeNicknameModal';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import type { ChallengeSpec } from '@/components/ui/ChallengeCard';

export interface TheoryViewConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  steps: { title: string; detail: string }[];
  invariantTitle?: string;
  invariantFormula: string;
  invariantHint?: string;
  algorithmName: string;
  proofSteps?: ProofStep[];
  timeComplexity?: { best: string; average: string; worst: string };
  spaceComplexity?: string;
  summary?: string;
}

export interface StagePlaybackProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  playbackSpeed: number;
  statusLabel?: string;
  speedOptions?: number[];
  onStepChange: (step: number) => void;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onReset: () => void;
}

export interface ChallengeWorkbenchProps {
  challenges: ChallengeSpec[];
  activeChallengeId: string;
  onSelectChallenge: (id: string) => void;
  onVerifyChallenge: () => void;
  result: { passed: boolean; message: string } | null;
  playerName: string;
  onPlayerNameChange: (name: string) => void;
}

export interface CaseStudyWorkbenchProps {
  header: React.ReactNode;
  mode?: CaseStudyMode;
  stageBgClass?: string;
  stageTitle?: string;
  banner?: React.ReactNode;
  canvas: React.ReactNode;
  controls?: React.ReactNode;
  inspector?: React.ReactNode;
  scrubber?: React.ReactNode;
  playback?: StagePlaybackProps;
  challengeConfig?: ChallengeWorkbenchProps;
  theoryConfig?: TheoryViewConfig;
  footer?: React.ReactNode;
  className?: string;
}

const DEFAULT_SPEEDS = [0.5, 1, 1.5, 2];

export function CaseStudyWorkbench({
  header,
  mode = 'explore',
  stageBgClass = 'bg-accent-lavender/35',
  stageTitle = 'LIVE STAGE',
  banner,
  canvas,
  controls,
  inspector,
  scrubber,
  playback,
  challengeConfig,
  theoryConfig,
  footer,
  className = '',
}: CaseStudyWorkbenchProps) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);

  const onPlayerNameChange = challengeConfig?.onPlayerNameChange;
  useEffect(() => {
    if (!onPlayerNameChange) return;
    const syncName = () => {
      const stored = readStoredProfile();
      if (stored?.playerName) {
        onPlayerNameChange(stored.playerName);
      }
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, syncName);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, syncName);
  }, [onPlayerNameChange]);

  const maxStep = playback ? Math.max(0, playback.totalSteps - 1) : 0;
  const clampedStep = playback ? Math.min(Math.max(0, playback.currentStep), maxStep) : 0;
  const progressPct =
    playback && playback.totalSteps > 1
      ? (clampedStep / maxStep) * 100
      : playback?.totalSteps === 1
      ? 100
      : 0;

  const renderLiveStageCard = () => (
    <div className="flex flex-col overflow-hidden rounded-3xl border-[3px] border-ink bg-surface shadow-brutal-md">
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-surface px-4 py-2.5">
        <span className="font-mono text-xs font-bold tracking-wider text-secondary uppercase">
          {stageTitle}
        </span>
        {playback && (
          <div className="flex items-center gap-2">
            <Badge variant="mint" className="font-mono text-xs">
              {playback.statusLabel ?? (playback.isPlaying ? 'Running' : 'Queued')}
            </Badge>
            <span className="font-mono text-[13px] font-bold text-secondary">
              STEP {playback.totalSteps > 0 ? clampedStep + 1 : 0}/{playback.totalSteps}
            </span>
          </div>
        )}
      </div>

      <div className={`p-4 md:p-6 ${stageBgClass}`}>{canvas}</div>

      {playback && (
        <div className="space-y-3 border-t-2 border-ink bg-surface px-4 py-3.5">
          <div className="flex items-center justify-between font-mono text-[13px]">
            <span className="font-bold text-primary">
              Step {playback.totalSteps > 0 ? clampedStep + 1 : 0} / {playback.totalSteps}
            </span>
            <span className="text-secondary">
              {playback.isPlaying ? 'Playing trace...' : 'Ready to begin'}
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full border-[1.5px] border-ink bg-surface-muted">
            <div
              className="h-full rounded-full bg-accent-indigo transition-[width] duration-150 motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-2">
              <Button
                variant="surface"
                size="icon"
                disabled={playback.totalSteps === 0 || clampedStep <= 0}
                onClick={() => playback.onStepChange(clampedStep - 1)}
                aria-label="Previous step"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                variant="primary"
                size="sm"
                className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
                disabled={playback.totalSteps === 0}
                onClick={playback.onTogglePlay}
                leftIcon={
                  playback.isPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  )
                }
              >
                {playback.isPlaying ? 'Pause' : 'Play'}
              </Button>
              <Button
                variant="surface"
                size="icon"
                disabled={playback.totalSteps === 0 || clampedStep >= maxStep}
                onClick={() => playback.onStepChange(clampedStep + 1)}
                aria-label="Next step"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <Button
              variant="surface"
              size="sm"
              onClick={playback.onReset}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Reset
            </Button>
          </div>
        </div>
      )}

      {!playback && scrubber && (
        <div className="border-t-2 border-ink bg-surface p-3">{scrubber}</div>
      )}
    </div>
  );

  const renderSpeedCard = () => {
    if (!playback) return null;
    const speeds = playback.speedOptions ?? DEFAULT_SPEEDS;
    return (
      <div className="space-y-3 rounded-3xl border-[3px] border-ink bg-surface p-4 shadow-brutal-md">
        <div className="flex items-center justify-between">
          <h3 className="font-subheading text-base font-bold text-primary">Speed</h3>
          <span className="font-mono text-[13px] font-bold text-secondary">
            {playback.playbackSpeed}x
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {speeds.map((spd) => {
            const active = playback.playbackSpeed === spd;
            return (
              <button
                key={spd}
                type="button"
                onClick={() => playback.onSpeedChange(spd)}
                className={`min-h-[42px] rounded-full border-2 border-ink font-mono text-[13px] font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                  active
                    ? 'bg-accent-lime text-on-accent shadow-brutal-sm'
                    : 'bg-surface text-primary hover:bg-surface-muted'
                }`}
              >
                {spd}x
              </button>
            );
          })}
        </div>
        <div className="rounded-full border-[1.5px] border-ink bg-surface-muted py-1 text-center font-mono text-xs font-bold text-primary">
          {playback.playbackSpeed}x
        </div>
      </div>
    );
  };

  return (
    <div className={`mx-auto flex w-full max-w-7xl flex-col gap-5 ${className}`}>
      {header}

      {banner && <div>{banner}</div>}

      {/* TAB 1: VISUALIZER */}
      {mode === 'explore' && (
        <>
          {controls && (
            <div className="rounded-3xl border-[3px] border-ink bg-surface p-4 shadow-brutal-md">
              {controls}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className={`min-w-0 ${inspector || playback ? 'lg:col-span-8' : 'lg:col-span-12'}`}>
              {renderLiveStageCard()}
            </div>

            {(inspector || playback) && (
              <aside aria-label="Algorithm inspector" className="min-w-0 space-y-4 lg:col-span-4">
                {renderSpeedCard()}
                {inspector}
              </aside>
            )}
          </div>
        </>
      )}

      {/* TAB 2: CHALLENGE */}
      {mode === 'challenge' && (
        <div className="space-y-5">
          {challengeConfig && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border-[3px] border-ink bg-accent-lavender/70 px-5 py-3.5 text-primary shadow-brutal-md">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-ink bg-accent-lime font-mono text-xs font-extrabold text-on-accent shadow-brutal-sm">
                  {challengeConfig.playerName.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="font-mono text-xs font-bold tracking-wider text-secondary uppercase">
                    CHALLENGE MODE
                  </p>
                  <p className="font-display text-base font-bold text-primary">
                    Playing as {challengeConfig.playerName}
                  </p>
                </div>
              </div>
              <Button
                variant="surface"
                size="sm"
                onClick={() => openNicknameModal('rename')}
                leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Edit name
              </Button>
            </div>
          )}

          {controls && (
            <div className="rounded-3xl border-[3px] border-ink bg-surface p-4 shadow-brutal-md">
              {controls}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">{renderLiveStageCard()}</div>

            <aside className="min-w-0 lg:col-span-4">
              {challengeConfig && (
                <div className="space-y-4 rounded-3xl border-[3px] border-ink bg-surface p-5 shadow-brutal-md">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-extrabold text-primary">Challenges</h2>
                    <span className="font-mono text-[13px] font-bold text-secondary">
                      {challengeConfig.challenges.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {challengeConfig.challenges.map((c) => {
                      const selected = c.id === challengeConfig.activeChallengeId;
                      const badgeTone =
                        c.difficulty === 'Beginner'
                          ? 'mint'
                          : c.difficulty === 'Intermediate'
                          ? 'yellow'
                          : 'coral';
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => challengeConfig.onSelectChallenge(c.id)}
                          className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-ink p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo ${
                            selected
                              ? 'bg-accent-yellow/30 shadow-brutal-sm'
                              : 'bg-canvas hover:bg-surface-muted'
                          }`}
                        >
                          <div className="min-w-0 space-y-1">
                            <Badge variant={badgeTone}>{c.difficulty}</Badge>
                            <p className="truncate font-subheading text-sm font-bold text-primary">
                              {c.title}
                            </p>
                            <p className="font-mono text-[13px] font-semibold text-secondary">+{c.xpReward} XP</p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const active =
                      challengeConfig.challenges.find(
                        (c) => c.id === challengeConfig.activeChallengeId
                      ) ?? challengeConfig.challenges[0];
                    if (!active) return null;
                    return (
                      <div className="space-y-3 border-t-2 border-ink/15 pt-3">
                        <p className="font-sans text-sm leading-relaxed text-secondary">
                          {active.prompt}
                        </p>
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full justify-center bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
                          onClick={challengeConfig.onVerifyChallenge}
                        >
                          Verify Solution
                        </Button>
                        {challengeConfig.result && (
                          <div
                            className={`rounded-xl border-2 border-ink px-3.5 py-2.5 font-subheading text-[13px] font-bold ${
                              challengeConfig.result.passed
                                ? 'bg-accent-mint text-on-accent'
                                : 'bg-surface-muted text-primary'
                            }`}
                          >
                            {challengeConfig.result.message}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}

      {/* TAB 3: THEORY & PROOF */}
      {mode === 'theory' && theoryConfig && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 rounded-3xl border-[3px] border-ink bg-surface p-6 shadow-brutal-md lg:col-span-8">
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-extrabold text-primary md:text-3xl">
                {theoryConfig.title}
              </h2>
              <p className="font-sans text-sm text-secondary">{theoryConfig.subtitle}</p>
            </div>

            <ol className="divide-y-2 divide-ink/15 border-y-2 border-ink/15">
              {theoryConfig.steps.map((st, idx) => (
                <li key={st.title} className="flex items-start gap-3.5 py-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-accent-yellow font-mono text-xs font-extrabold text-on-accent">
                    {idx + 1}
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="font-subheading text-base font-bold text-primary">{st.title}</h3>
                    <p className="font-sans text-sm leading-relaxed text-secondary">{st.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div>
              <Button
                variant="primary"
                size="sm"
                className="bg-[var(--accent-lime)] text-[var(--text-on-accent)]"
                onClick={() => setProofOpen(true)}
              >
                View Proof
              </Button>
            </div>
          </div>

          <aside className="flex flex-col justify-between space-y-4 rounded-3xl border-[3px] border-ink bg-surface-muted p-6 shadow-brutal-md lg:col-span-4">
            <div className="space-y-2">
              <p className="font-mono text-xs font-extrabold tracking-widest text-accent-indigo uppercase">
                {theoryConfig.invariantTitle ?? 'INVARIANT'}
              </p>
              <p className="font-mono text-base font-extrabold text-primary">
                {theoryConfig.invariantFormula}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setProofOpen(true)}
              className="flex min-h-[210px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-ink/40 bg-surface/60 p-6 text-center transition hover:border-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
            >
              <FlaskConical className="h-7 w-7 text-secondary" aria-hidden="true" />
              <p className="font-sans text-sm font-medium text-secondary">
                {theoryConfig.invariantHint ?? 'Open the proof to inspect each logical step.'}
              </p>
            </button>
          </aside>
        </div>
      )}

      {/* KEYBOARD SHORTCUT BAR */}
      {footer ?? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-surface px-4 py-2.5 shadow-brutal-sm">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-sans text-[13px] text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded-md border-[1.5px] border-ink bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                Space
              </kbd>
              <span>Play / Pause</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded-md border-[1.5px] border-ink bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                Right
              </kbd>
              <span>Step Next</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded-md border-[1.5px] border-ink bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                Left
              </kbd>
              <span>Step Prev</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded-md border-[1.5px] border-ink bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                R
              </kbd>
              <span>Reset</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="min-h-[38px] rounded-full border-2 border-ink bg-surface px-3.5 py-1.5 font-mono text-xs font-bold text-primary transition hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
          >
            View all
          </button>
        </div>
      )}

      <ShortcutsModal isOpen={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      {theoryConfig && (
        <ProofModal
          isOpen={proofOpen}
          onClose={() => setProofOpen(false)}
          algorithmName={theoryConfig.algorithmName}
          invariant={theoryConfig.invariantFormula}
          steps={theoryConfig.proofSteps}
          timeComplexity={theoryConfig.timeComplexity}
          spaceComplexity={theoryConfig.spaceComplexity}
          summary={theoryConfig.summary}
        />
      )}
    </div>
  );
}
