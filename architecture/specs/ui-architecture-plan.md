# UI Architecture Plan: DSA Interactive Learning Platform (Neobrutalism Edition)

**Version:** 3.1 (adds Passwordless Player Profiles, full-screen Hero, and loading, offline and error screens)

**Design Tokens File:** `app/globals.css`

**Theme Direction:** Tactile Neobrutalism (Crisp Ink Borders, Hard Offset Shadows, High-Contrast Pastel & Acid Surfaces, Playful Editorial Typography)

**Primary UI/UX Owners:** John Patrick Buslon & Tricia Mae Florendo

**Engineering Binding Partners:** Yanah Tarroza (Lead Developer) & Vittorio Polo (Developer)

> **Design Ownership Note:** This document defines the **architectural contracts, 3-mode learning lab layout, complete 9-screen inventory (`SCR-00` to `SCR-08`), token structure, user/system flows, Recharts Dashboard visualization & Search layout, Global Leaderboard across all 15 challenges, component props, and accessibility rules** for the 4-Tier Layered Architecture. Version 3.1 adds the **Passwordless Player Profile UI (Section 13)**, the **full-screen Hero (Section 13.2)**, and the **loading, offline and error screens (Section 14)**. Every screen description uses plain, learner-friendly wording with zero em dashes.

## 0. Designer's Quick Guide: From Figma to Working Code

### 0.1 Ownership Boundaries

| You CAN change | You must NOT change without coordinating |
| :--- | :--- |
| Colors, spacing, borders, shadows, fonts (via tokens) | The **names and types of props** in Section 10 |
| Layout, icons, animations, hover/focus/press styles | Anything inside `core/` (pure TypeScript algorithm logic) |
| Simple, friendly labels on buttons, badges, and headings | `server/`, `app/api/`, `prisma/` |

### 0.2 Design Tokens (`app/globals.css`)

```css
[data-theme="light"] {
  --bg-canvas: #FAF7F0;  --bg-surface: #FFFFFF;  --border-ink: #141413;
  --text-primary: #141413;  --accent-lime: #D4FF33;
}
[data-theme="dark"] {
  --bg-canvas: #0B0D14;  --bg-surface: #131622;  --border-ink: #F4F1EA;
  --text-primary: #F7F5EE;  --accent-lime: #C8F526;
}
```

### 0.3 Tailwind Patterns

| Goal | Classes |
| :--- | :--- |
| Standard card | `bg-surface border-2 border-ink rounded-2xl shadow-brutal-md p-4` |
| Hero/modal (heavier) | `border-[3px] shadow-brutal-lg` |
| Button hover/press | `transition hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none` |
| Keyboard focus ring | `focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent-indigo` |
| Min touch size | `min-h-[44px] min-w-[44px]` |
| Theme-safe colors | Token classes only: `bg-canvas`, `bg-surface`, `bg-surface-muted`, `border-ink`, `text-primary`, `text-secondary`, `bg-accent-*`, `shadow-brutal-*`. Never use `dark:` color classes, raw hex colors, or arbitrary shadow values such as `shadow-[4px_4px_0px_#000]`. The CSS variables switch with `[data-theme]`, so one class works in both modes. If a token class is missing, add it to `app/globals.css`. |

### 0.4 Animations (`motion/react`)

* Root wrapped in `<MotionConfig reducedMotion="user">`.
* Use stable `key` and `layoutId` (`car-${id}`, `hanoi-disk-${disk}`, `tree-node-${node.id}`).
* Keep durations snappy (`0.2s` to `0.4s`) so step scrubbing stays responsive.

### 0.5 Accessibility (WCAG AA)

* Text contrast at least **4.5:1** (`--text-on-accent: #141413` on all bright fills).
* Use semantic `<button>` and `<a>` elements with `aria-label` on icon-only buttons.
* Zero emojis in application UI; use crisp SVG icons from `lucide-react`. Warnings use an icon plus a plain sentence, not an emoji or an em dash.
* Every animation respects `prefers-reduced-motion` (`motion-safe:` classes, or a `@media (prefers-reduced-motion: reduce)` override).

## 1. Visual Theme Direction & 3-Mode Learning Lab Paradigm

### 1.1 Neobrutalist Tactile Rules (Light & Dark Modes)

1. **Thick Crisp Borders (`2px` to `3px`):** Solid high-contrast ink borders (`#141413` in Light Mode; `#F4F1EA` in Dark Mode).
2. **Hard Offset Shadows (Zero Blur):** Crisp unblurred shadows (`shadow-brutal-sm`, `shadow-brutal-md`, `shadow-brutal-lg`).
3. **Tactile Press Physics:** Hover lifts (`-2px, -2px`), press sinks (`+2px, +2px`).
4. **Dual Voice Typography:** Geometric display headings (`Space Grotesk`), readable sans body copy (`Plus Jakarta Sans`), and monospace (`JetBrains Mono`) for code tracers, Big-O badges, memory frames, and step counters.

