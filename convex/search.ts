import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { v } from "convex/values";
import { TOOL_SEED } from "./toolSeedData";
import { TOOL_TAGS } from "./toolTags";
const normalizedName = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, " ").replace(/\.(io|com|app|ai|co|net|org)\b/g, " ").replace(/[^a-z0-9]+/g, "");
const hostOf = (u: string | null | undefined) => { try { return new URL(u?? "").hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };

// AI thinking + live web search (jimmy's 2026-12-17 requirement).
//
// Pipeline per search:
//   1. ASI:One (asi1-mini) parses the need — specific task/subject,
//      bilingual keywords (e.g. 微积分 / calculus / integral solver),
//      English web-search queries built from those keywords, days and
//      card preference mentioned in the text.
//   2. The 37-tool verified library is scored by keyword<->tag
//      overlap (convex/toolTags.ts) so specific tools rank first.
//   3. ASI:One's hosted web search (web_search_options, official:
//      docs.asi1.ai/documentation/build-with-asi-one/web-search)
//      searches the live web for real products with a free trial or
//      free tier matching the specific need, and returns structured
//      picks with official URLs and sources.
//   4. Each pick's source page is fetched and checked for the claimed
//      trial length / no-card wording. Terms that cannot be confirmed
//      stay "unknown" / unverified — never invented.
//   5. Client merges web picks with library results, on-topic first.
//
// Needs ASI_ONE_API_KEY in the Convex deployment env (same key as
// classify.ts). Any failure returns ok:false and the client keeps the
// previous category flow. Results are cached 24h in searchCache.

const CATEGORIES = [
  "video-editing",
  "writing",
  "design",
  "development",
  "learning",
] as const;
type Category = (typeof CATEGORIES)[number];

const flagValidator = v.union(
  v.literal("yes"),
  v.literal("no"),
  v.literal("unknown")
);

const webPickValidator = v.object({
  name: v.string(),
  whyEn: v.string(),
  whyZh: v.string(),
  // null = no timed trial found (free tier, or unknown).
  trialDays: v.union(v.number(), v.null()),
  freeTier: v.boolean(),
  cardRequired: flagValidator,
  autoRenew: flagValidator,
  priceAfter: v.union(v.string(), v.null()),
  url: v.string(),
  sourceUrl: v.string(),
  // "page-checked": claimed terms found on the fetched source page.
  // "search-only": from web-search results, page check inconclusive.
  termsStatus: v.union(v.literal("page-checked"), v.literal("search-only")),
  relevance: v.number(), // 0-100, AI-rated fit for the specific need
});

const resultValidator = v.object({
  ok: v.boolean(),
  // "" when ok; otherwise why AI search was skipped (client falls
  // back to the verified library with a friendly note).
  reason: v.union(
    v.literal(""),
    v.literal("disabled"),
    v.literal("unavailable")
  ),
  cached: v.boolean(),
  category: v.union(
    v.literal("video-editing"),
    v.literal("writing"),
    v.literal("design"),
    v.literal("development"),
    v.literal("learning"),
    v.null()
  ),
  taskEn: v.string(),
  taskZh: v.string(),
  keywordsEn: v.array(v.string()),
  keywordsZh: v.array(v.string()),
  searchQueries: v.array(v.string()),
  // Library tools scored by keyword/tag overlap, best first.
  libraryScores: v.array(
    v.object({
      name: v.string(),
      score: v.number(),
      matched: v.array(v.string()),
    })
  ),
  webPicks: v.array(webPickValidator),
  checkedAt: v.string(), // YYYY-MM-DD the web terms were checked
  usage: v.object({
    calls: v.number(),
    promptTokens: v.number(),
    completionTokens: v.number(),
  }),
});

type SearchResult = {
  ok: boolean;
  reason: "" | "disabled" | "unavailable";
  cached: boolean;
  category: Category | null;
  taskEn: string;
  taskZh: string;
  keywordsEn: string[];
  keywordsZh: string[];
  searchQueries: string[];
  libraryScores: { name: string; score: number; matched: string[] }[];
  webPicks: {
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
  }[];
  checkedAt: string;
  usage: { calls: number; promptTokens: number; completionTokens: number };
};

const EMPTY: SearchResult = {
  ok: false,
  reason: "unavailable",
  cached: false,
  category: null,
  taskEn: "",
  taskZh: "",
  keywordsEn: [],
  keywordsZh: [],
  searchQueries: [],
  libraryScores: [],
  webPicks: [],
  checkedAt: "",
  usage: { calls: 0, promptTokens: 0, completionTokens: 0 },
};

interface AsiReply {
  content: string;
  promptTokens: number;
  completionTokens: number;
}

async function asiChat(
  apiKey: string,
  system: string,
  user: string,
  opts: { webSearch?: boolean; maxTokens: number; timeoutMs: number }
): Promise<AsiReply | null> {
  try {
    const res = await fetch("https://api.asi1.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "asi1-mini",
        temperature: 0.2,
        max_tokens: opts.maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...(opts.webSearch
          ? { web_search_options: { search_context_size: "high" } }
          : {}),
      }),
      signal: AbortSignal.timeout(opts.timeoutMs),
    });
    if (!res.ok) {
      console.error(`searchTrials: ASI:One ${res.status}`);
      return null;
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const content = data.choices?.[0]?.message?.content ?? "";
    if (!content) return null;
    return {
      content,
      promptTokens: data.usage?.prompt_tokens ?? 0,
      completionTokens: data.usage?.completion_tokens ?? 0,
    };
  } catch (err) {
    console.error("searchTrials: ASI:One call failed", err);
    return null;
  }
}

