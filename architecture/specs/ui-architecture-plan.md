# UI Architecture Plan: DSA Interactive Learning Platform (Neobrutalism Edition)

**Design Tokens File:** `app/globals.css`

**Theme Direction:** Tactile Neobrutalism (Crisp Ink Borders, Hard Offset Shadows, High-Contrast Pastel & Acid Surfaces, Playful Editorial Typography)

**Primary UI/UX Owners:** John Patrick Buslon & Tricia Mae Florendo

**Engineering Binding Partners:** Yanah Tarroza (Lead Developer) & Vittorio Polo (Developer)

> **Design Ownership Note:** This document defines the **architectural contracts, 3-mode learning lab layout, complete 9-screen inventory (`SCR-00` to `SCR-08`), token structure, user/system flows, Recharts Dashboard visualization & Search layout, Global Leaderboard across all 15 challenges, component props, and accessibility rules** for the 4-Tier Layered Architecture. Every screen description uses plain, learner-friendly wording with zero em dashes.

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

### 0.4 Animations (`motion/react`)

* Root wrapped in `<MotionConfig reducedMotion="user">`.
* Use stable `key` and `layoutId` (`car-${id}`, `hanoi-disk-${disk}`, `tree-node-${node.id}`).
* Keep durations snappy (`0.2s` to `0.4s`) so step scrubbing stays responsive.

### 0.5 Accessibility (WCAG AA)

* Text contrast at least **4.5:1** (`--text-on-accent: #141413` on all bright fills).
* Use semantic `<button>` and `<a>` elements with `aria-label` on icon-only buttons.
* Zero emojis in application UI; use crisp SVG icons from `lucide-react`.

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
* **Mode 2 (`Interactive Challenge`):** Manual sandbox controls, Challenge Status Banner with editable Leaderboard Player Name, auto-graded verification, and automatic submission to PostgreSQL / offline cache.
* **Mode 3 (`Theory & Proof`):** Simple real-world analogies, Time/Space breakdowns, algorithm rules, safety checks, and accurate step-by-step mathematical proofs.

## 2. Core Learning Platform Features

