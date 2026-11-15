# System Implementation Plan: DSA Interactive Learning Platform

**Version:** 3.0 (9-Screen Learning Platform, Expression Trees, Recharts Dashboard & 15-Challenge Leaderboard Edition)

**Architecture:** 4-Tier Layered (n-tier) Architecture + Spec-Driven Development (SDD)

**Cross-references:**

* [System Design Specification](../specs/system-design.md)
* [UI Architecture Plan](../specs/ui-architecture-plan.md)
* [Project Management](../../project-management.md)

> **Execution Note:** Follow these ordered implementation tasks across our 5 development phases and Vercel Cloud Deployment checklist (`Section 8`). Every task specifies its owner, exact file targets, architectural rules, and verification checks so the **9-Screen Learning Platform (`SCR-00` to `SCR-08`)**, **3-Mode Case Study Workbench**, **Recharts Dashboard Chart & Search**, **Expression & Balanced Binary Trees**, **Global Leaderboard across all 15 challenges**, and **Tactile Neobrutalism Design System** integrate cleanly.

## 0. How to Use This Plan (Quick Guide)

### 0.1 The 5-step loop for every task

1. **Sync:** `git checkout develop`, `git pull origin develop`, then `git checkout -b <your-branch>`.
2. **Read:** Open the task's target files and the matching types in `core/types/dsa.types.ts`.
3. **Build small:** Make one piece work, save, verify in the browser (`npm run dev`) or Vitest, then continue.
4. **Verify:** `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, and `npm run build` must all pass.
5. **Ship:** Commit, push, open a PR into `develop`, verify the Vercel Preview URL, and merge.

### 0.2 Dependency map

```text
Task 2  dsa.types.ts (Yanah)  ----> unblocks EVERYTHING (do first)
   |-> Task 5 engines + proofs (Vittorio) --> Task 7 wiring CS#1-2 --> Task 10 wiring CS#3-4
   |-> Task 3/4 UI shell + kit (John Patrick, Tricia Mae) --> Task 6, 9, 12, 14
Task 1  repo + CI + Prisma (Yanah) --> Task 8, 11, 13 (APIs & ChallengeScore)
Task 11 TowersOfHanoiGame (Yanah) --> Task 13 Hanoi + Unified Leaderboard wiring
Task 12 HanoiBoardView (John Patrick) --> Task 13
Tasks 1-14 --> Task 15 tests --> Task 16 QA --> Task 17 release
```

### 0.3 Day-by-day milestones

| Day | Goal (by 6 PM) | Proof it works |
| :--- | :--- | :--- |
| 1 (Nov 16) | Repo + CI + Prisma models (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`); SDD types; tokens + 9-screen shell; UI kit; engines CS #1 to #4 (including Expression AST) + simple proofs | CI green; base app running |
| 2 (Nov 17) | Garage/lane views, scrubber, Challenge Arena (`SCR-07`), hooks, CS #1 and #2 wired, `/api/logs`, `ChallengeGrader` (all 15 challenges) | TC-01, TC-02, TC-03, TC-10 |
| 3 (Nov 18) | Tree canvas, memory/tracer cards, Recharts `LabProgressChart` + Search on `SCR-06`, CS #3 and #4 wired, `/api/trees`, Hanoi engine | TC-04, TC-05, TC-06 |
| 4 (Nov 19) | Hanoi board + page, `/api/scores` & `/api/challenge-scores`, unified Global Leaderboard (`SCR-08`), `ChallengeStatusBanner`, Theory & Proof tabs | TC-07, TC-08, TC-09 |
| 5 (Nov 20) | Full Vitest suite, responsive QA at 3 widths across 9 screens, updated docs, merge `develop` to `main` | All TC green on Production |

### 0.4 Definition of Done (applies to every task)

- [ ] Only files listed in the task **Targets** were modified.
- [ ] All 4 checks pass: `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, `npm run build`.
- [ ] Zero `any`, zero `// TODO`, zero emojis in UI strings, zero em dashes in UI copy or documentation.
- [ ] Pure business engines in `core/` have zero React, Next.js, or Prisma imports.

