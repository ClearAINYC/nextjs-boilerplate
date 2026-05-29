// Step 3: Candidate generation. Three lanes, dedup against what you own.
//   gap     - missing volumes of a series you already own >=1 book from
//   author  - notable works by authors you read (from catalog.authorWorks)
//   related - new authors that fit a genre you read (from catalog.related)
import { titleKey } from "./db.mjs";

export function generateCandidates(library, catalog, profile, { maxPerSeries = 3 } = {}) {
  const owned = new Set(library.books.map((b) => titleKey(b.title)));
  const candidates = [];
  const seen = new Set();

  const push = (c) => {
    const k = titleKey(c.title);
    if (owned.has(k) || seen.has(k)) return;
    seen.add(k);
    candidates.push(c);
  };

  // --- Lane 1: series gap-fill ---
  for (const s of catalog.series) {
    const ownedVols = library.books.filter(
      (b) => b.series === s.name || b.author === s.author && (b.series === s.name)
    );
    const ownedCount = ownedVols.length;
    if (ownedCount === 0) continue; // only fill series you've started
    // Surface the NEXT few unread volumes (lowest series number first), not all
    // of them — "download the next 3 in each series you collect".
    const missing = s.volumes
      .filter(([, title]) => !owned.has(titleKey(title)))
      .sort((a, b) => a[0] - b[0])
      .slice(0, maxPerSeries);
    for (const [n, title] of missing) {
      push({
        title,
        author: s.author,
        series: s.name,
        seriesNumber: n,
        genres: s.genres,
        lane: "gap",
        ownedInSeries: ownedCount,
        reason: `You own ${ownedCount} book${ownedCount > 1 ? "s" : ""} in ${s.name} but not this volume.`,
      });
    }
  }

  // --- Lane 2: same-author notable works ---
  for (const [author, works] of Object.entries(catalog.authorWorks || {})) {
    const authorCount = profile.authorCounts[author] || 0;
    if (authorCount === 0) continue; // only authors you actually read
    for (const w of works) {
      push({
        title: w.title,
        author,
        series: w.series || null,
        seriesNumber: null,
        genres: w.genres || [],
        lane: "author",
        authorCount,
        reason: w.reason || `By ${author}, an author you read (${authorCount} in library).`,
      });
    }
  }

  // --- Lane 3: lookalike / new authors by genre ---
  for (const r of catalog.related || []) {
    const fits = (r.genres || []).some((g) => (profile.genreWeights[g] || 0) > 0);
    if (!fits) continue;
    push({
      title: r.title,
      author: r.author,
      series: r.series || null,
      seriesNumber: null,
      genres: r.genres || [],
      lane: "related",
      reason: r.reason || `Fits your taste in ${(r.genres || []).join(", ")}.`,
    });
  }

  return candidates;
}
