import type {
  CaseStudySlug,
  LearnerProfile,
  ParkingLogEntry,
  TreeNodeData,
} from '@/core/types/dsa.types';
import {
  makeAvatarSeed,
  makeClientId,
  makeGuestName,
  validatePlayerName,
  type NameCheck,
} from '@/core/dsa/playerProfile';
import type { QueuedChallengeScorePayload } from '@/lib/submitChallengeScore';

//* Storage keys

export const PROFILE_STORAGE_KEY = 'dsa_player_profile_v1';
export const OFFLINE_LOGS_KEY = 'dsa_offline_logs_v1';
export const OFFLINE_TREES_KEY = 'dsa_offline_trees_v1';
export const OFFLINE_HANOI_KEY = 'dsa_offline_hanoi_v1';
export const OFFLINE_CHALLENGES_KEY = 'dsa_offline_challenges_v1';

// Old storage keys. Change this to your real old key(s).
export const LEGACY_PROFILE_KEYS: readonly string[] = ['dsa_learner_profile'];

// Each offline list keeps at most this many items (oldest are dropped).
export const MAX_OFFLINE_ITEMS = 200;

//* Types

// Move this to core/types/dsa.types.ts if it lives there on your branch.
export interface ChallengeCompletionRecord {
  challengeId: string;
  completedAt: string; // ISO date-time
  xpEarned: number;
  movesUsed: number | null;
  durationSeconds: number;
}

// Who the learner is, plus their progress.
export interface PlayerProfile extends LearnerProfile {
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD, local time
  challengeCompletions: ChallengeCompletionRecord[];
}

export interface OfflineLogRecord {
  id: string;
  caseStudy: Extract<CaseStudySlug, 'stack-parking' | 'queue-parking'>;
  entries: ParkingLogEntry[];
  savedAt: string;
}

export interface OfflineTreeRecord {
  id: string;
  caseStudy: Extract<CaseStudySlug, 'binary-tree' | 'bst'>;
  root: TreeNodeData | null;
  savedAt: string;
}

export interface OfflineHanoiScore {
  id: string;
  diskCount: number;
  movesUsed: number;
  durationSeconds: number;
  solved: boolean;
  savedAt: string;
}

// A challenge score waiting to be sent to the server.
export interface OfflineChallengeScore extends QueuedChallengeScorePayload {
  queueId: string;
  savedAt: string;
}

export interface OfflineCaches {
  logs: readonly OfflineLogRecord[];
  trees: readonly OfflineTreeRecord[];
  hanoi: readonly OfflineHanoiScore[];
  challenges: readonly OfflineChallengeScore[];
}

export type OfflineCacheKind = keyof OfflineCaches;

type OfflineCacheItemMap = {
  logs: OfflineLogRecord;
  trees: OfflineTreeRecord;
  hanoi: OfflineHanoiScore;
  challenges: OfflineChallengeScore;
};

//* Defaults
// Frozen so they can also be used as the fixed server snapshot.

export const DEFAULT_PLAYER_PROFILE: PlayerProfile = Object.freeze({
  clientId: '',
  playerName: '',
  avatarSeed: '',
  hasOnboarded: false,
  xp: 0,
  level: 1,
  streakDays: 0,
  lastActiveDate: null,
  challengeCompletions: Object.freeze([]) as unknown as ChallengeCompletionRecord[],
});

const EMPTY_LIST = Object.freeze([]) as readonly never[];

export const EMPTY_OFFLINE_CACHES: OfflineCaches = Object.freeze({
  logs: EMPTY_LIST,
  trees: EMPTY_LIST,
  hanoi: EMPTY_LIST,
  challenges: EMPTY_LIST,
});

const CACHE_KEYS: Record<OfflineCacheKind, string> = {
  logs: OFFLINE_LOGS_KEY,
  trees: OFFLINE_TREES_KEY,
  hanoi: OFFLINE_HANOI_KEY,
  challenges: OFFLINE_CHALLENGES_KEY,
};

const ALL_KEYS: readonly string[] = [PROFILE_STORAGE_KEY, ...Object.values(CACHE_KEYS)];

// ---------- Levels ----------

// XP needed to reach a level: L1 = 0, L2 = 50, L3 = 200, L4 = 450 ...
export function xpForLevel(level: number): number {
  const l = Math.max(1, Math.floor(level));
  return 50 * (l - 1) * (l - 1);
}

export function levelForXp(xp: number): number {
  const safe = Number.isFinite(xp) ? Math.max(0, xp) : 0;
  return Math.floor(Math.sqrt(safe / 50)) + 1;
}

//* Safe Storage