1. **Dual-Mode Workbench (`Visualizer` vs. `Interactive Challenge`):** Watch step-by-step animations or solve tasks manually.
2. **Synchronized Algorithm Line Tracer (`AlgorithmTracerCard.tsx`):** Highlights `activeCodeLine` with an `Executing` badge and simple narration.
3. **Live Memory & Auxiliary Structure Inspector (`MemoryInspectorCard.tsx`):** Shows `Temporary Street Holding Stack` (CS #1), `FRONT`/`REAR` pointers (CS #2), traversal recursion stacks & `LEFT (<)`/`RIGHT (>)` comparison paths (CS #3/#4), and `Call Stack in Memory` (CS #5).
4. **Expression & Inorder Binary Tree Visualizer (`SCR-03`):** Builds balanced trees from comma-separated Inorder sequences (`D, B, E, A, F, C, G`) AND full AST expression trees from infix math strings (`A+B^C/D*E^F-G*H` and implicit multiplication `A+BC/DEF-GH`) with dynamic SVG canvas height.
5. **Mastery Dashboard with Recharts Progress Chart & Search (`SCR-06`):** Displays a Recharts `LineChart` tracking completion percentages (`0%` to `100%`) over time for all 5 case study labs plus live Search across the 5 labs/badges, all 15 Challenge Arena challenges, and simulation activity.
6. **Global Leaderboard for All 15 Guided Challenge Arena Challenges (`SCR-08`):** Unifies rankings across all 15 Challenge Arena tasks (filterable by Case Study, Difficulty, Challenge, and Search), Towers of Hanoi Hall of Fame (`/api/scores`), and Saved Binary/BST Tree Gallery (`/api/trees`).
7. **Global Keyboard Shortcuts & Shareable URL State:** Supports `Space` (Play/Pause), `ArrowRight` (Step Next), `ArrowLeft` (Step Prev), `R` (Reset), `1`/`2`/`3` (mode tabs), and URL query parameters (`?mode=challenge&challengeId=...`).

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

The platform consists of **9 Core Routed Screens (`SCR-00` to `SCR-08`)**, **3 Standardized Learning Modes** inside each case study, and **4 Overlays/Modals**:

| Screen ID | Route | Screen Name | Simple Learner Description |
| :--- | :--- | :--- | :--- |
| `SCR-00` | `/` | Overview Hub | Welcome page with all 5 interactive labs and links to your Dashboard, Challenge Arena, and Global Leaderboard. |
| `SCR-01` | `/case-studies/stack-parking` | Case Study #1: Stack Parking Garage | Watch how cars enter and back out of a narrow dead-end garage using Last-In, First-Out rules. |
| `SCR-02` | `/case-studies/queue-parking` | Case Study #2: Queue Parking Lane | See how a one-way drive-through lane lets the front car exit without blocking traffic. |
| `SCR-03` | `/case-studies/binary-tree` | Case Study #3: Binary Tree & Traversals | Build balanced binary trees from lists or math expressions like `A+B^C/D*E^F-G*H` and `A+BC/DEF-GH`, then step through Preorder, Inorder, and Postorder. |
| `SCR-04` | `/case-studies/bst` | Case Study #4: Binary Search Tree (BST) | Insert numbers so smaller keys go left and larger keys go right, skip duplicates, and read values in sorted order. |
| `SCR-05` | `/case-studies/hanoi` | Case Study #5: Towers of Hanoi | Move disks across three pegs while watching recursive function calls push and pop on the Call Stack. |
| `SCR-06` | `/dashboard` | Learner Mastery Dashboard | View your progress chart over time for all 5 labs, unlock badges, track XP and streaks, and search any lab, challenge, or activity. |
| `SCR-07` | `/challenges` | Guided Challenge Arena (15 Tasks) | Pick from 15 hands-on Beginner, Intermediate, and Boss tasks to practice and earn XP. |
| `SCR-08` | `/leaderboard` | Global Leaderboard & Saved Trees | Compare rankings across all 15 Guided Challenge Arena challenges, check Towers of Hanoi fastest solves, and reopen saved trees. |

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

## 8. Information Architecture & Navigation Shell (`app/layout.tsx`)

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ COLLAPSIBLE SIDEBAR (250px) │ WORKBENCH HEADER BAR (64px)                         │
│                             │ [Case Study Title] [Paradigm Pill]                  │
│ [Logo: DSA.LAB]             │ [Visualizer] [Challenge] [Theory & Proof]           │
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

## 9. Detailed Screen-by-Screen Specifications

### 9.1 Hubs (`SCR-00`, `SCR-06`, `SCR-07`, `SCR-08`)

* **`SCR-00`: Overview Hub (`/`)**: Simple hero introduction, 5 Case Study Bento Cards (`Visualizer` & `Challenge` launch buttons), and 3 Quick-Access cards linking directly to Mastery Dashboard (`SCR-06`), 15-Challenge Arena (`SCR-07`), and Global Leaderboard (`SCR-08`).
* **`SCR-06`: Learner Mastery Dashboard (`/dashboard`)**:
  * Search bar in header filtering the 5 labs/badges, all 15 Guided Challenge Arena challenges (with direct Launch buttons), and recent simulation activity.
  * Top metrics row: Mastery Completion Ring (`X / 15`), Total XP (`up to 1,750 XP`), and Daily Study Streak.
  * **Recharts `LabProgressChart`:** Line chart plotting `0%` to `100%` completion over time for Stack Parking, Queue Parking, Binary Tree, BST, and Towers of Hanoi, with interactive toggle pills and custom Neobrutalist tooltip.
  * 5 Mastery Badge cards (`LIFO Master`, `FIFO Traffic Controller`, `Tree Walker`, `Balanced Architect`, `Optimal Recursion 2^N - 1`) and filtered Activity Feed.
* **`SCR-07`: Guided Challenge Arena (`/challenges`)**: Filterable directory (`All (15)`, `Beginner`, `Intermediate`, `Boss`) routing directly into Challenge Mode (`/case-studies/[slug]?mode=challenge&challengeId=...`).
* **`SCR-08`: Global Leaderboard & Saved Trees (`/leaderboard`)**:
  * **Section 1 (`ChallengeLeaderboard`):** Global leaderboard across **all 15 Guided Challenge Arena challenges** with Top 3 XP Leaders cards, Case Study filter tabs, Difficulty filter tabs, 15 individual challenge filter pills, Search bar, and ranked table.
  * **Section 2 (`HallOfFame`):** Towers of Hanoi optimal efficiency leaderboard filterable by disk count (`3` to `7`).
  * **Section 3 (`TreeGallery`):** Saved Binary Tree and BST configurations with `Open in Visualizer` links.

### 9.2 Case Study Workbenches (`SCR-01` to `SCR-05`)

* **`SCR-01`: Stack Parking Garage (`/case-studies/stack-parking`)**
* **`SCR-02`: Queue Parking Lane (`/case-studies/queue-parking`)**
* **`SCR-03`: Binary Tree & Traversals (`/case-studies/binary-tree`)**: Dual-mode parser auto-detecting comma-separated Inorder sequences (`D, B, E, A, F, C, G`) or algebraic infix expressions (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`) with dynamic SVG height (`viewBox="0 0 900 ${svgHeight}"`).
* **`SCR-04`: Binary Search Tree (`/case-studies/bst`)**
* **`SCR-05`: Towers of Hanoi (`/case-studies/hanoi`)**

All 5 workbenches display `ChallengeStatusBanner` in Challenge Mode (allowing learners to set their Leaderboard Name) and publish cleared challenges automatically to `/api/challenge-scores` with browser `localStorage` fallback.

## 10. Component Contracts

| Component | File Path | Required Props Contract |
| :--- | :--- | :--- |
| `CaseStudyHeader` | `components/layout/CaseStudyHeader.tsx` | `title`, `paradigmBadge`, `activeMode`, `onModeChange`, `complexity` |
| `CaseStudyWorkbench` | `components/workbench/CaseStudyWorkbench.tsx` | `slug`, `stageContent`, `scrubberSlot`, `challengeDockSlot`, `memoryConfig`, `tracerConfig` |
| `ChallengeStatusBanner` | `components/workbench/ChallengeStatusBanner.tsx` | `challenge`, `isCompleted`, `playerName`, `onPlayerNameChange` |
| `LabProgressChart` | `components/dashboard/LabProgressChart.tsx` | `completions: ChallengeCompletionEntry[]` |
| `ChallengeLeaderboard` | `components/leaderboard/ChallengeLeaderboard.tsx` | `scores: ChallengeScoreRecord[]`, `loading`, `offlineNotice` |
| `ShortcutFooterBar` | `components/layout/ShortcutFooterBar.tsx` | `onOpenProofModal: () => void` |
| `TreeCanvasView` | `components/visualizers/TreeCanvasView.tsx` | `root`, `activeNodeId`, `visitedIds`, `showDirectionLabels?` |

## 11. Modals & Notifications

* **Toasts:** `NOTIF-01` (Garage Full), `NOTIF-02` (BST Duplicate Ignored), `NOTIF-03` (Illegal Hanoi Drop), `NOTIF-04` (Challenge Cleared + Score Published), `NOTIF-05` (Synced to PostgreSQL / Offline Fallback).
* **Modals:** `HanoiVictoryModal`, `ProofModal` (accurate step-by-step mathematical proofs), `ShortcutsModal`, and Mobile Nav Drawer.

## 12. Quality & Responsive Rules

* Verified at `375px` (Mobile), `768px` (Tablet), and `1440px` (Desktop) across all 9 routed screens (`SCR-00` to `SCR-08`) in both Light and Dark themes.
* Zero horizontal page overflow; dynamic SVG `viewBox` prevents tall expression trees from clipping.
