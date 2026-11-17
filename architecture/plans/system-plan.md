# System Implementation Plan: DSA Interactive Learning Platform

**Version:** 3.1 (9-Screen Learning Platform, Expression Trees, Recharts Dashboard, 15-Challenge Leaderboard, Passwordless Player Profiles, Hero Landing & Offline Resilience Edition)

**Architecture:** 4-Tier Layered (n-tier) Architecture + Spec-Driven Development (SDD)

**Cross-references:**

* [System Design Specification](../specs/system-design.md)
* [UI Architecture Plan](../specs/ui-architecture-plan.md)
* [Project Management](../../project-management.md)

> **Execution Note:** Follow these ordered implementation tasks across our 5 development phases and Vercel Cloud Deployment checklist (`Section 8`). Every task specifies its owner, exact file targets, architectural rules, and verification checks so the **9-Screen Learning Platform (`SCR-00` to `SCR-08`)**, **3-Mode Case Study Workbench**, **Recharts Dashboard Chart & Search**, **Expression & Balanced Binary Trees**, **Global Leaderboard across all 15 challenges**, **Passwordless Player Profiles (Feature A)**, **Full-screen Hero with live Mini Hanoi demo (Feature B)**, **Loading, offline and error resilience (Feature C)**, and **Tactile Neobrutalism Design System** integrate cleanly. Tasks 18 to 26 add the version 3.1 features.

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
Task 18 schema + validators + personal-best API (Yanah) --> Task 19 apiClient + submitChallengeScore (Yanah)
Task 2  types + Task 18 --> Task 20 learnerStore + hook (Vittorio) --> Task 21 modal + sidebar pill (John Patrick)
Task 20 --> Task 22 AvatarBadge + Victory Modal (Tricia Mae)
Task 11 engine + Task 12 board --> Task 23 Hero + Mini Hanoi (John Patrick)
Task 19 --> Task 25 NetworkStatusBanner + skeletons (Tricia Mae); Task 24 loading/error screens (John Patrick)
Tasks 18-25 --> Task 26 tests (Vittorio)
Tasks 1-14 and 18-26 --> Task 15 tests --> Task 16 QA --> Task 17 release
```

### 0.3 Day-by-day milestones

| Day | Goal (by 6 PM) | Proof it works |
| :--- | :--- | :--- |
| 1 (Nov 16) | Repo + CI + Prisma models (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`); SDD types; tokens + 9-screen shell; UI kit; engines CS #1 to #4 (including Expression AST) + simple proofs | CI green; base app running |
| 2 (Nov 17) | Garage/lane views, scrubber, Challenge Arena (`SCR-07`), hooks, CS #1 and #2 wired, `/api/logs`, `ChallengeGrader` (all 15 challenges) | TC-01, TC-02, TC-03, TC-10 |
| 3 (Nov 18) | Tree canvas, memory/tracer cards, Recharts `LabProgressChart` + Search on `SCR-06`, CS #3 and #4 wired, `/api/trees`, Hanoi engine | TC-04, TC-05, TC-06 |
| 4 (Nov 19) | Hanoi board + page, `/api/scores` & `/api/challenge-scores`, unified Global Leaderboard (`SCR-08`), `ChallengeStatusBanner`, Theory & Proof tabs | TC-07, TC-08, TC-09 |
| 5 (Nov 20) | Full Vitest suite, responsive QA at 3 widths across 9 screens, updated docs, merge `develop` to `main` | All TC green on Production |

**Version 3.1 schedule (profiles, Hero, resilience):** Day 2 Tasks 18 and 19 (data side) and Task 20 (store); Day 3 Tasks 21, 22, and 25 (modal, avatar, banner, skeletons); Day 4 Tasks 23 and 24 (Hero, loading and error screens) and Task 26 (tests); Day 5 runs TC-11 to TC-14 with the rest of QA.

### 0.4 Definition of Done (applies to every task)

