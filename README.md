# Shipmas base

Starter base for the Merry Shipmas hackathon (Macau time Dec 13 02:00 –
Dec 20 16:00). Direction is decided: **AI freebie-hunting agent** — the user
gives a deadline + work direction, and the agent finds tools whose free trial
covers the deadline or that cost little; list + recommendations, ask before
claiming, hybrid data (common tools in DB, uncommon via live search), renewal
dates flagged + reminded, claiming by form-filling with payment/confirmation
left to the user. Replace the placeholder sections with the agent features and
ship it.

## Stack

- Next.js 16 App Router + TypeScript + Tailwind CSS v4
- Convex backend (database, server functions, file storage, realtime)
- Deploy target: Vercel

## Run locally

```bash
npm install
cp .env.local.example .env.local
npx convex dev        # needs a Convex account; prints your deployment URL
npm run dev           # http://localhost:3000
```

`npx convex dev` also generates `convex/_generated/` (typed API + data
model). The placeholder URL in `.env.local` only lets the app build and
render before a real deployment exists — no data syncs until you run
`convex dev` against your own account.

## Deploy

1. **Convex:** create a free account at convex.dev, run `npx convex dev`,
   and put the printed URL in `.env.local` (and in Vercel env vars as
   `NEXT_PUBLIC_CONVEX_URL`).
2. **Vercel:** import the GitHub repo, add `NEXT_PUBLIC_CONVEX_URL` in
   project settings, deploy. No card required on free tiers.

## Project layout

- `app/` — Next.js App Router. `page.tsx` is the landing page shell
  (hero, tagline reveal, benefits, 3 steps, FAQ, final CTA).
  `ConvexClientProvider.tsx` wires the Convex React client.
- `convex/` — backend. `schema.ts` has one placeholder example table
  (`memes`: prompt, image storage id, createdAt); `memes.ts` has one
  paginated public `list` query. Replace or extend when the direction
  is chosen. `_generated/` is produced by `npx convex dev`.
- `.env.local.example` — the only env var the app needs right now.

## Notes

- No accounts, keys, or payments are set up in this repo. Pushed to
  github.com/lebornjimmy7-boop/merry-shipmas; direction decided 2026-12-10.
- Landing page follows the landing-page-design skill (one offer, one
  action, tagline reveal section) with a cool dark tone; copy describes
  the base itself and invents no product facts.
