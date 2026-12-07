import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PLAYER_NAME_MAX,
  PLAYER_NAME_MIN,
  avatarFromSeed,
  makeAvatarSeed,
  makeClientId,
  makeGuestName,
  normalizePlayerName,
  validatePlayerName,
} from '@/core/dsa/playerProfile';
import { clientIdSchema, playerNameSchema } from '@/server/validators';
import {
  DEFAULT_PLAYER_PROFILE,
  LEGACY_PROFILE_KEYS,
  MAX_OFFLINE_ITEMS,
  PROFILE_STORAGE_KEY,
  OFFLINE_HANOI_KEY,
  __resetLearnerStoreForTests,
  appendOfflineCache,
  clearOfflineCaches,
  closeOnboardingModal,
  emitChange,
  ensurePlayerName,
  getOfflineCaches,
  getOnboardingModalOpen,
  getPlayerProfile,
  getServerOfflineCaches,
  getServerOnboardingModalOpen,
  getServerPlayerProfile,
  levelForXp,
  makeId,
  migrateLegacyStorage,
  openOnboardingModal,
  setPlayerName,
  skipOnboarding,
  subscribe,
  updatePlayerProfile,
  xpForLevel,
  type OfflineHanoiScore,
} from '@/hooks/learnerStore';

/* ---------- helpers ---------- */

// Returns rand() values from a list, looping forever.
const seq = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// A tiny fake `window` so these tests run in the default node environment.
// failGet / failSet / failRemove make localStorage throw like a blocked browser.
interface FakeWindowOptions {
  failGet?: boolean;
  failSet?: boolean;
  failRemove?: boolean;
}

const installWindow = (opts: FakeWindowOptions = {}) => {
  const data = new Map<string, string>();
  const handlers = new Set<(e: { key: string | null }) => void>();
  const localStorage = {
    getItem: (k: string) => {
      if (opts.failGet) throw new Error('storage blocked');
      return data.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (opts.failSet) throw new Error('quota exceeded');
      data.set(k, v);
    },
    removeItem: (k: string) => {
      if (opts.failRemove) throw new Error('storage blocked');
      data.delete(k);
    },
    clear: () => data.clear(),
  };
  vi.stubGlobal('window', {
    localStorage,
    addEventListener: (type: string, h: (e: { key: string | null }) => void) => {
      if (type === 'storage') handlers.add(h);
    },
    removeEventListener: (type: string, h: (e: { key: string | null }) => void) => {
      if (type === 'storage') handlers.delete(h);
    },
  });
  return {
    data,
    fireStorage: (key: string | null) => handlers.forEach((h) => h({ key })),
    handlerCount: () => handlers.size,
  };
};

beforeEach(() => {
  vi.unstubAllGlobals();
  __resetLearnerStoreForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
  __resetLearnerStoreForTests();
});

/* ---------- nickname rules ---------- */

