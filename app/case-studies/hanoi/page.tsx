'use client';
import { createPortal } from 'react-dom';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CaseStudyHeader, type CaseStudyMode } from '@/components/layout/CaseStudyHeader';
import {
  CaseStudyWorkbench,
  type TheoryViewConfig,
} from '@/components/workbench/CaseStudyWorkbench';
import { HanoiBoardView } from '@/components/visualizers/HanoiBoardView';
import { HanoiVictoryModal } from '@/components/visualizers/HanoiVictoryModal';
import { MemoryInspectorCard } from '@/components/ui/MemoryInspectorCard';
import { AlgorithmTracerCard } from '@/components/ui/AlgorithmTracerCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import {
  TowersOfHanoiGame,
  MIN_HANOI_DISKS,
  MAX_HANOI_DISKS,
  HANOI_TRACER_LINES,
} from '@/core/dsa/towersOfHanoi';
import { ALGORITHM_THEORY } from '@/core/dsa/presetsAndTheory';
import { verifyChallenge, getChallengesByCaseStudy } from '@/core/dsa/challengeGrader';
import {
  publishChallengeScore,
  resendChallengeScorePayload,
  type QueuedChallengeScorePayload,
} from '@/lib/submitChallengeScore';
import { fetchWithClientId } from '@/lib/apiClient';
import { openNicknameModal, readStoredProfile } from '@/components/layout/WelcomeNicknameModal';
import type { HanoiMove, HanoiRodId, MemoryFrame } from '@/core/types/dsa.types';

const OFFLINE_QUEUE_KEY = 'dsa_hanoi_offline_challenge_queue';

function getOrCreateProfile(): { clientId: string; playerName: string } {
  if (typeof window === 'undefined') return { clientId: 'server', playerName: 'Guest Engineer' };
  const stored = readStoredProfile();
  if (stored?.clientId && stored?.playerName) {
    return { clientId: stored.clientId, playerName: stored.playerName };
  }
  let clientId = localStorage.getItem('dsa_client_id');
  if (!clientId) {
    clientId = `client_${crypto.randomUUID()}`;
    localStorage.setItem('dsa_client_id', clientId);
  }
  const playerName = localStorage.getItem('dsa_player_name') || 'Guest Engineer';
  return { clientId, playerName };
}

function resolveChallengeId(raw: string | null): string {
  if (!raw) return 'hanoi-beginner-1';
  if (raw === 'hanoi-01') return 'hanoi-beginner-1';
  if (raw === 'hanoi-02') return 'hanoi-intermediate-1';
  if (raw === 'hanoi-03') return 'hanoi-boss-1';
  return raw;
}

function resolveInitialDiskCount(challengeParam: string | null, disksParam: string | null): number {
  if (challengeParam === 'hanoi-beginner-1' || challengeParam === 'hanoi-01') return 3;
  if (challengeParam === 'hanoi-intermediate-1' || challengeParam === 'hanoi-02') return 4;
  if (challengeParam === 'hanoi-boss-1' || challengeParam === 'hanoi-03') return 5;
  const parsed = Number(disksParam);
  if (Number.isInteger(parsed) && parsed >= MIN_HANOI_DISKS && parsed <= MAX_HANOI_DISKS) {
    return parsed;
  }
  return 3;
}