---

## 1. Architectural Rules & Ownership Boundaries

1. **Presentation Layer (`app/`, `components/`, `hooks/`):** Never implement `.push()`, `.pop()`, expression parsing, tree recursion, challenge grading rules, or SQL queries inside React components.
2. **Business Layer (`core/dsa/`, `core/types/`):** Zero imports from `react`, `next`, or `@prisma/client`. All 5 DSA engines, `challengeGrader.ts`, and `presetsAndTheory.ts` remain 100% pure TypeScript.
3. **Persistence Layer (`app/api/`, `server/`, `lib/`):** Validate all incoming JSON payloads with Zod (`server/validators.ts`) before calling Prisma.
4. **Database Layer (`prisma/`):** Accessed exclusively through the Serverless-safe Prisma singleton (`server/db.ts`).

---

## 2. Phase 1: Architecture, Prisma Schema, Tokens & Pure Engines (Day 1, Nov 16)

### Task 1: Repository, CI/CD, Prisma Schema & Vercel Setup

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `vercel.json`, `next.config.ts`, `package.json`, `tsconfig.json`, `prisma/schema.prisma`, `server/db.ts`, `.env.example`, `.gitignore`
* **Implementation Steps:**
  1. Configure `package.json` scripts (`dev`, `build` running `prisma generate && next build`, `start`, `lint`, `typecheck`, `test`, `postinstall`).
  2. Define `SimulationLog`, `SavedTree`, `HanoiScore`, and `ChallengeScore` models in `prisma/schema.prisma`.
  3. Export the `globalThis` Prisma singleton in `server/db.ts`.
* **Done Criteria:** `npx prisma generate` succeeds and CI builds cleanly.

### Task 2: Lock Spec-Driven Development (SDD) Contracts

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `core/types/dsa.types.ts`
* **Implementation Steps:**
  1. Define immutable interfaces for all 5 Case Studies, `WorkbenchMode`, `MemoryFrame`, `StepTraceMetadata`, `ChallengeSpec`, `ChallengeCompletionRecord`, `ChallengeLeaderboardEntry`, and `TheoryGuideContent`.
* **Done Criteria:** `npx tsc --noEmit` passes with zero errors across the workspace.

### Task 3: Tactile Neobrutalism Tokens, 9-Screen Shell & Home Hub

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Targets:** `app/globals.css`, `app/layout.tsx`, `app/page.tsx` (`SCR-00`), `app/not-found.tsx`, `components/layout/Sidebar.tsx`, `components/layout/CaseStudyHeader.tsx`
* **Implementation Steps:**
  1. Define Tactile Neobrutalism tokens in `app/globals.css` (`Light` Warm Editorial Paper & `Dark` Midnight Brutalist Workbench).
  2. Build the Collapsible Sidebar (`Sidebar.tsx`) linking cleanly to the 4 Hubs (`SCR-00`, `SCR-06`, `SCR-07`, `SCR-08`) and 5 Case Study Labs (`SCR-01` to `SCR-05`) with zero deleted placeholder routes.
  3. Build `CaseStudyHeader.tsx` with the 3-mode switcher (`Algorithm Visualizer`, `Interactive Challenge`, `Theory & Proof`) and complexity pills.
  4. Build `app/page.tsx` (`SCR-00`) with simple, welcoming learner descriptions and zero em dashes.
* **Done Criteria:** All 9 navigation links resolve without 404 across `375px`, `768px`, and `1440px` in Light and Dark modes.

### Task 4: Reusable UI Primitives, Shortcut Footer & Challenge Banner