### 1.2 Standardized 3-Mode Case Study Workbench (`SCR-01` to `SCR-05`)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ CASE STUDY TOP BAR                                                                │
│ [Icon] Case Study Title  [Paradigm Pill]  | [Visualizer] [Challenge] [Theory]    │
├───────────────────────────────────────────────────────────────────────────────────┤
│ HEADER & COMPLEXITY BAR                                                           │
│ Clear learner subtitle                   | [ Time: O(...) | Aux Space: O(...) ]  │
├───────────────────────────────────────────────────────────────────────────────────┤
│ BLOCK 1: PHYSICAL VISUALIZER STAGE (Motion Smooth Transitions)                    │
│ • Interactive SVG / Container Stage (Garage, Queue Lane, Tree Canvas, Hanoi Rods) │
├───────────────────────────────────────────────────────────────────────────────────┤
│ BLOCK 2: EXECUTION PROGRESS & TIMELINE SCRUBBER (or Challenge Dock)               │
│ • Step Scrubber Slider (Step 0 / N) + Move Counter + [0.5x][1x][1.5x][2x][3x]     │
├───────────────────────────────────────────────────────────────────────────────────┤
│ BLOCK 3: LIVE EXECUTION MEMORY / CALL STACK INSPECTOR                             │
├───────────────────────────────────────────────────────────────────────────────────┤
│ BLOCK 4: SYNCHRONIZED ALGORITHM TRACER (Active Line + Simple Step Explanation)    │
├───────────────────────────────────────────────────────────────────────────────────┤
│ BLOCK 5: KEYBOARD SHORTCUTS & MATHEMATICAL PROOF FOOTER                           │
│ • [Space] Play/Pause  [->] Step Next  [<-] Step Prev  [R] Reset | [View Proof]    │
└───────────────────────────────────────────────────────────────────────────────────┘
```

* **Mode 1 (`Algorithm Visualizer`):** Timeline scrubbing (`0.5x` to `3x`), live Memory/Call Stack inspector, and Synchronized Algorithm Tracer.
* **Mode 2 (`Interactive Challenge`):** Manual sandbox controls, Challenge Status Banner ("Playing as <name>" with an `Edit name` button), auto-graded verification, and automatic submission to PostgreSQL / offline cache.
* **Mode 3 (`Theory & Proof`):** Simple real-world analogies, Time/Space breakdowns, algorithm rules, safety checks, and accurate step-by-step mathematical proofs.

## 2. Core Learning Platform Features

1. **Dual-Mode Workbench (`Visualizer` vs. `Interactive Challenge`):** Watch step-by-step animations or solve tasks manually.
2. **Synchronized Algorithm Line Tracer (`AlgorithmTracerCard.tsx`):** Highlights `activeCodeLine` with an `Executing` badge and simple narration.
3. **Live Memory & Auxiliary Structure Inspector (`MemoryInspectorCard.tsx`):** Shows `Temporary Street Holding Stack` (CS #1), `FRONT`/`REAR` pointers (CS #2), traversal recursion stacks & `LEFT (<)`/`RIGHT (>)` comparison paths (CS #3/#4), and `Call Stack in Memory` (CS #5).
4. **Expression & Inorder Binary Tree Visualizer (`SCR-03`):** Builds balanced trees from comma-separated Inorder sequences (`D, B, E, A, F, C, G`) AND full AST expression trees from infix math strings (`A+B^C/D*E^F-G*H` and implicit multiplication `A+BC/DEF-GH`) with dynamic SVG canvas height.
5. **Mastery Dashboard with Recharts Progress Chart & Search (`SCR-06`):** Displays a Recharts `LineChart` tracking completion percentages (`0%` to `100%`) over time for all 5 case study labs plus live Search across the 5 labs/badges, all 15 Challenge Arena challenges, and simulation activity.
6. **Global Leaderboard for All 15 Guided Challenge Arena Challenges (`SCR-08`):** Unifies rankings across all 15 Challenge Arena tasks (filterable by Case Study, Difficulty, Challenge, and Search), Towers of Hanoi Hall of Fame (`/api/scores`), and Saved Binary/BST Tree Gallery (`/api/trees`).
7. **Global Keyboard Shortcuts & Shareable URL State:** Supports `Space` (Play/Pause), `ArrowRight` (Step Next), `ArrowLeft` (Step Prev), `R` (Reset), `1`/`2`/`3` (mode tabs), and URL query parameters (`?mode=challenge&challengeId=...`).
8. **Passwordless Player Profiles (Section 13):** A nickname, a generated avatar, and a private browser ID. No login, no password, no email. One personal-best row per challenge, and a `You` badge on the leaderboard.
9. **Full-Screen Hero with Live Mini Hanoi Demo (Section 13.2):** The home page opens with a headline, three stat pills, two clear buttons, and a real 3-disk Hanoi solve playing on a retro window.
10. **Loading, Offline & Error Recovery (Section 14):** Boot screen, sticky connection banner, skeleton placeholders, and friendly error and 404 screens. Labs keep working offline.

## 3. Color Palettes & Theming (Light & Dark Modes)

All bright accent fills pair with `#141413` (`--text-on-accent`) in both Light and Dark themes to guarantee WCAG AA contrast.

