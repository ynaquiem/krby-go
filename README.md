<div align="center">

<!-- Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=rect&color=F7B9CC&height=200&section=header&text=KRBY.GO&fontSize=76&fontColor=2B2925&fontAlignY=43&desc=DSA%20Interactive%20Learning%20Platform&descAlignY=72&descSize=22&stroke=2B2925&strokeWidth=8" alt="KRBY.GO Banner" width="100%" />

<br />

<img src="./public/assets/kirby-tabachoi.gif" width="130" alt="Kirby walking animation" />

<br /><br />

**A Computer Engineering final project for Data Structures and Algorithms.**  
An interactive Computer Science learning studio built with Next.js App Router, TypeScript, Tailwind CSS, Recharts, Motion, Zod, and Prisma/PostgreSQL.

<br />

<!-- Action & Status Badges -->
<a href="https://krby-go.vercel.app/">
  <img src="https://img.shields.io/badge/LIVE_DEMO-krby--go.vercel.app-D4FF33?style=for-the-badge&logo=vercel&logoColor=FBF3E2&labelColor=2B2925" alt="Live Demo" />
</a>
<a href="https://github.com/ynaquiem/dsa-learning-platform/blob/main/LICENSE">
  <img src="https://img.shields.io/badge/LICENSE-MIT-9ED6CE?style=for-the-badge&labelColor=2B2925" alt="MIT License" />
</a>
<img src="https://img.shields.io/badge/WORKBENCHES-5_INTERACTIVE-FFC93C?style=for-the-badge&labelColor=2B2925" alt="5 Interactive Workbenches" />
<img src="https://img.shields.io/badge/CHALLENGES-15_ARENA_LEVELS-B6C3F5?style=for-the-badge&labelColor=2B2925" alt="15 Challenge Arena Levels" />

<br /><br />

[**Explore Live App**](https://krby-go.vercel.app/) | [**Report Bug**](https://github.com/ynaquiem/dsa-learning-platform/issues) | [**Request Feature**](https://github.com/ynaquiem/dsa-learning-platform/issues)

</div>

---

## Overview

**KRBY.GO** is a **Computer Engineering final project for Data Structures and Algorithms** that turns core CS concepts into hands-on, visual sandboxes. Instead of static textbook diagrams, every topic runs inside a unified **3-Mode Workbench** so learners can step through algorithm execution, solve auto-graded challenges, and inspect proofs in one place.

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

> **Additional Routes:** `/dashboard` (Mastery Analytics), `/challenges` (15-Challenge Arena), `/leaderboard` (Global Standings & Saved Tree Gallery), and `/team` (Meet the Team).

---

## Tech Stack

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