import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { CaseStudySlug, ParkingLogEntry, TreeNodeData } from '@/core/types/dsa.types';
import {
  resendChallengeScorePayload,
  type QueuedChallengeScorePayload,
} from '@/lib/submitChallengeScore';
import {
  appendOfflineCache,
  closeOnboardingModal,
  ensurePlayerName,
  getOfflineCaches,
  getOnboardingModalOpen,
  getPlayerProfile,
  getServerOfflineCaches,
  getServerOnboardingModalOpen,
  getServerPlayerProfile,
  makeId,
  migrateLegacyStorage,
  openOnboardingModal,
  setOfflineCache,
  setPlayerName,
  skipOnboarding,
  subscribe,
  updatePlayerProfile,
  type ChallengeCompletionRecord,
  type OfflineChallengeScore,
  type OfflineHanoiScore,
  type OfflineLogRecord,
  type OfflineTreeRecord,
  type PlayerProfile,
} from './learnerStore';

export const FIRST_TIME_BONUS_XP = 25;
// A repeat completion gives this share of the challenge's XP.
export const REPEAT_XP_RATIO = 0.1;

//* Date and streak of player

// Today's date as YYYY-MM-DD (local time).
export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function previousDateKey(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// Same day: keep the streak. Yesterday: add 1. Older: back to 1.
export function computeNextStreak(lastActiveDate: string | null, streakDays: number, today: string): number {
  if (lastActiveDate === today) return Math.max(1, streakDays);
  if (lastActiveDate === previousDateKey(today)) return Math.max(0, streakDays) + 1;
  return 1;
}

//* Sending saved scores

// Wait time before retry 1 to 5.
export const FLUSH_RETRY_DELAYS_MS: readonly number[] = [2000, 4000, 8000, 30000, 30000];
export const MAX_FLUSH_RETRIES_PER_SESSION = FLUSH_RETRY_DELAYS_MS.length;
export const QUEUE_FLUSHED_EVENT = 'dsa:queue-flushed';

export interface FlushResult {
  synced: number;
  remaining: number;
  // true when scores are still waiting and no retries are left
  exhausted: boolean;
}

let retriesUsed = 0;
let activeFlush: Promise<FlushResult> | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Sends the saved scores in order. Stops at the first failure. Returns how many were sent.
async function flushOnce(): Promise<number> {
  const pending = getOfflineCaches().challenges;
  const syncedIds = new Set<string>();

  for (const item of pending) {
    const result = await resendChallengeScorePayload(item);
    if (!result) break;
    syncedIds.add(item.queueId);
  }

  if (syncedIds.size > 0) {
    // Read again: new scores may have been saved while we waited.
    const remaining = getOfflineCaches().challenges.filter((c) => !syncedIds.has(c.queueId));
    setOfflineCache('challenges', remaining);
  }
  return syncedIds.size;
}

// Sends saved scores now. If it fails, retries after 2s, 4s, 8s, 30s, 30s
// (5 retries per session). Calls at the same time share one run.
// When a run ends, it fires the "dsa:queue-flushed" event.
export function flushOfflineQueue(): Promise<FlushResult> {
  if (activeFlush) return activeFlush;

  activeFlush = (async (): Promise<FlushResult> => {
    if (getOfflineCaches().challenges.length === 0) {
      return { synced: 0, remaining: 0, exhausted: false };
    }

    let synced = 0;
    let exhausted = false;

    for (;;) {
      synced += await flushOnce();
      if (getOfflineCaches().challenges.length === 0) break;
      if (retriesUsed >= MAX_FLUSH_RETRIES_PER_SESSION) {
        exhausted = true;
        break;
      }
      const delay = FLUSH_RETRY_DELAYS_MS[retriesUsed] ?? 30000;
      retriesUsed += 1;
      await sleep(delay);
    }

    const result: FlushResult = {
      synced,
      remaining: getOfflineCaches().challenges.length,
      exhausted,
    };
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(QUEUE_FLUSHED_EVENT, { detail: result }));
    }
    return result;
  })().finally(() => {
    activeFlush = null;
  });

  return activeFlush;
}

// For tests only: resets the retry count.
export function __resetFlushSessionForTests(): void {
  retriesUsed = 0;
  activeFlush = null;
}

//* XP, streak and completions

export function awardXp(amount: number): PlayerProfile {
  const gained = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  if (gained === 0) return getPlayerProfile();
  return updatePlayerProfile((prev) => ({ xp: prev.xp + gained }));
}

export function touchStreak(): PlayerProfile {
  const today = toDateKey(new Date());
  return updatePlayerProfile((prev) => ({
    streakDays: computeNextStreak(prev.lastActiveDate, prev.streakDays, today),
    lastActiveDate: today,
  }));
}

