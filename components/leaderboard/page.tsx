/**
 * REMINDER NOTE:
 * - If `@/hooks/useLearnerProgress` and `@/components/leaderboard/*` DO NOT exist in your repo yet:
 *   Keep using this self-contained `app/leaderboard/page.tsx` (with the `dsa:queue-flushed` listener below)
 *   so you don't have to create 4 extra files or bloat your PR.
 * - If those files DO exist in your repo later:
 *   Switch to the modular layout and make sure `<Badge variant="mint">` is used instead of `tone="mint"`.
 */
'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { fetchWithClientId } from '@/lib/apiClient';

type LeaderboardTab = 'speedruns' | 'challenges' | 'trees';
type DifficultyFilter = 'ALL' | 'Beginner' | 'Intermediate' | 'Advanced';
type TreeFilter = 'ALL' | 'BINARY_TREE' | 'BST';

interface HanoiScoreRow {
  id: string;
  playerName: string;
  diskCount: number;
  movesUsed: number;
  optimalMoves: number;
  durationSeconds: number;
  createdAt: string;
  isYou?: boolean;
}

interface ChallengeScoreRow {
  id: string;
  playerName: string;
  challengeId: string;
  challengeTitle: string;
  caseStudy: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  xpEarned: number;
  movesUsed: number | null;
  durationSeconds: number;
  createdAt: string;
  isYou?: boolean;
}

interface SavedTreeRow {
  id: string;
  playerName: string;
  treeType: 'BINARY_TREE' | 'BST';
  title: string;
  inorder: string;
  preorder: string;
  postorder: string;
  createdAt: string;
  isYou?: boolean;
}