* **Owner:** Tricia Mae Florendo (UI/UX Designer)
* **Targets:** `components/ui/Button.tsx`, `components/ui/Card.tsx`, `components/ui/Badge.tsx`, `components/ui/LogTable.tsx`, `components/layout/ShortcutFooterBar.tsx`, `components/workbench/CaseStudyWorkbench.tsx`, `components/workbench/ChallengeStatusBanner.tsx`
* **Implementation Steps:**
  1. Build Neobrutalist `Button`, `Card`, `Badge`, and `LogTable` primitives using crisp `lucide-react` SVG icons (no emojis).
  2. Build `ShortcutFooterBar.tsx` with `Space`, `Left`, `Right`, `R` keycaps and the `View Mathematical Proof` modal trigger (`MOD-02`).
  3. Build `ChallengeStatusBanner.tsx` so learners can view the active Guided Challenge objective, XP reward, Cleared state, and edit their Leaderboard Player Name inline.
* **Done Criteria:** Every Case Study page composes `CaseStudyWorkbench`, `ChallengeStatusBanner`, and `ShortcutFooterBar` cleanly.

### Task 5: Pure Business Layer Engines (CS #1 to #4) & Simple Mathematical Proofs

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `core/dsa/parkingStack.ts`, `core/dsa/parkingQueue.ts`, `core/dsa/binaryTree.ts`, `core/dsa/binarySearchTree.ts`, `core/dsa/presetsAndTheory.ts`
* **Implementation Steps:**
  1. Implement `ParkingStackManager` and `ParkingQueueManager` with `maxCapacity = 10` and immutable `ParkingStepSnapshot[]` generation.
  2. Implement `BinaryTreeBuilder` supporting both **Balanced Inorder Sequences** (`D, B, E, A, F, C, G`) AND **Algebraic Expression ASTs** with Shunting-Yard precedence (`^` right-associative, `*`/`/` left-associative, `+`/`-` left-associative, parentheses) plus **implicit multiplication expansion** so expressions like `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH` parse accurately.
  3. Implement `BinarySearchTreeBuilder` (`left < root < right`, duplicate rejection, sorted Inorder output).
  4. Populate `presetsAndTheory.ts` with clear analogies, line-by-line code tracers, expression presets (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`), and accurate, easy-to-follow step-by-step mathematical proofs without em dashes.
* **Done Criteria:** Zero React/Next/Prisma imports in `core/`; unit tests pass for balanced trees, expression trees, BST, stack, and queue.

---

## 3. Phase 2: Iteration 1 - Linear Structures, Scrubber & Challenge Arena (Day 2, Nov 17)

### Task 6: Garage/Lane Visualizers, Scrubber & 15-Challenge Arena UI

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Targets:** `components/visualizers/StackGarageView.tsx`, `components/visualizers/QueueLaneView.tsx`, `components/ui/ExecutionScrubber.tsx`, `components/ui/ChallengeCard.tsx`, `app/challenges/page.tsx` (`SCR-07`)
* **Implementation Steps:**
  1. Build `StackGarageView.tsx` (10-slot LIFO alley + temporary holding street) and `QueueLaneView.tsx` (10-slot FIFO lane).
  2. Build `ExecutionScrubber.tsx` (`Step 0 / N` range slider, `0.5x` to `3x` speed pills, `Reset`, `Prev`, `Play/Pause`, `Next`).
  3. Build `app/challenges/page.tsx` (`SCR-07`) displaying all 15 filterable challenges (`Beginner`, `Intermediate`, `Boss`) with direct links into each lab's Interactive Challenge mode.
* **Done Criteria:** Visualizers reflect snapshot props cleanly across mobile and desktop widths.

### Task 7: Playback, Keyboard, Learner Progress Hooks & CS #1/#2 Wiring

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `hooks/useVisualizerPlayer.ts`, `hooks/useKeyboardShortcuts.ts`, `hooks/useLearnerProgress.ts`, `app/case-studies/stack-parking/page.tsx` (`SCR-01`), `app/case-studies/queue-parking/page.tsx` (`SCR-02`)
* **Implementation Steps:**
  1. Implement `useVisualizerPlayer.ts`, `useKeyboardShortcuts.ts`, and `useLearnerProgress.ts` (tracking `playerName`, XP, streak, dated `challengeCompletions`, and offline caches for logs, trees, Hanoi scores, and challenge scores).
  2. Wire `stack-parking/page.tsx` and `queue-parking/page.tsx` across all 3 modes (`Visualizer`, `Challenge`, `Theory`), publishing challenge completions via `publishChallengeScore`.
* **Done Criteria:** **TC-01**, **TC-02**, **TC-03**, and **TC-10** pass end-to-end.

### Task 8: Parking Logs API & 15-Challenge Auto-Grader

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `server/validators.ts`, `app/api/logs/route.ts`, `core/dsa/challengeGrader.ts`
* **Implementation Steps:**
  1. Implement Zod `parkingLogSchema` and `POST/GET /api/logs`.
  2. Implement `CHALLENGE_CATALOG` (15 challenges, 3 per case study) and `evaluateChallenge()` in `challengeGrader.ts`.
* **Done Criteria:** Invalid log payloads return `HTTP 400`; all 15 challenge graders pass unit tests.

---

## 4. Phase 3: Iteration 2 - Trees, Memory/Tracer Cards & Recharts Dashboard (Day 3, Nov 18)

### Task 9: Memory Card, Tracer Card, Tree Canvas, Recharts Chart & Dashboard Search

* **Owner:** Tricia Mae Florendo (UI/UX Designer)
* **Targets:** `components/ui/MemoryInspectorCard.tsx`, `components/ui/AlgorithmTracerCard.tsx`, `components/visualizers/TreeCanvasView.tsx`, `components/dashboard/LabProgressChart.tsx`, `app/dashboard/page.tsx` (`SCR-06`)
* **Implementation Steps:**
  1. Build `MemoryInspectorCard.tsx` and `AlgorithmTracerCard.tsx`.
  2. Build `TreeCanvasView.tsx` with responsive SVG `viewBox` and dynamic height (`Math.max(380, maxY + 60)`) so deep expression ASTs render cleanly without vertical clipping.
  3. Build `LabProgressChart.tsx` using **Recharts** (`ResponsiveContainer`, `LineChart`, `Line`, `XAxis`, `YAxis`, `CartesianGrid`, `Tooltip`) showing completion percentages (`0%` to `100%`) over time for all 5 case study labs (`Stack`, `Queue`, `Binary Tree`, `BST`, `Hanoi`) with toggle pills.
  4. Add real-time Search to `app/dashboard/page.tsx` (`SCR-06`) filtering Case Study labs/badges, all 15 Guided Challenge Arena tasks, and Recent Simulation Activity.
* **Done Criteria:** Recharts line chart and Dashboard search render without hydration warnings across all viewports.

### Task 10: Binary Tree & BST 3-Mode Case Study Wiring

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `app/case-studies/binary-tree/page.tsx` (`SCR-03`), `app/case-studies/bst/page.tsx` (`SCR-04`)
* **Implementation Steps:**
  1. Wire `buildBinaryTreeFromInorder` (supporting both Balanced Inorder and Algebraic Expression ASTs with mode badge indicator) and `buildBinarySearchTree` across all 3 modes, `?treeId=` query loading, duplicate alerts, `POST /api/trees`, and `publishChallengeScore`.
* **Done Criteria:** **TC-04**, **TC-05**, and **TC-06** pass end-to-end.

### Task 11: Saved Trees API & Towers of Hanoi Pure Engine

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `server/validators.ts`, `app/api/trees/route.ts`, `core/dsa/towersOfHanoi.ts`
* **Implementation Steps:**
  1. Implement `POST/GET /api/trees` with Zod validation (`rawInput <= 500` chars).
  2. Implement `TowersOfHanoiGame` enforcing `r1 < r2`, generating `2^N - 1` moves and Call Stack activation frames.
* **Done Criteria:** `TowersOfHanoiGame` passes optimal move count (`2^N - 1`) and 39-step trace tests for `N = 3`.

---

## 5. Phase 4: Iteration 3 - Hanoi Workbench, 15-Challenge Leaderboard & Proofs (Day 4, Nov 19)

### Task 12: Towers of Hanoi 3-Peg Board & Victory Modal

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Targets:** `components/visualizers/HanoiBoardView.tsx`, `components/visualizers/HanoiVictoryModal.tsx`
* **Implementation Steps:**
  1. Build the 3-peg interactive board (`Peg A`, `Peg B`, `Peg C`) with `3 <= N <= 7` proportional disks, click-to-move highlights, illegal move banner, and Victory Modal pre-filled with the learner's saved name.
* **Done Criteria:** Smooth `motion` `layoutId` transitions and immediate feedback for illegal drops.

### Task 13: Hanoi Workbench, `/api/challenge-scores` & Global Leaderboard Wiring

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `app/case-studies/hanoi/page.tsx` (`SCR-05`), `app/leaderboard/page.tsx` (`SCR-08`), `app/api/scores/route.ts`, `app/api/challenge-scores/route.ts`, `lib/submitChallengeScore.ts`, `server/validators.ts`
* **Implementation Steps:**
  1. Wire `hanoi/page.tsx` across all 3 modes, publishing both `/api/scores` (Hall of Fame) and `/api/challenge-scores` when solving Guided Challenges.
  2. Implement `POST/GET /api/challenge-scores` validating `challengeId`, `caseStudy`, and `xpEarned` against `CHALLENGE_CATALOG`.
  3. Build `lib/submitChallengeScore.ts` (`publishChallengeScore`) with offline `localStorage` fallback.
* **Done Criteria:** **TC-07**, **TC-08**, and **TC-09** pass end-to-end.

### Task 14: Unified Global Leaderboard UI & Accurate Simple Proofs

* **Owner:** Tricia Mae Florendo (UI/UX Designer)
* **Targets:** `components/layout/ConceptGuideTabs.tsx`, `components/leaderboard/ChallengeLeaderboard.tsx`, `app/leaderboard/page.tsx` (`SCR-08`)
* **Implementation Steps:**
  1. Render `ConceptGuideTabs.tsx` (`Theory & Proof` mode) using the verified analogies, invariants, complexity tables, and step-by-step mathematical proofs in `presetsAndTheory.ts`.
  2. Build `ChallengeLeaderboard.tsx` displaying scores across **all 15 Guided Challenge Arena challenges** (with Top 3 XP Leaders, Case Study filter, Difficulty filter, 15 challenge filter pills, and search) alongside Hanoi Hall of Fame and Community Saved Tree Gallery on `app/leaderboard/page.tsx`.
* **Done Criteria:** All 9 platform screens (`SCR-00` to `SCR-08`) are complete, responsive, and easy for learners to understand.

---

## 6. Phase 5: Verification, Testing & Release (Day 5, Nov 20)

### Task 15: Automated Unit, Challenge Grader & API Test Suite

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `tests/parking.test.ts`, `tests/trees.test.ts`, `tests/hanoi.test.ts`, `tests/challenges.test.ts`, `tests/api.test.ts`
* **Implementation Steps:**
  1. Test all Stack/Queue invariants, Balanced Inorder trees, Algebraic Expression ASTs (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`, and textbook expressions), BST duplicate rejection, Hanoi call stack traces, all 15 challenge graders, and Zod `400`/`201` boundaries on `/api/scores` and `/api/challenge-scores`.
  2. Run `npx vitest run` and confirm 100% pass rate.
