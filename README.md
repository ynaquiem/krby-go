<div align="center">

<!-- Neobrutalist Kirby-Themed Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=rect&color=FF8FAB&height=200&section=header&text=KRBY.GO&fontSize=72&fontColor=000000&fontAlignY=45&desc=DSA%20Interactive%20Learning%20Platform&descAlignY=72&descSize=22&stroke=000000&strokeWidth=6" alt="KRBY.GO Banner" width="100%" />

<br />

<img src="./public/assets/kirby-tabachoi.gif" width="130" alt="Kirby walking animation" />

<br /><br />

**An interactive Computer Science learning studio wrapped in a playful, high-contrast neobrutalist UI.**  
Built with Next.js App Router, TypeScript, Tailwind CSS, Recharts, Motion, Zod, and Prisma/PostgreSQL.

<br />

<!-- Live & Status Badges (Flat / Neobrutalist Style) -->
<a href="https://krby-go.vercel.app/">
  <img src="https://img.shields.io/badge/LIVE_DEMO-krby--go.vercel.app-FF8FAB?style=for-the-badge&logo=vercel&logoColor=000000&labelColor=000000&color=FFD93D" alt="Live Demo" />
</a>
<a href="https://github.com/ynaquiem/dsa-learning-platform/blob/main/LICENSE">
  <img src="https://img.shields.io/badge/LICENSE-MIT-6BCB77?style=for-the-badge&labelColor=000000" alt="MIT License" />
</a>
<img src="https://img.shields.io/badge/WORKBENCHES-5_INTERACTIVE-FF8FAB?style=for-the-badge&labelColor=000000" alt="5 Interactive Workbenches" />
<img src="https://img.shields.io/badge/CHALLENGES-15_ARENA_LEVELS-8ECAE6?style=for-the-badge&labelColor=000000" alt="15 Challenge Arena Levels" />

<br /><br />

[**Explore Live App**](https://krby-go.vercel.app/) | [**Report Bug**](https://github.com/ynaquiem/dsa-learning-platform/issues) | [**Request Feature**](https://github.com/ynaquiem/dsa-learning-platform/issues)

</div>

---

## What Is KRBY.GO?

**KRBY.GO** turns classic Data Structures & Algorithms concepts into hands-on, visual sandboxes. Instead of static textbook diagrams, every topic runs inside a unified **3-Mode Workbench** so learners can watch algorithms execute step-by-step, solve auto-graded challenges, and review proofs in one place.

---

## Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>9 Routed Screens (<code>SCR-00</code> to <code>SCR-08</code>)</h3>
      <ul>
        <li><strong>Overview Hub</strong> for quick navigation</li>
        <li><strong>5 Interactive Case Study Workbenches</strong></li>
        <li><strong>Learner Mastery Dashboard</strong> with Recharts progress chart &amp; search</li>
        <li><strong>15-Challenge Arena</strong> for timed/scored practice</li>
        <li><strong>Global Leaderboard</strong> with Saved Tree Gallery</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Standardized 3-Mode Workbench</h3>
      <ul>
        <li><code>Algorithm Visualizer</code> - timeline scrubber (<code>0.5x</code> to <code>3x</code>), live memory/call stack inspector, and synchronized line tracer</li>
        <li><code>Interactive Challenge</code> - auto-graded goals with instant feedback</li>
        <li><code>Theory &amp; Proof</code> - simple analogies, time/space breakdowns, rules, edge cases, and step-by-step mathematical proofs</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Expression &amp; Inorder Binary Trees</h3>
      <ul>
        <li>Supports balanced <strong>Inorder sequences</strong> (e.g., <code>D, B, E, A, F, C, G</code>)</li>
        <li>Supports <strong>algebraic infix expressions</strong> with explicit or implicit multiplication (e.g., <code>A+B^C/D*E^F-G*H</code>, <code>A+BC/DEF-GH</code>)</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Offline-Resilient Persistence</h3>
      <ul>
        <li>Validates all API requests with <strong>Zod</strong> before Prisma database writes</li>
        <li>Automatically falls back to <code>localStorage</code> (<code>dsa_portfolio_cache_v1</code>) when database credentials are absent or unreachable</li>
      </ul>
    </td>
  </tr>
</table>

---

## Interactive Case Studies

| Module | Route | Concept Focus |
| :--- | :--- | :--- |
| **Binary Tree** | `/case-studies/binary-tree` | Expression trees, Inorder construction, traversals |
| **Binary Search Tree (BST)** | `/case-studies/bst` | Ordered insertion, search, balanced structures |
| **Towers of Hanoi** | `/case-studies/hanoi` | Recursion, call stack trace, optimal moves (`2^n - 1`) |
| **Queue Parking** | `/case-studies/queue-parking` | FIFO operations, enqueue/dequeue simulation |
| **Stack Parking** | `/case-studies/stack-parking` | LIFO operations, push/pop simulation |

> **Plus:** `/dashboard` (Mastery Analytics), `/challenges` (15-Challenge Arena), `/leaderboard` (Global Standings & Saved Tree Gallery), and `/team` (Meet the Team).

---

## Tech Stack

<div align="center">

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-FF8FAB?style=for-the-badge&logo=tailwindcss&logoColor=000000)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Supabase PostgreSQL](https://img.shields.io/badge/PostgreSQL-Supabase-6BCB77?style=for-the-badge&logo=postgresql&logoColor=000000)
![Zod](https://img.shields.io/badge/Zod-4-3068B7?style=for-the-badge&logo=zod&logoColor=white)
![Recharts](https://img.shields.io/badge/Recharts-FFD93D?style=for-the-badge&logoColor=000000)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

</div>

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env.local

# 3. Generate Prisma client & sync schema
npx prisma generate
npx prisma db push   # Requires live PostgreSQL DATABASE_URL / DIRECT_URL

# 4. Start the development server
npm run dev