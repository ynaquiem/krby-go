# DSA Interactive Learning Platform

An interactive Computer Science learning studio built with Next.js App Router, TypeScript, Tailwind CSS, Recharts, Motion, Zod, and Prisma/PostgreSQL.

## Features
- **9 Routed Screens (`SCR-00` to `SCR-08`)**: Overview Hub, 5 Interactive Case Study Workbenches, Learner Mastery Dashboard with Recharts progress chart and search, 15-Challenge Arena, and Global Leaderboard with Saved Tree Gallery.
- **Standardized 3-Mode Workbench**: Every case study switches cleanly between `Algorithm Visualizer` (timeline scrubber 0.5x to 3x, live memory/call stack inspector, synchronized line tracer), `Interactive Challenge` (auto-graded goals), and `Theory & Proof` (simple analogies, time/space breakdowns, rules, edge cases, and step-by-step mathematical proofs).
- **Expression & Inorder Binary Trees**: Supports both balanced Inorder sequences (`D, B, E, A, F, C, G`) and algebraic infix expressions with explicit or implicit multiplication (`A+B^C/D*E^F-G*H`, `A+BC/DEF-GH`).
- **Offline-Resilient Persistence**: Validates all API requests with Zod before Prisma writes; automatically falls back to `localStorage` (`dsa_portfolio_cache_v1`) when database credentials are absent or unreachable.

## Local Development
```bash
npm install
cp .env.example .env.local
npx prisma generate
npx prisma db push   # Requires live PostgreSQL DATABASE_URL / DIRECT_URL
npm run dev
```

## Verification Scripts
- `npm run lint`: Run ESLint checks
- `npm run typecheck`: Run strict TypeScript check (`tsc --noEmit`)
- `npm run test`: Run Vitest unit and API validation suites
- `npm run build`: Generate Prisma Client and build Next.js production bundle
