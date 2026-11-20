// Tests for the 15-challenge grader (pass/fail and XP).

import { describe, expect, it } from 'vitest';
import {
  CHALLENGE_CATALOG,
  getChallengeById,
  getChallengesByCaseStudy,
  verifyChallenge,
  type ChallengeState,
} from '@/core/dsa/challengeGrader';
import { TowersOfHanoiGame } from '@/core/dsa/towersOfHanoi';
import { ParkingAction as StackAction, ParkingStackManager } from '@/core/dsa/parkingStack';
import { ParkingAction as QueueAction, ParkingQueueManager } from '@/core/dsa/parkingQueue';
import { BinaryTreeBuilder } from '@/core/dsa/binaryTree';
import { BinarySearchTreeBuilder, type BSTNode } from '@/core/dsa/binarySearchTree';
import type { CaseStudySlug } from '@/core/types/dsa.types';

// State builders with empty defaults.
const range = (n: number, start = 1) => Array.from({ length: n }, (_, i) => i + start);

const stack = (mainLane: number[], departedCars: number[] = [], rejectedCount = 0): ChallengeState => ({
  caseStudy: 'stack-parking',
  mainLane,
  departedCars,
  rejectedCount,
});
const queue = (mainLane: number[], departedCars: number[] = [], tempDisplacements = 0): ChallengeState => ({
  caseStudy: 'queue-parking',
  mainLane,
  departedCars,
  tempDisplacements,
});
const tree = (p: Partial<Extract<ChallengeState, { caseStudy: 'binary-tree' }>> = {}): ChallengeState => ({
  caseStudy: 'binary-tree',
  nodeCount: 0,
  rootValue: null,
  preorder: [],
  postorder: [],
  hasCompletedPostorder: false,
  ...p,
});
const bst = (p: Partial<Extract<ChallengeState, { caseStudy: 'bst' }>> = {}): ChallengeState => ({
  caseStudy: 'bst',
  nodeCount: 0,
  inorder: [],
  duplicatesIgnored: [],
  maxDepth: 0,
  ...p,
});
const hanoi = (diskCount: number, movesUsed: number, solved: boolean): ChallengeState => ({
  caseStudy: 'hanoi',
  diskCount,
  movesUsed,
  rods: solved
    ? { A: [], B: [], C: range(diskCount).reverse() }
    : { A: range(diskCount).reverse(), B: [], C: [] },
});

describe('TC-CHALLENGES: catalog', () => {
  it('has exactly 15 challenges with unique IDs', () => {
    expect(CHALLENGE_CATALOG).toHaveLength(15);
    expect(new Set(CHALLENGE_CATALOG.map((c) => c.id)).size).toBe(15);
  });

  it('has 3 challenges (Beginner/Intermediate/Advanced) for each of the 5 case studies', () => {
    const slugs: CaseStudySlug[] = ['stack-parking', 'queue-parking', 'binary-tree', 'bst', 'hanoi'];
    for (const slug of slugs) {
      const list = getChallengesByCaseStudy(slug);
      expect(list.map((c) => c.difficulty)).toEqual(['Beginner', 'Intermediate', 'Advanced']);
    }
  });

  it('awards 50 / 100 / 200 XP by difficulty', () => {
    const xp = { Beginner: 50, Intermediate: 100, Advanced: 200 } as const;
    for (const c of CHALLENGE_CATALOG) expect(c.xpReward).toBe(xp[c.difficulty]);
  });

  it('getChallengeById finds known IDs and returns undefined otherwise', () => {
    expect(getChallengeById('bst-beginner-1')?.caseStudy).toBe('bst');
    expect(getChallengeById('nope')).toBeUndefined();
  });
});

describe('TC-CHALLENGES: guard clauses', () => {
  it('rejects an unknown challenge ID', () => {
    expect(verifyChallenge('does-not-exist', stack([]))).toEqual({
      passed: false,
      feedback: 'Unknown challenge ID.',
      xpEarned: 0,
    });
  });

  it('rejects a state from the wrong case study', () => {
    const res = verifyChallenge('bst-beginner-1', stack(range(5)));
    expect(res.passed).toBe(false);
    expect(res.feedback).toMatch(/State mismatch: expected bst but received stack-parking/);
    expect(res.xpEarned).toBe(0);
  });
});

// One pass state and some fail states per challenge.
interface GradeCase {
  id: string;
  pass: ChallengeState;
  fail: [label: string, state: ChallengeState][];
}