### 3.1 Light Mode ("Warm Editorial Paper")

* `bg-canvas`: `#FAF7F0` | `bg-surface`: `#FFFFFF` | `bg-surface-muted`: `#F1ECE1` | `border-ink`: `#141413`
* `text-primary`: `#141413` | `text-secondary`: `#4A4843`
* Accents: `accent-lime` (`#D4FF33`), `accent-indigo` (`#635BFF`), `accent-lavender` (`#C7B9FF`), `accent-yellow` (`#FFE66D`), `accent-coral` (`#FF6B6B`), `accent-mint` (`#2EC4B6`), `accent-sky` (`#38BDF8`)

### 3.2 Dark Mode ("Midnight Brutalist Workbench")

* `bg-canvas`: `#0B0D14` | `bg-surface`: `#131622` | `bg-surface-muted`: `#1B1F30` | `border-ink`: `#F4F1EA`
* `text-primary`: `#F7F5EE` | `text-secondary`: `#9CA3AF`
* Accents: `accent-lime` (`#C8F526`), `accent-indigo` (`#635BFF`), `accent-lavender` (`#A78BFA`), `accent-yellow` (`#FBBF24`), `accent-coral` (`#F87171`), `accent-mint` (`#10B981`), `accent-sky` (`#06B6D4`)

## 4. Semantic Colors (DSA State Mapping)

| Semantic Token | Light Fill | Dark Fill | DSA Meaning |
| :--- | :--- | :--- | :--- |
| `--state-idle` | `#FFFFFF` | `#131622` | Unvisited node, empty slot, idle memory frame |
| `--state-active` | `#FFE66D` | `#FBBF24` | Active tree node, selected disk, executing code line |
| `--state-visited` | `#2EC4B6` | `#10B981` | Completed traversal node, parked car, target goal |
| `--state-displaced` | `#C7B9FF` | `#A78BFA` | Temporary street holding cars, waiting stack frames |
| `--state-error` | `#FF6B6B` | `#F87171` | Garage full (`REJECTED`), duplicate BST key, illegal disk drop |
| `--state-optimal` | `#D4FF33` | `#C8F526` | Optimal solution achieved, primary action CTA |

## 5. Typography & Layout Tokens

* **Fonts (`app/layout.tsx`):** `Space Grotesk` (`--font-display`), `Plus Jakarta Sans` (`--font-sans`), `JetBrains Mono` (`--font-mono`).
* **Radii & Borders:** `rounded-2xl` (cards/stages), `rounded-xl` (controls/keycaps), `border-2` (standard controls), `border-[3px]` (primary stages and modals), `shadow-brutal-sm/md/lg`.

## 6. Complete Screen Inventory & Count

The platform consists of **9 Core Routed Screens (`SCR-00` to `SCR-08`)**, **3 Standardized Learning Modes** inside each case study, and **5 Overlays/Modals** (plus 4 system screens: boot, error, 404, and root error):

| Screen ID | Route | Screen Name | Simple Learner Description |
| :--- | :--- | :--- | :--- |
| `SCR-00` | `/` | Overview Hub | A full-screen welcome with a live Towers of Hanoi demo, then all 5 interactive labs and links to your Dashboard, Challenge Arena, and Global Leaderboard. |
| `SCR-01` | `/case-studies/stack-parking` | Case Study #1: Stack Parking Garage | Watch how cars enter and back out of a narrow dead-end garage using Last-In, First-Out rules. |
| `SCR-02` | `/case-studies/queue-parking` | Case Study #2: Queue Parking Lane | See how a one-way drive-through lane lets the front car exit without blocking traffic. |
| `SCR-03` | `/case-studies/binary-tree` | Case Study #3: Binary Tree & Traversals | Build balanced binary trees from lists or math expressions like `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH`, then step through Preorder, Inorder, and Postorder. |
| `SCR-04` | `/case-studies/bst` | Case Study #4: Binary Search Tree (BST) | Insert numbers so smaller keys go left and larger keys go right, skip duplicates, and read values in sorted order. |
| `SCR-05` | `/case-studies/hanoi` | Case Study #5: Towers of Hanoi | Move disks across three pegs while watching recursive function calls push and pop on the Call Stack. |
| `SCR-06` | `/dashboard` | Learner Mastery Dashboard | View your progress chart over time for all 5 labs, unlock badges, track XP and streaks, and search any lab, challenge, or activity. |
| `SCR-07` | `/challenges` | Guided Challenge Arena (15 Tasks) | Pick from 15 hands-on Beginner, Intermediate, and Boss tasks to practice and earn XP. |
| `SCR-08` | `/leaderboard` | Global Leaderboard & Saved Trees | Compare rankings across all 15 Guided Challenge Arena challenges, check Towers of Hanoi fastest solves, and reopen saved trees. |

