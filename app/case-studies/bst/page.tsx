'use client';
import { createPortal } from 'react-dom';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CaseStudyHeader, type CaseStudyMode } from '@/components/layout/CaseStudyHeader';
import {
  CaseStudyWorkbench,
  type TheoryViewConfig,
} from '@/components/workbench/CaseStudyWorkbench';
import {
  TreeCanvasView,
  collectTraversalIds,
  type TraversalOrder,
} from '@/components/visualizers/TreeCanvasView';
import type { MemoryFrame } from '@/core/types/dsa.types';
import { MemoryInspectorCard } from '@/components/ui/MemoryInspectorCard';
import { AlgorithmTracerCard } from '@/components/ui/AlgorithmTracerCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Toast } from '@/components/ui/Toast';
import { BinarySearchTreeBuilder, type BSTNode } from '@/core/dsa/binarySearchTree';
import { ALGORITHM_THEORY, BST_PRESETS } from '@/core/dsa/presetsAndTheory';
import { getChallengesByCaseStudy, verifyChallenge } from '@/core/dsa/challengeGrader';
import { publishChallengeScore } from '@/lib/submitChallengeScore';
import { fetchWithClientId } from '@/lib/apiClient';
import { readStoredProfile } from '@/components/layout/WelcomeNicknameModal';

function getOrCreateProfile(): { clientId: string; playerName: string } {
  if (typeof window === 'undefined') return { clientId: 'server', playerName: 'Guest Engineer' };
  const stored = readStoredProfile();
  if (stored?.clientId && stored?.playerName) {
    return { clientId: stored.clientId, playerName: stored.playerName };
  }
  let clientId = localStorage.getItem('dsa_client_id');
  if (!clientId) {
    clientId = `client_${crypto.randomUUID()}`;
    localStorage.setItem('dsa_client_id', clientId);
  }
  const playerName = localStorage.getItem('dsa_player_name') || 'Guest Engineer';
  return { clientId, playerName };
}

function resolveChallengeId(raw: string | null): string {
  if (!raw) return 'bst-beginner-1';
  if (raw === 'bst-01') return 'bst-beginner-1';
  if (raw === 'bst-02') return 'bst-intermediate-1';
  if (raw === 'bst-03') return 'bst-boss-1';
  return raw;
}

