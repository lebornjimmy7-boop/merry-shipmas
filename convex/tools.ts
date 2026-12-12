import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";
import { categoryValidator, toolValidator } from "./validators";
import { SEED_VERIFIED_AT, TOOL_SEED } from "./toolSeedData";

// List tools, optionally restricted to one category via the join table.
// The library is small (37 tools at seed time), so bounded takes are fine.
export const listByCategory = query({
  args: { category: v.union(categoryValidator, v.null()) },
  returns: v.array(toolValidator),
  handler: async (ctx, args) => {
    if (args.category === null) {
      return await ctx.db.query("tools").take(200);
    }
    const links = await ctx.db
      .query("toolCategories")
      .withIndex("by_category", (q) => q.eq("category", args.category!))
      .take(200);
    const tools = await Promise.all(
      links.map((link) => ctx.db.get(link.toolId))
    );
    return tools.filter((tool) => tool !== null);
  },
});

// Idempotent seed: upserts every tool in TOOL_SEED by name and rebuilds
// its category links. Safe to re-run after updating the seed data.
// Run with: npx convex run tools:seedTools
export const seedTools = internalMutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
    updated: v.number(),
    total: v.number(),
  }),
  handler: async (ctx) => {
    let inserted = 0;
    let updated = 0;
    for (const seed of TOOL_SEED) {
      const doc = {
        ...seed,
        categories: [...seed.categories],
        verifiedAt: SEED_VERIFIED_AT,
      };
      const existing = await ctx.db
        .query("tools")
        .withIndex("by_name", (q) => q.eq("name", seed.name))
        .unique();
      let toolId;
      if (existing === null) {
        toolId = await ctx.db.insert("tools", doc);
        inserted += 1;
      } else {
        toolId = existing._id;
        await ctx.db.patch(toolId, doc);
        updated += 1;
      }
      const oldLinks = await ctx.db
        .query("toolCategories")
        .withIndex("by_tool", (q) => q.eq("toolId", toolId))
        .take(20);
      for (const link of oldLinks) {
        await ctx.db.delete(link._id);
      }
      for (const category of seed.categories) {
        await ctx.db.insert("toolCategories", { toolId, category });
      }
    }
    return { inserted, updated, total: TOOL_SEED.length };
  },
});