describe('TC-PROFILE: nickname validation', () => {
  it.each(['Ab', 'Ada', 'Player_1', 'Ünal', 'a.b-c#1', 'Ada Lovelace', '42'])(
    'accepts %j',
    (raw) => {
      const check = validatePlayerName(raw);
      expect(check).toEqual({ ok: true, name: raw });
    },
  );

  it('collapses inner whitespace and trims the saved name', () => {
    expect(normalizePlayerName('  Ada \t  Lovelace\n')).toBe('Ada Lovelace');
    expect(validatePlayerName('  Ada   Lovelace ')).toEqual({ ok: true, name: 'Ada Lovelace' });
  });

  it.each(['', '   ', '\n\t'])('rejects blank input %j', (raw) => {
    const check = validatePlayerName(raw);
    expect(check.ok).toBe(false);
    if (!check.ok) expect(check.error).toMatch(/at least/);
  });

  it(`rejects names shorter than ${PLAYER_NAME_MIN} characters`, () => {
    expect(validatePlayerName('A').ok).toBe(false);
    expect(validatePlayerName(' A ').ok).toBe(false);
  });

  it.each(['_hidden', '#1', '.dot', '-dash', 'bad!name', '<script>', 'a@b', 'emoji😀'])(
    'rejects invalid characters in %j',
    (raw) => {
      const check = validatePlayerName(raw);
      expect(check.ok).toBe(false);
      if (!check.ok) expect(check.error).toMatch(/letters, numbers/);
    },
  );

  // Current behaviour: PLAYER_NAME_MAX is 24.
  it(`accepts exactly ${PLAYER_NAME_MAX} characters and rejects one more`, () => {
    expect(validatePlayerName('a'.repeat(PLAYER_NAME_MAX)).ok).toBe(true);
    const over = validatePlayerName('a'.repeat(PLAYER_NAME_MAX + 1));
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.error).toMatch(/at most/);
  });

  // The Task 26 spec wants NO maximum length. Remove .todo and delete the test
  // above once PLAYER_NAME_MAX is removed from playerProfile.ts.
  it.todo('accepts 21+ and 150-character names (no maximum length)');
});

describe('TC-PROFILE: playerNameSchema (server validator)', () => {
  it('normalizes then accepts a valid name', () => {
    const res = playerNameSchema.safeParse('  Ada   L  ');
    expect(res.success).toBe(true);
    if (res.success) expect(res.data).toBe('Ada L');
  });

  it('rejects blank and too-short names with the shared message', () => {
    for (const raw of ['', '   ', 'A']) {
      const res = playerNameSchema.safeParse(raw);
      expect(res.success).toBe(false);
      if (!res.success) expect(res.error.issues[0].message).toBe('Use at least 2 characters.');
    }
  });

  it('rejects illegal characters', () => {
    const res = playerNameSchema.safeParse('bad!name');
    expect(res.success).toBe(false);
  });

  it('rejects non-string input', () => {
    expect(playerNameSchema.safeParse(123).success).toBe(false);
    expect(playerNameSchema.safeParse(null).success).toBe(false);
  });
});

/* ---------- guest names, client IDs, avatar seeds ---------- */