* **Done Criteria:** Zero failing assertions across every test suite.

### Task 16: Responsive Viewport, Copy Clarity & Accessibility QA

* **Owners:** John Patrick Buslon & Tricia Mae Florendo (UI/UX Designers)
* **Targets:** All 9 screens (`SCR-00` to `SCR-08`), `app/globals.css`
* **Implementation Steps:**
  1. Audit all 9 screens in Light and Dark modes at `375px`, `768px`, and `1440px`.
  2. Verify zero emojis, zero em dashes, simple learner-facing descriptions, and clear contrast.
* **Done Criteria:** Zero horizontal overflow, crisp keyboard focus rings, and zero console errors.

### Task 17: Final Repository Docs & Production Verification

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `README.md`, `project-management.md`, `architecture/`
* **Implementation Steps:**
  1. Sync `README.md`, `project-management.md`, and all `architecture/` spec files with the finalized 9-screen architecture, Recharts Dashboard, Dashboard Search, Expression AST parser, 15-challenge Global Leaderboard, and accurate simple mathematical proofs.
  2. Run static checks, TypeScript check (`npx tsc --noEmit`), Vitest (`npx vitest run`), ESLint (`npm run lint`), and production build (`npm run build`).
* **Done Criteria:** Every automated check and test passes cleanly.

