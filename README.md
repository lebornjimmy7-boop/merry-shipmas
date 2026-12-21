# TrialCover

**Live:** https://merry-shipmas-ochre.vercel.app

Tell TrialCover your deadline and what you are working on. It finds free
trials and permanent free tiers that actually cover you through that date,
ranks them, and flags card requirements and auto-renewal traps before you
sign up. Every trial card shows the exact cancel-by date, with an email
reminder and a calendar export so a forgotten trial never charges you.

Built Dec 10–16, 2026 for Merry Shipmas (submitted, sealed v12), then
extended during ForgeHacks December 2026 (AI + Education track).

## Current features

- **Deadline-first ranking** over a hand-verified library of 37 tools
  (video editing, writing, design, development, learning). Terms checked
  against official pricing pages on Dec 10, 2026; unverified values are
  labelled UNVERIFIED/unknown, never guessed. Trials that fall short are
  shown separately with the exact days-short math.
- **AI direction understanding + live web search:** free-text needs
  ("calculus", "video editor") are classified by ASI:One (asi1-mini via a
  Convex action, keyword fallback) and searched on the live web; results
  merge with the verified library on-topic first (topic threshold, capped
  list), with terms page-checked where possible.
- **Student deadline presets (ForgeHacks increment, Dec 21):** Exam week /
  Coursework due / Video assignment — one tap sets deadline + direction +
  category and ranks verified student plans first (hard tier ahead of
  non-student items, including web picks).
- **Student plans toggle:** "Student plans first" (presets) and "Student
  plans only" (filter). Plans that explicitly exclude university students
  (e.g. Brilliant's K-12 educator plan) do not count.
- **Cancel-by protection:** exact cancel-by date on every trial card
  (library and live web picks with a known trial length), email reminder
  the day before renewal, plus `.ics` download and Google Calendar export
  that need no email at all.
- **No-card filter** with honest unknown labelling, multi-currency price
  display, full English / Simplified Chinese UI, share button + QR.
- **Agent surface:** the same engine runs as a hosted agent on Agentverse
  (`@trialcover`), discoverable and chat-able inside ASI:One.

## Reminders: real status

Email reminders are wired end to end: the form stores a row via the Convex
`reminders.createReminder` mutation, and a daily Convex cron
(`convex/crons.ts`, 01:00 UTC) sends the day-before-renewal email through
Resend (`convex/email.ts`). Sending requires `RESEND_API_KEY` in the Convex
deployment env; without it the cron logs and no-ops. The default sender
`onboarding@resend.dev` only delivers to the Resend account owner until a
domain is verified (`RESEND_FROM` overrides). If Convex is unreachable the
form saves on-device instead and says so honestly — no email in that case,
which is why the calendar export is always offered alongside. Emails are
used only for the one reminder the user asked for.

## Stack / architecture

- Next.js 16 App Router + TypeScript + Tailwind CSS v4, deployed on Vercel.
- Convex backend: database, queries/mutations/actions, HTTP route
  (`/searchTrials`), crons. GitHub Actions deploys Convex on push to `main`.
- ASI:One for direction classification and hosted live web search.
- Resend for reminder email. No other third-party analytics; first-party
  visit/search/reminder counts only (see Usage counting).

Key modules:

- `app/page.tsx` — paged landing (hero, how, why, finder, FAQ).
- `app/components/TrialFinder.tsx` — presets, deadline/direction inputs,
  category chips, filters, merged library + web results, reminder form,
  calendar export.
- `app/lib/recommend.ts` — category keywords (EN + ZH) and deterministic
  ranking (coverage, student-plan tier, card, auto-renewal, price).
- `app/lib/study.ts` — study presets and cancel-by calendar export
  (.ics + Google Calendar URL).
- `app/lib/i18n.tsx` — all UI copy, English / Simplified Chinese.
- `app/lib/toolLibrary.ts` — bundled-library fallback importing
  `convex/toolSeedData.ts` directly; Convex data wins when it returns rows.
- `convex/search.ts` — AI search pipeline (keyword extraction, library
  scoring via `convex/toolTags.ts`, live web search, terms check, 24h
  cache, daily cap; kill switch `SEARCH_AI_ENABLED=false`).
- `convex/classify.ts` — ASI:One direction classification action.
- `convex/tools.ts` / `convex/toolSeedData.ts` — 37-tool library query and
  seed data (single source of truth; regenerate from the seed JSON after
  re-verifying terms, then re-run `npx convex run tools:seedTools`).
- `convex/reminders.ts`, `convex/email.ts`, `convex/crons.ts` — reminder
  storage, Resend sending, daily cron.
- `convex/events.ts` — first-party usage counting.

## Run locally

```bash
npm install
cp .env.local.example .env.local   # set NEXT_PUBLIC_CONVEX_URL
npx convex dev                     # syncs schema/functions, prints URL
npx convex run tools:seedTools     # loads the 37-tool library (idempotent)
npm run dev                        # http://localhost:3000
```

On Windows PowerShell with script execution blocked, use `npm.cmd` /
`npx.cmd`. The finder still works before Convex is seeded: it serves the
bundled copy of the same verified library and saves reminders on-device.
Optional Convex env: `ASI_ONE_API_KEY` (AI classification/search),
`RESEND_API_KEY` + `RESEND_FROM` (reminder email),
`SEARCH_AI_ENABLED=false` (kill switch for paid AI search).

## Deploy

Push to `main`: GitHub Actions runs `npx convex deploy` (needs the
`CONVEX_DEPLOY_KEY` secret) and Vercel builds the frontend
(`NEXT_PUBLIC_CONVEX_URL` set in project env). Verify the Actions run and
the live site after every push.

## Usage counting

First-party only, no personal data: `visit` (once per browser session),
`search`, and `reminder` rows in the Convex `events` table. Read totals
with `npx convex run events:counts`.

## Ranking logic

`neededDays` = days from today to the deadline. A tool covers the deadline
if `trialDays >= neededDays`, or it has a permanent free tier
(`trialDays` 0). Covering tools rank first; in student mode verified
student plans form a hard tier ahead of non-student items; then no-card,
no auto-renewal risk, lower price. AI-merged results must pass an
on-topic threshold and are capped at 12. Unknown flags stay visible and
labelled unknown.
