import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isBetterRun, type RunResult } from '@/core/dsa/personalBest';
import {
  propagateRename,
  upsertChallengeScore,
  upsertHanoiScore,
} from '@/server/upsertPersonalBest';
import type { ChallengeScoreInput, ScoreInput } from '@/server/validators';

/* ---------- in-memory db ---------- */


const mem = vi.hoisted(() => {
  const conflict = () =>
    Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });

  const createTable = (uniqueName: string | null, uniqueFields: string[]) => {
    const t = {
      rows: [] as any[],
      seq: 0,
      createCalls: 0,
      findCalls: 0,
      raceRow: null as any, // a competing row inserted just before create fails
      alwaysConflict: false,
      createError: null as unknown,

      reset() {
        t.rows = [];
        t.seq = 0;
        t.createCalls = 0;
        t.findCalls = 0;
        t.raceRow = null;
        t.alwaysConflict = false;
        t.createError = null;
      },
      find(key: any) {
        return t.rows.find((r) => uniqueFields.every((f) => r[f] === key[f]));
      },
      async findUnique({ where }: any) {
        t.findCalls += 1;
        const row = uniqueName ? t.find(where[uniqueName]) : undefined;
        return row ? { ...row } : null;
      },
      async create({ data }: any) {
        t.createCalls += 1;
        if (t.createError) throw t.createError;
        if (t.alwaysConflict) throw conflict();
        if (t.raceRow) {
          const racer = t.raceRow;
          t.raceRow = null;
          t.rows.push({ id: `row_${++t.seq}`, ...racer });
          throw conflict();
        }
        if (uniqueName && t.find(data)) throw conflict();
        const row = { id: `row_${++t.seq}`, ...data };
        t.rows.push(row);
        return { ...row };
      },
      async update({ where, data }: any) {
        const row = t.rows.find((r) => r.id === where.id);
        if (!row) throw new Error('Record not found');
        Object.assign(row, data);
        return { ...row };
      },
      async updateMany({ where, data }: any) {
        let count = 0;
        for (const r of t.rows) {
          if (r.clientId !== where.clientId) continue;
          if (where.NOT && Object.entries(where.NOT).every(([k, v]) => r[k] === v)) continue;
          Object.assign(r, data);
          count += 1;
        }
        return { count };
      },
    };
    return t;
  };

  const tables = {
    hanoiScore: createTable('clientId_diskCount', ['clientId', 'diskCount']),
    challengeScore: createTable('clientId_challengeId', ['clientId', 'challengeId']),
    savedTree: createTable(null, []),
  };
  const resetAll = () => Object.values(tables).forEach((t) => t.reset());
  return { tables, resetAll };
});


vi.mock('@/server/db', () => ({ db: mem.tables }));

const CLIENT = '11111111-1111-4111-8111-111111111111';
const OTHER_CLIENT = '22222222-2222-4222-8222-222222222222';

const challengeInput = (over: Partial<ChallengeScoreInput> = {}): ChallengeScoreInput => ({
  clientId: CLIENT,
  playerName: 'Ada',
  challengeId: 'hanoi-1',
  challengeTitle: 'First Tower',
  caseStudy: 'TOWERS_OF_HANOI',
  difficulty: 'Beginner',
  xpEarned: 30,
  movesUsed: 10,
  durationSeconds: 40,
  ...over,
});

const hanoiInput = (over: Partial<ScoreInput> = {}): ScoreInput => ({
  clientId: CLIENT,
  playerName: 'Ada',
  diskCount: 3,
  movesUsed: 9,
  optimalMoves: 7,
  durationSeconds: 40,
  ...over,
});

