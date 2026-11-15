# System Design Specification: DSA Interactive Learning Platform

**Version:** 3.0 (9-Screen Learning Platform, Expression Trees, Recharts Dashboard & 15-Challenge Leaderboard Edition)

**Architecture:** 4-Tier Layered (n-tier) Architecture + Spec-Driven Development (SDD)

**Cross-references:**

* [System Implementation Plan](../plans/system-plan.md)
* [UI Architecture Plan](ui-architecture-plan.md)
* [Project Management](../../project-management.md)

> **Specification Scope:** This document defines the finalized system architecture, layer boundaries, Spec-Driven Development (SDD) data contracts (supporting our 3-Mode Case Study Workbench, Live Memory / Call Stack frames, Synchronized Algorithm Line Tracer, Balanced & Algebraic Expression Binary Trees, Recharts Mastery Progress Chart & Search, and 15-Challenge Auto-Grader + Global Leaderboard), PostgreSQL database schema, API endpoints, deployment topology, and verification test matrix across all 9 routed screens (`SCR-00` to `SCR-08`).

## 0. Plain-English Companion to This Specification

> **Why this section exists:** If terms like "layer", "contract", or "snapshot" feel heavy, read this first. Everything here explains the same design in clear words with small code examples.

### 0.1 The restaurant analogy for our 4 layers

| Layer | Restaurant | In our project |
| :--- | :--- | :--- |
| **1. Presentation** | Dining room: tables, menus, visual displays | Pages, buttons, charts, animations (`app/`, `components/`, `hooks/`) |
| **2. Business** | Kitchen: the recipes and algorithmic rules | Stack, queue, tree, expression AST, BST, Hanoi, grader, proofs (`core/`) |
| **3. Persistence** | Order desk: checks the payload is valid, saves it | API routes, Zod schemas, submission helpers (`app/api/`, `server/`, `lib/`) |
| **4. Database** | Storage room | PostgreSQL via Prisma (`prisma/`) |

**The core rule:** Each layer talks only to the layer directly below it. Components never implement data structure operations directly, and `core/` never imports React, Next.js, or Prisma.

### 0.2 "Right place / wrong place" examples