const CASES: GradeCase[] = [
  {
    id: 'stack-beginner-1',
    pass: stack(range(5)),
    fail: [
      ['only 4 cars', stack(range(4))],
      ['6 cars (not exactly 5)', stack(range(6))],
      ['wrong car IDs', stack([2, 3, 4, 5, 6])],
    ],
  },
  {
    id: 'stack-intermediate-1',
    pass: stack([2, 3, 4], [1]),
    fail: [
      ['car #1 never departed', stack([1, 2, 3, 4])],
      ['fewer than 3 cars remain', stack([2, 3], [1])],
    ],
  },
  {
    id: 'stack-boss-1',
    pass: stack(range(10), [], 1),
    fail: [
      ['no overflow rejection', stack(range(10), [], 0)],
      ['only 9 slots filled', stack(range(9), [], 1)],
    ],
  },
  {
    id: 'queue-beginner-1',
    pass: queue([2, 3, 4], [1]),
    fail: [
      ['nothing dequeued', queue([1, 2, 3, 4])],
      ['fewer than 3 remain', queue([2, 3], [1])],
    ],
  },
  {
    id: 'queue-intermediate-1',
    pass: queue([3, 4, 5, 6], [1, 2], 0),
    fail: [
      ['displacements occurred', queue([3, 4, 5, 6], [1, 2], 1)],
      ['only #1 departed', queue([2, 3, 4, 5, 6], [1], 0)],
    ],
  },
  {
    id: 'queue-boss-1',
    pass: queue([5, 6, 1, 2, 3], [4], 3),
    fail: [
      ['car #4 not departed', queue(range(6), [3], 0)],
      ['fewer than 4 remain', queue([1, 2, 3], [4], 3)],
    ],
  },
  {
    id: 'binary-tree-beginner-1',
    pass: tree({ nodeCount: 7, rootValue: 'A', preorder: ['A', 'B', 'D', 'E', 'C', 'F', 'G'] }),
    fail: [
      ['wrong root', tree({ nodeCount: 7, rootValue: 'B', preorder: ['A', 'B', 'D', 'E', 'C', 'F', 'G'] })],
      ['wrong preorder', tree({ nodeCount: 7, rootValue: 'A', preorder: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] })],
      ['preorder too short', tree({ nodeCount: 6, rootValue: 'A', preorder: ['A', 'B', 'D', 'E', 'C', 'F'] })],
    ],
  },
  {
    id: 'binary-tree-intermediate-1',
    pass: tree({
      nodeCount: 7,
      rootValue: 'A',
      postorder: ['D', 'E', 'B', 'F', 'G', 'C', 'A'],
      hasCompletedPostorder: true,
    }),
    fail: [
      ['fewer than 7 nodes', tree({ nodeCount: 6, rootValue: 'A', postorder: ['B', 'C', 'A'], hasCompletedPostorder: true })],
      ['postorder not completed', tree({ nodeCount: 7, rootValue: 'A', postorder: ['D', 'A'], hasCompletedPostorder: false })],
      ['root not last', tree({ nodeCount: 7, rootValue: 'A', postorder: ['A', 'B'], hasCompletedPostorder: true })],
    ],
  },
  {
    id: 'binary-tree-boss-1',
    pass: tree({ nodeCount: 15 }),
    fail: [
      ['14 nodes', tree({ nodeCount: 14 })],
      ['16 nodes', tree({ nodeCount: 16 })],
    ],
  },
  {
    id: 'bst-beginner-1',
    pass: bst({ nodeCount: 5, inorder: [20, 30, 40, 50, 70] }),
    fail: [
      ['unsorted inorder', bst({ nodeCount: 5, inorder: [50, 30, 70, 20, 40] })],
      ['missing a value', bst({ nodeCount: 4, inorder: [20, 30, 40, 50] })],
    ],
  },
  {
    id: 'bst-intermediate-1',
    pass: bst({ nodeCount: 3, duplicatesIgnored: [30] }),
    fail: [
      ['no duplicate ignored', bst({ nodeCount: 4, duplicatesIgnored: [] })],
      ['too few nodes', bst({ nodeCount: 2, duplicatesIgnored: [30] })],
    ],
  },
  {
    id: 'bst-boss-1',
    pass: bst({ nodeCount: 7, maxDepth: 3 }),
    fail: [
      ['6 nodes', bst({ nodeCount: 6, maxDepth: 3 })],
      ['depth 4', bst({ nodeCount: 7, maxDepth: 4 })],
    ],
  },
  {
    id: 'hanoi-beginner-1',
    pass: hanoi(3, 7, true),
    fail: [
      ['wrong disk count', hanoi(4, 15, true)],
      ['not solved', hanoi(3, 4, false)],
      ['non-optimal moves', hanoi(3, 9, true)],
    ],
  },
  {
    id: 'hanoi-intermediate-1',
    pass: hanoi(4, 15, true),
    fail: [
      ['wrong disk count', hanoi(3, 7, true)],
      ['not solved', hanoi(4, 10, false)],
      ['non-optimal moves', hanoi(4, 17, true)],
    ],
  },
  {
    id: 'hanoi-boss-1',
    pass: hanoi(5, 31, true),
    fail: [
      ['wrong disk count', hanoi(4, 15, true)],
      ['not solved', hanoi(5, 20, false)],
      ['non-optimal moves', hanoi(5, 33, true)],
    ],
  },
];

