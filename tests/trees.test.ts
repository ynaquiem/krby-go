import { describe, expect, it } from 'vitest';
import { BinaryTreeBuilder } from '@/core/dsa/binaryTree';
import { BinarySearchTreeBuilder } from '@/core/dsa/binarySearchTree';
import {
  ALGORITHM_THEORY,
  BINARY_TREE_PRESETS,
  BST_PRESETS,
  CASE_STUDY_TYPES,
  COMPLEXITY_LEGEND,
  MAX_RAW_INPUT_LENGTH,
} from '@/core/dsa/presetsAndTheory';

// Inserts '*' where multiplication is implied.
describe('TC-TREES: BinaryTreeBuilder.tokenize (implicit multiplication)', () => {
  it.each([
    ['AB', ['A', '*', 'B']],
    ['5A', ['5', '*', 'A']],
    ['A(B)', ['A', '*', '(', 'B', ')']],
    ['(A)(B)', ['(', 'A', ')', '*', '(', 'B', ')']],
    ['2(x+1)', ['2', '*', '(', 'x', '+', '1', ')']],
    ['(A+B)C', ['(', 'A', '+', 'B', ')', '*', 'C']],
  ])('inserts implicit * for %s', (expr, expected) => {
    expect(BinaryTreeBuilder.tokenize(expr)).toEqual(expected);
  });

  it('groups consecutive digits into one number token', () => {
    expect(BinaryTreeBuilder.tokenize('12+345')).toEqual(['12', '+', '345']);
  });

  it('ignores whitespace (so "A B" is implicit multiplication)', () => {
    expect(BinaryTreeBuilder.tokenize(' A  B ')).toEqual(['A', '*', 'B']);
  });

  it('does not insert * next to operators', () => {
    expect(BinaryTreeBuilder.tokenize('A+B')).toEqual(['A', '+', 'B']);
  });

  it('throws on an unexpected character with its 1-based position', () => {
    expect(() => BinaryTreeBuilder.tokenize('A$B')).toThrow(/Unexpected character '\$' at position 2/);
  });

  it('preprocessExpression rejoins the tokens', () => {
    expect(BinaryTreeBuilder.preprocessExpression('2(x+1)')).toBe('2*(x+1)');
  });
});

// ^ is right-associative; everything else is left-associative.
describe('TC-TREES: BinaryTreeBuilder.infixToPostfix', () => {
  it('respects operator precedence', () => {
    expect(BinaryTreeBuilder.infixToPostfix('A+B*C')).toEqual(['A', 'B', 'C', '*', '+']);
  });

  it('respects parentheses', () => {
    expect(BinaryTreeBuilder.infixToPostfix('(A+B)*C')).toEqual(['A', 'B', '+', 'C', '*']);
  });

  it('treats ^ as right-associative', () => {
    expect(BinaryTreeBuilder.infixToPostfix('A^B^C')).toEqual(['A', 'B', 'C', '^', '^']);
  });

  it('treats - as left-associative', () => {
    expect(BinaryTreeBuilder.infixToPostfix('A-B-C')).toEqual(['A', 'B', '-', 'C', '-']);
  });

  it('handles implicit multiplication in the postfix output', () => {
    expect(BinaryTreeBuilder.infixToPostfix('AB+C')).toEqual(['A', 'B', '*', 'C', '+']);
  });

  it('throws on an extra closing parenthesis', () => {
    expect(() => BinaryTreeBuilder.infixToPostfix('A+B)')).toThrow(/extra "\)"/);
  });

  it('throws on a missing closing parenthesis', () => {
    expect(() => BinaryTreeBuilder.infixToPostfix('(A+B')).toThrow(/missing "\)"/);
  });
});