**System screens (not routed hubs):**

| Screen | File | Simple Learner Description |
| :--- | :--- | :--- |
| Boot screen | `app/loading.tsx` | A small Hanoi animation while a page loads. |
| Error screen | `app/error.tsx` | "Something went wrong while loading this page. Your progress is safe on this device." with a retry button. |
| Not found | `app/not-found.tsx` | "We could not find that page." with two ways back. |
| Root error | `app/global-error.tsx` | The same message as the error screen, for crashes in the root layout. |

## 7. User Journey & Execution Flows (Mermaid Diagrams)

### 7.1 Complete User Navigation Flow (9 Routed Screens)

```mermaid
flowchart TD
    SCR00["SCR-00: Overview Hub (/)"]

    subgraph LEARNING_PLATFORM["Platform Hubs"]
        SCR06["SCR-06: Mastery Dashboard + Recharts & Search (/dashboard)"]
        SCR07["SCR-07: Guided Challenge Arena (/challenges)"]
        SCR08["SCR-08: Global Leaderboard & Saved Trees (/leaderboard)"]
    end

    subgraph CASE_STUDIES["5 Interactive Case Study Workbenches"]
        SCR01["SCR-01: Stack Parking (LIFO)"]
        SCR02["SCR-02: Queue Parking (FIFO)"]
        SCR03["SCR-03: Binary Tree & Expressions"]
        SCR04["SCR-04: Binary Search Tree (BST)"]
        SCR05["SCR-05: Towers of Hanoi (Recursion)"]
    end

    subgraph WORKBENCH_MODES["3-Mode Workbench Loop (SCR-01 to SCR-05)"]
        M1["MODE-01: Algorithm Visualizer"]
        M2["MODE-02: Interactive Challenge"]
        M3["MODE-03: Theory & Simple Proof"]
    end

    OUTCOME["Unlock Badge + Publish Challenge Score to PostgreSQL / localStorage"]

    SCR00 --> CASE_STUDIES
    SCR00 --> SCR06
    SCR00 --> SCR07
    SCR00 --> SCR08

    SCR06 -->|"Search or Resume Lab"| CASE_STUDIES
    SCR07 -->|"Launch Any of 15 Challenges"| CASE_STUDIES
    SCR08 -->|"Open Saved Tree (?treeId=...)"| SCR03
    SCR08 -->|"Open Saved BST (?treeId=...)"| SCR04

    SCR01 & SCR02 & SCR03 & SCR04 & SCR05 --> M1
    M1 <--> M2
    M2 <--> M3
    M3 <--> M1

    M2 -->|"Pass Any Challenge"| OUTCOME
    OUTCOME -->|"View Global Ranking"| SCR08
    OUTCOME -->|"See Progress Chart & XP"| SCR06
```

### 7.2 Player Identity & Offline Flow

```mermaid
flowchart TD
    OPEN["Learner opens /case-studies/* or /challenges"] --> LOADED{"Profile loaded and not onboarded and not dismissed this tab?"}
    LOADED -->|"Yes"| MODAL["Welcome Nickname Modal"]
    LOADED -->|"No"| PLAY["Play the lab"]
    MODAL -->|"Start Exploring"| SAVED["Name saved + toast NOTIF-06"]
    MODAL -->|"Continue as Guest"| GUEST["AlgoExplorer #NN saved"]
    MODAL -->|"Esc or backdrop"| DISMISS["Dismissed for this tab only"]
    SAVED --> PLAY
    GUEST --> PLAY
    DISMISS --> PLAY
    PLAY -->|"Clear a challenge"| NAME["ensurePlayerName() assigns a guest name if needed"]
    NAME --> SEND["publishChallengeScore through fetchWithSlowDetection"]
    SEND -->|"200 or 201"| DONE["Leaderboard shows personal best + You badge"]
    SEND -->|"Offline, timeout, or 503"| QUEUE["Saved on this device + banner"]
    QUEUE -->|"online event, retries 2s 4s 8s 30s"| SEND
```

