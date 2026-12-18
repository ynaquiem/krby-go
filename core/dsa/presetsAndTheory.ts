// Case study types (string values match the Prisma CaseStudyType enum exactly)
export type CaseStudyType =
  | 'STACK_PARKING'
  | 'QUEUE_PARKING'
  | 'BINARY_TREE'
  | 'BST'
  | 'TOWERS_OF_HANOI';

export const CASE_STUDY_TYPES: readonly CaseStudyType[] = [
  'STACK_PARKING',
  'QUEUE_PARKING',
  'BINARY_TREE',
  'BST',
  'TOWERS_OF_HANOI',
];

export type TreeCaseStudyType = Extract<CaseStudyType, 'BINARY_TREE' | 'BST'>;

/** SavedTree.rawInput is @db.VarChar(500). */
export const MAX_RAW_INPUT_LENGTH = 500;

// Tree presets

/*
 * INORDER_ARRAY: rawInput is a comma-separated inorder list for the balanced builder.
 * EXPRESSION:    rawInput is an algebraic expression for the expression-tree builder.
 *                `values` then lists the operands in order of appearance.
 */
export type BinaryTreeInputMode = 'INORDER_ARRAY' | 'EXPRESSION' | 'TRAVERSAL_PAIR';

export interface BinaryTreePreset {
  id: string;
  title: string;
  treeType: 'BINARY_TREE';
  description: string;
  inputMode: BinaryTreeInputMode;
  /** Unique values only (duplicates are rejected by the builder). */
  values: readonly string[];
  /** Ready to save through POST /api/trees. Length <= 500. */
  rawInput: string;
}

export interface BSTPreset {
  id: string;
  title: string;
  treeType: 'BST';
  description: string;
  /** Unique keys only (duplicates are rejected by insert). In insertion order. */
  values: readonly number[];
  /** Comma-separated keys in insertion order. Length <= 500. */
  rawInput: string;
}

export type TreePreset = BinaryTreePreset | BSTPreset;

export const BINARY_TREE_PRESETS: readonly BinaryTreePreset[] = [
  {
    id: 'bt-balanced-7-perfect',
    title: 'Perfect Tree of 7 Letters',
    treeType: 'BINARY_TREE',
    description:
      'Seven sorted letters form a perfect tree of height 3. D becomes the root, B and F are its children, and A, C, E, G are the leaves.',
    inputMode: 'INORDER_ARRAY',
    values: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
    rawInput: 'A, B, C, D, E, F, G',
  },
  {
    id: 'bt-balanced-6-even',
    title: 'Balanced Tree with an Even Count',
    treeType: 'BINARY_TREE',
    description:
      'With 6 values the upper middle element (D) becomes the root, so the left side holds 3 nodes and the right side holds 2. The tree is still height balanced.',
    inputMode: 'INORDER_ARRAY',
    values: ['A', 'B', 'C', 'D', 'E', 'F'],
    rawInput: 'A, B, C, D, E, F',
  },
  {
    id: 'bt-balanced-5-numbers',
    title: 'Balanced Tree of Multi-Digit Values',
    treeType: 'BINARY_TREE',
    description:
      'Node values can be longer than one character. 30 becomes the root, with 20 and 50 as its children and 10 and 40 below them.',
    inputMode: 'INORDER_ARRAY',
    values: ['10', '20', '30', '40', '50'],
    rawInput: '10, 20, 30, 40, 50',
  },
  {
    id: 'bt-expr-power-precedence',
    title: 'Exponents, Division and Multiplication',
    treeType: 'BINARY_TREE',
    description:
      'Shows precedence and associativity. ^ binds tighter than * and /, which evaluate left to right, and + and - sit at the top. Parsed as (((A^B) * C) + (D / (E^F))) - G.',
    inputMode: 'EXPRESSION',
    values: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    rawInput: '(A+B^C/D*E^F-G*H)',
  },
  {
    id: 'bt-expr-implicit-multiplication',
    title: 'Implicit Multiplication Expansion',
    treeType: 'BINARY_TREE',
    description:
      'Letters written side by side multiply, so A+BC/DEF-GH expands to A+B*C/D*E*F-G*H. Since / and * share a level and run left to right, BC/DEF means (((B*C)/D)*E)*F.',
    inputMode: 'EXPRESSION',
    values: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    rawInput: 'A+BC/DEF-GH',
  },
  {
    id: 'bt-expr-parentheses',
    title: 'Parentheses Override Precedence',
    treeType: 'BINARY_TREE',
    description:
      'Parentheses force A+B and C-D to be evaluated first. A closing parenthesis followed by an opening one means multiplication, so the input is ((A+B)*(C-D))/E.',
    inputMode: 'EXPRESSION',
    values: ['A', 'B', 'C', 'D', 'E'],
    rawInput: '(A+B)(C-D)/E',
  },
];

