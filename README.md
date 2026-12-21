<div align="center">

<a href="https://krby-go.vercel.app/"><img src="./public/readme/hero.png" alt="KRBY.GO: learn DSA by playing" width="100%" /></a>

<img src="./public/readme/kirby-star.gif" width="220" alt="Kirby riding a star" />

<img src="./public/readme/ticker.gif" alt="Binary Tree, BST, Towers of Hanoi, Queue, Stack" width="100%" />

<img src="./public/readme/stats.png" alt="9 routed screens, 5 workbenches, 15 arena levels, 3 learning modes" width="100%" />

**[Play the live demo](https://krby-go.vercel.app/)** &nbsp; [Features](#features) &nbsp; [Workbenches](#modules) &nbsp; [Tech stack](#stack) &nbsp; [Run it](#run)

</div>

**KRBY.GO** is a Computer Engineering final project for Data Structures and Algorithms. It turns core CS concepts into visual sandboxes where you can step through execution, solve auto-graded challenges, and inspect proofs in one place.

<a id="features"></a>
<br />

<img src="./public/readme/banner-features.png" alt="What's inside" width="100%" />

<img src="./public/readme/modes.png" alt="Visualize, challenge and prove" width="100%" />

<details>
<summary><picture><img src="./public/readme/drop-screens.gif" alt="9 routed screens" width="94%" align="middle" /></picture></summary>
<br />

| Screen | What it's for |
| :--- | :--- |
| **Overview Hub** | Quick navigation |
| **Case Study Workbenches** (5 screens) | Interactive sandboxes |
| **Learner Mastery Dashboard** | Recharts progress chart and search |
| **15-Challenge Arena** | Timed and scored practice |
| **Global Leaderboard** | Rankings and a Saved Tree Gallery |

</details>

<details>
<summary><picture><img src="./public/readme/drop-modes.gif" alt="3-mode workbench" width="94%" align="middle" /></picture></summary>
<br />

| Mode | What you get |
| :--- | :--- |
| **Algorithm Visualizer** | Timeline scrubber (`0.5x` to `3x`), live memory and call stack inspector, synchronized line tracer |
| **Interactive Challenge** | Auto-graded goals with instant feedback |
| **Theory & Proof** | Analogies, time and space breakdowns, rules, edge cases, step-by-step proofs |

</details>

<details>
<summary><picture><img src="./public/readme/drop-trees.gif" alt="Expression and inorder binary trees" width="94%" align="middle" /></picture></summary>
<br />

| Input | Example |
| :--- | :--- |
| **Balanced inorder sequence** | `D, B, E, A, F, C, G` |
| **Infix, explicit multiplication** | `A+B^C/D*E^F-G*H` |
| **Infix, implicit multiplication** | `A+BC/DEF-GH` |

</details>

<details>
<summary><picture><img src="./public/readme/drop-offline.gif" alt="Offline-resilient persistence" width="94%" align="middle" /></picture></summary>
<br />

| Layer | Behavior |
| :--- | :--- |
| **Validation** | Zod checks all API requests before Prisma writes to the database |
| **Fallback** | Uses `localStorage` (`dsa_portfolio_cache_v1`) when database credentials are absent or unreachable |

</details>

<a id="modules"></a>
<br />

<img src="./public/readme/banner-workbench.png" alt="Pick a workbench" width="100%" />

<div align="center">

Click a card to open it.

<a href="https://krby-go.vercel.app/case-studies/binary-tree"><img src="./public/readme/card-tree.png" alt="Binary Tree" width="32%" /></a>
<a href="https://krby-go.vercel.app/case-studies/bst"><img src="./public/readme/card-bst.png" alt="Binary Search Tree" width="32%" /></a>
<a href="https://krby-go.vercel.app/case-studies/hanoi"><img src="./public/readme/card-hanoi.png" alt="Towers of Hanoi" width="32%" /></a>
<a href="https://krby-go.vercel.app/case-studies/queue-parking"><img src="./public/readme/card-queue.png" alt="Queue Parking" width="32%" /></a>
<a href="https://krby-go.vercel.app/case-studies/stack-parking"><img src="./public/readme/card-stack.png" alt="Stack Parking" width="32%" /></a>

</div>

More routes: [`/dashboard`](https://krby-go.vercel.app/dashboard) · [`/challenges`](https://krby-go.vercel.app/challenges) · [`/leaderboard`](https://krby-go.vercel.app/leaderboard) · [`/team`](https://krby-go.vercel.app/team)

<a id="stack"></a>
<br />

<img src="./public/readme/banner-stack.png" alt="Built with" width="100%" />

<div align="center">

![Next.js](https://img.shields.io/badge/NEXT.JS-2B2925?style=for-the-badge&logo=nextdotjs&logoColor=FBF3E2)
![TypeScript](https://img.shields.io/badge/TYPESCRIPT-8CC8F5?style=for-the-badge&logo=typescript&logoColor=2B2925)
![Tailwind CSS](https://img.shields.io/badge/TAILWIND_CSS-6B5CE7?style=for-the-badge&logo=tailwindcss&logoColor=FFFFFF)
![Prisma](https://img.shields.io/badge/PRISMA-B6C3F5?style=for-the-badge&logo=prisma&logoColor=2B2925)
![Supabase PostgreSQL](https://img.shields.io/badge/POSTGRESQL-9ED6CE?style=for-the-badge&logo=postgresql&logoColor=2B2925)
![Zod](https://img.shields.io/badge/ZOD-FFC93C?style=for-the-badge&logo=zod&logoColor=2B2925)
![Recharts](https://img.shields.io/badge/RECHARTS-F4806F?style=for-the-badge&logoColor=2B2925)
![Vitest](https://img.shields.io/badge/VITEST-D4FF33?style=for-the-badge&logo=vitest&logoColor=2B2925)

</div>

<a id="run"></a>
<br />

<img src="./public/readme/banner-run.png" alt="Run it locally" width="100%" />

**1. Install dependencies**

```bash
npm install
```

**2. Configure environment variables**

```bash
cp .env.example .env.local
```

**3. Generate the Prisma client and sync the schema** (needs a live PostgreSQL `DATABASE_URL` / `DIRECT_URL`)

```bash
npx prisma generate
npx prisma db push
```

**4. Start the development server**

```bash
npm run dev
```

<div align="center">
<br />
<a href="https://krby-go.vercel.app/"><img src="./public/readme/cta.png" alt="Play the KRBY.GO demo" width="100%" /></a>
<br /><br />
<img src="./public/readme/kirby.gif" width="130" alt="Kirby walking animation" />

<br /><br />

<a href="https://github.com/ynaquiem/krby-go/issues"><img src="./public/readme/btn-bug.png" height="44" alt="Report a bug" /></a>&nbsp;&nbsp;
<a href="https://github.com/ynaquiem/krby-go/issues"><img src="./public/readme/btn-feature.png" height="44" alt="Request a feature" /></a>&nbsp;&nbsp;
<a href="https://github.com/ynaquiem/krby-go/blob/main/LICENSE"><img src="./public/readme/btn-license.png" height="44" alt="MIT License" /></a>&nbsp;&nbsp;

</div>