---

## 7. Feature Test Verification Matrix

| Test ID | Case Study / Feature | Test Input / Scenario | Expected Output | Status |
| :--- | :--- | :--- | :--- | :--- |
| **TC-01** | CS #1: Stack Parking (Overflow) | Trigger `arrive()` 11 consecutive times | First 10 cars occupy Slots 1 to 10; 11th logs `REJECTED`. | **PASS** |
| **TC-02** | CS #1: Stack Parking (LIFO Exit) | Admit `#1, #2, #3`; trigger `depart(1)` | `#3` & `#2` move to street; `#1` exits; `#2` & `#3` re-enter. | **PASS** |
| **TC-03** | CS #2: Queue Parking (FIFO) | Admit `#1, #2, #3`; trigger `dequeueFront()` | `#1` leaves Front (`index 0`); `#2` & `#3` shift forward. | **PASS** |
| **TC-04** | CS #3: Balanced Binary Tree | Input Inorder `D, B, E, A, F, C, G` | Balanced tree with root `A`; exact Inorder, Preorder, Postorder. | **PASS** |
| **TC-05** | CS #3: Expression ASTs | Input `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH` | Parses precedence + implicit multiplication accurately and produces AST traversals. | **PASS** |
| **TC-06** | CS #4: Binary Search Tree | Input `50, 30, 70, 20, 40, 30` | Ignores duplicate `30`; Inorder sorted `[20, 30, 40, 50, 70]`. | **PASS** |
| **TC-07** | CS #5: Towers of Hanoi | Move Disk `#3` onto `#1`; solve `N = 3` | Blocks illegal move; auto-solver runs 7 moves / 39 trace steps. | **PASS** |
| **TC-08** | Zod Validation & Challenge API | `POST /api/scores` (`diskCount: 99`) & `POST /api/challenge-scores` | Invalid rejected (`HTTP 400`); valid score saved (`HTTP 201`). | **PASS** |
| **TC-09** | 15-Challenge Grader & Leaderboard | Complete any challenge across all 5 Case Studies | Awards XP, records dated completion for Recharts chart, shows on `/leaderboard`. | **PASS** |
| **TC-10** | Scrubber & Shortcuts | Scrub to Step 12; press `Space`, `Left`, `Right`, `R` | Jumps to step and toggles playback/reset without page scroll. | **PASS** |

---

## 8. Complete Vercel Hosting & Deployment Guide

1. **Environment Variables:** Set pooled `DATABASE_URL` and non-pooled `DIRECT_URL` in Vercel Project Settings (`Production`, `Preview`, `Development`).
2. **Build Command:** `npx prisma generate && npm run build`.
3. **Post-Deployment Checklist:**
   * All 9 screens (`SCR-00` to `SCR-08`: `/`, `/case-studies/stack-parking`, `/case-studies/queue-parking`, `/case-studies/binary-tree`, `/case-studies/bst`, `/case-studies/hanoi`, `/dashboard`, `/challenges`, `/leaderboard`) load and survive `F5` refresh with zero 404/500 errors.
   * Recharts completion chart renders accurately and Dashboard Search filters live across labs, challenges, and activity.
   * All 15 challenges grade cleanly, publish to `/api/challenge-scores` (or fallback offline to `localStorage`), and appear on `/leaderboard`.
   * Zero horizontal overflow at `375px`, `768px`, and `1440px` in Light and Dark modes.