export const BST_PRESETS: readonly BSTPreset[] = [
  {
    id: 'bst-balanced-7',
    title: 'Perfectly Balanced BST',
    treeType: 'BST',
    description:
      'Inserting the middle key first keeps the tree perfect. Height is 3, so every search takes at most 3 comparisons. Inorder output is 20, 30, 40, 50, 60, 70, 80.',
    values: [50, 30, 70, 20, 40, 60, 80],
    rawInput: '50, 30, 70, 20, 40, 60, 80',
  },
  {
    id: 'bst-textbook-9',
    title: 'Textbook Mixed Shape',
    treeType: 'BST',
    description:
      'A typical unbalanced BST with 9 keys and height 4. Inorder output is 1, 3, 4, 6, 7, 8, 10, 13, 14.',
    values: [8, 3, 10, 1, 6, 14, 4, 7, 13],
    rawInput: '8, 3, 10, 1, 6, 14, 4, 7, 13',
  },
  {
    id: 'bst-ascending-skew',
    title: 'Worst Case: Ascending Insertions',
    treeType: 'BST',
    description:
      'Keys arrive already sorted, so every key becomes the right child of the previous one. The tree is a chain of height 5 and behaves like a linked list.',
    values: [10, 20, 30, 40, 50],
    rawInput: '10, 20, 30, 40, 50',
  },
  {
    id: 'bst-zigzag-skew',
    title: 'Worst Case: Zigzag Chain',
    treeType: 'BST',
    description:
      'Keys alternate between the smallest and largest remaining value, so the tree zigzags right, left, right, left. Height is 5 even though the keys are not sorted.',
    values: [10, 50, 20, 40, 30],
    rawInput: '10, 50, 20, 40, 30',
  },
];

// Algorithm theory metadata

export interface OperationTheory {
  id: string;
  name: string;
  description: string;
  /** One string per line so the UI can highlight a line at a time. */
  pseudocode: readonly string[];
  timeComplexity: string;
  spaceComplexity: string;
  /** Optional clarification, for example when the implementation differs from the ideal bound. */
  note?: string;
}

export interface MathProof {
  title: string;
  claim: string;
  /** Ordered steps. Each string is one step. */
  steps: readonly string[];
}

export interface AlgorithmTheory {
  caseStudyType: CaseStudyType;
  name: string;
  analogy: string;
  operations: readonly OperationTheory[];
  proofs: readonly MathProof[];
}

export const COMPLEXITY_LEGEND: Readonly<Record<string, string>> = {
  n: 'Number of items (cars, nodes, keys, disks, or characters, depending on the case study).',
  k: 'Number of cars that must move out of the way.',
  h: 'Height of the tree (nodes on the longest root to leaf path). About log n when balanced, n in the worst case.',
  w: 'Width of the tree (largest number of nodes on any single level).',
};

const PREORDER_OP: OperationTheory = {
  id: 'preorder',
  name: 'Preorder Traversal (Root, Left, Right)',
  description: 'Visits a node before its children. Useful for copying a tree or writing prefix notation.',
  pseudocode: [
    'visit(node):',
    '  if node is null: return',
    '  output node.value',
    '  visit(node.left)',
    '  visit(node.right)',
  ],
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(h)',
  note: 'Space is the recursion stack. It is O(log n) for a balanced tree and O(n) for a chain.',
};

