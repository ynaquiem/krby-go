# Project Management: DSA Interactive Learning Platform

**Project:** Data Structures & Algorithms Interactive Portfolio & Learning Platform (Neobrutalism Edition)

**Architecture:** 4-Tier Layered (n-tier) Architecture + Spec-Driven Development (SDD)

**Lead Developer:** Yanah Tarroza

**Team Members:** Yanah Tarroza (Lead Developer), Vittorio Polo (Developer), John Patrick Buslon (UI/UX Designer), Tricia Mae Florendo (UI/UX Designer)

**Cross-references:**

* Architecture: [System Design Specification](architecture/specs/system-design.md)
* Implementation tasks: [System Implementation Plan](architecture/plans/system-plan.md)
* UI & Design System: [UI Architecture Plan](architecture/specs/ui-architecture-plan.md)

> **Team Charter Note:** Team (**Vittorio**, **John Patrick**, **Tricia Mae**, and **Yanah**), this document is our finalized execution handbook for building, testing, and deploying the **DSA Interactive Learning Platform** during our **November 16 to 20, 2026** sprint. It incorporates our workstation prerequisite setup (starting from just Git and VS Code), our **9-Screen Learning Platform (`SCR-00` to `SCR-08`)**, **3-Mode Case Study Workbench** (`Algorithm Visualizer`, `Interactive Challenge`, `Theory & Proof`), **Recharts Dashboard Progress Chart & Search**, **Expression & Balanced Binary Trees**, **Global Leaderboard covering all 15 Guided Challenge Arena tasks + Hanoi Hall of Fame + Community Saved Tree Gallery**, **Live Call Stack / Memory Inspector**, **Synchronized Algorithm Line Tracer**, **Passwordless Player Profiles** (nickname, avatar, personal-best scores, no login), a **full-screen Hero with a live Mini Hanoi demo**, **offline and slow-network resilience** (status banner, skeleton screens, retry queue, error and 404 screens), and end-to-end **Vercel Cloud Hosting & Deployment** workflow. This is **version 3.1** of the docs.

## 0. Beginner's Companion: Read This First (10 minutes)

> **Who this section is for:** anyone on the team who is new to Git, GitHub, terminals, or Next.js. Nothing here replaces the rest of the document; it explains the same plan in plainer language and adds the "what if it goes wrong?" answers. If a word is unfamiliar, check the glossary in 0.2.

### 0.1 The whole project in one minute

We are building a **website that teaches Data Structures & Algorithms** (stacks, queues, binary trees and math expressions, binary search trees, and Towers of Hanoi) with step-by-step animations and hands-on challenges. It has 9 routed pages ("screens") and 5 interactive lessons ("case studies").

Four people build it in five days (**Nov 16 to 20, 2026**). To avoid stepping on each other:

1. **Each person owns specific files** (Section 3). You only edit your own files.
2. **Nobody types directly into `main` or `develop`.** You work on your own *branch*, then ask Yanah to merge it with a *Pull Request (PR)*.
3. **Robots check your work.** When you open a PR, GitHub Actions and Vercel automatically test and build it. A green check means it is safe to merge.

```text
Your laptop            GitHub (cloud)                  Vercel (website host)
-----------            --------------                  ---------------------
your branch  --push--> Pull Request  --auto build----> Preview URL (test it live)
                          |  Yanah reviews + merges
                          v
                       develop  --release PR (Day 5)-->  main  -->  Production URL
```

### 0.2 Glossary (plain English)

| Word | What it means | Everyday comparison |
| :--- | :--- | :--- |
| **Terminal** | A text window where you type commands. In VS Code: `Ctrl + ~`. | Texting instructions to your computer |
| **Repository (repo)** | The project folder tracked by Git, plus its history. | A shared Google Drive folder with undo history |
| **Clone** | Download the repo from GitHub to your laptop (done once). | Downloading the shared folder |
| **Branch** | Your private copy of the code to experiment in. | Making a copy of a document before editing |
| **Commit** | A saved snapshot with a message. | A "save point" in a video game |
| **Push** | Upload your commits to GitHub. | Uploading your copy |
| **Pull** | Download teammates' latest changes. | Refreshing the shared folder |
| **Pull Request (PR)** | A request: "Please review and merge my branch." | Handing in homework for checking |
| **Merge** | Combine one branch into another. | Combining two edited copies |
| **Merge conflict** | Two people changed the same lines, so Git can't decide. | Two people edited the same sentence |
| **CI (GitHub Actions)** | A robot that runs lint, type-check, tests, and build on your PR. | A spell-checker plus a teacher's answer key |
| **Vercel Preview** | A temporary live website built from your PR. | A test copy of the site only for your branch |
| **npm** | Installs and runs JavaScript packages. | An app store for code libraries |
| **Environment variable (`.env`)** | Secret settings (like the database password) kept out of Git. | A private note, never posted publicly |
| **TypeScript type** | A label saying what shape data has (number, text, etc.). | A form with required fields |
| **Component** | A reusable piece of UI, such as a `Button`. | A LEGO brick |
| **Prop** | An input you give a component. | The settings you pass to a LEGO brick |
| **Snapshot** | A saved picture of the algorithm's state at one step. | One frame of a flipbook |
| **Prisma / Zod** | Prisma talks to the database; Zod checks data is valid first. | Prisma is the librarian, Zod is the security guard |
| **`clientId`** | A random private ID made in your browser. It tells the server which scores are yours without a login. | A private card number you never show anyone |
| **Personal best** | The one best score a player keeps for a challenge. A worse run never replaces it. | A high score on an arcade machine |
| **Upsert** | "Update if it exists, otherwise insert." Sending the same score twice never makes a duplicate. | Writing your name on a list only once |
| **Hydration warning** | The server and the browser drew different HTML on first load. | Two people reading the same recipe but cooking different dishes |
| **Offline queue** | Scores saved in the browser while offline, then sent when the connection returns. | A mailbox that sends letters when the road reopens |

### 0.3 Terminal survival kit

```bash
pwd            # Where am I? (prints current folder)
ls             # What is in this folder? (Windows PowerShell also accepts ls)
cd folder-name # Go into a folder
cd ..          # Go up one folder
clear          # Clear the screen
```

