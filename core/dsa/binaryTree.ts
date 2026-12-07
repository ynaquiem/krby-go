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
    if (op === '~') return 2.5; // unary minus: between * and ^
    return 0;
  }

  // Unicode look-alikes mapped to ASCII operators (written as escapes).
  private static readonly CHAR_MAP: Readonly<Record<string, string>> = {
    // minus and dashes
    '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2013': '-', '\u2014': '-',
    '\u2015': '-', '\u2212': '-', '\uFE63': '-', '\uFF0D': '-', '\u2796': '-',
    // plus
    '\uFF0B': '+', '\uFE62': '+', '\u2795': '+',
    // multiply
    '\u00D7': '*', '\u2217': '*', '\u22C5': '*', '\u00B7': '*', '\u2219': '*',
    '\u2715': '*', '\u2716': '*', '\uFF0A': '*',
    // divide
    '\u00F7': '/', '\u2215': '/', '\u2044': '/', '\uFF0F': '/', '\u2797': '/',
    // exponent
    '\uFF3E': '^', '\u02C6': '^', '\u2038': '^',
    // parentheses
    '\uFF08': '(', '\uFF09': ')',
  };

  // Drops whitespace and zero-width characters, maps look-alikes and fullwidth
  // letters/digits to ASCII, and keeps each original character and position for errors.
  // Superscripts (like the squared sign) are left alone on purpose.
  private static normalizeChars(expr: string): { c: string; orig: string; pos: number }[] {
    const out: { c: string; orig: string; pos: number }[] = [];
    let pos = 0;
    for (const orig of expr) {
      pos++;
      if (/[\s\u200B-\u200D\u2060\uFEFF\u00AD]/.test(orig)) continue;
      let c = this.CHAR_MAP[orig] ?? orig;
      const code = c.charCodeAt(0);
      if (c.length === 1 && code >= 0xff10 && code <= 0xff19) c = String.fromCharCode(code - 0xfee0); // fullwidth digits
      else if (c.length === 1 && ((code >= 0xff21 && code <= 0xff3a) || (code >= 0xff41 && code <= 0xff5a))) {
        c = String.fromCharCode(code - 0xfee0); // fullwidth letters
      }
      out.push({ c, orig, pos });
    }
    return out;
  }

  // Splits the expression into tokens and inserts '*' for implicit multiplication (AB, 5A, 2(x+1)).
  static tokenize(expr: string): string[] {
    const chars = this.normalizeChars(expr);
    const raw: string[] = [];
    let i = 0;
    while (i < chars.length) {
      const c = chars[i].c;
      if (/[0-9]/.test(c)) {
        let j = i;
        let num = '';
        while (j < chars.length && /[0-9]/.test(chars[j].c)) {
          num += chars[j].c;
          j++;
        }
        raw.push(num);
        i = j;
      } else if (/[A-Za-z]/.test(c) || '+-*/^()'.includes(c)) {
        raw.push(c);
        i++;
      } else {
        throw new Error(`Unexpected character '${chars[i].orig}' at position ${chars[i].pos}.`);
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
        // Unary minus (at the start, after "(", or after an operator). '~' is its postfix token.
        operators.push('~');
      } else {
        while (operators.length > 0 && operators[operators.length - 1] !== '(') {
          const top = this.getPrecedence(operators[operators.length - 1]);
          const cur = this.getPrecedence(token);
          // '^' is right-associative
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
        // Unary minus node: one child, on the right.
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

  // Throws if a value appears more than once.
  static assertNoDuplicates(values: string[]): void {
    const seen = new Set<string>();
    for (const v of values) {
      if (seen.has(v)) {
        throw new Error(`Rejected duplicate value "${v}": every node in this tree must be unique.`);
      }
      seen.add(v);
    }
  }

  // Builds a balanced tree from an inorder array. Rejects duplicates and empty values.
  static buildBalancedFromInorder(arr: string[]): BinaryTreeNode | null {
    const cleaned = arr.map((v) => v.trim());
    if (cleaned.some((v) => v === '')) throw new Error('Empty values are not allowed.');
    this.assertNoDuplicates(cleaned);
    return this.buildBalancedRecursive(cleaned, 0, cleaned.length - 1);
  }

  // The upper middle element becomes the root.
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