## 8. Information Architecture & Navigation Shell (`app/layout.tsx`)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ COLLAPSIBLE SIDEBAR (250px) │ WORKBENCH HEADER BAR (64px)                         │
│                             │ [Case Study Title] [Paradigm Pill]                  │
│ [Logo: DSA.LAB]             │ [Visualizer] [Challenge] [Theory & Proof]           │
│ [Avatar] Name [Pencil]      │                                                     │
│                             ├─────────────────────────────────────────────────────┤
│ PLATFORM HUBS               │ WORKSPACE STAGE (max-w-6xl mx-auto px-4 md:px-8)    │
│ • Overview Hub (/)          │                                                     │
│ • Mastery Dashboard         │ • On SCR-01..05: 3-Mode Interactive Workbench       │
│ • Challenge Arena (15)      │ • On SCR-06..08: Charts, Search, Arena & Rankings   │
│ • Global Leaderboard        │                                                     │
│ ─────────────────────────── │                                                     │
│ 5 CASE STUDY LABS           │                                                     │
│ • CS #1 Stack Garage        │                                                     │
│ • CS #2 Queue Lane          │                                                     │
│ • CS #3 Binary Tree         │                                                     │
│ • CS #4 Search Tree         │                                                     │
│ • CS #5 Hanoi Towers        │                                                     │
│ ─────────────────────────── │                                                     │
│ [Mastery Bar: X / 5 Labs]   │                                                     │
│ [Light/Dark Theme Toggle]   │                                                     │
└─────────────────────────────┴─────────────────────────────────────────────────────┘
```

`NetworkStatusBanner` renders as the first child of the main shell (`sticky top-0 z-50`), so it sits above the Sidebar and the header. The profile pill sits directly under the logo and is repeated at the top of the mobile drawer.

## 9. Detailed Screen-by-Screen Specifications

### 9.1 Hubs (`SCR-00`, `SCR-06`, `SCR-07`, `SCR-08`)

* **`SCR-00`: Overview Hub (`/`)**: Full-screen Hero (Section 13.2) followed by `<section id="case-studies-grid">` holding 5 Case Study Bento Cards (`Visualizer` & `Challenge` launch buttons), and 3 Quick-Access cards linking directly to Mastery Dashboard (`SCR-06`), 15-Challenge Arena (`SCR-07`), and Global Leaderboard (`SCR-08`).
* **`SCR-06`: Learner Mastery Dashboard (`/dashboard`)**:
  * Search bar in header filtering the 5 labs/badges, all 15 Guided Challenge Arena challenges (with direct Launch buttons), and recent simulation activity.
  * Top metrics row: Mastery Completion Ring (`X / 15`), Total XP (`up to 1,750 XP`), and Daily Study Streak.
  * **Recharts `LabProgressChart`:** Line chart plotting `0%` to `100%` completion over time for Stack Parking, Queue Parking, Binary Tree, BST, and Towers of Hanoi, with interactive toggle pills and custom Neobrutalist tooltip.
  * 5 Mastery Badge cards (`LIFO Master`, `FIFO Traffic Controller`, `Tree Walker`, `Balanced Architect`, `Optimal Recursion 2^N - 1`) and filtered Activity Feed.
* **`SCR-07`: Guided Challenge Arena (`/challenges`)**: Filterable directory (`All (15)`, `Beginner`, `Intermediate`, `Boss`) routing directly into Challenge Mode (`/case-studies/[slug]?mode=challenge&challengeId=...`).
* **`SCR-08`: Global Leaderboard & Saved Trees (`/leaderboard`)**:
  * **Section 1 (`ChallengeLeaderboard`):** Global leaderboard across **all 15 Guided Challenge Arena challenges** (one personal-best row per player per challenge, with a `You` badge on your own rows) with Top 3 XP Leaders cards, Case Study filter tabs, Difficulty filter tabs, 15 individual challenge filter pills, Search bar, and ranked table.
  * **Section 2 (`HallOfFame`):** Towers of Hanoi optimal efficiency leaderboard filterable by disk count (`3` to `7`).
  * **Section 3 (`TreeGallery`):** Saved Binary Tree and BST configurations with `Open in Visualizer` links.

### 9.2 Case Study Workbenches (`SCR-01` to `SCR-05`)

* **`SCR-01`: Stack Parking Garage (`/case-studies/stack-parking`)**
* **`SCR-02`: Queue Parking Lane (`/case-studies/queue-parking`)**
* **`SCR-03`: Binary Tree & Traversals (`/case-studies/binary-tree`)**: Dual-mode parser auto-detecting comma-separated Inorder sequences (`D, B, E, A, F, C, G`) or algebraic infix expressions (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`) with dynamic SVG height (`viewBox="0 0 900 ${svgHeight}"`).
* **`SCR-04`: Binary Search Tree (`/case-studies/bst`)**
* **`SCR-05`: Towers of Hanoi (`/case-studies/hanoi`)**

