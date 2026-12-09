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
import { BinaryTreeBuilder, type BinaryTreeNode } from '@/core/dsa/binaryTree';
import {
  ALGORITHM_THEORY,
  BINARY_TREE_PRESETS,
  type BinaryTreeInputMode,
} from '@/core/dsa/presetsAndTheory';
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
  if (!raw) return 'binary-tree-beginner-1';
  if (raw === 'tree-01' || raw === 'binary-tree-01') return 'binary-tree-beginner-1';
  if (raw === 'tree-02' || raw === 'binary-tree-02') return 'binary-tree-intermediate-1';
  if (raw === 'tree-03' || raw === 'binary-tree-03') return 'binary-tree-boss-1';
  return raw;
}

function countNodes(node: BinaryTreeNode | null): number {
  if (!node) return 0;
  return 1 + countNodes(node.left) + countNodes(node.right);
}

function findNodeByPathId(root: BinaryTreeNode | null, id: string): BinaryTreeNode | null {
  if (!root) return null;
  if (id === 'root') return root;
  let curr: BinaryTreeNode | null = root;
  for (const ch of id) {
    if (!curr) return null;
    curr = ch === 'L' ? curr.left : curr.right;
  }
  return curr;
}

const TRAVERSAL_CODE: Record<TraversalOrder, string[]> = {
  PREORDER: [
    'function preorder(node):',
    '  if node == null: return',
    '  visit(node)          // Root first',
    '  preorder(node.left)  // Recurse left',
    '  preorder(node.right) // Recurse right',
  ],
  INORDER: [
    'function inorder(node):',
    '  if node == null: return',
    '  inorder(node.left)   // Recurse left',
    '  visit(node)          // Root middle',
    '  inorder(node.right)  // Recurse right',
  ],
  POSTORDER: [
    'function postorder(node):',
    '  if node == null: return',
    '  postorder(node.left)  // Recurse left',
    '  postorder(node.right) // Recurse right',
    '  visit(node)           // Root last',
  ],
};

const VISIT_LINE: Record<TraversalOrder, number> = {
  PREORDER: 3,
  INORDER: 4,
  POSTORDER: 5,
};