// Score details. The id and name are added from the saved profile.
export type ChallengeScoreData = Omit<QueuedChallengeScorePayload, 'clientId' | 'playerName' | 'challengeId'>;

export interface RecordCompletionResult {
  firstTime: boolean;
  xpAwarded: number;
  completion: ChallengeCompletionRecord;
}

export function recordChallengeCompletion(
  challengeId: string,
  scoreData: ChallengeScoreData
): RecordCompletionResult {
  // Makes sure there is a valid id and name (a guest name if none).
  const profile = ensurePlayerName();

  const firstTime = !profile.challengeCompletions.some((c) => c.challengeId === challengeId);
  const baseXp = Math.max(0, Math.floor(scoreData.xpEarned));
  const xpAwarded = firstTime ? baseXp + FIRST_TIME_BONUS_XP : Math.floor(baseXp * REPEAT_XP_RATIO);

  const completedAt = new Date().toISOString();
  const completion: ChallengeCompletionRecord = {
    challengeId,
    completedAt,
    xpEarned: xpAwarded,
    movesUsed: scoreData.movesUsed,
    durationSeconds: scoreData.durationSeconds,
  };

  const today = toDateKey(new Date());
  updatePlayerProfile((prev) => ({
    xp: prev.xp + xpAwarded,
    streakDays: computeNextStreak(prev.lastActiveDate, prev.streakDays, today),
    lastActiveDate: today,
    challengeCompletions: [...prev.challengeCompletions, completion],
  }));

  // Save the score first (so it works offline), then send it in the background.
  const queued: OfflineChallengeScore = {
    ...scoreData,
    clientId: profile.clientId,
    playerName: profile.playerName,
    challengeId,
    queueId: makeId('score'),
    savedAt: completedAt,
  };
  appendOfflineCache('challenges', queued);
  void flushOfflineQueue();

  return { firstTime, xpAwarded, completion };
}

//* Save for offline

export function saveOfflineLog(caseStudy: OfflineLogRecord['caseStudy'], entries: ParkingLogEntry[]): void {
  appendOfflineCache('logs', {
    id: makeId('log'),
    caseStudy,
    entries,
    savedAt: new Date().toISOString(),
  });
}

export function saveOfflineTree(caseStudy: OfflineTreeRecord['caseStudy'], root: TreeNodeData | null): void {
  appendOfflineCache('trees', {
    id: makeId('tree'),
    caseStudy,
    root,
    savedAt: new Date().toISOString(),
  });
}

export function saveOfflineHanoiScore(score: Omit<OfflineHanoiScore, 'id' | 'savedAt'>): void {
  appendOfflineCache('hanoi', {
    ...score,
    id: makeId('hanoi'),
    savedAt: new Date().toISOString(),
  });
}

//* The hook

export function useLearnerProgress() {
  const profile = useSyncExternalStore(subscribe, getPlayerProfile, getServerPlayerProfile);
  const caches = useSyncExternalStore(subscribe, getOfflineCaches, getServerOfflineCaches);
  const isOnboardingModalOpen = useSyncExternalStore(
    subscribe,
    getOnboardingModalOpen,
    getServerOnboardingModalOpen
  );

  // On start: move old data over, then send saved scores.
  // Send again whenever the browser goes back online.
  useEffect(() => {
    migrateLegacyStorage();
    void flushOfflineQueue();
    const onOnline = () => {
      void flushOfflineQueue();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  const getCachedLogs = useCallback(
    (caseStudy?: CaseStudySlug) =>
      caseStudy ? caches.logs.filter((l) => l.caseStudy === caseStudy) : caches.logs,
    [caches.logs]
  );

  const getCachedTrees = useCallback(
    (caseStudy?: CaseStudySlug) =>
      caseStudy ? caches.trees.filter((t) => t.caseStudy === caseStudy) : caches.trees,
    [caches.trees]
  );

  const getCachedHanoiScores = useCallback(() => caches.hanoi, [caches.hanoi]);
  const getCachedChallengeScores = useCallback(() => caches.challenges, [caches.challenges]);

  return useMemo(
    () => ({
      profile,
      isOnboardingModalOpen,
      // name and popup
      setPlayerName,
      skipOnboarding,
      openOnboardingModal,
      closeOnboardingModal,
      ensurePlayerName,
      // progress
      awardXp,
      touchStreak,
      recordChallengeCompletion,
      flushOfflineQueue,
      // offline data
      saveOfflineLog,
      saveOfflineTree,
      saveOfflineHanoiScore,
      getCachedLogs,
      getCachedTrees,
      getCachedHanoiScores,
      getCachedChallengeScores,
    }),
    [
      profile,
      isOnboardingModalOpen,
      getCachedLogs,
      getCachedTrees,
      getCachedHanoiScores,
      getCachedChallengeScores,
    ]
  );
}
