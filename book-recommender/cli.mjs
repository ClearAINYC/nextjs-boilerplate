#!/usr/bin/env node
// Book recommender CLI. Run with plain node — no build step.
//
//   node cli.mjs list                 # show library summary
//   node cli.mjs profile              # show your taste profile
//   node cli.mjs recommend [--limit N]# ranked "download now" list (refresh loop)
//   node cli.mjs add --title "..." --author "..." [--series "..."] [--num N]
//                    [--genre scifi,thriller] [--status finished]
//
// `add` maintains the database: every book you tell it about is appended to
// data/library.json, which then feeds future recommendations.
import { loadLibrary, loadCatalog, loadPreferences, addBook, saveLibrary } from "./lib/db.mjs";
import { buildProfile } from "./lib/profile.mjs";
import { recommend, tiers } from "./lib/recommend.mjs";

function parseFlags(argv) {
  const f = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true;
      f[key] = val;
    }
  }
  return f;
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);

function cmdList() {
  const lib = loadLibrary();
  const p = buildProfile(lib);
  console.log(`\nLibrary: ${p.total} books (updated ${lib.updatedAt})\n`);
  console.log("Top authors:");
  for (const { author, count } of p.topAuthors.slice(0, 12)) {
    console.log(`  ${String(count).padStart(2)}  ${author}`);
  }
  console.log("\nGenres:");
  for (const { genre, count } of p.topGenres) {
    console.log(`  ${String(count).padStart(3)}  ${genre}`);
  }
  console.log("");
}

function cmdProfile() {
  const lib = loadLibrary();
  const p = buildProfile(lib);
  console.log(`\nTaste profile (${p.total} books)\n`);
  console.log(`Finished rate: ${(p.finishedRate * 100).toFixed(0)}%\n`);
  console.log("Genre weights (1.0 = most-read):");
  for (const { genre, weight } of p.topGenres) {
    const bar = "#".repeat(Math.round(weight * 20));
    console.log(`  ${genre.padEnd(20)} ${weight.toFixed(2)} ${bar}`);
  }
  console.log("\nSeries you collect:");
  const series = Object.entries(p.seriesCounts).sort((a, b) => b[1].count - a[1].count);
  for (const [name, s] of series.slice(0, 15)) {
    console.log(`  ${String(s.count).padStart(2)}  ${name} (${s.author})`);
  }
  console.log("");
}

function cmdAdd() {
  const lib = loadLibrary();
  const { added, book } = addBook(lib, {
    title: flags.title,
    author: flags.author,
    series: flags.series || null,
    seriesNumber: flags.num != null && flags.num !== true ? Number(flags.num) : null,
    genres: flags.genre || [],
    status: flags.status || "owned",
  });
  if (!added) {
    console.log(`Already in library: "${book.title}" by ${book.author} — nothing added.`);
    return;
  }
  saveLibrary(lib);
  console.log(`Added: "${book.title}" by ${book.author}${book.series ? ` [${book.series} #${book.seriesNumber ?? "?"}]` : ""}`);
  console.log(`Library now has ${lib.books.length} books.`);
}

function cmdRecommend() {
  const lib = loadLibrary();
  const catalog = loadCatalog();
  const prefs = loadPreferences();
  const limit = flags.limit ? Number(flags.limit) : 20;
  const { recommendations, totalCandidates, filtered } = recommend(lib, catalog, prefs, { limit });
  console.log(`\nDownload-now recommendations  (${recommendations.length} of ${totalCandidates} candidates)`);
  const notes = [];
  if (prefs.excludeFemaleAuthors) notes.push(`excluded ${filtered.female} female-author pick(s)`);
  const boosts = Object.keys(prefs.genreBoosts || {});
  if (boosts.length) notes.push(`boosting: ${boosts.join(", ")}`);
  if (notes.length) console.log(`Preferences: ${notes.join("; ")}`);
  console.log("");
  const grouped = tiers(recommendations);
  for (const [tier, recs] of Object.entries(grouped)) {
    if (!recs.length) continue;
    console.log(`== ${tier} ==`);
    for (const r of recs) {
      const tag = r.series ? ` [${r.series}${r.seriesNumber != null ? ` #${r.seriesNumber}` : ""}]` : "";
      console.log(`  (${r.score}) ${r.title} — ${r.author}${tag}`);
      console.log(`        ${r.reason}`);
    }
    console.log("");
  }
}

const commands = { list: cmdList, profile: cmdProfile, add: cmdAdd, recommend: cmdRecommend };
if (!cmd || !commands[cmd]) {
  console.log("Usage: node cli.mjs <list|profile|recommend|add> [flags]");
  console.log("  recommend --limit 20");
  console.log('  add --title "Wool" --author "Hugh Howey" --series "Silo" --num 1 --genre scifi');
  process.exit(cmd ? 1 : 0);
}
commands[cmd]();