function BinaryTreeWorkbenchContent() {
  const searchParams = useSearchParams();
  const initialMode: CaseStudyMode =
    searchParams.get('mode') === 'challenge' ? 'challenge' : 'explore';

  const treeChallenges = useMemo(() => getChallengesByCaseStudy('binary-tree'), []);
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(() =>
    resolveChallengeId(searchParams.get('challengeId') ?? searchParams.get('challenge'))
  );

  const [headerMode, setHeaderMode] = useState<CaseStudyMode>(initialMode);
  const [playerName, setPlayerName] = useState<string>(() => getOrCreateProfile().playerName);
  const [inputMode, setInputMode] = useState<BinaryTreeInputMode>('INORDER_ARRAY');
  const [rawInput, setRawInput] = useState<string>('D, B, E, A, F, C, G');

  // State for Traversal Pair reconstruction (Preorder/Postorder + Inorder)
  const [pairOrderType, setPairOrderType] = useState<'PREORDER' | 'POSTORDER'>('PREORDER');
  const [secondaryInput, setSecondaryInput] = useState<string>('+MOCTUPERESICNEC');
  const [pairInorderInput, setPairInorderInput] = useState<string>('COMPUTER+SCIENCE');

  const [root, setRoot] = useState<BinaryTreeNode | null>(() =>
    BinaryTreeBuilder.buildBalancedFromInorder(['D', 'B', 'E', 'A', 'F', 'C', 'G'])
  );
  const [buildError, setBuildError] = useState<string | null>(null);

  const [traversalOrder, setTraversalOrder] = useState<TraversalOrder>('INORDER');
  const [visitStep, setVisitStep] = useState<number>(-1);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [completedOrders, setCompletedOrders] = useState<Set<TraversalOrder>>(new Set());

  const [saveTitle, setSaveTitle] = useState<string>('');
  const [savingTree, setSavingTree] = useState<boolean>(false);
  const [challengeResult, setChallengeResult] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const traversalIds = useMemo(
    () => collectTraversalIds(root, traversalOrder),
    [root, traversalOrder]
  );

  const buildTree = useCallback(
    (
      mode: BinaryTreeInputMode,
      text: string,
      pairConfig?: {
        orderType: 'PREORDER' | 'POSTORDER';
        otherSeq: string;
        inorderSeq: string;
      }
    ) => {
      setIsAutoPlaying(false);
      setVisitStep(-1);
      setCompletedOrders(new Set());
      setBuildError(null);

      try {
        if (mode === 'TRAVERSAL_PAIR') {
          const orderType = pairConfig?.orderType ?? pairOrderType;
          const otherRaw = pairConfig?.otherSeq ?? secondaryInput;
          const inRaw = pairConfig?.inorderSeq ?? pairInorderInput;

          const otherItems = BinaryTreeBuilder.parseTraversalSequence(otherRaw);
          const inItems = BinaryTreeBuilder.parseTraversalSequence(inRaw);
          if (otherItems.length === 0 && inItems.length === 0) {
            setRoot(null);
            return;
          }
          const built =
            orderType === 'PREORDER'
              ? BinaryTreeBuilder.buildFromPreorderAndInorder(otherItems, inItems)
              : BinaryTreeBuilder.buildFromPostorderAndInorder(otherItems, inItems);
          setRoot(built);
          return;
        }

        const trimmed = text.trim();
        if (!trimmed) {
          setRoot(null);
          return;
        }

        if (mode === 'INORDER_ARRAY') {
          const items = BinaryTreeBuilder.parseTraversalSequence(trimmed);
          if (items.length === 0) {
            setRoot(null);
            return;
          }
          const built = BinaryTreeBuilder.buildBalancedFromInorderAllowDuplicates(items);
          setRoot(built);
        } else {
          const built = BinaryTreeBuilder.buildFromExpression(trimmed, { allowDuplicates: true });
          setRoot(built);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Invalid tree input.';
        setBuildError(msg);
        setToast({ message: msg, type: 'error' });
      }
    },
    [pairOrderType, secondaryInput, pairInorderInput]
  );

  useEffect(() => {
    if (!isAutoPlaying) return;
    const intervalMs = Math.max(150, Math.round(600 / playbackSpeed));
    const id = setInterval(() => {
      setVisitStep((prev) => {
        if (prev >= traversalIds.length - 1) {
          setIsAutoPlaying(false);
          setCompletedOrders((s) => new Set(s).add(traversalOrder));
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);
    return () => clearInterval(id);
  }, [isAutoPlaying, traversalIds.length, traversalOrder, playbackSpeed]);

  const startTraversal = useCallback(
    (order: TraversalOrder) => {
      if (!root) {
        setToast({ message: 'Build a non-empty tree first.', type: 'info' });
        return;
      }
      const nextIds = collectTraversalIds(root, order);
      if (nextIds.length === 0) return;
      setTraversalOrder(order);
      setVisitStep(0);
      setIsAutoPlaying(true);
    },
    [root]
  );

  const handleReset = useCallback(() => {
    setIsAutoPlaying(false);
    setVisitStep(-1);
    setCompletedOrders(new Set());
    setChallengeResult(null);
  }, []);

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
        setVisitStep((s) => {
          const next = Math.min(traversalIds.length - 1, s + 1);
          if (next === traversalIds.length - 1) {
            setCompletedOrders((prev) => new Set(prev).add(traversalOrder));
          }
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsAutoPlaying(false);
        setVisitStep((s) => Math.max(0, s - 1));
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [root, traversalIds.length, visitStep, traversalOrder, handleReset]);

  const handleSaveTree = async () => {
    if (!root) {
      setToast({ message: 'Build a tree before publishing it.', type: 'info' });
      return;
    }
    const effectiveRaw =
      inputMode === 'TRAVERSAL_PAIR'
        ? `${pairOrderType}: ${secondaryInput} | INORDER: ${pairInorderInput}`
        : rawInput;
    const title =
      saveTitle.trim() ||
      (inputMode === 'EXPRESSION'
        ? `Expr: ${rawInput}`
        : inputMode === 'TRAVERSAL_PAIR'
          ? `Reconstructed: ${pairInorderInput}`
          : 'Balanced Tree');
    const profile = getOrCreateProfile();
    setSavingTree(true);
    try {
      const res = await fetchWithClientId('/api/trees', profile.clientId, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: profile.clientId,
          playerName: profile.playerName,
          treeType: 'BINARY_TREE',
          title,
          rawInput: effectiveRaw.slice(0, 500),
          inorder: BinaryTreeBuilder.getInorder(root).join(', '),
          preorder: BinaryTreeBuilder.getPreorder(root).join(', '),
          postorder: BinaryTreeBuilder.getPostorder(root).join(', '),
        }),
      });
      if (!res.ok) throw new Error('Server rejected tree');
      setSaveTitle('');
      setToast({ message: 'Tree saved to Leaderboard gallery!', type: 'success' });
    } catch {
      setToast({ message: 'Could not reach server to publish tree.', type: 'error' });
    } finally {
      setSavingTree(false);
    }
  };

  const handleVerifyChallenge = async () => {
    const active = treeChallenges.find((c) => c.id === selectedChallengeId) ?? treeChallenges[0];
    if (!active) return;

    const preorder = BinaryTreeBuilder.getPreorder(root);
    const postorder = BinaryTreeBuilder.getPostorder(root);
    const nodeCount = countNodes(root);

    const verdict = verifyChallenge(active.id, {
      caseStudy: 'binary-tree',
      nodeCount,
      rootValue: root?.value ?? null,
      preorder,
      postorder,
      hasCompletedPostorder: completedOrders.has('POSTORDER'),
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

  const activeNodeObj = useMemo(
    () => (activeNodeId ? findNodeByPathId(root, activeNodeId) : null),
    [root, activeNodeId]
  );

  const memoryFrames: MemoryFrame[] = useMemo(() => {
    if (!root || !activeNodeId) return [];
    const frames: MemoryFrame[] = [
      {
        id: 'frame-root',
        label: `visit(${root.value})`,
        sublabel: 'Depth 0 · Root',
        status: activeNodeId === 'root' ? 'active' : 'waiting',
      },
    ];
    if (activeNodeId === 'root') return frames;

    let curr: BinaryTreeNode | null = root;
    let pathAcc = '';
    for (let i = 0; i < activeNodeId.length; i++) {
      const dir = activeNodeId[i];
      pathAcc += dir;
      curr = dir === 'L' ? curr?.left ?? null : curr?.right ?? null;
      if (!curr) break;
      const isTarget = pathAcc === activeNodeId;
      frames.push({
        id: `frame-${pathAcc}`,
        label: `visit(${curr.value})`,
        sublabel: `Depth ${i + 1} · ${dir === 'L' ? 'Left' : 'Right'} child`,
        status: isTarget ? 'active' : 'waiting',
      });
    }
    return frames;
  }, [root, activeNodeId]);

  const preorderList = useMemo(() => BinaryTreeBuilder.getPreorder(root), [root]);
  const inorderList = useMemo(() => BinaryTreeBuilder.getInorder(root), [root]);
  const postorderList = useMemo(() => BinaryTreeBuilder.getPostorder(root), [root]);
  const theory = ALGORITHM_THEORY.BINARY_TREE;

  const theoryConfig: TheoryViewConfig = useMemo(
    () => ({
      eyebrow: 'CORE IDEA',
      title: 'Why Binary Tree works',
      subtitle:
        'Follow the invariant through each step. The structure remains valid before and after every operation.',
      steps: [
        { title: 'Step 1', detail: 'Begin at the one root.' },
        { title: 'Step 2', detail: 'Follow edges to up to two children.' },
        { title: 'Step 3', detail: 'Choose preorder, inorder, or postorder.' },
        { title: 'Step 4', detail: 'Each node is visited exactly once in O(n) time.' },
      ],
      invariantTitle: 'INVARIANT',
      invariantFormula: 'each node has one parent',
      invariantHint: 'Open the proof to inspect each logical step.',
      algorithmName: theory.name,
      proofSteps: theory.proofs[0]?.steps.map((s, i) => ({
        title: `Step ${i + 1}`,
        explanation: s,
      })),
      timeComplexity: { best: 'O(n)', average: 'O(n)', worst: 'O(n)' },
      spaceComplexity: 'O(h)',
      summary: theory.proofs[0]?.claim,
    }),
    [theory]
  );

  const headerNode = (
    <CaseStudyHeader
      category="TREES LAB"
      title="Binary Tree"
      subtitle="Tree traversal. Run each operation and watch the data structure respond in real time."
      timeComplexity="O(n)"
      spaceComplexity="O(h)"
      mode={headerMode}
      onModeChange={setHeaderMode}
      rightSlot={
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant={inputMode === 'INORDER_ARRAY' ? 'yellow' : 'surface'}
            onClick={() => {
              setInputMode('INORDER_ARRAY');
              setRawInput('D, B, E, A, F, C, G');
              buildTree('INORDER_ARRAY', 'D, B, E, A, F, C, G');
            }}
          >
            Inorder Array
          </Button>
          <Button
            size="sm"
            variant={inputMode === 'EXPRESSION' ? 'secondary' : 'surface'}
            onClick={() => {
              setInputMode('EXPRESSION');
              setRawInput('(A+B)(C-D)/E');
              buildTree('EXPRESSION', '(A+B)(C-D)/E');
            }}
          >
            Expression AST
          </Button>
          <Button
            size="sm"
            variant={inputMode === 'TRAVERSAL_PAIR' ? 'mint' : 'surface'}
            onClick={() => {
              setInputMode('TRAVERSAL_PAIR');
              setPairOrderType('PREORDER');
              setSecondaryInput('+MOCTUPERESICNEC');
              setPairInorderInput('COMPUTER+SCIENCE');
              buildTree('TRAVERSAL_PAIR', '', {
                orderType: 'PREORDER',
                otherSeq: '+MOCTUPERESICNEC',
                inorderSeq: 'COMPUTER+SCIENCE',
              });
            }}
          >
            Pre/Post + Inorder
          </Button>
        </div>
      }
    />
  );

  const controlsNode = (
    <div className="space-y-3">
      {inputMode === 'TRAVERSAL_PAIR' ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={pairOrderType}
              onChange={(e) => {
                const nextType = e.target.value as 'PREORDER' | 'POSTORDER';
                setPairOrderType(nextType);
                if (nextType === 'POSTORDER' && secondaryInput === '+MOCTUPERESICNEC') {
                  setSecondaryInput('COPURETMCISCENE+');
                } else if (nextType === 'PREORDER' && secondaryInput === 'COPURETMCISCENE+') {
                  setSecondaryInput('+MOCTUPERESICNEC');
                }
              }}
              aria-label="Primary traversal order"
              className="min-h-[40px] rounded-full border-2 border-ink bg-surface px-3 font-mono text-xs font-bold text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
            >
              <option value="PREORDER">Preorder (TLR)</option>
              <option value="POSTORDER">Postorder (LRT)</option>
            </select>
            <input
              type="text"
              value={secondaryInput}
              onChange={(e) => setSecondaryInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && buildTree('TRAVERSAL_PAIR', '')}
              placeholder={
                pairOrderType === 'PREORDER'
                  ? 'Preorder (e.g. +MOCTUPERESICNEC or A, B, D, E, C)'
                  : 'Postorder (e.g. COPURETMCISCENE+ or D, E, B, C, A)'
              }
              aria-label="Preorder or Postorder input"
              className="min-h-[40px] min-w-[200px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border-2 border-ink bg-surface-muted px-3 py-2 font-mono text-xs font-bold text-primary">
              Inorder (LTR)
            </span>
            <input
              type="text"
              value={pairInorderInput}
              onChange={(e) => setPairInorderInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && buildTree('TRAVERSAL_PAIR', '')}
              placeholder="Inorder (e.g. COMPUTER+SCIENCE or D, B, E, A, C)"
              aria-label="Inorder input"
              className="min-h-[40px] min-w-[200px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
            />
            <Button variant="yellow" size="sm" onClick={() => buildTree('TRAVERSAL_PAIR', '')}>
              Reconstruct Tree
            </Button>
            <Button
              variant="surface"
              size="sm"
              onClick={() => {
                setSecondaryInput('');
                setPairInorderInput('');
                setRoot(null);
                setVisitStep(-1);
                setBuildError(null);
              }}
            >
              Clear
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && buildTree(inputMode, rawInput)}
            placeholder={
              inputMode === 'INORDER_ARRAY'
                ? 'D, B, E, A, F, C, G or COMPUTER+SCIENCE'
                : 'Infix, prefix, or postfix expression (e.g. A+B^C/D*E^F-G*H)'
            }
            aria-label="Tree builder input"
            className="min-h-[40px] min-w-[220px] flex-1 rounded-full border-2 border-ink bg-canvas px-4 font-mono text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
          />
          <Button variant="yellow" size="sm" onClick={() => buildTree(inputMode, rawInput)}>
            Build Tree
          </Button>
          <Button
            variant="surface"
            size="sm"
            onClick={() => {
              setRawInput('');
              setRoot(null);
              setVisitStep(-1);
              setBuildError(null);
            }}
          >
            Clear
          </Button>
        </div>
      )}

      {buildError && (
        <p className="rounded-xl border-2 border-ink bg-accent-coral/25 px-3 py-2 font-mono text-xs font-bold text-primary">
          {buildError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['PREORDER', 'INORDER', 'POSTORDER'] as TraversalOrder[]).map((order) => (
            <Button
              key={order}
              size="sm"
              variant={traversalOrder === order && visitStep >= 0 ? 'mint' : 'surface'}
              onClick={() => startTraversal(order)}
            >
              {order === 'PREORDER' ? 'Preorder' : order === 'INORDER' ? 'Inorder' : 'Postorder'}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {BINARY_TREE_PRESETS.slice(0, 4).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setInputMode(preset.inputMode);
                setRawInput(preset.rawInput);
                buildTree(preset.inputMode, preset.rawInput);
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
        kind="traversal"
        title="Memory Inspector"
        frames={memoryFrames}
        variables={[
          { name: 'root', value: root?.value ?? null },
          { name: 'nodes', value: countNodes(root) },
          { name: 'active', value: activeNodeObj?.value ?? null, changed: Boolean(activeNodeObj) },
          { name: 'mode', value: traversalOrder },
        ]}
        emptyMessage="Run Preorder, Inorder, or Postorder to inspect call frames."
      />

      <AlgorithmTracerCard
        lines={TRAVERSAL_CODE[traversalOrder]}
        activeCodeLine={activeNodeObj ? VISIT_LINE[traversalOrder] : 0}
        explanationTitle={
          activeNodeObj ? `${traversalOrder}: Visiting ${activeNodeObj.value}` : traversalOrder
        }
        explanationDetail={
          activeNodeObj
            ? `Visited sequence: ${visitedIds
                .map((id) => findNodeByPathId(root, id)?.value ?? id)
                .join(' -> ')}`
            : `Preorder: ${preorderList.join('')} | Inorder: ${inorderList.join(
                ''
              )} | Postorder: ${postorderList.join('')}`
        }
      />

      <Card accentTop="lavender" className="space-y-2.5">
        <h3 className="font-display text-sm font-bold text-primary">Save to Leaderboard</h3>
        <input
          type="text"
          value={saveTitle}
          onChange={(e) => setSaveTitle(e.target.value)}
          placeholder="Tree title (optional)"
          aria-label="Tree title"
          className="min-h-[38px] w-full rounded-full border-2 border-ink bg-canvas px-3.5 font-sans text-xs text-primary focus:outline-none focus:ring-4 focus:ring-accent-indigo"
        />
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          disabled={savingTree || !root}
          onClick={() => void handleSaveTree()}
        >
          {savingTree ? 'Publishing...' : 'Publish Tree'}
        </Button>
      </Card>
    </>
  );

  return (
    <>
      <CaseStudyWorkbench
        header={headerNode}
        mode={headerMode}
        stageBgClass="bg-accent-coral/30"
        canvas={
          <TreeCanvasView
            root={root}
            activeNodeId={activeNodeId}
            visitedIds={visitedIds}
            showDirectionLabels={inputMode === 'EXPRESSION'}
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
          onReset: handleReset,
        }}
        challengeConfig={{
          challenges: treeChallenges,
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

export default function BinaryTreePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border-2 border-ink bg-surface p-6 text-center font-mono text-sm font-bold text-primary">
          Loading Binary Tree Workbench...
        </div>
      }
    >
      <BinaryTreeWorkbenchContent />
    </Suspense>
  );
}