* **Stop a running program** (like `npm run dev`): click the terminal and press `Ctrl + C`.
* **Open the project in VS Code:** `File -> Open Folder -> dsa-learning-platform`. Always open the *project folder*, not a single file, or imports and errors won't work properly.
* **Windows tip:** use the VS Code terminal (PowerShell or Git Bash). If PowerShell says *"running scripts is disabled on this system"*, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then reopen the terminal.

### 0.4 Day-0 checklist (do this before Nov 16 starts)

Tick each box and tell the group chat when you are done.

- [ ] Git and VS Code installed (you already have these).
- [ ] Node.js 20 LTS installed. Check: `node -v` shows `v20...` or higher.
- [ ] `npm -v` shows `10...` or higher.
- [ ] `npm install -g vercel`, then `vercel --version` prints a version.
- [ ] GitHub account exists and you **accepted Yanah's repo invitation** (check your email or `github.com/notifications`).
- [ ] Vercel account created with **Continue with GitHub**.
- [ ] 5 VS Code extensions installed (Section 2.3).
- [ ] `git config --global user.name` and `user.email` set (email must match GitHub).
- [ ] Repo cloned and `npm install` finished with no red `ERR!` lines.
- [ ] `npm run dev` starts and `http://localhost:3000` opens in your browser.

### 0.5 Your first day, by person

Each cheat sheet lists what to open, which branch to create, and what "done" looks like. Always begin with `git checkout develop` then `git pull origin develop`.

**Yanah Tarroza (Lead Developer)**
1. Repo setup and branch protection (Section 9 and Appendix A).
2. Branch: `core/setup-repo-ci-prisma`. Commit message: `chore: setup repo, Vercel pipeline, CI/CD, Prisma schema, and SDD contracts`.
3. Lock `core/types/dsa.types.ts` **first** and message the team. Everyone's code compiles against it. After it is locked, nobody changes it without asking.
4. Done when: CI is green on a test PR and the base app is live on a Vercel URL.

**Vittorio Polo (Developer)**
1. Read `core/types/dsa.types.ts` slowly. These types are the "shape" of everything you return.
2. Branch: `feat/cs1-cs4-engines`. Files: `core/dsa/parkingStack.ts`, `parkingQueue.ts`, `binaryTree.ts`, `binarySearchTree.ts`, `presetsAndTheory.ts`.
3. Work in tiny steps: finish `arrive()` first, write a test, then `depart()`. Ensure `binaryTree.ts` parses both comma-separated sequences and infix math expressions (with explicit or implicit multiplication). Never import `react` or `next` in these files.
4. Done when: `npx vitest run` passes and your functions return snapshots matching test cases TC-01 to TC-05 plus expression tree tests.

**John Patrick Buslon (UI/UX Designer)**
1. Branch: `ui/tokens-shell-landing`. Files: `app/globals.css`, `app/layout.tsx`, `Sidebar.tsx`, `CaseStudyHeader.tsx`, `app/page.tsx`.
2. Start with colors and shadows (tokens), then the sidebar, then the Overview Hub landing page (`SCR-00`). See the *Designer Guide* in `ui-architecture-plan.md` Section 0.
3. Use **mock data** (sample props) so you do not need to wait for the engines.
4. Done when: the sidebar links to all 9 routed screens (`SCR-00` to `SCR-08`), and Light/Dark toggle works at 375px, 768px, and 1440px widths.

**Tricia Mae Florendo (UI/UX Designer)**
1. Branch: `ui/kit-primitives-footer`. Files: `Button.tsx`, `Card.tsx`, `Badge.tsx`, `LogTable.tsx`, `ShortcutFooterBar.tsx`, and `ProofModal.tsx`.
2. Build `Button` first. Everyone else imports it, so finishing early unblocks the team.
3. Build `LabProgressChart.tsx` (Recharts completion rates over time for the 5 labs), Search on `dashboard/page.tsx`, and `ChallengeLeaderboard.tsx` for `leaderboard/page.tsx`.
4. Done when: all button variants render cleanly, hover lifts, press sinks, keyboard focus shows a visible ring, and charts/tables work at all widths.

### 0.6 Daily team routine

| Time | What happens |
| :--- | :--- |
| 9:00 AM | Check-in. Post your **status message** (below) in the group chat. Update the task tracker icon. |
| 9:15 AM | `git checkout develop`, `git pull origin develop`, `git checkout <your-branch>`, `git merge develop` |
| Day | Build in small pieces. **Commit every time something works** (every 30 to 60 minutes). |
| 5:30 PM | Run the 4 checks (Section 5, Step 3). Fix anything red. |
| 6:00 PM | Push and open your PR into `develop`. Request review from Yanah. |

**Status message template (copy/paste):**
```text
Yesterday: finished StackGarageView layout
Today: wiring speed pills in ExecutionScrubber
Blocked by: need ParkingStepSnapshot sample from Vittorio (or "nothing")
```

**If you are blocked for more than 30 minutes, ask.** Post: (1) what you were trying to do, (2) the exact error text, (3) what you already tried. Screenshots of the terminal help. Asking early is a strength, not a weakness.

### 0.7 Git "oops" recovery guide

| Situation | Fix (copy exactly) |
| :--- | :--- |
| "I'm on `develop` and I already edited files." | `git stash` then `git checkout -b feat/my-branch` then `git stash pop` (moves your edits to a new branch). |
| "I committed on `develop` by mistake (not yet pushed)." | `git branch feat/my-branch` then `git reset --hard origin/develop` then `git checkout feat/my-branch`. Ask Yanah first if unsure. |
| "I want to undo my last commit but keep my code." | `git reset --soft HEAD~1` |
| "I want to throw away changes in one file." | `git checkout -- path/to/file` (**this permanently deletes your unsaved edits** in that file) |
| "I forgot which branch I'm on." | `git branch` (the `*` marks your branch) |
| "`git push` says no upstream branch." | `git push -u origin <your-branch-name>` |
| "`git pull` says I have local changes." | Commit them (`git add`, `git commit`) or `git stash`, then pull again. |
| "I accidentally committed `.env` or `.env.local`." | **Tell Yanah immediately.** The database password must be changed, because deleting the file later does not remove it from history. |
| "I edited a file that belongs to someone else." | Don't push it. `git checkout -- path/to/file` to undo, then ask the owner or Yanah to make the change. |

### 0.8 Merge conflicts, step by step

A conflict is not an error you caused; it just means two branches touched the same lines.

