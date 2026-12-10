import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Placeholder example table for the Shipmas base.
// Direction is undecided; replace or extend this table when the
// product direction is chosen.
export default defineSchema({
  memes: defineTable({
    prompt: v.string(),
    imageId: v.optional(v.id("_storage")),
    createdAt: v.number(),
  }).index("by_createdAt", ["createdAt"]),
});