- [ ] Only files listed in the task **Targets** were modified.
- [ ] All 4 checks pass: `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, `npm run build`.
- [ ] Zero `any`, zero `// TODO`, zero emojis in UI strings, zero em dashes in UI copy or documentation.
- [ ] Pure business engines in `core/` have zero React, Next.js, or Prisma imports.
- [ ] Token classes only (`bg-surface`, `border-ink`, `shadow-brutal-md`). No `dark:` color classes, raw hex colors, or arbitrary shadow values.
- [ ] Nothing reads `localStorage`, `sessionStorage`, or `navigator`, or calls `Math.random` or `Date.now`, during render. Browser storage is wrapped in `try/catch`.
- [ ] Every animation respects `prefers-reduced-motion`.

---

## 1. Architectural Rules & Ownership Boundaries

1. **Presentation Layer (`app/`, `components/`, `hooks/`):** Never implement `.push()`, `.pop()`, expression parsing, tree recursion, challenge grading rules, or SQL queries inside React components.
2. **Business Layer (`core/dsa/`, `core/types/`):** Zero imports from `react`, `next`, or `@prisma/client`. All 5 DSA engines, `challengeGrader.ts`, and `presetsAndTheory.ts` remain 100% pure TypeScript.
3. **Persistence Layer (`app/api/`, `server/`, `lib/`):** Validate all incoming JSON payloads with Zod (`server/validators.ts`) before calling Prisma. Never return `clientId` from a `GET`. Take XP and challenge metadata from `CHALLENGE_CATALOG`, never from the client.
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
* **Targets:** `app/globals.css`, `app/layout.tsx`, `app/page.tsx` (`SCR-00`), `app/not-found.tsx`, `components/layout/Sidebar.tsx`, `components/layout/CaseStudyHeader.tsx` (version 3.1 extends `Sidebar.tsx`, `app/layout.tsx`, `app/page.tsx`, and `app/not-found.tsx` in Tasks 21, 23, and 24)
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
  3. Build `ChallengeStatusBanner.tsx` so learners can view the active Guided Challenge objective, XP reward, Cleared state, and their Leaderboard name ("Playing as <name>" with an `Edit name` button that opens the nickname modal, see Task 21).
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
  1. Implement `useVisualizerPlayer.ts`, `useKeyboardShortcuts.ts`, and `useLearnerProgress.ts` (tracking XP, streak, dated `challengeCompletions`, and offline caches for logs, trees, Hanoi scores, and challenge scores; the player profile now comes from `hooks/learnerStore.ts`, see Task 20).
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
  1. Build the 3-peg interactive board (`Peg A`, `Peg B`, `Peg C`) with `3 <= N <= 7` proportional disks, click-to-move highlights, illegal move banner, and Victory Modal that shows "Submitting as <name>" with a `Change` button (see Task 22).
* **Done Criteria:** Smooth `motion` `layoutId` transitions and immediate feedback for illegal drops.

### Task 13: Hanoi Workbench, `/api/challenge-scores` & Global Leaderboard Wiring

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `app/case-studies/hanoi/page.tsx` (`SCR-05`), `app/leaderboard/page.tsx` (`SCR-08`), `app/api/scores/route.ts`, `app/api/challenge-scores/route.ts`, `lib/submitChallengeScore.ts`, `server/validators.ts`
* **Implementation Steps:**
  1. Wire `hanoi/page.tsx` across all 3 modes, publishing both `/api/scores` (Hall of Fame) and `/api/challenge-scores` when solving Guided Challenges.
  2. Implement `POST/GET /api/challenge-scores` validating `challengeId`, `caseStudy`, and `xpEarned` against `CHALLENGE_CATALOG` (extended in Task 18 with personal-best upserts).
  3. Build `lib/submitChallengeScore.ts` (`publishChallengeScore`) with offline `localStorage` fallback (extended in Task 19 with `clientId`, personal-best statuses, and queueing).
* **Done Criteria:** **TC-07**, **TC-08**, and **TC-09** pass end-to-end.

### Task 14: Unified Global Leaderboard UI & Accurate Simple Proofs

