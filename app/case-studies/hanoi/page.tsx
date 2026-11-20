/**
 * REMINDER NOTE:
 * - The full modular layout requires `@/hooks/useSimulationPlayer`, `@/hooks/useLearnerProgress`,
 *   `CaseStudyWorkbench`, `HanoiBoardView`, `HanoiVictoryModal`, `HanoiTheoryModal`, and `ExecutionScrubber`.
 * - Keep this self-contained `app/case-studies/hanoi/page.tsx` so you don't have to create 9 extra files
 *   or conflict with Tricia's merged `<Toast />` and `<Modal />` primitives.
 * - Includes `?challengeId=` and `?disks=` URL query param support out of the box!
 */
'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Toast } from '@/components/ui/Toast';
import {
  TowersOfHanoiGame,
  MIN_HANOI_DISKS,
  MAX_HANOI_DISKS,
  HANOI_TRACER_LINES,
} from '@/core/dsa/towersOfHanoi';
import { verifyChallenge, getChallengesByCaseStudy } from '@/core/dsa/challengeGrader';
import {
  publishChallengeScore,
  resendChallengeScorePayload,
  type QueuedChallengeScorePayload,
} from '@/lib/submitChallengeScore';
import { fetchWithClientId } from '@/lib/apiClient';
import type { HanoiMove, HanoiRodId } from '@/core/types/dsa.types';

const RODS: HanoiRodId[] = ['A', 'B', 'C'];
const OFFLINE_QUEUE_KEY = 'dsa_hanoi_offline_challenge_queue';

const DISK_COLORS = [
  'bg-accent-lime',
  'bg-accent-sky',
  'bg-accent-yellow',
  'bg-accent-lavender',
  'bg-accent-mint',
  'bg-accent-coral',
  'bg-accent-indigo text-white',
];

function getOrCreateProfile(): { clientId: string; playerName: string } {
  if (typeof window === 'undefined') return { clientId: 'server', playerName: 'Guest Engineer' };
  let clientId = localStorage.getItem('dsa_client_id');
  if (!clientId) {
    clientId = `client_${crypto.randomUUID()}`;
    localStorage.setItem('dsa_client_id', clientId);
  }
  const playerName = localStorage.getItem('dsa_player_name') || 'Guest Engineer';
  return { clientId, playerName };
}

function resolveInitialDiskCount(challengeParam: string | null, disksParam: string | null): number {
  if (challengeParam === 'hanoi-beginner-1') return 3;
  if (challengeParam === 'hanoi-intermediate-1') return 4;
  if (challengeParam === 'hanoi-boss-1') return 5;
  const parsed = Number(disksParam);
  if (Number.isInteger(parsed) && parsed >= MIN_HANOI_DISKS && parsed <= MAX_HANOI_DISKS) {
    return parsed;
  }
  return 3;
}

