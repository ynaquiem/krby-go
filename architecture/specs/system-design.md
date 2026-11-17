# System Design Specification: DSA Interactive Learning Platform

**Version:** 3.1 (9-Screen Learning Platform, Expression Trees, Recharts Dashboard, 15-Challenge Leaderboard, Passwordless Player Profiles, Hero Landing & Offline Resilience Edition)

**Architecture:** 4-Tier Layered (n-tier) Architecture + Spec-Driven Development (SDD)

**Cross-references:**

* [System Implementation Plan](../plans/system-plan.md)
* [UI Architecture Plan](ui-architecture-plan.md)
* [Project Management](../../project-management.md)

> **Specification Scope:** This document defines the finalized system architecture, layer boundaries, Spec-Driven Development (SDD) data contracts (supporting our 3-Mode Case Study Workbench, Live Memory / Call Stack frames, Synchronized Algorithm Line Tracer, Balanced & Algebraic Expression Binary Trees, Recharts Mastery Progress Chart & Search, and 15-Challenge Auto-Grader + Global Leaderboard), PostgreSQL database schema, API endpoints, deployment topology, and verification test matrix across all 9 routed screens (`SCR-00` to `SCR-08`).
>
> **Version 3.1 additions:** (A) **Passwordless Player Profiles** (browser-generated `clientId`, nickname, deterministic avatar, one personal-best row per player per challenge), (B) **Full-screen Hero** with a live Mini Hanoi preview powered by the real engine, and (C) **Loading, offline and error resilience** (slow-network detection, offline queue with retries, skeleton screens, `loading.tsx`, `error.tsx`, `not-found.tsx`, `global-error.tsx`).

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

1. **Presentation:** The Case Study page calls `evaluateChallenge()` in `ChallengeGrader`, asks `useLearnerProgress` for `ensurePlayerName()` (which silently assigns a guest name such as `AlgoExplorer #47` if the learner never chose one), and submits via `publishChallengeScore()`. `ChallengeStatusBanner` only displays "Playing as <name>" and an `Edit name` button.
2. **Persistence Helper (`lib/submitChallengeScore.ts`):** Sends `POST /api/challenge-scores` through `fetchWithSlowDetection` (`lib/apiClient.ts`) with `{ clientId, playerName, challengeId, challengeTitle, caseStudy, difficulty, xpEarned, movesUsed, durationSeconds }`.
3. **API Validation (`app/api/challenge-scores/route.ts`):** Validates JSON with `challengeScoreSchema` (`server/validators.ts`), looks the challenge up in `CHALLENGE_CATALOG`, returns `HTTP 400` if the study, title, or difficulty differ, and always stores the catalog XP instead of the client's number.
4. **Database (`prisma/schema.prisma`):** `server/upsertPersonalBest.ts` keeps ONE row per `clientId` and `challengeId`. It answers `201 created`, `200 improved`, or `200 kept_best`. If the learner is offline, the request times out, or the database is unreachable (`503`), the payload goes into the offline queue in `localStorage` and is resent later. Resending is safe because the upsert never creates duplicates.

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
| **Presentation Layer** | `app/`, `components/`, `hooks/` | Renders Tactile Neobrutalist UI across 9 screens, full-screen Hero, nickname modal and avatar, Recharts completion rate chart, Search panel, 3-mode switching (`Visualizer`, `Challenge`, `Theory`), animated snapshots, XP/badges, Global Leaderboard, skeleton screens, and the network status banner. | Never implement `.push()`, `.pop()`, expression parsing, tree recursion, challenge grading rules, or SQL queries inside React components. |
| **Business Layer** | `core/dsa/`, `core/types/` | Executes pure DSA rules, validates moves, parses Inorder lists and algebraic expressions (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`), computes SVG coordinates, emits `MemoryFrame[]` and `activeCodeLine` metadata, stores simple accurate mathematical proofs, grades all 15 challenges, validates nicknames, builds guest names, avatar seeds and client IDs (`playerProfile.ts`), and decides whether a new run beats a personal best (`personalBest.ts`). | Zero imports from `react`, `next`, or `@prisma/client`. 100% pure TypeScript. |
| **Persistence Layer** | `app/api/`, `server/`, `lib/` | Validates incoming JSON payloads with Zod (`server/validators.ts`), cross-checks challenge XP/study mappings against `CHALLENGE_CATALOG`, applies personal-best upserts (`server/upsertPersonalBest.ts`), and persists via Prisma (`server/db.ts`). Client helpers in `lib/` (`submitChallengeScore.ts`, `apiClient.ts`) detect slow or failed networks. | Never trust unvalidated client input; enforce string bounds, expression limits, and catalog integrity checks before DB writes. |
| **Database Layer** | `prisma/` | Stores relational records (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`) with indexed timestamps, rankings, and unique personal-best keys (`clientId` + `challengeId` or `diskCount`). | Accessed exclusively through the Persistence Layer Prisma singleton (`server/db.ts`). |