describe('TC-TREES: BinaryTreeBuilder.buildFromExpression (AST)', () => {
  it('returns null for an empty expression', () => {
    expect(BinaryTreeBuilder.buildFromExpression('')).toBeNull();
    expect(BinaryTreeBuilder.buildFromExpression('   ')).toBeNull();
  });

  it('builds the correct AST shape for A+B*C', () => {
    const root = BinaryTreeBuilder.buildFromExpression('A+B*C')!;
    expect(root.value).toBe('+');
    expect(root.left!.value).toBe('A');
    expect(root.right!.value).toBe('*');
    expect(root.right!.left!.value).toBe('B');
    expect(root.right!.right!.value).toBe('C');
  });

  it('produces correct traversals', () => {
    const root = BinaryTreeBuilder.buildFromExpression('A+B*C');
    expect(BinaryTreeBuilder.getPreorder(root)).toEqual(['+', 'A', '*', 'B', 'C']);
    expect(BinaryTreeBuilder.getInorder(root)).toEqual(['A', '+', 'B', '*', 'C']);
    expect(BinaryTreeBuilder.getPostorder(root)).toEqual(['A', 'B', 'C', '*', '+']);
  });

  it('implicit multiplication yields a * root: AB', () => {
    const root = BinaryTreeBuilder.buildFromExpression('AB')!;
    expect(root.value).toBe('*');
    expect(root.left!.value).toBe('A');
    expect(root.right!.value).toBe('B');
  });

  it('implicit multiplication with numbers and parentheses: 2(x+1)', () => {
    const root = BinaryTreeBuilder.buildFromExpression('2(x+1)')!;
    expect(root.value).toBe('*');
    expect(root.left!.value).toBe('2');
    expect(root.right!.value).toBe('+');
  });

  it('rejects duplicate operands, including implicit ones', () => {
    expect(() => BinaryTreeBuilder.buildFromExpression('A+A')).toThrow(/duplicate/i);
    expect(() => BinaryTreeBuilder.buildFromExpression('AA')).toThrow(/duplicate/i);
    expect(() => BinaryTreeBuilder.buildFromExpression('2+2')).toThrow(/duplicate/i);
  });

  it('throws when an operator is missing an operand', () => {
    expect(() => BinaryTreeBuilder.buildFromExpression('A+')).toThrow(/missing an operand/);
  });

  it('propagates tokenizer and parenthesis errors', () => {
    expect(() => BinaryTreeBuilder.buildFromExpression('A#B')).toThrow(/Unexpected character/);
    expect(() => BinaryTreeBuilder.buildFromExpression('(A+B')).toThrow(/Mismatched/);
  });

  it('normalizes Unicode dashes (en-dash, em-dash, minus sign) in binary subtraction', () => {
    const root = BinaryTreeBuilder.buildFromExpression('A*B+C^D/E\u2013F^G\u2014H');
    expect(root?.value).toBe('-');
    expect(BinaryTreeBuilder.getInorder(root)).toEqual([
      'A', '*', 'B', '+', 'C', '^', 'D', '/', 'E', '-', 'F', '^', 'G', '-', 'H',
    ]);
  });

  it('normalizes Unicode minus signs for unary negation and parenthesized subtraction', () => {
    const root = BinaryTreeBuilder.buildFromExpression('\u2212X*(Y\u2013Z)+W');
    expect(root?.value).toBe('+');
    expect(BinaryTreeBuilder.getPostorder(root)).toEqual([
      'X', '-', 'Y', 'Z', '-', '*', 'W', '+',
    ]);
  });
});

