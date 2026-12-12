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

  // Renewal reminders captured from the UI. Stored only for now —
  // email sending is not wired up yet, and the UI copy says so.
  reminders: defineTable({
    email: v.string(),
    toolName: v.string(),
    trialStartDate: v.string(), // YYYY-MM-DD
    renewalDate: v.string(), // YYYY-MM-DD, trialStartDate + trialDays
    createdAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_renewalDate", ["renewalDate"]),

  // Lightweight first-party usage counting (no third-party analytics,
  // no personal data): one row per visit / search / reminder saved.
  // Read totals with the internal `events:counts` query.
  events: defineTable({
    type: v.union(
      v.literal("visit"),
      v.literal("search"),
      v.literal("reminder")
    ),
    createdAt: v.number(),
  }).index("by_type", ["type"]),
});
