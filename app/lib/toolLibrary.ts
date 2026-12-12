import { SEED_VERIFIED_AT, TOOL_SEED } from "../../convex/toolSeedData";
import type { Category, Tool } from "./recommend";

// Bundled copy of the verified tool library, used when the Convex
// deployment cannot serve tools:listByCategory yet (functions not
// deployed, library not seeded, or unreachable). It imports the exact
// same data module the Convex seed mutation loads —
// convex/toolSeedData.ts, generated from tool-library-seed.json — so
// there is one source of truth and the bundled data cannot silently
// fork from the database seed. To update the library: re-verify terms,
// regenerate convex/toolSeedData.ts from tool-library-seed.json, then
// re-run `npx convex run tools:seedTools`. The bundled fallback picks
// the new data up on the next frontend deploy automatically.

export { SEED_VERIFIED_AT };

export function bundledTools(category: Category | null): Tool[] {
  return TOOL_SEED.filter(
    (seed) =>
      category === null ||
      (seed.categories as readonly string[]).includes(category)
  ).map((seed) => ({
    ...seed,
    categories: [...seed.categories],
    verifiedAt: SEED_VERIFIED_AT,
    // Synthetic identity: bundled rows have no Convex document behind
    // them. The name keeps React keys stable and unique.
    _id: `bundled:${seed.name}` as Tool["_id"],
    _creationTime: 0,
  }));
}