// Expressions from the Task 15 spec.
describe('TC-TREES: algebraic expression ASTs (Task 15 spec)', () => {
  const post = (e: string) => BinaryTreeBuilder.getPostorder(BinaryTreeBuilder.buildFromExpression(e));
  const pre = (e: string) => BinaryTreeBuilder.getPreorder(BinaryTreeBuilder.buildFromExpression(e));
  const ino = (e: string) => BinaryTreeBuilder.getInorder(BinaryTreeBuilder.buildFromExpression(e));

  describe('A+B^C/D*E^F-G*H', () => {
    const expr = 'A+B^C/D*E^F-G*H';

    it('postfix honours ^ > (* /) > (+ -) with left associativity', () => {
      expect(BinaryTreeBuilder.infixToPostfix(expr)).toEqual(
        ['A', 'B', 'C', '^', 'D', '/', 'E', 'F', '^', '*', '+', 'G', 'H', '*', '-']
      );
    });

    it('has the expected AST shape', () => {
      const root = BinaryTreeBuilder.buildFromExpression(expr)!;
      expect(root.value).toBe('-');
      expect(root.right!.value).toBe('*'); // G*H
      const plus = root.left!;
      expect(plus.value).toBe('+');
      expect(plus.left!.value).toBe('A');
      const mul = plus.right!;
      expect(mul.value).toBe('*');
      expect(mul.left!.value).toBe('/'); // (B^C)/D
      expect(mul.left!.left!.value).toBe('^');
      expect(mul.right!.value).toBe('^'); // E^F
    });

    it('traversals', () => {
      expect(pre(expr)).toEqual(['-', '+', 'A', '*', '/', '^', 'B', 'C', 'D', '^', 'E', 'F', '*', 'G', 'H']);
      expect(ino(expr)).toEqual(['A', '+', 'B', '^', 'C', '/', 'D', '*', 'E', '^', 'F', '-', 'G', '*', 'H']);
      expect(post(expr)).toEqual(['A', 'B', 'C', '^', 'D', '/', 'E', 'F', '^', '*', '+', 'G', 'H', '*', '-']);
    });
  });

  describe('A+BC/DEF-GH (implicit multiplication)', () => {
    const expr = 'A+BC/DEF-GH';

    it('expands to A+B*C/D*E*F-G*H', () => {
      expect(BinaryTreeBuilder.preprocessExpression(expr)).toBe('A+B*C/D*E*F-G*H');
    });

    it('postfix is left-associative across * and /', () => {
      expect(BinaryTreeBuilder.infixToPostfix(expr)).toEqual(
        ['A', 'B', 'C', '*', 'D', '/', 'E', '*', 'F', '*', '+', 'G', 'H', '*', '-']
      );
    });

    it('has the expected AST shape', () => {
      const root = BinaryTreeBuilder.buildFromExpression(expr)!;
      expect(root.value).toBe('-');
      expect(root.right!.value).toBe('*');
      const chain = root.left!.right!; // ((((B*C)/D)*E)*F)
      expect(chain.value).toBe('*');
      expect(chain.right!.value).toBe('F');
      expect(chain.left!.value).toBe('*');
      expect(chain.left!.right!.value).toBe('E');
      expect(chain.left!.left!.value).toBe('/');
    });

    it('inorder reproduces the expanded expression', () => {
      expect(ino(expr).join('')).toBe('A+B*C/D*E*F-G*H');
    });
  });

  describe('textbook expressions', () => {
    it.each([
      ['(A+B)*(C-D)', ['A', 'B', '+', 'C', 'D', '-', '*']],
      ['A*(B+C)-D/E', ['A', 'B', 'C', '+', '*', 'D', 'E', '/', '-']],
      ['A+B*C', ['A', 'B', 'C', '*', '+']],
      ['A^B^C', ['A', 'B', 'C', '^', '^']],
    ])('postorder of %s', (expr, expected) => {
      expect(post(expr)).toEqual(expected);
    });

    it('the root of a parenthesised sum times a difference is *', () => {
      const root = BinaryTreeBuilder.buildFromExpression('(A+B)*(C-D)')!;
      expect(root.value).toBe('*');
      expect(root.left!.value).toBe('+');
      expect(root.right!.value).toBe('-');
    });
  });
});

describe('TC-TREES: BinaryTreeBuilder.buildBalancedFromInorder', () => {
  const inorder = ['D', 'B', 'E', 'A', 'F', 'C', 'G'];

  it('builds the 7-node challenge tree (root A)', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(inorder)!;
    expect(root.value).toBe('A');
    expect(BinaryTreeBuilder.getPreorder(root)).toEqual(['A', 'B', 'D', 'E', 'C', 'F', 'G']);
    expect(BinaryTreeBuilder.getInorder(root)).toEqual(inorder);
    expect(BinaryTreeBuilder.getPostorder(root)).toEqual(['D', 'E', 'B', 'F', 'G', 'C', 'A']);
  });

  it('postorder always ends with the root', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(inorder)!;
    expect(BinaryTreeBuilder.getPostorder(root).at(-1)).toBe(root.value);
  });

  it('builds a perfect 15-node tree', () => {
    const vals = 'ABCDEFGHIJKLMNO'.split('');
    const root = BinaryTreeBuilder.buildBalancedFromInorder(vals);
    expect(BinaryTreeBuilder.getInorder(root)).toHaveLength(15);
    expect(root!.value).toBe('H');
  });

  it('returns null for an empty array and a leaf for one element', () => {
    expect(BinaryTreeBuilder.buildBalancedFromInorder([])).toBeNull();
    const leaf = BinaryTreeBuilder.buildBalancedFromInorder(['Z'])!;
    expect(leaf.left).toBeNull();
    expect(leaf.right).toBeNull();
  });

  it('trims values', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder([' A ', ' B ', ' C '])!;
    expect(root.value).toBe('B');
  });

  it('rejects empty values', () => {
    expect(() => BinaryTreeBuilder.buildBalancedFromInorder(['A', ' ', 'B'])).toThrow(/Empty values/);
  });

  it('rejects duplicates', () => {
    expect(() => BinaryTreeBuilder.buildBalancedFromInorder(['A', 'B', 'A'])).toThrow(/duplicate value "A"/);
  });
});

