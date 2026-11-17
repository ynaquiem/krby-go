import type {
  CaseStudySlug,
  ChallengeGradeResult,
  ChallengeSpec,
  HanoiRodId,
} from '@/core/types/dsa.types';

export const CHALLENGE_CATALOG: ChallengeSpec[] = [
  // Case Study #1: Stack Parking (LIFO)
  {
    id: 'stack-beginner-1',
    caseStudy: 'stack-parking',
    difficulty: 'Beginner',
    title: 'Admit Five Vehicles',
    prompt: 'Park Cars #1 through #5 sequentially into the LIFO dead-end garage.',
    targetSummary: 'Garage holds exactly 5 cars (#1 to #5)',
    xpReward: 50,
  },
  {
    id: 'stack-intermediate-1',
    caseStudy: 'stack-parking',
    difficulty: 'Intermediate',
    title: 'Extract Car #1 (Minimum Street Moves)',
    prompt: 'Admit at least 4 cars, then depart Car #1 so blocking cars return to the garage.',
    targetSummary: 'Car #1 departed with >= 3 cars remaining parked',
    xpReward: 100,
  },
  {
    id: 'stack-boss-1',
    caseStudy: 'stack-parking',
    difficulty: 'Advanced',
    title: 'Full Garage Overflow Defense',
    prompt: 'Fill all 10 slots (#1-#10) and trigger a Stack Overflow REJECTED event on Car #11.',
    targetSummary: '10/10 slots occupied + 1 REJECTED overflow logged',
    xpReward: 200,
  },

  // Case Study #2: Queue Parking (FIFO)
  {
    id: 'queue-beginner-1',
    caseStudy: 'queue-parking',
    difficulty: 'Beginner',
    title: 'First-In First-Out Lane',
    prompt: 'Enqueue 4 cars into the one-way lane and dequeue the FRONT car (#1).',
    targetSummary: 'Car #1 departed from Front; 3 cars remain',
    xpReward: 50,
  },
  {
    id: 'queue-intermediate-1',
    caseStudy: 'queue-parking',
    difficulty: 'Intermediate',
    title: 'Zero-Displacement Front Exit',
    prompt: 'Admit 6 cars and depart the front two vehicles (#1 and #2) with zero street displacements.',
    targetSummary: 'Cars #1 and #2 exited; 0 temp displacements',
    xpReward: 100,
  },
  {
    id: 'queue-boss-1',
    caseStudy: 'queue-parking',
    difficulty: 'Advanced',
    title: 'Cyclic Lane Extraction',
    prompt: 'Fill at least 6 cars and extract Car #4 using cyclic front-to-rear rotation.',
    targetSummary: 'Car #4 departed via cyclic rotation',
    xpReward: 200,
  },

  // Case Study #3: Binary Tree & Traversals
  {
    id: 'binary-tree-beginner-1',
    caseStudy: 'binary-tree',
    difficulty: 'Beginner',
    title: 'Balanced 7-Node Alphabet Tree',
    prompt: 'Construct a balanced binary tree from the Inorder sequence D, B, E, A, F, C, G.',
    targetSummary: 'Root A with Preorder A,B,D,E,C,F,G',
    xpReward: 50,
  },
  {
    id: 'binary-tree-intermediate-1',
    caseStudy: 'binary-tree',
    difficulty: 'Intermediate',
    title: 'Postorder Root Verification',
    prompt: 'Build a tree of at least 7 nodes and run a complete Postorder (L-R-Root) traversal.',
    targetSummary: 'Postorder finishes with the root node last',
    xpReward: 100,
  },
  {
    id: 'binary-tree-boss-1',
    caseStudy: 'binary-tree',
    difficulty: 'Advanced',
    title: 'Full 15-Node Complete Level Tree',
    prompt: 'Construct a balanced 15-node tree (height 4) and verify all three traversal orders.',
    targetSummary: '15 nodes rendered and traversed without overflow',
    xpReward: 200,
  },

  // Case Study #4: Binary Search Tree (BST)
  {
    id: 'bst-beginner-1',
    caseStudy: 'bst',
    difficulty: 'Beginner',
    title: 'Sorted Inorder Proof',
    prompt: 'Insert 50, 30, 70, 20, 40 into the BST and observe the sorted Inorder sequence.',
    targetSummary: 'Inorder outputs [20, 30, 40, 50, 70]',
    xpReward: 50,
  },
  {
    id: 'bst-intermediate-1',
    caseStudy: 'bst',
    difficulty: 'Intermediate',
    title: 'Duplicate Guardrail Test',
    prompt: 'Insert a dataset containing at least one duplicate integer (e.g. 50, 30, 70, 30) so the engine rejects it.',
    targetSummary: 'At least 1 duplicate safely ignored',
    xpReward: 100,
  },
  {
    id: 'bst-boss-1',
    caseStudy: 'bst',
    difficulty: 'Advanced',
    title: 'Balanced 7-Node Search Architect',
    prompt: 'Insert 7 distinct integers forming a balanced 3-level BST (e.g. 50, 30, 70, 20, 40, 60, 80).',
    targetSummary: '7 unique nodes with max depth 3',
    xpReward: 200,
  },

  // Case Study #5: Towers of Hanoi (Recursion)
  {
    id: 'hanoi-beginner-1',
    caseStudy: 'hanoi',
    difficulty: 'Beginner',
    title: 'Three-Disk Optimal Solve',
    prompt: 'Move all 3 disks from Peg A to Peg C in the exact optimal 7 moves.',
    targetSummary: 'Solve 3 Hanoi disks in exactly 7 moves',
    xpReward: 50,
  },
  {
    id: 'hanoi-intermediate-1',
    caseStudy: 'hanoi',
    difficulty: 'Intermediate',
    title: 'Four-Disk Optimal Mastery',
    prompt: 'Move all 4 disks from Peg A to Peg C in exactly 2^4 - 1 = 15 moves.',
    targetSummary: 'Solve 4 Hanoi disks in exactly 15 moves',
    xpReward: 100,
  },
  {
    id: 'hanoi-boss-1',
    caseStudy: 'hanoi',
    difficulty: 'Advanced',
    title: 'Five-Disk Recursive Grandmaster',
    prompt: 'Solve 5 disks onto Peg C in the minimum 31 moves without illegal drops.',
    targetSummary: 'Solve 5 Hanoi disks in exactly 31 moves',
    xpReward: 200,
  },
];