describe('TC-CHALLENGES: pass/fail grading for all 15 challenges', () => {
  it('has a test case for every catalog challenge', () => {
    expect(CASES.map((c) => c.id).sort()).toEqual(CHALLENGE_CATALOG.map((c) => c.id).sort());
  });

  describe.each(CASES)('$id', ({ id, pass, fail }) => {
    const reward = getChallengeById(id)!.xpReward;

    it('passes with a satisfying state and awards full XP', () => {
      const res = verifyChallenge(id, pass);
      expect(res.passed).toBe(true);
      expect(res.xpEarned).toBe(reward);
      expect(res.feedback.length).toBeGreaterThan(0);
    });

    it.each(fail)('fails when %s and awards 0 XP', (_label, state) => {
      const res = verifyChallenge(id, state);
      expect(res.passed).toBe(false);
      expect(res.xpEarned).toBe(0);
      expect(res.feedback.length).toBeGreaterThan(0);
    });
  });
});

describe('TC-CHALLENGES: feedback details', () => {
  it('Hanoi: tells the player to switch disk count', () => {
    expect(verifyChallenge('hanoi-beginner-1', hanoi(5, 31, true)).feedback).toMatch(/Switch the board to 3 disks/);
  });

  it('Hanoi: tells the player to finish on Peg C', () => {
    expect(verifyChallenge('hanoi-intermediate-1', hanoi(4, 3, false)).feedback).toMatch(/Move all 4 disks onto Peg C/);
  });

  it('Hanoi: reports the move count versus the optimal count', () => {
    expect(verifyChallenge('hanoi-boss-1', hanoi(5, 40, true)).feedback).toMatch(/Solved in 40 moves.*optimal 31/);
  });

  it('binary-tree-boss-1 reports the current node count', () => {
    expect(verifyChallenge('binary-tree-boss-1', tree({ nodeCount: 9 })).feedback).toMatch(/9 nodes/);
  });

  it('bst-intermediate-1 lists the ignored duplicates', () => {
    const res = verifyChallenge('bst-intermediate-1', bst({ nodeCount: 3, duplicatesIgnored: [30, 70] }));
    expect(res.feedback).toMatch(/30, 70/);
  });
});

describe('TC-CHALLENGES: integration with the Hanoi engine', () => {
  it.each([
    ['hanoi-beginner-1', 3],
    ['hanoi-intermediate-1', 4],
    ['hanoi-boss-1', 5],
  ])('%s passes using the traced optimal solution (%i disks)', (id, n) => {
    const game = new TowersOfHanoiGame(n);
    for (const step of TowersOfHanoiGame.generateOptimalSolution(n)) {
      if (step.disk !== null) game.moveDisk(step.from!, step.to!);
    }
    const res = verifyChallenge(id, {
      caseStudy: 'hanoi',
      diskCount: game.getDiskCount(),
      movesUsed: game.getMoveCount(),
      rods: game.getRods(),
    });
    expect(res.passed).toBe(true);
  });
});

/* ---------- Test-plan coverage: generation & verification, XP, payload/boundary validation ---------- */

const idNum = (id: string) => Number(id.replace('#', ''));

function bstDepth(node: BSTNode | null): number {
  return node ? 1 + Math.max(bstDepth(node.left), bstDepth(node.right)) : 0;
}

function hanoiFromEngine(n: number): ChallengeState {
  const game = new TowersOfHanoiGame(n);
  for (const step of TowersOfHanoiGame.generateOptimalSolution(n)) {
    if (step.disk !== null) game.moveDisk(step.from!, step.to!);
  }
  return { caseStudy: 'hanoi', diskCount: n, movesUsed: game.getMoveCount(), rods: game.getRods() };
}

/**
 * For each challenge, follow the challenge's own prompt using the REAL engines and feed the
 * resulting state to the grader. Proves the prompts and the grader agree on the expected answer.
 */