// Backup copy in memory, used when localStorage is blocked.
const memoryStore = new Map<string, string>();
const parsedCache = new Map<string, { raw: string | null; value: unknown }>();

function readRaw(key: string): string | null {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) return raw;
    } catch {
      // storage not available
    }
  }
  return memoryStore.get(key) ?? null;
}

function writeRaw(key: string, raw: string): void {
  memoryStore.set(key, raw);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // storage full or blocked: the memory copy is still kept
  }
}

function removeRaw(key: string): void {
  memoryStore.delete(key);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

// Reads and checks JSON. Returns the same object until the stored text changes,
// so React does not re-render for nothing.
function readJson<T>(key: string, fallback: T, validate: (value: unknown) => T | null): T {
  const raw = readRaw(key);
  const cached = parsedCache.get(key);
  if (cached && cached.raw === raw) return cached.value as T;

  let value = fallback;
  if (raw !== null) {
    try {
      const validated = validate(JSON.parse(raw));
      if (validated !== null) value = validated;
    } catch {
      // bad JSON: use the default
    }
  }
  parsedCache.set(key, { raw, value });
  return value;
}

function writeJson(key: string, value: unknown): void {
  try {
    writeRaw(key, JSON.stringify(value));
  } catch {
    // value can't be saved: ignore
  }
}

//* Checking stored data

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function asNonNegInt(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateCompletion(value: unknown): ChallengeCompletionRecord | null {
  if (!isRecord(value)) return null;
  if (typeof value.challengeId !== 'string' || typeof value.completedAt !== 'string') return null;
  return {
    challengeId: value.challengeId,
    completedAt: value.completedAt,
    xpEarned: asNonNegInt(value.xpEarned),
    movesUsed: typeof value.movesUsed === 'number' && Number.isFinite(value.movesUsed) ? value.movesUsed : null,
    durationSeconds: asNonNegInt(value.durationSeconds),
  };
}

// Also accepts the older field names playerId and displayName.
function validateProfile(value: unknown): PlayerProfile | null {
  if (!isRecord(value)) return null;
  const xp = asNonNegInt(value.xp);
  const completions = Array.isArray(value.challengeCompletions)
    ? value.challengeCompletions
        .map(validateCompletion)
        .filter((c): c is ChallengeCompletionRecord => c !== null)
    : [];
  return {
    clientId: asString(value.clientId) || asString(value.playerId),
    playerName: asString(value.playerName) || asString(value.displayName),
    avatarSeed: asString(value.avatarSeed),
    hasOnboarded: typeof value.hasOnboarded === 'boolean' ? value.hasOnboarded : false,
    xp,
    level: levelForXp(xp),
    streakDays: asNonNegInt(value.streakDays),
    lastActiveDate:
      typeof value.lastActiveDate === 'string' && DATE_KEY_RE.test(value.lastActiveDate)
        ? value.lastActiveDate
        : null,
    challengeCompletions: completions,
  };
}

function validateArray<T>(value: unknown): T[] | null {
  return Array.isArray(value) ? (value as T[]) : null;
}

//* Listeners

const listeners = new Set<() => void>();

export function emitChange(): void {
  for (const listener of Array.from(listeners)) listener();
}

// For useSyncExternalStore. Also listens for changes made in other tabs.
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || ALL_KEYS.includes(event.key)) listener();
  };
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage);
  };
}

//* Profile

export function getPlayerProfile(): PlayerProfile {
  return readJson(PROFILE_STORAGE_KEY, DEFAULT_PLAYER_PROFILE, validateProfile);
}

// Fixed value for the server, so hydration has no mismatch.
export function getServerPlayerProfile(): PlayerProfile {
  return DEFAULT_PLAYER_PROFILE;
}

export function updatePlayerProfile(
  patch: Partial<PlayerProfile> | ((prev: PlayerProfile) => Partial<PlayerProfile>)
): PlayerProfile {
  const prev = getPlayerProfile();
  const partial = typeof patch === 'function' ? patch(prev) : patch;
  const merged: PlayerProfile = { ...prev, ...partial };
  const next: PlayerProfile = { ...merged, level: levelForXp(merged.xp) };
  writeJson(PROFILE_STORAGE_KEY, next);
  emitChange();
  return getPlayerProfile();
}

// Moves a profile from an old key to the current key. Safe to call many times.
export function migrateLegacyStorage(): boolean {
  if (readRaw(PROFILE_STORAGE_KEY) !== null) return false;

  for (const key of LEGACY_PROFILE_KEYS) {
    const raw = readRaw(key);
    if (raw === null) continue;

    let migrated: PlayerProfile | null = null;
    try {
      migrated = validateProfile(JSON.parse(raw));
    } catch {
      migrated = null;
    }
    if (migrated) {
      writeJson(PROFILE_STORAGE_KEY, migrated);
      removeRaw(key);
      emitChange();
      return true;
    }
  }
  return false;
}

