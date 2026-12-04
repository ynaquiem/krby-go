'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export interface MiniHanoiPreviewProps {
  className?: string;
}

const OPTIMAL_3_DISK_MOVES: Array<[number, number]> = [
  [0, 2],
  [0, 1],
  [2, 1],
  [0, 2],
  [1, 0],
  [1, 2],
  [0, 2],
];

const PEG_LABELS = ['A (Source)', 'B (Aux)', 'C (Target)'];

const DISK_STYLES: Record<number, { width: string; bg: string }> = {
  1: { width: 'w-14', bg: 'bg-[var(--accent-lime)]' },
  2: { width: 'w-20', bg: 'bg-[var(--accent-yellow)]' },
  3: { width: 'w-28', bg: 'bg-[var(--accent-lavender)]' },
};

export function MiniHanoiPreview({ className = '' }: MiniHanoiPreviewProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const pegs = useMemo(() => {
    const state: number[][] = [[3, 2, 1], [], []];
    for (let i = 0; i < stepIndex && i < OPTIMAL_3_DISK_MOVES.length; i += 1) {
      const [from, to] = OPTIMAL_3_DISK_MOVES[i];
      const disk = state[from]?.pop();
      if (disk !== undefined) {
        state[to]?.push(disk);
      }
    }
    return state;
  }, [stepIndex]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => (prev >= OPTIMAL_3_DISK_MOVES.length ? 0 : prev + 1));
    }, 900);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  return (
    <Card className={`flex flex-col gap-4 p-5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-wider text-secondary">
            Live 3-Disk Recursion Preview
          </p>
          <h3 className="font-subheading text-base font-bold text-primary">
            Towers of Hanoi (2³ − 1 = 7 Moves)
          </h3>
        </div>
        <Badge className="font-mono">
          Step {stepIndex} / {OPTIMAL_3_DISK_MOVES.length}
        </Badge>
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-xl border-2 border-[var(--border-ink)] bg-[var(--surface-muted)] p-4">
        {pegs.map((stack, pegIdx) => (
          <div key={PEG_LABELS[pegIdx]} className="flex flex-col items-center">
            <div className="relative flex h-28 w-full flex-col-reverse items-center justify-start gap-1.5 border-b-4 border-[var(--border-ink)] pb-1.5">
              <div
                aria-hidden="true"
                className="absolute bottom-0 top-2 w-1.5 rounded-t bg-[var(--border-ink)]"
              />
              {stack.map((disk) => {
                const style = DISK_STYLES[disk] ?? DISK_STYLES[1];
                return (
                  <div
                    key={disk}
                    className={`relative z-10 flex h-5 items-center justify-center rounded-md border-2 border-[var(--border-ink)] font-mono text-[11px] font-bold text-[var(--text-on-accent)] shadow-[2px_2px_0px_var(--border-ink)] transition-all ${style.width} ${style.bg}`}
                  >
                    D{disk}
                  </div>
                );
              })}
            </div>
            <span className="mt-2 font-mono text-[11px] font-semibold text-secondary">
              {PEG_LABELS[pegIdx]}
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setIsPlaying((prev) => !prev)}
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
          type="button"
          variant="ghost"
          onClick={() => {
            setIsPlaying(false);
            setStepIndex(0);
          }}
          leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
        >
          Reset
        </Button>
      </div>
    </Card>
  );
}

export default MiniHanoiPreview;