beforeEach(() => {
  mem.resetAll();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ---------- isBetterRun ---------- */

describe('TC-PERSONALBEST: isBetterRun comparison rules', () => {
  const run = (movesUsed: number | null, durationSeconds: number): RunResult => ({
    movesUsed,
    durationSeconds,
  });

  describe('both runs have a move count', () => {
    it('fewer moves wins, even when slower', () => {
      expect(isBetterRun(run(5, 100), run(7, 10))).toBe(true);
    });

    it('more moves loses, even when faster', () => {
      expect(isBetterRun(run(9, 1), run(7, 100))).toBe(false);
    });

    it('equal moves: the faster time wins', () => {
      expect(isBetterRun(run(7, 20), run(7, 30))).toBe(true);
    });

    it('equal moves: a slower time loses', () => {
      expect(isBetterRun(run(7, 40), run(7, 30))).toBe(false);
    });

    it('an exact tie is not better', () => {
      expect(isBetterRun(run(7, 30), run(7, 30))).toBe(false);
    });

    it('0 moves counts as a real move count', () => {
      expect(isBetterRun(run(0, 10), run(3, 5))).toBe(true);
      expect(isBetterRun(run(3, 5), run(0, 10))).toBe(false);
    });
  });

  describe('no move count on either run', () => {
    it('faster wins', () => {
      expect(isBetterRun(run(null, 20), run(null, 30))).toBe(true);
    });

    it('slower loses', () => {
      expect(isBetterRun(run(null, 40), run(null, 30))).toBe(false);
    });

    it('equal time is not better', () => {
      expect(isBetterRun(run(null, 30), run(null, 30))).toBe(false);
    });
  });

  describe('only one run has a move count (time decides)', () => {
    it('5 moves / 20s beats no moves / 30s', () => {
      expect(isBetterRun(run(5, 20), run(null, 30))).toBe(true);
    });

    it('no moves / 20s beats 5 moves / 30s', () => {
      expect(isBetterRun(run(null, 20), run(5, 30))).toBe(true);
    });

    it('5 moves / 40s does not beat no moves / 30s', () => {
      expect(isBetterRun(run(5, 40), run(null, 30))).toBe(false);
    });

    it('no moves / 30s does not beat 5 moves / 20s', () => {
      expect(isBetterRun(run(null, 30), run(5, 20))).toBe(false);
    });

    it('equal time is not better', () => {
      expect(isBetterRun(run(5, 30), run(null, 30))).toBe(false);
      expect(isBetterRun(run(null, 30), run(5, 30))).toBe(false);
    });
  });

  it('does not change its arguments', () => {
    const a = Object.freeze(run(5, 20));
    const b = Object.freeze(run(7, 30));
    expect(() => isBetterRun(a, b)).not.toThrow();
  });
});

/* ---------- upsertChallengeScore ---------- */

describe('TC-PERSONALBEST: upsertChallengeScore', () => {
  const table = () => mem.tables.challengeScore;

  it('creates a new score and reports "created"', async () => {
    const res = await upsertChallengeScore(challengeInput());
    expect(res.status).toBe('created');
    expect(table().rows).toHaveLength(1);
    expect(table().rows[0]).toMatchObject({
      clientId: CLIENT,
      playerName: 'Ada',
      challengeId: 'hanoi-1',
      challengeTitle: 'First Tower',
      caseStudy: 'TOWERS_OF_HANOI',
      difficulty: 'Beginner',
      xpEarned: 30,
      movesUsed: 10,
      durationSeconds: 40,
    });
  });

  it('stores movesUsed as null when it is missing', async () => {
    await upsertChallengeScore(challengeInput({ movesUsed: undefined }));
    expect(table().rows[0].movesUsed).toBeNull();
  });

  it('fewer moves reports "improved" and updates the stored run', async () => {
    await upsertChallengeScore(challengeInput());
    const res = await upsertChallengeScore(
      challengeInput({ movesUsed: 7, durationSeconds: 90, xpEarned: 45, challengeTitle: 'Renamed', difficulty: 'Intermediate' }),
    );
    expect(res.status).toBe('improved');
    expect(table().rows).toHaveLength(1);
    expect(table().rows[0]).toMatchObject({
      movesUsed: 7,
      durationSeconds: 90,
      xpEarned: 45,
      challengeTitle: 'Renamed',
      difficulty: 'Intermediate',
    });
  });

  it('same moves but faster time reports "improved"', async () => {
    await upsertChallengeScore(challengeInput());
    const res = await upsertChallengeScore(challengeInput({ durationSeconds: 25 }));
    expect(res.status).toBe('improved');
    expect(table().rows[0].durationSeconds).toBe(25);
  });

  it('5 moves / 20s improves on a stored run with no moves / 30s', async () => {
    await upsertChallengeScore(challengeInput({ movesUsed: null, durationSeconds: 30 }));
    const res = await upsertChallengeScore(challengeInput({ movesUsed: 5, durationSeconds: 20 }));
    expect(res.status).toBe('improved');
    expect(table().rows[0]).toMatchObject({ movesUsed: 5, durationSeconds: 20 });
  });

  it('a worse run reports "kept_best" and keeps the stored run', async () => {
    await upsertChallengeScore(challengeInput({ movesUsed: 7, durationSeconds: 30, xpEarned: 50 }));
    const res = await upsertChallengeScore(
      challengeInput({ movesUsed: 12, durationSeconds: 10, xpEarned: 5, challengeTitle: 'Other', difficulty: 'Boss' }),
    );
    expect(res.status).toBe('kept_best');
    expect(table().rows).toHaveLength(1);
    expect(table().rows[0]).toMatchObject({
      movesUsed: 7,
      durationSeconds: 30,
      xpEarned: 50,
      challengeTitle: 'First Tower',
      difficulty: 'Beginner',
    });
  });

  it('an identical run reports "kept_best"', async () => {
    await upsertChallengeScore(challengeInput());
    const res = await upsertChallengeScore(challengeInput());
    expect(res.status).toBe('kept_best');
  });

  it('a slower run with equal moves reports "kept_best"', async () => {
    await upsertChallengeScore(challengeInput());
    const res = await upsertChallengeScore(challengeInput({ durationSeconds: 99 }));
    expect(res.status).toBe('kept_best');
    expect(table().rows[0].durationSeconds).toBe(40);
  });

  it('"kept_best" only updates the player name', async () => {
    await upsertChallengeScore(challengeInput());
    const spy = vi.spyOn(table(), 'update');
    await upsertChallengeScore(challengeInput({ playerName: 'Ada L', durationSeconds: 99 }));
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith({
      where: { id: table().rows[0].id },
      data: { playerName: 'Ada L' },
    });
  });

  it('keeps the same row id when improving', async () => {
    const first = await upsertChallengeScore(challengeInput());
    const second = await upsertChallengeScore(challengeInput({ movesUsed: 5 }));
    expect(second.score.id).toBe(first.score.id);
  });

  it('different challenges and different players get separate rows', async () => {
    await upsertChallengeScore(challengeInput());
    const a = await upsertChallengeScore(challengeInput({ challengeId: 'hanoi-2' }));
    const b = await upsertChallengeScore(challengeInput({ clientId: OTHER_CLIENT }));
    expect(a.status).toBe('created');
    expect(b.status).toBe('created');
    expect(table().rows).toHaveLength(3);
  });

  describe('concurrent first submits (unique constraint race)', () => {
    it('retries after P2002 and treats the competing row as the existing score', async () => {
      table().raceRow = challengeInput({ movesUsed: 4, durationSeconds: 15 });
      const res = await upsertChallengeScore(challengeInput({ movesUsed: 5, durationSeconds: 20 }));
      expect(res.status).toBe('kept_best');
      expect(table().createCalls).toBe(1);
      expect(table().rows).toHaveLength(1);
      expect(table().rows[0]).toMatchObject({ movesUsed: 4, durationSeconds: 15 });
    });

    it('the retry can still improve on the competing row', async () => {
      table().raceRow = challengeInput({ movesUsed: 9, durationSeconds: 60 });
      const res = await upsertChallengeScore(challengeInput({ movesUsed: 5, durationSeconds: 20 }));
      expect(res.status).toBe('improved');
      expect(table().rows).toHaveLength(1);
      expect(table().rows[0]).toMatchObject({ movesUsed: 5, durationSeconds: 20 });
    });

    it('gives up after one retry if create keeps failing with P2002', async () => {
      table().alwaysConflict = true;
      await expect(upsertChallengeScore(challengeInput())).rejects.toMatchObject({ code: 'P2002' });
      expect(table().findCalls).toBe(2);
      expect(table().createCalls).toBe(2);
    });

    it('does not retry other database errors', async () => {
      table().createError = new Error('connection lost');
      await expect(upsertChallengeScore(challengeInput())).rejects.toThrow('connection lost');
      expect(table().createCalls).toBe(1);
    });
  });
});

/* ---------- upsertHanoiScore ---------- */

describe('TC-PERSONALBEST: upsertHanoiScore', () => {
  const table = () => mem.tables.hanoiScore;

  it('creates a new score and reports "created"', async () => {
    const res = await upsertHanoiScore(hanoiInput());
    expect(res.status).toBe('created');
    expect(table().rows[0]).toMatchObject({
      clientId: CLIENT,
      playerName: 'Ada',
      diskCount: 3,
      movesUsed: 9,
      optimalMoves: 7,
      durationSeconds: 40,
    });
  });

  it('fewer moves reports "improved"', async () => {
    await upsertHanoiScore(hanoiInput());
    const res = await upsertHanoiScore(hanoiInput({ movesUsed: 7, durationSeconds: 80 }));
    expect(res.status).toBe('improved');
    expect(table().rows).toHaveLength(1);
    expect(table().rows[0]).toMatchObject({ movesUsed: 7, durationSeconds: 80 });
  });

  it('equal moves and a faster time reports "improved"', async () => {
    await upsertHanoiScore(hanoiInput());
    const res = await upsertHanoiScore(hanoiInput({ durationSeconds: 20 }));
    expect(res.status).toBe('improved');
    expect(table().rows[0].durationSeconds).toBe(20);
  });

  it('more moves reports "kept_best" and keeps the best run', async () => {
    await upsertHanoiScore(hanoiInput({ movesUsed: 7, durationSeconds: 50 }));
    const res = await upsertHanoiScore(hanoiInput({ movesUsed: 15, durationSeconds: 5 }));
    expect(res.status).toBe('kept_best');
    expect(table().rows[0]).toMatchObject({ movesUsed: 7, durationSeconds: 50 });
  });

  it('an identical run reports "kept_best"', async () => {
    await upsertHanoiScore(hanoiInput());
    expect((await upsertHanoiScore(hanoiInput())).status).toBe('kept_best');
  });

  it('keeps a separate best for each disk count', async () => {
    await upsertHanoiScore(hanoiInput({ diskCount: 3, optimalMoves: 7, movesUsed: 7 }));
    const res = await upsertHanoiScore(hanoiInput({ diskCount: 4, optimalMoves: 15, movesUsed: 20 }));
    expect(res.status).toBe('created');
    expect(table().rows).toHaveLength(2);
  });

  it('retries after a P2002 race and compares with the competing row', async () => {
    table().raceRow = hanoiInput({ movesUsed: 7, durationSeconds: 30 });
    const res = await upsertHanoiScore(hanoiInput({ movesUsed: 9 }));
    expect(res.status).toBe('kept_best');
    expect(table().createCalls).toBe(1);
    expect(table().rows).toHaveLength(1);
  });

  it('gives up after one retry and rethrows other errors immediately', async () => {
    table().alwaysConflict = true;
    await expect(upsertHanoiScore(hanoiInput())).rejects.toMatchObject({ code: 'P2002' });
    expect(table().createCalls).toBe(2);

    mem.resetAll();
    table().createError = new Error('boom');
    await expect(upsertHanoiScore(hanoiInput())).rejects.toThrow('boom');
    expect(table().createCalls).toBe(1);
  });
});

/* ---------- renaming a player across leaderboard rows ---------- */

describe('TC-PERSONALBEST: renaming propagates across rows', () => {
  const seedAllTables = (clientId: string, playerName: string) => {
    mem.tables.hanoiScore.rows.push({ id: `h_${clientId}`, clientId, diskCount: 3, playerName });
    mem.tables.challengeScore.rows.push({ id: `c_${clientId}`, clientId, challengeId: 'x', playerName });
    mem.tables.savedTree.rows.push({ id: `t_${clientId}`, clientId, playerName });
  };
  const names = (clientId: string) => ({
    hanoi: mem.tables.hanoiScore.rows.find((r) => r.clientId === clientId)?.playerName,
    challenge: mem.tables.challengeScore.rows.find((r) => r.clientId === clientId)?.playerName,
    tree: mem.tables.savedTree.rows.find((r) => r.clientId === clientId)?.playerName,
  });

  it('propagateRename updates hanoi, challenge and tree rows for that client only', async () => {
    seedAllTables(CLIENT, 'Old Name');
    seedAllTables(OTHER_CLIENT, 'Someone Else');
    await propagateRename(CLIENT, 'New Name');
    expect(names(CLIENT)).toEqual({ hanoi: 'New Name', challenge: 'New Name', tree: 'New Name' });
    expect(names(OTHER_CLIENT)).toEqual({ hanoi: 'Someone Else', challenge: 'Someone Else', tree: 'Someone Else' });
  });

  it('only touches rows whose name actually differs', async () => {
    const spy = vi.spyOn(mem.tables.hanoiScore, 'updateMany');
    await propagateRename(CLIENT, 'Ada');
    expect(spy).toHaveBeenCalledWith({
      where: { clientId: CLIENT, NOT: { playerName: 'Ada' } },
      data: { playerName: 'Ada' },
    });
  });

  it('is safe when the client has no rows', async () => {
    await expect(propagateRename(CLIENT, 'Ada')).resolves.toBeUndefined();
  });

  it('a new challenge score renames the same client’s older rows', async () => {
    seedAllTables(CLIENT, 'Old Name');
    seedAllTables(OTHER_CLIENT, 'Someone Else');
    await upsertChallengeScore(challengeInput({ challengeId: 'new-one', playerName: 'New Name' }));
    expect(names(CLIENT)).toEqual({ hanoi: 'New Name', challenge: 'New Name', tree: 'New Name' });
    expect(names(OTHER_CLIENT).hanoi).toBe('Someone Else');
  });

  it('an improved challenge score renames the other rows too', async () => {
    await upsertChallengeScore(challengeInput());
    mem.tables.savedTree.rows.push({ id: 't1', clientId: CLIENT, playerName: 'Ada' });
    await upsertChallengeScore(challengeInput({ movesUsed: 5, playerName: 'Ada L' }));
    expect(mem.tables.savedTree.rows[0].playerName).toBe('Ada L');
    expect(mem.tables.challengeScore.rows[0].playerName).toBe('Ada L');
  });

  it('a "kept_best" result still applies the new name everywhere', async () => {
    await upsertChallengeScore(challengeInput({ movesUsed: 5 }));
    mem.tables.hanoiScore.rows.push({ id: 'h1', clientId: CLIENT, diskCount: 3, playerName: 'Ada' });
    const res = await upsertChallengeScore(challengeInput({ movesUsed: 20, playerName: 'Ada L' }));
    expect(res.status).toBe('kept_best');
    expect(mem.tables.challengeScore.rows[0].playerName).toBe('Ada L');
    expect(mem.tables.hanoiScore.rows[0].playerName).toBe('Ada L');
  });

  it('a Hanoi score renames challenge and tree rows', async () => {
    seedAllTables(CLIENT, 'Old Name');
    await upsertHanoiScore(hanoiInput({ diskCount: 5, optimalMoves: 31, movesUsed: 31, playerName: 'New Name' }));
    expect(names(CLIENT)).toEqual({ hanoi: 'New Name', challenge: 'New Name', tree: 'New Name' });
  });

  it('a "kept_best" Hanoi result still applies the new name', async () => {
    await upsertHanoiScore(hanoiInput({ movesUsed: 7 }));
    mem.tables.challengeScore.rows.push({ id: 'c1', clientId: CLIENT, challengeId: 'x', playerName: 'Ada' });
    const res = await upsertHanoiScore(hanoiInput({ movesUsed: 20, playerName: 'Ada L' }));
    expect(res.status).toBe('kept_best');
    expect(mem.tables.challengeScore.rows[0].playerName).toBe('Ada L');
  });
});
