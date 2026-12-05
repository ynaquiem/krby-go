'use client';

/**
 * TreeCanvasView: interactive SVG renderer for Binary Trees, expression ASTs and BSTs.
 *
 * - Pure presentation. It never builds or mutates a tree; it only draws the one it is given.
 * - Layout is a contour-based tidy-tree pass, so sibling subtrees are pushed apart until their
 *   circles cannot touch. Labels therefore never overlap, whatever the tree shape.
 * - SVG height is `Math.max(380, maxY + 60)` (system-design.md, section 4) so deep ASTs never clip.
 * - All paint uses the design-system CSS variables, so Light and Dark themes both work.
 *
 * Node ids: when a node has no `id`, it gets a path id: "root", "L", "R", "LR", ...
 * Use `collectTraversalIds` to turn a traversal into ids for `activeNodeId` / `visitedIds`.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/* ------------------------------------------------------------------ */
/* Public types                                                        */
/* ------------------------------------------------------------------ */

/**
 * Minimal shape the canvas needs. `BinaryTreeNode`, `BSTNode` and `TreeNodeData` all satisfy it,
 * so the page can pass an engine's root straight in.
 */
export interface TreeCanvasNode {
  id?: string;
  value: string | number;
  left?: TreeCanvasNode | null;
  right?: TreeCanvasNode | null;
}

export type TraversalOrder = 'INORDER' | 'PREORDER' | 'POSTORDER';

export interface TreeCanvasViewProps {
  root: TreeCanvasNode | null;
  /** Id of the node being visited right now. */
  activeNodeId?: string | null;
  /** Ids already visited, in visit order. */
  visitedIds?: readonly string[];
  /** Draw small L / R tags on edges. Useful for ASTs with a unary minus (right child only). */
  showDirectionLabels?: boolean;
  className?: string;
}

export interface PositionedNode {
  id: string;
  /** Structural path from the root: "" for the root, then "L" / "R" per step. */
  path: string;
  value: string | number;
  label: string;
  fullLabel: string;
  depth: number;
  x: number;
  y: number;
  parentId: string | null;
  side: 'L' | 'R' | null;
}

