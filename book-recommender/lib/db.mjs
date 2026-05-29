// Database access: load/save library.json + catalog.json, and add books.
// library.json is the source of truth for what you own.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");
export const LIBRARY_PATH = join(DATA_DIR, "library.json");
export const CATALOG_PATH = join(DATA_DIR, "catalog.json");
export const PREFERENCES_PATH = join(DATA_DIR, "preferences.json");

export function loadLibrary() {
  return JSON.parse(readFileSync(LIBRARY_PATH, "utf8"));
}

export function loadCatalog() {
  return JSON.parse(readFileSync(CATALOG_PATH, "utf8"));
}

export function loadPreferences() {
  try {
    return JSON.parse(readFileSync(PREFERENCES_PATH, "utf8"));
  } catch {
    return { excludeFemaleAuthors: false, femaleAuthors: [], genreBoosts: {} };
  }
}

// Normalized title key for dedup/ownership checks. Strips subtitles, punctuation,
// leading articles, and common audiobook noise so "Origin: A Novel" === "origin".
export function titleKey(title) {
  return String(title)
    .toLowerCase()
    .split(/[:(]/)[0]
    .replace(/^(the|a|an)\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function slug(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Set of normalized title keys the user owns, for fast "do I have this?" checks.
export function ownedKeys(library) {
  return new Set(library.books.map((b) => titleKey(b.title)));
}

// Append a book to the library. Returns { added, book } — added=false if a book
// with the same normalized title already exists.
export function addBook(lib, { title, author, series = null, seriesNumber = null, genres = [], status = "owned" }) {
  if (!title || !author) throw new Error("addBook requires at least { title, author }");
  const owned = ownedKeys(lib);
  if (owned.has(titleKey(title))) {
    return { added: false, book: lib.books.find((b) => titleKey(b.title) === titleKey(title)) };
  }
  const book = {
    id: `${slug(author)}__${slug(title)}`,
    title,
    author,
    series,
    seriesNumber,
    genres: Array.isArray(genres) ? genres : String(genres).split(",").map((g) => g.trim()).filter(Boolean),
    status,
    source: "manual",
    addedAt: new Date().toISOString().slice(0, 10),
  };
  lib.books.push(book);
  return { added: true, book };
}

export function saveLibrary(lib) {
  lib.updatedAt = new Date().toISOString().slice(0, 10);
  writeFileSync(LIBRARY_PATH, JSON.stringify(lib, null, 2) + "\n");
}