const FOLLOW_THE_PROMPT: Record<string, () => ChallengeState> = {
  'stack-beginner-1': () => {
    const m = new ParkingStackManager();
    for (let i = 0; i < 5; i++) m.arrive();
    return stack(m.getStack().map(idNum));
  },
  'stack-intermediate-1': () => {
    const m = new ParkingStackManager();
    for (let i = 0; i < 4; i++) m.arrive();
    m.depart('#1');
    return stack(m.getStack().map(idNum), m.getDepartedVehicles().map(idNum));
  },
  'stack-boss-1': () => {
    const m = new ParkingStackManager();
    for (let i = 0; i < 11; i++) m.arrive();
    const rejected = m.getSnapshots().filter((s) => s.action === StackAction.REJECTED).length;
    return stack(m.getStack().map(idNum), [], rejected);
  },
  'queue-beginner-1': () => {
    const q = new ParkingQueueManager();
    for (let i = 0; i < 4; i++) q.enqueue();
    const served = q.dequeueFront().servedVehicle!;
    return queue(q.getQueue().map(idNum), [idNum(served)]);
  },
  'queue-intermediate-1': () => {
    const q = new ParkingQueueManager();
    for (let i = 0; i < 6; i++) q.enqueue();
    const departed = [q.dequeueFront().servedVehicle!, q.dequeueFront().servedVehicle!].map(idNum);
    const displaced = q.getSnapshots().filter((s) => s.action === QueueAction.TEMP_EXIT).length;
    return queue(q.getQueue().map(idNum), departed, displaced);
  },
  'queue-boss-1': () => {
    const q = new ParkingQueueManager();
    for (let i = 0; i < 6; i++) q.enqueue();
    q.departSpecific('#4');
    const displaced = q.getSnapshots().filter((s) => s.action === QueueAction.TEMP_EXIT).length;
    return queue(q.getQueue().map(idNum), [4], displaced);
  },
  'binary-tree-beginner-1': () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(['D', 'B', 'E', 'A', 'F', 'C', 'G'])!;
    return tree({ nodeCount: 7, rootValue: root.value, preorder: BinaryTreeBuilder.getPreorder(root) });
  },
  'binary-tree-intermediate-1': () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(['D', 'B', 'E', 'A', 'F', 'C', 'G'])!;
    return tree({
      nodeCount: 7,
      rootValue: root.value,
      postorder: BinaryTreeBuilder.getPostorder(root),
      hasCompletedPostorder: true,
    });
  },
  'binary-tree-boss-1': () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder('ABCDEFGHIJKLMNO'.split(''));
    return tree({ nodeCount: BinaryTreeBuilder.getInorder(root).length, rootValue: root!.value });
  },
  'bst-beginner-1': () => {
    const t = new BinarySearchTreeBuilder();
    [50, 30, 70, 20, 40].forEach((v) => t.insert(v));
    return bst({ nodeCount: 5, inorder: t.getInorder() });
  },
  'bst-intermediate-1': () => {
    const t = new BinarySearchTreeBuilder();
    const ignored: number[] = [];
    for (const v of [50, 30, 70, 30]) {
      try {
        t.insert(v);
      } catch {
        ignored.push(v);
      }
    }
    return bst({ nodeCount: t.getInorder().length, duplicatesIgnored: ignored, inorder: t.getInorder() });
  },
  'bst-boss-1': () => {
    const t = new BinarySearchTreeBuilder();
    [50, 30, 70, 20, 40, 60, 80].forEach((v) => t.insert(v));
    return bst({ nodeCount: t.getInorder().length, maxDepth: bstDepth(t.root), inorder: t.getInorder() });
  },
  'hanoi-beginner-1': () => hanoiFromEngine(3),
  'hanoi-intermediate-1': () => hanoiFromEngine(4),
  'hanoi-boss-1': () => hanoiFromEngine(5),
};

// Play each prompt with the real engines, then grade it.
describe('TC-CHALLENGES: generation & verification (prompt -> real engine -> grader)', () => {
  it('has a reference solution for every catalog challenge', () => {
    expect(Object.keys(FOLLOW_THE_PROMPT).sort()).toEqual(CHALLENGE_CATALOG.map((c) => c.id).sort());
  });

  it.each(CHALLENGE_CATALOG.map((c) => [c.id, c.title] as const))('%s (%s) is solvable as prompted', (id) => {
    const res = verifyChallenge(id, FOLLOW_THE_PROMPT[id]());
    expect(res.passed).toBe(true);
    expect(res.xpEarned).toBe(getChallengeById(id)!.xpReward);
  });

  it('every spec has a non-empty title, prompt and target summary', () => {
    for (const c of CHALLENGE_CATALOG) {
      expect(c.title.trim()).not.toBe('');
      expect(c.prompt.trim()).not.toBe('');
      expect(c.targetSummary.trim()).not.toBe('');
    }
  });

  it('Hanoi prompts quote the optimal move counts (7, 15, 31)', () => {
    expect(getChallengeById('hanoi-beginner-1')!.prompt).toMatch(/\b7 moves/);
    expect(getChallengeById('hanoi-intermediate-1')!.prompt).toMatch(/\b15 moves/);
    expect(getChallengeById('hanoi-boss-1')!.prompt).toMatch(/\b31 moves/);
  });
});