All 5 workbenches display `ChallengeStatusBanner` in Challenge Mode (showing "Playing as <name>" and an `Edit name` button that opens the nickname modal) and publish cleared challenges automatically to `/api/challenge-scores` with browser `localStorage` fallback.

## 10. Component Contracts

| Component | File Path | Required Props Contract |
| :--- | :--- | :--- |
| `CaseStudyHeader` | `components/layout/CaseStudyHeader.tsx` | `title`, `paradigmBadge`, `activeMode`, `onModeChange`, `complexity` |
| `CaseStudyWorkbench` | `components/workbench/CaseStudyWorkbench.tsx` | `slug`, `stageContent`, `scrubberSlot`, `challengeDockSlot`, `memoryConfig`, `tracerConfig` |
| `ChallengeStatusBanner` | `components/workbench/ChallengeStatusBanner.tsx` | `challenge`, `isCompleted`, `playerName`, `onEditName` |
| `LabProgressChart` | `components/dashboard/LabProgressChart.tsx` | `completions: ChallengeCompletionEntry[]` |
| `ChallengeLeaderboard` | `components/leaderboard/ChallengeLeaderboard.tsx` | `scores: ChallengeScoreRecord[]` (each may carry `isYou?`), `loading`, `offlineNotice` |
| `ShortcutFooterBar` | `components/layout/ShortcutFooterBar.tsx` | `onOpenProofModal: () => void` |
| `TreeCanvasView` | `components/visualizers/TreeCanvasView.tsx` | `root`, `activeNodeId`, `visitedIds`, `showDirectionLabels?` |
| `AvatarBadge` | `components/ui/AvatarBadge.tsx` | `seed`, `name`, `size?: 'sm' \| 'md'`, `label?` |
| `WelcomeNicknameModal` | `components/layout/WelcomeNicknameModal.tsx` | No props. Reads the profile through `useLearnerProgress`. |
| `HeroSection` | `components/home/HeroSection.tsx` | `onLaunchLab`, `onEnterArena`, `previewSlot` |
| `MiniHanoiPreview` | `components/home/MiniHanoiPreview.tsx` | `autoPlay?` (default `true`), `intervalMs?` (default `1200`) |
| `NetworkStatusBanner` | `components/ui/NetworkStatusBanner.tsx` | No props. Listens to browser and `dsa:*` events. |
| `SkeletonCard` | `components/ui/SkeletonCard.tsx` | `variant: 'card' \| 'row' \| 'chart' \| 'podium'`, `count?` |
| `HanoiVictoryModal` | `components/visualizers/HanoiVictoryModal.tsx` | The submit callback takes no name argument. Shows "Submitting as <name>" and a `Change` button. |

## 11. Modals & Notifications

* **Toasts:** `NOTIF-01` (Garage Full), `NOTIF-02` (BST Duplicate Ignored), `NOTIF-03` (Illegal Hanoi Drop), `NOTIF-04` (Challenge Cleared + Score Published), `NOTIF-05` (Synced to PostgreSQL / Offline Fallback), `NOTIF-06` (Nickname saved).
* **Modals:** `WelcomeNicknameModal` (welcome and rename modes), `HanoiVictoryModal`, `ProofModal` (accurate step-by-step mathematical proofs), `ShortcutsModal`, and Mobile Nav Drawer.

## 12. Quality & Responsive Rules

* Verified at `375px` (Mobile), `768px` (Tablet), and `1440px` (Desktop) across all 9 routed screens (`SCR-00` to `SCR-08`) in both Light and Dark themes.
* Zero horizontal page overflow; dynamic SVG `viewBox` prevents tall expression trees from clipping.
* The Hero, modal, banner, and error screens are also checked at these three widths, in both themes, and with `prefers-reduced-motion` on.
* No hydration warnings: server and first client render match (components that depend on the profile return `null` or a skeleton until `isProfileLoaded`).

## 13. Player Profile, Hero & Nickname UI (Version 3.1)

### 13.1 Principles

* **No login wall.** A learner can use every lab without choosing a name. A guest name is assigned silently at the first score.
* **One identity everywhere.** The Sidebar pill, nickname modal, Hero, banners, and Victory Modal all read the same profile store, so a rename shows up everywhere at once.
* **Plain words.** All copy is short and written for beginners. No emojis. No em dashes.