### 1.3 Passwordless Player Profiles (Identity Without Login)

The platform promises **0 Login Walls**. A learner is recognized by a random `clientId` created in the browser, not by an account.

| Item | Rule |
| :--- | :--- |
| **Where it lives** | `localStorage` key `dsa_learner_profile`, read through a `useSyncExternalStore` store (`hooks/learnerStore.ts`). A constant server snapshot keeps server and first client render identical, so there are no hydration warnings. |
| **`clientId`** | UUID v4. Uses `crypto.randomUUID()` when available, otherwise `makeClientId()` (`randomUUID` is undefined on plain `http://`, for example a teammate testing over a LAN). |
| **Nickname** | At least 2 characters, with no maximum length. Letters, numbers, spaces, and `. _ - #` only. The first character must be a letter or number. Checked by `validatePlayerName` in the browser and again by Zod on the server. Long names are shortened only in the display (see Section 5.4), never in storage. |
| **Guest name** | `AlgoExplorer #10` to `AlgoExplorer #99`. Assigned silently the first time a score is submitted if the learner never chose a name. |
| **Avatar** | Derived from `avatarSeed` and the name by `avatarFromSeed` (shape, accent tone, initials). Nothing is uploaded. |
| **Privacy** | `clientId` works like a private card number. It is sent on writes, never returned by any `GET`, and never placed in a URL. `GET` routes compute `isYou` from an `x-client-id` request header. |
| **Dismiss rule** | The welcome modal appears on `/case-studies/*` and `/challenges` only. `Esc` or the backdrop dismisses it for the current tab (`sessionStorage` key `dsa_onboarding_dismissed`). |
| **Rename** | Renaming keeps the same `clientId` and updates the name on every old row of that player (`propagateRename`). |

### 1.4 Offline & Slow-Network Resilience

1. **Detect:** `fetchWithSlowDetection` (`lib/apiClient.ts`) fires `dsa:slow-network` once if a request is still pending after `SLOW_NETWORK_MS = 4000`, aborts at `REQUEST_TIMEOUT_MS = 12000` (error name `TimeoutError`), and fires `dsa:network-ok` on any `res.ok` response.
2. **Tell the learner:** `NetworkStatusBanner` listens to `online`, `offline`, `dsa:slow-network`, `dsa:network-ok`, and `dsa:queue-flushed` and shows one calm message at a time (offline, then slow, then back online).
3. **Never lose a score:** `publishChallengeScore` does not throw on network error, timeout, or `503`. It returns `{ status: 'created', queuedOffline: true }` and the hook stores the payload in the offline queue (`offlineChallengeScores`, `offlineScores`, `offlineTrees`, `offlineLogs`).
4. **Retry:** `flushOfflineQueue()` runs on app start and on the window `online` event with delays of 2s, 4s, 8s, then 30s, at most 5 attempts per session. An item is removed only after a `200` or `201`. It then dispatches `dsa:queue-flushed`.
5. **No duplicates:** Section 7.1 upserts make every resend safe.
6. **Recover from crashes:** `app/error.tsx` (page errors), `app/global-error.tsx` (root layout errors), `app/not-found.tsx` (404), and `app/loading.tsx` (boot screen). Error screens never show `error.message` or a stack trace.

---

## 2. Tools & Technologies

