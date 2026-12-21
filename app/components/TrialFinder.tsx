"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useAction, useConvex, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import {
  CATEGORIES,
  addDays,
  classifyDirection,
  daysBetween,
  formatDate,
  hasStudentPlan,
  recommend,
  todayString,
  type Category,
  type RankedTool,
  type Tool,
} from "../lib/recommend";
import { SEED_VERIFIED_AT, bundledTools } from "../lib/toolLibrary";
import {
  STUDY_PRESETS,
  cancelEventFor,
  downloadCancelIcs,
  googleCalendarCancelUrl,
  type StudyPreset,
} from "../lib/study";
import {
  CURRENCIES,
  formatConverted,
  useCurrency,
  type Currency,
  type CurrencyCode,
  type RatesState,
} from "../lib/currency";
import { useLogEvent, useLogVisitOnce } from "../lib/analytics";
import { CATEGORY_LABELS, useLanguage, type Lang, type Strings } from "../lib/i18n";
import ShareButton from "./ShareButton";
import ShareQr from "./ShareQr";

interface Search {
  deadline: string;
  category: Category | null;
  text: string;
}

interface WebPick {
  name: string;
  whyEn: string;
  whyZh: string;
  trialDays: number | null;
  freeTier: boolean;
  cardRequired: "yes" | "no" | "unknown";
  autoRenew: "yes" | "no" | "unknown";
  priceAfter: string | null;
  url: string;
  sourceUrl: string;
  termsStatus: "page-checked" | "search-only";
  relevance: number;
}

interface AiSearchData {
  ok: boolean;
  category: Category | null;
  taskEn: string;
  taskZh: string;
  keywordsEn: string[];
  keywordsZh: string[];
  libraryScores: { name: string; score: number; matched: string[] }[];
  webPicks: WebPick[];
  checkedAt: string;
}

// How long to wait for Convex before serving the bundled library /
// saving a reminder on-device instead. The deployment may not have
// these functions yet, or may be unreachable; the finder must work
// either way.
const CONVEX_TIMEOUT_MS = 4000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      window.setTimeout(() => reject(new Error("Convex timed out")), ms)
    ),
  ]);
}

// Big, unmissable loading banner while the AI live-web search runs
// (6-11s typical). Steps advance on a timer mirroring the server
// pipeline: keyword extraction -> web search -> terms check.
function AiSearchingBanner({ t }: { t: Strings }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const a = window.setTimeout(() => setStep(1), 2500);
    const b = window.setTimeout(() => setStep(2), 6000);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);
  const steps = [t.aiStepKeywords, t.aiStepWeb, t.aiStepTerms];
  return (
    <div
      className="ai-search-banner mt-4 rounded-2xl border-2 border-accent/70 bg-accent/15 p-5"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="h-8 w-8 shrink-0 animate-spin rounded-full border-[3px] border-accent/30 border-t-accent"
        />
        <p className="text-xl font-semibold leading-7 text-white sm:text-2xl">
          {t.aiSearching}
        </p>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10" aria-hidden>
        <div className="ai-search-bar h-full w-1/3 rounded-full bg-accent" />
      </div>
      <ol className="mt-4 space-y-2">
        {steps.map((label, i) => (
          <li
            key={label}
            className={
              i < step
                ? "body-3 flex items-center gap-2 text-muted line-through decoration-accent/60"
                : i === step
                  ? "body-2 flex items-center gap-2 text-white"
                  : "body-3 flex items-center gap-2 text-muted/60"
            }
          >
            <span
              aria-hidden
              className={
                i === step
                  ? "ai-dot h-2.5 w-2.5 shrink-0 rounded-full bg-accent"
                  : i < step
                    ? "h-2.5 w-2.5 shrink-0 rounded-full bg-accent/70"
                    : "h-2.5 w-2.5 shrink-0 rounded-full bg-white/20"
              }
            />
            {label}
            {i < step && <span aria-hidden className="text-accent">✓</span>}
          </li>
        ))}
      </ol>
      <p className="caption-2 mt-3 text-muted">{t.aiSearchingHint}</p>
    </div>
  );
}

