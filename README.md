# TrialCover

Merry Shipmas entry (Macau time Dec 13 02:00 – Dec 20 16:00). The user gives
a task deadline + work direction; TrialCover finds tools whose free trial
covers the work through the deadline (or a permanent free tier), ranks them,
and flags card requirements and auto-renewal traps before signup. Renewal
dates can be saved as reminders (stored only; email sending not wired yet).

Working name "TrialCover" — rename freely.

## Stack

- Next.js 16 App Router + TypeScript + Tailwind CSS v4
- Convex backend (database, server functions, realtime)
- Deploy target: Vercel

## Run locally

```bash
npm install
cp .env.local.example .env.local
npx convex dev                  # syncs schema/functions, prints deployment URL
npx convex run tools:seedTools  # loads the 37-tool verified library (idempotent)
npm run dev                     # http://localhost:3000
```

On Windows PowerShell with script execution blocked, use `npm.cmd` /
`npx.cmd` instead of `npm` / `npx`.

The placeholder URL in `.env.local` only lets the app build and render
before a real deployment exists — no data syncs until `convex dev` runs
against a real account, and the tool library stays empty until seeded.

## Deploy

1. **Convex:** `npx convex dev` against your deployment (pushes the new
   schema/functions), then `npx convex run tools:seedTools` once.
2. **Vercel:** the repo is already imported; set `NEXT_PUBLIC_CONVEX_URL`
   to the Convex deployment URL in project env vars, then push/deploy.

## Project layout

- `app/page.tsx` — landing page (hero, finder, tagline reveal, benefits,
  3 steps, FAQ, final CTA).
- `app/components/TrialFinder.tsx` — deadline + direction inputs, category
  chips, ranked results, reminder capture form.
- `app/lib/recommend.ts` — category keyword detection (EN + ZH) and the
  deterministic ranking logic. `classifyDirection` is the seam where an
  LLM classification action can replace/augment keywords later.
- `convex/schema.ts` — `tools`, `toolCategories` (join table),
  `reminders` tables.
- `convex/tools.ts` — `listByCategory` query, internal `seedTools`
  mutation (idempotent upsert by name).
- `convex/reminders.ts` — `createReminder` mutation (store only).
- `convex/toolSeedData.ts` — the 37-tool library generated from
  `tool-library-seed.json` (terms verified 2026-12-10 against official
  pricing pages; English display fields are faithful translations,
  unknown card/auto-renewal values stay "unknown").

## Ranking logic

`neededDays` = days from today to the deadline. A tool covers the deadline
if `trialDays >= neededDays`, or it has a permanent free tier
(`trialDays` 0). Covering tools rank first (trial-cover before free tier),
then no-card-required, then no auto-renewal risk, then lower approximate
RMB price. Trials that fall short appear in a separate section with the
exact number of days short. Unknown flags are shown as unknown.

## Notes

- No secrets in the repo; the only env var is `NEXT_PUBLIC_CONVEX_URL`.
- Claiming in v1 is signup link + guidance; form-filling automation and
  live search for uncommon tools come later. No fake AI calls.