describe('TC-CHALLENGES: score & XP', () => {
  it('awards the spec reward exactly, and the same result every time', () => {
    const state = FOLLOW_THE_PROMPT['stack-beginner-1']();
    const a = verifyChallenge('stack-beginner-1', state);
    const b = verifyChallenge('stack-beginner-1', state);
    expect(a).toEqual(b);
    expect(a.xpEarned).toBe(50);
  });

  it('each case study is worth 350 XP and the full catalog 1750 XP', () => {
    const slugs: CaseStudySlug[] = ['stack-parking', 'queue-parking', 'binary-tree', 'bst', 'hanoi'];
    for (const slug of slugs) {
      expect(getChallengesByCaseStudy(slug).reduce((sum, c) => sum + c.xpReward, 0)).toBe(350);
    }
    expect(CHALLENGE_CATALOG.reduce((sum, c) => sum + c.xpReward, 0)).toBe(1750);
  });

  // The grader only returns the fixed xpReward. These belong here if a scoring module exists elsewhere.
  it.todo('applies streak / time multipliers to base points');
  it.todo('maps total XP to rank / leaderboard thresholds');
});

// Bad input must never pass or earn XP.
describe('TC-CHALLENGES: payload & boundary validation', () => {
  const safeGrade = (id: string, state: unknown) => {
    // The grader may either return passed:false or throw on malformed input; both count as rejected.
    try {
      return verifyChallenge(id, state as ChallengeState);
    } catch {
      return { passed: false, feedback: 'threw', xpEarned: 0 };
    }
  };

  it.each(['', ' ', 'BST-BEGINNER-1', 'bst-beginner-1 ', 'constructor', '__proto__'])(
    'unknown / malformed challenge ID %j is rejected with 0 XP',
    (id) => {
      const res = verifyChallenge(id, bst());
      expect(res).toEqual({ passed: false, feedback: 'Unknown challenge ID.', xpEarned: 0 });
    }
  );

  it.each(CHALLENGE_CATALOG.map((c) => [c.id, c.caseStudy] as const))(
    '%s rejects an empty or malformed state payload',
    (id, caseStudy) => {
      for (const bad of [{ caseStudy }, { caseStudy, mainLane: 'x', nodeCount: 'x' }, null, undefined, {}]) {
        const res = safeGrade(id, bad);
        expect(res.passed).toBe(false);
        expect(res.xpEarned).toBe(0);
      }
    }
  );

  it.each([
    ['stack-boss-1', stack(range(10), [], -1)],
    ['queue-intermediate-1', queue([3, 4, 5, 6], [1, 2], -1)],
    ['binary-tree-boss-1', tree({ nodeCount: -15 })],
    ['bst-boss-1', bst({ nodeCount: -7, maxDepth: 3 })],
    ['hanoi-beginner-1', hanoi(3, -7, true)],
  ] as const)('%s rejects negative counts', (id, state) => {
    const res = verifyChallenge(id, state);
    expect(res.passed).toBe(false);
    expect(res.xpEarned).toBe(0);
  });

  it.todo('bst-boss-1 rejects a negative maxDepth (currently `maxDepth <= 3` accepts it)');

  it('every catalog difficulty tier is one of the three valid tiers', () => {
    const tiers = new Set(['Beginner', 'Intermediate', 'Advanced']);
    for (const c of CHALLENGE_CATALOG) expect(tiers.has(c.difficulty)).toBe(true);
  });

  it('a state for the wrong case study is rejected for every challenge', () => {
    const wrongFor = (slug: CaseStudySlug): ChallengeState => (slug === 'bst' ? stack([]) : bst());
    for (const c of CHALLENGE_CATALOG) {
      const res = verifyChallenge(c.id, wrongFor(c.caseStudy));
      expect(res.passed).toBe(false);
      expect(res.feedback).toMatch(/State mismatch/);
    }
  });
});