describe('TC-TREES: BinaryTreeBuilder.toAsciiTree', () => {
  it('returns no lines for null', () => {
    expect(BinaryTreeBuilder.toAsciiTree(null)).toEqual([]);
  });

  it('renders a single node', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(['A']);
    expect(BinaryTreeBuilder.toAsciiTree(root)).toEqual(['└── A']);
  });

  it('renders right subtree above and left below the node', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder(['A', 'B', 'C']);
    expect(BinaryTreeBuilder.toAsciiTree(root)).toEqual(['│   ┌── C', '└── B', '    └── A']);
  });

  it('emits exactly one line per node', () => {
    const root = BinaryTreeBuilder.buildBalancedFromInorder('ABCDEFG'.split(''));
    expect(BinaryTreeBuilder.toAsciiTree(root)).toHaveLength(7);
  });
});

describe('TC-TREES: BinarySearchTreeBuilder', () => {
  const build = (vals: number[], allowDup = false) => {
    const t = new BinarySearchTreeBuilder();
    vals.forEach((v) => t.insert(v, allowDup));
    return t;
  };

  it('handles an empty tree', () => {
    const t = new BinarySearchTreeBuilder();
    expect(t.getInorder()).toEqual([]);
    expect(t.getPreorder()).toEqual([]);
    expect(t.getPostorder()).toEqual([]);
    expect(t.getBFS()).toEqual([]);
    expect(t.toAsciiTree()).toEqual([]);
  });

  it('first insert becomes the root', () => {
    expect(build([42]).root!.value).toBe(42);
  });

  it('inorder is sorted (challenge dataset 50,30,70,20,40)', () => {
    expect(build([50, 30, 70, 20, 40]).getInorder()).toEqual([20, 30, 40, 50, 70]);
  });

  it('produces the correct pre/post/BFS orders', () => {
    const t = build([50, 30, 70, 20, 40]);
    expect(t.getPreorder()).toEqual([50, 30, 20, 40, 70]);
    expect(t.getPostorder()).toEqual([20, 40, 30, 70, 50]);
    expect(t.getBFS()).toEqual([50, 30, 70, 20, 40]);
  });

  it('supports negative numbers and decimals', () => {
    expect(build([0, -5, 2.5, -10]).getInorder()).toEqual([-10, -5, 0, 2.5]);
  });

  it('rejects duplicate keys with an explicit error and leaves the tree unchanged', () => {
    const t = build([50, 30, 70]);
    expect(() => t.insert(30)).toThrow(/Rejected duplicate key 30/);
    expect(t.getInorder()).toEqual([30, 50, 70]);
  });

  it('rejects a duplicate of the root', () => {
    const t = build([50]);
    expect(() => t.insert(50)).toThrow(/duplicate/);
  });

  it('allowDuplicates routes equal keys to the right subtree', () => {
    const t = build([50, 30, 50], true);
    expect(t.getInorder()).toEqual([30, 50, 50]);
    expect(t.root!.right!.value).toBe(50);
  });

  it.each([NaN, Infinity, -Infinity])('rejects non-finite value %s', (bad) => {
    const t = new BinarySearchTreeBuilder();
    expect(() => t.insert(bad)).toThrow(/only finite numbers/);
    expect(t.root).toBeNull();
  });

  it('a sorted insert sequence degenerates into a right-leaning chain', () => {
    const t = build([1, 2, 3, 4]);
    expect(t.root!.left).toBeNull();
    expect(t.getPreorder()).toEqual([1, 2, 3, 4]);
  });

  it('balanced 7-node dataset has BFS in level order', () => {
    expect(build([50, 30, 70, 20, 40, 60, 80]).getBFS()).toEqual([50, 30, 70, 20, 40, 60, 80]);
  });

  it('renders ASCII for 2,1,3', () => {
    expect(build([2, 1, 3]).toAsciiTree()).toEqual(['│   ┌── 3', '└── 2', '    └── 1']);
  });
});