1. Run `git merge develop`. Git prints `CONFLICT (content): Merge conflict in <file>`.
2. Open the file. You'll see markers:
   ```text
   <<<<<<< HEAD
   your version of the lines
   =======
   the version from develop
   >>>>>>> develop
   ```
3. Decide what the final code should be (often keep both). **Delete the three marker lines** (`<<<<<<<`, `=======`, `>>>>>>>`).
4. Save, then run `npx tsc --noEmit` to be sure nothing broke.
5. `git add <file>`, `git commit -m "fix: resolve merge conflict with develop"`, `git push`.
6. If you are lost, stop and message Yanah. Do not guess and do not delete files.

### 0.9 Common errors and fixes

| Error you see | Likely cause | Fix |
| :--- | :--- | :--- |
| `'node' is not recognized` | Node not installed or terminal opened before install | Install Node 20, close and reopen VS Code |
| `npm ERR! code ERESOLVE` | Dependency version clash | Tell Yanah; try `npm install --legacy-peer-deps` only if told to |
| `Cannot find module '@/components/...'` | Wrong file name or capital letter | Match the exact case (`Button.tsx` is not `button.tsx`); restart TS server: `Ctrl+Shift+P` then "TypeScript: Restart TS Server" |
| `Property 'x' does not exist on type ...` | Type mismatch against `dsa.types.ts` | Read the red message; fix the prop name, don't use `any` |
| `window is not defined` / `localStorage is not defined` | Browser-only code ran on the server | Add `"use client"` at the top of the file, and use `useSyncExternalStore` or `useEffect` |
| `PrismaClientInitializationError` | Prisma Client not generated | `npx prisma generate` |
| `Environment variable not found: DATABASE_URL` | Missing `.env.local` | `vercel env pull .env.local` or `cp .env.example .env.local` and ask Yanah for values |
| Port 3000 already in use | Old dev server still running | `Ctrl + C` in old terminal, or run `npm run dev -- -p 3001` |
| CI fails but works on my laptop | Not all 4 checks run locally, or file-name casing differs on Linux | Run `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, `npm run build` and fix the first red error |
| Vercel Preview shows a blank page | Runtime error | Open browser DevTools (`F12`) -> **Console**, read the first red error |
| `Text content does not match server-rendered HTML` (hydration warning) | A component read `localStorage`, `Math.random`, or `Date.now` during render | Read browser data through `useSyncExternalStore` or `useEffect`, and return `null` or a skeleton until `isProfileLoaded` |
| `crypto.randomUUID is not a function` | Testing over plain `http://` (for example a LAN address) | Use `makeClientId()` from `core/dsa/playerProfile.ts` as the fallback |
| Nickname column still limited to 50 characters | Database still has the old `VARCHAR(50)` column | Run `npx prisma db push` (or apply a migration) so `playerName` becomes `TEXT`. Existing databases need this once |
| `prisma db push` fails on unique key | Old rows are duplicates for the same `clientId` and challenge | On a DEVELOPMENT database only: `npx prisma db push --force-reset`. Never on production |
| Maximum update depth exceeded in a store hook | `getSnapshot` returned a new object each call | Return the same cached object until the stored data really changes |

### 0.10 What a good PR looks like

* **Small:** one screen, one component, or one engine function per PR. Small PRs are reviewed faster.
* **Only your files:** run `git status` and check that every changed file is on your ownership list.
* **Clear title:** `ui: build StackGarageView 10-slot tower`, not `update stuff`.
* **Proof:** paste a screenshot (or GIF) of your Vercel Preview in the PR description.
* **Linked task:** write `Closes #<issue number>` in the description so the task closes when merged.

**For the reviewer (Yanah):** use the Section 11 checklist; leave specific, kind comments ("Move this loop into `core/dsa/`") rather than just "fix this"; approve only when CI and Vercel are green.

---

## 1. Tools & Technologies

| Category | Tool / Library | Purpose |
| :--- | :--- | :--- |
| **Core Framework** | Next.js (App Router) + React | Full-stack framework providing client/server rendering, file-based routing across 9 platform screens (`SCR-00` to `SCR-08`), and API routes |
| **Language** | TypeScript | Enforces Spec-Driven Development (SDD) contracts across UI components, DSA engines, challenge graders, and APIs |
| **UI & Styling** | Tailwind CSS + Lucide React | Utility-first styling for our Tactile Neobrutalism design system (Light & Dark modes) and crisp vector icons |
| **Data Visualization** | Recharts | Responsive progress chart (`LabProgressChart`) tracking completion percentages over time across all 5 case study labs |
| **Animation** | Motion (`motion/react`) | Smooth `layoutId` spring transitions for moving cars, shifting queues, highlighting tree nodes, Call Stack frames, and sliding Hanoi disks |
| **Schema Validation** | Zod | Runtime input validation to block malformed inputs, duplicate constraints, wrong XP claims, and oversized payloads |
| **ORM & Database** | Prisma ORM + PostgreSQL (Neon / Supabase) | Type-safe database queries and serverless PostgreSQL storage for simulation logs, saved trees, Hanoi scores, and all 15 Challenge Arena scores |
| **Local Persistence** | Browser `localStorage` + JSON Export | Offline fallback cache (`dsa_portfolio_cache_v1`) for learner XP, streak, challenge timestamps, offline leaderboard scores, and downloadable audit logs |
| **Testing** | Vitest + React Testing Library | Automated unit testing of pure DSA algorithms (including expression parsing), challenge auto-graders, and API validation |
| **Version Control & CI/CD** | GitHub + GitHub Actions + Vercel + Vercel CLI | Branch protection, automated PR type/build checks, preview deployments, and production hosting |

## 2. Workstation Setup & Prerequisite Software (Starting from Git & VS Code)

Assuming every team member (**Yanah**, **Vittorio**, **John Patrick**, and **Tricia Mae**) currently only has **Git** and **Visual Studio Code (VS Code)** installed on their machine, complete every installation and account step below **before** cloning the repository or starting Day 1 tasks.

### 2.1 Required Software & CLI Installations

