## Summary
Briefly explain what UI screen, 3-mode component, DSA engine, or API route you built in this PR.

## Files Changed
- `path/to/your/file.tsx`: What this file does

## Layer & Architecture Checklist
- [ ] Business Layer (`core/dsa/`) has zero React, Next.js, or Prisma imports
- [ ] Presentation Layer (`components/`) uses SDD props from `core/types/dsa.types.ts`
- [ ] Input guardrails respected (`N = 10` parking slots, `<= 31` tree nodes, `3 <= N <= 7` Hanoi disks)

## Verification
- [ ] `npm run lint` passes
- [ ] `npx tsc --noEmit` passes
- [ ] `npx vitest run` passes
- [ ] `npm run build` passes locally
- [ ] Checked responsive layout (`375px`, `768px`, `1440px`) on Vercel Preview URL
- [ ] Base branch is `develop`
