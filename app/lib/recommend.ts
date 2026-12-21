import type { Doc } from "../../convex/_generated/dataModel";

export type Tool = Doc<"tools">;

export type Category =
  | "video-editing"
  | "writing"
  | "design"
  | "development"
  | "learning";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "video-editing", label: "Video editing" },
  { id: "writing", label: "Writing" },
  { id: "design", label: "Design" },
  { id: "development", label: "Development" },
  { id: "learning", label: "Learning" },
];

// Keyword fallback for classifying the free-text work direction when the
// user has not picked a category chip. English + Chinese keywords.
// The primary path is the ASI:One LLM action (convex/classify.ts);
// this runs instantly and stands whenever the AI call returns null.
const KEYWORDS: Record<Category, string[]> = {
  "video-editing": [
    "video", "edit", "editing", "vlog", "subtitle", "captions", "reel",
    "youtube", "tiktok", "剪辑", "剪视频", "视频", "字幕", "短视频", "调色",
  ],
  writing: [
    "write", "writing", "essay", "paper", "grammar", "paraphrase",
    "proofread", "blog", "copy", "论文", "写作", "改写", "润色", "降重",
    "查重", "文案", "翻译",
  ],
  design: [
    "design", "poster", "logo", "ui", "ux", "image", "photo", "graphic",
    "slides", "presentation", "设计", "海报", "封面", "修图", "抠图",
    "界面", "原型", "PPT", "ppt",
  ],
  development: [
    "code", "coding", "app", "website", "web", "software", "deploy",
    "programming", "developer", "开发", "写代码", "编程", "网站", "应用",
    "部署", "程序",
  ],
  learning: [
    "learn", "study", "course", "exam", "language", "memorize",
    "flashcard", "calculus", "math", "algebra", "physics", "chemistry",
    "学习", "备考", "背单词", "课程", "考试", "刷题", "外语", "微积分", "数学",
  ],
};

