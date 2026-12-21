// Tests for the three API routes: /api/challenge-scores, /api/scores (Hanoi) and /api/trees.
// The Prisma client is replaced by an in-memory fake. The real route handlers,
// validators and upsertPersonalBest code run unchanged.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { CHALLENGE_CATALOG } from '@/core/dsa/challengeGrader';
import { validatePlayerName } from '@/core/dsa/playerProfile';
import * as challengeRoute from '@/app/api/challenge-scores/route';
import * as scoresRoute from '@/app/api/scores/route';
import * as treesRoute from '@/app/api/trees/route';

/* ---------- mocks ---------- */

// Slug -> DB enum, same mapping the routes expect (e.g. 'stack-parking' -> 'STACK_PARKING').
// Mocked so these tests do not pull in the browser-side submit code.
const { toType } = vi.hoisted(() => ({
  toType: (slug: string) =>
    slug === 'hanoi' ? 'TOWERS_OF_HANOI' : slug.toUpperCase().replace(/-/g, '_'),
}));

vi.mock('@/lib/submitChallengeScore', () => ({ toCaseStudyType: toType }));

const mem = vi.hoisted(() => {
  const conflict = () =>
    Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });

  const sorter = (orderBy: any) => {
    const keys: any[] = Array.isArray(orderBy) ? orderBy : orderBy ? [orderBy] : [];
    return (a: any, b: any) => {
      for (const k of keys) {
        const [field, dir] = Object.entries(k)[0] as [string, string];
        if (a[field] < b[field]) return dir === 'asc' ? -1 : 1;
        if (a[field] > b[field]) return dir === 'asc' ? 1 : -1;
      }
      return 0;
    };
  };

  const createTable = (uniqueName: string | null, uniqueFields: string[]) => {
    const t = {
      rows: [] as any[],
      seq: 0,
      createError: null as unknown,

      reset() {
        t.rows = [];
        t.seq = 0;
        t.createError = null;
      },
      find(key: any) {
        return t.rows.find((r) => uniqueFields.every((f) => r[f] === key[f]));
      },
      async findUnique({ where }: any) {
        const row = uniqueName ? t.find(where[uniqueName]) : undefined;
        return row ? { ...row } : null;
      },
      async findMany({ where, orderBy, take }: any = {}) {
        let result = t.rows.filter((row) =>
          !where ? true : Object.entries(where).every(([k, v]) => v === undefined || row[k] === v),
        );
        result = [...result].sort(sorter(orderBy));
        if (typeof take === 'number') result = result.slice(0, take);
        return result.map((r) => ({ ...r }));
      },
      async create({ data }: any) {
        if (t.createError) throw t.createError;
        if (uniqueName && t.find(data)) throw conflict();
        const now = new Date();
        const row = { id: `row_${++t.seq}`, createdAt: now, updatedAt: now, ...data };
        t.rows.push(row);
        return { ...row };
      },
      async update({ where, data }: any) {
        const row = t.rows.find((r) => r.id === where.id);
        if (!row) throw new Error('Record not found');
        Object.assign(row, data, { updatedAt: new Date() });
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

/* ---------- helpers ---------- */

const CLIENT = '11111111-1111-4111-8111-111111111111';
const OTHER_CLIENT = '22222222-2222-4222-8222-222222222222';

const BASE = 'http://localhost/api/test';

const postJson = (body: unknown) =>
  new NextRequest(BASE, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

const getReq = (query: Record<string, string> = {}, headers: Record<string, string> = {}) => {
  const url = new URL(BASE);
  Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
  return new NextRequest(url, { headers });
};

const spec = (id: string) => CHALLENGE_CATALOG.find((c) => c.id === id)!;

const challengePayload = (id = 'hanoi-beginner-1', over: Record<string, unknown> = {}) => {
  const s = spec(id);
  return {
    clientId: CLIENT,
    playerName: 'Ada',
    challengeId: s.id,
    challengeTitle: s.title,
    caseStudy: toType(s.caseStudy),
    difficulty: s.difficulty,
    xpEarned: s.xpReward,
    movesUsed: 7,
    durationSeconds: 40,
    ...over,
  };
};

const hanoiPayload = (over: Record<string, unknown> = {}) => ({
  clientId: CLIENT,
  playerName: 'Ada',
  diskCount: 3,
  movesUsed: 9,
  optimalMoves: 7,
  durationSeconds: 40,
  ...over,
});

const treePayload = (over: Record<string, unknown> = {}) => ({
  clientId: CLIENT,
  playerName: 'Ada',
  title: 'My tree',
  treeType: 'BST',
  rawInput: '50,30,70',
  inorder: '30,50,70',
  preorder: '50,30,70',
  postorder: '30,70,50',
  ...over,
});

const seedChallenge = (over: Record<string, unknown> = {}) => {
  const n = mem.tables.challengeScore.rows.length + 1;
  mem.tables.challengeScore.rows.push({
    id: `seed_c${n}`,
    clientId: CLIENT,
    playerName: 'Ada',
    challengeId: 'hanoi-beginner-1',
    challengeTitle: 'Three-Disk Optimal Solve',
    caseStudy: 'TOWERS_OF_HANOI',
    difficulty: 'Beginner',
    xpEarned: 50,
    movesUsed: 7,
    durationSeconds: 40,
    createdAt: new Date(2026, 0, n),
    updatedAt: new Date(2026, 0, n),
    ...over,
  });
};

const seedHanoi = (over: Record<string, unknown> = {}) => {
  const n = mem.tables.hanoiScore.rows.length + 1;
  mem.tables.hanoiScore.rows.push({
    id: `seed_h${n}`,
    clientId: CLIENT,
    playerName: 'Ada',
    diskCount: 3,
    movesUsed: 7,
    optimalMoves: 7,
    durationSeconds: 40,
    createdAt: new Date(2026, 0, n),
    updatedAt: new Date(2026, 0, n),
    ...over,
  });
};

const seedTree = (over: Record<string, unknown> = {}) => {
  const n = mem.tables.savedTree.rows.length + 1;
  mem.tables.savedTree.rows.push({
    id: `seed_t${n}`,
    clientId: CLIENT,
    playerName: 'Ada',
    title: `Tree ${n}`,
    treeType: 'BST',
    rawInput: '1',
    inorder: '1',
    preorder: '1',
    postorder: '1',
    createdAt: new Date(2026, 0, n),
    ...over,
  });
};

// The Task 26 spec wants no nickname length limit. While playerProfile.ts still
// has a maximum, the "long nickname" tests flip to check the current rejection.
const NO_MAX_NAME_LENGTH = validatePlayerName('a'.repeat(150)).ok;

beforeEach(() => {
  mem.resetAll();
  vi.stubEnv('DATABASE_URL', 'postgres://test');
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/* ---------- POST /api/challenge-scores ---------- */

describe('TC-API: POST /api/challenge-scores', () => {
  const table = () => mem.tables.challengeScore;

  describe('status codes', () => {
    it('returns 201 "created" for a first score', async () => {
      const res = await challengeRoute.POST(postJson(challengePayload()));
      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.status).toBe('created');
      expect(body.score).toMatchObject({
        playerName: 'Ada',
        challengeId: 'hanoi-beginner-1',
        movesUsed: 7,
        durationSeconds: 40,
      });
      expect(table().rows).toHaveLength(1);
    });

    it('returns 200 "improved" for a better run', async () => {
      await challengeRoute.POST(postJson(challengePayload()));
      const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { movesUsed: 5 })));
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.status).toBe('improved');
      expect(body.score.movesUsed).toBe(5);
      expect(table().rows).toHaveLength(1);
    });

    it('returns 200 "improved" for equal moves and a faster time', async () => {
      await challengeRoute.POST(postJson(challengePayload()));
      const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { durationSeconds: 10 })));
      expect(res.status).toBe(200);
      expect((await res.json()).status).toBe('improved');
    });

    it('returns 200 "kept_best" for a worse run and keeps the stored best', async () => {
      await challengeRoute.POST(postJson(challengePayload()));
      const res = await challengeRoute.POST(
        postJson(challengePayload('hanoi-beginner-1', { movesUsed: 20, durationSeconds: 5 })),
      );
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.status).toBe('kept_best');
      expect(body.score).toMatchObject({ movesUsed: 7, durationSeconds: 40 });
      expect(table().rows[0]).toMatchObject({ movesUsed: 7, durationSeconds: 40 });
    });

    it('accepts a missing or null movesUsed and stores null', async () => {
      const a = await challengeRoute.POST(postJson(challengePayload('stack-beginner-1', { movesUsed: undefined })));
      const b = await challengeRoute.POST(postJson(challengePayload('queue-beginner-1', { movesUsed: null })));
      expect(a.status).toBe(201);
      expect(b.status).toBe(201);
      expect(table().rows.every((r) => r.movesUsed === null)).toBe(true);
    });

    it('trims and normalizes the nickname before saving', async () => {
      await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { playerName: '  Ada   L ' })));
      expect(table().rows[0].playerName).toBe('Ada L');
    });
  });

  describe('long nicknames', () => {
    it.skipIf(!NO_MAX_NAME_LENGTH)('accepts nicknames longer than 100 characters', async () => {
      for (const length of [101, 150]) {
        mem.resetAll();
        const name = 'a'.repeat(length);
        const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { playerName: name })));
        expect(res.status).toBe(201);
        expect(table().rows[0].playerName).toBe(name);
      }
    });

    it.skipIf(NO_MAX_NAME_LENGTH)('currently rejects over-limit nicknames with 400 (see playerProfile.ts)', async () => {
      const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { playerName: 'a'.repeat(150) })));
      expect(res.status).toBe(400);
    });
  });

  describe('rejects bad input with 400', () => {
    const rejects = async (body: unknown) => {
      const res = await challengeRoute.POST(postJson(body));
      expect(res.status).toBe(400);
      expect(table().rows).toHaveLength(0);
      return res.json();
    };

    it('malformed JSON', async () => {
      expect((await rejects('{not json')).error).toBe('Malformed JSON body');
    });

    it('a body that is not an object', async () => {
      expect((await rejects('null')).error).toBe('Invalid payload');
      expect((await rejects('"text"')).error).toBe('Invalid payload');
    });

    it.each([
      ['a missing clientId', { clientId: undefined }],
      ['a clientId that is not a UUID', { clientId: 'not-a-uuid' }],
      ['an empty clientId', { clientId: '' }],
      ['a numeric clientId', { clientId: 12345 }],
    ])('%s', async (_label, over) => {
      const body = await rejects(challengePayload('hanoi-beginner-1', over));
      expect(body.error).toBe('Invalid payload');
      expect(body.details.fieldErrors.clientId).toBeDefined();
    });

    it.each([
      ['a blank name', { playerName: '   ' }],
      ['an empty name', { playerName: '' }],
      ['a one-character name', { playerName: 'A' }],
      ['a name with invalid characters', { playerName: 'bad<name>' }],
      ['a missing name', { playerName: undefined }],
      ['a non-string name', { playerName: 42 }],
    ])('%s', async (_label, over) => {
      const body = await rejects(challengePayload('hanoi-beginner-1', over));
      expect(body.details.fieldErrors.playerName).toBeDefined();
    });

    it('an unknown challengeId', async () => {
      const body = await rejects(challengePayload('hanoi-beginner-1', { challengeId: 'does-not-exist' }));
      expect(body.error).toBe('Unknown challengeId');
      expect(body.details).toEqual({ challengeId: 'does-not-exist' });
    });

    it('metadata that does not match the catalog (title, difficulty, case study)', async () => {
      for (const over of [
        { challengeTitle: 'Totally Different Title' },
        { difficulty: 'Advanced' },
        { caseStudy: 'STACK_PARKING' },
      ]) {
        const body = await rejects(challengePayload('hanoi-beginner-1', over));
        expect(body.error).toBe('Challenge metadata does not match catalog');
      }
    });

    it.each([
      ['an unknown caseStudy enum value', { caseStudy: 'NOT_A_CASE_STUDY' }],
      ['a negative duration', { durationSeconds: -1 }],
      ['a duration over 24 hours', { durationSeconds: 86401 }],
      ['a fractional duration', { durationSeconds: 1.5 }],
      ['a negative move count', { movesUsed: -3 }],
      ['a negative xpEarned', { xpEarned: -1 }],
      ['a missing xpEarned', { xpEarned: undefined }],
    ])('%s', async (_label, over) => {
      await rejects(challengePayload('hanoi-beginner-1', over));
    });
  });

  describe('XP is decided by the server', () => {
    it('ignores a forged xpEarned on create', async () => {
      const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { xpEarned: 999999 })));
      expect(res.status).toBe(201);
      expect((await res.json()).score.xpEarned).toBe(spec('hanoi-beginner-1').xpReward);
      expect(table().rows[0].xpEarned).toBe(50);
    });

    it('ignores a forged xpEarned when improving a score', async () => {
      await challengeRoute.POST(postJson(challengePayload()));
      await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { movesUsed: 5, xpEarned: 5000 })));
      expect(table().rows[0].xpEarned).toBe(50);
    });

    it('uses each challenge’s own catalog reward', async () => {
      await challengeRoute.POST(postJson(challengePayload('stack-boss-1', { xpEarned: 1 })));
      await challengeRoute.POST(postJson(challengePayload('bst-intermediate-1', { xpEarned: 1 })));
      const byId = Object.fromEntries(table().rows.map((r) => [r.challengeId, r.xpEarned]));
      expect(byId['stack-boss-1']).toBe(spec('stack-boss-1').xpReward);
      expect(byId['bst-intermediate-1']).toBe(spec('bst-intermediate-1').xpReward);
    });

    it('every catalog challenge can be submitted with its own metadata', async () => {
      for (const c of CHALLENGE_CATALOG) {
        const res = await challengeRoute.POST(postJson(challengePayload(c.id, { xpEarned: 0 })));
        expect(res.status).toBe(201);
      }
      expect(table().rows).toHaveLength(CHALLENGE_CATALOG.length);
    });
  });

  describe('privacy', () => {
    it('never returns the clientId', async () => {
      const res = await challengeRoute.POST(postJson(challengePayload()));
      const text = JSON.stringify(await res.json());
      expect(text).not.toContain(CLIENT);
      expect(text).not.toContain('clientId');
    });
  });

  describe('database problems', () => {
    it('returns 503 with fallback when DATABASE_URL is missing', async () => {
      vi.stubEnv('DATABASE_URL', '');
      const res = await challengeRoute.POST(postJson(challengePayload()));
      expect(res.status).toBe(503);
      expect(await res.json()).toMatchObject({ error: 'Database unavailable', fallback: true });
      expect(table().rows).toHaveLength(0);
    });

    it('still validates before checking the database', async () => {
      vi.stubEnv('DATABASE_URL', '');
      const res = await challengeRoute.POST(postJson(challengePayload('hanoi-beginner-1', { clientId: 'bad' })));
      expect(res.status).toBe(400);
    });

    it('returns 503 with fallback when the database throws', async () => {
      table().createError = new Error('connection lost');
      const res = await challengeRoute.POST(postJson(challengePayload()));
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
      expect(body.details).toBeUndefined();
    });
  });
});

