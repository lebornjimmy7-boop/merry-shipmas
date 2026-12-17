import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { categoryValidator, toolFields } from "./validators";

export default defineSchema({
  // Verified tool library, seeded from tool-library-seed.json via the
  // internal `tools:seedTools` mutation. trialDays 0 means no trial
  // (usually a permanent free tier).
  tools: defineTable(toolFields).index("by_name", ["name"]),

  // Join table for category membership: Convex indexes cannot cover
  // array elements, so each (tool, category) pair gets its own row,
  // kept in sync by the seed mutation in the same transaction.
  toolCategories: defineTable({
    toolId: v.id("tools"),
    category: categoryValidator,
  })
    .index("by_category", ["category"])
    .index("by_tool", ["toolId"]),

  // Renewal reminders captured from the UI. A daily cron
  // (convex/crons.ts) emails users the day before renewalDate via
  // Resend (convex/email.ts); sentAt marks delivery to prevent dupes.
  reminders: defineTable({
    email: v.string(),
    toolName: v.string(),
    trialStartDate: v.string(), // YYYY-MM-DD
    renewalDate: v.string(), // YYYY-MM-DD, trialStartDate + trialDays
    signupUrl: v.optional(v.string()),
    sentAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_renewalDate", ["renewalDate"]),

  // Lightweight first-party usage counting (no third-party analytics,
  // no personal data): one row per visit / search / reminder saved.
  // Read totals with the internal `events:counts` query.
  // 24h cache for AI web searches (convex/search.ts), keyed by
  // normalized need + needed days + no-card flag. Payload is the
  // JSON SearchResult; saves repeat ASI:One calls.
  searchCache: defineTable({
    key: v.string(),
    payload: v.string(),
    createdAt: v.number(),
  }).index("by_key", ["key"]),

  // Lightweight demand dataset: one row per distinct query term,
  // counted, with extracted keywords + result products. No IP or
  // personal data stored.
  searchTerms: defineTable({
    term: v.string(),
    count: v.number(),
    lastSeen: v.number(),
    keywords: v.array(v.string()),
    products: v.array(v.string()),
  }).index("by_term", ["term"]),

  events: defineTable({
    type: v.union(
      v.literal("visit"),
      v.literal("search"),
      v.literal("reminder")
    ),
    createdAt: v.number(),
  }).index("by_type", ["type"]),
});