| Category | Tool / Library | Purpose |
| :--- | :--- | :--- |
| **Core Framework** | Next.js 15 (App Router) + React 19 | File-based routing across 9 screens and serverless API routes. |
| **Language** | TypeScript | Enforces Spec-Driven Development contracts across UI, pure DSA engines, and APIs. |
| **UI & Styling** | Tailwind CSS v4 + Lucide React | Tactile Neobrutalism Light & Dark themes and vector SVG icons (zero emojis). |
| **Data Visualization** | Recharts (`recharts`) | Interactive `LineChart` on `SCR-06` (`/dashboard`) tracking completion rates over time for all 5 case study labs. |
| **Animation** | Motion (`motion/react`) | `layoutId` spring transitions for cars, queue slots, tree highlights, Call Stack frames, and Hanoi disks. |
| **Schema Validation** | Zod | Runtime JSON validation blocking invalid disk counts, malformed payloads, invalid nicknames, bad `clientId` values, and forged challenge metadata. Use only APIs that exist in the installed Zod major version. |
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
│   ├── loading.tsx                           # Boot screen (INITIALIZING DSA ENGINE...)
│   ├── error.tsx                             # Page error screen with Retry Connection
│   ├── global-error.tsx                      # Root layout error screen (own html and body)
│   ├── page.tsx                              # SCR-00: Full-screen Hero + Home Hub & Case Study Explorer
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
│   ├── home/
│   │   ├── HeroSection.tsx                   # Full-screen Hero (headline, stats, two CTAs)
│   │   └── MiniHanoiPreview.tsx              # Live 3-disk demo using the real engine and HanoiBoardView
│   ├── leaderboard/
│   │   ├── ChallengeLeaderboard.tsx          # Unified leaderboard table & filters for all 15 challenges ("You" badge)
│   │   ├── HallOfFame.tsx                    # Hanoi Hall of Fame
│   │   └── TreeGallery.tsx                   # Community saved trees
│   ├── layout/                               # Sidebar (profile pill), CaseStudyHeader, ConceptGuideTabs, ShortcutFooterBar, WelcomeNicknameModal
│   ├── ui/                                   # Button, Card, Badge, AvatarBadge, NetworkStatusBanner, SkeletonCard, ExecutionScrubber, MemoryInspectorCard, AlgorithmTracerCard, ChallengeCard, LogTable
│   ├── visualizers/                          # StackGarageView, QueueLaneView, TreeCanvasView, HanoiBoardView, HanoiVictoryModal
│   └── workbench/                            # CaseStudyWorkbench, ChallengeStatusBanner
├── core/                                     # Business Layer: 100% Pure TypeScript
│   ├── types/dsa.types.ts                    # Shared SDD interfaces (incl. LearnerProfile, ScoreSubmissionResult)
│   └── dsa/
│       ├── playerProfile.ts                  # Nickname rules, guest name, avatar seed, clientId fallback (pure)
│       ├── personalBest.ts                   # isBetterRun(next, best) (pure)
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
│   ├── learnerStore.ts                       # useSyncExternalStore profile store (localStorage + sessionStorage flag)
│   └── useLearnerProgress.ts                 # XP, streak, completions timeline, profile access, offline queue + flush
├── lib/
│   ├── submitChallengeScore.ts               # Maps challengeId -> caseStudy, publishes score, queues offline
│   └── apiClient.ts                          # fetchWithSlowDetection: slow and timeout events
├── server/
│   ├── db.ts                                 # Serverless-safe Prisma singleton
│   ├── upsertPersonalBest.ts                 # Personal-best upserts + propagateRename
│   └── validators.ts                         # Zod request & query schemas
└── tests/
    ├── profile.test.ts                       # Nickname, guest name, clientId, avatar, identity store
    ├── personalBest.test.ts                  # isBetterRun table (Section 7.1)
    ├── resilience.test.ts                    # Slow network, timeout, NetworkStatusBanner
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

/** The learner's anonymous identity, stored in the browser only. */
export interface LearnerProfile {
  clientId: string;
  playerName: string;
  avatarSeed: string;
  hasOnboarded: boolean;
}

/** What the server did with a submitted score. */
export type ScoreUpsertStatus = 'created' | 'improved' | 'kept_best';

/** Result returned to the UI after publishing a score. */
export interface ScoreSubmissionResult {
  status: ScoreUpsertStatus;
  queuedOffline: boolean;
}

