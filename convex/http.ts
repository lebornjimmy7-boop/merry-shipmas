import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";

// Public HTTP entry for AI search. No rate limiting during the
// event (jimmy's call) - the SEARCH_AI_ENABLED env kill switch in
// search.ts is the off button for afterwards.
const http = httpRouter();

async function hashIp(ip: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`trialcover:${ip}`)
  );
  return [...new Uint8Array(digest)]
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

http.route({
  path: "/searchTrials",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Content-Type": "application/json",
    };
    let body: { text?: unknown; neededDays?: unknown; noCardOnly?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return new Response(JSON.stringify({ ok: false, reason: "unavailable" }), {
        status: 400,
        headers: cors,
      });
    }
    const forwarded = request.headers.get("x-forwarded-for") ?? "";
    const ip =
      forwarded.split(",")[0]?.trim() ||
      request.headers.get("cf-connecting-ip") ||
      "unknown";
    const text = typeof body.text === "string" ? body.text.slice(0, 500) : "";
    const neededDays =
      typeof body.neededDays === "number" ? body.neededDays : 14;
    const noCardOnly = body.noCardOnly === true;
    const result = await ctx.runAction(internal.search.searchTrials, {
      text,
      neededDays,
      noCardOnly,
      ipHash: await hashIp(ip),
    });
    // Aggregate the query term for the demand dataset (no IP/UA).
    try {
      await ctx.runMutation(internal.search.logTerm, {
        text,
        keywords: [...result.keywordsEn, ...result.keywordsZh],
        products: [
          ...result.webPicks.map((pick) => pick.name),
          ...result.libraryScores.slice(0, 3).map((entry) => entry.name),
        ],
      });
    } catch {
      // Logging must never break search.
    }
    return new Response(JSON.stringify(result), { headers: cors });
  }),
});

http.route({
  path: "/searchTrials",
  method: "OPTIONS",
  handler: httpAction(async () => {
    return new Response(null, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }),
});

export default http;
