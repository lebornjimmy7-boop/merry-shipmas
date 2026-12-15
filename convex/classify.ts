import { action } from "./_generated/server";
import { v } from "convex/values";

// Direction understanding via ASI:One (Fetch.ai) chat completions,
// OpenAI-compatible: POST https://api.asi1.ai/v1/chat/completions.
// Needs ASI_ONE_API_KEY in the Convex deployment env
// (`npx convex env set ASI_ONE_API_KEY sk_...`, key from
// asi1.ai/developer). Without a key — or on timeout, HTTP error, or
// an unparseable reply — this returns null and the client falls back
// to its keyword classifier. It never throws to the client.

const CATEGORIES = [
  "video-editing",
  "writing",
  "design",
  "development",
  "learning",
] as const;

type Category = (typeof CATEGORIES)[number];

const SYSTEM_PROMPT =
  "You classify what kind of software a user needs for a task. " +
  "Reply with exactly one of these words and nothing else: " +
  "video-editing, writing, design, development, learning, none. " +
  "video-editing = cutting/editing video, subtitles, vlogs. " +
  "writing = essays, papers, grammar, paraphrasing, translation. " +
  "design = posters, logos, images, slides, UI. " +
  "development = coding, building apps or websites, deployment. " +
  "learning = studying, courses, exam prep, languages. " +
  "Use none only if the task fits none of them. " +
  "The user may write in English or Chinese.";

export const classifyDirection = action({
  args: { text: v.string() },
  returns: v.union(
    v.literal("video-editing"),
    v.literal("writing"),
    v.literal("design"),
    v.literal("development"),
    v.literal("learning"),
    v.null()
  ),
  handler: async (_ctx, { text }): Promise<Category | null> => {
    const trimmed = text.trim().slice(0, 500);
    if (!trimmed) return null;
    const apiKey = process.env.ASI_ONE_API_KEY;
    if (!apiKey) {
      console.log("classifyDirection: ASI_ONE_API_KEY not set; client uses keyword fallback");
      return null;
    }
    try {
      const res = await fetch("https://api.asi1.ai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "asi1-mini",
          temperature: 0,
          max_tokens: 10,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: trimmed },
          ],
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) {
        console.error(`classifyDirection: ASI:One ${res.status}`);
        return null;
      }
      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const reply = (data.choices?.[0]?.message?.content ?? "")
        .trim()
        .toLowerCase();
      return (CATEGORIES as readonly string[]).includes(reply)
        ? (reply as Category)
        : null;
    } catch (err) {
      console.error("classifyDirection: ASI:One call failed", err);
      return null;
    }
  },
});