// Also: ChallengeLeaderboardEntry (and ChallengeScoreRecord) gain an optional `isYou?: boolean`.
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
1. **Guided Challenge Arena Leaderboard (`components/leaderboard/ChallengeLeaderboard.tsx`):** Shows leaderboard entries across **all 15 challenges** (Stack, Queue, Binary Tree, BST, Hanoi), Top 3 XP Leaders podium cards, Case Study filter tabs, Difficulty filter pills, 15 individual challenge filter pills, live search box, and ranked score table (Player, Challenge, Case Study, Difficulty, Moves/Steps, Time, XP). Each player has ONE row per challenge (their personal best). The learner's own rows show a small `You` badge, driven by `isYou` from the API. Because nicknames can be very long, the leaderboard, Hall of Fame, and Tree Gallery shorten names in the display only (`max-w-[220px] truncate`, with the full name in a `title` tooltip) and use `break-words` in card layouts, so long names never stretch the layout. While data loads, the UI shows skeleton shapes (`podium` plus `row`).
2. **Towers of Hanoi Hall of Fame:** Optimal move & speed rankings filtered by `3` to `7` disks (`/api/scores`).
3. **Community Saved Tree Gallery:** Shared Binary Tree & BST configurations with one-click reload into `/case-studies/binary-tree` or `/case-studies/bst` (`/api/trees`).

### 5.5 Player Profile & Personal-Best Helpers (`core/dsa/playerProfile.ts`, `core/dsa/personalBest.ts`)

Both files are 100% pure TypeScript with no React, Next.js, or Prisma imports.

| Export | File | Behavior |
| :--- | :--- | :--- |
| `PLAYER_NAME_MIN` | `playerProfile.ts` | `2`. There is no `PLAYER_NAME_MAX` and no maximum length check. |
| `normalizePlayerName(raw)` | `playerProfile.ts` | Collapses repeated whitespace and trims. |
| `validatePlayerName(raw)` | `playerProfile.ts` | Returns `{ ok: true, name }` or `{ ok: false, error }`. Accepts `Yanah T`, `Jo-Ann_2.0`, `AlgoExplorer #47`. Also accepts names of 21 or more characters (including 150 characters). Rejects `A`, `<b>hi</b>`, emoji, and `-bad`. |
| `makeGuestName(rand?)` | `playerProfile.ts` | `AlgoExplorer #10` (rand `0`) to `AlgoExplorer #99` (rand `0.999999`). |
| `makeAvatarSeed(rand?)` | `playerProfile.ts` | 8 lowercase hex characters. |
| `makeClientId(rand?)` | `playerProfile.ts` | UUID v4 shaped string for browsers without `crypto.randomUUID`. |
| `avatarFromSeed(seed, name)` | `playerProfile.ts` | Deterministic `{ shape, tone, initials }`. Shapes: `circle`, `square`, `diamond`. Guest names always show `AE`. |
| `isBetterRun(next, best)` | `personalBest.ts` | Fewer moves wins. With equal moves (or when either side has no move count) the faster time wins. A tie is not better. |

`Math.random` is a default argument only. Components never call it during render.

### 5.6 Browser Identity Store (`hooks/learnerStore.ts`)

* **Keys:** profile in `dsa_learner_profile`; legacy cache `dsa_portfolio_cache_v1` (read-only, used once to migrate an old `playerName`); tab flag in `sessionStorage` `dsa_onboarding_dismissed`.
* **Snapshot:** `{ isProfileLoaded, profile, isOnboardingOpen, isDismissedThisTab }`.
* **Stable references:** `getServerSnapshot()` returns one module-level constant. `getSnapshot()` returns the same object until the stored string or a UI flag changes, so React never loops.
* **First visit:** an in-memory default profile is built once. It is written to storage by `ensureProfilePersisted()` inside a mount effect, never inside `getSnapshot`.
* **Actions:** `setPlayerNameInStore(name)`, `skipOnboardingInStore()`, `openOnboarding()`, `closeOnboarding()`, `dismissOnboardingForTab()`.
* **Safety:** every storage call is wrapped in `try/catch` (private mode, quota). Corrupt JSON falls back to a fresh default. The `storage` event keeps other tabs in sync.
* **Hook surface (`useLearnerProgress`):** `profile`, `isProfileLoaded`, `isOnboardingOpen`, `setPlayerName`, `skipOnboarding`, `openOnboardingModal`, `closeOnboardingModal`, `ensurePlayerName`, `flushOfflineQueue`, plus all existing XP, streak, completion, and export features.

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
  id         String        @id @default(cuid())
  clientId   String        @db.VarChar(36)
  playerName String
  title      String        @default("Untitled tree") @db.VarChar(60)
  treeType   CaseStudyType
  rawInput   String        @db.VarChar(500)
  inorder    String        @db.VarChar(500)
  preorder   String        @db.VarChar(500)
  postorder  String        @db.VarChar(500)
  createdAt  DateTime      @default(now())

  @@index([treeType, createdAt(sort: Desc)])
  @@index([clientId])
}