const INORDER_OP: OperationTheory = {
  id: 'inorder',
  name: 'Inorder Traversal (Left, Root, Right)',
  description: 'Visits the left subtree, then the node, then the right subtree.',
  pseudocode: [
    'visit(node):',
    '  if node is null: return',
    '  visit(node.left)',
    '  output node.value',
    '  visit(node.right)',
  ],
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(h)',
  note: 'Space is the recursion stack. It is O(log n) for a balanced tree and O(n) for a chain.',
};

const POSTORDER_OP: OperationTheory = {
  id: 'postorder',
  name: 'Postorder Traversal (Left, Right, Root)',
  description: 'Visits both subtrees before the node. Gives postfix notation for expression trees.',
  pseudocode: [
    'visit(node):',
    '  if node is null: return',
    '  visit(node.left)',
    '  visit(node.right)',
    '  output node.value',
  ],
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(h)',
  note: 'Space is the recursion stack. It is O(log n) for a balanced tree and O(n) for a chain.',
};

const BFS_OP: OperationTheory = {
  id: 'bfs',
  name: 'Breadth-First (Level Order) Traversal',
  description: 'Visits nodes level by level from the root, left to right, using a queue.',
  pseudocode: [
    'if root is null: return empty list',
    'queue = [root]',
    'i = 0',
    'while i < queue.length:',
    '  node = queue[i]',
    '  i = i + 1',
    '  output node.value',
    '  if node.left exists: append node.left to queue',
    '  if node.right exists: append node.right to queue',
  ],
  timeComplexity: 'O(n)',
  spaceComplexity: 'O(w)',
  note: 'The queue holds at most about one level of the tree at a time, where w is the widest level.',
};