* **Owner:** Tricia Mae Florendo (UI/UX Designer)
* **Targets:** `components/layout/ConceptGuideTabs.tsx`, `components/leaderboard/ChallengeLeaderboard.tsx`, `app/leaderboard/page.tsx` (`SCR-08`)
* **Implementation Steps:**
  1. Render `ConceptGuideTabs.tsx` (`Theory & Proof` mode) using the verified analogies, invariants, complexity tables, and step-by-step mathematical proofs in `presetsAndTheory.ts`.
  2. Build `ChallengeLeaderboard.tsx` displaying scores across **all 15 Guided Challenge Arena challenges** (with Top 3 XP Leaders, Case Study filter, Difficulty filter, 15 challenge filter pills, and search) alongside Hanoi Hall of Fame and Community Saved Tree Gallery on `app/leaderboard/page.tsx`.
* **Done Criteria:** All 9 platform screens (`SCR-00` to `SCR-08`) are complete, responsive, and easy for learners to understand.

---

## 5.1 Phase 4b: Version 3.1 Features (Profiles, Hero & Resilience)

### Task 18: Data Contracts, Schema, Validators & Personal-Best API (Feature A, data side)

* **Owner:** Yanah Tarroza (Lead Developer). `core/dsa/playerProfile.ts` is owned by Vittorio and created by Yanah for this task (touched by Yanah).
* **Branch / commit:** `core/identity-personal-best-api` / `feat: add clientId personal-best upserts, nickname validation, and offline-aware API client`
* **Targets:** `core/types/dsa.types.ts`, `core/dsa/playerProfile.ts`, `core/dsa/personalBest.ts`, `prisma/schema.prisma`, `server/validators.ts`, `server/upsertPersonalBest.ts`, `app/api/scores/route.ts`, `app/api/challenge-scores/route.ts`, `app/api/trees/route.ts`
* **Implementation Steps:**
  1. Add `LearnerProfile`, `ScoreUpsertStatus`, `ScoreSubmissionResult`, and optional `isYou` to the leaderboard types.
  2. Add the two pure helper files (System Design Section 5.5).
  3. Update the three Prisma models (`clientId`, `updatedAt`, unique keys, `SavedTree.title`) and change `playerName` to an unbounded `String` (TEXT). Run `npx prisma generate` then `npx prisma db push` (an existing database needs this to alter the `playerName` columns).
  4. Add `clientIdSchema`, `playerNameSchema`, the new `challengeScoreSchema`, `scoreSchema`, `treeSchema`, and the `limit` query schema. Detect the installed Zod major version and use only APIs that exist in it.
  5. Implement `upsertChallengeScore`, `upsertHanoiScore`, and `propagateRename` exactly as System Design Section 7.1 (with the `P2002` retry).
  6. Update the three routes: `201 created` or `200 improved` or `200 kept_best`, `503` fallback, no `clientId` in any response, `isYou` from the `x-client-id` header, `runtime = 'nodejs'`, `dynamic = 'force-dynamic'`.
* **Done Criteria:** `npx prisma generate`, `npx tsc --noEmit`, and `npx vitest run` pass. **TC-08** and **TC-12** pass.

### Task 19: Network-Aware API Client & Score Publishing (Feature A and C)

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `lib/apiClient.ts`, `lib/submitChallengeScore.ts`
* **Implementation Steps:**
  1. Build `fetchWithSlowDetection` with `SLOW_NETWORK_MS = 4000`, `REQUEST_TIMEOUT_MS = 12000`, the `dsa:slow-network` and `dsa:network-ok` events, an `AbortController`, and a `window` guard. The optional `clientId` is sent only as an `x-client-id` header on `GET` calls.
  2. Update `publishChallengeScore` to take `{ profile, challenge, movesUsed, durationSeconds }` with an already resolved `playerName`, return `ScoreSubmissionResult`, and never throw. On network error, timeout, or `503` it returns `{ status: 'created', queuedOffline: true }` and calls `onQueue(payload)`.
  3. Export `toCaseStudyType(slug)` as the single mapping from slug to `CaseStudyType`.
* **Done Criteria:** Resilience tests in Task 26 pass. No unhandled promise rejection when the network is off.

### Task 20: Browser Identity Store & Learner Progress Hook (Feature A, browser side)

