"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  CATEGORIES,
  addDays,
  classifyDirection,
  formatDate,
  recommend,
  todayString,
  type Category,
  type RankedTool,
  type Tool,
} from "../lib/recommend";

interface Search {
  deadline: string;
  category: Category | null;
}

export default function TrialFinder() {
  // "Today" comes from the client clock after hydration: Next
  // prerenders this page, and deadline math must use the visitor's
  // actual date, not build time. Server snapshot is null.
  const today = useSyncExternalStore(
    () => () => {},
    () => todayString(),
    () => null
  );
  const [deadlineInput, setDeadlineInput] = useState("");
  const deadline = deadlineInput || (today ? addDays(today, 14) : "");
  const [direction, setDirection] = useState("");
  const [chip, setChip] = useState<Category | null>(null);
  const [search, setSearch] = useState<Search | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slowLoad, setSlowLoad] = useState(false);

  const detected = useMemo(() => classifyDirection(direction), [direction]);
  const liveCategory = chip ?? detected;
  const queryCategory = search ? search.category : liveCategory;

  const tools = useQuery(api.tools.listByCategory, {
    category: queryCategory,
  });

  useEffect(() => {
    if (tools !== undefined) return;
    const timer = window.setTimeout(() => setSlowLoad(true), 6000);
    return () => window.clearTimeout(timer);
  }, [tools]);

  const results = useMemo(() => {
    if (!search || !tools || !today) return null;
    return recommend(tools, search.deadline, today);
  }, [search, tools, today]);

  function runSearch() {
    if (!deadline) {
      setError("Pick your deadline first.");
      return;
    }
    if (today && deadline < today) {
      setError("That deadline is in the past. Pick a future date.");
      return;
    }
    setError(null);
    setSearch({ deadline, category: liveCategory });
  }

  return (
    <div>
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="body-5 text-white">Your deadline</span>
            <input
              type="date"
              value={deadline}
              min={today ?? undefined}
              onChange={(e) => setDeadlineInput(e.target.value)}
              className="body-3 mt-2 w-full rounded-lg border border-line bg-ink px-3 py-2 text-white [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="block">
            <span className="body-5 text-white">What are you working on?</span>
            <input
              type="text"
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") runSearch();
              }}
              placeholder="e.g. edit a vlog, write my essay, 剪视频…"
              className="body-3 mt-2 w-full rounded-lg border border-line bg-ink px-3 py-2 text-white placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Category">
          {CATEGORIES.map(({ id, label }) => {
            const active = chip === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setChip(active ? null : id)}
                className={`body-5 rounded-full border px-3 py-1.5 transition-colors duration-300 ${
                  active
                    ? "border-accent bg-accent text-ink"
                    : "border-line text-muted hover:border-accent hover:text-white"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {chip === null && detected !== null && (
          <p className="caption-2 mt-3 text-muted">
            Detected category:{" "}
            <span className="text-accent">
              {CATEGORIES.find((c) => c.id === detected)?.label}
            </span>{" "}
            — pick a chip above to override.
          </p>
        )}

        <button
          type="button"
          onClick={runSearch}
          className="button-md mt-5 w-full rounded-lg bg-accent px-3 py-2.5 text-ink transition-colors duration-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] sm:w-auto sm:px-6"
        >
          Find trials that cover my deadline
        </button>
        {error && (
          <p className="body-5 mt-3 text-red-300" role="alert">
            {error}
          </p>
        )}
      </div>

      {tools === undefined && slowLoad && (
        <p className="body-3 mt-6 rounded-2xl border border-line bg-surface p-4 text-muted">
          The tool library is not responding right now. If you are running
          this locally, check that Convex is deployed and seeded (
          <code className="text-accent">npx convex run tools:seedTools</code>
          ), then reload.
        </p>
      )}
      {tools !== undefined && tools.length === 0 && (
        <p className="body-3 mt-6 rounded-2xl border border-line bg-surface p-4 text-muted">
          The tool library is empty. Seed it with{" "}
          <code className="text-accent">npx convex run tools:seedTools</code>{" "}
          and reload.
        </p>
      )}

      {search && tools === undefined && !slowLoad && (
        <p className="body-3 mt-6 text-muted">Checking the tool library…</p>
      )}

      {search && results && today && (
        <div className="mt-8">
          <h3 className="title-2">
            {results.covering.length} option
            {results.covering.length === 1 ? "" : "s"} cover your{" "}
            {formatDate(search.deadline)} deadline
            {search.category
              ? ` for ${CATEGORIES.find((c) => c.id === search.category)?.label.toLowerCase()}`
              : ""}
          </h3>
          <p className="caption-2 mt-1 text-muted">
            You need {results.neededDays} day
            {results.neededDays === 1 ? "" : "s"} of cover from today.
            Ranked by coverage first, then no card, no auto-renewal risk,
            then lower price. Trial terms verified Dec 10, 2026 — always
            confirm on the signup page.
          </p>

          <div className="mt-5 grid gap-4">
            {results.covering.map((ranked) => (
              <ToolCard key={ranked.tool._id} ranked={ranked} today={today} />
            ))}
          </div>

          {results.tooShort.length > 0 && (
            <>
              <h3 className="title-2 mt-10">
                Trial too short for this deadline
              </h3>
              <p className="caption-2 mt-1 text-muted">
                These run out before {formatDate(search.deadline)}. Shown so
                you can see exactly how short each one falls.
              </p>
              <div className="mt-5 grid gap-4 opacity-80">
                {results.tooShort.map((ranked) => (
                  <ToolCard
                    key={ranked.tool._id}
                    ranked={ranked}
                    today={today}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function priceLine(tool: Tool): string {
  const usd = tool.priceAfterUSD.match(/\$([\d,.]+)/)?.[1];
  const rmb = tool.priceAfterRMB.match(/¥([\d,.]+)/)?.[1];
  if (!usd && !rmb) {
    return "Price after trial unknown — check the pricing page.";
  }
  const parts: string[] = [];
  if (usd) parts.push(`from $${usd}`);
  if (rmb) parts.push(`approx ¥${rmb}`);
  return `After the trial: ${parts.join(" · ")} — full pricing on the signup page.`;
}

function Badge({
  tone,
  children,
}: {
  tone: "good" | "warn" | "bad" | "neutral";
  children: React.ReactNode;
}) {
  const styles = {
    good: "border-emerald-400/40 text-emerald-300",
    warn: "border-amber-400/40 text-amber-300",
    bad: "border-red-400/40 text-red-300",
    neutral: "border-line text-muted",
  } as const;
  return (
    <span
      className={`caption-4 inline-block rounded-full border px-2 py-0.5 ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

function ToolCard({ ranked, today }: { ranked: RankedTool; today: string }) {
  const { tool, coverage } = ranked;
  const [remindOpen, setRemindOpen] = useState(false);

  return (
    <article className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="title-2">{tool.name}</h4>
          <p className="body-5 mt-1 text-muted">{tool.useCaseEn}</p>
        </div>
        {coverage.kind === "trial-covers" && (
          <Badge tone="good">
            {tool.trialDays}-day trial covers you until{" "}
            {formatDate(coverage.coverageEnd)}
          </Badge>
        )}
        {coverage.kind === "free-tier" && (
          <Badge tone="good">Free tier — no trial clock</Badge>
        )}
        {coverage.kind === "too-short" && (
          <Badge tone="bad">
            {tool.trialDays}-day trial ends {formatDate(coverage.coverageEnd)}{" "}
            — {coverage.daysShort} day{coverage.daysShort === 1 ? "" : "s"}{" "}
            short
          </Badge>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {tool.cardRequired === "yes" && <Badge tone="warn">Card required</Badge>}
        {(tool.cardRequired === "no" || tool.cardRequired === "n/a") && (
          <Badge tone="good">No card needed</Badge>
        )}
        {tool.cardRequired === "unknown" && (
          <Badge tone="warn">
            Card requirement unknown — check before signing up
          </Badge>
        )}
        {tool.autoRenew === "yes" && tool.trialDays > 0 && (
          <Badge tone="bad">
            Auto-renews after the trial — cancel before{" "}
            {formatDate(addDays(today, tool.trialDays))}
          </Badge>
        )}
        {tool.autoRenew === "yes" && tool.trialDays === 0 && (
          <Badge tone="warn">Paid plan auto-renews if you upgrade</Badge>
        )}
        {tool.autoRenew === "unknown" && (
          <Badge tone="warn">
            Auto-renewal unknown — check before signing up
          </Badge>
        )}
        {(tool.autoRenew === "no" || tool.autoRenew === "n/a") && (
          <Badge tone="good">No auto-renewal</Badge>
        )}
      </div>

      <p className="body-5 mt-3 text-muted">{priceLine(tool)}</p>
      {/^(yes|partial)/i.test(tool.studentPlanEn) && (
        <p className="body-5 mt-1 text-muted">
          <span className="text-accent">Student plan:</span>{" "}
          {tool.studentPlanEn.replace(/^(yes|partial)\s*—\s*/i, "")}
        </p>
      )}

      <details className="mt-3">
        <summary className="body-5 cursor-pointer text-muted hover:text-white">
          Trial details and caveats
        </summary>
        <div className="body-5 mt-2 space-y-2 text-muted">
          <p>
            <span className="text-white">Includes:</span> {tool.trialIncludesEn}
          </p>
          <p>
            <span className="text-white">Watch out:</span> {tool.notesEn}
          </p>
          <p className="caption-4">
            Verified {formatDate(tool.verifiedAt)} against the official
            pricing page.{" "}
            <a
              href={tool.source}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline-offset-2 hover:underline"
            >
              Source
            </a>
          </p>
        </div>
      </details>

      <div className="mt-4 flex flex-wrap gap-2">
        <a
          href={tool.signupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="button-md rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Sign up at {tool.name}
        </a>
        {tool.trialDays > 0 && (
          <button
            type="button"
            aria-expanded={remindOpen}
            onClick={() => setRemindOpen((open) => !open)}
            className="button-md rounded-lg border border-line px-3 py-2 text-white transition-colors duration-300 hover:border-accent"
          >
            Remind me before renewal
          </button>
        )}
      </div>

      {remindOpen && tool.trialDays > 0 && (
        <ReminderForm tool={tool} today={today} />
      )}
    </article>
  );
}

function ReminderForm({ tool, today }: { tool: Tool; today: string }) {
  const createReminder = useMutation(api.reminders.createReminder);
  const [email, setEmail] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; renewalDate: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  const renewalDate = startDate ? addDays(startDate, tool.trialDays) : "";

  async function save() {
    setState({ kind: "saving" });
    try {
      await createReminder({
        email,
        toolName: tool.name,
        trialStartDate: startDate,
        renewalDate,
      });
      setState({ kind: "saved", renewalDate });
    } catch (err) {
      setState({
        kind: "error",
        message:
          err instanceof Error
            ? err.message
            : "Could not save the reminder. Try again.",
      });
    }
  }

  if (state.kind === "saved") {
    return (
      <p className="body-5 mt-4 rounded-lg border border-emerald-400/40 p-3 text-emerald-300" role="status">
        Saved. Your {tool.name} trial renews on {formatDate(state.renewalDate)}
        . We store your renewal date now; email reminders are launching soon,
        so also set your own calendar alert for the day before.
      </p>
    );
  }

  return (
    <div className="mt-4 rounded-lg border border-line bg-ink p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="body-5 text-white">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="body-3 mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-white placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>
        <label className="block">
          <span className="body-5 text-white">Trial start date</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="body-3 mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-white [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>
      </div>
      <p className="caption-2 mt-2 text-muted">
        {renewalDate
          ? `${tool.trialDays}-day trial renews on ${formatDate(renewalDate)}. We store your renewal date; email reminders are launching soon.`
          : "Pick the day you start the trial."}
      </p>
      {state.kind === "error" && (
        <p className="body-5 mt-2 text-red-300" role="alert">
          {state.message}
        </p>
      )}
      <button
        type="button"
        disabled={state.kind === "saving" || !email || !startDate}
        onClick={save}
        className="button-md mt-3 rounded-lg bg-accent px-3 py-2 text-ink transition-colors duration-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {state.kind === "saving" ? "Saving…" : "Save renewal reminder"}
      </button>
    </div>
  );
}