**Wrong: logic inside a component (Presentation doing the kitchen's job)**
```tsx
// components/visualizers/StackGarageView.tsx (WRONG)
const [cars, setCars] = useState<number[]>([]);
function admit() { cars.push(cars.length + 1); setCars(cars); } // .push() in a component!
```

**Right: the component only renders the snapshot it is given**
```tsx
// components/visualizers/StackGarageView.tsx (RIGHT)
import type { ParkingStepSnapshot } from "@/core/types/dsa.types";

interface Props { snapshot: ParkingStepSnapshot; }
export function StackGarageView({ snapshot }: Props) {
  return <div>{snapshot.mainLane.map((id) => <div key={id}>Car #{id}</div>)}</div>;
}
```

**Right: the engine handles all rules (pure TypeScript, no React)**
```ts
// core/dsa/parkingStack.ts
export class ParkingStackManager {
  private lane: number[] = [];
  arrive() { /* push the next car, or return a REJECTED snapshot */ }
}
```

| If you are about to... | It belongs in... |
| :--- | :--- |
| Write `.push()`, `.pop()`, expression parsing, tree recursion, or grading rules | `core/dsa/` |
| Update colors, spacing, Recharts charts, search inputs, or layout | `components/` or `app/` |
| Validate incoming JSON payloads with Zod | `server/validators.ts` |
| Call `/api/challenge-scores` with automatic offline fallback | `lib/submitChallengeScore.ts` |
| Read or write PostgreSQL records | `app/api/` via `server/db.ts` |

### 0.3 What is Spec-Driven Development (SDD)?

SDD means **we agree on the exact shape of the data first** (`core/types/dsa.types.ts`), then build the UI, pure DSA engines, and API handlers against that shared contract.

```ts
export interface MemoryFrame {
  id: string;            // required text, e.g. "solve-3-1"
  label: string;         // required text shown on the card
  sublabel?: string;     // optional detail line
  status: 'active' | 'waiting' | 'returning';
}
```

### 0.4 Snapshots: the flipbook idea

Instead of jumping straight to the final result, every algorithm records **one immutable snapshot per step**, like pages in a flipbook. The UI scrubber lets the learner step forward, step backward, or play at `0.5x` to `3x` speed.

**Example: Stack Parking, cars #1, #2, #3 are parked, then `depart(1)`.**

| Step | Action | Car | `mainLane` | `tempLane` (street) |
| :-- | :-- | :-- | :-- | :-- |
| 1 | `TEMP_EXIT` | #3 | `[1, 2]` | `[3]` |
| 2 | `TEMP_EXIT` | #2 | `[1]` | `[3, 2]` |
| 3 | `DEPART` | #1 | `[]` | `[3, 2]` |
| 4 | `RE_ENTER` | #2 | `[2]` | `[3]` |
| 5 | `RE_ENTER` | #3 | `[2, 3]` | `[]` |

**Important rule: always copy arrays before saving a snapshot.**
```ts
// WRONG: all snapshots share one mutable array
snapshots.push({ ...base, mainLane: this.lane });
// RIGHT: store a fresh copy
snapshots.push({ ...base, mainLane: [...this.lane] });
```

### 0.5 Data structure mini-primer (with code)

**Stack (LIFO: Last In, First Out):** Like a narrow dead-end alley. Only the car closest to the gate can leave first, so blocking cars must temporarily reverse out to the holding street.

**Queue (FIFO: First In, First Out):** Like a one-way drive-thru lane. Cars enter at the Rear and exit at the Front, or cycle past the front gate when a specific car departs.

**Binary Tree (Balanced Inorder & Algebraic Expression AST):**
Each node has up to two children (`left`, `right`). Two construction paths share the same `TreeNodeData` canvas:
1. **Balanced Inorder Builder:** Given a comma or space list (e.g., `D, B, E, A, F, C, G`), picks the middle element as root recursively.
2. **Algebraic Expression AST Parser:** Given an expression (e.g., `A+B^C/D*E^F-G*H` or implicit multiplication `A+BC/DEF-GH`), normalizes implicit `*`, converts infix tokens to postfix using Shunting-Yard (`^` right-associative, `*`/`/` middle, `+`/`-` lowest), and constructs the syntax tree so **Inorder** prints the parenthesized expression, **Preorder** prints prefix notation, and **Postorder** prints Reverse Polish Notation (RPN).

**Binary Search Tree (BST):** Every node obeys `left < node < right`. Duplicate numbers are ignored. Because left values are always smaller and right values are always larger, **Inorder traversal always produces sorted ascending order**.

**Towers of Hanoi & Recursion:** Moving `N` disks from peg A to peg C requires `2^N - 1` disk moves (`T(n) = 2*T(n-1) + 1`). For `N = 3`, optimal moves equal `7`, and full recursive trace playback contains `2 * (2^(N+1) - 1) + (2^N - 1) + 2 = 39` snapshots including call-stack enter and return frames.

### 0.6 Following one submission through all 4 layers

Example: a learner clears a Guided Challenge Arena task on any Case Study (Stack, Queue, Binary Tree, BST, or Hanoi).

1. **Presentation:** The Case Study page calls `evaluateChallenge()` in `ChallengeGrader` and opens a celebration toast or submits via `publishChallengeScore()` using the learner's configured `playerName` from `ChallengeStatusBanner`.
2. **Persistence Helper (`lib/submitChallengeScore.ts`):** Sends `POST /api/challenge-scores` with `{ playerName, challengeId, challengeTitle, caseStudy, difficulty, xpEarned, durationSeconds }`.
3. **API Validation (`app/api/challenge-scores/route.ts`):** Validates JSON with `challengeScoreSchema` (`server/validators.ts`), cross-checks `challengeId`, `xpEarned`, and `caseStudy` against `CHALLENGE_CATALOG`, and returns `HTTP 400` if invalid.
4. **Database (`prisma/schema.prisma`):** Writes a `ChallengeScore` row in PostgreSQL and returns `HTTP 201`. If offline or the database is unreachable (`503`), `useLearnerProgress` saves the record in `localStorage` (`dsa_portfolio_cache_v1`) so the Global Leaderboard still displays it.

---

## 1. Software Architecture & Justification

**Selected Architecture:** **4-Tier Layered (n-tier) Architecture** combined with **Spec-Driven Development (SDD)** deployed on **Vercel's Edge & Serverless Cloud**.

* **Clean Separation of UI/UX from Algorithmic Logic:** Keeping all data structure engines, expression parsers, mathematical proofs, and challenge graders inside pure TypeScript (`core/`) guarantees that Tailwind styling, Recharts visualizations, and layout adjustments across our 9 routed screens never disturb algorithm behavior.
* **Zero Distributed-System Overhead:** Next.js App Router compiles into static edge assets plus stateless serverless API endpoints without microservices or message broker complexity.
* **Deterministic Testability:** Pure business logic in `core/` executes instantaneously inside Vitest unit tests without requiring a browser or database connection.

### 1.1 4-Tier Layered Architecture & Deployment Topology

```
+-------------------------------------------------------------------------+
|                    VERCEL CLOUD INFRASTRUCTURE                          |
|  * Global Edge CDN: Serves Next.js static bundles, CSS & fonts          |
|  * Serverless Functions: Executes /api/logs, /api/trees, /api/scores,   |
|    and /api/challenge-scores                                            |
+------------------------------------+------------------------------------+
                                     |
+------------------------------------v------------------------------------+
| 1. PRESENTATION LAYER (Next.js App Router, React, Tailwind, Motion)     |
|    * Tactile Neobrutalism Design System (Light & Dark Modes)            |
|    * 9 Routed Screens (SCR-00..08) + 3-Mode Case Study Workbench        |
|    * Recharts LabProgressChart + Dashboard Search + Timeline Scrubber   |
|    * ChallengeStatusBanner + 15-Challenge Global Leaderboard            |
+------------------------------------+------------------------------------+
                                     | Triggers pure methods & reads snapshots
                                     v
+-------------------------------------------------------------------------+
| 2. BUSINESS LAYER (Pure TypeScript DSA Engines in core/)                |
|    * ParkingStackManager (LIFO) & ParkingQueueManager (FIFO)            |
|    * BinaryTreeBuilder (Inorder Balanced + Algebraic Expression AST)    |
|    * BinarySearchTreeBuilder (Sorted Inorder + Comparison Path Tracer)  |
|    * TowersOfHanoiGame (Rule Validator, Solver & Recursive Call Stack)  |
|    * ChallengeGrader (15 Challenges) & presetsAndTheory (Simple Proofs) |
+------------------------------------+------------------------------------+
                                     | Sends validated payloads
                                     v
+-------------------------------------------------------------------------+
| 3. PERSISTENCE LAYER (Serverless API Routes, Zod, Prisma ORM)           |
|    * POST/GET /api/logs (Parking audit logs)                            |
|    * POST/GET /api/trees (Saved Binary Tree & BST presets)              |
|    * POST/GET /api/scores (Towers of Hanoi Hall of Fame)                |
|    * POST/GET /api/challenge-scores (All 15 Guided Challenge records)   |
+------------------------------------+------------------------------------+
                                     | Executes pooled TLS SQL queries
                                     v
+-------------------------------------------------------------------------+
| 4. DATABASE LAYER (Serverless PostgreSQL via Neon / Supabase)           |
|    * Models: SimulationLog, SavedTree, HanoiScore, ChallengeScore       |
|    * Offline Fallback: localStorage (dsa_portfolio_cache_v1)            |
+-------------------------------------------------------------------------+
```

### 1.2 Layered Architecture Boundaries & Rules

| Layer | Folder Path | Core Responsibilities | Strict Architectural Rule |
| :--- | :--- | :--- | :--- |
| **Presentation Layer** | `app/`, `components/`, `hooks/` | Renders Tactile Neobrutalist UI across 9 screens, Recharts completion rate chart, Search panel, 3-mode switching (`Visualizer`, `Challenge`, `Theory`), animated snapshots, XP/badges, and Global Leaderboard. | Never implement `.push()`, `.pop()`, expression parsing, tree recursion, challenge grading rules, or SQL queries inside React components. |
| **Business Layer** | `core/dsa/`, `core/types/` | Executes pure DSA rules, validates moves, parses Inorder lists and algebraic expressions (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`), computes SVG coordinates, emits `MemoryFrame[]` and `activeCodeLine` metadata, stores simple accurate mathematical proofs, and grades all 15 challenges. | Zero imports from `react`, `next`, or `@prisma/client`. 100% pure TypeScript. |
| **Persistence Layer** | `app/api/`, `server/`, `lib/` | Validates incoming JSON payloads with Zod (`server/validators.ts`), cross-checks challenge XP/study mappings, and persists via Prisma (`server/db.ts`). | Never trust unvalidated client input; enforce string bounds, expression limits, and catalog integrity checks before DB writes. |
| **Database Layer** | `prisma/` | Stores relational records (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`) with indexed timestamps and rankings. | Accessed exclusively through the Persistence Layer Prisma singleton (`server/db.ts`). |

---

## 2. Tools & Technologies

| Category | Tool / Library | Purpose |
| :--- | :--- | :--- |
| **Core Framework** | Next.js 15 (App Router) + React 19 | File-based routing across 9 screens and serverless API routes. |
| **Language** | TypeScript | Enforces Spec-Driven Development contracts across UI, pure DSA engines, and APIs. |
| **UI & Styling** | Tailwind CSS v4 + Lucide React | Tactile Neobrutalism Light & Dark themes and vector SVG icons (zero emojis). |
| **Data Visualization** | Recharts (`recharts`) | Interactive `LineChart` on `SCR-06` (`/dashboard`) tracking completion rates over time for all 5 case study labs. |
| **Animation** | Motion (`motion/react`) | `layoutId` spring transitions for cars, queue slots, tree highlights, Call Stack frames, and Hanoi disks. |
| **Schema Validation** | Zod | Runtime JSON validation blocking invalid disk counts, malformed payloads, and forged challenge metadata. |
| **ORM & Database** | Prisma ORM + PostgreSQL | Type-safe relational models (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`). |
| **Testing** | Vitest | Fast automated unit and API handler tests for parking, balanced and expression trees, BST, Hanoi, challenges, and validation. |

---

## 3. Project File Structure (9-Screen Platform)

```
/ (Workspace Root)
├── project-management.md                     # Team sprint guide, ownership & checklists
├── architecture/
│   ├── plans/system-plan.md                  # Ordered 5-phase implementation plan
│   └── specs/
│       ├── system-design.md                  # Technical architecture & SDD contracts
│       └── ui-architecture-plan.md           # Tactile Neobrutalism tokens & 9-screen specs
├── prisma/
│   └── schema.prisma                         # SimulationLog, SavedTree, HanoiScore, ChallengeScore
├── app/                                      # Presentation Layer: 9 Routed Screens
│   ├── globals.css                           # Light & Dark Tactile Neobrutalism CSS tokens
│   ├── layout.tsx                            # Collapsible Sidebar Shell + Metadata
│   ├── not-found.tsx                         # Custom 404 route fallback
│   ├── page.tsx                              # SCR-00: Home Hub & Case Study Explorer
│   ├── dashboard/page.tsx                    # SCR-06: Progress Dashboard (Recharts Chart + Search)
│   ├── challenges/page.tsx                   # SCR-07: Guided Challenge Arena (15 Challenges)
│   ├── leaderboard/page.tsx                  # SCR-08: Global Leaderboard (15 Challenges + Hanoi + Trees)
│   ├── case-studies/
│   │   ├── stack-parking/page.tsx            # SCR-01: Stack Parking Lab (3-Mode Workbench)
│   │   ├── queue-parking/page.tsx            # SCR-02: Queue Parking Lab (3-Mode Workbench)
│   │   ├── binary-tree/page.tsx              # SCR-03: Binary Tree & Expression Lab (3-Mode Workbench)
│   │   ├── bst/page.tsx                      # SCR-04: Binary Search Tree Lab (3-Mode Workbench)
│   │   └── hanoi/page.tsx                    # SCR-05: Towers of Hanoi Lab (3-Mode Workbench)
│   └── api/
│       ├── logs/route.ts                     # GET/POST SimulationLog
│       ├── trees/route.ts                    # GET/POST SavedTree
│       ├── scores/route.ts                   # GET/POST HanoiScore
│       └── challenge-scores/route.ts         # GET/POST ChallengeScore (15 Arena Challenges)
├── components/
│   ├── dashboard/
│   │   └── LabProgressChart.tsx              # Recharts LineChart for 5 case studies over time
│   ├── leaderboard/
│   │   └── ChallengeLeaderboard.tsx          # Unified leaderboard table & filters for all 15 challenges
│   ├── layout/                               # Sidebar, CaseStudyHeader, ConceptGuideTabs, ShortcutFooterBar
│   ├── ui/                                   # Button, Card, Badge, ExecutionScrubber, MemoryInspectorCard, AlgorithmTracerCard, ChallengeCard, LogTable
│   ├── visualizers/                          # StackGarageView, QueueLaneView, TreeCanvasView, HanoiBoardView, HanoiVictoryModal
│   └── workbench/                            # CaseStudyWorkbench, ChallengeStatusBanner
├── core/                                     # Business Layer: 100% Pure TypeScript
│   ├── types/dsa.types.ts                    # Shared SDD interfaces
│   └── dsa/
│       ├── parkingStack.ts
│       ├── parkingQueue.ts
│       ├── binaryTree.ts                     # Balanced Inorder + Algebraic Expression AST Builder
│       ├── binarySearchTree.ts
│       ├── towersOfHanoi.ts
│       ├── challengeGrader.ts                # All 15 Guided Challenge Arena definitions & auto-graders
│       └── presetsAndTheory.ts               # Presets, tracer lines, and simple accurate mathematical proofs
├── hooks/
│   ├── useVisualizerPlayer.ts
│   ├── useKeyboardShortcuts.ts
│   └── useLearnerProgress.ts                 # XP, streak, completions timeline, playerName, offline caches
├── lib/
│   └── submitChallengeScore.ts               # Maps challengeId -> caseStudy and persists /api/challenge-scores
├── server/
│   ├── db.ts                                 # Serverless-safe Prisma singleton
│   └── validators.ts                         # Zod request & query schemas
└── tests/
    ├── parking.test.ts
    ├── trees.test.ts                         # Balanced trees, expression ASTs (explicit + implicit *), BST
    ├── hanoi.test.ts
    ├── challenges.test.ts                    # All 15 Guided Challenge graders
    └── api.test.ts                           # /api/logs, /api/trees, /api/scores, /api/challenge-scores
```

---

## 4. Data Structures & Algorithms Design Principles

1. **Pure Domain Encapsulation:** Every engine keeps internal state private and exposes clear domain actions (`arrive`, `depart`, `enqueue`, `dequeueFront`, `departSpecific`, `build`, `moveDisk`).
2. **Immutable Snapshot Generation:** Algorithms emit `Snapshot[]` containing `activeCodeLine`, plain-English narration (`explanationTitle`, `explanationDetail`), and `MemoryFrame[]` telemetry.
3. **Asymptotic Complexity & Input Guardrails:**
   * **Stack & Queue Parking:** `O(1)` top/rear insertion, `O(N)` worst-case displacement capped at `N = 10` slots.
   * **Binary Tree (Balanced + Expression AST):** Supports comma/space lists (`<= 31` nodes, balanced height `<= 5`) and algebraic expression strings (`<= 31` AST nodes, tree height `<= 12`). Expression trees dynamically size SVG viewport height inside `TreeCanvasView` (`Math.max(380, maxY + 60)`) so deeper right/left exponent chains stay crisp without clipping.
   * **Binary Search Tree:** `O(N log N)` average build (`O(N^2)` worst-case skewed), capped at `31` unique numeric keys (`height <= 12`).
   * **Towers of Hanoi:** `O(2^N - 1)` recursion bounded to `3 <= N <= 7` disks.
4. **Simple & Accurate Theory Proofs (`core/dsa/presetsAndTheory.ts`):**
   * **Stack Parking:** Proves `2k + 1` total gate operations when `k` blocking cars sit ahead of the target car, plus `N(N - 1)` comparisons vs. Queue rotation.
   * **Queue Parking:** Proves FIFO entrance/exit at `index 0` and cyclic rotation cost `N - 1` moves to surface a rear/middle vehicle.
   * **Binary Tree & Expressions:** Proves balanced midpoint height `ceil(log2(N + 1))` and proves why recursive Inorder/Preorder/Postorder traversal visits every node once (`O(N)`), linking Expression AST Postorder directly to stack-based RPN evaluation.
   * **Binary Search Tree:** Proves via structural induction on `left < root < right` that Inorder traversal always emits keys in sorted ascending order, with balanced height `O(log N)` vs. skewed worst-case `O(N)`.
   * **Towers of Hanoi:** Proves `T(n) = 2^n - 1` optimal moves by mathematical induction (`T(1) = 1`, `T(k) = 2(2^(k-1) - 1) + 1 = 2^k - 1`) and `O(n)` maximum call-stack depth.

---

## 5. Shared SDD Contracts & Domain Specifications

### 5.1 Core Types (`core/types/dsa.types.ts`)

```ts
export type CaseStudySlug =
  | 'stack-parking'
  | 'queue-parking'
  | 'binary-tree'
  | 'bst'
  | 'hanoi';

export type WorkbenchMode = 'visualizer' | 'challenge' | 'theory';

export interface MemoryFrame {
  id: string;
  label: string;
  sublabel?: string;
  status: 'active' | 'waiting' | 'returning';
}

export interface StepTraceMetadata {
  activeCodeLine: number;
  explanationTitle: string;
  explanationDetail: string;
  memoryFrames: MemoryFrame[];
}

export interface ChallengeSpec {
  id: string;
  caseStudy: CaseStudySlug;
  difficulty: 'Beginner' | 'Intermediate' | 'Boss';
  title: string;
  prompt: string;
  targetSummary: string;
  xpReward: number;
}
```

### 5.2 Case Study #3: Balanced Binary Tree & Expression AST Builder (`core/dsa/binaryTree.ts`)

`buildBinaryTreeFromInorder(rawInput)` auto-detects the user's input mode:

1. **Balanced Inorder Sequence Mode:** Triggered when input uses comma/whitespace separation without expression operators or adjacent-letter multiplication (e.g., `D, B, E, A, F, C, G` or `1, 2, 3, 4, 5, 6, 7`). Builds a height-balanced binary tree by choosing `mid = Math.floor((start + end) / 2)` as root recursively (`<= 31` nodes).
2. **Algebraic Expression AST Mode:** Triggered whenever input contains operators (`+`, `-`, `*`, `/`, `^`, `(`, `)`) or compact implicit-multiplication terms (e.g., `A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`, `(A+B^C/D*E^F-G*H)`, `A*(B^C+D/(E^F+G/H))-I`, `A-B*C/D+E/F^G+H`, `(A/B-(C/D/E*F)+G/H*I)`, `A+B-(C/D^E+F*H*I/J)`).
   * **Implicit Multiplication Expansion:** Adjacent operands (`BC` -> `B*C`, `DEF` -> `D*E*F`, `2A` -> `2*A`, `A(B+C)` -> `A*(B+C)`, `(A+B)(C+D)` -> `(A+B)*(C+D)`) are automatically expanded cleanly before Shunting-Yard parsing.
   * **Precedence & Associativity:** `^` has precedence `3` (**right-associative**, so `A^B^C` parses as `A^(B^C)`); `*` and `/` have precedence `2` (**left-associative**); `+` and `-` have precedence `1` (**left-associative**).
   * **Output:** Produces full `TreeNodeData` layout coordinates and live step-by-step `TraversalStep[]` telemetry for **Inorder**, **Preorder**, and **Postorder**.

### 5.3 Dashboard Recharts Chart & Search (`SCR-06`, `/dashboard`)

* **Lab Completion Progress Chart (`components/dashboard/LabProgressChart.tsx`):** Uses `recharts` (`ResponsiveContainer`, `LineChart`, `Line`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`) to plot completion percentages (`0%` to `100%`) across learning days for all 5 Case Study labs (`Stack`, `Queue`, `Binary Tree`, `BST`, `Hanoi`). Learners can toggle individual lab series pills (`All`, `Stack`, `Queue`, `Binary Tree`, `BST`, `Hanoi`) and hover for exact percentages. Uses `useSyncExternalStore` so SSR renders cleanly without client hydration mismatches.
* **Dashboard Search:** Live search input on `/dashboard` filters across the 5 Case Study labs and badges, all 15 Guided Challenge Arena tasks (with direct `Launch` links), and Recent Simulation Activity logs.

### 5.4 Global Leaderboard (`SCR-08`, `/leaderboard`)

Combines three persisted views under one hub:
1. **Guided Challenge Arena Leaderboard (`components/leaderboard/ChallengeLeaderboard.tsx`):** Shows leaderboard entries across **all 15 challenges** (Stack, Queue, Binary Tree, BST, Hanoi), Top 3 XP Leaders podium cards, Case Study filter tabs, Difficulty filter pills, 15 individual challenge filter pills, live search box, and ranked score table (Player, Challenge, Case Study, Difficulty, Moves/Steps, Time, XP).
2. **Towers of Hanoi Hall of Fame:** Optimal move & speed rankings filtered by `3` to `7` disks (`/api/scores`).
3. **Community Saved Tree Gallery:** Shared Binary Tree & BST configurations with one-click reload into `/case-studies/binary-tree` or `/case-studies/bst` (`/api/trees`).

---

## 6. Database Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum CaseStudyType {
  STACK_PARKING
  QUEUE_PARKING
  BINARY_TREE
  BST
  TOWERS_OF_HANOI
}

