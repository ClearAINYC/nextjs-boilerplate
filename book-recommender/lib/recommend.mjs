// Orchestrator: profile -> candidates -> scored & ranked recommendations.
import { buildProfile } from "./profile.mjs";
import { generateCandidates } from "./candidates.mjs";
import { rank } from "./score.mjs";

export function recommend(library, catalog, { limit = 20 } = {}) {
  const profile = buildProfile(library);
  const candidates = generateCandidates(library, catalog, profile);
  const ranked = rank(candidates, profile);
  return { profile, recommendations: ranked.slice(0, limit), totalCandidates: ranked.length };
}

// Group ranked recs into human-friendly tiers by lane.
export function tiers(recs) {
  return {
    "Finish series you own (gap-fill)": recs.filter((r) => r.lane === "gap"),
    "More from authors you read": recs.filter((r) => r.lane === "author"),
    "New authors that fit your taste": recs.filter((r) => r.lane === "related"),
  };
}