function HanoiWorkbenchContent() {
  const searchParams = useSearchParams();
  const initialDiskCount = useMemo(
    () => resolveInitialDiskCount(searchParams.get('challengeId'), searchParams.get('disks')),
    [searchParams]
  );

  const [diskCount, setDiskCount] = useState<number>(initialDiskCount);
  const [mode, setMode] = useState<'play' | 'trace'>('play');
  const [playerName, setPlayerName] = useState<string>('Guest Engineer');
  const [clientId, setClientId] = useState<string>('');

  const gameRef = useRef<TowersOfHanoiGame>(new TowersOfHanoiGame(initialDiskCount));
  const [rods, setRods] = useState<Record<HanoiRodId, number[]>>(() =>
    new TowersOfHanoiGame(initialDiskCount).getRods()
  );
  const [movesUsed, setMovesUsed] = useState<number>(0);
  const [selectedRod, setSelectedRod] = useState<HanoiRodId | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [solvedModalOpen, setSolvedModalOpen] = useState<boolean>(false);
  const [lastResultBanner, setLastResultBanner] = useState<string | null>(null);

  const [traceSteps, setTraceSteps] = useState<HanoiMove[]>(() =>
    initialDiskCount <= 5 ? TowersOfHanoiGame.generateOptimalSolution(initialDiskCount) : []
  );
  const [traceIdx, setTraceIdx] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const hanoiChallenges = useMemo(() => getChallengesByCaseStudy('hanoi'), []);
  const activeChallenge = useMemo(
    () =>
      hanoiChallenges.find(
        (c) =>
          (c.id === 'hanoi-beginner-1' && diskCount === 3) ||
          (c.id === 'hanoi-intermediate-1' && diskCount === 4) ||
          (c.id === 'hanoi-boss-1' && diskCount === 5)
      ),
    [hanoiChallenges, diskCount]
  );

  // Hydrate profile & flush offline queue asynchronously
  useEffect(() => {
    let active = true;
    const hydrateAndSync = async () => {
      const profile = getOrCreateProfile();
      if (!active) return;
      setClientId(profile.clientId);
      setPlayerName(profile.playerName);

      const rawQueue = localStorage.getItem(OFFLINE_QUEUE_KEY);
      if (!rawQueue) return;

      try {
        const items: QueuedChallengeScorePayload[] = JSON.parse(rawQueue);
        if (items.length === 0) return;

        const remaining: QueuedChallengeScorePayload[] = [];
        for (const item of items) {
          const res = await resendChallengeScorePayload(item);
          if (!res) remaining.push(item);
        }
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
        if (active && remaining.length < items.length) {
          setToast({ message: 'Synced queued offline challenge score!', type: 'success' });
          window.dispatchEvent(new CustomEvent('dsa:queue-flushed'));
        }
      } catch {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
      }
    };

    void hydrateAndSync();
    return () => {
      active = false;
    };
  }, []);

  // Elapsed timer during interactive play
  useEffect(() => {
    if (!timerRunning || mode !== 'play') return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning, mode]);

  // Auto-playback timer during trace mode
  useEffect(() => {
    if (!isAutoPlaying || mode !== 'trace') return;
    const id = setInterval(() => {
      setTraceIdx((prev) => {
        if (prev >= traceSteps.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 650);
    return () => clearInterval(id);
  }, [isAutoPlaying, mode, traceSteps.length]);

  const resetPuzzle = useCallback((nextDiskCount: number) => {
    const g = new TowersOfHanoiGame(nextDiskCount);
    gameRef.current = g;
    setDiskCount(nextDiskCount);
    setRods(g.getRods());
    setMovesUsed(0);
    setSelectedRod(null);
    setElapsedSeconds(0);
    setTimerRunning(false);
    setIsAutoPlaying(false);
    setTraceIdx(0);
    setLastResultBanner(null);

    if (nextDiskCount <= 5) {
      setTraceSteps(TowersOfHanoiGame.generateOptimalSolution(nextDiskCount));
    } else {
      setTraceSteps([]);
      setMode('play');
    }
  }, []);

  const handleSolveSubmission = useCallback(
    async (finalMoves: number, finalSeconds: number) => {
      const cleanName = playerName.trim() || 'Guest Engineer';
      localStorage.setItem('dsa_player_name', cleanName);

      try {
        await fetchWithClientId('/api/scores', clientId, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId,
            playerName: cleanName,
            diskCount,
            movesUsed: finalMoves,
            durationSeconds: Math.max(1, finalSeconds),
          }),
        });
      } catch {
        // Non-blocking if offline
      }

      if (activeChallenge) {
        const verdict = verifyChallenge(activeChallenge.id, {
          caseStudy: 'hanoi',
          diskCount,
          movesUsed: finalMoves,
          rods: gameRef.current.getRods(),
        });

        if (verdict.passed) {
          const result = await publishChallengeScore({
            profile: { clientId, playerName: cleanName },
            challenge: activeChallenge,
            movesUsed: finalMoves,
            durationSeconds: Math.max(1, finalSeconds),
            onQueue: (payload) => {
              const existing: QueuedChallengeScorePayload[] = JSON.parse(
                localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]'
              );
              existing.push(payload);
              localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(existing));
            },
          });
          setLastResultBanner(
            result.queuedOffline
              ? `${verdict.feedback} (+${verdict.xpEarned} XP queued for sync)`
              : `${verdict.feedback} (+${verdict.xpEarned} XP saved!)`
          );
        } else {
          setLastResultBanner(verdict.feedback);
        }
      } else {
        setLastResultBanner(`Solved ${diskCount}-disk puzzle in ${finalMoves} moves!`);
      }

      setSolvedModalOpen(true);
    },
    [activeChallenge, clientId, diskCount, playerName]
  );

  const handleRodClick = (rod: HanoiRodId) => {
    if (mode !== 'play') return;

    if (selectedRod === null) {
      if (rods[rod].length === 0) {
        setToast({ message: `Peg ${rod} has no disks to pick up.`, type: 'info' });
        return;
      }
      setSelectedRod(rod);
      if (!timerRunning) setTimerRunning(true);
      return;
    }

    if (selectedRod === rod) {
      setSelectedRod(null);
      return;
    }

    const res = gameRef.current.moveDisk(selectedRod, rod);
    setSelectedRod(null);

    if (!res.ok) {
      setToast({ message: res.error || 'Illegal move.', type: 'error' });
      return;
    }

    const updatedRods = gameRef.current.getRods();
    const updatedMoves = gameRef.current.getMoveCount();
    setRods(updatedRods);
    setMovesUsed(updatedMoves);

    if (gameRef.current.isSolved()) {
      setTimerRunning(false);
      void handleSolveSubmission(updatedMoves, elapsedSeconds);
    }
  };

  const currentTrace = traceSteps[traceIdx] ?? null;
  const displayedRods = mode === 'trace' && currentTrace ? currentTrace.rodsSnapshot : rods;
  const optimalCount = Math.pow(2, diskCount) - 1;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="lime">RECURSION & CALL STACK</Badge>
            <Badge variant="yellow">O(2ⁿ - 1)</Badge>
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-ink">
            Towers of Hanoi Simulator
          </h1>
          <p className="text-sm text-ink/70">
            Transfer all disks from Peg A to Peg C without placing a larger disk onto a smaller one.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your player name"
            className="rounded-xl border-2 border-ink bg-surface-primary px-3 py-1.5 text-sm font-medium text-ink focus:outline-none"
          />
          <Button
            variant={mode === 'play' ? 'primary' : 'surface'}
            size="sm"
            onClick={() => {
              setIsAutoPlaying(false);
              setMode('play');
            }}
          >
            Interactive Play
          </Button>
          <Button
            variant={mode === 'trace' ? 'secondary' : 'surface'}
            size="sm"
            disabled={diskCount > 5}
            onClick={() => {
              setSelectedRod(null);
              setMode('trace');
            }}
          >
            Recursive Trace
          </Button>
        </div>
      </div>

      <Card accentTop="lime">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-display text-xs font-bold uppercase text-ink/70">Disks:</span>
            {Array.from({ length: MAX_HANOI_DISKS - MIN_HANOI_DISKS + 1 }, (_, i) => MIN_HANOI_DISKS + i).map(
              (count) => (
                <Button
                  key={count}
                  size="sm"
                  variant={diskCount === count ? 'yellow' : 'ghost'}
                  onClick={() => resetPuzzle(count)}
                >
                  {count}
                </Button>
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono text-sm">
            <div>
              Moves:{' '}
              <span className="font-bold">
                {mode === 'trace' ? currentTrace?.diskMovesSoFar ?? 0 : movesUsed}
              </span>{' '}
              / <span className="text-ink/70">{optimalCount} optimal</span>
            </div>
            {mode === 'play' && (
              <div>
                Time: <span className="font-bold">{elapsedSeconds}s</span>
              </div>
            )}
            {activeChallenge && (
              <Badge
                variant={
                  activeChallenge.difficulty === 'Beginner'
                    ? 'mint'
                    : activeChallenge.difficulty === 'Intermediate'
                    ? 'yellow'
                    : 'coral'
                }
              >
                {activeChallenge.difficulty} Challenge (+{activeChallenge.xpReward} XP)
              </Badge>
            )}
            <Button size="sm" variant="surface" onClick={() => resetPuzzle(diskCount)}>
              Reset
            </Button>
          </div>
        </div>
      </Card>

      <div className={`grid gap-6 ${mode === 'trace' ? 'lg:grid-cols-3' : 'grid-cols-1'}`}>
        <Card variant="heavy" className={mode === 'trace' ? 'lg:col-span-2' : ''}>
          <div className="grid grid-cols-3 gap-4 pt-4">
            {RODS.map((rod) => {
              const stack = displayedRods[rod];
              const isSelected = selectedRod === rod;
              return (
                <button
                  key={rod}
                  type="button"
                  onClick={() => handleRodClick(rod)}
                  disabled={mode !== 'play'}
                  className={`group flex flex-col items-center rounded-xl border-2 p-3 transition ${
                    isSelected
                      ? 'border-ink bg-accent-yellow/25 shadow-brutal-sm'
                      : 'border-ink/20 bg-surface-primary hover:border-ink'
                  }`}
                >
                  <div className="relative flex h-56 w-full flex-col-reverse items-center justify-start pb-2">
                    <div className="pointer-events-none absolute bottom-2 top-2 w-2 rounded-t-full bg-ink/25" />

                    {stack.map((diskSize, idx) => {
                      const isTopDisk = idx === stack.length - 1;
                      const widthPct = 28 + (diskSize / diskCount) * 66;
                      const colorClass = DISK_COLORS[(diskSize - 1) % DISK_COLORS.length];
                      return (
                        <div
                          key={diskSize}
                          style={{ width: `${widthPct}%` }}
                          className={`relative z-10 my-0.5 flex h-6 items-center justify-center rounded-lg border-2 border-ink font-mono text-xs font-bold transition-transform ${colorClass} ${
                            isSelected && isTopDisk ? '-translate-y-2 shadow-brutal-sm' : ''
                          }`}
                        >
                          {diskSize}
                        </div>
                      );
                    })}
                  </div>

                  <div className="h-2.5 w-full rounded-full bg-ink" />
                  <span className="mt-2 font-display text-sm font-bold text-ink">
                    Peg {rod} {rod === 'A' ? '(Source)' : rod === 'C' ? '(Target)' : '(Aux)'}
                  </span>
                </button>
              );
            })}
          </div>

          {mode === 'trace' && currentTrace && (
            <div className="mt-6 space-y-3 border-t-2 border-ink/15 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="surface"
                    disabled={traceIdx === 0}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setTraceIdx((i) => Math.max(0, i - 1));
                    }}
                  >
                    Prev
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => setIsAutoPlaying((p) => !p)}>
                    {isAutoPlaying ? 'Pause' : 'Auto-Play'}
                  </Button>
                  <Button
                    size="sm"
                    variant="surface"
                    disabled={traceIdx >= traceSteps.length - 1}
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setTraceIdx((i) => Math.min(traceSteps.length - 1, i + 1));
                    }}
                  >
                    Next
                  </Button>
                </div>
                <span className="font-mono text-xs text-ink/70">
                  Trace Step {traceIdx + 1} / {traceSteps.length}
                </span>
              </div>

              <div className="rounded-xl border-2 border-ink bg-accent-lavender/15 p-3">
                <p className="font-display text-sm font-bold text-ink">{currentTrace.explanationTitle}</p>
                <p className="text-xs text-ink/80">{currentTrace.explanationDetail}</p>
              </div>
            </div>
          )}
        </Card>

        {mode === 'trace' && currentTrace && (
          <Card accentTop="lavender" className="space-y-4">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Recursive Call Stack</h2>
              <p className="text-xs text-ink/70">Active execution line & stack frames</p>
            </div>

            <pre className="overflow-x-auto rounded-xl border-2 border-ink bg-ink p-3 font-mono text-xs text-white">
              {HANOI_TRACER_LINES.map((line, i) => {
                const lineNum = i + 1;
                const active = currentTrace.activeCodeLine === lineNum;
                return (
                  <div
                    key={lineNum}
                    className={`rounded px-1.5 py-0.5 ${
                      active ? 'bg-accent-lime font-bold text-ink' : 'opacity-80'
                    }`}
                  >
                    {lineNum}. {line}
                  </div>
                );
              })}
            </pre>

            <div className="space-y-2">
              <div className="font-display text-xs font-bold uppercase text-ink/70">
                Active Frames ({currentTrace.memoryFrames.length})
              </div>
              {currentTrace.memoryFrames.length === 0 ? (
                <p className="text-xs text-ink/60">Call stack empty.</p>
              ) : (
                <div className="flex flex-col-reverse gap-1.5">
                  {currentTrace.memoryFrames.map((frame) => (
                    <div
                      key={frame.id}
                      className={`rounded-lg border-2 border-ink px-3 py-2 font-mono text-xs ${
                        frame.status === 'active'
                          ? 'bg-accent-yellow font-bold'
                          : frame.status === 'returning'
                          ? 'bg-accent-mint/40'
                          : 'bg-surface-primary'
                      }`}
                    >
                      <div>{frame.label}</div>
                      <div className="text-[11px] text-ink/70">{frame.sublabel}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      <Modal isOpen={solvedModalOpen} onClose={() => setSolvedModalOpen(false)} title="Puzzle Solved!">
        <div className="space-y-4">
          <p className="text-sm text-ink">{lastResultBanner}</p>
          <div className="grid grid-cols-3 gap-2 rounded-xl border-2 border-ink bg-surface-primary p-3 text-center font-mono text-xs">
            <div>
              <div className="text-ink/60">Disks</div>
              <div className="text-base font-bold">{diskCount}</div>
            </div>
            <div>
              <div className="text-ink/60">Moves</div>
              <div className="text-base font-bold">
                {movesUsed} / {optimalCount}
              </div>
            </div>
            <div>
              <div className="text-ink/60">Time</div>
              <div className="text-base font-bold">{elapsedSeconds}s</div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="surface"
              size="sm"
              onClick={() => {
                setSolvedModalOpen(false);
                resetPuzzle(diskCount);
              }}
            >
              Play Again
            </Button>
            {diskCount < MAX_HANOI_DISKS && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSolvedModalOpen(false);
                  resetPuzzle(diskCount + 1);
                }}
              >
                Next Level ({diskCount + 1} Disks)
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </main>
  );
}

export default function TowersOfHanoiPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-8">
          <div className="rounded-xl border-2 border-ink bg-surface-primary p-6 text-center font-mono text-sm font-bold">
            Loading Towers of Hanoi workbench...
          </div>
        </div>
      }
    >
      <HanoiWorkbenchContent />
    </Suspense>
  );
}