/* ---------- Test-plan coverage: presets validation (presetsAndTheory.ts) ---------- */

const heightOf = (n: { left: unknown; right: unknown } | null): number =>
  n ? 1 + Math.max(heightOf(n.left as never), heightOf(n.right as never)) : 0;
const splitRaw = (raw: string) => raw.split(',').map((v) => v.trim());
const operandsOf = (expr: string) => BinaryTreeBuilder.tokenize(expr).filter((t) => /^[A-Za-z0-9]/.test(t));

describe('TC-TREES: BINARY_TREE_PRESETS validation', () => {
  it('has unique IDs, correct tree type and non-empty text', () => {
    expect(new Set(BINARY_TREE_PRESETS.map((p) => p.id)).size).toBe(BINARY_TREE_PRESETS.length);
    for (const p of BINARY_TREE_PRESETS) {
      expect(p.treeType).toBe('BINARY_TREE');
      expect(p.title.trim()).not.toBe('');
      expect(p.description.trim()).not.toBe('');
    }
  });

  it.each(BINARY_TREE_PRESETS.map((p) => [p.id, p] as const))('%s: rawInput is saveable and values are unique', (_id, p) => {
    expect(p.rawInput.length).toBeGreaterThan(0);
    expect(p.rawInput.length).toBeLessThanOrEqual(MAX_RAW_INPUT_LENGTH);
    expect(new Set(p.values).size).toBe(p.values.length);
  });

  it.each(BINARY_TREE_PRESETS.filter((p) => p.inputMode === 'INORDER_ARRAY').map((p) => [p.id, p] as const))(
    '%s: rawInput matches values and builds a balanced tree',
    (_id, p) => {
      expect(splitRaw(p.rawInput)).toEqual([...p.values]);
      const root = BinaryTreeBuilder.buildBalancedFromInorder(splitRaw(p.rawInput));
      expect(BinaryTreeBuilder.getInorder(root)).toEqual([...p.values]);
      const minHeight = Math.ceil(Math.log2(p.values.length + 1));
      expect(heightOf(root)).toBe(minHeight);
    }
  );

  it.each(BINARY_TREE_PRESETS.filter((p) => p.inputMode === 'EXPRESSION').map((p) => [p.id, p] as const))(
    '%s: expression parses and operands match values in order of appearance',
    (_id, p) => {
      expect(() => BinaryTreeBuilder.buildFromExpression(p.rawInput)).not.toThrow();
      expect(operandsOf(p.rawInput)).toEqual([...p.values]);
    }
  );

  it('has at least one preset of each input mode', () => {
    const modes = new Set(BINARY_TREE_PRESETS.map((p) => p.inputMode));
    expect(modes).toEqual(new Set(['INORDER_ARRAY', 'EXPRESSION']));
  });

  describe('descriptions agree with the builder', () => {
    const byId = (id: string) => BINARY_TREE_PRESETS.find((p) => p.id === id)!;
    const build = (id: string) => BinaryTreeBuilder.buildBalancedFromInorder(splitRaw(byId(id).rawInput))!;

    it('bt-balanced-7-perfect: D root, B and F children, leaves A C E G, height 3', () => {
      const root = build('bt-balanced-7-perfect');
      expect(root.value).toBe('D');
      expect([root.left!.value, root.right!.value]).toEqual(['B', 'F']);
      const leaves = [root.left!.left, root.left!.right, root.right!.left, root.right!.right].map((n) => n!.value);
      expect(leaves).toEqual(['A', 'C', 'E', 'G']);
      expect(heightOf(root)).toBe(3);
    });

    it('bt-balanced-6-even: D root, 3 nodes on the left, 2 on the right', () => {
      const root = build('bt-balanced-6-even');
      expect(root.value).toBe('D');
      expect(BinaryTreeBuilder.getInorder(root.left)).toHaveLength(3);
      expect(BinaryTreeBuilder.getInorder(root.right)).toHaveLength(2);
    });

    it('bt-balanced-5-numbers: 30 root, 20 and 50 children, 10 and 40 below', () => {
      const root = build('bt-balanced-5-numbers');
      expect(root.value).toBe('30');
      expect([root.left!.value, root.right!.value]).toEqual(['20', '50']);
      expect(root.left!.left!.value).toBe('10');
      expect(root.right!.left!.value).toBe('40');
    });

    it('bt-expr-power-precedence parses as (A + (((B^C) / D) * (E^F))) - (G * H)', () => {
      const root = BinaryTreeBuilder.buildFromExpression(byId('bt-expr-power-precedence').rawInput)!;
      expect(BinaryTreeBuilder.getPostorder(root)).toEqual(
        ['A', 'B', 'C', '^', 'D', '/', 'E', 'F', '^', '*', '+', 'G', 'H', '*', '-']
      );
    });

    it('bt-expr-implicit-multiplication expands to A+B*C/D*E*F-G*H', () => {
      const raw = byId('bt-expr-implicit-multiplication').rawInput;
      expect(BinaryTreeBuilder.preprocessExpression(raw)).toBe('A+B*C/D*E*F-G*H');
      const root = BinaryTreeBuilder.buildFromExpression(raw)!;
      expect(BinaryTreeBuilder.getPostorder(root)).toEqual(
        ['A', 'B', 'C', '*', 'D', '/', 'E', '*', 'F', '*', '+', 'G', 'H', '*', '-']
      );
    });

    it('bt-expr-parentheses parses as ((A+B)*(C-D))/E', () => {
      const root = BinaryTreeBuilder.buildFromExpression(byId('bt-expr-parentheses').rawInput)!;
      expect(root.value).toBe('/');
      expect(root.right!.value).toBe('E');
      expect(root.left!.value).toBe('*');
      expect(BinaryTreeBuilder.getPostorder(root)).toEqual(['A', 'B', '+', 'C', 'D', '-', '*', 'E', '/']);
    });
  });
});

