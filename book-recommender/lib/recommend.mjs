// Orchestrator: profile -> candidates -> preference filter -> scored & ranked.
import { buildProfile } from "./profile.mjs";
import { generateCandidates } from "./candidates.mjs";
import { rank } from "./score.mjs";

export function recommend(library, catalog, preferences = {}, { limit = 20 } = {}) {
  const profile = buildProfile(library);
  let candidates = generateCandidates(library, catalog, profile);

  // Preference filter: drop excluded authors (e.g. female writers if opted out).
  const filtered = { female: 0 };
  if (preferences.excludeFemaleAuthors) {
    const female = new Set((preferences.femaleAuthors || []).map((s) => s.toLowerCase()));
    candidates = candidates.filter((c) => {
      if (female.has(c.author.toLowerCase())) {
        filtered.female++;
        return false;
      }
      return true;
    });
  }

  const ranked = rank(candidates, profile, preferences.genreBoosts || {});
  return {
    profile,
    recommendations: ranked.slice(0, limit),
    totalCandidates: ranked.length,
    filtered,
  };
}

// Group ranked recs into human-friendly tiers by lane.
export function tiers(recs) {
  return {
    "Finish series you own (gap-fill)": recs.filter((r) => r.lane === "gap"),
    "More from authors you read": recs.filter((r) => r.lane === "author"),
    "New authors that fit your taste": recs.filter((r) => r.lane === "related"),
  };
}