function parseJsonLoose(text: string): Record<string, unknown> | null {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function strArray(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    .map((x) => x.trim().slice(0, 80))
    .slice(0, max);
}

function flag(value: unknown): "yes" | "no" | "unknown" {
  return value === "yes" || value === "no" ? value : "unknown";
}

function httpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

// Score library tools against extracted keywords. Exact tag match
// beats substring; use-case text is a weaker signal.
function scoreLibrary(keywords: string[]) {
  const lowered = keywords.map((k) => k.toLowerCase()).filter(Boolean);
  const scored = TOOL_SEED.map((tool) => {
    const tags = (TOOL_TAGS[tool.name] ?? []).map((t) => t.toLowerCase());
    const haystack =
      `${tool.name} ${tool.useCaseEn} ${tool.useCase}`.toLowerCase();
    let score = 0;
    const matched: string[] = [];
    for (const kw of lowered) {
      if (tags.includes(kw)) {
        score += 10;
        matched.push(kw);
      } else if (tags.some((t) => t.includes(kw) || kw.includes(t))) {
        score += 6;
        matched.push(kw);
      } else if (kw.length >= 3 && haystack.includes(kw)) {
        score += 3;
        matched.push(kw);
      } else {
        // Phrase keywords ("video editor no credit card"): word-level
        // overlap with tags still signals fit.
        const stop = new Set(["free", "best", "app", "software", "tool", "tools", "no", "the", "for", "with"]);
        const words = kw.split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !stop.has(w));
        const tagWords = new Set(tags.flatMap((t) => t.split(/[^a-z0-9]+/)));
        const shared = words.filter((w) => tagWords.has(w));
        if (shared.length > 0) {
          score += shared.length * 4;
          matched.push(...shared);
        }
      }
    }
    return { name: tool.name, score, matched: [...new Set(matched)] };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored;
}

// Fetch a pick's source page and look for the claimed terms. Only a
// positive find upgrades termsStatus; anything else stays search-only.
async function checkTermsPage(pick: SearchResult["webPicks"][number]) {
  try {
    const res = await fetch(pick.sourceUrl, {
      headers: { "User-Agent": "Mozilla/5.0 TrialCover term check" },
      signal: AbortSignal.timeout(8000),
      redirect: "follow",
    });
    if (!res.ok) return;
    const html = (await res.text()).slice(0, 400_000).toLowerCase();
    const text = html.replace(/<[^>]+>/g, " ");
    const checks: boolean[] = [];
    if (pick.trialDays !== null) {
      const patterns = [
        `${pick.trialDays}-day`,
        `${pick.trialDays} day`,
        `${pick.trialDays}-days`,
        `${pick.trialDays} days`,
      ];
      checks.push(patterns.some((p) => text.includes(p)) && text.includes("trial"));
    }
    if (pick.freeTier) {
      checks.push(
        text.includes("free plan") ||
          text.includes("free tier") ||
          text.includes("free forever")
      );
    }
    if (pick.cardRequired === "no") {
      checks.push(
        text.includes("no credit card") || text.includes("no card required")
      );
    } else if (pick.cardRequired === "yes") {
      checks.push(
        text.includes("credit card required") || text.includes("card required")
      );
    }
    if (pick.autoRenew === "yes") {
      checks.push(
        text.includes("auto-renew") ||
          text.includes("automatically renew") ||
          text.includes("renews automatically")
      );
    } else if (pick.autoRenew === "no") {
      checks.push(
        text.includes("no auto-renew") ||
          text.includes("does not auto-renew") ||
          text.includes("will not auto-renew")
      );
    }
    const confirmed = checks.length > 0 && checks.every(Boolean);
    if (confirmed) pick.termsStatus = "page-checked";
  } catch {
    // Page unreachable / JS-only: stays search-only, shown as such.
  }
}

// Lightweight demand logging: aggregate by query term only.
// No IP, no UA, no personal data.
export const logTerm = internalMutation({
  args: {
    text: v.string(),
    keywords: v.array(v.string()),
    products: v.array(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const term = args.text.trim().toLowerCase().slice(0, 200);
    if (!term) return null;
    const now = Date.now();
    const row = await ctx.db
      .query("searchTerms")
      .withIndex("by_term", (q) => q.eq("term", term))
      .unique();
    if (row) {
      await ctx.db.patch(row._id, {
        count: row.count + 1,
        lastSeen: now,
        keywords: args.keywords.length ? args.keywords : row.keywords,
        products: args.products.length ? args.products : row.products,
      });
    } else {
      await ctx.db.insert("searchTerms", {
        term,
        count: 1,
        lastSeen: now,
        keywords: args.keywords,
        products: args.products,
      });
    }
    return null;
  },
});

// Daily cleanup: expired cache, query terms idle 180+ days.
export const cleanupSearchData = internalMutation({
  args: {},
  returns: v.object({ deleted: v.number() }),
  handler: async (ctx) => {
    const now = Date.now();
    let deleted = 0;
    const termRows = await ctx.db.query("searchTerms").take(500);
    for (const row of termRows) {
      if (now - row.lastSeen > 180 * 24 * 3600000) {
        await ctx.db.delete(row._id);
        deleted += 1;
      }
    }
    const cacheRows = await ctx.db.query("searchCache").take(500);
    for (const row of cacheRows) {
      if (now - row.createdAt > 24 * 3600000) {
        await ctx.db.delete(row._id);
        deleted += 1;
      }
    }
    return { deleted };
  },
});

export const getCache = internalQuery({
  args: { key: v.string() },
  returns: v.union(v.string(), v.null()),
  handler: async (ctx, { key }) => {
    const row = await ctx.db
      .query("searchCache")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (!row || Date.now() - row.createdAt > 24 * 60 * 60 * 1000) return null;
    return row.payload;
  },
});

export const putCache = internalMutation({
  args: { key: v.string(), payload: v.string() },
  returns: v.null(),
  handler: async (ctx, { key, payload }) => {
    const existing = await ctx.db
      .query("searchCache")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { payload, createdAt: Date.now() });
    } else {
      await ctx.db.insert("searchCache", {
        key,
        payload,
        createdAt: Date.now(),
      });
    }
    return null;
  },
});

// Internal only: reachable solely through the HTTP route in
// convex/http.ts, which supplies the caller's hashed IP. There is
// deliberately no public action, so crawlers cannot bypass the
// rate limits by calling Convex functions directly.
export const searchTrials = internalAction({
  args: {
    text: v.string(),
    neededDays: v.number(),
    noCardOnly: v.boolean(),
    ipHash: v.string(),
  },
  returns: resultValidator,
  handler: async (ctx, args): Promise<SearchResult> => {
    const text = args.text.trim().slice(0, 500);
    if (!text) return EMPTY;
    const neededDays = Math.max(0, Math.min(365, Math.round(args.neededDays)));
    const cacheKey = `v6|${text.toLowerCase()}|${neededDays}|${args.noCardOnly ? 1 : 0}`;

    // One-key kill switch: SEARCH_AI_ENABLED=false in Convex env
    // stops all paid API calls; search falls back to static library.
    if (process.env.SEARCH_AI_ENABLED === "false") {
      return { ...EMPTY, reason: "disabled" as const };
    }
    try {
      const cachedPayload = await ctx.runQuery(internal.search.getCache, {
        key: cacheKey,
      });
      if (cachedPayload) {
        const parsed = JSON.parse(cachedPayload) as SearchResult;
        return { ...parsed, cached: true, usage: EMPTY.usage };
      }
    } catch {
      // Cache table not deployed yet: search live.
    }

    const apiKey = process.env.ASI_ONE_API_KEY;
    if (!apiKey) {
      console.log("searchTrials: ASI_ONE_API_KEY not set");
      return EMPTY;
    }
    const usage = { calls: 0, promptTokens: 0, completionTokens: 0 };
    const track = (reply: AsiReply | null) => {
      if (reply) {
        usage.calls += 1;
        usage.promptTokens += reply.promptTokens;
        usage.completionTokens += reply.completionTokens;
      }
      return reply;
    };

    // 1) Parse intent + extract bilingual keywords + search queries.
    const parseReply = track(
      await asiChat(
        apiKey,
        "You parse a user's software need for a free-trial finder. " +
          "The user may write Chinese or English. Think about the SPECIFIC task/subject " +
          "(e.g. 微积分 = calculus problem solving, not generic 'learning'). " +
          "Reply with ONLY a JSON object: " +
          '{"category":"video-editing|writing|design|development|learning|none",' +
          '"taskEn":"specific task in English","taskZh":"具体任务中文",' +
          '"keywordsEn":["3-6 specific English keywords, e.g. calculus, integral solver"],' +
          '"keywordsZh":["3-6 个中文关键词，如 微积分, 求积分"],' +
          '"searchQueries":["2-3 English web search queries to find products with a free trial or free tier for this specific need, e.g. \'calculus solver app free trial\', \'best calculus learning app free plan no credit card\'"]}',
        text,
        { maxTokens: 500, timeoutMs: 20000 }
      )
    );
    const parsed = parseReply ? parseJsonLoose(parseReply.content) : null;
    const category =
      parsed && (CATEGORIES as readonly string[]).includes(String(parsed.category))
        ? (String(parsed.category) as Category)
        : null;
    const keywordsEn = parsed ? strArray(parsed.keywordsEn, 6) : [];
    const keywordsZh = parsed ? strArray(parsed.keywordsZh, 6) : [];
    const searchQueries = parsed ? strArray(parsed.searchQueries, 3) : [];
    if (searchQueries.length === 0) {
      searchQueries.push(`${text} free trial`, `${text} free plan no credit card`);
    }
    const taskEn = parsed && typeof parsed.taskEn === "string" ? parsed.taskEn.slice(0, 200) : text;
    const taskZh = parsed && typeof parsed.taskZh === "string" ? parsed.taskZh.slice(0, 200) : text;

    // 2) Library scoring by keyword<->tag overlap.
    const scoredAll = scoreLibrary([...keywordsEn, ...keywordsZh, text]);
    const categoryNames = new Set(
      TOOL_SEED.filter(
        (tool) =>
          category === null ||
          (tool.categories as readonly string[]).includes(category)
      ).map((tool) => tool.name)
    );
    const libraryScores = scoredAll.filter((entry) =>
      categoryNames.has(entry.name)
    );

    // 3) Live web search for specific products with free trial / free tier.
    const libraryNames = TOOL_SEED.map((t) => t.name).join(", ");
    const webReply = track(
      await asiChat(
        apiKey,
        "You are TrialCover's research agent. Use web search to find REAL products " +
          "that specifically fit the user's need and offer a free trial or a permanent free tier. " +
          "Search the official pricing pages. Rules: " +
          "(a) Specific beats generic — for calculus, return calculus tools, not generic study apps. " +
          "(b) Never invent trial length, card requirement, auto-renewal or price: if the search " +
          "results do not state it, use null / \"unknown\". " +
          "(c) url and sourceUrl must be official product/pricing pages from search results. " +
          "(d) Exclude these already-listed library tools and name variants of them: " + libraryNames + ". " +
          "(e) Do not mix a permanent free tier with a timed trial: if freeTier is true, set trialDays null unless a separate timed premium trial is explicitly stated; never derive a cancel-by date from a free tier. " +
          "Reply with ONLY a JSON object: " +
          '{"picks":[{"name":"Product","whyEn":"why it fits this specific need, 1 sentence",' +
          '"whyZh":"为什么对口，一句话","trialDays":14,"freeTier":false,' +
          '"cardRequired":"yes|no|unknown","autoRenew":"yes|no|unknown",' +
          '"priceAfter":"$10/mo or null","url":"https://official",' +
          '"sourceUrl":"https://official/pricing","relevance":90}]} ' +
          "trialDays null if no timed trial. Return 4-6 picks, best fit first.",
        `User need (original): ${text}\nSpecific task: ${taskEn}\n` +
          `Keywords: ${[...keywordsEn, ...keywordsZh].join(", ")}\n` +
          `Search queries to run: ${searchQueries.join(" | ")}\n` +
          `They need cover for ${neededDays} days.` +
          (args.noCardOnly
            ? " They strongly prefer no credit card required — prefer such products and state card requirement honestly."
            : ""),
        { webSearch: true, maxTokens: 2000, timeoutMs: 90000 }
      )
    );
    const webParsed = webReply ? parseJsonLoose(webReply.content) : null;
    const rawPicks =
      webParsed && Array.isArray(webParsed.picks) ? webParsed.picks : [];
    // Normalize so "Veed.io" dedupes against library "VEED": strip a trailing
    // domain suffix and all non-alphanumerics before comparing.
    const normName = (s: string) =>
      s
        .toLowerCase()
        .replace(/\.(io|com|ai|co|app|dev|net|org|so|me)\b/g, "")
        .replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
    const hostRoot = (u: string) => {
      try {
        const parts = new URL(u).hostname.replace(/^www\./, "").split(".");
        return parts.length > 1 ? parts[parts.length - 2] : parts[0];
      } catch {
        return "";
      }
    };
    const libraryNormNames = TOOL_SEED.map((t) => normName(t.name)).filter(Boolean);
    const genericNameTokens = new Set([
      "adobe", "pro", "write", "learning", "academy", "express", "new",
    ]);
    const libraryTokens = new Set(
      TOOL_SEED.flatMap((t) =>
        t.name
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 5 && !genericNameTokens.has(w))
      )
    );
    const libraryHosts = new Set(
      TOOL_SEED.map((t) => hostRoot(t.signupUrl)).filter(Boolean)
    );
    const seen = new Set<string>();
    const webPicks: SearchResult["webPicks"] = [];
    for (const raw of rawPicks as Record<string, unknown>[]) {
      const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 80) : "";
      const url = httpUrl(raw.url);
      const sourceUrl = httpUrl(raw.sourceUrl) ?? url;
      if (!name || !url || !sourceUrl) continue;
      const norm = normName(name);
      const webTokens = name
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 5 && !genericNameTokens.has(w));
      if (
        !norm ||
        seen.has(norm) ||
        libraryHosts.has(hostRoot(url)) ||
        libraryTokens.has(norm) ||
        webTokens.some((token) => libraryTokens.has(token)) ||
        libraryNormNames.some(
          (lib) =>
            norm === lib ||
            norm.startsWith(lib) ||
            (norm.length >= 5 && lib.endsWith(norm))
        )
      )
        continue;
      seen.add(norm);
      const trialDays =
        typeof raw.trialDays === "number" &&
        raw.trialDays > 0 &&
        raw.trialDays <= 365
          ? Math.round(raw.trialDays)
          : null;
      webPicks.push({
        name,
        whyEn: typeof raw.whyEn === "string" ? raw.whyEn.slice(0, 300) : "",
        whyZh: typeof raw.whyZh === "string" ? raw.whyZh.slice(0, 300) : "",
        trialDays,
        freeTier: raw.freeTier === true,
        cardRequired: flag(raw.cardRequired),
        autoRenew: flag(raw.autoRenew),
        priceAfter:
          typeof raw.priceAfter === "string" &&
          raw.priceAfter.trim() &&
          raw.priceAfter.trim().toLowerCase() !== "null"
            ? raw.priceAfter.trim().replace(/\s+or null$/i, "").slice(0, 80)
            : null,
        url,
        sourceUrl,
        termsStatus: "search-only",
        relevance:
          typeof raw.relevance === "number"
            ? Math.max(0, Math.min(100, Math.round(raw.relevance)))
            : 50,
      });
      if (webPicks.length >= 6) break;
    }

    // 4) Fetch source pages to confirm claimed terms where possible.
    await Promise.all(webPicks.map((pick) => checkTermsPage(pick)));
    webPicks.sort((a, b) => b.relevance - a.relevance);

    const result: SearchResult = {
      ok: parseReply !== null || webReply !== null,
      reason: parseReply !== null || webReply !== null ? "" : "unavailable",
      cached: false,
      category,
      taskEn,
      taskZh,
      keywordsEn,
      keywordsZh,
      searchQueries,
      libraryScores,
      webPicks,
      checkedAt: new Date().toISOString().slice(0, 10),
      usage,
    };
    if (result.ok) {
      try {
        await ctx.runMutation(internal.search.putCache, {
          key: cacheKey,
          payload: JSON.stringify(result),
        });
      } catch {
        // Cache write is best-effort.
      }
    }
    return result;
  },
});