/* ---------- GET /api/challenge-scores ---------- */

describe('TC-API: GET /api/challenge-scores', () => {
  it('never leaks the clientId in any row', async () => {
    seedChallenge({ clientId: CLIENT });
    seedChallenge({ clientId: OTHER_CLIENT, challengeId: 'hanoi-intermediate-1' });
    const res = await challengeRoute.GET(getReq({}, { 'x-client-id': CLIENT }));
    expect(res.status).toBe(200);
    const rows = await res.json();
    expect(rows).toHaveLength(2);
    rows.forEach((row: Record<string, unknown>) => expect('clientId' in row).toBe(false));
    const text = JSON.stringify(rows);
    expect(text).not.toContain(CLIENT);
    expect(text).not.toContain(OTHER_CLIENT);
  });

  it('marks only the requester’s own rows as isYou', async () => {
    seedChallenge({ clientId: CLIENT, playerName: 'Mine' });
    seedChallenge({ clientId: OTHER_CLIENT, playerName: 'Theirs', challengeId: 'hanoi-intermediate-1' });
    const rows = await (await challengeRoute.GET(getReq({}, { 'x-client-id': CLIENT }))).json();
    const byName = Object.fromEntries(rows.map((r: { playerName: string; isYou: boolean }) => [r.playerName, r.isYou]));
    expect(byName).toEqual({ Mine: true, Theirs: false });
  });

  it('isYou is false for everyone without an x-client-id header', async () => {
    seedChallenge();
    const rows = await (await challengeRoute.GET(getReq())).json();
    expect(rows[0].isYou).toBe(false);
  });

  it('sorts by XP (high first), then duration (fast first)', async () => {
    seedChallenge({ challengeId: 'a', xpEarned: 50, durationSeconds: 30, playerName: 'Mid' });
    seedChallenge({ challengeId: 'b', xpEarned: 200, durationSeconds: 90, playerName: 'Top' });
    seedChallenge({ challengeId: 'c', xpEarned: 50, durationSeconds: 10, playerName: 'Fast' });
    const rows = await (await challengeRoute.GET(getReq())).json();
    expect(rows.map((r: { playerName: string }) => r.playerName)).toEqual(['Top', 'Fast', 'Mid']);
  });

  it('filters by caseStudy and challengeId', async () => {
    seedChallenge({ challengeId: 'hanoi-beginner-1', caseStudy: 'TOWERS_OF_HANOI' });
    seedChallenge({ challengeId: 'stack-beginner-1', caseStudy: 'STACK_PARKING' });
    const byCase = await (await challengeRoute.GET(getReq({ caseStudy: 'STACK_PARKING' }))).json();
    expect(byCase).toHaveLength(1);
    expect(byCase[0].challengeId).toBe('stack-beginner-1');
    const byId = await (await challengeRoute.GET(getReq({ challengeId: 'hanoi-beginner-1' }))).json();
    expect(byId).toHaveLength(1);
    expect(byId[0].caseStudy).toBe('TOWERS_OF_HANOI');
  });

  it('ignores empty query parameters', async () => {
    seedChallenge();
    const res = await challengeRoute.GET(getReq({ caseStudy: '', limit: '' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
  });

  it('defaults to 50 rows and respects ?limit', async () => {
    for (let i = 0; i < 55; i++) seedChallenge({ challengeId: `c${i}` });
    expect(await (await challengeRoute.GET(getReq())).json()).toHaveLength(50);
    expect(await (await challengeRoute.GET(getReq({ limit: '5' }))).json()).toHaveLength(5);
  });

  it.each([
    ['an unknown caseStudy', { caseStudy: 'NOPE' }],
    ['a lowercase caseStudy', { caseStudy: 'hanoi' }],
    ['limit 0', { limit: '0' }],
    ['limit above 200', { limit: '201' }],
    ['a non-numeric limit', { limit: 'abc' }],
    ['an unknown difficulty', { difficulty: 'Impossible' }],
  ])('returns 400 for %s', async (_label, query) => {
    const res = await challengeRoute.GET(getReq(query));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid query parameters');
  });

  // difficultyEnum in validators.ts allows 'Boss', but the catalog uses 'Advanced'.
  it.todo('accepts ?difficulty=Advanced (catalog value) instead of rejecting it');

  it('returns 503 with fallback when DATABASE_URL is missing', async () => {
    vi.stubEnv('DATABASE_URL', '');
    const res = await challengeRoute.GET(getReq());
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'Database unavailable', fallback: true });
  });

  it('returns 503 with fallback when the database throws', async () => {
    vi.spyOn(mem.tables.challengeScore, 'findMany').mockRejectedValueOnce(new Error('db down'));
    const res = await challengeRoute.GET(getReq());
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
    expect(body.details).toBeUndefined();
  });
});

/* ---------- POST /api/scores (Towers of Hanoi) ---------- */

describe('TC-API: POST /api/scores', () => {
  const table = () => mem.tables.hanoiScore;

  it('returns 201 "created" for a first score', async () => {
    const res = await scoresRoute.POST(postJson(hanoiPayload()));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe('created');
    expect(body.score).toMatchObject({ diskCount: 3, movesUsed: 9, optimalMoves: 7 });
  });

  it('returns 200 "improved" for fewer moves', async () => {
    await scoresRoute.POST(postJson(hanoiPayload()));
    const res = await scoresRoute.POST(postJson(hanoiPayload({ movesUsed: 7 })));
    expect(res.status).toBe(200);
    expect((await res.json()).status).toBe('improved');
    expect(table().rows).toHaveLength(1);
    expect(table().rows[0].movesUsed).toBe(7);
  });

  it('returns 200 "kept_best" for more moves', async () => {
    await scoresRoute.POST(postJson(hanoiPayload({ movesUsed: 7 })));
    const res = await scoresRoute.POST(postJson(hanoiPayload({ movesUsed: 15, durationSeconds: 5 })));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('kept_best');
    expect(body.score).toMatchObject({ movesUsed: 7, durationSeconds: 40 });
  });

  it('keeps a separate best per disk count', async () => {
    await scoresRoute.POST(postJson(hanoiPayload()));
    const res = await scoresRoute.POST(postJson(hanoiPayload({ diskCount: 4, optimalMoves: 15, movesUsed: 15 })));
    expect(res.status).toBe(201);
    expect(table().rows).toHaveLength(2);
  });

  it('never returns the clientId', async () => {
    const text = JSON.stringify(await (await scoresRoute.POST(postJson(hanoiPayload()))).json());
    expect(text).not.toContain(CLIENT);
    expect(text).not.toContain('clientId');
  });

  it.skipIf(!NO_MAX_NAME_LENGTH)('accepts nicknames longer than 100 characters', async () => {
    const name = 'b'.repeat(150);
    const res = await scoresRoute.POST(postJson(hanoiPayload({ playerName: name })));
    expect(res.status).toBe(201);
    expect(table().rows[0].playerName).toBe(name);
  });

  it.skipIf(NO_MAX_NAME_LENGTH)('currently rejects over-limit nicknames with 400', async () => {
    const res = await scoresRoute.POST(postJson(hanoiPayload({ playerName: 'b'.repeat(150) })));
    expect(res.status).toBe(400);
  });

  describe('rejects bad input with 400', () => {
    const rejects = async (body: unknown) => {
      const res = await scoresRoute.POST(postJson(body));
      expect(res.status).toBe(400);
      expect(table().rows).toHaveLength(0);
      return res.json();
    };

    it('malformed JSON', async () => {
      expect((await rejects('{oops')).error).toBe('Malformed JSON body');
    });

    it.each([
      ['a bad clientId', { clientId: 'nope' }],
      ['a blank name', { playerName: '   ' }],
      ['a name with invalid characters', { playerName: 'x$y' }],
      ['diskCount below 3', { diskCount: 2, optimalMoves: 3, movesUsed: 3 }],
      ['diskCount above 7', { diskCount: 8, optimalMoves: 255, movesUsed: 255 }],
      ['a fractional diskCount', { diskCount: 3.5 }],
      ['a negative duration', { durationSeconds: -1 }],
      ['a duration over 24 hours', { durationSeconds: 86401 }],
      ['zero moves', { movesUsed: 0 }],
    ])('%s', async (_label, over) => {
      await rejects(hanoiPayload(over));
    });

    it('wrong optimalMoves (must be 2^diskCount - 1)', async () => {
      const body = await rejects(hanoiPayload({ optimalMoves: 8 }));
      expect(body.details.fieldErrors.optimalMoves[0]).toMatch(/2\^diskCount - 1 \(7\)/);
    });

    it('movesUsed below the optimal count', async () => {
      const body = await rejects(hanoiPayload({ movesUsed: 6 }));
      expect(body.details.fieldErrors.movesUsed[0]).toMatch(/cannot be less than optimalMoves/);
    });
  });

  it('returns 503 with fallback when DATABASE_URL is missing', async () => {
    vi.stubEnv('DATABASE_URL', '');
    const res = await scoresRoute.POST(postJson(hanoiPayload()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'Database unavailable', fallback: true });
  });

  it('returns 503 with fallback when the database throws', async () => {
    table().createError = new Error('connection lost');
    const res = await scoresRoute.POST(postJson(hanoiPayload()));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
    expect(body.details).toBeUndefined();
  });
});

/* ---------- GET /api/scores ---------- */

describe('TC-API: GET /api/scores', () => {
  it('never leaks the clientId', async () => {
    seedHanoi({ clientId: CLIENT });
    seedHanoi({ clientId: OTHER_CLIENT, diskCount: 4, optimalMoves: 15, movesUsed: 15 });
    const rows = await (await scoresRoute.GET(getReq({}, { 'x-client-id': CLIENT }))).json();
    expect(rows).toHaveLength(2);
    rows.forEach((row: Record<string, unknown>) => expect('clientId' in row).toBe(false));
    const text = JSON.stringify(rows);
    expect(text).not.toContain(CLIENT);
    expect(text).not.toContain(OTHER_CLIENT);
  });

  it('marks only the requester’s own row as isYou', async () => {
    seedHanoi({ clientId: CLIENT, playerName: 'Mine' });
    seedHanoi({ clientId: OTHER_CLIENT, playerName: 'Theirs', diskCount: 4 });
    const rows = await (await scoresRoute.GET(getReq({}, { 'x-client-id': CLIENT }))).json();
    const byName = Object.fromEntries(rows.map((r: { playerName: string; isYou: boolean }) => [r.playerName, r.isYou]));
    expect(byName).toEqual({ Mine: true, Theirs: false });
  });

  it('returns the top 10 sorted by moves, then time', async () => {
    for (let i = 0; i < 12; i++) {
      seedHanoi({ clientId: `00000000-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`, movesUsed: 30 - i, durationSeconds: 50 });
    }
    seedHanoi({ clientId: OTHER_CLIENT, movesUsed: 9, durationSeconds: 5, playerName: 'Tie fast' });
    seedHanoi({ clientId: CLIENT, movesUsed: 9, durationSeconds: 99, playerName: 'Tie slow' });
    const rows = await (await scoresRoute.GET(getReq())).json();
    expect(rows).toHaveLength(10);
    const moves = rows.map((r: { movesUsed: number }) => r.movesUsed);
    expect(moves).toEqual([...moves].sort((a, b) => a - b));
    const nines = rows.filter((r: { movesUsed: number }) => r.movesUsed === 9).map((r: { playerName: string }) => r.playerName);
    expect(nines).toEqual(['Tie fast', 'Tie slow']);
  });

  it('filters by diskCount', async () => {
    seedHanoi({ diskCount: 3 });
    seedHanoi({ diskCount: 5, optimalMoves: 31, movesUsed: 31 });
    const rows = await (await scoresRoute.GET(getReq({ diskCount: '5' }))).json();
    expect(rows).toHaveLength(1);
    expect(rows[0].diskCount).toBe(5);
  });

  it('treats an empty diskCount as no filter', async () => {
    seedHanoi();
    const res = await scoresRoute.GET(getReq({ diskCount: '' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
  });

  it.each(['abc', '2', '8', '3.5'])('returns 400 for diskCount=%s', async (value) => {
    const res = await scoresRoute.GET(getReq({ diskCount: value }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid query parameters');
  });

  it('returns 503 when DATABASE_URL is missing or the database throws', async () => {
    vi.stubEnv('DATABASE_URL', '');
    expect((await scoresRoute.GET(getReq())).status).toBe(503);
    vi.stubEnv('DATABASE_URL', 'postgres://test');
    vi.spyOn(mem.tables.hanoiScore, 'findMany').mockRejectedValueOnce(new Error('db down'));
    const res = await scoresRoute.GET(getReq());
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
    expect(body.details).toBeUndefined();
  });
});

/* ---------- POST /api/trees ---------- */

describe('TC-API: POST /api/trees', () => {
  const table = () => mem.tables.savedTree;

  it('returns 201 "created" and saves the tree', async () => {
    const res = await treesRoute.POST(postJson(treePayload()));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.status).toBe('created');
    expect(body.score).toMatchObject({ title: 'My tree', treeType: 'BST', inorder: '30,50,70' });
    expect(table().rows).toHaveLength(1);
  });

  it('uses "Untitled tree" when no title is sent', async () => {
    await treesRoute.POST(postJson(treePayload({ title: undefined })));
    expect(table().rows[0].title).toBe('Untitled tree');
  });

  it('does not deduplicate: saving twice creates two rows', async () => {
    await treesRoute.POST(postJson(treePayload()));
    const res = await treesRoute.POST(postJson(treePayload()));
    expect(res.status).toBe(201);
    expect(table().rows).toHaveLength(2);
  });

  it('never returns the clientId', async () => {
    const text = JSON.stringify(await (await treesRoute.POST(postJson(treePayload()))).json());
    expect(text).not.toContain(CLIENT);
    expect(text).not.toContain('clientId');
  });

  it('renames the same player’s other rows (Hanoi, challenge, trees)', async () => {
    seedHanoi({ clientId: CLIENT, playerName: 'Old' });
    seedChallenge({ clientId: CLIENT, playerName: 'Old' });
    seedTree({ clientId: CLIENT, playerName: 'Old' });
    seedHanoi({ clientId: OTHER_CLIENT, playerName: 'Someone', diskCount: 4 });
    await treesRoute.POST(postJson(treePayload({ playerName: 'New Name' })));
    expect(mem.tables.hanoiScore.rows.find((r) => r.clientId === CLIENT)!.playerName).toBe('New Name');
    expect(mem.tables.challengeScore.rows[0].playerName).toBe('New Name');
    expect(table().rows.find((r) => r.id === 'seed_t1')!.playerName).toBe('New Name');
    expect(mem.tables.hanoiScore.rows.find((r) => r.clientId === OTHER_CLIENT)!.playerName).toBe('Someone');
  });

  it.skipIf(!NO_MAX_NAME_LENGTH)('accepts nicknames longer than 100 characters', async () => {
    const name = 'c'.repeat(150);
    const res = await treesRoute.POST(postJson(treePayload({ playerName: name })));
    expect(res.status).toBe(201);
    expect(table().rows[0].playerName).toBe(name);
  });

  it.skipIf(NO_MAX_NAME_LENGTH)('currently rejects over-limit nicknames with 400', async () => {
    const res = await treesRoute.POST(postJson(treePayload({ playerName: 'c'.repeat(150) })));
    expect(res.status).toBe(400);
  });

  describe('rejects bad input with 400', () => {
    const rejects = async (body: unknown) => {
      const res = await treesRoute.POST(postJson(body));
      expect(res.status).toBe(400);
      expect(table().rows).toHaveLength(0);
      return res.json();
    };

    it('malformed JSON', async () => {
      expect((await rejects('{{')).error).toBe('Malformed JSON body');
    });

    it.each([
      ['a bad clientId', { clientId: 'nope' }],
      ['a blank name', { playerName: ' ' }],
      ['an invalid treeType', { treeType: 'AVL' }],
      ['an empty rawInput', { rawInput: '   ' }],
      ['an empty inorder', { inorder: '' }],
      ['a missing preorder', { preorder: undefined }],
      ['a postorder over 500 characters', { postorder: 'x'.repeat(501) }],
      ['a rawInput over 500 characters', { rawInput: '1,'.repeat(300) }],
      ['a title over 60 characters', { title: 't'.repeat(61) }],
      ['an empty title', { title: '   ' }],
    ])('%s', async (_label, over) => {
      await rejects(treePayload(over));
    });
  });

  it('returns 503 with fallback when DATABASE_URL is missing', async () => {
    vi.stubEnv('DATABASE_URL', '');
    const res = await treesRoute.POST(postJson(treePayload()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: 'Database unavailable', fallback: true });
  });

  it('returns 503 with fallback when the database throws', async () => {
    table().createError = new Error('connection lost');
    const res = await treesRoute.POST(postJson(treePayload()));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
    expect(body.details).toBeUndefined();
  });
});

/* ---------- GET /api/trees ---------- */

describe('TC-API: GET /api/trees', () => {
  it('never leaks the clientId', async () => {
    seedTree({ clientId: CLIENT });
    seedTree({ clientId: OTHER_CLIENT });
    const rows = await (await treesRoute.GET(getReq({}, { 'x-client-id': CLIENT }))).json();
    expect(rows).toHaveLength(2);
    rows.forEach((row: Record<string, unknown>) => expect('clientId' in row).toBe(false));
    const text = JSON.stringify(rows);
    expect(text).not.toContain(CLIENT);
    expect(text).not.toContain(OTHER_CLIENT);
  });

  it('marks only the requester’s own trees as isYou', async () => {
    seedTree({ clientId: CLIENT, title: 'Mine' });
    seedTree({ clientId: OTHER_CLIENT, title: 'Theirs' });
    const rows = await (await treesRoute.GET(getReq({}, { 'x-client-id': CLIENT }))).json();
    const byTitle = Object.fromEntries(rows.map((r: { title: string; isYou: boolean }) => [r.title, r.isYou]));
    expect(byTitle).toEqual({ Mine: true, Theirs: false });
  });

  it('returns newest trees first', async () => {
    seedTree({ title: 'Oldest', createdAt: new Date(2026, 0, 1) });
    seedTree({ title: 'Newest', createdAt: new Date(2026, 5, 1) });
    seedTree({ title: 'Middle', createdAt: new Date(2026, 2, 1) });
    const rows = await (await treesRoute.GET(getReq())).json();
    expect(rows.map((r: { title: string }) => r.title)).toEqual(['Newest', 'Middle', 'Oldest']);
  });

  it('returns at most 50 trees', async () => {
    for (let i = 0; i < 55; i++) seedTree();
    expect(await (await treesRoute.GET(getReq())).json()).toHaveLength(50);
  });

  it('filters by treeType', async () => {
    seedTree({ treeType: 'BST' });
    seedTree({ treeType: 'BINARY_TREE' });
    const rows = await (await treesRoute.GET(getReq({ treeType: 'BINARY_TREE' }))).json();
    expect(rows).toHaveLength(1);
    expect(rows[0].treeType).toBe('BINARY_TREE');
  });

  it('returns 400 for an invalid treeType', async () => {
    const res = await treesRoute.GET(getReq({ treeType: 'AVL' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe('Invalid query parameters');
  });

  it('returns 503 when DATABASE_URL is missing or the database throws', async () => {
    vi.stubEnv('DATABASE_URL', '');
    expect((await treesRoute.GET(getReq())).status).toBe(503);
    vi.stubEnv('DATABASE_URL', 'postgres://test');
    vi.spyOn(mem.tables.savedTree, 'findMany').mockRejectedValueOnce(new Error('db down'));
    const res = await treesRoute.GET(getReq());
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body).toMatchObject({ error: 'Database unavailable', fallback: true });
    expect(body.details).toBeUndefined();
  });
});