export default function TrialFinder() {
  const { lang, t } = useLanguage();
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
  const [noCardOnly, setNoCardOnly] = useState(false);
  // Student-plan mode: "first" ranks student plans ahead (study
  // presets), "only" filters to student price / free student plan
  // tools (the toggle). One state so the two never fight.
  const [studentMode, setStudentMode] = useState<"off" | "first" | "only">(
    "off"
  );
  const [activePreset, setActivePreset] = useState<StudyPreset["id"] | null>(
    null
  );
  const { currency, setCurrency, ratesState } = useCurrency();
  const [search, setSearch] = useState<Search | null>(null);
  // Incremented per search so the results block remounts and its
  // entrance animations replay each time.
  const [searchCount, setSearchCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [aiSearch, setAiSearch] = useState<{
    forText: string;
    loading: boolean;
    data: AiSearchData | null;
    reason?: string;
  } | null>(null);
  const logEvent = useLogEvent();
  const logVisitOnce = useLogVisitOnce();
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    logVisitOnce();
  }, [logVisitOnce]);

  // Results render below the form, off-screen on phones: bring them
  // into view after each search so the next step is unmissable.
  useEffect(() => {
    if (!search) return;
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    resultsRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
  }, [search]);

  const detected = useMemo(() => classifyDirection(direction), [direction]);
  // ASI:One direction understanding: keyword result shows instantly,
  // then the LLM classification (Convex action, asi1-mini) refines it
  // when it returns. No key / failure returns null and the keyword
  // result stands — the finder never blocks or breaks on the AI call.
  const classifyAi = useAction(api.classify.classifyDirection);
  const [aiResult, setAiResult] = useState<{
    text: string;
    category: Category | null;
  } | null>(null);
  useEffect(() => {
    const text = direction.trim();
    // Keyword detection already switched the chip instantly; the AI
    // pass only refines text keywords cannot classify. A stale chip
    // (e.g. Learning left over from a preset) must not block it:
    // free text like "video editor" has to move the category.
    if (!text || detected) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      classifyAi({ text })
        .then((category) => {
          if (cancelled) return;
          setAiResult({ text, category });
          if (category) setChip(category);
        })
        .catch(() => {
          if (!cancelled) setAiResult({ text, category: null });
        });
    }, 600);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [direction, detected, classifyAi]);
  const aiCategory =
    aiResult && aiResult.text === direction.trim() ? aiResult.category : null;
  const liveCategory = detected ?? aiCategory ?? chip;
  const queryCategory = search ? search.category : liveCategory;

  // Tools come from Convex when the deployment serves them; until then
  // (functions not deployed, library not seeded, or unreachable) the
  // bundled copy of the same verified library is served so the finder
  // works end-to-end. Convex data wins as soon as it returns rows.
  const convex = useConvex();
  const [remote, setRemote] = useState<{
    category: Category | null;
    tools: Tool[] | null; // null = Convex errored, timed out, or empty
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    withTimeout(
      convex.query(api.tools.listByCategory, { category: queryCategory }),
      CONVEX_TIMEOUT_MS
    )
      .then((result) => {
        if (cancelled) return;
        setRemote({
          category: queryCategory,
          tools: result.length > 0 ? result : null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setRemote({ category: queryCategory, tools: null });
      });
    return () => {
      cancelled = true;
    };
  }, [convex, queryCategory]);

  const bundled = useMemo(
    () => bundledTools(queryCategory),
    [queryCategory]
  );
  const tools =
    remote !== null &&
    remote.category === queryCategory &&
    remote.tools !== null
      ? remote.tools
      : bundled;
  const showBundledNote =
    remote?.category === queryCategory && remote.tools === null;

  const results = useMemo(() => {
    if (!search || !today) return null;
    return recommend(tools, search.deadline, today, {
      noCardOnly,
      studentOnly: studentMode === "only",
      studentPlanFirst: studentMode !== "off",
    });
  }, [search, tools, today, noCardOnly, studentMode]);

  // AI thinking + live web search results merge with the verified
  // library: on-topic first. Library tools are scored by AI-extracted
  // keyword <-> fine-tag overlap (server-side); web picks carry an
  // AI relevance score. Without AI data the original ranking stands.
  const aiData =
    aiSearch && search && aiSearch.forText === search.text && !aiSearch.loading
      ? aiSearch.data
      : null;
  const libraryScoreMap = new Map(
    (aiData?.libraryScores ?? []).map((entry) => [entry.name, entry])
  );
  const neededDays = results?.neededDays ?? 0;
  const visibleWebPicks = (aiData?.webPicks ?? []).filter(
    (pick) =>
      (!noCardOnly || pick.cardRequired !== "yes") &&
      // Web picks carry no verified student-plan data; under the
      // student-only filter they would be guesses, so they hide
      // (the hint under the toggle says so).
      studentMode !== "only"
  );
  type CoveringItem =
    | {
        kind: "lib";
        ranked: RankedTool;
        score: number;
        tier: number;
        studentPlan: boolean;
        libScore: number;
      }
    | {
        kind: "web";
        pick: WebPick;
        score: number;
        tier: number;
        studentPlan: boolean;
        libScore: null;
      };
  // When AI search ran, the merged list must stay on-topic: library
  // tools with no/weak keyword-tag match (e.g. Duolingo/Grammarly on
  // a calculus search) and low-relevance web picks are dropped
  // instead of padding a long unrelated tail. If filtering would
  // empty the library side, keep the best-scoring few as fallback.
  const libScoreOf = (name: string) =>
    libraryScoreMap.get(name)?.score ?? 0;
  const maxLibScore = Math.max(
    0,
    ...(results?.covering ?? []).map((r) => libScoreOf(r.tool.name))
  );
  const libThreshold = Math.max(6, Math.ceil(maxLibScore * 0.35));
  const onTopicLib = (ranked: RankedTool) =>
    !aiData || libScoreOf(ranked.tool.name) >= libThreshold;
  const coveringLib = (results?.covering ?? []).filter(onTopicLib);
  let coveringLibFinal =
    aiData && coveringLib.length === 0
      ? [...(results?.covering ?? [])]
          .sort((a, b) => libScoreOf(b.tool.name) - libScoreOf(a.tool.name))
          .slice(0, 5)
      : coveringLib;
  // Never let the topic threshold drop the most relevant library
  // tools themselves (e.g. Brilliant on Exam week: no university
  // student plan after the honesty fix, but clearly on-topic).
  // The top-5 by relevance always stay in the merged results.
  if (aiData) {
    const topRelevant = [...(results?.covering ?? [])]
      .filter((r) => libScoreOf(r.tool.name) > 0)
      .sort((a, b) => libScoreOf(b.tool.name) - libScoreOf(a.tool.name))
      .slice(0, 5);
    for (const r of topRelevant) {
      if (!coveringLibFinal.some((x) => x.tool.name === r.tool.name)) {
        coveringLibFinal = [...coveringLibFinal, r];
      }
    }
  }
  // Student mode must never lose every student plan to the topic
  // filter. Keep the best-scoring student-plan tool in the list —
  // but keeping it visible is not the same as crowning it Top
  // pick: the tier below demotes weak-relevance student plans.
  if (
    studentMode !== "off" &&
    !coveringLibFinal.some((r) => hasStudentPlan(r.tool))
  ) {
    const bestStudent = [...(results?.covering ?? [])]
      .filter((r) => hasStudentPlan(r.tool))
      .sort((a, b) => libScoreOf(b.tool.name) - libScoreOf(a.tool.name))[0];
    if (bestStudent) coveringLibFinal = [...coveringLibFinal, bestStudent];
  }
  const tooShortLib = (results?.tooShort ?? []).filter(onTopicLib);
  // Student presets / student-first mode, relevance-gated tiers:
  // tier 0 = strongly on-topic library tool (at least half the
  // best library relevance), student plan or not. The verified
  // library must beat unverified web picks when it genuinely
  // fits: Quizlet/Anki/Khan are the real Exam week tools even
  // though Quizlet has no student discount and Brilliant's plan
  // excludes university students — crowning a live web pick
  // (Notion, no student plan, terms unverified) over them was
  // the observed failure. Within tier 0, verified student plans
  // sort first (Filmora on Video assignment), then relevance.
  // tier 1 = web picks and weaker-relevance library tools.
  // tier 2 = student plan but weak relevance (Duolingo's language
  // lessons on a generic Exam week): still shown, never Top pick
  // over a tool that actually fits the task.
  const strongStudentThreshold = Math.max(
    10,
    Math.ceil(maxLibScore * 0.5)
  );
  const studentTier = (ranked: RankedTool) => {
    if (studentMode === "off") return 1;
    if (!aiData) return hasStudentPlan(ranked.tool) ? 0 : 1;
    if (libScoreOf(ranked.tool.name) >= strongStudentThreshold) return 0;
    return hasStudentPlan(ranked.tool) ? 2 : 1;
  };
  const coveringItems: CoveringItem[] = [
    ...coveringLibFinal.map((ranked, index) => ({
      kind: "lib" as const,
      ranked,
      tier: studentTier(ranked),
      studentPlan: hasStudentPlan(ranked.tool),
      libScore: libScoreOf(ranked.tool.name),
      score: aiData
        ? Math.min(98, libScoreOf(ranked.tool.name) * 3 + 20)
        : 1000 - index,
    })),
    ...visibleWebPicks
      .filter(
        (pick) =>
          (pick.freeTier ||
            pick.trialDays === null ||
            pick.trialDays >= neededDays) &&
          (!aiData || pick.relevance >= 60)
      )
      .map((pick) => ({
        kind: "web" as const,
        pick,
        tier: 1,
        studentPlan: false,
        libScore: null,
        score: pick.relevance,
      })),
  ]
    .sort(
      (a, b) =>
        a.tier - b.tier ||
        (studentMode !== "off"
          ? Number(b.studentPlan) - Number(a.studentPlan)
          : 0) ||
        // Library-vs-library by raw relevance: the capped display
        // score ties (Filmora vs Premiere both 98) and must not
        // let seed order decide Top pick.
        (a.libScore !== null && b.libScore !== null
          ? b.libScore - a.libScore
          : b.score - a.score)
    )
    .slice(0, 12);
  const webTooShort = visibleWebPicks.filter(
    (pick) =>
      !pick.freeTier &&
      pick.trialDays !== null &&
      pick.trialDays < neededDays &&
      pick.relevance >= 60
  );
  const [topItem, ...moreItems] = coveringItems;

  function runSearch(overrides?: {
    deadline: string;
    direction: string;
    category: Category | null;
  }) {
    const effectiveDeadline = overrides?.deadline ?? deadline;
    if (!effectiveDeadline) {
      setError(t.errPickDeadline);
      return;
    }
    if (today && effectiveDeadline < today) {
      setError(t.errPastDeadline);
      return;
    }
    const text = (overrides?.direction ?? direction).trim();
    const effectiveCategory = overrides ? overrides.category : liveCategory;
    if (!text && !effectiveCategory) {
      setError(t.errPickDirection);
      return;
    }
    setError(null);
    setSearch({
      deadline: effectiveDeadline,
      category: effectiveCategory,
      text,
    });
    setSearchCount((count) => count + 1);
    logEvent("search");
    if (text && today) {
      setAiSearch({ forText: text, loading: true, data: null });
      // AI search goes through the Convex HTTP route so the server
      // can rate-limit by IP and enforce the daily API cap.
      const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL ?? "";
      const siteUrl = convexUrl.replace(".convex.cloud", ".convex.site");
      withTimeout(
        fetch(`${siteUrl}/searchTrials`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text,
            neededDays: Math.max(0, daysBetween(today, effectiveDeadline)),
            noCardOnly,
          }),
        }).then((res) => res.json()),
        120000
      )
        .then((data) =>
          setAiSearch({
            forText: text,
            loading: false,
            data: data.ok ? (data as AiSearchData) : null,
            reason: typeof data.reason === "string" ? data.reason : undefined,
          })
        )
        .catch(() => setAiSearch({ forText: text, loading: false, data: null }));
    } else {
      setAiSearch(null);
    }
  }

  // Study preset: one tap fills deadline + direction + category,
  // switches to student-plan-first ranking, and searches at once.
  function applyPreset(preset: StudyPreset) {
    if (!today) return;
    const presetDeadline = addDays(today, preset.daysFromToday);
    const presetDirection =
      lang === "zh" ? preset.directionZh : preset.directionEn;
    setDeadlineInput(presetDeadline);
    setDirection(presetDirection);
    setChip(preset.category);
    setStudentMode("first");
    setActivePreset(preset.id);
    runSearch({
      deadline: presetDeadline,
      direction: presetDirection,
      category: preset.category,
    });
  }

  return (
    <div>
      <div className="finder-panel rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="mb-4">
          <p className="body-5 text-white">{t.presetsLabel}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {STUDY_PRESETS.map((preset) => {
              const active = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset)}
                  className={`rounded-xl border px-3 py-2 text-left transition-all duration-300 hover:-translate-y-px active:scale-95 ${
                    active
                      ? "border-accent bg-accent/15 shadow-[0_0_16px_rgba(125,211,252,0.35)]"
                      : "border-line hover:border-accent"
                  }`}
                >
                  <span
                    className={`body-5 block font-semibold ${
                      active ? "text-accent" : "text-white"
                    }`}
                  >
                    {t.presetNames[preset.id]}
                  </span>
                  <span className="caption-2 block text-muted">
                    {t.presetHint(preset.daysFromToday)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="body-5 text-white">{t.deadlineLabel}</span>
            <input
              type="date"
              value={deadline}
              min={today ?? undefined}
              onChange={(e) => {
                setDeadlineInput(e.target.value);
                setActivePreset(null);
              }}
              className="body-3 mt-2 w-full rounded-lg border border-line bg-ink px-3 py-2 text-white transition-colors duration-300 [color-scheme:dark] hover:border-accent/40 focus:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
          <label className="block">
            <span className="body-5 text-white">{t.directionLabel}</span>
            <input
              type="text"
              value={direction}
              onChange={(e) => {
                const next = e.target.value;
                setDirection(next);
                setActivePreset(null);
                // Free text wins over a stale chip: typing
                // "video editor" while Learning is selected
                // switches the category (and chip) at once, so
                // Filmora-class tools are in the result pool.
                // The user can still click another chip after.
                const autoCategory = classifyDirection(next);
                if (autoCategory) setChip(autoCategory);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") runSearch();
              }}
              placeholder={t.directionPlaceholder}
              className="body-3 mt-2 w-full rounded-lg border border-line bg-ink px-3 py-2 text-white transition-colors duration-300 placeholder:text-muted hover:border-accent/40 focus:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent"
            />
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t.categoryAria}>
          {CATEGORIES.map(({ id }) => {
            const active = chip === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setChip(active ? null : id);
                  setActivePreset(null);
                }}
                className={`body-5 rounded-full border px-3 py-1.5 transition-all duration-300 hover:-translate-y-px active:scale-95 ${
                  active
                    ? "scale-[1.04] border-accent bg-accent text-ink shadow-[0_0_16px_rgba(125,211,252,0.4)]"
                    : "border-line text-muted hover:border-accent hover:text-white"
                }`}
              >
                {CATEGORY_LABELS[id][lang]}
              </button>
            );
          })}
        </div>
        <div className="mt-3">
          <button
            type="button"
            aria-pressed={noCardOnly}
            onClick={() => setNoCardOnly((on) => !on)}
            className={`body-5 rounded-full border px-3 py-1.5 transition-all duration-300 hover:-translate-y-px active:scale-95 ${
              noCardOnly
                ? "scale-[1.04] border-accent bg-accent text-ink shadow-[0_0_16px_rgba(125,211,252,0.4)]"
                : "border-line text-muted hover:border-accent hover:text-white"
            }`}
          >
            {t.noCardFilter}
          </button>
          {noCardOnly && (
            <span className="caption-2 ml-3 text-muted">{t.noCardHint}</span>
          )}
          <button
            type="button"
            aria-pressed={studentMode === "only"}
            onClick={() =>
              setStudentMode((mode) => (mode === "only" ? "off" : "only"))
            }
            className={`body-5 ml-2 rounded-full border px-3 py-1.5 transition-all duration-300 hover:-translate-y-px active:scale-95 ${
              studentMode === "only"
                ? "scale-[1.04] border-accent bg-accent text-ink shadow-[0_0_16px_rgba(125,211,252,0.4)]"
                : studentMode === "first"
                  ? "border-accent/70 text-accent hover:border-accent hover:text-white"
                  : "border-line text-muted hover:border-accent hover:text-white"
            }`}
          >
            {studentMode === "only"
              ? t.studentOnlyActive
              : studentMode === "first"
                ? t.studentFirstFilter
                : t.studentOnlyFilter}
          </button>
          {studentMode === "only" && (
            <span className="caption-2 ml-3 text-muted">
              {t.studentOnlyHint}
            </span>
          )}
          {studentMode === "first" && (
            <span className="caption-2 ml-3 text-muted">
              {t.studentFirstHint}
            </span>
          )}
          <label className="body-5 ml-3 inline-flex items-center gap-2 text-muted">
            {t.pricesIn}
            <select
              value={currency.code}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="body-5 rounded-full border border-line bg-ink px-3 py-1.5 text-white transition-colors duration-300 hover:border-accent/60 focus-visible:outline-2 focus-visible:outline-accent"
            >
              {CURRENCIES.map(({ code, label, labelZh }) => (
                <option key={code} value={code}>
                  {lang === "zh" ? labelZh : label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {chip === null && detected !== null && (
          <p className="caption-2 mt-3 text-muted">
            {t.detectedCategory(CATEGORY_LABELS[detected][lang])}
          </p>
        )}

        <button
          type="button"
          onClick={() => runSearch()}
          className="button-md btn-shine mt-5 min-h-12 w-full rounded-lg bg-accent px-8 py-3 font-semibold text-ink shadow-[0_0_28px_rgba(125,211,252,0.3)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_40px_rgba(125,211,252,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] sm:w-auto"
        >
          {t.findButton}
        </button>
        {error && (
          <p className="body-5 mt-3 text-red-300" role="alert">
            {error}
          </p>
        )}
      </div>

      {showBundledNote && (
        <p className="caption-2 mt-4 text-muted">
          {t.bundledNote(formatDate(SEED_VERIFIED_AT, lang))}
        </p>
      )}

      {search && results && today && (
        <div key={searchCount} ref={resultsRef} className="mt-8 scroll-mt-20">
          <h3 className="title-2 rise-in">
            {t.resultsHeading(
              coveringItems.length,
              formatDate(search.deadline, lang),
              search.category ? CATEGORY_LABELS[search.category][lang] : null
            )}
          </h3>
          {coveringItems.length > 0 && (
          <div
            className="rise-in mt-4 rounded-xl border border-accent/50 bg-accent/10 p-4 shadow-[0_0_28px_rgba(125,211,252,0.12)]"
            style={{ animationDelay: "90ms" }}
          >
            <p className="body-3 text-white">
              <span className="font-semibold text-accent">
                {t.nextStepTitle}:
              </span>{" "}
              {t.nextStepBody}
            </p>
          </div>
          )}
          {aiSearch && aiSearch.forText === search.text && aiSearch.loading && (
            <AiSearchingBanner t={t} />
          )}
          {aiData && (
            <div className="rise-in mt-4 rounded-xl border border-line bg-surface p-4">
              <p className="body-5 text-white">
                {t.aiUnderstood(lang === "zh" ? aiData.taskZh : aiData.taskEn)}
              </p>
              <p className="caption-2 mt-2 flex flex-wrap items-center gap-1.5 text-muted">
                <span>{t.aiKeywords}:</span>
                {(lang === "zh" ? aiData.keywordsZh : aiData.keywordsEn)
                  .slice(0, 3)
                  .map((kw) => (
                  <span key={kw} className="rounded-full border border-accent/40 px-2 py-0.5 text-accent">
                    {kw}
                  </span>
                ))}
              </p>
              {(aiData.libraryScores[0]?.score ?? 0) < 10 && aiData.webPicks.length > 0 && (
                <p className="caption-2 mt-2 text-amber-300">{t.aiNoExact}</p>
              )}
            </div>
          )}
          {aiSearch && aiSearch.forText === search.text && !aiSearch.loading && !aiSearch.data && search.text && (
            <p className="caption-2 mt-3 text-muted">
              {t.aiSearchFailed}
            </p>
          )}
          <p className="caption-2 mt-1 text-muted">
            {t.neededDays(results.neededDays)}{" "}
            {noCardOnly ? t.rankingNoCard : t.rankingDefault}{" "}
            {studentMode !== "off" && `${t.rankingStudentFirst} `}
            {t.termsVerified}
          </p>
          {currency.code !== "USD" && (
            <p className="caption-2 mt-1 text-muted">
              {ratesState.source === "live"
                ? t.ratesLive(
                    ratesState.updatedAt
                      ? new Date(ratesState.updatedAt).toLocaleDateString(
                          lang === "zh" ? "zh-CN" : "en-US",
                          { month: "short", day: "numeric", year: "numeric" }
                        )
                      : null
                  )
                : t.ratesApprox}
            </p>
          )}
          {noCardOnly && coveringItems.length === 0 && (
            <p className="body-5 mt-4 text-muted">{t.noNoCardEmpty}</p>
          )}
          {studentMode === "only" && coveringItems.length === 0 && (
            <p className="body-5 mt-4 text-muted">{t.noStudentEmpty}</p>
          )}
          {coveringItems.length === 0 &&
            !noCardOnly &&
            studentMode !== "only" &&
            !(aiSearch?.loading && aiSearch.forText === search.text) && (
              <p className="body-5 mt-4 text-muted">{t.emptyCovering}</p>
            )}

          {topItem && (
            <div className="mt-5">
              {topItem.kind === "lib" ? (
                <ToolCard
                  ranked={topItem.ranked}
                  today={today}
                  deadline={search.deadline}
                  currency={currency}
                  ratesState={ratesState}
                  noCardOnly={noCardOnly}
                  matched={libraryScoreMap.get(topItem.ranked.tool.name)?.matched}
                  topPick
                />
              ) : (
                <WebPickCard
                  pick={topItem.pick}
                  today={today}
                  deadline={search.deadline}
                  noCardOnly={noCardOnly}
                  checkedAt={aiData?.checkedAt ?? ""}
                  topPick
                />
              )}
            </div>
          )}

          {moreItems.length > 0 && (
            <>
              <h4 className="title-2 rise-in mt-8">{t.moreOptionsHeading}</h4>
              <div className="mt-4 grid gap-4">
                {moreItems.map((item, index) =>
                  item.kind === "lib" ? (
                    <ToolCard
                      key={item.ranked.tool._id}
                      ranked={item.ranked}
                      today={today}
                      deadline={search.deadline}
                      currency={currency}
                      ratesState={ratesState}
                      noCardOnly={noCardOnly}
                      matched={libraryScoreMap.get(item.ranked.tool.name)?.matched}
                      index={index + 1}
                    />
                  ) : (
                    <WebPickCard
                      key={`web:${item.pick.name}`}
                      pick={item.pick}
                      today={today}
                      deadline={search.deadline}
                      noCardOnly={noCardOnly}
                      checkedAt={aiData?.checkedAt ?? ""}
                      index={index + 1}
                    />
                  )
                )}
              </div>
            </>
          )}

          {(tooShortLib.length > 0 || webTooShort.length > 0) && (
            <>
              <h3 className="title-2 rise-in mt-10">{t.tooShortHeading}</h3>
              <p className="caption-2 mt-1 text-muted">
                {t.tooShortSub(formatDate(search.deadline, lang))}
              </p>
              <div className="mt-5 grid gap-4 opacity-80">
                {webTooShort.map((pick, index) => (
                  <WebPickCard
                    key={`web-short:${pick.name}`}
                    pick={pick}
                    today={today}
                    deadline={search.deadline}
                    noCardOnly={noCardOnly}
                    checkedAt={aiData?.checkedAt ?? ""}
                    index={index}
                  />
                ))}
                {tooShortLib.map((ranked, index) => (
                  <ToolCard
                    key={ranked.tool._id}
                    ranked={ranked}
                    today={today}
                    deadline={search.deadline}
                    currency={currency}
                    ratesState={ratesState}
                    noCardOnly={noCardOnly}
                    index={index}
                  />
                ))}
              </div>
            </>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <ShareButton label={t.shareWithFriend} />
            <ShareQr />
            <span className="caption-2 text-muted">{t.shareHint}</span>
          </div>
        </div>
      )}
    </div>
  );
}

// Live web-search pick: same card language as library tools, but
// terms come from today's web search (page-checked when possible)
// and unverified values are labelled unknown, never dressed up.
function WebPickCard({
  pick,
  today,
  deadline,
  noCardOnly = false,
  checkedAt,
  topPick = false,
  index = 0,
}: {
  pick: WebPick;
  today: string;
  deadline: string;
  noCardOnly?: boolean;
  checkedAt: string;
  topPick?: boolean;
  index?: number;
}) {
  const { lang, t } = useLanguage();
  const [remindOpen, setRemindOpen] = useState(false);
  const why = lang === "zh" ? pick.whyZh || pick.whyEn : pick.whyEn || pick.whyZh;
  const needed = Math.max(0, daysBetween(today, deadline));
  const covers =
    pick.freeTier || (pick.trialDays !== null && pick.trialDays >= needed);
  const tooShort =
    !pick.freeTier && pick.trialDays !== null && pick.trialDays < needed;
  return (
    <article
      style={
        topPick ? undefined : { animationDelay: `${Math.min(index, 8) * 80}ms` }
      }
      className={
        topPick
          ? "top-pick-card rounded-2xl border-2 border-accent bg-accent/5 p-5 sm:p-6"
          : `card-in rounded-2xl border bg-surface p-4 transition-colors duration-300 sm:p-5 ${
              noCardOnly && pick.cardRequired === "unknown"
                ? "border-dashed border-amber-400/60"
                : "border-line hover:border-accent/35"
            }`
      }
    >
      {topPick && (
        <p className="mb-3">
          <span className="body-3 badge-pop inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-semibold text-ink shadow-[0_0_20px_rgba(125,211,252,0.45)]">
            {t.topPickTitle}
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className={topPick ? "heading-3" : "title-2"}>{pick.name}</h4>
          <p className="body-5 mt-1 text-muted">{why}</p>
          <p className="caption-2 mt-1 text-accent">{t.aiWebBadge}</p>
        </div>
        {pick.freeTier && <Badge tone="good">{t.freeTierBadge}</Badge>}
        {!pick.freeTier && pick.trialDays !== null && covers && (
          <Badge tone="good">
            {t.trialCoversBadge(
              pick.trialDays,
              formatDate(addDays(today, pick.trialDays), lang)
            )}
          </Badge>
        )}
        {tooShort && pick.trialDays !== null && (
          <Badge tone="bad">
            {t.tooShortBadge(
              pick.trialDays,
              formatDate(addDays(today, pick.trialDays), lang),
              needed - pick.trialDays,
              formatDate(deadline, lang)
            )}
          </Badge>
        )}
        {!pick.freeTier && pick.trialDays === null && (
          <Badge tone="unknown">{t.aiTrialUnknown}</Badge>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {pick.cardRequired === "yes" && <Badge tone="warn">{t.cardRequired}</Badge>}
        {pick.cardRequired === "no" && <Badge tone="good">{t.noCardNeeded}</Badge>}
        {pick.cardRequired === "unknown" && (
          <Badge tone="unknown">{t.cardUnknown}</Badge>
        )}
        {pick.autoRenew === "yes" && !pick.freeTier && pick.trialDays !== null && (
          <Badge tone="bad">
            {t.autoRenewTrial(formatDate(addDays(today, pick.trialDays), lang))}
          </Badge>
        )}
        {pick.autoRenew === "yes" && (pick.freeTier || pick.trialDays === null) && (
          <Badge tone="warn">{t.autoRenewPaid}</Badge>
        )}
        {pick.autoRenew === "unknown" && (
          <Badge tone="warn">{t.autoRenewUnknown}</Badge>
        )}
        {pick.autoRenew === "no" && <Badge tone="good">{t.noAutoRenewal}</Badge>}
      </div>
      {noCardOnly && pick.cardRequired === "unknown" && (
        <p className="body-5 mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 p-2.5 text-amber-200">
          {t.unknownUnderNoCard}
        </p>
      )}
      {pick.priceAfter && (
        <p className="body-5 mt-3 text-muted">{t.aiPriceAfter(pick.priceAfter)}</p>
      )}
      <p className="caption-4 mt-3 text-muted">
        {pick.termsStatus === "page-checked"
          ? t.aiTermsPageChecked(formatDate(checkedAt || today, lang))
          : t.aiTermsSearchOnly(formatDate(checkedAt || today, lang))}{" "}
        <a
          href={pick.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline-offset-2 hover:underline"
        >
          {t.source}
        </a>
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={pick.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`button-md btn-shine inline-flex items-center justify-center rounded-lg bg-accent font-semibold text-ink shadow-[0_0_22px_rgba(125,211,252,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_34px_rgba(125,211,252,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] ${
            topPick ? "min-h-12 px-8 py-3" : "min-h-11 px-6 py-3"
          }`}
        >
          {t.signUpAt(pick.name)}
        </a>
        {pick.trialDays !== null && pick.trialDays > 0 && (
          <button
            type="button"
            aria-expanded={remindOpen}
            onClick={() => setRemindOpen((open) => !open)}
            className="button-md inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-5 py-3 text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_0_18px_rgba(125,211,252,0.16)] active:scale-[0.99]"
          >
            {t.remindButton}
          </button>
        )}
      </div>
      {pick.trialDays === null && !pick.freeTier && (
        <p className="caption-2 mt-3 text-amber-300">{t.webRemindUnknown}</p>
      )}
      {remindOpen && pick.trialDays !== null && pick.trialDays > 0 && (
        <ReminderForm
          tool={{ name: pick.name, trialDays: pick.trialDays, signupUrl: pick.url }}
          today={today}
        />
      )}
    </article>
  );
}

function priceParts(
  tool: Tool,
  currency: Currency,
  ratesState: RatesState,
  t: Strings
): string | null {
  const usdText = tool.priceAfterUSD.match(/\$([\d,.]+)/)?.[1];
  if (!usdText) {
    return null;
  }
  const parts = [t.priceFrom(usdText)];
  if (currency.code !== "USD") {
    const usd = Number(usdText.replace(/,/g, ""));
    parts.push(
      t.priceApprox(
        formatConverted(usd, currency, ratesState.rates[currency.code])
      )
    );
  }
  return parts.join(" · ");
}

function priceLine(
  tool: Tool,
  currency: Currency,
  ratesState: RatesState,
  t: Strings
): string {
  const parts = priceParts(tool, currency, ratesState, t);
  if (parts === null) return t.priceUnknown;
  // Permanent free tier (trialDays 0): there is no "after the
  // trial" — the paid price is an optional upgrade, say so.
  return tool.trialDays === 0 ? t.pricePaidLine(parts) : t.priceLine(parts);
}

// Why the top pick earned its spot: 2-3 short reasons, each derived
// from the tool's verified data. A reason is only included when it is
// actually true for this tool — unknown/negative flags are never
// dressed up as positives (the badges on the card still show them).
function topPickReasons(
  ranked: RankedTool,
  lang: Lang,
  t: Strings,
  currency: Currency,
  ratesState: RatesState
): string[] {
  const { tool, coverage } = ranked;
  const reasons: string[] = [];
  if (coverage.kind === "trial-covers") {
    reasons.push(
      t.reasonCoversUntil(formatDate(coverage.coverageEnd, lang))
    );
  } else if (coverage.kind === "free-tier") {
    reasons.push(t.reasonFreeTier);
  }
  if (tool.cardRequired === "no" || tool.cardRequired === "n/a") {
    reasons.push(t.reasonNoCard);
  }
  if (tool.autoRenew === "no" || tool.autoRenew === "n/a") {
    reasons.push(t.reasonNoAutoRenew);
  }
  if (hasStudentPlan(tool)) {
    reasons.push(t.reasonStudentPlan);
  }
  const parts = priceParts(tool, currency, ratesState, t);
  if (parts !== null) {
    reasons.push(t.reasonPrice(parts));
  }
  return reasons.slice(0, 3);
}

function Badge({
  tone,
  children,
}: {
  tone: "good" | "warn" | "bad" | "neutral" | "unknown";
  children: React.ReactNode;
}) {
  const styles = {
    good: "border-emerald-400/40 text-emerald-300",
    warn: "border-amber-400/40 text-amber-300",
    bad: "border-red-400/40 text-red-300",
    neutral: "border-line text-muted",
    // Unverified flags get a filled amber treatment so they can never
    // be mistaken for a confirmed "no card needed" at a glance.
    unknown: "border-amber-400 bg-amber-400/20 font-semibold text-amber-200",
  } as const;
  return (
    <span
      className={`caption-4 badge-pop inline-block rounded-full border px-2 py-0.5 ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

function ToolCard({
  ranked,
  today,
  deadline,
  currency,
  ratesState,
  topPick = false,
  index = 0,
  noCardOnly = false,
  matched,
}: {
  ranked: RankedTool;
  today: string;
  deadline: string;
  currency: Currency;
  ratesState: RatesState;
  topPick?: boolean;
  // Position in the results list, for staggered entrance delay.
  index?: number;
  // Whether the no-card filter is on: unverified-card tools that stay
  // visible under it get extra labelling so they are not read as
  // confirmed no-card (feedback from @ruizhe on CapCut).
  noCardOnly?: boolean;
  // AI-extracted keywords that matched this tool's fine tags.
  matched?: string[];
}) {
  const { tool, coverage } = ranked;
  const { lang, t } = useLanguage();
  const [remindOpen, setRemindOpen] = useState(false);
  // Tool text comes from the seed library's own fields: Chinese
  // originals in Chinese mode, English display fields otherwise.
  const useCase = lang === "zh" ? tool.useCase : tool.useCaseEn;
  const trialIncludes = lang === "zh" ? tool.trialIncludes : tool.trialIncludesEn;
  const notes = lang === "zh" ? tool.notes : tool.notesEn;
  const studentPlan = lang === "zh" ? tool.studentPlan : tool.studentPlanEn;

  return (
    <article
      style={
        topPick
          ? undefined
          : { animationDelay: `${Math.min(index, 8) * 80}ms` }
      }
      className={
        topPick
          ? "top-pick-card rounded-2xl border-2 border-accent bg-accent/5 p-5 sm:p-6"
          : `card-in rounded-2xl border bg-surface p-4 transition-colors duration-300 sm:p-5 ${
              noCardOnly && tool.cardRequired === "unknown"
                ? "border-dashed border-amber-400/60"
                : "border-line hover:border-accent/35"
            }`
      }
    >
      {topPick && (
        <p className="mb-3">
          <span className="body-3 badge-pop inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-semibold text-ink shadow-[0_0_20px_rgba(125,211,252,0.45)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current"
            >
              <path d="M12 2l2.9 6.26 6.6.57-5 4.36 1.5 6.45L12 16.9 5.99 19.64l1.5-6.45-5-4.36 6.6-.57L12 2z" />
            </svg>
            {t.topPickTitle}
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className={topPick ? "heading-3" : "title-2"}>{tool.name}</h4>
          <p className="body-5 mt-1 text-muted">{useCase}</p>
          {matched && matched.length > 0 && (
            <p className="caption-2 mt-1 text-accent">
              {t.aiLibraryBadge} · {t.aiMatchedTags(matched.slice(0, 2).join(" / "))}
            </p>
          )}
        </div>
        {coverage.kind === "trial-covers" && (
          <Badge tone="good">
            {t.trialCoversBadge(
              tool.trialDays,
              formatDate(coverage.coverageEnd, lang)
            )}
          </Badge>
        )}
        {coverage.kind === "free-tier" && (
          <Badge tone="good">{t.freeTierBadge}</Badge>
        )}
        {coverage.kind === "too-short" && (
          <Badge tone="bad">
            {t.tooShortBadge(
              tool.trialDays,
              formatDate(coverage.coverageEnd, lang),
              coverage.daysShort,
              formatDate(deadline, lang)
            )}
          </Badge>
        )}
      </div>

      {topPick && (
        <ul className="mt-4 space-y-1.5 rounded-xl border border-accent/30 bg-accent/10 p-3">
          {topPickReasons(ranked, lang, t, currency, ratesState).map(
            (reason, reasonIndex) => (
              <li
                key={reason}
                className="body-5 rise-in flex gap-2 text-white"
                style={{ animationDelay: `${200 + reasonIndex * 110}ms` }}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="mt-0.5 h-4 w-4 shrink-0 fill-none stroke-accent"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
                <span>{reason}</span>
              </li>
            )
          )}
        </ul>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {tool.cardRequired === "yes" && <Badge tone="warn">{t.cardRequired}</Badge>}
        {(tool.cardRequired === "no" || tool.cardRequired === "n/a") && (
          <Badge tone="good">{t.noCardNeeded}</Badge>
        )}
        {tool.cardRequired === "unknown" && (
          <Badge tone="unknown">{t.cardUnknown}</Badge>
        )}
        {tool.autoRenew === "yes" && tool.trialDays > 0 && (
          <Badge tone="bad">
            {t.autoRenewTrial(formatDate(addDays(today, tool.trialDays), lang))}
          </Badge>
        )}
        {tool.autoRenew === "yes" && tool.trialDays === 0 && (
          <Badge tone="warn">{t.autoRenewPaid}</Badge>
        )}
        {tool.autoRenew === "unknown" && (
          <Badge tone="warn">{t.autoRenewUnknown}</Badge>
        )}
        {(tool.autoRenew === "no" || tool.autoRenew === "n/a") && (
          <Badge tone="good">{t.noAutoRenewal}</Badge>
        )}
        {/unverified|verify live|unstable|不稳定|实时核实/i.test(
          `${tool.notesEn} ${tool.notes} ${tool.trialIncludesEn}`
        ) && <Badge tone="unknown">{t.trialUnverified}</Badge>}
      </div>

      {noCardOnly && tool.cardRequired === "unknown" && (
        <p className="body-5 mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 p-2.5 text-amber-200">
          {t.unknownUnderNoCard}
        </p>
      )}

      <p className="body-5 mt-3 text-muted">
        {priceLine(tool, currency, ratesState, t)}
      </p>
      {/^(yes|partial)/i.test(studentPlan) && (
        <p className="body-5 mt-1 text-muted">
          <span className="text-accent">{t.studentPlan}</span>{" "}
          {studentPlan.replace(/^(yes|partial)\s*—\s*/i, "")}
        </p>
      )}

      <details className="mt-3">
        <summary className="body-5 cursor-pointer text-muted transition-colors duration-300 hover:text-white">
          {t.detailsSummary}
        </summary>
        <div className="body-5 mt-2 space-y-2 text-muted">
          <p>
            <span className="text-white">{t.includes}</span> {trialIncludes}
          </p>
          <p>
            <span className="text-white">{t.watchOut}</span> {notes}
          </p>
          <p className="caption-4">
            {t.verifiedSource(formatDate(tool.verifiedAt, lang))}{" "}
            <a
              href={tool.source}
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline-offset-2 hover:underline"
            >
              {t.source}
            </a>
          </p>
        </div>
      </details>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <a
          href={tool.signupUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`button-md btn-shine inline-flex items-center justify-center rounded-lg bg-accent font-semibold text-ink shadow-[0_0_22px_rgba(125,211,252,0.28)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-[0_0_34px_rgba(125,211,252,0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:scale-[0.99] ${
            topPick ? "min-h-12 px-8 py-3" : "min-h-11 px-6 py-3"
          }`}
        >
          {t.signUpAt(tool.name)}
        </a>
        {tool.trialDays > 0 && (
          <button
            type="button"
            aria-expanded={remindOpen}
            onClick={() => setRemindOpen((open) => !open)}
            className="button-md inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-5 py-3 text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-accent hover:shadow-[0_0_18px_rgba(125,211,252,0.16)] active:scale-[0.99]"
          >
            {t.remindButton}
          </button>
        )}
      </div>

      {remindOpen && tool.trialDays > 0 && (
        <ReminderForm tool={tool} today={today} />
      )}
    </article>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REMINDERS_STORAGE_KEY = "trialcover.reminders";

// Fallback when the Convex mutation cannot run (functions not deployed
// yet, or unreachable): keep the reminder on this device so the form
// still succeeds honestly instead of erroring at the user.
function saveReminderOnDevice(reminder: {
  email: string;
  toolName: string;
  trialStartDate: string;
  renewalDate: string;
  signupUrl?: string;
}) {
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    const existing: unknown = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(existing) ? existing : [];
    list.push({ ...reminder, createdAt: Date.now() });
    window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage unavailable (private mode etc.): the confirmation copy
    // still tells the user to set their own calendar alert.
  }
}

// Cancel-by calendar export: .ics download + Google Calendar link,
// for students who would rather trust their calendar than email.
function CalendarExport({
  tool,
  renewalDate,
}: {
  tool: { name: string; signupUrl?: string };
  renewalDate: string;
}) {
  const { lang, t } = useLanguage();
  if (!renewalDate) return null;
  const event = cancelEventFor(tool.name, renewalDate, tool.signupUrl);
  return (
    <div className="mt-3">
      <p className="caption-2 text-muted">
        {t.calendarExportLabel(formatDate(event.cancelBy, lang))}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => downloadCancelIcs(event, lang)}
          className="button-md inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 py-2 text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-accent active:scale-[0.99]"
        >
          {t.calendarDownloadIcs}
        </button>
        <a
          href={googleCalendarCancelUrl(event, lang)}
          target="_blank"
          rel="noopener noreferrer"
          className="button-md inline-flex min-h-11 items-center justify-center rounded-lg border border-line px-4 py-2 text-white transition-all duration-300 hover:-translate-y-0.5 hover:border-accent active:scale-[0.99]"
        >
          {t.calendarGoogle}
        </a>
      </div>
    </div>
  );
}

function ReminderForm({
  tool,
  today,
}: {
  tool: { name: string; trialDays: number; signupUrl?: string };
  today: string;
}) {
  const { lang, t } = useLanguage();
  const createReminder = useMutation(api.reminders.createReminder);
  const logEvent = useLogEvent();
  const [email, setEmail] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "saving" }
    | { kind: "saved"; renewalDate: string; where: "convex" | "device" }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  const renewalDate = startDate ? addDays(startDate, tool.trialDays) : "";

  async function save() {
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmedEmail)) {
      setState({ kind: "error", message: t.errEmail });
      return;
    }
    if (!startDate || !renewalDate) {
      setState({ kind: "error", message: t.pickStart });
      return;
    }
    if (startDate < today) {
      setState({ kind: "error", message: t.errStartPast });
      return;
    }
    setState({ kind: "saving" });
    const reminder = {
      email: trimmedEmail,
      toolName: tool.name,
      trialStartDate: startDate,
      renewalDate,
      signupUrl: tool.signupUrl,
    };
    try {
      await withTimeout(createReminder(reminder), CONVEX_TIMEOUT_MS);
      setState({ kind: "saved", renewalDate, where: "convex" });
    } catch {
      saveReminderOnDevice(reminder);
      setState({ kind: "saved", renewalDate, where: "device" });
    }
    logEvent("reminder");
  }

  if (state.kind === "saved") {
    return (
      <div className="rise-in mt-4 rounded-lg border border-emerald-400/40 p-3">
        <p className="body-5 text-emerald-300" role="status">
          {state.where === "convex"
            ? t.savedConvex(tool.name, formatDate(state.renewalDate, lang))
            : t.savedDevice(tool.name, formatDate(state.renewalDate, lang))}
        </p>
        <CalendarExport tool={tool} renewalDate={state.renewalDate} />
      </div>
    );
  }

  return (
    <div className="rise-in mt-4 rounded-lg border border-line bg-ink p-3">
      <p className="body-5 mb-3 text-muted">{t.reminderIntro(tool.name)}</p>
      <p className="caption-2 mb-3 text-muted">{t.reminderPrivacy}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="body-5 text-white">{t.emailLabel}</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="body-3 mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-white placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>
        <label className="block">
          <span className="body-5 text-white">{t.startDateLabel}</span>
          <input
            type="date"
            value={startDate}
            min={today}
            onChange={(e) => setStartDate(e.target.value)}
            className="body-3 mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-white [color-scheme:dark] focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>
      </div>
      <p className="caption-2 mt-2 text-muted">
        {renewalDate
          ? t.renewsOn(tool.trialDays, formatDate(renewalDate, lang))
          : t.pickStart}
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
        className="button-md btn-shine mt-3 rounded-lg bg-accent px-3 py-2 text-ink shadow-[0_0_18px_rgba(125,211,252,0.25)] transition-all duration-300 hover:bg-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
      >
        {state.kind === "saving" ? t.saving : t.saveReminder}
      </button>
      <CalendarExport tool={tool} renewalDate={renewalDate} />
    </div>
  );
}