export function classifyDirection(text: string): Category | null {
  const haystack = text.toLowerCase();
  let best: Category | null = null;
  let bestScore = 0;
  for (const { id } of CATEGORIES) {
    let score = 0;
    for (const keyword of KEYWORDS[id]) {
      if (haystack.includes(keyword.toLowerCase())) score += 1;
    }
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : null;
}

// --- Dates (local, YYYY-MM-DD) ---

export function todayString(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(dateString: string, days: number): string {
  const [y, m, d] = dateString.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  return todayString(date);
}

export function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const ms =
    new Date(ty, tm - 1, td).getTime() - new Date(fy, fm - 1, fd).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatDate(
  dateString: string,
  lang: "en" | "zh" = "en"
): string {
  const [y, m, d] = dateString.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(
    lang === "zh" ? "zh-CN" : "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
}

// --- Recommendation logic (deterministic, from verified seed data) ---

export type Coverage =
  | { kind: "trial-covers"; coverageEnd: string }
  | { kind: "free-tier" }
  | { kind: "too-short"; coverageEnd: string; daysShort: number };

export interface RankedTool {
  tool: Tool;
  coverage: Coverage;
}

// The seed library records student plans as free text starting with
// "yes —" or "partial —" (anything else, e.g. "no", means none).
// Check both language fields so detection never depends on UI lang.
export function hasStudentPlan(
  tool: Pick<Tool, "studentPlan" | "studentPlanEn">
): boolean {
  // A plan that explicitly excludes university students (e.g.
  // Brilliant: free Premium for K-12 teachers/eligible students,
  // "university students generally not covered") must not count
  // for student-first ranking or the student-only filter — our
  // users are university students. The card still shows the plan
  // text so the caveat stays visible.
  if (
    /university students generally not covered/i.test(tool.studentPlanEn) ||
    /大学生一般不在覆盖范围/.test(tool.studentPlan)
  ) {
    return false;
  }
  return (
    /^(yes|partial)/i.test(tool.studentPlanEn) ||
    /^(yes|partial)/i.test(tool.studentPlan)
  );
}

function flagScore(flag: Tool["cardRequired"]): number {
  // Lower is safer. Unknown sits between no and yes: it is shown to the
  // user as unverified, never hidden.
  switch (flag) {
    case "no":
    case "n/a":
      return 0;
    case "unknown":
      return 1;
    case "yes":
      return 2;
  }
}

function compareRanked(
  a: RankedTool,
  b: RankedTool,
  freeTierFirst: boolean,
  studentPlanFirst: boolean
): number {
  const group = (r: RankedTool) =>
    r.coverage.kind === "too-short"
      ? 2
      : freeTierFirst
        ? r.coverage.kind === "free-tier"
          ? 0
          : 1
        : r.coverage.kind === "trial-covers"
          ? 0
          : 1;
  // Student-plan-first (study presets / student toggle): among
  // tools that cover the deadline, student price / free student
  // plan ranks ahead of trial-vs-free-tier subgrouping — a student
  // who can keep the tool cheap or free after the deadline should
  // see those first. A too-short trial still ranks last even with
  // a student plan: covering the deadline is the core promise.
  if (
    studentPlanFirst &&
    a.coverage.kind !== "too-short" &&
    b.coverage.kind !== "too-short"
  ) {
    const byStudent =
      Number(hasStudentPlan(b.tool)) - Number(hasStudentPlan(a.tool));
    if (byStudent !== 0) return byStudent;
  }

  const byGroup = group(a) - group(b);
  if (byGroup !== 0) return byGroup;

  if (
    a.coverage.kind === "too-short" &&
    b.coverage.kind === "too-short" &&
    a.coverage.daysShort !== b.coverage.daysShort
  ) {
    return a.coverage.daysShort - b.coverage.daysShort;
  }

  const byCard = flagScore(a.tool.cardRequired) - flagScore(b.tool.cardRequired);
  if (byCard !== 0) return byCard;

  const byRenew = flagScore(a.tool.autoRenew) - flagScore(b.tool.autoRenew);
  if (byRenew !== 0) return byRenew;

  const priceA = a.tool.priceAfterRMBApprox ?? Number.POSITIVE_INFINITY;
  const priceB = b.tool.priceAfterRMBApprox ?? Number.POSITIVE_INFINITY;
  if (priceA !== priceB) return priceA - priceB;

  return b.tool.trialDays - a.tool.trialDays;
}

export interface Recommendations {
  neededDays: number;
  covering: RankedTool[];
  tooShort: RankedTool[];
}

export interface RecommendOptions {
  // Hide tools that definitely require a card, and sort permanent
  // free tiers ahead of trials. Tools whose card requirement is
  // unknown stay visible (still labelled unknown) rather than being
  // hidden: dropping honest-unknown options would lose real choices.
  noCardOnly?: boolean;
  // Only tools with a student price / free student plan. Unlike the
  // card flag there is no "unknown" student state in the library —
  // every tool's student plan was verified either way — so this is
  // a clean filter.
  studentOnly?: boolean;
  // Rank student-plan tools ahead within each coverage group
  // (study presets turn this on without hiding anything).
  studentPlanFirst?: boolean;
}

export function recommend(
  tools: Tool[],
  deadline: string,
  today: string,
  options: RecommendOptions = {}
): Recommendations {
  const noCardOnly = options.noCardOnly ?? false;
  const studentOnly = options.studentOnly ?? false;
  const studentPlanFirst = options.studentPlanFirst ?? false;
  const visible = tools.filter(
    (tool) =>
      (!noCardOnly || tool.cardRequired !== "yes") &&
      (!studentOnly || hasStudentPlan(tool))
  );
  const neededDays = Math.max(0, daysBetween(today, deadline));
  const ranked: RankedTool[] = visible.map((tool) => {
    if (tool.trialDays === 0) {
      // No trial: permanent free tier (or free version) per seed data.
      return { tool, coverage: { kind: "free-tier" } };
    }
    const coverageEnd = addDays(today, tool.trialDays);
    if (tool.trialDays >= neededDays) {
      return { tool, coverage: { kind: "trial-covers", coverageEnd } };
    }
    return {
      tool,
      coverage: {
        kind: "too-short",
        coverageEnd,
        daysShort: neededDays - tool.trialDays,
      },
    };
  });
  ranked.sort((a, b) => compareRanked(a, b, noCardOnly, studentPlanFirst));
  return {
    neededDays,
    covering: ranked.filter((r) => r.coverage.kind !== "too-short"),
    tooShort: ranked.filter((r) => r.coverage.kind === "too-short"),
  };
}
