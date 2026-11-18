export class BSTNode {
  value: number;
  left: BSTNode | null;
  right: BSTNode | null;

  constructor(value: number) {
    this.value = value;
    this.left = null;
    this.right = null;
  }
}

export class BinarySearchTreeBuilder {
  root: BSTNode | null = null;

  /*
   * Inserts a numeric value into the BST.
   * If allowDuplicates is false, rejects duplicates by throwing an explicit error.
   */
  insert(value: number, allowDuplicates = false): void {
    if (!Number.isFinite(value)) {
      throw new Error(`Rejected ${value}: only finite numbers can be inserted.`);
    }
    const newNode = new BSTNode(value);
    if (!this.root) {
      this.root = newNode;
      return;
    }

    let curr = this.root;
    while (true) {
      if (value === curr.value) {
        if (!allowDuplicates) {
          throw new Error(`Rejected duplicate key ${value}: Duplicates are prohibited in this BST.`);
        } else {
          if (!curr.right) {
            curr.right = newNode;
            break;
          }
          curr = curr.right;
        }
      } else if (value < curr.value) {
        if (!curr.left) {
          curr.left = newNode;
          break;
        }
        curr = curr.left;
      } else {
        if (!curr.right) {
          curr.right = newNode;
          break;
        }
        curr = curr.right;
      }
    }
  }

  getPreorder(node: BSTNode | null = this.root, res: number[] = []): number[] {
    if (node) {
      res.push(node.value);
      this.getPreorder(node.left, res);
      this.getPreorder(node.right, res);
    }
    return res;
  }

  getInorder(node: BSTNode | null = this.root, res: number[] = []): number[] {
    if (node) {
      this.getInorder(node.left, res);
      res.push(node.value);
      this.getInorder(node.right, res);
    }
    return res;
  }

  getPostorder(node: BSTNode | null = this.root, res: number[] = []): number[] {
    if (node) {
      this.getPostorder(node.left, res);
      this.getPostorder(node.right, res);
      res.push(node.value);
    }
    return res;
  }

  getBFS(node: BSTNode | null = this.root): number[] {
    if (!node) return [];
    const queue: BSTNode[] = [node];
    const res: number[] = [];
    for (let i = 0; i < queue.length; i++) {
      const curr = queue[i];
      res.push(curr.value);
      if (curr.left) queue.push(curr.left);
      if (curr.right) queue.push(curr.right);
    }
    return res;
  }

  toAsciiTree(node: BSTNode | null = this.root, prefix = "", isLeft = true, lines: string[] = []): string[] {
    if (!node) return lines;
    if (node.right) this.toAsciiTree(node.right, prefix + (isLeft ? "│   " : "    "), false, lines);
    lines.push(prefix + (isLeft ? "└── " : "┌── ") + node.value);
    if (node.left) this.toAsciiTree(node.left, prefix + (isLeft ? "    " : "│   "), true, lines);
    return lines;
  }
}