describe('TC-TREES: BST_PRESETS validation', () => {
  const buildBst = (values: readonly number[]) => {
    const t = new BinarySearchTreeBuilder();
    values.forEach((v) => t.insert(v));
    return t;
  };
  const byId = (id: string) => BST_PRESETS.find((p) => p.id === id)!;

  it('has unique IDs, correct tree type and non-empty text', () => {
    expect(new Set(BST_PRESETS.map((p) => p.id)).size).toBe(BST_PRESETS.length);
    for (const p of BST_PRESETS) {
      expect(p.treeType).toBe('BST');
      expect(p.title.trim()).not.toBe('');
      expect(p.description.trim()).not.toBe('');
    }
  });

  it.each(BST_PRESETS.map((p) => [p.id, p] as const))('%s: values are finite and unique, insert cleanly, rawInput matches', (_id, p) => {
    expect(p.values.every((v) => Number.isFinite(v))).toBe(true);
    expect(new Set(p.values).size).toBe(p.values.length);
    expect(p.rawInput.length).toBeLessThanOrEqual(MAX_RAW_INPUT_LENGTH);
    expect(splitRaw(p.rawInput).map(Number)).toEqual([...p.values]);
    expect(() => buildBst(p.values)).not.toThrow();
    expect(buildBst(p.values).getInorder()).toEqual([...p.values].sort((a, b) => a - b));
  });

  it('bst-balanced-7: perfect tree of height 3 with the stated inorder', () => {
    const t = buildBst(byId('bst-balanced-7').values);
    expect(heightOf(t.root)).toBe(3);
    expect(t.getInorder()).toEqual([20, 30, 40, 50, 60, 70, 80]);
  });

  it('bst-textbook-9: height 4 with the stated inorder', () => {
    const t = buildBst(byId('bst-textbook-9').values);
    expect(heightOf(t.root)).toBe(4);
    expect(t.getInorder()).toEqual([1, 3, 4, 6, 7, 8, 10, 13, 14]);
  });

  it('bst-ascending-skew: a right-only chain of height 5', () => {
    const t = buildBst(byId('bst-ascending-skew').values);
    expect(heightOf(t.root)).toBe(5);
    expect(t.getPreorder()).toEqual([10, 20, 30, 40, 50]);
    let n = t.root;
    while (n) {
      expect(n.left).toBeNull();
      n = n.right;
    }
  });

  it('bst-zigzag-skew: alternates right, left, right, left with height 5', () => {
    const t = buildBst(byId('bst-zigzag-skew').values);
    expect(heightOf(t.root)).toBe(5);
    expect(t.root!.right!.value).toBe(50);
    expect(t.root!.right!.left!.value).toBe(20);
    expect(t.root!.right!.left!.right!.value).toBe(40);
    expect(t.root!.right!.left!.right!.left!.value).toBe(30);
  });
});