describe('TC-PROFILE: guest names', () => {
  it('formats as "AlgoExplorer #NN" with two digits', () => {
    expect(makeGuestName(() => 0)).toBe('AlgoExplorer #10');
    expect(makeGuestName(() => 0.999999)).toBe('AlgoExplorer #99');
  });

  it('always stays in the 10-99 range and is itself a valid nickname', () => {
    for (let i = 0; i < 300; i++) {
      const name = makeGuestName();
      expect(name).toMatch(/^AlgoExplorer #\d{2}$/);
      const n = Number(name.slice(-2));
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThanOrEqual(99);
      expect(validatePlayerName(name).ok).toBe(true);
    }
  });
});

describe('TC-PROFILE: client IDs', () => {
  it('generates 200 unique UUID v4 values', () => {
    const ids = new Set<string>();
    for (let i = 0; i < 200; i++) ids.add(makeClientId());
    expect(ids.size).toBe(200);
    ids.forEach((id) => expect(id).toMatch(UUID_V4));
  });

  it('is deterministic for a fixed random source', () => {
    const a = makeClientId(seq([0.1, 0.5, 0.9]));
    const b = makeClientId(seq([0.1, 0.5, 0.9]));
    expect(a).toBe(b);
  });

  it('sets the version nibble to 4 and the variant nibble to 8-b', () => {
    const id = makeClientId(() => 0.999);
    expect(id[14]).toBe('4');
    expect('89ab').toContain(id[19]);
  });

  it('passes the server clientIdSchema', () => {
    for (let i = 0; i < 20; i++) {
      expect(clientIdSchema.safeParse(makeClientId()).success).toBe(true);
    }
    expect(clientIdSchema.safeParse('not-a-uuid').success).toBe(false);
  });
});

describe('TC-PROFILE: avatar seeds', () => {
  it('makeAvatarSeed returns 8 lowercase hex characters', () => {
    expect(makeAvatarSeed(() => 0)).toBe('00000000');
    expect(makeAvatarSeed(() => 0.999)).toBe('ffffffff');
    expect(makeAvatarSeed()).toMatch(/^[0-9a-f]{8}$/);
  });
});

describe('TC-PROFILE: avatarFromSeed', () => {
  it('is deterministic: same seed gives the same variant', () => {
    expect(avatarFromSeed('abc12345', 'Ada').variantIndex).toBe(
      avatarFromSeed('abc12345', 'Someone Else').variantIndex,
    );
  });

  it('different seeds give different variants', () => {
    expect(avatarFromSeed('aaaaaaaa', 'Ada').variantIndex).not.toBe(
      avatarFromSeed('bbbbbbbb', 'Ada').variantIndex,
    );
  });

  it('matches the known FNV-1a 32-bit value for "a"', () => {
    expect(avatarFromSeed('a', 'Ada').variantIndex).toBe(0xe40c292c);
  });

  it('variantIndex is an unsigned 32-bit integer', () => {
    for (const seed of ['x', 'longer-seed-value', makeAvatarSeed()]) {
      const { variantIndex } = avatarFromSeed(seed, 'Ada');
      expect(Number.isInteger(variantIndex)).toBe(true);
      expect(variantIndex).toBeGreaterThanOrEqual(0);
      expect(variantIndex).toBeLessThan(2 ** 32);
    }
  });

  it('an empty seed falls back to the "seed" hash', () => {
    expect(avatarFromSeed('', 'Ada').variantIndex).toBe(avatarFromSeed('seed', 'Ada').variantIndex);
  });

  it('builds uppercase initials from the first two words', () => {
    expect(avatarFromSeed('s', 'ada lovelace').initials).toBe('AL');
    expect(avatarFromSeed('s', 'Ada').initials).toBe('A');
    expect(avatarFromSeed('s', 'Grace Brewster Hopper').initials).toBe('GB');
    expect(avatarFromSeed('s', 'élan vital').initials).toBe('ÉV');
  });

  it('guest players always get "AE"', () => {
    expect(avatarFromSeed('s', 'AlgoExplorer #42').initials).toBe('AE');
  });

  it('falls back to "?" when no letter or digit is found', () => {
    expect(avatarFromSeed('s', '_ _').initials).toBe('?');
    expect(avatarFromSeed('s', '').initials).toBe('?');
  });
});

/* ---------- levels ---------- */

describe('TC-PROFILE: levels', () => {
  it('xpForLevel follows 50 * (level - 1)^2', () => {
    expect([1, 2, 3, 4].map(xpForLevel)).toEqual([0, 50, 200, 450]);
    expect(xpForLevel(0)).toBe(0);
    expect(xpForLevel(-5)).toBe(0);
  });

  it('levelForXp matches the thresholds', () => {
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(49)).toBe(1);
    expect(levelForXp(50)).toBe(2);
    expect(levelForXp(199)).toBe(2);
    expect(levelForXp(200)).toBe(3);
    expect(levelForXp(450)).toBe(4);
  });

  it('levelForXp handles bad numbers', () => {
    expect(levelForXp(-10)).toBe(1);
    expect(levelForXp(NaN)).toBe(1);
    expect(levelForXp(Infinity)).toBe(1);
  });

  it('levelForXp and xpForLevel agree at every threshold', () => {
    for (let level = 1; level <= 20; level++) {
      expect(levelForXp(xpForLevel(level))).toBe(level);
    }
  });
});

/* ---------- learnerStore: snapshots ---------- */

