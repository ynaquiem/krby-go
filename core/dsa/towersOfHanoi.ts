import type { HanoiMove, HanoiRodId, MemoryFrame } from '@/core/types/dsa.types';

export const MIN_HANOI_DISKS = 3;
export const MAX_HANOI_DISKS = 7;

export const HANOI_TRACER_LINES: string[] = [
  'function solve(n, source, aux, dest) {',
  '  if (n === 0) return;',
  '  solve(n - 1, source, dest, aux);',
  '  moveDisk(n, source, dest);',
  '  solve(n - 1, aux, source, dest);',
  '  return;',
  '}',
];

interface CallFrameRecord {
  n: number;
  source: HanoiRodId;
  aux: HanoiRodId;
  dest: HanoiRodId;
  depth: number;
}

function cloneRods(rods: Record<HanoiRodId, number[]>): Record<HanoiRodId, number[]> {
  return {
    A: [...rods.A],
    B: [...rods.B],
    C: [...rods.C],
  };
}

function buildMemoryFrames(
  stack: CallFrameRecord[],
  totalDisks: number,
  topStatus: 'active' | 'returning'
): MemoryFrame[] {
  return stack.map((frame, index) => {
    const isTop = index === stack.length - 1;
    return {
      id: `solve-${frame.n}-${frame.depth}`,
      label: `solve(${frame.n}, ${frame.source}, ${frame.aux}, ${frame.dest})`,
      sublabel: `Depth: ${frame.depth} / ${totalDisks}`,
      status: isTop ? topStatus : 'waiting',
    };
  });
}

/**
 * Pure TypeScript Towers of Hanoi game engine and recursive Call Stack tracer.
 */
export class TowersOfHanoiGame {
  private readonly diskCount: number;
  private rods: Record<HanoiRodId, number[]>;
  private moveCount: number;

  constructor(diskCount: number) {
    if (!Number.isInteger(diskCount) || diskCount < MIN_HANOI_DISKS || diskCount > MAX_HANOI_DISKS) {
      throw new RangeError(
        `diskCount must be an integer between ${MIN_HANOI_DISKS} and ${MAX_HANOI_DISKS}`
      );
    }
    this.diskCount = diskCount;
    this.rods = { A: [], B: [], C: [] };
    this.moveCount = 0;
    this.reset();
  }

  public getDiskCount(): number {
    return this.diskCount;
  }

  public getRods(): Record<HanoiRodId, number[]> {
    return cloneRods(this.rods);
  }

  public getMoveCount(): number {
    return this.moveCount;
  }

  public getOptimalMoveCount(): number {
    return 2 ** this.diskCount - 1;
  }

  public isSolved(): boolean {
    return (
      this.rods.A.length === 0 &&
      this.rods.B.length === 0 &&
      this.rods.C.length === this.diskCount
    );
  }

  public reset(): void {
    const initial: number[] = [];
    for (let disk = this.diskCount; disk >= 1; disk -= 1) {
      initial.push(disk);
    }
    this.rods = {
      A: initial,
      B: [],
      C: [],
    };
    this.moveCount = 0;
  }

  public canMove(from: HanoiRodId, to: HanoiRodId): boolean {
    if (from === to) return false;
    const sourceRod = this.rods[from];
    const destRod = this.rods[to];
    if (sourceRod.length === 0) return false;
    const movingDisk = sourceRod[sourceRod.length - 1];
    if (destRod.length === 0) return true;
    const topDestDisk = destRod[destRod.length - 1];
    return movingDisk < topDestDisk;
  }

  public moveDisk(from: HanoiRodId, to: HanoiRodId): { ok: boolean; error?: string } {
    if (from === to) {
      return { ok: false, error: 'Source and destination pegs must be different.' };
    }
    const sourceRod = this.rods[from];
    if (sourceRod.length === 0) {
      return { ok: false, error: `Peg ${from} has no disks to move.` };
    }
    const movingDisk = sourceRod[sourceRod.length - 1];
    const destRod = this.rods[to];
    if (destRod.length > 0) {
      const targetTop = destRod[destRod.length - 1];
      if (movingDisk > targetTop) {
        return {
          ok: false,
          error: `Illegal Move: Cannot place Disk #${movingDisk} on top of smaller Disk #${targetTop}.`,
        };
      }
    }

    sourceRod.pop();
    destRod.push(movingDisk);
    this.moveCount += 1;
    return { ok: true };
  }

