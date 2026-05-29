// Step 2: Taste-profile builder.
// Aggregates the library into signals the recommender reasons over:
// author affinity, genre weights, and the series you collect.

export function buildProfile(library) {
  const books = library.books;
  const total = books.length || 1;

  const authorCounts = {};
  const genreCounts = {};
  const seriesCounts = {}; // series name -> { author, genres, owned: Set<number|null>, count }
  let finished = 0;

  for (const b of books) {
    authorCounts[b.author] = (authorCounts[b.author] || 0) + 1;
    for (const g of b.genres || []) genreCounts[g] = (genreCounts[g] || 0) + 1;
    if (b.status === "finished") finished++;
    if (b.series) {
      const s = (seriesCounts[b.series] ||= { author: b.author, genres: new Set(), owned: new Set(), count: 0 });
      s.count++;
      s.owned.add(b.seriesNumber);
      for (const g of b.genres || []) s.genres.add(g);
    }
  }

  // Normalized genre weights in [0,1], where the most-read genre = 1.
  const maxGenre = Math.max(1, ...Object.values(genreCounts));
  const genreWeights = {};
  for (const [g, c] of Object.entries(genreCounts)) genreWeights[g] = c / maxGenre;

  const topAuthors = Object.entries(authorCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([author, count]) => ({ author, count }));

  const topGenres = Object.entries(genreCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([genre, count]) => ({ genre, count, weight: genreWeights[genre] }));

  return {
    total: books.length,
    finishedRate: finished / total,
    authorCounts,
    genreCounts,
    genreWeights,
    seriesCounts,
    topAuthors,
    topGenres,
  };
}