* **Owner:** Vittorio Polo (Developer)
* **Branch:** `core/profile-store-hook`
* **Targets:** `hooks/learnerStore.ts`, `hooks/useLearnerProgress.ts`
* **Implementation Steps:**
  1. Build the `useSyncExternalStore` store described in System Design Section 5.6 (constant server snapshot, stable `getSnapshot`, `ensureProfilePersisted`, legacy migration, `storage` event, `try/catch` everywhere).
  2. Extend `useLearnerProgress` with the profile surface (`profile`, `isProfileLoaded`, `isOnboardingOpen`, `setPlayerName`, `skipOnboarding`, `openOnboardingModal`, `closeOnboardingModal`, `ensurePlayerName`) and keep every existing export.
  3. Add `flushOfflineQueue()` (delays 2s, 4s, 8s, then 30s, at most 5 attempts per session, removal only after `200` or `201`, then dispatch `dsa:queue-flushed`). Run it on app start and on the `online` event.
* **Done Criteria:** Store tests in `tests/profile.test.ts` pass. No hydration warning in the console.

### Task 21: Welcome Nickname Modal, Sidebar Profile Pill & Banner Update (Feature A, UI)

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Branch:** `ui/nickname-modal-sidebar-pill`
* **Targets:** `components/layout/WelcomeNicknameModal.tsx`, `components/layout/Sidebar.tsx`, `app/layout.tsx`, `components/workbench/ChallengeStatusBanner.tsx`, and the five case study pages (props only: `playerName={profile.playerName || 'Guest'}`, `onEditName={openOnboardingModal}`; each page is owned by Vittorio or Yanah, so mark them touched by John Patrick)
* **Implementation Steps:**
  1. Build `WelcomeNicknameModal` on the existing `Modal` (UI Architecture Section 13.3). It returns `null` until `isProfileLoaded`, emits `dsa:onboarding-complete` on success, and shows toast `NOTIF-06`.
  2. Add the profile pill to `Sidebar` and to the mobile drawer (UI Architecture Section 13.4).
  3. Mount the modal once inside `ToastProvider` in `app/layout.tsx`.
  4. Replace the editable name input in `ChallengeStatusBanner` with "Playing as <name>" and `Edit name`. New props: `challenge`, `isCompleted`, `playerName`, `onEditName`.
* **Done Criteria:** **TC-11** passes.

### Task 22: Avatar Badge & Victory Modal Update (Feature A, UI)

* **Owner:** Tricia Mae Florendo (UI/UX Designer)
* **Branch:** `ui/avatar-badge`
* **Targets:** `components/ui/AvatarBadge.tsx`, `components/visualizers/HanoiVictoryModal.tsx`
* **Implementation Steps:**
  1. Build `AvatarBadge` (`seed`, `name`, `size`, optional `label`) using `avatarFromSeed`.
  2. Update `HanoiVictoryModal` to show "Submitting as <name>" with a `Change` text button. The submit callback no longer receives a name. The page calls `ensurePlayerName()`.
* **Done Criteria:** Avatar looks the same in Light and Dark themes (token fills, ink text). Victory modal has no free text input.

### Task 23: Full-Screen Hero with Live Mini Hanoi Demo (Feature B)

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Branch / commit:** `ui/hero-landing` / `ui: add full-screen Hero with live Mini Hanoi preview`
* **Targets:** `components/home/MiniHanoiPreview.tsx`, `components/home/HeroSection.tsx`, `app/page.tsx`
* **Implementation Steps:**
  1. Build `MiniHanoiPreview` from `TowersOfHanoiGame.generateOptimalSolution(3)` frames and the existing `HanoiBoardView`. No Hanoi rules inside the component.
  2. Build `HeroSection` (UI Architecture Section 13.2) and render it first on `app/page.tsx`. Wrap the existing case study cards in `<section id="case-studies-grid" className="scroll-mt-20">`.
  3. `Launch Learning Lab` scrolls for a returning learner. For a new learner it opens the nickname modal and scrolls after `dsa:onboarding-complete`.
  4. Day 1 fallback: if the engine or board is not merged yet, ship a static three-disk drawing with the same frame and caption so the live version drops in without changing `HeroSection`.
* **Done Criteria:** Hero fills the viewport at `375px`, `768px`, and `1440px`, in both themes, and with reduced motion on. **TC-14** (Hero part) passes.