export interface TreeLayout {
  nodes: PositionedNode[];
  width: number;
  height: number;
  radius: number;
  fontSize: number;
  /** Changes whenever the tree's shape or labels change. Used to reset zoom and pan. */
  signature: string;
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export const VIEW_WIDTH = 900;
export const MIN_VIEW_HEIGHT = 380;
const PAD_X = 40;
const PAD_TOP = 48;
const PAD_BOTTOM = 60;
const MIN_RADIUS = 20;
const MAX_LABEL_CHARS = 6;
const LABEL_FONT_SIZE = 15;
const MONO_CHAR_WIDTH = LABEL_FONT_SIZE * 0.6;
const NODE_PADDING = 16;
const MIN_LEVEL_GAP = 84;

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 4;

export function nodeIdFromPath(path: string): string {
  return path === '' ? 'root' : path;
}

function truncateLabel(label: string): string {
  return label.length > MAX_LABEL_CHARS ? `${label.slice(0, MAX_LABEL_CHARS - 1)}…` : label;
}

interface WorkNode {
  src: TreeCanvasNode;
  path: string;
  depth: number;
  dx: number;
  left: WorkNode | null;
  right: WorkNode | null;
}

interface Contour {
  lo: number[];
  hi: number[];
}

function buildWork(src: TreeCanvasNode, path: string, depth: number): WorkNode {
  return {
    src,
    path,
    depth,
    dx: 0,
    left: src.left ? buildWork(src.left, `${path}L`, depth + 1) : null,
    right: src.right ? buildWork(src.right, `${path}R`, depth + 1) : null,
  };
}

/**
 * Places children relative to their parent so that no two nodes on the same level are closer
 * than `gap`. Returns the left and right contour of the subtree, relative to its root.
 */
function placeSubtree(node: WorkNode, gap: number): Contour {
  const { left, right } = node;

  if (!left && !right) return { lo: [0], hi: [0] };

  if (left && right) {
    const a = placeSubtree(left, gap);
    const b = placeSubtree(right, gap);
    const shared = Math.min(a.hi.length, b.lo.length);
    let sep = gap;
    for (let d = 0; d < shared; d += 1) sep = Math.max(sep, a.hi[d] - b.lo[d] + gap);

    left.dx = -sep / 2;
    right.dx = sep / 2;

    const depthCount = Math.max(a.lo.length, b.lo.length);
    const lo: number[] = [0];
    const hi: number[] = [0];
    for (let d = 0; d < depthCount; d += 1) {
      lo.push(d < a.lo.length ? a.lo[d] - sep / 2 : b.lo[d] + sep / 2);
      hi.push(d < b.hi.length ? b.hi[d] + sep / 2 : a.hi[d] - sep / 2);
    }
    return { lo, hi };
  }

  // One child: nudge it toward its own side so a left-only and a right-only child look different.
  const only = (left ?? right) as WorkNode;
  const shift = (only === left ? -gap : gap) / 2;
  only.dx = shift;
  const sub = placeSubtree(only, gap);
  return {
    lo: [0, ...sub.lo.map((v) => v + shift)],
    hi: [0, ...sub.hi.map((v) => v + shift)],
  };
}

export function layoutTree(root: TreeCanvasNode | null): TreeLayout {
  if (!root) {
    return {
      nodes: [],
      width: VIEW_WIDTH,
      height: MIN_VIEW_HEIGHT,
      radius: MIN_RADIUS,
      fontSize: LABEL_FONT_SIZE,
      signature: 'empty',
    };
  }

  const work = buildWork(root, '', 0);

  // First pass: find the longest displayed label, which sets one radius for the whole tree.
  let longest = 1;
  const measure = (n: WorkNode | null): void => {
    if (!n) return;
    longest = Math.max(longest, truncateLabel(String(n.src.value)).length);
    measure(n.left);
    measure(n.right);
  };
  measure(work);

  const radius = Math.max(MIN_RADIUS, Math.ceil((longest * MONO_CHAR_WIDTH) / 2) + 9);
  const gap = radius * 2 + NODE_PADDING;
  const levelGap = Math.max(MIN_LEVEL_GAP, radius * 2 + 44);

  placeSubtree(work, gap);

  const out: PositionedNode[] = [];
  const walk = (
    n: WorkNode,
    absX: number,
    parentId: string | null,
    side: 'L' | 'R' | null
  ): void => {
    const x = absX + n.dx;
    const id = n.src.id ?? nodeIdFromPath(n.path);
    const fullLabel = String(n.src.value);
    out.push({
      id,
      path: n.path,
      value: n.src.value,
      label: truncateLabel(fullLabel),
      fullLabel,
      depth: n.depth,
      x,
      y: PAD_TOP + n.depth * levelGap,
      parentId,
      side,
    });
    if (n.left) walk(n.left, x, id, 'L');
    if (n.right) walk(n.right, x, id, 'R');
  };
  walk(work, 0, null, null);

  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = 0;
  for (const n of out) {
    minX = Math.min(minX, n.x - radius);
    maxX = Math.max(maxX, n.x + radius);
    maxY = Math.max(maxY, n.y);
  }

  const contentWidth = maxX - minX;
  const width = Math.max(VIEW_WIDTH, Math.ceil(contentWidth + PAD_X * 2));
  const shiftX = width / 2 - (minX + maxX) / 2;
  const nodes = out.map((n) => ({ ...n, x: n.x + shiftX }));
  const height = Math.max(MIN_VIEW_HEIGHT, maxY + PAD_BOTTOM);

  return {
    nodes,
    width,
    height,
    radius,
    fontSize: LABEL_FONT_SIZE,
    signature: nodes.map((n) => `${n.id}:${n.fullLabel}`).join('|'),
  };
}

/** Ids of every node in traversal order, ready for `activeNodeId` / `visitedIds`. */
export function collectTraversalIds(
  root: TreeCanvasNode | null,
  order: TraversalOrder
): string[] {
  const ids: string[] = [];
  const visit = (n: TreeCanvasNode | null | undefined, path: string): void => {
    if (!n) return;
    const id = n.id ?? nodeIdFromPath(path);
    if (order === 'PREORDER') ids.push(id);
    visit(n.left, `${path}L`);
    if (order === 'INORDER') ids.push(id);
    visit(n.right, `${path}R`);
    if (order === 'POSTORDER') ids.push(id);
  };
  visit(root, '');
  return ids;
}

/* ------------------------------------------------------------------ */
/* View (zoom and pan) helpers                                         */
/* ------------------------------------------------------------------ */

interface ViewState {
  k: number;
  tx: number;
  ty: number;
}

const IDENTITY_VIEW: ViewState = { k: 1, tx: 0, ty: 0 };
const KEEP_VISIBLE = 80;

function clampZoom(k: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, k));
}

