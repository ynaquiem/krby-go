'use client';
import { createPortal } from 'react-dom';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CaseStudyHeader, type CaseStudyMode } from '@/components/layout/CaseStudyHeader';
import {
  CaseStudyWorkbench,
  type TheoryViewConfig,
} from '@/components/workbench/CaseStudyWorkbench';
import { QueueLaneView } from '@/components/visualizers/QueueLaneView';
import type { ParkingViewSnapshot } from '@/components/visualizers/vehicle';
import type { MemoryFrame } from '@/core/types/dsa.types';
import { MemoryInspectorCard } from '@/components/ui/MemoryInspectorCard';
import { AlgorithmTracerCard } from '@/components/ui/AlgorithmTracerCard';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import {
  ParkingAction,
  ParkingQueueManager,
  type QueueLogSnapshot,
} from '@/core/dsa/parkingQueue';
import { ALGORITHM_THEORY } from '@/core/dsa/presetsAndTheory';
import { getChallengesByCaseStudy, verifyChallenge } from '@/core/dsa/challengeGrader';
import { publishChallengeScore } from '@/lib/submitChallengeScore';
import { readStoredProfile } from '@/components/layout/WelcomeNicknameModal';

const CAPACITY = 10;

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
  if (!raw) return 'queue-beginner-1';
  if (raw === 'queue-01') return 'queue-beginner-1';
  if (raw === 'queue-02') return 'queue-intermediate-1';
  if (raw === 'queue-03') return 'queue-boss-1';
  return raw;
}

function mapActionToCodeLine(action?: ParkingAction): number {
  switch (action) {
    case ParkingAction.ARRIVE:
      return 2;
    case ParkingAction.DEPART:
      return 3;
    case ParkingAction.TEMP_EXIT:
      return 4;
    case ParkingAction.RE_ENTER:
      return 5;
    case ParkingAction.REJECTED:
      return 1;
    default:
      return 0;
  }
}

function buildViewSnapshot(
  snapshots: QueueLogSnapshot[],
  stepIndex: number
): ParkingViewSnapshot {
  if (snapshots.length === 0 || stepIndex < 0) {
    return { mainLane: [], tempLane: [], capacity: CAPACITY, log: null };
  }

  const clamped = Math.min(stepIndex, snapshots.length - 1);
  const tempLane: string[] = [];

  for (let i = 0; i <= clamped; i++) {
    const entry = snapshots[i];
    if (entry.action === ParkingAction.TEMP_EXIT && entry.vehicleNumber) {
      tempLane.push(entry.vehicleNumber);
    } else if (entry.action === ParkingAction.RE_ENTER && entry.vehicleNumber) {
      const idx = tempLane.indexOf(entry.vehicleNumber);
      if (idx !== -1) tempLane.splice(idx, 1);
    }
  }

  const current = snapshots[clamped];
  return {
    mainLane: [...current.queue],
    tempLane,
    capacity: CAPACITY,
    frontIndex: 0,
    rearIndex: Math.max(0, current.queue.length - 1),
    log: {
      step: current.step,
      action: current.action,
      vehicleId: current.vehicleNumber,
      success: current.action !== ParkingAction.REJECTED,
      message: current.message,
    },
  };
}