### Task 24: Loading, Error & Not-Found Screens (Feature C)

* **Owner:** John Patrick Buslon (UI/UX Designer)
* **Branch:** `ui/loading-error-screens`
* **Targets:** `app/globals.css`, `app/loading.tsx`, `app/error.tsx`, `app/not-found.tsx`, `app/global-error.tsx` (stretch, last)
* **Implementation Steps:**
  1. Add `disk-hop` and `bar-slide` keyframes, `.boot-disk-1` to `.boot-disk-3`, and a reduced-motion override.
  2. Build the boot screen, the error screen (`ERR-<digest>` badge, `Retry Connection`, `Return to Overview Hub`), the 404 screen, and `global-error.tsx` (own `html` and `body`, `data-theme="light"`).
* **Done Criteria:** Screens match UI Architecture Section 14. No `error.message` or stack trace is ever rendered.

### Task 25: Network Status Banner & Skeleton Screens (Feature C)

* **Owner:** Tricia Mae Florendo (UI/UX Designer). `app/layout.tsx` is touched by Tricia Mae to mount the banner as the first child of the main shell.
* **Branch:** `ui/network-banner-skeletons`
* **Targets:** `components/ui/NetworkStatusBanner.tsx`, `components/ui/SkeletonCard.tsx`, `app/dashboard/page.tsx`, `components/leaderboard/ChallengeLeaderboard.tsx`, `components/leaderboard/HallOfFame.tsx`, `components/leaderboard/TreeGallery.tsx`, `app/layout.tsx`
* **Implementation Steps:**
  1. Build the banner (UI Architecture Section 14.2) using `useSyncExternalStore` for online state.
  2. Build `SkeletonCard` (`card`, `row`, `chart`, `podium`) and use it while `!isProfileLoaded` on the dashboard and while `loading` on the leaderboard components, with the same heights as real content.
  3. Show a `You` badge in `ChallengeLeaderboard` when `isYou` is true.
  4. Protect the layout from very long nicknames in `ChallengeLeaderboard`, `HallOfFame`, and `TreeGallery`: `max-w-[220px] truncate` with a `title` tooltip showing the full name, and `break-words` for wrapping text.
* **Done Criteria:** **TC-13** passes. Nothing jumps when real content replaces a skeleton.

### Task 26: Tests for Profiles, Personal Bests & Resilience

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `tests/profile.test.ts`, `tests/personalBest.test.ts`, `tests/api.test.ts`, `tests/resilience.test.ts`
* **Implementation Steps:**
  1. `profile.test.ts`: nickname accept and reject cases (there is no maximum length, so 21+ and 150-character names are accepted), guest name range, 200 UUID checks, deterministic avatar and initials, store stability, legacy migration, throwing storage.
  2. `personalBest.test.ts`: every row of System Design Section 7.1 plus `(5 moves, 20s)` beats `(no moves, 30s)`.
  3. `api.test.ts`: extend with an in-memory Prisma fake. Cover a `POST /api/challenge-scores` with a nickname longer than 100 characters being accepted, and also `201`, `200 improved`, `200 kept_best`, rename propagation, `400` cases (bad `clientId`, bad name, unknown challenge), forged XP ignored, and no `clientId` in any `GET`.
  4. `resilience.test.ts` (jsdom): slow event after 4000 ms, `TimeoutError` after 12000 ms, `dsa:network-ok` on `200`, and `NetworkStatusBanner` texts after `offline` and `online`.
* **Done Criteria:** `npx vitest run` is fully green.

---

## 6. Phase 5: Verification, Testing & Release (Day 5, Nov 20)

### Task 15: Automated Unit, Challenge Grader & API Test Suite

* **Owner:** Vittorio Polo (Developer)
* **Targets:** `tests/parking.test.ts`, `tests/trees.test.ts`, `tests/hanoi.test.ts`, `tests/challenges.test.ts`, `tests/api.test.ts` (the version 3.1 suites `profile`, `personalBest`, and `resilience` are covered in Task 26)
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
  3. Verify the Hero, nickname modal, profile pill, network banner, skeletons, and error screens at the same widths, in both themes, and with reduced motion on. Check 44px touch targets and focus rings on every new control.