  /**
   * Generates the exact recursive trace including initial, call enter, disk move, call return, and final states.
   * Total steps = 2 * (2^(N + 1) - 1) + (2^N - 1) + 2 (39 for N = 3).
   */
  public static generateOptimalSolution(diskCount: number): HanoiMove[] {
    if (!Number.isInteger(diskCount) || diskCount < MIN_HANOI_DISKS || diskCount > MAX_HANOI_DISKS) {
      throw new RangeError(
        `diskCount must be an integer between ${MIN_HANOI_DISKS} and ${MAX_HANOI_DISKS}`
      );
    }

    const rods: Record<HanoiRodId, number[]> = {
      A: [],
      B: [],
      C: [],
    };
    for (let disk = diskCount; disk >= 1; disk -= 1) {
      rods.A.push(disk);
    }

    const moves: HanoiMove[] = [];
    const callStack: CallFrameRecord[] = [];
    let diskMovesSoFar = 0;

    const pushStep = (
      partial: Omit<HanoiMove, 'step' | 'diskMovesSoFar' | 'rodsSnapshot'>
    ) => {
      moves.push({
        step: moves.length,
        diskMovesSoFar,
        rodsSnapshot: cloneRods(rods),
        ...partial,
      });
    };

    pushStep({
      disk: null,
      from: null,
      to: null,
      activeCodeLine: 1,
      explanationTitle: `Initialize ${diskCount}-Disk Puzzle`,
      explanationDetail: `All ${diskCount} disks start on Peg A. Optimal solution requires 2^${diskCount} - 1 = ${2 ** diskCount - 1} moves.`,
      memoryFrames: [],
    });

    const solve = (
      n: number,
      source: HanoiRodId,
      aux: HanoiRodId,
      dest: HanoiRodId,
      depth: number
    ): void => {
      if (n === 0) {
        pushStep({
          disk: null,
          from: null,
          to: null,
          activeCodeLine: 2,
          explanationTitle: `Base Case Check: solve(0, ${source}, ${aux}, ${dest})`,
          explanationDetail: 'n === 0 reached; no disks remain in this subproblem.',
          memoryFrames: buildMemoryFrames(callStack, diskCount, 'active'),
        });
        pushStep({
          disk: null,
          from: null,
          to: null,
          activeCodeLine: 2,
          explanationTitle: `Base Case Return: solve(0, ${source}, ${aux}, ${dest})`,
          explanationDetail: 'Returning immediately to caller without moving a disk.',
          memoryFrames: buildMemoryFrames(callStack, diskCount, 'active'),
        });
        return;
      }

      callStack.push({ n, source, aux, dest, depth });
      pushStep({
        disk: null,
        from: null,
        to: null,
        activeCodeLine: 1,
        explanationTitle: `Enter solve(${n}, ${source}, ${aux}, ${dest})`,
        explanationDetail: `Pushed activation frame at recursion depth ${depth} / ${diskCount} to move ${n} disk(s) from Peg ${source} to Peg ${dest}.`,
        memoryFrames: buildMemoryFrames(callStack, diskCount, 'active'),
      });

      solve(n - 1, source, dest, aux, depth + 1);

      const popped = rods[source].pop();
      if (popped !== undefined) {
        rods[dest].push(popped);
      }
      diskMovesSoFar += 1;

      pushStep({
        disk: n,
        from: source,
        to: dest,
        activeCodeLine: 4,
        explanationTitle: `Move Disk #${n}: Peg ${source} -> Peg ${dest}`,
        explanationDetail: `Disk #${n} shifts from Peg ${source} to Peg ${dest} (move ${diskMovesSoFar} of ${2 ** diskCount - 1}).`,
        memoryFrames: buildMemoryFrames(callStack, diskCount, 'active'),
      });

      solve(n - 1, aux, source, dest, depth + 1);

      pushStep({
        disk: null,
        from: null,
        to: null,
        activeCodeLine: 6,
        explanationTitle: `Return from solve(${n}, ${source}, ${aux}, ${dest})`,
        explanationDetail: `Subproblem of size ${n} complete; popping frame at depth ${depth} / ${diskCount}.`,
        memoryFrames: buildMemoryFrames(callStack, diskCount, 'returning'),
      });
      callStack.pop();
    };

    solve(diskCount, 'A', 'B', 'C', 1);

    pushStep({
      disk: null,
      from: null,
      to: null,
      activeCodeLine: 7,
      explanationTitle: `Puzzle Solved in ${diskMovesSoFar} Optimal Moves`,
      explanationDetail: `All ${diskCount} disks now rest in descending order on Peg C with an empty Call Stack.`,
      memoryFrames: [],
    });

    return moves;
  }
}