function QueueParkingWorkbenchContent() {
  const searchParams = useSearchParams();
  const initialMode: CaseStudyMode =
    searchParams.get('mode') === 'challenge' ? 'challenge' : 'explore';

  const queueChallenges = useMemo(() => getChallengesByCaseStudy('queue-parking'), []);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(() =>
    resolveChallengeId(searchParams.get('challengeId') ?? searchParams.get('challenge'))
  );

  const [headerMode, setHeaderMode] = useState<CaseStudyMode>(initialMode);
  const [playerName, setPlayerName] = useState<string>(() => getOrCreateProfile().playerName);
  const managerRef = useRef<ParkingQueueManager>(new ParkingQueueManager());

  const [snapshots, setSnapshots] = useState<QueueLogSnapshot[]>([]);
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [vehicleInput, setVehicleInput] = useState<string>('');
  const [departInput, setDepartInput] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [challengeResult, setChallengeResult] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const syncFromManager = useCallback((jumpToLatest = true) => {
    const nextSnaps = managerRef.current.getSnapshots();
    setSnapshots(nextSnaps);
    if (jumpToLatest) {
      setStepIndex(nextSnaps.length - 1);
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = Math.max(150, Math.round(600 / playbackSpeed));
    const id = setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= snapshots.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [isPlaying, snapshots.length, playbackSpeed]);

  const handleEnqueue = useCallback(() => {
    setIsPlaying(false);
    const customId = vehicleInput.trim();
    const res = managerRef.current.enqueue(customId || undefined);
    syncFromManager(true);
    setVehicleInput('');
    if (!res.success) {
      setToast({ message: res.message ?? 'Enqueue rejected.', type: 'error' });
    }
  }, [vehicleInput, syncFromManager]);

  const handleDequeueFront = useCallback(() => {
    setIsPlaying(false);
    const res = managerRef.current.dequeueFront();
    syncFromManager(true);
    if (!res.success) {
      setToast({ message: res.message ?? 'Queue is empty.', type: 'error' });
    }
  }, [syncFromManager]);

  const handleDepartSpecific = useCallback(
    (targetId?: string) => {
      const idToRemove = (targetId ?? departInput).trim();
      if (!idToRemove) {
        setToast({ message: 'Enter or click a vehicle ID in the lane to extract.', type: 'info' });
        return;
      }

      const prevLen = managerRef.current.getSnapshots().length;
      const res = managerRef.current.departSpecific(idToRemove);
      const nextSnaps = managerRef.current.getSnapshots();
      setSnapshots(nextSnaps);
      setDepartInput('');

      if (!res.success) {
        setStepIndex(nextSnaps.length - 1);
        setToast({ message: res.message ?? 'Departure rejected.', type: 'error' });
        return;
      }

      if (nextSnaps.length - prevLen > 1) {
        setStepIndex(prevLen);
        setIsPlaying(true);
      } else {
        setStepIndex(nextSnaps.length - 1);
      }
    },
    [departInput]
  );

  const handleLoadSample = useCallback(() => {
    managerRef.current.reset();
    for (let i = 1; i <= 5; i++) {
      managerRef.current.enqueue(`#${i}`);
    }
    setIsPlaying(false);
    setChallengeResult(null);
    syncFromManager(true);
  }, [syncFromManager]);

  const handleReset = useCallback(() => {
    managerRef.current.reset();
    setSnapshots([]);
    setStepIndex(-1);
    setIsPlaying(false);
    setChallengeResult(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ') {
        e.preventDefault();
        if (snapshots.length > 0) setIsPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((i) => Math.min(snapshots.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setStepIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [snapshots.length, handleReset]);

  const handleVerifyChallenge = async () => {
    const active = queueChallenges.find((c) => c.id === selectedChallengeId) ?? queueChallenges[0];
    if (!active) return;

    const currentQueue = managerRef.current.getQueue();
    const numericMain = currentQueue
      .map((id) => Number(id.replace(/^#/, '')))
      .filter((n) => Number.isFinite(n));

    const departedIds = new Set<number>();
    for (let i = 1; i < snapshots.length; i++) {
      const prev = snapshots[i - 1].queue;
      const curr = snapshots[i].queue;
      if (snapshots[i].action === ParkingAction.DEPART && curr.length < prev.length) {
        const raw = snapshots[i].vehicleNumber;
        if (raw) {
          const num = Number(raw.replace(/^#/, ''));
          if (Number.isFinite(num)) departedIds.add(num);
        }
      }
    }

    const tempDisplacements = snapshots.filter(
      (s) => s.action === ParkingAction.TEMP_EXIT
    ).length;

    const verdict = verifyChallenge(active.id, {
      caseStudy: 'queue-parking',
      mainLane: numericMain,
      departedCars: Array.from(departedIds),
      tempDisplacements,
    });

    setChallengeResult({ passed: verdict.passed, message: verdict.feedback });
    if (verdict.passed) {
      const profile = getOrCreateProfile();
      await publishChallengeScore({
        profile,
        challenge: active,
        movesUsed: snapshots.length,
        durationSeconds: Math.max(1, snapshots.length * 2),
      });
      setToast({ message: `Cleared! +${verdict.xpEarned} XP`, type: 'success' });
    } else {
      setToast({ message: verdict.feedback, type: 'info' });
    }
  };

  const viewSnapshot = useMemo(
    () => buildViewSnapshot(snapshots, stepIndex),
    [snapshots, stepIndex]
  );

  const currentSnap = stepIndex >= 0 && stepIndex < snapshots.length ? snapshots[stepIndex] : null;
  const frontCar = viewSnapshot.mainLane.length > 0 ? viewSnapshot.mainLane[0] : null;
  const rearCar =
    viewSnapshot.mainLane.length > 0
      ? viewSnapshot.mainLane[viewSnapshot.mainLane.length - 1]
      : null;

  const memoryFrames: MemoryFrame[] = useMemo(() => {
    return viewSnapshot.mainLane.map((carId, idx) => ({
      id: `q-${carId}-${idx}`,
      label: `Vehicle ${carId}`,
      sublabel: idx === 0 ? 'Front (next out)' : idx === viewSnapshot.mainLane.length - 1 ? 'Rear (last in)' : `Slot #${idx + 1}`,
      status: idx === 0 ? 'active' : 'waiting',
    }));
  }, [viewSnapshot.mainLane]);

  const theory = ALGORITHM_THEORY.QUEUE_PARKING;
  const traceLines = theory.operations[0]?.pseudocode ?? [
    'if queue.size == capacity: reject()',
    'queue.pushBack(vehicle)',
    'served = queue.popFront()',
    'while queue.front() != target:',
    '  queue.pushBack(queue.popFront())',
  ];

  const theoryConfig: TheoryViewConfig = useMemo(
    () => ({
      eyebrow: 'CORE IDEA',
      title: 'Why Queue Lane works',
      subtitle:
        'Follow the invariant through each step. The structure remains valid before and after every operation.',
      steps: [
        { title: 'Step 1', detail: 'Hold the front and rear pointers.' },
        { title: 'Step 2', detail: 'Enqueue adds an item at the rear.' },
        { title: 'Step 3', detail: 'Dequeue removes the item at the front.' },
        { title: 'Step 4', detail: 'The invariant preserves first-in, first-out order.' },
      ],
      invariantTitle: 'INVARIANT',
      invariantFormula: 'front = earliest inserted',
      invariantHint: 'Open the proof to inspect each logical step.',
      algorithmName: theory.name,
      proofSteps: theory.proofs[0]?.steps.map((s, i) => ({
        title: `Step ${i + 1}`,
        explanation: s,
      })),
      timeComplexity: { best: 'O(1)', average: 'O(1)', worst: 'O(n)' },
      spaceComplexity: 'O(1)',
      summary: theory.proofs[0]?.claim,
    }),
    [theory]
  );

  const headerNode = (
    <CaseStudyHeader
      category="QUEUES LAB"
      title="Queue Lane"
      subtitle="FIFO flow. Run each operation and watch the data structure respond in real time."
      timeComplexity="O(1)"
      spaceComplexity="O(1)"
      mode={headerMode}
      onModeChange={setHeaderMode}
      rightSlot={
        <Button size="sm" variant="surface" onClick={handleLoadSample}>
          Load 5 Cars
        </Button>
      }
    />
  );

  const controlsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={vehicleInput}
          onChange={(e) => setVehicleInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleEnqueue()}
          placeholder="Enter a number or plate (or leave blank for #1, #2...)"
          aria-label="Enqueue vehicle ID"
          className="min-h-[40px] min-w-[200px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
        />
        <Button variant="yellow" size="sm" onClick={handleEnqueue}>
          Enqueue
        </Button>
        <Button variant="surface" size="sm" onClick={handleDequeueFront}>
          Dequeue
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={departInput}
          onChange={(e) => setDepartInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleDepartSpecific()}
          placeholder="Cyclic depart specific car ID (e.g. #4)"
          aria-label="Specific depart vehicle ID"
          className="min-h-[40px] min-w-[200px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
        />
        <Button variant="secondary" size="sm" onClick={() => handleDepartSpecific()}>
          Cyclic Depart
        </Button>

        {viewSnapshot.mainLane.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {viewSnapshot.mainLane.map((carId) => (
              <button
                key={carId}
                type="button"
                onClick={() => handleDepartSpecific(carId)}
                className="rounded-full border-[1.5px] border-ink bg-surface-muted px-2.5 py-1 font-mono text-[11px] font-bold text-primary transition hover:bg-accent-coral hover:text-on-accent"
              >
                {carId}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const inspectorNode = (
    <>
      <MemoryInspectorCard
        kind="queue"
        title="Memory Inspector"
        frames={memoryFrames}
        pointers={[
          { label: 'FRONT', value: frontCar },
          { label: 'REAR', value: rearCar },
        ]}
        variables={[
          { name: 'size', value: viewSnapshot.mainLane.length, changed: Boolean(currentSnap) },
          { name: 'capacity', value: CAPACITY },
        ]}
        emptyMessage="Queue lane is empty."
      />

      <AlgorithmTracerCard
        lines={traceLines}
        activeCodeLine={mapActionToCodeLine(currentSnap?.action)}
        explanationTitle={currentSnap ? currentSnap.action : 'Idle'}
        explanationDetail={
          currentSnap?.message ??
          'Enqueue a car at the rear or click Load 5 Cars to trace FIFO queue operations.'
        }
      />
    </>
  );

  return (
    <>
      <CaseStudyWorkbench
        header={headerNode}
        mode={headerMode}
        stageTitle="LANE STAGE"
        stageBgClass="bg-accent-yellow/35"
        canvas={<QueueLaneView snapshot={viewSnapshot} capacity={CAPACITY} />}
        controls={controlsNode}
        inspector={inspectorNode}
        playback={{
          currentStep: Math.max(0, stepIndex),
          totalSteps: snapshots.length,
          isPlaying,
          playbackSpeed,
          statusLabel: currentSnap?.action ?? 'Ready',
          onStepChange: (s) => {
            setIsPlaying(false);
            setStepIndex(s);
          },
          onTogglePlay: () => setIsPlaying((p) => !p),
          onSpeedChange: setPlaybackSpeed,
          onReset: handleReset,
        }}
        challengeConfig={{
          challenges: queueChallenges,
          activeChallengeId: selectedChallengeId,
          onSelectChallenge: (id) => {
            setSelectedChallengeId(id);
            setChallengeResult(null);
          },
          onVerifyChallenge: () => void handleVerifyChallenge(),
          result: challengeResult,
          playerName,
          onPlayerNameChange: setPlayerName,
        }}
        theoryConfig={theoryConfig}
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

export default function QueueParkingPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border-2 border-ink bg-surface p-6 text-center font-mono text-sm font-bold text-primary">
          Loading Queue Lane...
        </div>
      }
    >
      <QueueParkingWorkbenchContent />
    </Suspense>
  );
}
