'use client';

import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

export interface MiniHanoiPreviewProps {
  className?: string;
}

type PegIndex = 0 | 1 | 2;

interface DiskState {
  id: number;
  width: number;
  color: string;
  peg: PegIndex;
  level: number; // 0 = bottom
}

const PEG_X: Record<PegIndex, number> = {
  0: 78,
  1: 165,
  2: 252,
};

const BASE_Y = 160;
const LIFT_Y = 40; // Height above pegs when carrying a disk
const DISK_HEIGHT = 18;
const DISK_GAP = 3;

const INITIAL_DISKS: DiskState[] = [
  { id: 1, width: 76, color: 'var(--accent-coral, #ff7a6b)', peg: 0, level: 0 },
  { id: 2, width: 58, color: 'var(--accent-yellow, #ffc845)', peg: 0, level: 1 },
  { id: 3, width: 40, color: 'var(--accent-lime, #c9f047)', peg: 0, level: 2 },
];

// Full optimal 7-move solution for 3 disks (Peg 0 -> Peg 2)
const MOVES: Array<[PegIndex, PegIndex]> = [
  [0, 2],
  [0, 1],
  [2, 1],
  [0, 2],
  [1, 0],
  [1, 2],
  [0, 2],
];

type MovePhase = 'idle' | 'lift' | 'slide' | 'drop';

