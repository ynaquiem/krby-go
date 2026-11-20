export class BinaryTreeNode {
  value: string;
  left: BinaryTreeNode | null;
  right: BinaryTreeNode | null;

  constructor(value: string) {
    this.value = value;
    this.left = null;
    this.right = null;
  }
}

export class BinaryTreeBuilder {
  private static getPrecedence(op: string): number {
    if (op === '^') return 3;
    if (op === '*' || op === '/') return 2;
    if (op === '+' || op === '-') return 1;
    if (op === '~') return 2.5; // unary minus: tighter than * and /, looser than ^
    return 0;
  }

  /*
   * Tokenizes and validates an expression, inserting explicit '*' tokens wherever
   * multiplication is implicit (AB, 5A, A(B), (A)(B), 2(x+1)). Digits group into numbers.
   */
  static tokenize(expr: string): string[] {
    const src = expr.replace(/\s+/g, '');
    const raw: string[] = [];
    let i = 0;
    while (i < src.length) {
      const c = src[i];
      if (/[0-9]/.test(c)) {
        let j = i;
        while (j < src.length && /[0-9]/.test(src[j])) j++;
        raw.push(src.slice(i, j));
        i = j;
      } else if (/[A-Za-z]/.test(c) || '+-*/^()'.includes(c)) {
        raw.push(c);
        i++;
      } else {
        throw new Error(`Unexpected character '${c}' at position ${i + 1}.`);
      }
    }
    const out: string[] = [];
    for (const t of raw) {
      const prev = out[out.length - 1];
      const prevEnds = prev !== undefined && (/^[A-Za-z0-9]/.test(prev) || prev === ')');
      const curStarts = /^[A-Za-z0-9]/.test(t) || t === '(';
      if (prevEnds && curStarts) out.push('*');
      out.push(t);
    }
    return out;
  }

  static preprocessExpression(expr: string): string {
    return this.tokenize(expr).join('');
  }

  static infixToPostfix(expression: string): string[] {
    const tokens = this.tokenize(expression);
    const output: string[] = [];
    const operators: string[] = [];

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const prev = i > 0 ? tokens[i - 1] : undefined;
      if (/^[A-Za-z0-9]/.test(token)) {
        output.push(token);
      } else if (token === '(') {
        operators.push(token);
      } else if (token === ')') {
        while (operators.length > 0 && operators[operators.length - 1] !== '(') {
          output.push(operators.pop()!);
        }
        if (operators.length === 0) throw new Error('Mismatched parentheses: extra ")".');
        operators.pop();
      } else if (
        token === '-' &&
        (prev === undefined || prev === '(' || '+-*/^'.includes(prev))
      ) {
        // Unary minus (start of input, after "(", or after another operator).
        // It is a prefix operator, so it is pushed without popping anything.
        // '~' is the internal postfix token for it.
        operators.push('~');
      } else {
        while (operators.length > 0 && operators[operators.length - 1] !== '(') {
          const top = this.getPrecedence(operators[operators.length - 1]);
          const cur = this.getPrecedence(token);
          // '^' is right-associative, everything else is left-associative
          if (top > cur || (top === cur && token !== '^')) output.push(operators.pop()!);
          else break;
        }
        operators.push(token);
      }
    }

    while (operators.length > 0) {
      const op = operators.pop()!;
      if (op === '(') throw new Error('Mismatched parentheses: missing ")".');
      output.push(op);
    }
    return output;
  }

  static buildFromExpression(expression: string): BinaryTreeNode | null {
    const postfix = this.infixToPostfix(expression);
    if (postfix.length === 0) return null;
    this.assertNoDuplicates(postfix.filter((t) => /^[A-Za-z0-9]/.test(t)));
    const stack: BinaryTreeNode[] = [];

    for (const token of postfix) {
      const node = new BinaryTreeNode(token === '~' ? '-' : token);
      if (/^[A-Za-z0-9]/.test(token)) {
        stack.push(node);
      } else if (token === '~') {
        // Unary minus node: one child, stored on the right so inorder reads "- x".
        const operand = stack.pop();
        if (!operand) throw new Error('Unary minus is missing an operand.');
        node.right = operand;
        stack.push(node);
      } else {
        const right = stack.pop();
        const left = stack.pop();
        if (!left || !right) throw new Error(`Operator '${token}' is missing an operand.`);
        node.left = left;
        node.right = right;
        stack.push(node);
      }
    }
    if (stack.length !== 1) throw new Error('Invalid expression.');
    return stack[0];
  }

  /*
   * Throws if any value appears more than once (e.g. ["A", "A"]).
   */
  static assertNoDuplicates(values: string[]): void {
    const seen = new Set<string>();
    for (const v of values) {
      if (seen.has(v)) {
        throw new Error(`Rejected duplicate value "${v}": every node in this tree must be unique.`);
      }
      seen.add(v);
    }
  }

  /*
   * Constructs a balanced binary tree from an Inorder array. Rejects duplicates and empty values.
   */
  static buildBalancedFromInorder(arr: string[]): BinaryTreeNode | null {
    const cleaned = arr.map((v) => v.trim());
    if (cleaned.some((v) => v === '')) throw new Error('Empty values are not allowed.');
    this.assertNoDuplicates(cleaned);
    return this.buildBalancedRecursive(cleaned, 0, cleaned.length - 1);
  }

  // Upper middle element becomes the root. Index bounds avoid copying subarrays, so this is O(n).
  private static buildBalancedRecursive(arr: string[], lo: number, hi: number): BinaryTreeNode | null {
    if (lo > hi) return null;
    const mid = Math.floor((lo + hi + 1) / 2);
    const node = new BinaryTreeNode(arr[mid]);
    node.left = this.buildBalancedRecursive(arr, lo, mid - 1);
    node.right = this.buildBalancedRecursive(arr, mid + 1, hi);
    return node;
  }

  static getPreorder(node: BinaryTreeNode | null, res: string[] = []): string[] {
    if (node) {
      res.push(node.value);
      this.getPreorder(node.left, res);
      this.getPreorder(node.right, res);
    }
    return res;
  }

  static getInorder(node: BinaryTreeNode | null, res: string[] = []): string[] {
    if (node) {
      this.getInorder(node.left, res);
      res.push(node.value);
      this.getInorder(node.right, res);
    }
    return res;
  }

  static getPostorder(node: BinaryTreeNode | null, res: string[] = []): string[] {
    if (node) {
      this.getPostorder(node.left, res);
      this.getPostorder(node.right, res);
      res.push(node.value);
    }
    return res;
  }

  static toAsciiTree(node: BinaryTreeNode | null, prefix = "", isLeft = true, lines: string[] = []): string[] {
    if (!node) return lines;
    if (node.right) this.toAsciiTree(node.right, prefix + (isLeft ? "│   " : "    "), false, lines);
    lines.push(prefix + (isLeft ? "└── " : "┌── ") + node.value);
    if (node.left) this.toAsciiTree(node.left, prefix + (isLeft ? "    " : "│   "), true, lines);
    return lines;
  }
}