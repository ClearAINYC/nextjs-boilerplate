// Step 4: Scoring & ranking.
// Each candidate gets a score from three signals:
//   lane base   - gap-fill > same-author > lookalike (you're likeliest to want
//                 the next book in a series you're already collecting)
//   affinity    - how many books you own in that series / by that author
//   genre fit   - normalized weight of the candidate's genres in your profile
const LANE_BASE = { gap: 100, author: 60, related: 32 };

export function scoreCandidate(c, profile, genreBoosts = {}) {
  let score = LANE_BASE[c.lane] ?? 0;

  if (c.lane === "gap") score += 12 * (c.ownedInSeries || 0);
  if (c.lane === "author") score += 4 * (c.authorCount || 0);

  // Genre fit: best-matching genre weight (0..1) scaled to 0..25.
  const genreFit = Math.max(0, ...(c.genres || []).map((g) => profile.genreWeights[g] || 0));
  score += 25 * genreFit;

  // Preference boosts: add points for each favored genre the candidate matches.
  let boost = 0;
  for (const g of c.genres || []) boost += genreBoosts[g] || 0;
  score += boost;

  return Math.round(score * 10) / 10;
}

export function rank(candidates, profile, genreBoosts = {}) {
  return candidates
    .map((c) => ({ ...c, score: scoreCandidate(c, profile, genreBoosts) }))
    .sort((a, b) => b.score - a.score || (b.ownedInSeries || 0) - (a.ownedInSeries || 0));
}