enum ParkingAction {
  ARRIVE
  TEMP_EXIT
  DEPART
  RE_ENTER
  REJECTED
}

model SimulationLog {
  id            String        @id @default(cuid())
  caseStudy     CaseStudyType
  vehicleNumber Int?
  action        ParkingAction
  slotIndex     Int?
  message       String        @db.VarChar(255)
  createdAt     DateTime      @default(now())

  @@index([caseStudy, createdAt(sort: Desc)])
}

model SavedTree {
  id        String        @id @default(cuid())
  treeType  CaseStudyType
  rawInput  String        @db.VarChar(500)
  inorder   String        @db.VarChar(500)
  preorder  String        @db.VarChar(500)
  postorder String        @db.VarChar(500)
  createdAt DateTime      @default(now())

  @@index([treeType, createdAt(sort: Desc)])
}

model HanoiScore {
  id              String   @id @default(cuid())
  playerName      String   @db.VarChar(50)
  diskCount       Int
  movesUsed       Int
  optimalMoves    Int
  durationSeconds Int
  createdAt       DateTime @default(now())

  @@index([diskCount, movesUsed(sort: Asc)])
}

model ChallengeScore {
  id              String        @id @default(cuid())
  playerName      String        @db.VarChar(50)
  challengeId     String        @db.VarChar(60)
  challengeTitle  String        @db.VarChar(120)
  caseStudy       CaseStudyType
  difficulty      String        @db.VarChar(20)
  xpEarned        Int
  durationSeconds Int
  createdAt       DateTime      @default(now())

  @@index([challengeId, xpEarned(sort: Desc), durationSeconds(sort: Asc)])
  @@index([caseStudy, createdAt(sort: Desc)])
}
```

---

## 7. Persistence & API Interface Contracts

All Persistence Layer endpoints validate payloads with Zod (`server/validators.ts`):

* **`POST/GET /api/logs`:** Validates and returns the latest 50 `SimulationLog` audit records filtered by `caseStudy`.
* **`POST/GET /api/trees`:** Validates `rawInput` (`<= 500` chars) and traversal outputs; stores and fetches `SavedTree` records for `SCR-03`, `SCR-04`, and `SCR-08`.
* **`POST/GET /api/scores`:** Validates `diskCount` (`3..7`) and `movesUsed >= 2^diskCount - 1`; returns top 10 Hanoi Hall of Fame entries sorted by `movesUsed ASC, durationSeconds ASC`.
* **`POST/GET /api/challenge-scores`:** Validates `playerName`, `challengeId`, `challengeTitle`, `caseStudy`, `difficulty`, `xpEarned`, and `durationSeconds >= 0`, cross-checking `challengeId`, `caseStudy`, and `xpEarned` against `CHALLENGE_CATALOG` before writing a `ChallengeScore` record. `GET` supports optional `?caseStudy=...`, `?challengeId=...`, and `?difficulty=...` filters and returns up to 50 entries sorted by `xpEarned DESC, durationSeconds ASC, createdAt DESC`.
* **Offline Fallback (`localStorage`):** `useLearnerProgress.ts` persists `playerName`, `challengeCompletions` (with completion timestamps for the Recharts timeline), `offlineChallengeScores`, `offlineLogs`, `offlineTrees`, and `offlineScores` under `dsa_portfolio_cache_v1`.

---

## 8. Feature Test Verification Matrix

| Test ID | Case Study / Feature | Test Input / Scenario | Expected Output | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | CS #1: Stack Parking (Overflow) | Trigger `arrive()` 11 consecutive times | First 10 cars occupy Slots 1 to 10; 11th attempt logs `REJECTED`. | **PASS** |
| **TC-02** | CS #1: Stack Parking (LIFO Exit) | Admit `#1, #2, #3`; trigger `depart(1)` | `#3` & `#2` move to street; `#1` departs; `#2` then `#3` re-enter. | **PASS** |
| **TC-03** | CS #2: Queue Parking (FIFO) | Admit `#1, #2, #3`; trigger `dequeueFront()` | `#1` leaves from Front (`index 0`); `#2` & `#3` shift forward. | **PASS** |
| **TC-04** | CS #3: Balanced Binary Tree | Input Inorder `D, B, E, A, F, C, G` | Balanced tree with root `A`; accurate Inorder, Preorder, Postorder steps. | **PASS** |
| **TC-05** | CS #3: Expression ASTs | Input `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH` | Builds AST respecting precedence & implicit multiplication (`B*C`, `D*E*F`, `G*H`). | **PASS** |
| **TC-06** | CS #4: Binary Search Tree | Input `50, 30, 70, 20, 40, 30` | Ignores duplicate `30`; Inorder sorted `[20, 30, 40, 50, 70]`. | **PASS** |
| **TC-07** | CS #5: Towers of Hanoi | Move Disk `#3` onto `#1`; run `generateOptimalSolution(3)` | Illegal move blocked; auto-solver completes in `7` disk moves (`39` trace steps). | **PASS** |
| **TC-08** | API Zod Validation | `POST /api/scores` (`diskCount: 99`) & `POST /api/challenge-scores` (unknown challenge) | Both rejected (`HTTP 400`); valid challenge score writes cleanly (`HTTP 201`). | **PASS** |
| **TC-09** | 15-Challenge Arena & Leaderboard | Clear any challenge across Stack, Queue, Tree, BST, or Hanoi | `ChallengeGrader` awards XP, records completion timestamp for Recharts, and publishes to `/leaderboard`. | **PASS** |
| **TC-10** | Timeline Scrubber & Shortcuts | Scrub to Step 12; press `Space`, `Left`, `Right`, `R` | Stage jumps immediately and responds to keyboard controls without scrolling. | **PASS** |