// Identity and onboarding popup 

function secureRandom(): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

// Fills in any missing id, name or avatar.
function identityPatch(prev: PlayerProfile): Pick<PlayerProfile, 'clientId' | 'playerName' | 'avatarSeed'> {
  return {
    clientId: prev.clientId || makeClientId(secureRandom),
    playerName: prev.playerName || makeGuestName(secureRandom),
    avatarSeed: prev.avatarSeed || makeAvatarSeed(secureRandom),
  };
}

// Makes sure the learner has an id, a name (guest name if none) and an avatar.
export function ensurePlayerName(): PlayerProfile {
  const current = getPlayerProfile();
  if (current.clientId && current.playerName && current.avatarSeed) return current;
  return updatePlayerProfile((prev) => identityPatch(prev));
}

// Saves a nickname if it is valid, then closes the popup.
export function setPlayerName(raw: string): NameCheck {
  const check = validatePlayerName(raw);
  if (!check.ok) return check;
  updatePlayerProfile((prev) => ({
    ...identityPatch(prev),
    playerName: check.name,
    hasOnboarded: true,
  }));
  setOnboardingModalOpen(false);
  return check;
}

// Keeps a guest name, marks onboarding as done, closes the popup.
export function skipOnboarding(): PlayerProfile {
  const next = updatePlayerProfile((prev) => ({ ...identityPatch(prev), hasOnboarded: true }));
  setOnboardingModalOpen(false);
  return next;
}

let onboardingModalOpen = false;

function setOnboardingModalOpen(open: boolean): void {
  if (onboardingModalOpen === open) return;
  onboardingModalOpen = open;
  emitChange();
}

export function openOnboardingModal(): void {
  setOnboardingModalOpen(true);
}

export function closeOnboardingModal(): void {
  setOnboardingModalOpen(false);
}

export function getOnboardingModalOpen(): boolean {
  return onboardingModalOpen;
}

export function getServerOnboardingModalOpen(): boolean {
  return false;
}

//* Offline list

function readCache<K extends OfflineCacheKind>(kind: K): readonly OfflineCacheItemMap[K][] {
  return readJson<readonly OfflineCacheItemMap[K][]>(
    CACHE_KEYS[kind],
    EMPTY_OFFLINE_CACHES[kind] as readonly OfflineCacheItemMap[K][],
    validateArray<OfflineCacheItemMap[K]>
  );
}

let lastCaches: OfflineCaches = EMPTY_OFFLINE_CACHES;

export function getOfflineCaches(): OfflineCaches {
  const logs = readCache('logs');
  const trees = readCache('trees');
  const hanoi = readCache('hanoi');
  const challenges = readCache('challenges');
  if (
    lastCaches.logs === logs &&
    lastCaches.trees === trees &&
    lastCaches.hanoi === hanoi &&
    lastCaches.challenges === challenges
  ) {
    return lastCaches;
  }
  lastCaches = { logs, trees, hanoi, challenges };
  return lastCaches;
}

export function getServerOfflineCaches(): OfflineCaches {
  return EMPTY_OFFLINE_CACHES;
}

export function appendOfflineCache<K extends OfflineCacheKind>(kind: K, item: OfflineCacheItemMap[K]): void {
  const next = [...readCache(kind), item].slice(-MAX_OFFLINE_ITEMS);
  writeJson(CACHE_KEYS[kind], next);
  emitChange();
}

// Replaces a whole list (used to remove scores that were sent).
export function setOfflineCache<K extends OfflineCacheKind>(kind: K, items: readonly OfflineCacheItemMap[K][]): void {
  writeJson(CACHE_KEYS[kind], items.slice(-MAX_OFFLINE_ITEMS));
  emitChange();
}

// Clears one list, or all four if no kind is given. The profile is never touched.
export function clearOfflineCaches(kind?: OfflineCacheKind): void {
  const kinds = kind ? [kind] : (Object.keys(CACHE_KEYS) as OfflineCacheKind[]);
  for (const k of kinds) removeRaw(CACHE_KEYS[k]);
  emitChange();
}

//* Other things

export function makeId(prefix: string): string {
  const uuid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${uuid}`;
}

// For tests only: clears everything so each test starts fresh.
export function __resetLearnerStoreForTests(): void {
  memoryStore.clear();
  parsedCache.clear();
  listeners.clear();
  lastCaches = EMPTY_OFFLINE_CACHES;
  onboardingModalOpen = false;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.clear();
    } catch {
      // ignore
    }
  }
}
