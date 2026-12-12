import { v } from "convex/values";

export const categoryValidator = v.union(
  v.literal("video-editing"),
  v.literal("writing"),
  v.literal("design"),
  v.literal("development"),
  v.literal("learning")
);

export const flagValidator = v.union(
  v.literal("yes"),
  v.literal("no"),
  v.literal("unknown"),
  v.literal("n/a")
);

// Fields stored on every tool document. The Chinese fields come verbatim
// from tool-library-seed.json; the *En fields are faithful translations
// for the English UI. Unknown values stay "unknown" — never hidden.
export const toolFields = {
  name: v.string(),
  categories: v.array(categoryValidator),
  useCase: v.string(),
  useCaseEn: v.string(),
  trialDays: v.number(),
  trialIncludes: v.string(),
  trialIncludesEn: v.string(),
  cardRequired: flagValidator,
  autoRenew: flagValidator,
  priceAfterUSD: v.string(),
  priceAfterRMB: v.string(),
  priceAfterRMBApprox: v.union(v.number(), v.null()),
  studentPlan: v.string(),
  studentPlanEn: v.string(),
  signupUrl: v.string(),
  notes: v.string(),
  notesEn: v.string(),
  source: v.string(),
  verifiedAt: v.string(),
};

export const toolValidator = v.object({
  _id: v.id("tools"),
  _creationTime: v.number(),
  ...toolFields,
});