export function MiniHanoiPreview({ className = '' }: MiniHanoiPreviewProps) {
  const [disks, setDisks] = useState<DiskState[]>(INITIAL_DISKS);
  const [moveIndex, setMoveIndex] = useState(0); // 0..7
  const [phase, setPhase] = useState<MovePhase>('idle');
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeDiskId, setActiveDiskId] = useState<number | null>(null);
  const [targetPos, setTargetPos] = useState<{ x: number; y: number } | null>(null);

  const getDiskXY = (disk: DiskState) => ({
    x: PEG_X[disk.peg] - disk.width / 2,
    y: BASE_Y - (disk.level + 1) * DISK_HEIGHT - disk.level * DISK_GAP - 2,
  });

  // Trigger a single 3-phase animated move (lift -> slide -> drop)
  const runNextMove = () => {
    if (moveIndex >= MOVES.length) {
      // Loop back to the beginning
      setDisks(INITIAL_DISKS);
      setMoveIndex(0);
      setPhase('idle');
      setActiveDiskId(null);
      setTargetPos(null);
      return;
    }

    const [fromPeg, toPeg] = MOVES[moveIndex];
    const pegDisks = disks.filter((d) => d.peg === fromPeg).sort((a, b) => b.level - a.level);
    const movingDisk = pegDisks[0];
    if (!movingDisk) return;

    const toLevel = disks.filter((d) => d.peg === toPeg).length;
    const fromXY = getDiskXY(movingDisk);
    const toX = PEG_X[toPeg] - movingDisk.width / 2;
    const toY = BASE_Y - (toLevel + 1) * DISK_HEIGHT - toLevel * DISK_GAP - 2;

    setActiveDiskId(movingDisk.id);

    // Phase 1: Lift straight up above the source peg
    setPhase('lift');
    setTargetPos({ x: fromXY.x, y: LIFT_Y });

    // Phase 2: Slide horizontally to above the target peg
    const t1 = window.setTimeout(() => {
      setPhase('slide');
      setTargetPos({ x: toX, y: LIFT_Y });
    }, 420);

    // Phase 3: Drop straight down onto the target peg
    const t2 = window.setTimeout(() => {
      setPhase('drop');
      setTargetPos({ x: toX, y: toY });
    }, 880);

    // Commit final disk position
    const t3 = window.setTimeout(() => {
      setDisks((prev) =>
        prev.map((d) =>
          d.id === movingDisk.id ? { ...d, peg: toPeg, level: toLevel } : d
        )
      );
      setMoveIndex((prev) => prev + 1);
      setActiveDiskId(null);
      setTargetPos(null);
      setPhase('idle');
    }, 1340);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  };

  useEffect(() => {
    if (!isPlaying || phase !== 'idle') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Brief pause before resetting after the final move, otherwise start right away
    const delay = moveIndex >= MOVES.length ? 1400 : 280;
    const timer = window.setTimeout(() => {
      runNextMove();
    }, delay);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, phase, moveIndex]);

  return (
    <div
      className={`overflow-hidden rounded-[18px] border-[2.5px] border-ink bg-canvas shadow-brutal-lg md:rotate-1 ${className}`}
    >
      {/* Window Top Chrome */}
      <header className="flex h-10 items-center gap-2.5 border-b-2 border-ink bg-surface-muted px-3.5">
        <span className="flex items-center gap-1.5" aria-hidden="true">
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-coral" />
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-yellow" />
          <i className="h-2.5 w-2.5 rounded-full border border-ink bg-accent-mint" />
        </span>
        <strong className="font-mono text-xs font-bold text-primary">
          hanoi.demo
        </strong>
        <code className="ml-auto font-mono text-xs font-bold text-secondary">
          STEP {moveIndex} / {MOVES.length}
        </code>
      </header>

      {/* Lavender Live Illustration Stage */}
      <div className="flex h-60 items-center justify-center bg-accent-lavender p-3 sm:h-64">
        <svg
          viewBox="0 0 330 190"
          className="h-full w-full max-w-[330px]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label={`Towers of Hanoi demo step ${moveIndex} of ${MOVES.length}`}
        >
          {/* Three Pegs */}
          {([0, 1, 2] as PegIndex[]).map((peg) => (
            <line
              key={peg}
              x1={PEG_X[peg]}
              y1="66"
              x2={PEG_X[peg]}
              y2={BASE_Y}
              stroke="var(--border-ink, #1e1e24)"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          ))}

          {/* Base Line */}
          <line
            x1="28"
            y1={BASE_Y}
            x2="302"
            y2={BASE_Y}
            stroke="var(--border-ink, #1e1e24)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Disks (lift -> slide -> drop) */}
          {disks.map((disk) => {
            const isActive = disk.id === activeDiskId && targetPos !== null;
            const pos = isActive ? targetPos : getDiskXY(disk);

            return (
              <rect
                key={disk.id}
                x={0}
                y={0}
                width={disk.width}
                height={DISK_HEIGHT}
                rx={DISK_HEIGHT / 2}
                fill={disk.color}
                stroke="var(--border-ink, #1e1e24)"
                strokeWidth="3"
                style={{
                  transform: `translate(${pos.x}px, ${pos.y}px)`,
                  transition: isActive
                    ? 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)'
                    : 'none',
                }}
              />
            );
          })}
        </svg>
      </div>

      {/* Bottom Transport Controls */}
      <footer className="flex min-h-[56px] items-center justify-center gap-2.5 border-t-2 border-ink bg-surface px-3 py-2.5">
        <button
          type="button"
          onClick={() => setIsPlaying((prev) => !prev)}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border-2 border-ink bg-accent-lime px-4 font-subheading text-xs font-bold text-on-accent shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isPlaying ? 'Pause' : 'Play'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (phase === 'idle') runNextMove();
          }}
          className="inline-flex min-h-[38px] items-center rounded-full border-2 border-ink bg-surface px-4 font-subheading text-xs font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          Step
        </button>

        <button
          type="button"
          onClick={() => {
            setDisks(INITIAL_DISKS);
            setMoveIndex(0);
            setPhase('idle');
            setActiveDiskId(null);
            setTargetPos(null);
            setIsPlaying(true);
          }}
          className="inline-flex min-h-[38px] items-center rounded-full border-2 border-ink bg-surface px-4 font-subheading text-xs font-bold text-primary shadow-brutal-sm transition hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-surface-muted active:translate-x-0.5 active:translate-y-0.5 active:shadow-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
        >
          Replay
        </button>
      </footer>
    </div>
  );
}

export default MiniHanoiPreview;