* **Done Criteria:** Zero horizontal overflow, crisp keyboard focus rings, and zero console errors.

### Task 17: Final Repository Docs & Production Verification

* **Owner:** Yanah Tarroza (Lead Developer)
* **Targets:** `README.md`, `project-management.md`, `architecture/`
* **Implementation Steps:**
  1. Sync `README.md`, `project-management.md`, and all `architecture/` spec files with the finalized 9-screen architecture, Recharts Dashboard, Dashboard Search, Expression AST parser, 15-challenge Global Leaderboard, Passwordless Player Profiles, Hero, offline resilience, and accurate simple mathematical proofs.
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
| **TC-11** | Passwordless Player Profile | Clear site data, open `/case-studies/stack-parking`, enter `A`, then `Yanah T`, reload, rename | Modal shows once; short name rejected; name saved; no modal on reload; `clientId` unchanged after rename. | Pending |
| **TC-12** | Personal-Best Upsert | Same `clientId` and challenge: 9 moves, 7 moves, 11 moves | `201`, `200 improved`, `200 kept_best`; one database row. | Pending |
| **TC-13** | Offline & Slow Network | DevTools Offline then Online; Slow 3G | Banners appear; score saved locally, then synced once. | Pending |
| **TC-14** | Hero, Loading & Error Screens | `/` at 3 widths, `/nope`, throttled navigation, forced error | Full-screen Hero with live demo, 404, boot screen, and `Retry Connection` work. | Pending |

---

## 8. Complete Vercel Hosting & Deployment Guide

1. **Environment Variables:** Set pooled `DATABASE_URL` and non-pooled `DIRECT_URL` in Vercel Project Settings (`Production`, `Preview`, `Development`).
2. **Build Command:** `npx prisma generate && npm run build`.
3. **Post-Deployment Checklist:**
   * All 9 screens (`SCR-00` to `SCR-08`: `/`, `/case-studies/stack-parking`, `/case-studies/queue-parking`, `/case-studies/binary-tree`, `/case-studies/bst`, `/case-studies/hanoi`, `/dashboard`, `/challenges`, `/leaderboard`) load and survive `F5` refresh with zero 404/500 errors.
   * Recharts completion chart renders accurately and Dashboard Search filters live across labs, challenges, and activity.
   * All 15 challenges grade cleanly, publish to `/api/challenge-scores` (or fallback offline to `localStorage`), and appear on `/leaderboard`.
   * Zero horizontal overflow at `375px`, `768px`, and `1440px` in Light and Dark modes.
   * Run `npx prisma generate` and `npx prisma db push` against the production database BEFORE the release deploy so the new `clientId` columns and unique keys exist.
   * No hydration warnings or red errors in the browser console on any route.

---

## 9. Final Acceptance Script (5 minutes, run by Yanah)

1. `npx prisma generate`, `npx tsc --noEmit`, `npx vitest run`, `npm run lint`, `npm run build`: all green.
2. **TC-11:** clear site data and open `/case-studies/stack-parking`. The nickname modal appears. Type `A`: error. Type `Yanah T`: saved, and the pill shows the avatar and name. Reload: no modal. Use the pencil to rename to `Yanah Tarroza`. In DevTools, Application, Local Storage, `dsa_learner_profile` keeps the same `clientId`.
3. **TC-12:** with `curl` or the app, send the same `clientId` and challenge three times (9 moves, then 7, then 11). Expect `201`, `200 improved`, `200 kept_best`, and one row in `npx prisma studio`.
4. **TC-13:** DevTools, Network, Offline. The banner appears and labs still play. Clear a challenge: the toast says it was saved on this device. Go Online: the "Back online" banner shows, then exactly one row appears on `/leaderboard`. Repeat with Slow 3G: the slow banner appears after about 4 seconds.
5. **TC-14:** `/` fills the screen and the demo plays. `Launch Learning Lab` opens the modal for a new visitor and only scrolls for a returning visitor. `/nope` shows the 404 screen. Throttle the network and navigate to see the boot screen. Temporarily throw an error in a page to see `Retry Connection` call `reset()`.
6. Open the browser console on every route: no hydration warnings, no red errors.