function HanoiWorkbenchContent() {
  const searchParams = useSearchParams();
  const rawChallenge = searchParams.get('challengeId') ?? searchParams.get('challenge');
  const initialDiskCount = useMemo(
    () => resolveInitialDiskCount(rawChallenge, searchParams.get('disks')),
    [rawChallenge, searchParams]
  );
  const initialHeaderMode: CaseStudyMode =
    searchParams.get('mode') === 'challenge' ? 'challenge' : 'explore';

  const hanoiChallenges = useMemo(() => getChallengesByCaseStudy('hanoi'), []);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(() =>
    resolveChallengeId(rawChallenge)
  );

  const [headerMode, setHeaderMode] = useState<CaseStudyMode>(initialHeaderMode);
  const [diskCount, setDiskCount] = useState<number>(initialDiskCount);
  const [simMode, setSimMode] = useState<'play' | 'trace'>('play');
  const [playerName, setPlayerName] = useState<string>(() => getOrCreateProfile().playerName);
  const [clientId, setClientId] = useState<string>(() => getOrCreateProfile().clientId);

  const gameRef = useRef<TowersOfHanoiGame>(new TowersOfHanoiGame(initialDiskCount));
  const [rods, setRods] = useState<Record<HanoiRodId, number[]>>(() =>
    new TowersOfHanoiGame(initialDiskCount).getRods()
  );
  const [movesUsed, setMovesUsed] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);
  const [solvedModalOpen, setSolvedModalOpen] = useState<boolean>(false);
  const [lastResultBanner, setLastResultBanner] = useState<string | null>(null);
  const [challengeResult, setChallengeResult] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);

  const [traceSteps, setTraceSteps] = useState<HanoiMove[]>(() =>
    initialDiskCount <= 5 ? TowersOfHanoiGame.generateOptimalSolution(initialDiskCount) : []
  );
  const [traceIdx, setTraceIdx] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const activeChallenge = useMemo(
    () => hanoiChallenges.find((c) => c.id === selectedChallengeId) ?? hanoiChallenges[0],
    [hanoiChallenges, selectedChallengeId]
  );

  // Flush offline queue on mount
  useEffect(() => {
    let active = true;
    const flushQueue = async () => {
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
    void flushQueue();
    return () => {
      active = false;
    };
  }, []);

  // Elapsed timer during interactive play
  useEffect(() => {
    if (!timerRunning || simMode !== 'play') return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [timerRunning, simMode]);

  // Auto-playback timer during trace mode
  useEffect(() => {
    if (!isAutoPlaying || simMode !== 'trace') return;
    const intervalMs = Math.max(150, Math.round(650 / playbackSpeed));
    const id = setInterval(() => {
      setTraceIdx((prev) => {
        if (prev >= traceSteps.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [isAutoPlaying, simMode, traceSteps.length, playbackSpeed]);

  const resetPuzzle = useCallback((nextDiskCount: number) => {
    const g = new TowersOfHanoiGame(nextDiskCount);
    gameRef.current = g;
    setDiskCount(nextDiskCount);
    setRods(g.getRods());
    setMovesUsed(0);
    setElapsedSeconds(0);
    setTimerRunning(false);
    setIsAutoPlaying(false);
    setTraceIdx(0);
    setLastResultBanner(null);
    setChallengeResult(null);

    if (nextDiskCount <= 5) {
      setTraceSteps(TowersOfHanoiGame.generateOptimalSolution(nextDiskCount));
    } else {
      setTraceSteps([]);
      setSimMode('play');
    }
  }, []);

  // Global keyboard shortcuts (Space, ArrowLeft, ArrowRight, R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ') {
        e.preventDefault();
        if (simMode !== 'trace' && diskCount <= 5) {
          setSimMode('trace');
          setIsAutoPlaying(true);
        } else if (traceSteps.length > 0) {
          setIsAutoPlaying((p) => !p);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (diskCount <= 5) {
          setSimMode('trace');
          setIsAutoPlaying(false);
          setTraceIdx((i) => Math.min(traceSteps.length - 1, i + 1));
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (diskCount <= 5) {
          setSimMode('trace');
          setIsAutoPlaying(false);
          setTraceIdx((i) => Math.max(0, i - 1));
        }
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        resetPuzzle(diskCount);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [simMode, diskCount, traceSteps.length, resetPuzzle]);

  const handleSolveSubmission = useCallback(
    async (finalMoves: number, finalSeconds: number) => {
      const profile = getOrCreateProfile();
      const cleanName = profile.playerName || playerName.trim() || 'Guest Engineer';
      const cid = profile.clientId || clientId;
      setClientId(cid);
      setPlayerName(cleanName);

      try {
        await fetchWithClientId('/api/scores', cid, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            clientId: cid,
            playerName: cleanName,
            diskCount,
            movesUsed: finalMoves,
            optimalMoves: 2 ** diskCount - 1,
            durationSeconds: Math.max(1, finalSeconds),
          }),
        });
      } catch {
        // Non-blocking if offline
      }

      if ((activeChallenge && activeChallenge.id.includes(String(diskCount))) || activeChallenge) {
        const verdict = verifyChallenge(activeChallenge.id, {
          caseStudy: 'hanoi',
          diskCount,
          movesUsed: finalMoves,
          rods: gameRef.current.getRods(),
        });

        setChallengeResult({ passed: verdict.passed, message: verdict.feedback });
        if (verdict.passed) {
          const result = await publishChallengeScore({
            profile: { clientId: cid, playerName: cleanName },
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

  const handleBoardMove = (from: HanoiRodId, to: HanoiRodId) => {
    if (simMode !== 'play') return { ok: false, error: 'Switch to Interactive Play to move disks.' };
    if (!timerRunning) setTimerRunning(true);

    const res = gameRef.current.moveDisk(from, to);
    if (!res.ok) {
      return { ok: false, error: res.error || 'Illegal move.' };
    }

    const updatedRods = gameRef.current.getRods();
    const updatedMoves = gameRef.current.getMoveCount();
    setRods(updatedRods);
    setMovesUsed(updatedMoves);

    if (gameRef.current.isSolved()) {
      setTimerRunning(false);
      void handleSolveSubmission(updatedMoves, elapsedSeconds);
    }
    return { ok: true };
  };

  const handleVerifyChallenge = async () => {
    if (!activeChallenge) return;
    const verdict = verifyChallenge(activeChallenge.id, {
      caseStudy: 'hanoi',
      diskCount,
      movesUsed,
      rods: gameRef.current.getRods(),
    });
    setChallengeResult({ passed: verdict.passed, message: verdict.feedback });
    if (verdict.passed) {
      await handleSolveSubmission(movesUsed, elapsedSeconds);
    } else {
      setToast({ message: verdict.feedback, type: 'info' });
    }
  };

  const currentTrace = traceSteps[traceIdx] ?? null;
  const displayedRods = simMode === 'trace' && currentTrace ? currentTrace.rodsSnapshot : rods;
  const optimalCount = Math.pow(2, diskCount) - 1;

  const memoryFrames: MemoryFrame[] = useMemo(() => {
    if (simMode === 'trace' && currentTrace) {
      return currentTrace.memoryFrames;
    }
    return [
      {
        id: 'hanoi-root-call',
        label: `moveDisks(${diskCount}, A, C, B)`,
        sublabel: `Interactive play · ${movesUsed} / ${optimalCount} moves`,
        status: 'active',
      },
    ];
  }, [simMode, currentTrace, diskCount, movesUsed, optimalCount]);

  const theory = ALGORITHM_THEORY.TOWERS_OF_HANOI;
  const theoryConfig: TheoryViewConfig = useMemo(
    () => ({
      eyebrow: 'CORE IDEA',
      title: 'Why Towers of Hanoi works',
      subtitle:
        'Follow the invariant through each step. The structure remains valid before and after every operation.',
      steps: [
        { title: 'Step 1', detail: 'Move the top n - 1 disks to the helper peg.' },
        { title: 'Step 2', detail: 'Move the largest disk to the target peg.' },
        { title: 'Step 3', detail: 'Move the n - 1 disks onto the largest disk.' },
        { title: 'Step 4', detail: 'The recurrence gives exactly 2^n - 1 optimal moves.' },
      ],
      invariantTitle: 'INVARIANT',
      invariantFormula: 'T(n) = 2T(n - 1) + 1',
      invariantHint: 'Open the proof to inspect each logical step.',
      algorithmName: theory.name,
      proofSteps: theory.proofs[0]?.steps.map((s, i) => ({
        title: `Step ${i + 1}`,
        explanation: s,
      })),
      timeComplexity: { best: 'O(2^n - 1)', average: 'O(2^n - 1)', worst: 'O(2^n - 1)' },
      spaceComplexity: 'O(n)',
      summary: theory.proofs[0]?.claim,
    }),
    [theory]
  );

  const headerNode = (
    <CaseStudyHeader
      category="RECURSION LAB"
      title="Towers of Hanoi"
      subtitle="Recursive thinking. Run each operation and watch the data structure respond in real time."
      timeComplexity="O(2^n - 1)"
      spaceComplexity="O(n)"
      mode={headerMode}
      onModeChange={setHeaderMode}
      rightSlot={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={simMode === 'play' ? 'yellow' : 'surface'}
            size="sm"
            onClick={() => {
              setIsAutoPlaying(false);
              setSimMode('play');
            }}
          >
            Interactive Play
          </Button>
          <Button
            variant={simMode === 'trace' ? 'secondary' : 'surface'}
            size="sm"
            disabled={diskCount > 5}
            onClick={() => setSimMode('trace')}
          >
            Recursive Trace
          </Button>
        </div>
      }
    />
  );

  const controlsNode = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[11px] font-bold uppercase text-secondary">
          Disks:
        </span>
        {Array.from(
          { length: MAX_HANOI_DISKS - MIN_HANOI_DISKS + 1 },
          (_, i) => MIN_HANOI_DISKS + i
        ).map((count) => (
          <button
            key={count}
            type="button"
            onClick={() => resetPuzzle(count)}
            className={`flex h-8 w-8 items-center justify-center rounded-full border-[1.5px] border-ink font-mono text-xs font-bold transition ${
              diskCount === count
                ? 'bg-accent-lime text-on-accent shadow-brutal-sm'
                : 'bg-canvas text-primary hover:bg-surface-muted'
            }`}
          >
            {count}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-primary">
        <div>
          Moves:{' '}
          <strong>
            {simMode === 'trace' ? (currentTrace?.diskMovesSoFar ?? 0) : movesUsed}
          </strong>{' '}
          / <span className="text-secondary">{optimalCount} optimal</span>
        </div>
        {simMode === 'play' && (
          <div>
            Time: <strong>{elapsedSeconds}s</strong>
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
            {activeChallenge.difficulty} (+{activeChallenge.xpReward} XP)
          </Badge>
        )}
      </div>
    </div>
  );

  const inspectorNode = (
    <>
      <MemoryInspectorCard
        kind="call-stack"
        title="Memory Inspector"
        frames={memoryFrames}
        variables={[
          { name: 'disks', value: diskCount },
          {
            name: 'moves',
            value: `${simMode === 'trace' ? currentTrace?.diskMovesSoFar ?? 0 : movesUsed}/${optimalCount}`,
          },
        ]}
        emptyMessage="Call stack is empty."
      />

      <AlgorithmTracerCard
        lines={HANOI_TRACER_LINES}
        activeCodeLine={simMode === 'trace' && currentTrace ? currentTrace.activeCodeLine : 1}
        explanationTitle={
          simMode === 'trace' && currentTrace ? currentTrace.explanationTitle : 'Recursive Strategy'
        }
        explanationDetail={
          simMode === 'trace' && currentTrace
            ? currentTrace.explanationDetail
            : 'Click or drag the top disk on Peg A to Peg C, or switch to Recursive Trace to step through the call stack.'
        }
      />
    </>
  );

  return (
    <>
      <CaseStudyWorkbench
        header={headerNode}
        mode={headerMode}
        stageBgClass="bg-accent-lavender/35"
        canvas={
          <div className="space-y-3">
            <HanoiBoardView
              rods={displayedRods}
              diskCount={diskCount}
              onMoveDisk={handleBoardMove}
              disabled={simMode !== 'play'}
            />
            {lastResultBanner && (
              <div className="rounded-xl border-2 border-ink bg-accent-mint px-3.5 py-2 font-subheading text-xs font-bold text-on-accent">
                {lastResultBanner}
              </div>
            )}
          </div>
        }
        controls={controlsNode}
        inspector={inspectorNode}
        playback={{
          currentStep: simMode === 'trace' ? traceIdx : Math.min(movesUsed, optimalCount),
          totalSteps: simMode === 'trace' ? traceSteps.length : optimalCount,
          isPlaying: isAutoPlaying,
          playbackSpeed,
          statusLabel: simMode === 'trace' ? 'Trace' : 'Play',
          onStepChange: (s) => {
            if (diskCount <= 5) {
              setSimMode('trace');
              setIsAutoPlaying(false);
              setTraceIdx(s);
            }
          },
          onTogglePlay: () => {
            if (diskCount > 5) {
              setToast({ message: 'Recursive trace supports up to 5 disks.', type: 'info' });
              return;
            }
            if (simMode !== 'trace') {
              setSimMode('trace');
              setIsAutoPlaying(true);
            } else {
              setIsAutoPlaying((p) => !p);
            }
          },
          onSpeedChange: setPlaybackSpeed,
          onReset: () => resetPuzzle(diskCount),
        }}
        challengeConfig={{
          challenges: hanoiChallenges,
          activeChallengeId: selectedChallengeId,
          onSelectChallenge: (id) => {
            setSelectedChallengeId(id);
            const targetDisks =
              id === 'hanoi-beginner-1' ? 3 : id === 'hanoi-intermediate-1' ? 4 : 5;
            resetPuzzle(targetDisks);
          },
          onVerifyChallenge: () => void handleVerifyChallenge(),
          result: challengeResult,
          playerName,
          onPlayerNameChange: setPlayerName,
        }}
        theoryConfig={theoryConfig}
      />

      <HanoiVictoryModal
        isOpen={solvedModalOpen}
        onClose={() => setSolvedModalOpen(false)}
        diskCount={diskCount}
        movesUsed={movesUsed}
        durationSeconds={elapsedSeconds}
        playerName={playerName}
        onChangeName={() => openNicknameModal('rename')}
        onSubmitScore={() => handleSolveSubmission(movesUsed, elapsedSeconds)}
        challengeFeedback={lastResultBanner}
        onPlayAgain={() => {
          setSolvedModalOpen(false);
          resetPuzzle(diskCount);
        }}
        onNextLevel={
          diskCount < MAX_HANOI_DISKS
            ? () => {
                setSolvedModalOpen(false);
                resetPuzzle(diskCount + 1);
              }
            : undefined
        }
      />

      {toast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={
              toast.type === 'error'
                ? 'fixed inset-0 z-[9999] flex items-center justify-center bg-white/45 p-4 backdrop-blur-sm dark:bg-black/25'
                : 'pointer-events-none fixed top-1/2 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 justify-center [&>*]:pointer-events-auto'
            }
          >
            <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
          </div>,
          document.body
        )}
    </>
  );
}

export default function TowersOfHanoiPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border-2 border-ink bg-surface p-6 text-center font-mono text-sm font-bold text-primary">
          Loading Towers of Hanoi workbench...
        </div>
      }
    >
      <HanoiWorkbenchContent />
    </Suspense>
  );
}