export type ChallengeState =
  | {
      caseStudy: 'stack-parking';
      mainLane: number[];
      departedCars: number[];
      rejectedCount: number;
    }
  | {
      caseStudy: 'queue-parking';
      mainLane: number[];
      departedCars: number[];
      tempDisplacements: number;
    }
  | {
      caseStudy: 'binary-tree';
      nodeCount: number;
      rootValue: string | number | null;
      preorder: (string | number)[];
      postorder: (string | number)[];
      hasCompletedPostorder: boolean;
    }
  | {
      caseStudy: 'bst';
      nodeCount: number;
      inorder: number[];
      duplicatesIgnored: number[];
      maxDepth: number;
    }
  | {
      caseStudy: 'hanoi';
      diskCount: number;
      movesUsed: number;
      rods: Record<HanoiRodId, number[]>;
    };

export function getChallengeById(id: string): ChallengeSpec | undefined {
  return CHALLENGE_CATALOG.find((c) => c.id === id);
}

export function getChallengesByCaseStudy(slug: CaseStudySlug): ChallengeSpec[] {
  return CHALLENGE_CATALOG.filter((c) => c.caseStudy === slug);
}

export function verifyChallenge(
  challengeId: string,
  state: ChallengeState
): ChallengeGradeResult {
  const spec = getChallengeById(challengeId);
  if (!spec) {
    return { passed: false, feedback: 'Unknown challenge ID.', xpEarned: 0 };
  }

  if (spec.caseStudy !== state.caseStudy) {
    return {
      passed: false,
      feedback: `State mismatch: expected ${spec.caseStudy} but received ${state.caseStudy}.`,
      xpEarned: 0,
    };
  }

  switch (challengeId) {
    case 'stack-beginner-1': {
      if (state.caseStudy !== 'stack-parking') break;
      const ok =
        state.mainLane.length === 5 &&
        [1, 2, 3, 4, 5].every((id) => state.mainLane.includes(id));
      return ok
        ? { passed: true, feedback: 'All 5 cars (#1-#5) parked in LIFO order!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Park Cars #1 through #5 in the garage to clear this challenge.', xpEarned: 0 };
    }
    case 'stack-intermediate-1': {
      if (state.caseStudy !== 'stack-parking') break;
      const ok = state.departedCars.includes(1) && state.mainLane.length >= 3;
      return ok
        ? { passed: true, feedback: 'Car #1 extracted and displaced vehicles returned safely!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Admit at least 4 cars, then depart Car #1 so the remaining >= 3 stay parked.', xpEarned: 0 };
    }
    case 'stack-boss-1': {
      if (state.caseStudy !== 'stack-parking') break;
      const ok = state.mainLane.length === 10 && state.rejectedCount >= 1;
      return ok
        ? { passed: true, feedback: 'Garage reached 10/10 capacity and rejected Car #11 overflow!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Fill all 10 slots first, then attempt admitting an 11th car.', xpEarned: 0 };
    }

    case 'queue-beginner-1': {
      if (state.caseStudy !== 'queue-parking') break;
      const ok = state.departedCars.includes(1) && state.mainLane.length >= 3;
      return ok
        ? { passed: true, feedback: 'FIFO dequeue verified: Car #1 exited from the Front!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Enqueue at least 4 cars and dequeue Front Car #1.', xpEarned: 0 };
    }
    case 'queue-intermediate-1': {
      if (state.caseStudy !== 'queue-parking') break;
      const ok =
        state.departedCars.includes(1) &&
        state.departedCars.includes(2) &&
        state.tempDisplacements === 0;
      return ok
        ? { passed: true, feedback: 'Cars #1 and #2 exited with zero temporary street displacements!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Depart Cars #1 and #2 from the Front without cyclic displacement.', xpEarned: 0 };
    }
    case 'queue-boss-1': {
      if (state.caseStudy !== 'queue-parking') break;
      const ok = state.departedCars.includes(4) && state.mainLane.length >= 4;
      return ok
        ? { passed: true, feedback: 'Car #4 extracted cleanly via cyclic FIFO rotation!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Admit at least 6 cars and depart Car #4 via cyclic rotation.', xpEarned: 0 };
    }

    case 'binary-tree-beginner-1': {
      if (state.caseStudy !== 'binary-tree') break;
      const expectedPre = ['A', 'B', 'D', 'E', 'C', 'F', 'G'];
      const ok =
        state.rootValue === 'A' &&
        state.preorder.length === 7 &&
        expectedPre.every((v, idx) => String(state.preorder[idx]) === v);
      return ok
        ? { passed: true, feedback: 'Balanced tree built with Root A and exact Preorder A,B,D,E,C,F,G!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Build the tree using Inorder sequence D, B, E, A, F, C, G.', xpEarned: 0 };
    }
    case 'binary-tree-intermediate-1': {
      if (state.caseStudy !== 'binary-tree') break;
      const ok =
        state.nodeCount >= 7 &&
        state.hasCompletedPostorder &&
        state.postorder[state.postorder.length - 1] === state.rootValue;
      return ok
        ? { passed: true, feedback: 'Postorder traversal verified with root visited last!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Build a tree of at least 7 nodes and run Postorder traversal.', xpEarned: 0 };
    }
    case 'binary-tree-boss-1': {
      if (state.caseStudy !== 'binary-tree') break;
      const ok = state.nodeCount === 15;
      return ok
        ? { passed: true, feedback: 'Complete 15-node balanced binary tree constructed!', xpEarned: spec.xpReward }
        : { passed: false, feedback: `Current tree has ${state.nodeCount} nodes; construct an exact 15-node tree.`, xpEarned: 0 };
    }

    case 'bst-beginner-1': {
      if (state.caseStudy !== 'bst') break;
      const expected = [20, 30, 40, 50, 70];
      const ok =
        state.inorder.length === 5 &&
        expected.every((v, idx) => state.inorder[idx] === v);
      return ok
        ? { passed: true, feedback: 'BST Inorder traversal yields exact sorted [20, 30, 40, 50, 70]!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Insert 50, 30, 70, 20, 40 to match the expected sorted Inorder output.', xpEarned: 0 };
    }
    case 'bst-intermediate-1': {
      if (state.caseStudy !== 'bst') break;
      const ok = state.duplicatesIgnored.length >= 1 && state.nodeCount >= 3;
      return ok
        ? { passed: true, feedback: `Duplicate guardrail triggered: ignored [${state.duplicatesIgnored.join(', ')}].`, xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Include at least one duplicate integer (e.g. 50, 30, 70, 30).', xpEarned: 0 };
    }
    case 'bst-boss-1': {
      if (state.caseStudy !== 'bst') break;
      const ok = state.nodeCount === 7 && state.maxDepth <= 3;
      return ok
        ? { passed: true, feedback: 'Balanced 7-node BST built within depth 3!', xpEarned: spec.xpReward }
        : { passed: false, feedback: 'Insert 7 unique integers arranged so tree depth stays <= 3 (try 50, 30, 70, 20, 40, 60, 80).', xpEarned: 0 };
    }

    case 'hanoi-beginner-1':
    case 'hanoi-intermediate-1':
    case 'hanoi-boss-1': {
      if (state.caseStudy !== 'hanoi') break;
      const targetDisks =
        challengeId === 'hanoi-beginner-1' ? 3 : challengeId === 'hanoi-intermediate-1' ? 4 : 5;
      const optimal = 2 ** targetDisks - 1;
      const solvedOnC =
        state.rods.A.length === 0 &&
        state.rods.B.length === 0 &&
        state.rods.C.length === targetDisks;
      if (state.diskCount !== targetDisks) {
        return {
          passed: false,
          feedback: `Switch the board to ${targetDisks} disks for this challenge.`,
          xpEarned: 0,
        };
      }
      if (!solvedOnC) {
        return {
          passed: false,
          feedback: `Move all ${targetDisks} disks onto Peg C to complete the puzzle.`,
          xpEarned: 0,
        };
      }
      if (state.movesUsed !== optimal) {
        return {
          passed: false,
          feedback: `Solved in ${state.movesUsed} moves, but this challenge requires the exact optimal ${optimal} moves.`,
          xpEarned: 0,
        };
      }
      return {
        passed: true,
        feedback: `Optimal ${optimal}-move solution achieved!`,
        xpEarned: spec.xpReward,
      };
    }
  }

  return { passed: false, feedback: 'Challenge conditions not yet met.', xpEarned: 0 };
}