function getClientId(): string {
  if (typeof window === 'undefined') return '';
  let id = localStorage.getItem('dsa_client_id');
  if (!id) {
    id = `client_${crypto.randomUUID()}`;
    localStorage.setItem('dsa_client_id', id);
  }
  return id;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('speedruns');
  const [diskFilter, setDiskFilter] = useState<number | 'ALL'>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('ALL');
  const [treeFilter, setTreeFilter] = useState<TreeFilter>('ALL');
  const [refreshTick, setRefreshTick] = useState<number>(0);

  const [speedruns, setSpeedruns] = useState<HanoiScoreRow[]>([]);
  const [challenges, setChallenges] = useState<ChallengeScoreRow[]>([]);
  const [trees, setTrees] = useState<SavedTreeRow[]>([]);

  const currentQueryKey = `${activeTab}:${diskFilter}:${difficultyFilter}:${treeFilter}:${refreshTick}`;
  const [loadedKey, setLoadedKey] = useState<string>('');
  const [offlineFallback, setOfflineFallback] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const loading = loadedKey !== currentQueryKey;

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const clientId = getClientId();

    const fetchCurrentTab = async () => {
      try {
        if (activeTab === 'speedruns') {
          const query = diskFilter === 'ALL' ? '' : `?diskCount=${diskFilter}`;
          const res = await fetchWithClientId(`/api/scores${query}`, clientId);
          if (!active) return;
          if (res.status === 503) {
            setOfflineFallback(true);
            setSpeedruns([]);
          } else if (!res.ok) {
            throw new Error('Failed to load speedruns');
          } else {
            const data: HanoiScoreRow[] = await res.json();
            if (!active) return;
            setOfflineFallback(false);
            setSpeedruns(data);
          }
        } else if (activeTab === 'challenges') {
          const params = new URLSearchParams({ limit: '50' });
          if (difficultyFilter !== 'ALL') params.set('difficulty', difficultyFilter);
          const res = await fetchWithClientId(`/api/challenge-scores?${params.toString()}`, clientId);
          if (!active) return;
          if (res.status === 503) {
            setOfflineFallback(true);
            setChallenges([]);
          } else if (!res.ok) {
            throw new Error('Failed to load challenge scores');
          } else {
            const data: ChallengeScoreRow[] = await res.json();
            if (!active) return;
            setOfflineFallback(false);
            setChallenges(data);
          }
        } else {
          const query = treeFilter === 'ALL' ? '' : `?treeType=${treeFilter}`;
          const res = await fetchWithClientId(`/api/trees${query}`, clientId);
          if (!active) return;
          if (res.status === 503) {
            setOfflineFallback(true);
            setTrees([]);
          } else if (!res.ok) {
            throw new Error('Failed to load saved trees');
          } else {
            const data: SavedTreeRow[] = await res.json();
            if (!active) return;
            setOfflineFallback(false);
            setTrees(data);
          }
        }
      } catch {
        if (!active) return;
        setOfflineFallback(true);
        setToast({ message: 'Could not reach server. Showing offline fallback.', type: 'error' });
      } finally {
        if (active) setLoadedKey(currentQueryKey);
      }
    };

    void fetchCurrentTab();
    return () => {
      active = false;
    };
  }, [activeTab, diskFilter, difficultyFilter, treeFilter, currentQueryKey]);

  useEffect(() => {
    const onQueueFlushed = () => triggerRefresh();
    window.addEventListener('dsa:queue-flushed', onQueueFlushed);
    return () => window.removeEventListener('dsa:queue-flushed', onQueueFlushed);
  }, [triggerRefresh]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="lime">LIVE STANDINGS</Badge>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink">
            DSA Arena Leaderboard
          </h1>
          <p className="text-sm text-ink/70">
            Track optimal Towers of Hanoi speedruns, graded algorithm challenges, and community trees.
          </p>
        </div>
        <Button variant="surface" size="sm" onClick={triggerRefresh} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={activeTab === 'speedruns' ? 'primary' : 'surface'}
          size="sm"
          onClick={() => setActiveTab('speedruns')}
        >
          Hanoi Speedruns
        </Button>
        <Button
          variant={activeTab === 'challenges' ? 'secondary' : 'surface'}
          size="sm"
          onClick={() => setActiveTab('challenges')}
        >
          Challenge XP
        </Button>
        <Button
          variant={activeTab === 'trees' ? 'mint' : 'surface'}
          size="sm"
          onClick={() => setActiveTab('trees')}
        >
          Saved Trees
        </Button>
      </div>

      <Card accentTop={activeTab === 'speedruns' ? 'lime' : activeTab === 'challenges' ? 'lavender' : 'mint'}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {activeTab === 'speedruns' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs font-bold uppercase text-ink/70">Disk Count:</span>
              {(['ALL', 2, 3, 4, 5, 6, 7] as const).map((d) => (
                <Button
                  key={String(d)}
                  size="sm"
                  variant={diskFilter === d ? 'yellow' : 'ghost'}
                  onClick={() => setDiskFilter(d)}
                >
                  {d === 'ALL' ? 'All Disks' : `${d} Disks`}
                </Button>
              ))}
            </div>
          )}

          {activeTab === 'challenges' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs font-bold uppercase text-ink/70">Tier:</span>
              {(['ALL', 'Beginner', 'Intermediate', 'Advanced'] as const).map((tier) => (
                <Button
                  key={tier}
                  size="sm"
                  variant={difficultyFilter === tier ? 'yellow' : 'ghost'}
                  onClick={() => setDifficultyFilter(tier)}
                >
                  {tier === 'ALL' ? 'All Tiers' : tier}
                </Button>
              ))}
            </div>
          )}

          {activeTab === 'trees' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs font-bold uppercase text-ink/70">Structure:</span>
              {(['ALL', 'BINARY_TREE', 'BST'] as const).map((t) => (
                <Button
                  key={t}
                  size="sm"
                  variant={treeFilter === t ? 'yellow' : 'ghost'}
                  onClick={() => setTreeFilter(t)}
                >
                  {t === 'ALL' ? 'All Trees' : t === 'BINARY_TREE' ? 'Binary Tree' : 'BST'}
                </Button>
              ))}
            </div>
          )}
        </div>
      </Card>

      {offlineFallback && (
        <Card accentTop="coral">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-ink">
              Database is currently unreachable (offline mode). Your local runs will sync automatically once reconnected.
            </p>
            <Button size="sm" variant="danger" onClick={triggerRefresh}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      <Card noPadding>
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-10 w-full animate-pulse rounded-lg bg-ink/10" />
            ))}
          </div>
        ) : activeTab === 'speedruns' ? (
          speedruns.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink/70">
              No Hanoi speedruns recorded yet for this filter. Complete a puzzle to claim #1!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b-2 border-ink bg-surface-primary font-display text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Disks</th>
                    <th className="px-4 py-3">Moves</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/15">
                  {speedruns.map((row, idx) => (
                    <tr key={row.id} className={row.isYou ? 'bg-accent-lime/15 font-semibold' : ''}>
                      <td className="px-4 py-3 font-mono font-bold">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span>{row.playerName}</span>
                          {row.isYou && <Badge variant="lime">YOU</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="sky">{row.diskCount} Disks</Badge>
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {row.movesUsed} / {row.optimalMoves}
                        {row.movesUsed === row.optimalMoves && (
                          <Badge variant="mint" className="ml-2">
                            OPTIMAL
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono">{formatDuration(row.durationSeconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : activeTab === 'challenges' ? (
          challenges.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink/70">
              No challenge completions yet for this tier.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b-2 border-ink bg-surface-primary font-display text-xs uppercase">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Player</th>
                    <th className="px-4 py-3">Challenge</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">XP</th>
                    <th className="px-4 py-3">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/15">
                  {challenges.map((row, idx) => (
                    <tr key={row.id} className={row.isYou ? 'bg-accent-lavender/15 font-semibold' : ''}>
                      <td className="px-4 py-3 font-mono font-bold">#{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span>{row.playerName}</span>
                          {row.isYou && <Badge variant="lavender">YOU</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-3">{row.challengeTitle}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            row.difficulty === 'Beginner'
                              ? 'mint'
                              : row.difficulty === 'Intermediate'
                              ? 'yellow'
                              : 'coral'
                          }
                        >
                          {row.difficulty}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold">+{row.xpEarned} XP</td>
                      <td className="px-4 py-3 font-mono">{formatDuration(row.durationSeconds)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : trees.length === 0 ? (
          <div className="p-8 text-center text-sm text-ink/70">
            No saved trees published yet.
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {trees.map((tree) => (
              <Card key={tree.id} accentTop={tree.treeType === 'BST' ? 'indigo' : 'mint'}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-display font-bold text-ink">{tree.title}</h3>
                      {tree.isYou && <Badge variant="lime">YOU</Badge>}
                    </div>
                    <p className="text-xs text-ink/60">by {tree.playerName}</p>
                  </div>
                  <Badge variant={tree.treeType === 'BST' ? 'indigo' : 'mint'}>
                    {tree.treeType === 'BST' ? 'BST' : 'Binary Tree'}
                  </Badge>
                </div>
                <div className="mt-3 space-y-1 rounded-lg bg-ink/5 p-2.5 font-mono text-xs">
                  <div>
                    <span className="font-bold">Inorder:</span> {tree.inorder}
                  </div>
                  <div>
                    <span className="font-bold">Preorder:</span> {tree.preorder}
                  </div>
                  <div>
                    <span className="font-bold">Postorder:</span> {tree.postorder}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Card>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </main>
  );
}