### 13.2 Full-Screen Hero (`SCR-00`)

* **Frame:** `min-h-[calc(100dvh-4rem)]`, grid `lg:grid-cols-[3fr_2fr]` with `gap-8` and `items-center`. One column on small screens: text first, demo second.
* **Left column:**
  * Badge (lime, mono): `CS-201 // INTERACTIVE DSA LEARNING LAB`.
  * One `h1` (display font, `text-5xl` up to `md:text-7xl`): "See Algorithms Think. Step by Step."
  * Subtitle: "Watch stacks, queues, trees, and recursion run one step at a time. Pick a lab, press play, then try the challenge yourself."
  * Three stat pills: `5 Interactive Labs`, `15 Guided Challenges`, `0 Login Walls`.
  * Primary button `Launch Learning Lab` (ArrowDown icon, lime) and secondary button `Enter Challenge Arena` (ArrowRight icon).
* **Right column (`MiniHanoiPreview`):** Retro window frame `border-[3px] border-ink shadow-brutal-lg rounded-2xl bg-surface` with a title bar (three small square dots and the title `hanoi.demo`). It plays an optimal 3-disk solve from `TowersOfHanoiGame.generateOptimalSolution(3)` using the real `HanoiBoardView` (no Hanoi rules in the component). Only steps that move a disk, plus the starting position, are shown. After the last move it waits 2000 ms and loops.
* **Demo controls:** three icon buttons with aria-labels (Play or Pause, Step, Replay), and a tap on the board toggles play. Caption (no `aria-live`): "Solving 3 disks in 7 moves". The timer pauses when the tab is hidden and when the learner prefers reduced motion (the demo starts paused).
* **Launch behavior:** returning learner (`hasOnboarded`) scrolls to `#case-studies-grid` (`smooth`, or `auto` with reduced motion). New learner opens the nickname modal and scrolls after the `dsa:onboarding-complete` event. While the profile is still loading, the button behaves like the new-learner case. `Enter Challenge Arena` goes to `/challenges`.
* **Fallback:** a static three-disk drawing with the same frame and caption can ship first, then be swapped for the live version without changing `HeroSection`.

### 13.3 Welcome Nickname Modal

Built on the existing `Modal` primitive. Mounted once in `app/layout.tsx` inside `ToastProvider`.

| Part | Welcome mode (first visit) | Rename mode (pencil button) |
| :--- | :--- | :--- |
| Title | "Welcome to DSA.LAB" | "Change your nickname" |
| Body | "Pick a nickname for the leaderboard. No account or password needed." | "Your scores keep their place. Only the name changes." |
| Field | Text input with live `AvatarBadge` preview (initial `?` when empty) | Same |
| Helper text | "At least 2 characters (unlimited length). Letters, numbers, spaces, and . _ - # only." and a live counter showing the length (for example `7 chars`) | Same |
| Primary button | `Start Exploring` (ArrowRight icon) | `Save name` |
| Secondary button | `Continue as Guest` | `Cancel` |

* **Opens when** the profile is loaded, the learner has not onboarded, it was not dismissed in this tab, and the path starts with `/case-studies` or equals `/challenges`; or when `isOnboardingOpen` is true (rename mode if already onboarded).
* **Keyboard and focus:** focus goes to the input on open, `Enter` submits, focus stays trapped, and `Esc` or the backdrop dismisses for this tab (welcome mode) or closes (rename mode).
* **Length:** the input has no `maxLength` attribute and the counter is only informational (`{normalized.length} chars`).
* **Validation:** `validatePlayerName`. The inline error appears only after the first submit attempt or blur, never on the first keystroke.
* **Success:** toast `NOTIF-06` ("Nickname saved"), the modal closes, and `dsa:onboarding-complete` is dispatched for the Hero.
* **Hydration:** returns `null` until `isProfileLoaded`.

### 13.4 Sidebar Profile Pill

* **Placement:** directly under the logo. Repeated at the top of the mobile drawer.
* **States:**
  * Loading: a skeleton pill.
  * Not onboarded: a button "Choose a nickname".
  * Onboarded: `AvatarBadge` (`sm`) + truncated name + a `Pencil` icon button.
  * Collapsed sidebar: avatar only, with `aria-label="Edit nickname, currently <name>"`.
* **Action:** the pencil calls `openOnboardingModal()`. No existing navigation item changes.

### 13.4b Long Nickname Display Rules

Nicknames have no maximum length, so every place that shows a name must protect the layout:

* **Table cells** (`ChallengeLeaderboard`, `HallOfFame`, `TreeGallery`): `max-w-[220px] truncate` plus a `title` attribute with the full name, so hovering shows it.
* **Cards and wrapping text** (podium cards, gallery cards): `break-words` so a long word wraps instead of overflowing.
* **Sidebar pill:** keeps the truncated name (Section 13.4).