model HanoiScore {
  id              String   @id @default(cuid())
  clientId        String   @db.VarChar(36)
  playerName      String
  diskCount       Int
  movesUsed       Int
  optimalMoves    Int
  durationSeconds Int
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([clientId, diskCount])
  @@index([diskCount, movesUsed(sort: Asc)])
}

model ChallengeScore {
  id              String        @id @default(cuid())
  clientId        String        @db.VarChar(36)
  playerName      String
  challengeId     String        @db.VarChar(60)
  challengeTitle  String        @db.VarChar(120)
  caseStudy       CaseStudyType
  difficulty      String        @db.VarChar(20)
  xpEarned        Int
  movesUsed       Int?
  durationSeconds Int
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  @@unique([clientId, challengeId])
  @@index([challengeId, xpEarned(sort: Desc), durationSeconds(sort: Asc)])
  @@index([caseStudy, createdAt(sort: Desc)])
  @@index([clientId])
}
```

**Schema notes (v3.1):**

* `HanoiScore` and `ChallengeScore` keep their existing field names (`movesUsed`, `durationSeconds`). They are not renamed, so tests and TC-08 stay valid. They gain `clientId`, `updatedAt`, and a unique key so each player has ONE personal-best row.
* `playerName` is an unbounded `String` (PostgreSQL `TEXT`) on `SavedTree`, `HanoiScore`, and `ChallengeScore`, because nicknames have no maximum length. The enums, `SimulationLog`, the generator, and the datasource are unchanged.
* **Existing database:** the column type changes from `VARCHAR(50)` to `TEXT`, so run `npx prisma db push` (or apply a migration) on every database that already has these tables, including production.
* After editing the schema run `npx prisma generate`, then `npx prisma db push`. On a DEVELOPMENT database only, add `--force-reset` if existing duplicate rows block the new unique keys.

---

## 7. Persistence & API Interface Contracts

All Persistence Layer endpoints validate payloads with Zod (`server/validators.ts`). Every route exports `runtime = 'nodejs'` and `dynamic = 'force-dynamic'`. Malformed JSON returns `400`. Invalid payloads return `400 { error: 'Invalid payload', details }`. When Prisma cannot connect the route returns `503 { error: 'Database unavailable', fallback: true }`.

**Shared field rules:** `clientId` is a UUID. `playerName` is normalized and checked with `validatePlayerName` (error text is reused in the Zod issue). It has a minimum of 2 characters and no maximum, so a 150-character nickname is accepted. Every `POST` body carries both.

* **`POST/GET /api/logs`:** Validates and returns the latest 50 `SimulationLog` audit records filtered by `caseStudy`.
* **`POST/GET /api/trees`:** Validates `clientId`, `playerName`, `title` (trimmed, 1 to 60 characters, default `Untitled tree`), `rawInput` (`<= 500` chars) and traversal outputs; creates a `SavedTree` record and returns `201`. `GET` never returns `clientId` and sets `isYou` from the `x-client-id` header.
* **`POST/GET /api/scores` (Hanoi):** Validates `diskCount` (`3..7`), `optimalMoves = 2^diskCount - 1`, `movesUsed >= 2^diskCount - 1`, and `durationSeconds` `0..86400`. Upserts by `clientId` + `diskCount` (Section 7.1). `GET` returns the top 10 sorted by `movesUsed ASC, durationSeconds ASC`, with optional `?diskCount=`.
* **`POST/GET /api/challenge-scores`:** Validates `clientId`, `playerName`, `challengeId` (`<= 60`), `challengeTitle` (`<= 120`), `caseStudy`, `difficulty` (`<= 20`), `xpEarned` (integer `>= 0`), optional nullable `movesUsed` (integer `>= 0`), and `durationSeconds` (`0..86400`). The ROUTE then looks `challengeId` up in `CHALLENGE_CATALOG`, returns `400` for an unknown challenge or if `caseStudy`, title, or difficulty differ, and ALWAYS stores `xpEarned` from the catalog (a forged number is ignored). `GET` supports `?caseStudy=`, `?challengeId=`, `?difficulty=`, and `?limit=` (integer `1..200`, default `50`), sorted by `xpEarned DESC, durationSeconds ASC, createdAt DESC`.
* **Offline Fallback (`localStorage`):** `useLearnerProgress.ts` persists `challengeCompletions` (with completion timestamps for the Recharts timeline), `offlineChallengeScores`, `offlineLogs`, `offlineTrees`, and `offlineScores` under `dsa_portfolio_cache_v1`. The learner's name and IDs live in `dsa_learner_profile` (Section 5.6). A queued item is deleted only after `200` or `201`.

### 7.1 Personal-Best Upsert Rules (`server/upsertPersonalBest.ts`)

Exports `upsertChallengeScore(input)`, `upsertHanoiScore(input)`, and `propagateRename(clientId, playerName)`. Both upserts return `{ status, score }`.

**Algorithm (at most 2 attempts):**

1. `findUnique` by `clientId_challengeId` (Hanoi: `clientId_diskCount`).
2. No row: `create`. Status `created`, HTTP `201`.
3. Row exists and `isBetterRun(input, existing)`: update `movesUsed`, `durationSeconds`, `playerName` (challenges also update `xpEarned`, `challengeTitle`, `difficulty`). Status `improved`, HTTP `200`.
4. Otherwise: update ONLY `playerName`. Status `kept_best`, HTTP `200`.
5. If `create` throws Prisma error `P2002` (two tabs submitting at once), run the loop one more time.
6. After every success call `propagateRename`: `updateMany({ where: { clientId, NOT: { playerName } }, data: { playerName } })` on `HanoiScore`, `ChallengeScore`, and `SavedTree`.

**Decision table (`isBetterRun`):**

| Stored best | New run | Status | Why |
| :--- | :--- | :--- | :--- |
| none | any run | `created` (`201`) | First score for this player and challenge. |
| 9 moves, 40s | 7 moves, 60s | `improved` | Fewer moves wins even when slower. |
| 9 moves, 40s | 9 moves, 30s | `improved` | Equal moves, faster time. |
| 9 moves, 40s | 9 moves, 40s | `kept_best` | A tie is not better. |
| 9 moves, 40s | 9 moves, 50s | `kept_best` | Equal moves, slower time. |
| 7 moves, 60s | 11 moves, 10s | `kept_best` | More moves loses even when faster. |
| no moves, 30s | 5 moves, 20s | `improved` | Without a move count on either side, time decides. |
| no moves, 30s | no moves, 40s | `kept_best` | Slower time. |

### 7.2 Response Privacy Contract

* `POST` responses return `{ status, score }` where `score` never includes `clientId`.
* `GET` responses never contain the key `clientId`. The route reads the optional `x-client-id` request header, sets `isYou: row.clientId === header` BEFORE the field is removed (Prisma `select` or a map), and returns the row without `clientId`.
* The browser sends `x-client-id` only on `GET` calls and only in a header, never in a URL or query string.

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
| **TC-11** | Passwordless Player Profile | Clear site data, open `/case-studies/stack-parking`, type `A`, then `Yanah T`, reload, then rename to `Yanah Tarroza` | Modal appears once; `A` shows an error; `Yanah T` is saved; no modal after reload; rename keeps the same `clientId`. | Pending |
| **TC-12** | Personal-Best Upsert | Send the same `clientId` and challenge three times (9 moves, then 7, then 11) | `201 created`, `200 improved`, `200 kept_best`; exactly one row in Prisma Studio; `GET` never shows `clientId`. | Pending |
| **TC-13** | Offline & Slow Network | DevTools Offline, clear a challenge, go Online; repeat with Slow 3G | Offline banner, labs still play, toast says saved on this device; after reconnect exactly one leaderboard row; slow banner after about 4 seconds. | Pending |
| **TC-14** | Hero, Loading & Error Screens | Open `/` at 3 widths; open `/nope`; throttle network; throw a test error | Hero fills the screen and the demo plays; `Launch Learning Lab` opens the modal for a new visitor and only scrolls for a returning one; 404, boot, and error screens appear; `Retry Connection` calls `reset()`. | Pending |