function countNodes(node: BSTNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function getMaxDepth(node: BSTNode | null): number {
  if (!node) return 0;
  return 1 + Math.max(getMaxDepth(node.left), getMaxDepth(node.right));
}

function cloneTree(node: BSTNode | null): BSTNode | null {
  if (!node) return null;
  const copy = { value: node.value, left: cloneTree(node.left), right: cloneTree(node.right) };
  return copy as BSTNode;
}

function findBstNodeByPathId(root: BSTNode | null, id: string): BSTNode | null {
  if (!root) return null;
  if (id === 'root') return root;
  let curr: BSTNode | null = root;
  for (const ch of id) {
    if (!curr) return null;
    curr = ch === 'L' ? curr.left : curr.right;
  }
  return curr;
}

const BST_TRACE_CODE = [
  'function insert(node, key):',
  '  if node == null: return new Node(key)',
  '  if key == node.value: rejectDuplicate()',
  '  if key < node.value: node.left = insert(node.left, key)',
  '  else: node.right = insert(node.right, key)',
];

function BstWorkbenchContent() {
  const searchParams = useSearchParams();
  const initialMode: CaseStudyMode =
    searchParams.get('mode') === 'challenge' ? 'challenge' : 'explore';

  const bstChallenges = useMemo(() => getChallengesByCaseStudy('bst'), []);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(() =>
    resolveChallengeId(searchParams.get('challengeId') ?? searchParams.get('challenge'))
  );

  const [headerMode, setHeaderMode] = useState<CaseStudyMode>(initialMode);
  const [playerName, setPlayerName] = useState<string>(() => getOrCreateProfile().playerName);
  const [keyInput, setKeyInput] = useState<string>('50, 30, 70, 20, 40, 60, 80');
  const [insertedKeys, setInsertedKeys] = useState<number[]>([50, 30, 70, 20, 40, 60, 80]);
  const [duplicatesIgnored, setDuplicatesIgnored] = useState<number[]>([]);
  const [lastOperationLine, setLastOperationLine] = useState<number>(2);
  const [lastOperationMsg, setLastOperationMsg] = useState<string>(
    'Loaded balanced 7-node BST (Inorder produces ascending sorted order).'
  );
  const [root, setRoot] = useState<BSTNode | null>(() => {
    const b = new BinarySearchTreeBuilder();
    [50, 30, 70, 20, 40, 60, 80].forEach((n) => b.insert(n));
    return b.root;
  });

  const [traversalOrder, setTraversalOrder] = useState<TraversalOrder>('INORDER');
  const [visitStep, setVisitStep] = useState<number>(-1);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);

  const [saveTitle, setSaveTitle] = useState<string>('');
  const [savingTree, setSavingTree] = useState<boolean>(false);
  const [challengeResult, setChallengeResult] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const rebuildFromSequence = useCallback((keys: number[], ignored: number[]) => {
    const builder = new BinarySearchTreeBuilder();
    const accepted: number[] = [];
    const nextIgnored = [...ignored];

    for (const k of keys) {
      try {
        builder.insert(k, false);
        accepted.push(k);
      } catch {
        nextIgnored.push(k);
      }
    }

    setInsertedKeys(accepted);
    setDuplicatesIgnored(nextIgnored);
    setRoot(cloneTree(builder.root));
    setIsAutoPlaying(false);
    setVisitStep(-1);
    setLastOperationLine(2);
    setLastOperationMsg(`Built BST with ${accepted.length} unique keys.`);
  }, []);

  const handleInsertInput = useCallback(() => {
    const tokens = keyInput
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (tokens.length === 0) {
      setToast({ message: 'Enter one or more integers to insert.', type: 'info' });
      return;
    }

    const parsed: number[] = [];
    for (const tok of tokens) {
      const num = Number(tok);
      if (!Number.isFinite(num)) {
        setToast({ message: `"${tok}" is not a valid finite number.`, type: 'error' });
        return;
      }
      parsed.push(num);
    }

    const prevIgnoredCount = duplicatesIgnored.length;
    const builder = new BinarySearchTreeBuilder();
    insertedKeys.forEach((k) => builder.insert(k, false));

    const accepted = [...insertedKeys];
    const nextIgnored = [...duplicatesIgnored];
    let lastAdded: number | null = null;

    for (const num of parsed) {
      try {
        builder.insert(num, false);
        accepted.push(num);
        lastAdded = num;
      } catch {
        nextIgnored.push(num);
      }
    }

    setInsertedKeys(accepted);
    setDuplicatesIgnored(nextIgnored);
    setRoot(cloneTree(builder.root));
    setKeyInput('');
    setIsAutoPlaying(false);
    setVisitStep(-1);

    if (nextIgnored.length > prevIgnoredCount) {
      const rejectedSlice = nextIgnored.slice(prevIgnoredCount);
      setLastOperationLine(3);
      setLastOperationMsg(`Duplicate key(s) rejected: ${rejectedSlice.join(', ')}`);
      setToast({
        message: `Duplicate key(s) ignored: ${rejectedSlice.join(', ')}`,
        type: 'info',
      });
    } else if (lastAdded !== null) {
      const rootVal = builder.root?.value ?? lastAdded;
      setLastOperationLine(lastAdded < rootVal ? 4 : 5);
      setLastOperationMsg(`Inserted key ${lastAdded} preserving left < root < right invariant.`);
    }
  }, [keyInput, duplicatesIgnored, insertedKeys]);

  const handleClear = useCallback(() => {
    setInsertedKeys([]);
    setDuplicatesIgnored([]);
    setRoot(null);
    setKeyInput('');
    setVisitStep(-1);
    setIsAutoPlaying(false);
    setChallengeResult(null);
    setLastOperationLine(0);
    setLastOperationMsg('BST cleared. Insert keys to build a search tree.');
  }, []);

  const traversalIds = useMemo(
    () => collectTraversalIds(root, traversalOrder),
    [root, traversalOrder]
  );

  useEffect(() => {
    if (!isAutoPlaying) return;
    const intervalMs = Math.max(150, Math.round(600 / playbackSpeed));
    const id = setInterval(() => {
      setVisitStep((prev) => {
        if (prev >= traversalIds.length - 1) {
          setIsAutoPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [isAutoPlaying, traversalIds.length, playbackSpeed]);

  const startTraversal = (order: TraversalOrder) => {
    if (!root || traversalIds.length === 0) {
      setToast({ message: 'Insert at least one key first.', type: 'info' });
      return;
    }
    setTraversalOrder(order);
    setVisitStep(0);
    setIsAutoPlaying(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === ' ') {
        e.preventDefault();
        if (!root || traversalIds.length === 0) return;
        if (visitStep < 0 || visitStep >= traversalIds.length - 1) {
          setVisitStep(0);
          setIsAutoPlaying(true);
        } else {
          setIsAutoPlaying((p) => !p);
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setVisitStep((s) => Math.min(traversalIds.length - 1, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setVisitStep((s) => Math.max(0, s - 1));
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setVisitStep(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [root, traversalIds.length, visitStep]);

  const traversals = useMemo(() => {
    const b = new BinarySearchTreeBuilder();
    b.root = root;
    return {
      preorder: b.getPreorder(),
      inorder: b.getInorder(),
      postorder: b.getPostorder(),
      bfs: b.getBFS(),
    };
  }, [root]);

  const handleSaveTree = async () => {
    if (!root) {
      setToast({ message: 'Insert keys into the BST before saving.', type: 'info' });
      return;
    }
    const title = saveTitle.trim() || `BST (${insertedKeys.length} keys)`;
    const profile = getOrCreateProfile();
    setSavingTree(true);
    try {
      const res = await fetchWithClientId('/api/trees', profile.clientId, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: profile.clientId,
          playerName: profile.playerName,
          treeType: 'BST',
          title,
          rawInput: insertedKeys.join(', ').slice(0, 500),
          inorder: traversals.inorder.join(', '),
          preorder: traversals.preorder.join(', '),
          postorder: traversals.postorder.join(', '),
        }),
      });
      if (!res.ok) throw new Error('Failed to save BST');
      setSaveTitle('');
      setToast({ message: 'BST published to Leaderboard gallery!', type: 'success' });
    } catch {
      setToast({ message: 'Could not reach server to publish BST.', type: 'error' });
    } finally {
      setSavingTree(false);
    }
  };

  const handleVerifyChallenge = async () => {
    const active = bstChallenges.find((c) => c.id === selectedChallengeId) ?? bstChallenges[0];
    if (!active) return;

    const nodeCount = countNodes(root);
    const maxDepth = getMaxDepth(root);

    const verdict = verifyChallenge(active.id, {
      caseStudy: 'bst',
      nodeCount,
      inorder: traversals.inorder,
      duplicatesIgnored,
      maxDepth,
    });

    setChallengeResult({ passed: verdict.passed, message: verdict.feedback });
    if (verdict.passed) {
      const profile = getOrCreateProfile();
      await publishChallengeScore({
        profile,
        challenge: active,
        movesUsed: nodeCount,
        durationSeconds: Math.max(1, nodeCount * 2),
      });
      setToast({ message: `Cleared! +${verdict.xpEarned} XP`, type: 'success' });
    } else {
      setToast({ message: verdict.feedback, type: 'info' });
    }
  };

  const activeNodeId =
    visitStep >= 0 && visitStep < traversalIds.length ? traversalIds[visitStep] : null;
  const visitedIds = visitStep >= 0 ? traversalIds.slice(0, visitStep + 1) : [];

  const activeBstNode = useMemo(
    () => (activeNodeId ? findBstNodeByPathId(root, activeNodeId) : null),
    [root, activeNodeId]
  );

  const memoryFrames: MemoryFrame[] = useMemo(() => {
    if (!root) return [];
    if (!activeNodeId) {
      return [
        {
          id: 'bst-root',
          label: `root = ${root.value}`,
          sublabel: `Left < ${root.value} < Right`,
          status: 'active',
        },
      ];
    }

    const frames: MemoryFrame[] = [
      {
        id: 'bst-root',
        label: `node(${root.value})`,
        sublabel: 'Root comparison',
        status: activeNodeId === 'root' ? 'active' : 'waiting',
      },
    ];
    if (activeNodeId === 'root') return frames;

    let curr: BSTNode | null = root;
    let pathAcc = '';
    for (let i = 0; i < activeNodeId.length; i++) {
      const dir = activeNodeId[i];
      pathAcc += dir;
      curr = dir === 'L' ? curr?.left ?? null : curr?.right ?? null;
      if (!curr) break;
      frames.push({
        id: `bst-${pathAcc}`,
        label: `node(${curr.value})`,
        sublabel: dir === 'L' ? 'Branched LEFT (<)' : 'Branched RIGHT (>)',
        status: pathAcc === activeNodeId ? 'active' : 'waiting',
      });
    }
    return frames;
  }, [root, activeNodeId]);

  const theory = ALGORITHM_THEORY.BST;

  const theoryConfig: TheoryViewConfig = useMemo(
    () => ({
      eyebrow: 'CORE IDEA',
      title: 'Why Search Tree / BST works',
      subtitle:
        'Follow the invariant through each step. The structure remains valid before and after every operation.',
      steps: [
        { title: 'Step 1', detail: 'Compare the target with the current node.' },
        { title: 'Step 2', detail: 'Move left for smaller values and right for larger values.' },
        { title: 'Step 3', detail: 'Repeat until found or a leaf is reached.' },
        { title: 'Step 4', detail: 'An inorder traversal visits every value in sorted order.' },
      ],
      invariantTitle: 'INVARIANT',
      invariantFormula: 'left < root < right',
      invariantHint: 'Open the proof to inspect each logical step.',
      algorithmName: theory.name,
      proofSteps: theory.proofs[0]?.steps.map((s, i) => ({
        title: `Step ${i + 1}`,
        explanation: s,
      })),
      timeComplexity: { best: 'O(log n)', average: 'O(log n)', worst: 'O(n)' },
      spaceComplexity: 'O(h)',
      summary: theory.proofs[0]?.claim,
    }),
    [theory]
  );

  const headerNode = (
    <CaseStudyHeader
      category="TREES LAB"
      title="Search Tree / BST"
      subtitle="Fast lookup. Run each operation and watch the data structure respond in real time."
      timeComplexity="O(log n)"
      spaceComplexity="O(h)"
      mode={headerMode}
      onModeChange={setHeaderMode}
    />
  );

  const controlsNode = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={keyInput}
          onChange={(e) => setKeyInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleInsertInput()}
          placeholder="Enter a number or comma-separated sequence (e.g. 50, 30, 70)"
          aria-label="Insert BST key"
          className="min-h-[40px] min-w-[220px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
        />
        <Button variant="yellow" size="sm" onClick={handleInsertInput}>
          Insert
        </Button>
        <Button variant="surface" size="sm" onClick={handleClear}>
          Clear
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['INORDER', 'PREORDER', 'POSTORDER'] as TraversalOrder[]).map((order) => (
            <Button
              key={order}
              size="sm"
              variant={traversalOrder === order && visitStep >= 0 ? 'mint' : 'surface'}
              onClick={() => startTraversal(order)}
            >
              {order === 'INORDER' ? 'Inorder (Sorted)' : order === 'PREORDER' ? 'Preorder' : 'Postorder'}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {BST_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setKeyInput(preset.rawInput);
                setChallengeResult(null);
                rebuildFromSequence([...preset.values], []);
              }}
              className="rounded-full border-[1.5px] border-ink bg-surface-muted px-2.5 py-1 font-subheading text-[11px] font-semibold text-primary transition hover:bg-accent-yellow hover:text-on-accent"
            >
              {preset.title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const inspectorNode = (
    <>
      <MemoryInspectorCard
        kind="comparison"
        title="Memory Inspector"
        frames={memoryFrames}
        pointers={[
          { label: 'LEFT (<)', value: root?.left?.value ?? null },
          { label: 'RIGHT (>)', value: root?.right?.value ?? null },
        ]}
        variables={[
          { name: 'nodes', value: countNodes(root) },
          { name: 'height', value: getMaxDepth(root) },
          { name: 'active', value: activeBstNode?.value ?? null, changed: Boolean(activeBstNode) },
          { name: 'dupsIgnored', value: duplicatesIgnored.length },
        ]}
        emptyMessage="Insert keys to inspect comparison path."
      />

      <AlgorithmTracerCard
        lines={BST_TRACE_CODE}
        activeCodeLine={activeBstNode ? 4 : lastOperationLine}
        explanationTitle={activeBstNode ? `Visiting ${activeBstNode.value}` : 'BST Invariant'}
        explanationDetail={
          activeBstNode
            ? `Inorder sorted: ${traversals.inorder.join(', ')}`
            : `${lastOperationMsg} Sorted Inorder: [${traversals.inorder.join(', ')}]`
        }
      />

      <Card accentTop="lavender" className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-primary">Save to Leaderboard</h3>
        <input
          type="text"
          value={saveTitle}
          onChange={(e) => setSaveTitle(e.target.value)}
          placeholder="BST title (optional)"
          aria-label="BST title"
          className="min-h-[38px] w-full rounded-full border-2 border-ink bg-canvas px-3.5 font-sans text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
        />
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          disabled={savingTree || !root}
          onClick={() => void handleSaveTree()}
        >
          {savingTree ? 'Publishing...' : 'Publish BST'}
        </Button>
      </Card>
    </>
  );

  return (
    <>
      <CaseStudyWorkbench
        header={headerNode}
        mode={headerMode}
        stageBgClass="bg-accent-mint/35"
        canvas={
          <TreeCanvasView
            root={root}
            activeNodeId={activeNodeId}
            visitedIds={visitedIds}
          />
        }
        controls={controlsNode}
        inspector={inspectorNode}
        playback={{
          currentStep: Math.max(0, visitStep),
          totalSteps: traversalIds.length,
          isPlaying: isAutoPlaying,
          playbackSpeed,
          statusLabel: visitStep >= 0 ? traversalOrder : 'Queued',
          onStepChange: (s) => {
            setIsAutoPlaying(false);
            setVisitStep(s);
          },
          onTogglePlay: () => {
            if (visitStep < 0 || visitStep >= traversalIds.length - 1) {
              setVisitStep(0);
              setIsAutoPlaying(true);
            } else {
              setIsAutoPlaying((p) => !p);
            }
          },
          onSpeedChange: setPlaybackSpeed,
          onReset: () => {
            setIsAutoPlaying(false);
            setVisitStep(-1);
          },
        }}
        challengeConfig={{
          challenges: bstChallenges,
          activeChallengeId: selectedChallengeId,
          onSelectChallenge: (id) => {
            setSelectedChallengeId(id);
            setChallengeResult(null);
          },
          onVerifyChallenge: () => void handleVerifyChallenge(),
          result: challengeResult,
          playerName,
          onPlayerNameChange: setPlayerName,
        }}
        theoryConfig={theoryConfig}
      />
      {toast &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={
              toast.type === 'error'
                ? 'fixed inset-0 z-[9999] flex items-center justify-center bg-white/45 p-4 backdrop-blur-sm dark:bg-black/25'
                : 'pointer-events-none fixed top-1/2 left-1/2 z-[9999] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 justify-center [&>*]:pointer-events-auto'
            }
          >
            <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
          </div>,
          document.body
        )}
    </>
  );
}

export default function BstPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border-2 border-ink bg-surface p-6 text-center font-mono text-sm font-bold text-primary">
          Loading Search Tree / BST...
        </div>
      }
    >
      <BstWorkbenchContent />
    </Suspense>
  );
}