### 13.5 Avatar Badge

* **Sizes:** `sm` 32px and `md` 48px. `border-2 border-ink shadow-brutal-sm`.
* **Shape:** `circle` (`rounded-full`), `square` (`rounded-xl`), or `diamond` (shell rotated 45 degrees, initials rotated back).
* **Color:** the accent token chosen by `avatarFromSeed` (`bg-accent-<tone>`), with ink text (`--text-on-accent`) in both themes. Initials use the mono font (first two, or `AE` for a guest name).
* **A11y:** `aria-hidden="true"` when the name is shown next to it. Pass `label` when it appears alone.

### 13.6 Challenge Banner & Victory Modal Changes

* `ChallengeStatusBanner` shows "Playing as <name>" and an `Edit name` button (`onEditName`). The free-text name input is removed.
* `HanoiVictoryModal` shows "Submitting as <name>" and a `Change` text button. The page calls `ensurePlayerName()` right before it publishes a score.

## 14. Loading, Offline & Error Screens (Version 3.1)

### 14.1 Boot Screen (`app/loading.tsx`)

* Server component with no hooks and no motion library. Centered window frame (`min-h-[calc(100dvh-4rem)]`, `border-[3px] border-ink shadow-brutal-lg rounded-2xl bg-surface`).
* A peg and three disks (40px, 64px, 88px wide; yellow, mint, sky tokens) hop in turn using `.boot-disk-1` to `.boot-disk-3` (`disk-hop`, 2.4s loop, delays `0s`, `0.3s`, `0.6s`).
* An indeterminate progress bar (`border-2 border-ink`, lime block using `bar-slide`, 1.6s loop) and the mono text `INITIALIZING DSA ENGINE...`.
* `role="status"`, `aria-live="polite"`, and `<span className="sr-only">Loading the lab</span>`. All animations are off under `prefers-reduced-motion: reduce`.

### 14.2 Network Status Banner

Sticky bar (`sticky top-0 z-50 border-b-[3px] border-ink`, ink text on every bright fill, `role="status"`, `aria-live="polite"`). Slides down with `motion-safe:` classes only. One message at a time, in this priority: offline, then slow, then back online.

| State | Text | Icon | Fill |
| :--- | :--- | :--- | :--- |
| Offline | "You are offline. Labs still work. Scores are saved on this device and will sync when you reconnect." | `WifiOff` | coral |
| Slow | "Slow connection detected. Labs still work. Leaderboard saves will retry automatically." (with a close button, `aria-label="Dismiss connection notice"`) | `TriangleAlert` | yellow |
| Back online | "Back online. Syncing saved results..." (shown for 3 seconds) | `Wifi` | mint |

The slow state clears after 15 seconds or on `dsa:network-ok`. Online state comes from `useSyncExternalStore` (server snapshot is `true`).

### 14.3 Skeleton Shapes (`SkeletonCard`)

Base style: `bg-surface-muted border-2 border-ink rounded-2xl motion-safe:animate-pulse`. Wrapper has `aria-busy="true"` and a `sr-only` text "Loading content". The shapes are `aria-hidden="true"`. Heights match the real content so nothing jumps.

| Variant | Shape | Used by |
| :--- | :--- | :--- |
| `card` | Rounded block with a title bar and two text lines | Dashboard metrics row (count 3), `TreeGallery` (count 3) |
| `row` | One full-width table row (avatar circle, two text bars, number bar) | `ChallengeLeaderboard` (count 6), `HallOfFame` (count 6) |
| `chart` | Large block with axis lines and a few bars | Dashboard in place of `LabProgressChart` |
| `podium` | Three side-by-side blocks, the middle one taller | `ChallengeLeaderboard` Top 3 area |

### 14.4 Error, 404 and Root Error Screens

* **`app/error.tsx` (client):** Badge `ERR-<digest>` (or `ERR-LOCAL`), the text "Something went wrong while loading this page. Your progress is safe on this device.", primary `Retry Connection` (`RotateCw` icon, calls `reset()`), secondary link `Return to Overview Hub` (`Home` icon, to `/`). The error is logged with `console.error` inside `useEffect`. `error.message` and stack traces are never shown.
* **`app/not-found.tsx`:** Badge `404`, "We could not find that page.", buttons `Return to Overview Hub` and `Open Challenge Arena` (to `/challenges`).
* **`app/global-error.tsx` (client, stretch):** Own `<html lang="en" data-theme="light">` and `<body>`, imports `./globals.css`, same text as the error screen with a plain `<a href="/">` as the secondary action. Root layout errors bypass `error.tsx`, which is why this file exists.