import type { ScoreUpsertStatus } from '@/core/types/dsa.types';

export interface RunResult {
  movesUsed: number | null;
  durationSeconds: number;
}

export type UpsertStatus = ScoreUpsertStatus;

/** Fewer moves wins. With equal moves (or no move count), the faster time wins. Ties are not better. */
export function isBetterRun(next: RunResult, best: RunResult): boolean {
  if (next.movesUsed !== null && best.movesUsed !== null) {
    if (next.movesUsed < best.movesUsed) return true;
    if (next.movesUsed > best.movesUsed) return false;
  }
  return next.durationSeconds < best.durationSeconds;
}