export const ALGORITHM_THEORY: Readonly<Record<CaseStudyType, AlgorithmTheory>> = {
  STACK_PARKING: {
    caseStudyType: 'STACK_PARKING',
    name: 'Parking Garage (Stack, LIFO)',
    analogy:
      'Picture a narrow one-lane garage with a single door. The last car to park sits nearest the door, so it must leave first. To free a car deep inside, the cars blocking it step out to the street, the target drives away, and the blockers drive back in the same order they were parked.',
    operations: [
      {
        id: 'arrive',
        name: 'arrive(vehicleId)',
        description: 'Parks a car at the top of the stack, unless it is a duplicate or the garage is full (capacity 10).',
        pseudocode: [
          'if vehicleId is already in stack: reject',
          'if stack.length >= 10: reject',
          'push vehicleId onto the top of stack',
          'record ARRIVE snapshot',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        note: 'The push itself is O(1). The duplicate check scans the stack, and n is at most 10.',
      },
      {
        id: 'depart',
        name: 'depart(vehicleId)',
        description: 'Removes a specific car. Every car above it temporarily exits, then re-enters in the original order.',
        pseudocode: [
          'if vehicleId is not in stack: reject',
          'tempBuffer = empty stack',
          'while stack is not empty:',
          '  car = pop stack',
          '  if car == vehicleId: break',
          '  push car onto tempBuffer   (TEMP_EXIT)',
          'record DEPART for vehicleId',
          'while tempBuffer is not empty:',
          '  push (pop tempBuffer) onto stack   (RE_ENTER)',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        note: 'Exactly k cars sit above the target, so there are k exits and k re-entries. The temporary buffer holds up to k cars.',
      },
    ],
    proofs: [
      {
        title: 'Departing a car restores the order of every other car',
        claim:
          'If k cars are above the target, depart makes k temporary exits and k re-entries (2k + 1 movements in total) and leaves all other cars in their original order.',
        steps: [
          'Number the cars c0 (bottom) to c(n-1) (top). Let the target be at index i. The cars above it are c(i+1) to c(n-1), so k = n - 1 - i.',
          'Popping k times removes c(n-1) first and c(i+1) last. The temporary buffer therefore receives them in reverse order.',
          'The next pop is the target itself, which departs. That is 1 movement.',
          'The buffer is also a stack, so popping from it returns c(i+1) first and c(n-1) last. This is a second reversal.',
          'Pushing them back in that order places c(i+1) lowest and c(n-1) on top, exactly as before. Two reversals cancel out.',
          'Total movements: k exits + 1 departure + k re-entries = 2k + 1. The worst case is a target at the bottom (k = n - 1), giving 2n - 1 movements, which is O(n).',
        ],
      },
    ],
  },

  QUEUE_PARKING: {
    caseStudyType: 'QUEUE_PARKING',
    name: 'Drive-Thru Lane (Queue, FIFO)',
    analogy:
      'Think of a drive-thru lane. The first car in line is served first and new cars join at the back. If a car in the middle wants to leave, the cars ahead of it must circle out of the lane and rejoin at the back, since nobody can reverse past them.',
    operations: [
      {
        id: 'enqueue',
        name: 'enqueue(vehicleId)',
        description: 'A car joins the back of the lane, unless it is a duplicate or the lane is full (capacity 10).',
        pseudocode: [
          'if vehicleId is already in queue: reject',
          'if queue.length >= 10: reject',
          'append vehicleId to the back of queue',
          'record ARRIVE snapshot',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(1)',
        note: 'Appending is O(1). The duplicate check scans the queue, and n is at most 10.',
      },
      {
        id: 'dequeueFront',
        name: 'dequeueFront()',
        description: 'Serves the car at the front of the lane.',
        pseudocode: [
          'if queue is empty: reject',
          'served = remove the front of queue',
          'record DEPART snapshot for served',
        ],
        timeComplexity: 'O(1)',
        spaceComplexity: 'O(1)',
        note: 'This is the cost of a true queue. JavaScript Array.shift() may move the remaining items, but with at most 10 cars the effect is negligible.',
      },
      {
        id: 'departSpecific',
        name: 'departSpecific(vehicleId)',
        description: 'Removes a car from the middle of the lane. Cars ahead of it rotate out and rejoin at the back.',
        pseudocode: [
          'if vehicleId is not in queue: reject',
          'if vehicleId is at the back: remove it and finish',
          'rotated = empty list',
          'while queue is not empty:',
          '  current = remove the front of queue',
          '  if current == vehicleId: record DEPART, break',
          '  append current to rotated   (TEMP_EXIT)',
          'for each car in rotated, in order:',
          '  append car to the back of queue   (RE_ENTER)',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        note: 'If the target is at index i, then i cars rotate. The rotated list holds up to n - 2 cars.',
      },
    ],
    proofs: [
      {
        title: 'Rotation keeps the relative order inside each group',
        claim:
          'If the target is at index i (not at the back), departSpecific makes i temporary exits and i re-entries, and the final queue is the cars behind the target followed by the cars that were ahead of it, each group in its original order.',
        steps: [
          'Number the cars q0 (front) to q(n-1) (back). Let the target be at index i, with i < n - 1.',
          'Removing from the front i times returns q0, q1, ..., q(i-1) in that order, because a queue returns items in the order they went in. The rotated list is [q0, ..., q(i-1)].',
          'The next front car is the target, which departs. The queue now holds q(i+1), ..., q(n-1).',
          'Appending the rotated list in order produces q(i+1), ..., q(n-1), q0, ..., q(i-1).',
          'Within each group the original order is unchanged. Only the two groups swap places.',
          'Total movements: i exits + 1 departure + i re-entries = 2i + 1, which is O(n). When the target is at the back, no rotation is needed and the cost is 1.',
        ],
      },
    ],
  },

  BINARY_TREE: {
    caseStudyType: 'BINARY_TREE',
    name: 'Binary Tree (Balanced Builder and Expression Tree)',
    analogy:
      'An expression tree is like an org chart for a calculation. The boss at the top (the root) is the last operation to be performed, and the workers at the bottom (the leaves) are the raw values. A balanced tree is like a tournament bracket where every branch has nearly the same number of players.',
    operations: [
      {
        id: 'buildBalancedFromInorder',
        name: 'buildBalancedFromInorder(values)',
        description: 'Builds a height-balanced tree by always choosing the middle value as the root of each range.',
        pseudocode: [
          'reject empty values',
          'reject duplicate values',
          'build(lo, hi):',
          '  if lo > hi: return null',
          '  mid = floor((lo + hi + 1) / 2)',
          '  node = new Node(values[mid])',
          '  node.left = build(lo, mid - 1)',
          '  node.right = build(mid + 1, hi)',
          '  return node',
          'return build(0, values.length - 1)',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        note: 'Every value becomes exactly one node. The version that copies subarrays with slice() does extra copying and runs in O(n log n).',
      },
      {
        id: 'tokenize',
        name: 'tokenize(expression)',
        description: 'Splits the text into tokens, groups digits into numbers, and inserts * for implicit multiplication.',
        pseudocode: [
          'remove whitespace',
          'scan left to right:',
          '  digits -> one number token',
          '  letter, operator or parenthesis -> one token',
          '  anything else -> throw error',
          'for each token t:',
          '  if previous ends an operand (letter, number, or ")")',
          '     and t starts an operand (letter, number, or "("):',
          '    insert "*" before t',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
      },
      {
        id: 'infixToPostfix',
        name: 'infixToPostfix(expression) (Shunting-Yard)',
        description: 'Converts infix tokens to postfix using an operator stack, respecting precedence and associativity.',
        pseudocode: [
          'for each token:',
          '  operand: append to output',
          '  "(": push onto operators',
          '  ")": pop operators to output until "(", then discard "("',
          '  operator o:',
          '    while top of operators is an operator with higher precedence than o,',
          '          or equal precedence and o is left-associative (not "^"):',
          '      pop it to output',
          '    push o onto operators',
          'pop all remaining operators to output (a leftover "(" is an error)',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
        note: 'Each token is pushed once and popped at most once. ^ has precedence 3 and is right-associative, * and / have 2, + and - have 1.',
      },
      {
        id: 'buildFromPostfix',
        name: 'buildFromPostfix(postfix)',
        description: 'Builds the expression tree from postfix tokens using a stack of subtrees.',
        pseudocode: [
          'reject duplicate operands',
          'for each token in postfix:',
          '  operand: push a new leaf node',
          '  operator: right = pop, left = pop',
          '            (error if either is missing)',
          '            push new node(operator, left, right)',
          'the stack must now hold exactly one tree: return it',
        ],
        timeComplexity: 'O(n)',
        spaceComplexity: 'O(n)',
      },
      PREORDER_OP,
      INORDER_OP,
      POSTORDER_OP,
    ],
    proofs: [
      {
        title: 'Height of the balanced tree is floor(log2 n) + 1',
        claim:
          'Building from n sorted values by picking the middle element gives a tree whose two sides differ in size by at most 1, and whose height is floor(log2 n) + 1.',
        steps: [
          'Take n values. The root uses 1 value. The left range gets floor(n / 2) values and the right range gets n - 1 - floor(n / 2) values.',
          'The right side is never larger than the left, and never smaller by more than 1. So the two subtree sizes differ by at most 1.',
          'The taller side is the left one, with floor(n / 2) values. Let H(n) be the height. Then H(0) = 0 and H(n) = 1 + H(floor(n / 2)).',
          'Repeatedly halving n (rounding down) reaches 0 after exactly as many steps as n has binary digits, which is floor(log2 n) + 1.',
          'Therefore H(n) = floor(log2 n) + 1. Check: n = 7 gives 3, n = 6 gives 3, n = 5 gives 3, n = 1 gives 1.',
          'A tree whose height grows like log n keeps all root-to-leaf paths short, which is why this construction is called balanced.',
        ],
      },
      {
        title: 'An expression tree with k operands has 2k - 1 nodes',
        claim:
          'A valid expression with k operands has exactly k - 1 binary operators, so its tree has k leaves, k - 1 operator nodes, and 2k - 1 nodes in total.',
        steps: [
          'Build the tree from postfix with a stack of subtrees. Let the stack size start at 0.',
          'Each operand pushes one tree, so the stack size goes up by 1. With k operands that adds k.',
          'Each binary operator pops two trees and pushes one, so the stack size goes down by 1. With m operators that subtracts m.',
          'A valid expression ends with exactly one tree on the stack, so k - m = 1, which gives m = k - 1.',
          'Total nodes = k + m = k + (k - 1) = 2k - 1.',
          'Example: A+BC/DEF-GH has 8 operands (A to H). Its operators are +, then the hidden * in BC, the /, the two hidden * in DEF, the -, and the hidden * in GH. That is 7 operators, and 8 - 1 = 7. The tree has 15 nodes.',
        ],
      },
      {
        title: 'Reading A+BC/DEF-GH step by step',
        claim:
          'Implicit multiplication has the same precedence as explicit * and /, which run left to right, so BC/DEF means (((B*C)/D)*E)*F and not (B*C)/(D*E*F).',
        steps: [
          'Insert the hidden operators: A+B*C/D*E*F-G*H.',
          '* and / share precedence level 2 and are left-associative. When a new operator of level 2 arrives, the earlier level 2 operator on the stack is applied first.',
          'So B*C is built first, then (B*C)/D, then ((B*C)/D)*E, then (((B*C)/D)*E)*F.',
          'Level 1 operators + and - have lower precedence, so they wait until all level 2 products are finished.',
          'Postfix result: A B C * D / E * F * + G H * -.',
          'To divide by the whole DEF, write parentheses explicitly: A+BC/(DEF)-GH.',
        ],
      },
    ],
  },

  BST: {
    caseStudyType: 'BST',
    name: 'Binary Search Tree',
    analogy:
      'A BST is the "higher or lower" guessing game turned into a tree. At each node you ask one question: is my key smaller (go left) or larger (go right)? Every answer throws away a whole branch, and no key is ever allowed to appear twice.',
    operations: [
      {
        id: 'insert',
        name: 'insert(key)',
        description: 'Walks down from the root and attaches the new key as a leaf. Rejects non-finite numbers and duplicates.',
        pseudocode: [
          'if key is not a finite number: reject',
          'if root is null: root = new Node(key), done',
          'curr = root',
          'loop:',
          '  if key == curr.value: reject (duplicate)',
          '  if key < curr.value:',
          '    if curr.left is null: curr.left = new Node(key), done',
          '    curr = curr.left',
          '  else:',
          '    if curr.right is null: curr.right = new Node(key), done',
          '    curr = curr.right',
        ],
        timeComplexity: 'O(h)',
        spaceComplexity: 'O(1)',
        note: 'h is about log n when the tree is balanced and n when it is a chain. The loop is iterative, so no recursion stack is used.',
      },
      PREORDER_OP,
      INORDER_OP,
      POSTORDER_OP,
      BFS_OP,
    ],
    proofs: [
      {
        title: 'Inorder traversal of a BST is always sorted',
        claim: 'Visiting a BST in inorder (left, root, right) outputs the keys in strictly ascending order.',
        steps: [
          'BST rule: for every node, all keys in its left subtree are smaller and all keys in its right subtree are larger. Duplicates are rejected, so the order is strict.',
          'Base case: an empty tree outputs nothing, and a single node outputs one key. Both are sorted.',
          'Inductive step: assume inorder is sorted for both subtrees of a node.',
          'Inorder outputs the left subtree first. By assumption those keys are sorted, and all are smaller than the node.',
          'Then it outputs the node itself, which is smaller than every key in the right subtree.',
          'Finally it outputs the right subtree, sorted by assumption. The concatenation is sorted, which completes the induction.',
        ],
      },
      {
        title: 'Why sorted input is the worst case',
        claim: 'Inserting n keys in ascending order builds a chain and costs n(n - 1) / 2 comparisons in total, which is O(n^2).',
        steps: [
          'Insert 1. It becomes the root. Insert 2. It is larger than 1, so it becomes the right child. Every later key is larger than all previous keys.',
          'So each new key goes right at every node and ends up as the right child of the previous key. The tree is a chain of height n.',
          'Inserting the j-th key compares it with all j - 1 existing keys.',
          'Total comparisons = 0 + 1 + 2 + ... + (n - 1) = n(n - 1) / 2.',
          'That grows like n^2, so a single insert is O(n) here. With a balanced shape the same insert is O(log n).',
          'This is why the preset order matters: 50, 30, 70, 20, 40, 60, 80 has height 3, but 10, 20, 30, 40, 50 has height 5.',
        ],
      },
    ],
  },

  TOWERS_OF_HANOI: {
    caseStudyType: 'TOWERS_OF_HANOI',
    name: 'Towers of Hanoi (Recursion and Call Stack)',
    analogy:
      'To move a stack of n plates, hand the top n - 1 plates to a helper and ask them to park those on the spare peg. Move the biggest plate yourself. Then ask the helper to move the n - 1 plates on top of it. Each helper does the same thing with a smaller stack, until a stack of 0 plates needs no work at all.',
    operations: [
      {
        id: 'solve',
        name: 'solve(n, source, aux, dest)',
        description: 'Recursively moves n disks from source to dest using aux as the spare peg.',
        pseudocode: [
          'function solve(n, source, aux, dest) {',
          '  if (n === 0) return;',
          '  solve(n - 1, source, dest, aux);',
          '  moveDisk(n, source, dest);',
          '  solve(n - 1, aux, source, dest);',
          '  return;',
          '}',
        ],
        timeComplexity: 'O(2^n)',
        spaceComplexity: 'O(n)',
        note: 'The solution makes 2^n - 1 moves. The call stack never holds more than n active frames, one per disk size.',
      },
      {
        id: 'moveDisk',
        name: 'moveDisk(from, to)',
        description: 'Moves the top disk of one peg onto another peg if the move is legal.',
        pseudocode: [
          'if from == to: reject',
          'if peg "from" is empty: reject',
          'disk = top of peg "from"',
          'if peg "to" is not empty and disk > top of peg "to": reject',
          'pop disk from "from", push disk onto "to"',
          'moveCount = moveCount + 1',
        ],
        timeComplexity: 'O(1)',
        spaceComplexity: 'O(1)',
      },
    ],
    proofs: [
      {
        title: 'The minimum number of moves is 2^n - 1',
        claim: 'Moving n disks from one peg to another needs at least 2^n - 1 moves, and the recursive algorithm uses exactly that many.',
        steps: [
          'Let T(n) be the fewest moves needed for n disks. For n = 1 you need exactly 1 move, and 2^1 - 1 = 1.',
          'The largest disk must move at least once. Before it moves, the n - 1 smaller disks must all be on the spare peg, which costs at least T(n - 1) moves.',
          'After the largest disk lands on the destination, the n - 1 smaller disks must be moved on top of it, which costs at least T(n - 1) more moves.',
          'So T(n) >= 2T(n - 1) + 1.',
          'The recursive algorithm does exactly this: solve(n - 1), one move, solve(n - 1). So T(n) = 2T(n - 1) + 1 holds with equality.',
          'Induction: assume T(n - 1) = 2^(n - 1) - 1. Then T(n) = 2(2^(n - 1) - 1) + 1 = 2^n - 2 + 1 = 2^n - 1.',
          'Examples: 3 disks need 7 moves, 5 disks need 31 moves, and 7 disks need 127 moves.',
        ],
      },
      {
        title: 'The call stack depth is n',
        claim: 'solve never has more than n frames waiting at the same time, so its space usage is O(n).',
        steps: [
          'Every call to solve(n, ...) makes its first recursive call with n - 1, and that call finishes before the second recursive call starts.',
          'Along any chain of nested calls the disk count drops by 1 each time: n, n - 1, ..., 1.',
          'The call with n = 0 returns immediately and does not hold a frame open for later work.',
          'So at most n frames (one per disk size) are active together, plus the trivial base case.',
          'The number of moves is exponential, but the stack depth is only linear. That is why time is O(2^n) and space is O(n).',
        ],
      },
    ],
  },
};