describe('TC-TREES: presetsAndTheory constants and algorithm theory', () => {
  it('lists the five case study types and a 500-char raw input limit', () => {
    expect([...CASE_STUDY_TYPES].sort()).toEqual(['BINARY_TREE', 'BST', 'QUEUE_PARKING', 'STACK_PARKING', 'TOWERS_OF_HANOI']);
    expect(MAX_RAW_INPUT_LENGTH).toBe(500);
  });

  it('defines every complexity symbol used in the theory (n, k, h, w)', () => {
    for (const k of ['n', 'k', 'h', 'w']) expect(COMPLEXITY_LEGEND[k]?.trim()).toBeTruthy();
  });

  it('has theory for exactly the five case study types, keyed consistently', () => {
    expect(Object.keys(ALGORITHM_THEORY).sort()).toEqual([...CASE_STUDY_TYPES].sort());
    for (const [key, theory] of Object.entries(ALGORITHM_THEORY)) expect(theory.caseStudyType).toBe(key);
  });

  describe.each(Object.entries(ALGORITHM_THEORY))('%s theory', (_key, theory) => {
    it('has a name, an analogy and at least one operation and proof', () => {
      expect(theory.name.trim()).not.toBe('');
      expect(theory.analogy.trim()).not.toBe('');
      expect(theory.operations.length).toBeGreaterThan(0);
      expect(theory.proofs.length).toBeGreaterThan(0);
    });

    it('operations have unique IDs, pseudocode and Big-O complexities', () => {
      expect(new Set(theory.operations.map((o) => o.id)).size).toBe(theory.operations.length);
      for (const op of theory.operations) {
        expect(op.name.trim()).not.toBe('');
        expect(op.description.trim()).not.toBe('');
        expect(op.pseudocode.length).toBeGreaterThan(0);
        expect(op.timeComplexity).toMatch(/O\(/);
        expect(op.spaceComplexity).toMatch(/O\(/);
      }
    });

    it('proofs have a title, a claim and ordered steps', () => {
      for (const proof of theory.proofs) {
        expect(proof.title.trim()).not.toBe('');
        expect(proof.claim.trim()).not.toBe('');
        expect(proof.steps.length).toBeGreaterThan(0);
      }
    });
  });
});

describe('TC-TREES: exam expressions, prefix/postfix, and duplicate-tolerant builders', () => {
  it('evaluates professor infix examples accurately', () => {
    expect(
      BinaryTreeBuilder.getPostorder(
        BinaryTreeBuilder.buildFromExpression('A*(B^C+D/(E^F+G/H))-I')
      )
    ).toEqual(['A', 'B', 'C', '^', 'D', 'E', 'F', '^', 'G', 'H', '/', '+', '/', '+', '*', 'I', '-']);

    expect(
      BinaryTreeBuilder.getPostorder(
        BinaryTreeBuilder.buildFromExpression('A-B*C/D+E/F^G+H')
      )
    ).toEqual(['A', 'B', 'C', '*', 'D', '/', '-', 'E', 'F', 'G', '^', '/', '+', 'H', '+']);
  });

  it('builds identical trees from infix, prefix, and postfix notation', () => {
    const expectedPost = ['A', 'B', '^', 'C', '*', 'D', 'E', 'F', '^', '/', '+', 'G', '-'];
    expect(
      BinaryTreeBuilder.getPostorder(
        BinaryTreeBuilder.buildFromExpression('A ^ B * C + D / E ^ F - G')
      )
    ).toEqual(expectedPost);
    expect(
      BinaryTreeBuilder.getPostorder(
        BinaryTreeBuilder.buildFromExpression('- + * ^ A B C / D ^ E F G')
      )
    ).toEqual(expectedPost);
    expect(
      BinaryTreeBuilder.getPostorder(
        BinaryTreeBuilder.buildFromExpression('A B ^ C * D E F ^ / + G -')
      )
    ).toEqual(expectedPost);
  });

  it('allows repeated operands and = when allowDuplicates is enabled', () => {
    const infoRoot = BinaryTreeBuilder.buildFromExpression('I^N*(F/O^R)-M*A+(T/I+O)/N', {
      allowDuplicates: true,
    });
    expect(BinaryTreeBuilder.getPostorder(infoRoot).join('')).toBe('IN^FOR^/*MA*-TI/O+N/+');

    const techRoot = BinaryTreeBuilder.buildFromExpression('(T^E^C+H)/N=O*L^(O+G*Y)', {
      allowDuplicates: true,
    });
    expect(techRoot?.value).toBe('=');
    expect(BinaryTreeBuilder.getPostorder(techRoot).join('')).toBe('TEC^^H+N/OLOGY*+^*=');
  });

  it('buildBalancedFromInorderAllowDuplicates preserves repeated characters in inorder', () => {
    const chars = Array.from('DATASTRUCTURESANDALGORITHM');
    const root = BinaryTreeBuilder.buildBalancedFromInorderAllowDuplicates(chars);
    expect(BinaryTreeBuilder.getInorder(root).join('')).toBe('DATASTRUCTURESANDALGORITHM');
  });
});

describe('TC-TREES: Preorder/Postorder + Inorder tree reconstruction', () => {
  it('reconstructs Figure 1 (COMPUTER+SCIENCE) from Preorder + Inorder', () => {
    const pre = BinaryTreeBuilder.parseTraversalSequence('+MOCTUPERESICNEC');
    const ino = BinaryTreeBuilder.parseTraversalSequence('COMPUTER+SCIENCE');
    const root = BinaryTreeBuilder.buildFromPreorderAndInorder(pre, ino)!;

    expect(root.value).toBe('+');
    expect(root.left!.value).toBe('M');
    expect(root.right!.value).toBe('E');
    expect(BinaryTreeBuilder.getInorder(root).join('')).toBe('COMPUTER+SCIENCE');
    expect(BinaryTreeBuilder.getPreorder(root).join('')).toBe('+MOCTUPERESICNEC');
    expect(BinaryTreeBuilder.getPostorder(root).join('')).toBe('COPURETMCISCENE+');
  });

  it('reconstructs Figure 1 (COMPUTER+SCIENCE) from Postorder + Inorder', () => {
    const post = BinaryTreeBuilder.parseTraversalSequence('COPURETMCISCENE+');
    const ino = BinaryTreeBuilder.parseTraversalSequence('COMPUTER+SCIENCE');
    const root = BinaryTreeBuilder.buildFromPostorderAndInorder(post, ino)!;

    expect(root.value).toBe('+');
    expect(BinaryTreeBuilder.getInorder(root).join('')).toBe('COMPUTER+SCIENCE');
    expect(BinaryTreeBuilder.getPreorder(root).join('')).toBe('+MOCTUPERESICNEC');
    expect(BinaryTreeBuilder.getPostorder(root).join('')).toBe('COPURETMCISCENE+');
  });

  it('throws when traversal lengths mismatch or sequences are inconsistent', () => {
    expect(() =>
      BinaryTreeBuilder.buildFromPreorderAndInorder(['A', 'B'], ['A'])
    ).toThrow(/same length/);
    expect(() =>
      BinaryTreeBuilder.buildFromPreorderAndInorder(['A', 'B'], ['C', 'D'])
    ).toThrow(/valid binary tree/);
  });
});