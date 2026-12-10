import { query } from "./_generated/server";
import { v } from "convex/values";
import { paginationOptsValidator } from "convex/server";

// Placeholder read path for the example `memes` table.
// Returns newest first, paginated. Storage URLs are never stored in
// the table; resolve them with ctx.storage.getUrl(imageId) when needed.
export const list = query({
  args: { paginationOpts: paginationOptsValidator },
  returns: v.object({
    page: v.array(
      v.object({
        _id: v.id("memes"),
        _creationTime: v.number(),
        prompt: v.string(),
        imageId: v.optional(v.id("_storage")),
        createdAt: v.number(),
      })
    ),
    isDone: v.boolean(),
    continueCursor: v.string(),
  }),
  handler: async (ctx, args) => {
    return await ctx.db
      .query("memes")
      .withIndex("by_createdAt")
      .order("desc")
      .paginate(args.paginationOpts);
  },
});
