#!/usr/bin/env node
// Builds a single self-contained HTML file of your recommendations.
// No server, no hosting: open book-recommender/recommendations.html in a browser.
// Re-run after adding books: node book-recommender/scripts/build-page.mjs
import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLibrary, loadCatalog, loadPreferences } from "../lib/db.mjs";
import { recommend, tiers } from "../lib/recommend.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, "..", "recommendations.html");

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const lib = loadLibrary();
const catalog = loadCatalog();
const prefs = loadPreferences();
const { profile, recommendations, totalCandidates, filtered } = recommend(lib, catalog, prefs, { limit: 80 });
const grouped = tiers(recommendations);

const LANE = {
  gap: { color: "#34d399", label: "Finish a series you own" },
  author: { color: "#38bdf8", label: "More from authors you read" },
  related: { color: "#a78bfa", label: "New authors that fit your taste" },
};

const chips = profile.topGenres
  .slice(0, 8)
  .map((g) => `<span class="chip">${esc(g.genre)} · ${g.weight.toFixed(2)}</span>`)
  .join("");

const sections = Object.entries(grouped)
  .filter(([, recs]) => recs.length)
  .map(([tier, recs]) => {
    const cards = recs
      .map((r) => {
        const c = LANE[r.lane]?.color || "#888";
        const series = r.series
          ? `<span class="series">${esc(r.series)}${r.seriesNumber != null ? ` #${r.seriesNumber}` : ""}</span>`
          : "";
        return `<li class="card">
          <span class="score" style="--c:${c}">${Math.round(r.score)}</span>
          <div class="meta">
            <p class="title">${esc(r.title)} ${series}</p>
            <p class="author">${esc(r.author)}</p>
            <p class="reason">${esc(r.reason)}</p>
          </div>
        </li>`;
      })
      .join("");
    return `<section>
      <h2>${esc(tier)}</h2>
      <ul class="cards">${cards}</ul>
    </section>`;
  })
  .join("");

const prefsLine = [
  prefs.excludeFemaleAuthors ? `excluding female authors (${filtered.female} hidden)` : null,
  Object.keys(prefs.genreBoosts || {}).length ? `boosting ${Object.keys(prefs.genreBoosts).join(", ")}` : null,
]
  .filter(Boolean)
  .join(" · ");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your Next Listen — Book Recommendations</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  body { margin:0; background:#09090b; color:#e4e4e7;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    line-height:1.5; }
  .wrap { max-width: 820px; margin: 0 auto; padding: 40px 20px 80px; }
  header h1 { font-size: 30px; margin: 0 0 6px; letter-spacing:-.02em; }
  header p.sub { color:#a1a1aa; margin:0 0 18px; font-size:14px; }
  .chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:14px; }
  .chip { font-size:12px; background:#18181b; border:1px solid #27272a; color:#d4d4d8;
    border-radius:999px; padding:4px 11px; }
  .prefs { font-size:12.5px; color:#a1a1aa; background:#101013; border:1px solid #27272a;
    border-radius:10px; padding:10px 12px; margin-bottom:32px; }
  .prefs b { color:#e4e4e7; font-weight:600; }
  section { margin-bottom:34px; }
  h2 { font-size:12px; text-transform:uppercase; letter-spacing:.09em; color:#71717a;
    margin:0 0 14px; font-weight:600; }
  ul.cards { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:10px; }
  .card { display:flex; gap:14px; align-items:flex-start; background:#131316;
    border:1px solid #27272a; border-radius:12px; padding:14px 16px; }
  .score { flex:none; min-width:38px; text-align:center; font-weight:700; font-size:14px;
    color:var(--c); background:color-mix(in srgb, var(--c) 14%, transparent);
    border:1px solid color-mix(in srgb, var(--c) 35%, transparent);
    border-radius:8px; padding:6px 4px; margin-top:2px; }
  .meta { min-width:0; }
  .title { margin:0; font-weight:600; color:#fafafa; font-size:15.5px; }
  .series { font-weight:400; font-size:12px; color:#71717a; margin-left:6px; }
  .author { margin:1px 0 0; font-size:13.5px; color:#a1a1aa; }
  .reason { margin:5px 0 0; font-size:13px; color:#8b8b93; }
  footer { margin-top:40px; padding-top:20px; border-top:1px solid #27272a;
    font-size:12px; color:#52525b; }
  code { background:#18181b; padding:2px 6px; border-radius:5px; color:#a1a1aa; font-size:11.5px; }
</style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Your Next Listen</h1>
      <p class="sub">${recommendations.length} picks from ${totalCandidates} candidates, built from your library of ${profile.total} books · generated ${esc(lib.updatedAt)}</p>
      <div class="chips">${chips}</div>
      <div class="prefs"><b>Preferences:</b> ${esc(prefsLine || "none")}</div>
    </header>
    ${sections}
    <footer>
      Self-contained file — no internet needed. Regenerate after adding books with
      <code>node book-recommender/scripts/build-page.mjs</code>.
    </footer>
  </div>
</body>
</html>`;

writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${recommendations.length} recommendations, ${(html.length / 1024).toFixed(1)} KB)`);
