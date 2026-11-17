import { db } from '@/server/db';
import { isBetterRun } from '@/core/dsa/personalBest';
import type { ScoreUpsertStatus } from '@/core/types/dsa.types';
import type { ChallengeScoreInput, ScoreInput } from '@/server/validators';

function isPrismaUniqueError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: unknown }).code === 'P2002'
  );
}

export async function propagateRename(clientId: string, playerName: string): Promise<void> {
  await Promise.all([
    db.hanoiScore.updateMany({
      where: { clientId, NOT: { playerName } },
      data: { playerName },
    }),
    db.challengeScore.updateMany({
      where: { clientId, NOT: { playerName } },
      data: { playerName },
    }),
    db.savedTree.updateMany({
      where: { clientId, NOT: { playerName } },
      data: { playerName },
    }),
  ]);
}

export async function upsertChallengeScore(
  input: ChallengeScoreInput & { movesUsed?: number | null }
): Promise<{
  status: ScoreUpsertStatus;
  score: Awaited<ReturnType<typeof db.challengeScore.create>>;
}> {
  const nextMoves = input.movesUsed ?? null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await db.challengeScore.findUnique({
      where: {
        clientId_challengeId: {
          clientId: input.clientId,
          challengeId: input.challengeId,
        },
      },
    });

    if (!existing) {
      try {
        const created = await db.challengeScore.create({
          data: {
            clientId: input.clientId,
            playerName: input.playerName,
            challengeId: input.challengeId,
            challengeTitle: input.challengeTitle,
            caseStudy: input.caseStudy,
            difficulty: input.difficulty,
            xpEarned: input.xpEarned,
            movesUsed: nextMoves,
            durationSeconds: input.durationSeconds,
          },
        });
        await propagateRename(input.clientId, input.playerName);
        return { status: 'created', score: created };
      } catch (err) {
        if (isPrismaUniqueError(err) && attempt === 0) {
          continue;
        }
        throw err;
      }
    }

    const improved = isBetterRun(
      { movesUsed: nextMoves, durationSeconds: input.durationSeconds },
      { movesUsed: existing.movesUsed ?? null, durationSeconds: existing.durationSeconds }
    );

    if (improved) {
      const updated = await db.challengeScore.update({
        where: { id: existing.id },
        data: {
          playerName: input.playerName,
          challengeTitle: input.challengeTitle,
          difficulty: input.difficulty,
          xpEarned: input.xpEarned,
          movesUsed: nextMoves,
          durationSeconds: input.durationSeconds,
        },
      });
      await propagateRename(input.clientId, input.playerName);
      return { status: 'improved', score: updated };
    }

    const updated = await db.challengeScore.update({
      where: { id: existing.id },
      data: {
        playerName: input.playerName,
      },
    });
    await propagateRename(input.clientId, input.playerName);
    return { status: 'kept_best', score: updated };
  }

  throw new Error('Failed to upsert challenge score after retry.');
}

export async function upsertHanoiScore(input: ScoreInput): Promise<{
  status: ScoreUpsertStatus;
  score: Awaited<ReturnType<typeof db.hanoiScore.create>>;
}> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await db.hanoiScore.findUnique({
      where: {
        clientId_diskCount: {
          clientId: input.clientId,
          diskCount: input.diskCount,
        },
      },
    });

    if (!existing) {
      try {
        const created = await db.hanoiScore.create({
          data: {
            clientId: input.clientId,
            playerName: input.playerName,
            diskCount: input.diskCount,
            movesUsed: input.movesUsed,
            optimalMoves: input.optimalMoves,
            durationSeconds: input.durationSeconds,
          },
        });
        await propagateRename(input.clientId, input.playerName);
        return { status: 'created', score: created };
      } catch (err) {
        if (isPrismaUniqueError(err) && attempt === 0) {
          continue;
        }
        throw err;
      }
    }

    const improved = isBetterRun(
      { movesUsed: input.movesUsed, durationSeconds: input.durationSeconds },
      { movesUsed: existing.movesUsed, durationSeconds: existing.durationSeconds }
    );

    if (improved) {
      const updated = await db.hanoiScore.update({
        where: { id: existing.id },
        data: {
          playerName: input.playerName,
          movesUsed: input.movesUsed,
          optimalMoves: input.optimalMoves,
          durationSeconds: input.durationSeconds,
        },
      });
      await propagateRename(input.clientId, input.playerName);
      return { status: 'improved', score: updated };
    }

    const updated = await db.hanoiScore.update({
      where: { id: existing.id },
      data: {
        playerName: input.playerName,
      },
    });
    await propagateRename(input.clientId, input.playerName);
    return { status: 'kept_best', score: updated };
  }

  throw new Error('Failed to upsert Hanoi score after retry.');
}