describe('TC-PROFILE: learnerStore snapshot stability', () => {
  it('the server snapshot is a constant frozen object', () => {
    expect(getServerPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
    expect(getServerPlayerProfile()).toBe(getServerPlayerProfile());
    expect(Object.isFrozen(getServerPlayerProfile())).toBe(true);
    expect(getServerOfflineCaches()).toBe(getServerOfflineCaches());
    expect(getServerOnboardingModalOpen()).toBe(false);
  });

  it('empty storage returns the same default object every time', () => {
    installWindow();
    const a = getPlayerProfile();
    const b = getPlayerProfile();
    expect(a).toBe(b);
    expect(a).toBe(DEFAULT_PLAYER_PROFILE);
  });

  it('repeated reads of unchanged data return the same reference', () => {
    installWindow();
    updatePlayerProfile({ playerName: 'Ada' });
    const a = getPlayerProfile();
    expect(getPlayerProfile()).toBe(a);
    expect(getPlayerProfile()).toBe(a);
  });

  it('a change creates a new reference', () => {
    installWindow();
    const before = updatePlayerProfile({ playerName: 'Ada' });
    const after = updatePlayerProfile({ xp: 10 });
    expect(after).not.toBe(before);
    expect(after.xp).toBe(10);
  });

  it('offline caches keep the same reference until something changes', () => {
    installWindow();
    const a = getOfflineCaches();
    expect(getOfflineCaches()).toBe(a);
    appendOfflineCache('hanoi', hanoiScore('h1'));
    const b = getOfflineCaches();
    expect(b).not.toBe(a);
    expect(getOfflineCaches()).toBe(b);
  });

  it('the first client snapshot equals the server snapshot (no hydration mismatch)', () => {
    installWindow();
    expect(getPlayerProfile()).toBe(getServerPlayerProfile());
  });
});

/* ---------- learnerStore: subscribe and cross-tab sync ---------- */

describe('TC-PROFILE: learnerStore subscribe and storage events', () => {
  it('notifies listeners on updates and stops after unsubscribe', () => {
    installWindow();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    updatePlayerProfile({ playerName: 'Ada' });
    expect(listener).toHaveBeenCalledTimes(1);
    emitChange();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    emitChange();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('adds and removes the window storage listener', () => {
    const win = installWindow();
    const unsubscribe = subscribe(() => {});
    expect(win.handlerCount()).toBe(1);
    unsubscribe();
    expect(win.handlerCount()).toBe(0);
  });

  it('reacts to storage events from other tabs for the profile key', () => {
    const win = installWindow();
    const listener = vi.fn();
    subscribe(listener);

    win.data.set(
      PROFILE_STORAGE_KEY,
      JSON.stringify({ clientId: 'c1', playerName: 'FromTab2', avatarSeed: 's', hasOnboarded: true, xp: 120 }),
    );
    win.fireStorage(PROFILE_STORAGE_KEY);

    expect(listener).toHaveBeenCalledTimes(1);
    const profile = getPlayerProfile();
    expect(profile.playerName).toBe('FromTab2');
    expect(profile.level).toBe(2);
  });

  it('reacts to localStorage.clear() (null key) but ignores unrelated keys', () => {
    const win = installWindow();
    const listener = vi.fn();
    subscribe(listener);
    win.fireStorage('some_other_key');
    expect(listener).not.toHaveBeenCalled();
    win.fireStorage(null);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('subscribe works with no window at all (server)', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    emitChange();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(() => unsubscribe()).not.toThrow();
  });
});

/* ---------- learnerStore: identity ---------- */

describe('TC-PROFILE: learnerStore identity', () => {
  beforeEach(() => {
    installWindow();
  });

  it('ensurePlayerName fills id, guest name and avatar seed', () => {
    const p = ensurePlayerName();
    expect(p.clientId).toMatch(UUID_V4);
    expect(p.playerName).toMatch(/^AlgoExplorer #\d{2}$/);
    expect(p.avatarSeed).toMatch(/^[0-9a-f]{8}$/);
    expect(p.hasOnboarded).toBe(false);
  });

  it('ensurePlayerName is idempotent', () => {
    const first = ensurePlayerName();
    const second = ensurePlayerName();
    expect(second).toBe(first);
  });

  it('ensurePlayerName keeps an existing name and fills only the gaps', () => {
    updatePlayerProfile({ playerName: 'Ada' });
    const p = ensurePlayerName();
    expect(p.playerName).toBe('Ada');
    expect(p.clientId).toMatch(UUID_V4);
  });

  it('setPlayerName saves a valid nickname, marks onboarded and closes the modal', () => {
    openOnboardingModal();
    const check = setPlayerName('  Ada   Lovelace ');
    expect(check).toEqual({ ok: true, name: 'Ada Lovelace' });
    const p = getPlayerProfile();
    expect(p.playerName).toBe('Ada Lovelace');
    expect(p.hasOnboarded).toBe(true);
    expect(p.clientId).toMatch(UUID_V4);
    expect(getOnboardingModalOpen()).toBe(false);
  });

  it('setPlayerName rejects invalid input and changes nothing', () => {
    openOnboardingModal();
    const check = setPlayerName('!');
    expect(check.ok).toBe(false);
    expect(getPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
    expect(getOnboardingModalOpen()).toBe(true);
  });

  it('skipOnboarding keeps a guest name, marks onboarded and closes the modal', () => {
    openOnboardingModal();
    const p = skipOnboarding();
    expect(p.playerName).toMatch(/^AlgoExplorer #\d{2}$/);
    expect(p.hasOnboarded).toBe(true);
    expect(getOnboardingModalOpen()).toBe(false);
  });

  it('skipOnboarding does not replace an existing name', () => {
    setPlayerName('Ada');
    expect(skipOnboarding().playerName).toBe('Ada');
  });

  it('modal open/close notifies listeners only when the state changes', () => {
    const listener = vi.fn();
    subscribe(listener);
    openOnboardingModal();
    openOnboardingModal();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getOnboardingModalOpen()).toBe(true);
    closeOnboardingModal();
    closeOnboardingModal();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getOnboardingModalOpen()).toBe(false);
  });

  it('updatePlayerProfile recalculates the level from xp', () => {
    expect(updatePlayerProfile({ xp: 200 }).level).toBe(3);
    // A bad level in the patch cannot override the xp-based level.
    expect(updatePlayerProfile({ level: 99 }).level).toBe(3);
  });

  it('updatePlayerProfile accepts an updater function', () => {
    updatePlayerProfile({ xp: 50 });
    const p = updatePlayerProfile((prev) => ({ xp: prev.xp + 25 }));
    expect(p.xp).toBe(75);
  });
});

/* ---------- learnerStore: legacy migration ---------- */

describe('TC-PROFILE: legacy storage migration', () => {
  const LEGACY_KEY = LEGACY_PROFILE_KEYS[0];

  it('moves an old profile to the new key and renames old fields', () => {
    const win = installWindow();
    win.data.set(LEGACY_KEY, JSON.stringify({ playerId: 'old-id', displayName: 'Old Name', xp: 60 }));

    expect(migrateLegacyStorage()).toBe(true);

    expect(win.data.has(LEGACY_KEY)).toBe(false);
    expect(win.data.has(PROFILE_STORAGE_KEY)).toBe(true);
    const p = getPlayerProfile();
    expect(p.clientId).toBe('old-id');
    expect(p.playerName).toBe('Old Name');
    expect(p.xp).toBe(60);
    expect(p.level).toBe(2);
  });

  it('is safe to call many times', () => {
    const win = installWindow();
    win.data.set(LEGACY_KEY, JSON.stringify({ playerId: 'old-id', displayName: 'Old Name' }));
    expect(migrateLegacyStorage()).toBe(true);
    expect(migrateLegacyStorage()).toBe(false);
    expect(migrateLegacyStorage()).toBe(false);
    expect(getPlayerProfile().clientId).toBe('old-id');
  });

  it('never overwrites a profile that already exists on the new key', () => {
    const win = installWindow();
    updatePlayerProfile({ playerName: 'Current', clientId: 'new-id' });
    win.data.set(LEGACY_KEY, JSON.stringify({ playerId: 'old-id', displayName: 'Old Name' }));

    expect(migrateLegacyStorage()).toBe(false);
    expect(getPlayerProfile().playerName).toBe('Current');
    expect(win.data.has(LEGACY_KEY)).toBe(true);
  });

  it('returns false when there is nothing to migrate', () => {
    installWindow();
    expect(migrateLegacyStorage()).toBe(false);
    expect(getPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
  });

  it('ignores corrupt legacy JSON without throwing', () => {
    const win = installWindow();
    win.data.set(LEGACY_KEY, '{not json');
    expect(() => migrateLegacyStorage()).not.toThrow();
    expect(migrateLegacyStorage()).toBe(false);
    expect(win.data.has(PROFILE_STORAGE_KEY)).toBe(false);
  });

  it('notifies listeners after a successful migration', () => {
    const win = installWindow();
    win.data.set(LEGACY_KEY, JSON.stringify({ playerId: 'old-id' }));
    const listener = vi.fn();
    subscribe(listener);
    migrateLegacyStorage();
    expect(listener).toHaveBeenCalled();
  });
});

/* ---------- learnerStore: stored data checks ---------- */

describe('TC-PROFILE: stored profile sanitizing', () => {
  it('cleans bad numbers, dates and completions', () => {
    const win = installWindow();
    win.data.set(
      PROFILE_STORAGE_KEY,
      JSON.stringify({
        clientId: 'c1',
        playerName: 'Ada',
        avatarSeed: 's',
        hasOnboarded: 'yes',
        xp: -5,
        streakDays: 'many',
        lastActiveDate: 'yesterday',
        challengeCompletions: [
          { challengeId: 'c-1', completedAt: '2026-01-01T00:00:00Z', xpEarned: 30.9, movesUsed: 5, durationSeconds: 12 },
          { challengeId: 42 },
          'junk',
          { challengeId: 'c-2', completedAt: '2026-01-02T00:00:00Z', xpEarned: -4, movesUsed: 'x', durationSeconds: 'x' },
        ],
      }),
    );

    const p = getPlayerProfile();
    expect(p.xp).toBe(0);
    expect(p.level).toBe(1);
    expect(p.streakDays).toBe(0);
    expect(p.lastActiveDate).toBeNull();
    expect(p.hasOnboarded).toBe(false);
    expect(p.challengeCompletions).toEqual([
      { challengeId: 'c-1', completedAt: '2026-01-01T00:00:00Z', xpEarned: 30, movesUsed: 5, durationSeconds: 12 },
      { challengeId: 'c-2', completedAt: '2026-01-02T00:00:00Z', xpEarned: 0, movesUsed: null, durationSeconds: 0 },
    ]);
  });

  it('keeps a valid YYYY-MM-DD lastActiveDate', () => {
    const win = installWindow();
    win.data.set(PROFILE_STORAGE_KEY, JSON.stringify({ lastActiveDate: '2026-12-07', streakDays: 3 }));
    const p = getPlayerProfile();
    expect(p.lastActiveDate).toBe('2026-12-07');
    expect(p.streakDays).toBe(3);
  });

  it.each([
    ['corrupt JSON', '{oops'],
    ['an array', '[1,2,3]'],
    ['a string', '"hello"'],
    ['null', 'null'],
  ])('falls back to the default profile for %s', (_label, raw) => {
    const win = installWindow();
    win.data.set(PROFILE_STORAGE_KEY, raw);
    expect(getPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
  });
});

/* ---------- learnerStore: localStorage failures ---------- */

describe('TC-PROFILE: safe fallbacks when localStorage throws', () => {
  it('reads fall back to the default when getItem throws', () => {
    installWindow({ failGet: true });
    expect(() => getPlayerProfile()).not.toThrow();
    expect(getPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
    expect(getOfflineCaches().hanoi).toEqual([]);
  });

  it('writes still work in memory when setItem throws', () => {
    const win = installWindow({ failSet: true });
    expect(() => updatePlayerProfile({ playerName: 'Ada', xp: 60 })).not.toThrow();
    expect(win.data.size).toBe(0);
    const p = getPlayerProfile();
    expect(p.playerName).toBe('Ada');
    expect(p.level).toBe(2);
  });

  it('identity helpers keep working when storage is fully blocked', () => {
    installWindow({ failGet: true, failSet: true, failRemove: true });
    const p = ensurePlayerName();
    expect(p.clientId).toMatch(UUID_V4);
    expect(setPlayerName('Ada').ok).toBe(true);
    expect(getPlayerProfile().playerName).toBe('Ada');
  });

  it('offline caches survive blocked storage and clearing does not throw', () => {
    installWindow({ failGet: true, failSet: true, failRemove: true });
    appendOfflineCache('hanoi', hanoiScore('h1'));
    expect(getOfflineCaches().hanoi).toHaveLength(1);
    expect(() => clearOfflineCaches()).not.toThrow();
    expect(getOfflineCaches().hanoi).toHaveLength(0);
  });

  it('migration does not throw when storage is blocked', () => {
    installWindow({ failGet: true, failSet: true, failRemove: true });
    expect(() => migrateLegacyStorage()).not.toThrow();
    expect(migrateLegacyStorage()).toBe(false);
  });

  it('works with no window at all (server rendering)', () => {
    expect(getPlayerProfile()).toBe(DEFAULT_PLAYER_PROFILE);
    const p = updatePlayerProfile({ playerName: 'Ada' });
    expect(p.playerName).toBe('Ada');
    expect(getPlayerProfile().playerName).toBe('Ada');
  });
});

/* ---------- learnerStore: offline caches ---------- */

function hanoiScore(id: string): OfflineHanoiScore {
  return { id, diskCount: 3, movesUsed: 7, durationSeconds: 10, solved: true, savedAt: '2026-12-07T00:00:00Z' };
}

describe('TC-PROFILE: offline caches', () => {
  it(`keeps only the newest ${MAX_OFFLINE_ITEMS} items`, () => {
    installWindow();
    for (let i = 0; i < MAX_OFFLINE_ITEMS + 5; i++) appendOfflineCache('hanoi', hanoiScore(`h${i}`));
    const list = getOfflineCaches().hanoi;
    expect(list).toHaveLength(MAX_OFFLINE_ITEMS);
    expect(list[0].id).toBe('h5');
    expect(list.at(-1)!.id).toBe(`h${MAX_OFFLINE_ITEMS + 4}`);
  });

  it('clearOfflineCaches(kind) clears one list and leaves the profile alone', () => {
    const win = installWindow();
    updatePlayerProfile({ playerName: 'Ada' });
    appendOfflineCache('hanoi', hanoiScore('h1'));
    clearOfflineCaches('hanoi');
    expect(win.data.has(OFFLINE_HANOI_KEY)).toBe(false);
    expect(getOfflineCaches().hanoi).toEqual([]);
    expect(getPlayerProfile().playerName).toBe('Ada');
  });

  it('ignores a corrupt cache and returns an empty list', () => {
    const win = installWindow();
    win.data.set(OFFLINE_HANOI_KEY, '{"not":"an array"}');
    expect(getOfflineCaches().hanoi).toEqual([]);
  });
});

describe('TC-PROFILE: makeId', () => {
  it('prefixes the id and is unique', () => {
    const ids = new Set(Array.from({ length: 50 }, () => makeId('q')));
    expect(ids.size).toBe(50);
    ids.forEach((id) => expect(id.startsWith('q_')).toBe(true));
  });
});