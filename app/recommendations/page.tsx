import { readFileSync } from "node:fs";
import { join } from "node:path";
// Engine lives outside the app dir as plain Node ESM (single source of truth,
// also used by the CLI). We read the JSON here and pass it to the pure engine
// functions so nothing depends on bundler file tracing.
import { recommend, tiers } from "../../book-recommender/lib/recommend.mjs";

export const dynamic = "force-dynamic";

type Rec = {
  title: string;
  author: string;
  series: string | null;
  seriesNumber: number | null;
  genres: string[];
  lane: "gap" | "author" | "related";
  reason: string;
  score: number;
};

const DATA = join(process.cwd(), "book-recommender", "data");
const read = (f: string) => JSON.parse(readFileSync(join(DATA, f), "utf8"));

const LANE_STYLE: Record<string, string> = {
  gap: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  author: "bg-sky-500/15 text-sky-300 ring-sky-500/30",
  related: "bg-violet-500/15 text-violet-300 ring-violet-500/30",
};

export default async function RecommendationsPage() {
  const library = read("library.json");
  const catalog = read("catalog.json");
  const preferences = read("preferences.json");

  const { profile, recommendations, totalCandidates, filtered } = recommend(
    library,
    catalog,
    preferences,
    { limit: 60 }
  ) as {
    profile: { total: number; topGenres: { genre: string; weight: number }[] };
    recommendations: Rec[];
    totalCandidates: number;
    filtered: { female: number };
  };

  const grouped = tiers(recommendations) as Record<string, Rec[]>;
  const boosts = Object.keys(preferences.genreBoosts || {});

  return (
    <main className="min-h-screen w-full bg-zinc-950 text-zinc-100">
     <div className="mx-auto max-w-4xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight">Your next listen</h1>
        <p className="mt-2 text-sm text-zinc-400">
          {recommendations.length} recommendations from {totalCandidates} candidates,
          built from your library of {profile.total} books.
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {profile.topGenres.slice(0, 6).map((g) => (
            <span
              key={g.genre}
              className="rounded-full bg-zinc-800 px-3 py-1 text-zinc-300 ring-1 ring-zinc-700"
            >
              {g.genre} · {g.weight.toFixed(2)}
            </span>
          ))}
        </div>

        <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 text-xs text-zinc-400">
          <span className="font-medium text-zinc-300">Active preferences:</span>{" "}
          {preferences.excludeFemaleAuthors
            ? `excluding female authors (${filtered.female} hidden)`
            : "no author exclusions"}
          {boosts.length > 0 && <> · boosting {boosts.join(", ")}</>}
        </div>
      </header>

      {Object.entries(grouped).map(([tier, recs]) =>
        recs.length === 0 ? null : (
          <section key={tier} className="mb-10">
            <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-zinc-500">
              {tier}
            </h2>
            <ul className="space-y-3">
              {recs.map((r) => (
                <li
                  key={`${r.author}-${r.title}`}
                  className="flex items-start gap-4 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
                >
                  <span
                    className={`mt-0.5 shrink-0 rounded-md px-2 py-1 text-xs font-medium ring-1 ${
                      LANE_STYLE[r.lane] ?? ""
                    }`}
                    title={`score ${r.score}`}
                  >
                    {Math.round(r.score)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-100">
                      {r.title}
                      {r.series && (
                        <span className="ml-2 text-xs font-normal text-zinc-500">
                          {r.series}
                          {r.seriesNumber != null ? ` #${r.seriesNumber}` : ""}
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-zinc-400">{r.author}</p>
                    <p className="mt-1 text-sm text-zinc-500">{r.reason}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )
      )}

      <footer className="mt-12 border-t border-zinc-800 pt-6 text-xs text-zinc-600">
        Add books with{" "}
        <code className="rounded bg-zinc-800 px-1 py-0.5 text-zinc-400">
          node book-recommender/cli.mjs add --title &quot;…&quot; --author &quot;…&quot;
        </code>{" "}
        then refresh.
      </footer>
     </div>
    </main>
  );
}
