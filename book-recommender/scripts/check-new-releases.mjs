#!/usr/bin/env node
// New-release notifier. For every author in your library (honoring the
// exclude-female preference), ask Google Books for their newest titles and flag
// any recent release you don't already own and haven't been told about before.
//
// Writes:
//   data/seen-releases.json        - cache so you're not notified twice
//   book-recommender/email.html     - the email body (consumed by CI to send)
//
// Designed to run on a schedule (see .github/workflows/new-release-email.yml).
// Flags: --days N (recency window, default 200)  --max-authors N (debug cap)
//        --dry  (don't write the seen cache)
//
// Optional env GOOGLE_BOOKS_API_KEY raises the rate limit.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLibrary, loadPreferences, titleKey } from "../lib/db.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SEEN_PATH = join(ROOT, "data", "seen-releases.json");
const EMAIL_PATH = join(ROOT, "email.html");

const args = process.argv.slice(2);
const getFlag = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : def;
};
const DAYS = Number(getFlag("days", 200));
const MAX_AUTHORS = Number(getFlag("max-authors", 0)) || Infinity;
const DRY = args.includes("--dry");
const API_KEY = process.env.GOOGLE_BOOKS_API_KEY || "";

function loadSeen() {
  try {
    return new Set(JSON.parse(readFileSync(SEEN_PATH, "utf8")).seen || []);
  } catch {
    return new Set();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseDate(s) {
  if (!s) return null;
  // Google Books dates are "YYYY", "YYYY-MM", or "YYYY-MM-DD"
  const parts = s.split("-");
  const d = new Date(Number(parts[0]), parts[1] ? Number(parts[1]) - 1 : 0, parts[2] ? Number(parts[2]) : 1);
  return isNaN(d) ? null : d;
}

async function newestForAuthor(author) {
  const q = encodeURIComponent(`inauthor:"${author}"`);
  let url = `https://www.googleapis.com/books/v1/volumes?q=${q}&orderBy=newest&maxResults=5&printType=books&langRestrict=en`;
  if (API_KEY) url += `&key=${API_KEY}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return (json.items || []).map((it) => it.volumeInfo || {});
}

async function main() {
  const lib = loadLibrary();
  const prefs = loadPreferences();

  const owned = new Set(lib.books.map((b) => titleKey(b.title)));
  const female = new Set((prefs.femaleAuthors || []).map((s) => s.toLowerCase()));
  const seen = loadSeen();
  const cutoff = new Date(Date.now() - DAYS * 86400000);

  let authors = [...new Set(lib.books.map((b) => b.author))];
  if (prefs.excludeFemaleAuthors) authors = authors.filter((a) => !female.has(a.toLowerCase()));
  authors = authors.slice(0, MAX_AUTHORS);

  const found = [];
  let errors = 0;
  for (const author of authors) {
    try {
      const vols = await newestForAuthor(author);
      for (const v of vols) {
        // Only books actually credited to this author (Google can fuzz-match).
        const byThisAuthor = (v.authors || []).some(
          (a) => a.toLowerCase().includes(author.split(" ").pop().toLowerCase())
        );
        if (!byThisAuthor || !v.title) continue;
        const pub = parseDate(v.publishedDate);
        const key = titleKey(v.title);
        const isRecent = pub && pub >= cutoff;
        if (isRecent && !owned.has(key) && !seen.has(`${author}::${key}`)) {
          found.push({ author, title: v.title, publishedDate: v.publishedDate || "?" });
          seen.add(`${author}::${key}`);
        }
      }
    } catch (e) {
      errors++;
    }
    await sleep(API_KEY ? 120 : 400); // be polite to the API
  }

  // De-dupe and sort newest first.
  found.sort((a, b) => (b.publishedDate || "").localeCompare(a.publishedDate || ""));

  console.log(`Checked ${authors.length} authors (${errors} fetch error(s)). New releases: ${found.length}`);
  for (const f of found) console.log(`  • ${f.title} — ${f.author} (${f.publishedDate})`);

  if (found.length && !DRY) {
    writeFileSync(SEEN_PATH, JSON.stringify({ updatedAt: new Date().toISOString().slice(0, 10), seen: [...seen] }, null, 2) + "\n");
  }

  // Email body
  const rows = found
    .map(
      (f) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #eee"><strong>${escapeHtml(f.title)}</strong><br><span style="color:#666">${escapeHtml(f.author)}</span></td><td style="padding:8px 12px;border-bottom:1px solid #eee;color:#888;white-space:nowrap">${escapeHtml(f.publishedDate)}</td></tr>`
    )
    .join("");
  const html = `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;color:#222">
  <h2>New books from your authors</h2>
  <p>${found.length} new release${found.length === 1 ? "" : "s"} in the last ${DAYS} days from authors in your library.</p>
  <table style="border-collapse:collapse;width:100%;max-width:600px">${rows}</table>
  <p style="color:#999;font-size:12px;margin-top:24px">Sent by your book recommender · authors checked: ${authors.length}</p>
  </body></html>`;
  writeFileSync(EMAIL_PATH, html);

  // Signal to CI whether to send.
  if (process.env.GITHUB_OUTPUT) {
    writeFileSync(process.env.GITHUB_OUTPUT, `has_new=${found.length > 0 ? "true" : "false"}\ncount=${found.length}\n`, { flag: "a" });
  }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

main().catch((e) => {
  console.error("Notifier failed:", e.message);
  process.exit(1);
});
