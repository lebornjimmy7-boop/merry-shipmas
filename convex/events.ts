import { internalQuery, mutation } from "./_generated/server";
import { v } from "convex/values";

const eventType = v.union(
  v.literal("visit"),
  v.literal("search"),
  v.literal("reminder")
);

// Record one usage event. Public but tightly validated: only the
// three known types, no payload, no personal data. The frontend
// fires this and forgets; failures are silent there.
export const log = mutation({
  args: { type: eventType },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("events", {
      type: args.type,
      createdAt: Date.now(),
    });
    return null;
  },
});

// Totals per event type, for jimmy only (internal: not callable from
// the public client). Run with: npx convex run events:counts
// Counts are bounded takes per type — plenty at hackathon scale;
// switch to an aggregate/counter if this ever grows large.
export const counts = internalQuery({
  args: {},
  returns: v.object({
    visit: v.number(),
    search: v.number(),
    reminder: v.number(),
  }),
  handler: async (ctx) => {
    const count = async (type: "visit" | "search" | "reminder") => {
      const rows = await ctx.db
        .query("events")
        .withIndex("by_type", (q) => q.eq("type", type))
        .take(100000);
      return rows.length;
    };
    return {
      visit: await count("visit"),
      search: await count("search"),
      reminder: await count("reminder"),
    };
  },
});