1. **Node.js (v20.x LTS or higher):**
   * **Download & Install:** Go to [nodejs.org](https://nodejs.org/), download the **20.x LTS** installer for your OS (Windows/macOS/Linux), and run it with default options (ensure **"Add to PATH"** is checked on Windows).
   * **Verify in VS Code Terminal (`Ctrl + ~`):**
     ```bash
     node -v   # Should output v20.x.x or higher
     npm -v    # Should output 10.x.x or higher
     ```
2. **Vercel CLI (Command Line Interface):**
   * **Install Globally via npm:**
     ```bash
     npm install -g vercel
     vercel --version
     ```
3. **Modern Browser with DevTools (Google Chrome / Microsoft Edge / Brave):**
   * Needed to test responsive viewports (`375px`, `768px`, `1440px`), verify Motion animations, inspect `localStorage` (`dsa_portfolio_cache_v1`), and run Lighthouse audits.

### 2.2 Required Cloud Accounts (Free Tier)

1. **GitHub Account:** Ensure you have accepted the repository collaborator invitation from **Yanah Tarroza**.
2. **Vercel Account:** Sign up at [vercel.com](https://vercel.com/) using **"Continue with GitHub"**.
3. **Neon or Supabase Account (Lead Developer Only: Yanah):** Provision the free serverless PostgreSQL database and obtain the pooled `DATABASE_URL` connection string for Vercel.

### 2.3 Recommended VS Code Extensions

Open VS Code Extensions (`Ctrl + Shift + X`) and install these 5 extensions:

* **ESLint** (`dbaeumer.vscode-eslint`): Flags lint errors inline so `npm run lint` passes on the first try.
* **Prettier - Code formatter** (`esbenp.prettier-vscode`): Enforces consistent formatting across all 4 teammates' files.
* **Tailwind CSS IntelliSense** (`bradlc.vscode-tailwindcss`): Provides autocomplete for custom Neobrutalist classes (`shadow-brutal-md`, `border-ink`, `bg-canvas`).
* **Prisma** (`Prisma.prisma`): Syntax highlighting and schema validation for `prisma/schema.prisma`.
* **Error Lens** (`usernamehw.errorlens`): Displays `tsc` TypeScript errors inline.

### 2.4 First-Time Git & Vercel Authentication

```bash
git config --global user.name "Your Full Name"
git config --global user.email "your-github-email@example.com"
vercel login
```

## 3. Team Structure & Developer Assignments

Work is divided vertically by feature and horizontally by design/engineering specialty so no two teammates edit the same files simultaneously.

### Member 1: Yanah Tarroza (Lead Developer)

* **Role:** System architecture, SDD TypeScript contracts, Persistence & Database layers, Case Study #5 engine & wiring, Global Leaderboard (`/api/scores`, `/api/challenge-scores`) & Challenge Arena data wiring, personal-best upserts and player identity API (Feature A data side), network-aware API client, PR reviews, CI/CD, and Vercel deployment
* **Files owned:**
  ```text
  .github/workflows/ci.yml
  .env.example
  .gitignore
  next.config.ts
  vercel.json
  package.json
  tsconfig.json
  prisma/schema.prisma
  core/types/dsa.types.ts
  core/dsa/towersOfHanoi.ts
  core/dsa/challengeGrader.ts
  core/dsa/personalBest.ts
  server/db.ts
  server/validators.ts
  server/upsertPersonalBest.ts
  lib/submitChallengeScore.ts
  lib/apiClient.ts
  app/api/logs/route.ts
  app/api/trees/route.ts
  app/api/scores/route.ts
  app/api/challenge-scores/route.ts
  app/case-studies/hanoi/page.tsx
  app/leaderboard/page.tsx
  ```
* **Key classes/endpoints:**
  * `TowersOfHanoiGame`: `canMove(from, to)`, `moveDisk(from, to)`, `getOptimalMoveCount()`, `generateOptimalSolution(diskCount)`
  * `ChallengeGrader`: `verifyChallenge(challengeId, state)` supporting all 15 challenges across CS #1 to #5
  * `POST /api/logs` & `GET /api/logs`: Persists Parking Stack & Queue entrance/exit audit history
  * `POST /api/trees` & `GET /api/trees`: Persists saved Binary & BST tree configurations for the Community Gallery
  * `POST /api/scores` & `GET /api/scores`: Persists Towers of Hanoi leaderboard records
  * `POST /api/challenge-scores` & `GET /api/challenge-scores`: Persists scores across all 15 Guided Challenge Arena challenges (one personal-best row per `clientId` and challenge; XP always taken from `CHALLENGE_CATALOG`)
  * `upsertChallengeScore`, `upsertHanoiScore`, `propagateRename`: Personal-best rules and rename propagation (`server/upsertPersonalBest.ts`)
  * `fetchWithSlowDetection`: Slow-network and timeout events for the status banner (`lib/apiClient.ts`)
  * `isBetterRun(next, best)`: Pure personal-best comparison (`core/dsa/personalBest.ts`)

### Member 2: Vittorio Polo (Developer)

* **Role:** Linear & hierarchical Business Layer engines (Case Studies #1 to #4) with expression tree AST parsing, code-line tracing & memory frames, playback/shortcut/progress hooks (`useVisualizerPlayer`, `useKeyboardShortcuts`, `useLearnerProgress`), the browser identity store (`learnerStore`) and offline queue, player profile helpers, and automated Vitest test suite
* **Files owned:**
  ```text
  core/dsa/parkingStack.ts
  core/dsa/parkingQueue.ts
  core/dsa/binaryTree.ts
  core/dsa/binarySearchTree.ts
  core/dsa/presetsAndTheory.ts
  core/dsa/playerProfile.ts
  hooks/useVisualizerPlayer.ts
  hooks/useKeyboardShortcuts.ts
  hooks/learnerStore.ts
  hooks/useLearnerProgress.ts
  app/case-studies/stack-parking/page.tsx
  app/case-studies/queue-parking/page.tsx
  app/case-studies/binary-tree/page.tsx
  app/case-studies/bst/page.tsx
  tests/parking.test.ts
  tests/trees.test.ts
  tests/hanoi.test.ts
  tests/challenges.test.ts
  tests/api.test.ts
  tests/profile.test.ts
  tests/personalBest.test.ts
  tests/resilience.test.ts
  ```
* **Key classes/functions:**
  * `ParkingStackManager`: 10-slot LIFO garage, ascending car IDs (`#1` to `#10`), `arrive()`, `depart(targetCarId)`
  * `ParkingQueueManager`: 10-slot FIFO one-way lane, `enqueue()`, `dequeueFront()`, `departSpecific(targetCarId)`
  * `BinaryTreeBuilder`: Balanced Inorder construction AND algebraic expression AST parser supporting explicit operators (`+ - * / ^ ( )`) and implicit multiplication (`A+BC/DEF-GH`)
  * `BinarySearchTreeBuilder`: Numeric BST insertion with duplicate rejection and traversal traces
  * `validatePlayerName`, `makeGuestName`, `makeAvatarSeed`, `makeClientId`, `avatarFromSeed`: Pure nickname and avatar helpers
  * `learnerStore`: `useSyncExternalStore` profile store with stable snapshots; `useLearnerProgress` adds `profile`, `ensurePlayerName()`, and `flushOfflineQueue()`

### Member 3: John Patrick Buslon (UI/UX Designer)

* **Role:** Tactile Neobrutalism design tokens (Light & Dark modes), Collapsible Learning Platform Shell, 3-Mode Case Study Header, Timeline Scrubber, Overview Hub (`SCR-00`) with the full-screen Hero, Challenge Arena (`SCR-07`), Welcome Nickname Modal and Sidebar profile pill, loading/error/404 screens, and Visualizers for CS #1, #2, and #5
* **Files owned:**
  ```text
  app/globals.css
  app/layout.tsx
  app/page.tsx
  app/challenges/page.tsx
  app/loading.tsx
  app/error.tsx
  app/not-found.tsx
  app/global-error.tsx
  components/home/HeroSection.tsx
  components/home/MiniHanoiPreview.tsx
  components/layout/WelcomeNicknameModal.tsx
  components/layout/Sidebar.tsx
  components/layout/CaseStudyHeader.tsx
  components/layout/MotionRoot.tsx
  components/layout/ProofModal.tsx
  components/layout/ShortcutsModal.tsx
  components/layout/ThemeProvider.tsx
  components/layout/ThemeToggle.tsx
  components/visualizers/TreeCanvasView.tsx
  components/ui/ExecutionScrubber.tsx
  components/ui/ChallengeCard.tsx
  components/workbench/ChallengeStatusBanner.tsx
  components/workbench/CaseStudyWorkbench.tsx
  components/visualizers/StackGarageView.tsx
  components/visualizers/QueueLaneView.tsx
  components/visualizers/HanoiBoardView.tsx
  ```

### Member 4: Tricia Mae Florendo (UI/UX Designer)

* **Role:** Reusable Neobrutalist UI primitives, Recharts Dashboard Chart & Search (`SCR-06`), Live Memory/Call Stack Inspector, Synchronized Algorithm Line Tracer, Keyboard Shortcut Footer & Proof Modal, SVG Tree Visualizer (`CS #3` & `CS #4`), Global Challenge Leaderboard UI (`SCR-08`), Avatar Badge, Network Status Banner and Skeleton screens, and design tokens in `app/globals.css`
* **Files owned:**
  ```text
  app/dashboard/page.tsx
  components/dashboard/LabProgressChart.tsx
  components/leaderboard/ChallengeLeaderboard.tsx
  components/leaderboard/HallOfFame.tsx
  components/leaderboard/TreeGallery.tsx
  components/ui/Button.tsx
  components/ui/Card.tsx
  components/ui/Badge.tsx
  components/ui/LogTable.tsx
  components/ui/Modal.tsx
  components/ui/Toast.tsx
  components/ui/AvatarBadge.tsx
  components/ui/NetworkStatusBanner.tsx
  components/ui/SkeletonCard.tsx
  components/ui/MemoryInspectorCard.tsx
  components/ui/AlgorithmTracerCard.tsx
  components/layout/ConceptGuideTabs.tsx
  components/layout/ShortcutFooterBar.tsx
  components/visualizers/TreeCanvasView.tsx
  components/visualizers/HanoiVictoryModal.tsx
  ```

### 3.1 Version 3.1 Ownership Notes (Cross-Owner Edits)

The rule "only edit your own files" still holds. These version 3.1 tasks need small edits in files owned by someone else. Keep the change as small as possible and mark the commit `[Owner, touched by <Name>]`:

| File | Owner | Touched by | Why |
| :--- | :--- | :--- | :--- |
| `core/dsa/playerProfile.ts` | Vittorio | Yanah creates it in Task 18 | The server validators import it, so it ships with the data contracts. |
| `app/layout.tsx` | John Patrick | Tricia Mae (Task 25) | Mounts `NetworkStatusBanner` as the first child of the main shell. |
| `app/dashboard/page.tsx`, leaderboard components | Tricia Mae | none | Skeletons and the `You` badge are her files. |
| `app/case-studies/*/page.tsx` | Vittorio (Hanoi: Yanah) | John Patrick (Task 21) | Prop changes only: `playerName={profile.playerName \|\| 'Guest'}` and `onEditName={openOnboardingModal}`. |
| `core/types/dsa.types.ts` | Yanah | none | Adds `LearnerProfile`, `ScoreUpsertStatus`, `ScoreSubmissionResult`, and optional `isYou`. |
| `app/globals.css` | John Patrick | none | New keyframes and any missing token class. List new tokens in the PR description. |

## 4. Sprint Schedule in Detail (November 16 to 20, 2026)

Our team executes an **Iterative, Feature-Driven Development (FDD)** sprint from **Monday, November 16, 2026 to Friday, November 20, 2026**. In every iteration, **John Patrick** and **Tricia Mae** stay half a day ahead of **Yanah** and **Vittorio**, delivering finalized Neobrutalist Tailwind component shells (`*View.tsx` and hub pages) using typed props while Developers complete Business Layer logic and persistence wiring.

### Daily Team Rhythm (Every Day, Nov 16 to 20)

* **9:00 AM (Async Stand-up):** Post what you completed, what you are working on today, and any blockers.
* **1:00 PM (Midday Designer-Developer Sync):** Designers share component previews; Developers confirm prop shapes from `core/types/dsa.types.ts`.
* **6:00 PM (Daily PR Gate & Vercel Preview Check):** Open PRs into `develop` so GitHub Actions CI (`lint` + `tsc --noEmit` + `vitest run` + `next build`) and Vercel Previews run cleanly.

### Day 1 (Monday, November 16, 2026): Workstation Setup, Tokens, SDD Contracts & Pure DSA Engines

| Team Member | Morning Focus | Afternoon Focus | End-of-Day Deliverable |
| :--- | :--- | :--- | :--- |
| **Yanah Tarroza** | Initialize repo (`main` & `develop`), CI/CD, Prisma schema (`SimulationLog`, `SavedTree`, `HanoiScore`, `ChallengeScore`). | Connect Vercel, configure `DATABASE_URL`, lock `core/types/dsa.types.ts`. | `chore: setup repo, Vercel pipeline, CI/CD, Prisma schema, and SDD contracts` |
| **Vittorio Polo** | Implement `ParkingStackManager` & `ParkingQueueManager`. | Implement `BinaryTreeBuilder` (Inorder + Expression AST), `BinarySearchTreeBuilder`, and accurate/simple `presetsAndTheory.ts`. | `core: implement pure TypeScript DSA engines with trace metadata for CS #1-#4` |
| **John Patrick Buslon** | Configure Neobrutalism tokens in `app/globals.css` and `app/layout.tsx`. | Build Collapsible Platform Shell (`Sidebar.tsx` for 9 screens `SCR-00` to `SCR-08`), `CaseStudyHeader.tsx`, and `SCR-00` (`app/page.tsx`). | `ui: build Neobrutalism tokens, platform shell, 3-mode header, and Overview Hub` |
| **Tricia Mae Florendo** | Build base UI primitives (`Button.tsx`, `Card.tsx`, `Badge.tsx`). | Build `LogTable.tsx`, `ShortcutFooterBar.tsx`, and `ProofModal.tsx`. | `ui: build Neobrutalist UI primitives, LogTable, and ShortcutFooterBar` |

### Day 2 (Tuesday, November 17, 2026): Linear Structures (CS #1 & CS #2), Scrubber, Challenge Hub & Logs API

| Team Member | Morning Focus | Afternoon Focus | End-of-Day Deliverable |
| :--- | :--- | :--- | :--- |
| **Yanah Tarroza** | Implement Zod schemas (`server/validators.ts`) and `/api/logs`. | Implement `challengeGrader.ts` for all 15 platform challenges and review PRs. | `feat: implement /api/logs endpoint and 15-challenge auto-grader` |
| **Vittorio Polo** | Build `useVisualizerPlayer.ts`, `useKeyboardShortcuts.ts`, `useLearnerProgress.ts` (with timestamped completion checkpoints). | Wire `stack-parking/page.tsx` and `queue-parking/page.tsx` with challenge score publishing. | `feat: wire Case Studies #1 and #2 3-mode workbenches and playback hooks` |
| **John Patrick Buslon** | Build `StackGarageView.tsx` and `QueueLaneView.tsx`. | Build `ExecutionScrubber.tsx`, `ChallengeStatusBanner.tsx`, and `SCR-07` (`challenges/page.tsx`). | `ui: build StackGarageView, QueueLaneView, ExecutionScrubber, and Challenge Arena` |
| **Tricia Mae Florendo** | Build `MemoryInspectorCard.tsx`. | Build `AlgorithmTracerCard.tsx` and scaffold `TreeCanvasView.tsx` (dynamic SVG `viewBox`). | `ui: build MemoryInspectorCard, AlgorithmTracerCard, and scaffold TreeCanvasView` |

### Day 3 (Wednesday, November 18, 2026): Tree Structures (CS #3 & CS #4), Dashboard Recharts + Search & Trees API

| Team Member | Morning Focus | Afternoon Focus | End-of-Day Deliverable |
| :--- | :--- | :--- | :--- |
| **Yanah Tarroza** | Implement `/api/trees` (`POST/GET`). | Implement `TowersOfHanoiGame` and `/api/challenge-scores` (`POST/GET`) for all 15 challenges. | `feat: implement /api/trees, /api/challenge-scores, and TowersOfHanoiGame` |
| **Vittorio Polo** | Wire `binary-tree/page.tsx` supporting Inorder lists AND algebraic expressions (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`). | Wire `bst/page.tsx` with duplicate alerts, Chronological & Inorder outputs, and challenge publishing. | `feat: wire Case Studies #3 and #4 3-mode workbenches and tree persistence` |
| **John Patrick Buslon** | Design 3-peg Towers of Hanoi board layout and disk tokens. | Build `HanoiBoardView.tsx` (`Peg A: Source`, `Peg B: Auxiliary`, `Peg C: Destination`). | `ui: build HanoiBoardView interactive 3-peg visualizer` |
| **Tricia Mae Florendo** | Complete `TreeCanvasView.tsx` with dynamic height & active traversal highlights. | Build `LabProgressChart.tsx` (Recharts progress over time for 5 labs) + Search + `SCR-06` (`dashboard/page.tsx`). | `ui: complete TreeCanvasView, Recharts Dashboard Chart, and Search` |

### Day 4 (Thursday, November 19, 2026): Hanoi Workbench (CS #5), Global Leaderboard & Theory Guides

| Team Member | Morning Focus | Afternoon Focus | End-of-Day Deliverable |
| :--- | :--- | :--- | :--- |
| **Yanah Tarroza** | Implement `/api/scores` (`POST/GET`). | Wire `hanoi/page.tsx` (`SCR-05`) and connect all 3 feeds (`/api/challenge-scores`, `/api/scores`, `/api/trees`) to `leaderboard/page.tsx` (`SCR-08`). | `feat: wire Case Study #5 Hanoi 3-mode workbench and Global Leaderboard` |
| **Vittorio Polo** | Write automated tests in `tests/parking.test.ts` and `tests/trees.test.ts` (including implicit/explicit expression ASTs). | Write `tests/hanoi.test.ts`, `tests/challenges.test.ts`, and `tests/api.test.ts` (testing both `/api/scores` and `/api/challenge-scores`). | `test: add complete Vitest unit, expression AST, challenge grader, and API tests` |
| **John Patrick Buslon** | Refine `HanoiBoardView.tsx` and `HanoiVictoryModal.tsx`. | Audit all 9 screens (`SCR-00` to `SCR-08`) on mobile (`375px`) and tablet (`768px`) viewports. | `ui: polish HanoiBoardView, Victory Modal, and mobile/tablet layouts` |
| **Tricia Mae Florendo** | Populate `ConceptGuideTabs.tsx` (`Theory & Proof` mode) reading accurate, beginner-friendly proofs. | Build `ChallengeLeaderboard.tsx`, `HallOfFame.tsx`, and `TreeGallery.tsx` for `SCR-08` (`leaderboard/page.tsx`). | `ui: add Theory & Proof guides and Global Challenge Arena Leaderboard UI` |

### Day 5 (Friday, November 20, 2026): Full QA, Documentation Polish & Vercel Production Release (`v1.0.0`)

| Team Member | Morning Focus | Afternoon Focus | End-of-Day Deliverable |
| :--- | :--- | :--- | :--- |
| **Yanah Tarroza** | Finalize `README.md`, `project-management.md`, and verify `TC-01` to `TC-10`. | Merge `develop -> main`, verify Vercel production deployment, and lead team live demo. | Production Release `v1.0.0` live on Vercel |
| **Vittorio Polo** | Run full `npm run lint`, `npx tsc --noEmit`, `npx vitest run`, and `npm run build`. | Verify CS #1 to #4 expression trees, Challenge Arena, and Dashboard Search live. | 100% green Vitest & TypeScript check |
| **John Patrick Buslon** | Conduct final desktop (`1440px`), tablet (`768px`), and mobile (`375px`) visual polish. | Verify Vercel production URL layout across all 9 screens (`SCR-00` to `SCR-08`). | Responsive & visual QA sign-off |
| **Tricia Mae Florendo** | Audit WCAG AA contrast and tokens across Light & Dark modes. | Verify Recharts chart tooltips, Search results, Global Leaderboard filters, and Proof Modals. | `docs: finalize UI QA and token consistency` |

### 4.1 Version 3.1 Feature Schedule (Profiles, Hero & Resilience)

These tasks (System Plan Tasks 18 to 26) are scheduled inside the same five days. Designers still stay half a day ahead, and Yanah's data contracts land first so Vittorio's store and the UI can build on them.

| Day | Yanah Tarroza | Vittorio Polo | John Patrick Buslon | Tricia Mae Florendo |
| :--- | :--- | :--- | :--- | :--- |
| **Day 2 (Nov 17)** | Task 18: types, pure helper `personalBest.ts`, Prisma models, validators, `upsertPersonalBest.ts`, and the three routes. Run `prisma generate` and `db push`. | Task 20: `core/dsa/playerProfile.ts` review and `learnerStore.ts` (needs Task 18 types). | Start `WelcomeNicknameModal` shell with mock data. | Build `AvatarBadge.tsx`. |
| **Day 3 (Nov 18)** | Task 19: `apiClient.ts` and `submitChallengeScore.ts`. | Task 20: extend `useLearnerProgress` with the profile surface and `flushOfflineQueue()`. | Task 21: modal, Sidebar pill, `ChallengeStatusBanner` update, `app/layout.tsx` mount. | Task 22: Victory Modal update. Start `SkeletonCard.tsx`. |
| **Day 4 (Nov 19)** | Review PRs; verify TC-12. | Task 26: `profile`, `personalBest`, `api`, and `resilience` tests. | Task 23: Hero and Mini Hanoi preview. Task 24: loading, error, 404, and `global-error.tsx` (stretch, last). | Task 25: `NetworkStatusBanner`, skeleton integration, `You` badge. |
| **Day 5 (Nov 20)** | Run the Final Acceptance Script (System Plan Section 9). | Run all 5 checks; confirm no hydration warnings. | QA Hero, modal, and error screens at 3 widths, both themes, reduced motion. | QA WCAG AA, focus rings, 44px targets on new controls. |

**Branches and commits (one per owner):**

| Branch | Owner | Commit message |
| :--- | :--- | :--- |
| `core/identity-personal-best-api` | Yanah | `feat: add clientId personal-best upserts, nickname validation, and offline-aware API client` |
| `core/profile-store-hook` | Vittorio | `feat: add useSyncExternalStore profile store and offline queue flush` |
| `ui/nickname-modal-sidebar-pill` | John Patrick | `ui: add welcome nickname modal and sidebar profile pill` |
| `ui/avatar-badge` | Tricia Mae | `ui: add AvatarBadge and update Hanoi victory modal` |
| `ui/hero-landing` | John Patrick | `ui: add full-screen Hero with live Mini Hanoi preview` |
| `ui/loading-error-screens` | John Patrick | `ui: add boot, error, 404, and global error screens` |
| `ui/network-banner-skeletons` | Tricia Mae | `ui: add network status banner and skeleton screens` |

**If you use the Google AI Studio prompt pack (v3):** it is sent in 4 messages (data side, browser identity, Hero, resilience) with the 4 docs attached as the source of truth. If the model replies `NEED FILE: <path>`, paste that file's current contents. After each reply copy the files into your repo, run the checks, and paste the exact error text plus the file path back if something fails. The pack's task references map to this plan as: Message 1 = Tasks 18 and 19, Message 2 = Tasks 20 to 22, Message 3 = Task 23, Message 4 = Tasks 24 and 25.

## 5. Step-by-Step: Open a Pull Request into `develop` (Beginner-Friendly Guide)

If you are new to Git and GitHub, follow these exact steps in your VS Code terminal every time you build a feature or UI screen.

### Golden Rules Before You Start

1. **Never commit directly to `main` or `develop`.** Always create a branch first.
2. **Only edit the files listed under your name in Section 3.** This guarantees we never get merge conflicts.
3. **Never commit `.env` or `.env.local`.** Those files contain private database passwords.

### Step 1 to Step 6 Workflow

```bash
git status
git checkout develop && git pull origin develop
git checkout -b ui/my-feature-branch

# Before committing, run all 4 Vercel safety checks:
npm run lint
npx tsc --noEmit
npx vitest run
npm run build

# Stage only owned files, commit, and push:
git add <owned-files>
git commit -m "ui: describe change clearly"
git push -u origin ui/my-feature-branch
```

## 6. Submit Pull Request & Verify Vercel Preview Deployment

1. Click **"Compare & pull request"** targeting `base: develop`.
2. Fill out the PR summary, files changed, layer checklist, and verification status.
3. Assign **Yanah Tarroza** as Reviewer and check the **Vercel Bot Preview URL** on mobile and desktop before merging.

## 7. Handling Review Feedback

Never close your PR to fix review feedback. Push fixes to the same branch, run all 4 checks (`lint`, `typecheck`, `test`, `build`), reply to comments, and re-request review from **Yanah Tarroza**.

## 8. Staying Up to Date with `develop` Branch

```bash
git checkout develop && git pull origin develop
git checkout <your-branch-name> && git merge develop
```

## 9. Git Repository & Vercel Cloud Setup (Lead: Yanah Tarroza)

1. Protect `main` and `develop` branches requiring green CI checks (`lint`, `typecheck`, `test`, `build`).
2. Import repository into Vercel with `npx prisma generate && npm run build`.
3. Add `DATABASE_URL` and `DIRECT_URL` under Vercel Environment Variables for Production, Preview, and Development.

## 10. Installation & Local Development

```bash
git clone https://github.com/<your-org>/dsa-learning-platform.git
cd dsa-learning-platform
git checkout develop
npm install
cp .env.example .env.local
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000` in your browser.

After any change to `prisma/schema.prisma` (version 3.1 adds `clientId`, `updatedAt`, and unique keys), run `npx prisma generate` and then `npx prisma db push` again.

## 11. Code Review Checklist & Definition of Done

* **Layer Separation:**
  * [ ] No `.push()`, `.pop()`, tree recursion, or SQL queries inside UI components (`app/`, `components/`).
  * [ ] Zero imports from `react`, `next`, or `@prisma/client` inside `core/`.
* **9-Screen Learning Platform & 3-Mode Workbench:**
  * [ ] All 5 Case Studies (`SCR-01` to `SCR-05`) implement the 3-Mode Switcher (`Algorithm Visualizer`, `Interactive Challenge`, `Theory & Proof`), `ExecutionScrubber`, `MemoryInspectorCard`, `AlgorithmTracerCard`, and `ShortcutFooterBar` (without developer credit footers).
  * [ ] **CS #1 (Stack)** & **CS #2 (Queue):** Enforce 10-slot limits, LIFO/FIFO behavior, and audit logs.
  * [ ] **CS #3 (Binary Tree):** Supports both balanced Inorder lists (`D, B, E, A, F, C, G`) and algebraic infix expressions with explicit or implicit multiplication (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`).
  * [ ] **CS #4 (BST):** Ignores duplicates safely and prints sorted Inorder output.
  * [ ] **CS #5 (Towers of Hanoi):** Blocks illegal drops, animates live Call Stack frames, and solves in `2^N - 1` moves.
  * [ ] **Learning Hubs (`SCR-06` to `SCR-08`):** Dashboard renders the Recharts completion-over-time chart for all 5 labs + Search bar; Challenge Arena lists all 15 tasks; Global Leaderboard composes all 15 Guided Challenge Arena challenges + Hanoi Hall of Fame + Saved Tree Gallery.
  * [ ] **Passwordless Player Profiles (v3.1):** Nickname must be at least 2 characters with no maximum length, and is validated in the browser and by Zod. The modal appears once on `/case-studies/*` and `/challenges`, `Esc` dismisses it for the tab, and a guest name is assigned silently at the first score. Rename keeps the same `clientId`.
  * [ ] **Personal Bests & Privacy (v3.1):** One row per `clientId` and challenge (or disk count). `POST` returns `201 created`, `200 improved`, or `200 kept_best`. XP comes from `CHALLENGE_CATALOG`. No `GET` or `POST` response contains `clientId`. `x-client-id` is sent only as a header on `GET`.
  * [ ] **Long Nicknames (v3.1):** `playerName` is an unbounded `String` in Prisma. The leaderboard, Hall of Fame, and Tree Gallery use `max-w-[220px] truncate` with a `title` tooltip and `break-words`, so a very long nickname never stretches the layout.
  * [ ] **Hero, Loading & Offline (v3.1):** Hero fills the viewport and the demo uses the real engine and `HanoiBoardView`. Offline and slow-network banners show the exact texts. Skeletons match real heights. `error.tsx` never shows `error.message`.
  * [ ] **Hydration & Theme Safety (v3.1):** No browser storage, `Math.random`, or `Date.now` during render. Token classes only (no `dark:` color classes, raw hex, or arbitrary shadows). No hydration warnings in the console.
  * [ ] **Simple Learner Copy & Mathematical Accuracy:** Screen descriptions are simple to understand with zero em dashes, and every Theory & Proof explanation is mathematically accurate and easy to follow.

## 12. Documentation Format and Layout

* `README.md`: Project overview, 9-screen summary, quick-start setup, and verification scripts.
* `project-management.md`: Team sprint schedule, ownership rules, PR guide, and demo flow.
* `architecture/specs/ui-architecture-plan.md`: Complete 9-screen inventory (`SCR-00` to `SCR-08`), Recharts Dashboard + Search, Global Challenge Leaderboard, and component prop contracts.
* `architecture/specs/system-design.md`: Layered architecture, SDD data contracts, expression AST specification, and Prisma/Zod API contracts.
* `architecture/plans/system-plan.md`: Ordered 5-phase implementation tasks (Tasks 1 to 26), verification checklist, and the Final Acceptance Script.
* All four docs are at **version 3.1**. They are the source of truth for the AI Studio prompt pack, so the model reports "Doc deltas" and never rewrites them.

## 13. Live Demo Flow

1. **Overview Hub (`SCR-00`):** Open on the full-screen Hero and let the live Mini Hanoi demo play, press `Launch Learning Lab` as a new visitor to show the nickname modal (type `A` for the error, then `Yanah T`), then introduce the 5 interactive case studies, simple learner descriptions, and quick-access cards to Dashboard (`SCR-06`), Challenge Arena (`SCR-07`), and Global Leaderboard (`SCR-08`).
2. **Case Studies #1 and #2 (`SCR-01`, `SCR-02`):** Admit cars, extract inner/front vehicles, inspect temporary street displacement vs. zero-displacement FIFO queue, and scrub playback at `0.5x` to `3x`.
3. **Case Studies #3 and #4 (`SCR-03`, `SCR-04`):** Build balanced tree `D, B, E, A, F, C, G` AND algebraic expression trees `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH`, inspect Preorder/Inorder/Postorder steps, then save a tree to `/api/trees`.
4. **Case Study #5 (`SCR-05`), Dashboard (`SCR-06`), & Global Leaderboard (`SCR-08`):** Solve a challenge in any of the 5 labs, verify the Recharts line chart and Search filter on `SCR-06`, and view the rank across all 15 challenges plus Hanoi Hall of Fame and Saved Trees on `SCR-08` (your row shows the `You` badge).
5. **Offline Resilience:** In DevTools switch the network to Offline, clear a challenge to show the banner and the "saved on this device" toast, go Online, and show the single synced leaderboard row. Finish by opening `/nope` to show the 404 screen.