/** Keeps at least a corner of the drawing inside the viewport so it can never be lost. */
export function clampView(v: ViewState, width: number, height: number): ViewState {
  const k = clampZoom(v.k);
  return {
    k,
    tx: Math.min(width - KEEP_VISIBLE, Math.max(KEEP_VISIBLE - width * k, v.tx)),
    ty: Math.min(height - KEEP_VISIBLE, Math.max(KEEP_VISIBLE - height * k, v.ty)),
  };
}

/** Zooms to `nextK` while keeping the view point (px, py) fixed on screen. */
export function zoomAround(
  v: ViewState,
  nextK: number,
  px: number,
  py: number,
  width: number,
  height: number
): ViewState {
  const k = clampZoom(nextK);
  const ratio = k / v.k;
  return clampView({ k, tx: px - (px - v.tx) * ratio, ty: py - (py - v.ty) * ratio }, width, height);
}

function toViewPoint(svg: SVGSVGElement, clientX: number, clientY: number) {
  const m = svg.getScreenCTM();
  if (!m) return { x: clientX, y: clientY, scale: 1 };
  return { x: (clientX - m.e) / m.a, y: (clientY - m.f) / m.d, scale: m.a };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

type NodeState = 'idle' | 'visited' | 'active';

const NODE_FILL: Record<NodeState, string> = {
  idle: 'var(--state-idle)',
  visited: 'var(--state-visited)',
  active: 'var(--state-active)',
};

const PAN_STEP = 48;

export function TreeCanvasView({
  root,
  activeNodeId = null,
  visitedIds = [],
  showDirectionLabels = false,
  className = '',
}: TreeCanvasViewProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const layout = useMemo(() => layoutTree(root), [root]);
  const { nodes, width, height, radius, fontSize } = layout;

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);

  const [view, setView] = useState<ViewState>(IDENTITY_VIEW);
  const [dragging, setDragging] = useState(false);

  // Reset zoom and pan when the tree itself changes. (Adjusting state during render, not in an
  // effect, so there is no flash of the old view.)
  const [seenSignature, setSeenSignature] = useState(layout.signature);
  if (seenSignature !== layout.signature) {
    setSeenSignature(layout.signature);
    setView(IDENTITY_VIEW);
  }

  // While zoomed in, pan to keep the active node on screen as the traversal advances.
  const [seenActive, setSeenActive] = useState<string | null>(activeNodeId);
  if (seenActive !== activeNodeId) {
    setSeenActive(activeNodeId);
    const target = activeNodeId ? byId.get(activeNodeId) : undefined;
    if (target && view.k > 1) {
      const sx = target.x * view.k + view.tx;
      const sy = target.y * view.k + view.ty;
      const margin = radius * view.k + 24;
      const off = sx < margin || sx > width - margin || sy < margin || sy > height - margin;
      if (off) {
        setView(
          clampView(
            { k: view.k, tx: width / 2 - target.x * view.k, ty: height / 2 - target.y * view.k },
            width,
            height
          )
        );
      }
    }
  }

  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDistance = useRef<number | null>(null);

  // Ctrl / Cmd + wheel zooms (this is also what a trackpad pinch sends). A plain wheel is left
  // alone so the page still scrolls. Needs a native non-passive listener to call preventDefault.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const p = toViewPoint(svg, e.clientX, e.clientY);
      const factor = Math.exp(-e.deltaY * 0.0025);
      setView((v) => zoomAround(v, v.k * factor, p.x, p.y, width, height));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  }, [width, height]);

  const zoomBy = (factor: number) =>
    setView((v) => zoomAround(v, v.k * factor, width / 2, height / 2, width, height));
  const resetView = () => setView(IDENTITY_VIEW);

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) setDragging(true);
    if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const svg = e.currentTarget;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && pinchDistance.current) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = toViewPoint(svg, (a.x + b.x) / 2, (a.y + b.y) / 2);
      const ratio = dist / pinchDistance.current;
      pinchDistance.current = dist;
      setView((v) => zoomAround(v, v.k * ratio, mid.x, mid.y, width, height));
      return;
    }

    const { scale } = toViewPoint(svg, e.clientX, e.clientY);
    const dx = (e.clientX - prev.x) / scale;
    const dy = (e.clientY - prev.y) / scale;
    setView((v) => clampView({ ...v, tx: v.tx + dx, ty: v.ty + dy }, width, height));
  };

  const endPointer = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDistance.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  // Keyboard: + / - / 0 always work on the focused canvas. Arrow keys pan only while zoomed in,
  // so Left / Right still reach the global scrubber shortcuts at the default zoom (TC-10).
  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const swallow = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (e.key === '+' || e.key === '=') {
      swallow();
      zoomBy(1.25);
    } else if (e.key === '-' || e.key === '_') {
      swallow();
      zoomBy(0.8);
    } else if (e.key === '0') {
      swallow();
      resetView();
    } else if (view.k > 1) {
      const move: Record<string, [number, number]> = {
        ArrowLeft: [PAN_STEP, 0],
        ArrowRight: [-PAN_STEP, 0],
        ArrowUp: [0, PAN_STEP],
        ArrowDown: [0, -PAN_STEP],
      };
      const m = move[e.key];
      if (m) {
        swallow();
        setView((v) => clampView({ ...v, tx: v.tx + m[0], ty: v.ty + m[1] }, width, height));
      }
    }
  };

  const stateOf = (id: string): NodeState =>
    id === activeNodeId ? 'active' : visitedSet.has(id) ? 'visited' : 'idle';

  const visitOrder = useMemo(() => {
    const ids = visitedIds.filter((id) => id !== activeNodeId && byId.has(id));
    if (activeNodeId && byId.has(activeNodeId)) ids.push(activeNodeId);
    return ids;
  }, [visitedIds, activeNodeId, byId]);

  const activeNode = activeNodeId ? byId.get(activeNodeId) : undefined;
  const visitedCount = visitOrder.length;

  if (!root || nodes.length === 0) {
    return (
      <div
        className={`flex min-h-[240px] items-center justify-center rounded-2xl border-2 border-dashed border-ink bg-surface-muted p-6 text-center ${className}`}
      >
        <p className="font-sans text-sm font-bold text-secondary">
          No tree yet. Enter values or an expression and build one.
        </p>
      </div>
    );
  }

  const markerIdle = `${uid}-arrow-idle`;
  const markerTrail = `${uid}-arrow-trail`;
  const zoomPct = Math.round(view.k * 100);

  return (
    <div className={`flex min-w-0 flex-col gap-3 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ul
          aria-label="Legend"
          className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-xs font-bold text-primary"
        >
          {(
            [
              ['idle', 'Unvisited'],
              ['active', 'Visiting'],
              ['visited', 'Visited'],
            ] as const
          ).map(([state, text]) => (
            <li key={state} className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-4 w-4 rounded-full border-2 border-ink"
                style={{ background: NODE_FILL[state] }}
              />
              {text}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2" role="group" aria-label="Zoom controls">
          <Button
            variant="surface"
            size="icon"
            onClick={() => zoomBy(0.8)}
            disabled={view.k <= MIN_ZOOM}
            aria-label="Zoom out"
          >
            <ZoomOut size={18} aria-hidden="true" />
          </Button>
          <span
            aria-live="off"
            className="min-w-[3.5rem] text-center font-mono text-xs font-bold text-primary"
          >
            {zoomPct}%
          </span>
          <Button
            variant="surface"
            size="icon"
            onClick={() => zoomBy(1.25)}
            disabled={view.k >= MAX_ZOOM}
            aria-label="Zoom in"
          >
            <ZoomIn size={18} aria-hidden="true" />
          </Button>
          <Button variant="yellow" size="icon" onClick={resetView} aria-label="Reset zoom and position">
            <Maximize2 size={18} aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div
        tabIndex={0}
        role="group"
        aria-label="Tree canvas. Drag to pan. Press plus or minus to zoom, zero to reset. Arrow keys pan while zoomed in."
        onKeyDown={onKeyDown}
        className="overflow-hidden rounded-2xl border-2 border-ink bg-surface-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo"
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Binary tree with ${nodes.length} nodes`}
          className="block h-auto max-h-[70vh] w-full select-none"
          style={{
            cursor: dragging ? 'grabbing' : 'grab',
            touchAction: view.k > 1 ? 'none' : 'pan-y',
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
        >
          <defs>
            {(
              [
                [markerIdle, 'var(--border-ink)'],
                [markerTrail, 'var(--accent-indigo)'],
              ] as const
            ).map(([id, color]) => (
              <marker
                key={id}
                id={id}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="8"
                markerHeight="8"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d="M0,0 L10,5 L0,10 z" style={{ fill: color }} />
              </marker>
            ))}
          </defs>

          <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
            {/* Edges first so nodes always sit on top of them. */}
            <g fill="none" strokeLinecap="round">
              {nodes.map((n) => {
                const parent = n.parentId ? byId.get(n.parentId) : undefined;
                if (!parent) return null;
                const dx = n.x - parent.x;
                const dy = n.y - parent.y;
                const len = Math.hypot(dx, dy) || 1;
                const ux = dx / len;
                const uy = dy / len;
                const x1 = parent.x + ux * radius;
                const y1 = parent.y + uy * radius;
                const x2 = n.x - ux * (radius + 3);
                const y2 = n.y - uy * (radius + 3);
                const trail = n.id === activeNodeId || visitedSet.has(n.id);
                const isActive = n.id === activeNodeId;
                return (
                  <g key={`edge-${n.id}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      strokeWidth={isActive ? 4 : trail ? 3.5 : 2.5}
                      markerEnd={`url(#${trail ? markerTrail : markerIdle})`}
                      style={{
                        stroke: trail ? 'var(--accent-indigo)' : 'var(--border-ink)',
                        opacity: trail ? 1 : 0.6,
                      }}
                    />
                    {showDirectionLabels && n.side && (
                      <g
                        transform={`translate(${(x1 + x2) / 2 + (n.side === 'L' ? -13 : 13)} ${
                          (y1 + y2) / 2
                        })`}
                      >
                        <rect
                          x={-9}
                          y={-9}
                          width={18}
                          height={18}
                          rx={5}
                          strokeWidth={1.5}
                          style={{ fill: 'var(--bg-surface)', stroke: 'var(--border-ink)' }}
                        />
                        <text
                          textAnchor="middle"
                          dy="0.35em"
                          fontSize={11}
                          fontWeight={700}
                          className="font-mono"
                          style={{ fill: 'var(--text-primary)' }}
                        >
                          {n.side}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>

            {nodes.map((n) => {
              const state = stateOf(n.id);
              const filled = state !== 'idle';
              return (
                <g key={n.id}>
                  <title>{`${n.fullLabel}${
                    state === 'active' ? ' (visiting now)' : state === 'visited' ? ' (visited)' : ''
                  }`}</title>
                  {state === 'active' && (
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={radius + 7}
                      fill="none"
                      strokeWidth={3}
                      strokeDasharray="6 4"
                      className="motion-safe:animate-pulse"
                      style={{ stroke: 'var(--accent-indigo)' }}
                    />
                  )}
                  {/* Hard offset shadow, same language as shadow-brutal-sm. */}
                  <circle cx={n.x + 2} cy={n.y + 2} r={radius} style={{ fill: 'var(--border-ink)' }} />
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={radius}
                    strokeWidth={state === 'active' ? 3.5 : 2.5}
                    style={{ fill: NODE_FILL[state], stroke: 'var(--border-ink)' }}
                  />
                  <text
                    x={n.x}
                    y={n.y}
                    textAnchor="middle"
                    dy="0.35em"
                    fontSize={fontSize}
                    fontWeight={700}
                    className="pointer-events-none font-mono"
                    style={{ fill: filled ? 'var(--text-on-accent)' : 'var(--text-primary)' }}
                  >
                    {n.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {activeNode
          ? `Visiting ${activeNode.fullLabel}. ${visitedCount} of ${nodes.length} nodes visited.`
          : ''}
      </p>

      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <span className="font-bold text-secondary">Visit order:</span>
        {visitOrder.length === 0 ? (
          <span className="text-secondary">No nodes visited yet.</span>
        ) : (
          <ol className="flex flex-wrap items-center gap-1.5">
            {visitOrder.map((id, i) => {
              const n = byId.get(id)!;
              const isActive = id === activeNodeId;
              return (
                <li
                  key={id}
                  title={n.fullLabel}
                  className="inline-flex min-w-[2rem] items-center justify-center rounded-lg border-2 border-ink px-2 py-0.5 font-bold text-on-accent"
                  style={{ background: isActive ? 'var(--state-active)' : 'var(--state-visited)' }}
                >
                  <span className="sr-only">{i + 1}: </span>
                  {n.label}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}