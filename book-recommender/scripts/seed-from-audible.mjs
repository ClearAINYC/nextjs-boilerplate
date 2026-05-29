// Seed generator: builds data/library.json from the Audible library export
// (5 PDFs parsed on 2026-05-29). This is the provenance record for the initial
// database. Re-running it REGENERATES library.json from SEED below, so once you
// start adding books via the CLI, treat library.json as the source of truth and
// do not re-run this unless you intend to reset.
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "data");

// Compact seed: one entry per author. `books` items are either a plain title
// string, or [title, series, seriesNumber]. genres apply to all of the author's
// books unless overridden. status defaults to "owned".
const SEED = [
  { author: "Stephen King", genres: ["horror"], books: [
    "Pet Sematary", "The Green Mile", "Under the Dome", "Billy Summers", "It",
    "Later", "Fairy Tale", "Dreamcatcher", "Firestarter", "The Tommyknockers",
    "Desperation", "Needful Things", "The Dead Zone", "You Like It Darker", "Carrie",
    ["Mr. Mercedes", "Bill Hodges", 1], ["Finders Keepers", "Bill Hodges", 2],
    ["Holly", "Holly Gibney", 3], "The Talisman", "Sleeping Beauties",
  ]},
  { author: "Joel C. Rosenberg", genres: ["espionage", "thriller"], books: [
    ["The Kremlin Conspiracy", "Marcus Ryker", 1],
    ["The Jerusalem Assassin", "Marcus Ryker", 3],
    ["The Beirut Protocol", "Marcus Ryker", 4],
  ]},
  { author: "Harlan Coben", genres: ["thriller"], books: [
    "Win", "Don't Let Go", "No Second Chance", "Stay Close", "Six Years",
    "Run Away", "Missing You",
    ["The Boy from the Woods", "Wilde", 1], ["The Match", "Wilde", 2],
  ]},
  { author: "Graham Hancock", genres: ["nonfiction"], books: ["Fingerprints of the Gods"] },
  { author: "Timothy Zahn", genres: ["scifi"], books: [
    ["Heir to the Empire", "Star Wars: The Thrawn Trilogy", 1],
  ]},
  { author: "Ken Follett", genres: ["historical-fiction"], books: [
    ["The Pillars of the Earth", "Kingsbridge", 1],
    ["World Without End", "Kingsbridge", 2],
    ["A Column of Fire", "Kingsbridge", 3],
    ["The Armor of Light", "Kingsbridge", 4],
    ["Circle of Days", "Kingsbridge", 0],
    ["Edge of Eternity", "The Century Trilogy", 3],
    "Triple", "Hornet Flight", "A Dangerous Fortune", "A Place Called Freedom",
    "Night Over Water", "Jackdaws",
  ]},
  { author: "Dan Brown", genres: ["thriller"], books: [
    "Deception Point", ["Origin", "Robert Langdon", 5], ["The Secret of Secrets", "Robert Langdon", 6],
  ]},
  { author: "Jack Carr", genres: ["military-thriller"], books: [
    ["The Terminal List", "Terminal List", 1], ["Savage Son", "Terminal List", 3],
    ["The Devil's Hand", "Terminal List", 4], ["Red Sky Mourning", "Terminal List", 7],
  ]},
  { author: "Andrzej Sapkowski", genres: ["fantasy"], books: [
    ["The Last Wish", "The Witcher", 1],
  ]},
  { author: "Andy Weir", genres: ["scifi"], books: ["Artemis", "Project Hail Mary", "The Martian"] },
  { author: "Isaac Asimov", genres: ["scifi"], books: [
    ["Foundation", "Foundation", 1], ["Foundation and Empire", "Foundation", 2],
    ["Second Foundation", "Foundation", 3], ["Foundation and Earth", "Foundation", 5],
    ["Prelude to Foundation", "Foundation", -2], ["Forward the Foundation", "Foundation", -1],
  ]},
  { author: "Don Bentley", genres: ["military-thriller"], books: ["Tom Clancy: Target Acquired"] },
  { author: "Alexandre Dumas", genres: ["classic"], books: ["The Count of Monte Cristo"] },
  { author: "Frank Herbert", genres: ["scifi"], books: [
    ["Dune", "Dune", 1], ["Dune Messiah", "Dune", 2], ["Children of Dune", "Dune", 3],
    ["God Emperor of Dune", "Dune", 4],
  ]},
  { author: "Bram Stoker", genres: ["classic", "horror"], books: ["Dracula"] },
  { author: "F. Scott Fitzgerald", genres: ["classic"], books: ["The Great Gatsby"] },
  { author: "Yuval Noah Harari", genres: ["nonfiction"], books: ["Sapiens: A Brief History of Humankind"] },
  { author: "Daniel Silva", genres: ["espionage"], books: [
    ["The Cellist", "Gabriel Allon", 21], ["A Death in Cornwall", "Gabriel Allon", 24],
    ["The Collector", "Gabriel Allon", 23], ["Portrait of an Unknown Woman", "Gabriel Allon", 22],
    "An Inside Job",
  ]},
  { author: "Charles Soule", genres: ["scifi"], books: ["Star Wars: Light of the Jedi"] },
  { author: "James Patterson", genres: ["thriller"], books: ["The President's Daughter"] },
  { author: "Brian Freeman", genres: ["thriller"], books: ["Robert Ludlum's The Bourne Evolution"] },
  { author: "Ernest Cline", genres: ["scifi"], books: ["Ready Player One"] },
  { author: "Jordan B. Peterson", genres: ["nonfiction"], books: ["12 Rules for Life: An Antidote to Chaos"] },
  { author: "Tom Clancy", genres: ["military-thriller", "espionage"], books: [
    "Without Remorse", "Rainbow Six", "The Bear and the Dragon", "The Teeth of the Tiger",
    "Debt of Honor", "The Sum of All Fears", "Clear and Present Danger", "Locked On",
  ]},
  { author: "Mark Greaney", genres: ["military-thriller"], books: [
    "Tom Clancy: True Faith and Allegiance", "Tom Clancy: Commander-in-Chief",
  ]},
  { author: "Marc Cameron", genres: ["military-thriller"], books: ["Tom Clancy: Command and Control"] },
  { author: "Gregg Hurwitz", genres: ["thriller"], books: [
    ["Orphan X", "Orphan X", 1], ["Hellbent", "Orphan X", 3], ["Prodigal Son", "Orphan X", 6],
    ["Dark Horse", "Orphan X", 7], ["Lone Wolf", "Orphan X", 9], ["Nemesis", "Orphan X", 10],
  ]},
  { author: "Leon Uris", genres: ["historical-fiction"], books: ["Exodus"] },
  { author: "George R.R. Martin", genres: ["fantasy"], books: [
    ["A Game of Thrones", "A Song of Ice and Fire", 1], ["A Clash of Kings", "A Song of Ice and Fire", 2],
    ["A Storm of Swords", "A Song of Ice and Fire", 3], ["A Feast for Crows", "A Song of Ice and Fire", 4],
    ["A Dance with Dragons", "A Song of Ice and Fire", 5],
  ]},
  { author: "John Grisham", genres: ["thriller"], books: ["The Guardians"] },
  { author: "Hugh Howey", genres: ["scifi"], books: [
    ["Shift", "Silo", 2], ["Dust", "Silo", 3],
  ]},
  { author: "James A. Michener", genres: ["historical-fiction"], books: ["The Source"] },
  { author: "Alex Michaelides", genres: ["thriller"], books: ["The Silent Patient"] },
  { author: "Amor Towles", genres: ["literary"], books: [
    "Table for Two", "A Gentleman in Moscow", "You Have Arrived at Your Destination",
  ]},
  { author: "Michael Crichton", genres: ["scifi", "thriller"], books: [
    "Eruption", "Congo", "The Great Train Robbery", "State of Fear", "Timeline",
    "The Andromeda Strain", "Sphere",
  ]},
  { author: "James Clavell", genres: ["historical-fiction"], books: [
    ["Shogun", "The Asian Saga", 1], ["Gai-Jin", "The Asian Saga", 3],
  ]},
  { author: "Dan Simmons", genres: ["scifi", "horror"], books: [
    ["Hyperion", "Hyperion Cantos", 1], ["The Fall of Hyperion", "Hyperion Cantos", 2],
    ["Endymion", "Hyperion Cantos", 3], ["The Rise of Endymion", "Hyperion Cantos", 4],
    "Ilium", "The Terror", "Carrion Comfort",
  ]},
  { author: "Cixin Liu", genres: ["scifi"], books: [
    ["The Three-Body Problem", "Remembrance of Earth's Past", 1],
    ["The Dark Forest", "Remembrance of Earth's Past", 2],
    ["Death's End", "Remembrance of Earth's Past", 3],
  ]},
  { author: "Walter Isaacson", genres: ["nonfiction"], books: ["Benjamin Franklin: An American Life"] },
  { author: "Robert Harris", genres: ["historical-fiction"], books: [
    ["Imperium", "Cicero", 1], ["Dictator", "Cicero", 3],
    "Act of Oblivion", "Pompeii", "Precipice",
  ]},
  { author: "Adrian Tchaikovsky", genres: ["scifi"], books: [
    ["Children of Time", "Children of Time", 1], ["Children of Ruin", "Children of Time", 2],
  ]},
  { author: "A.G. Riddle", genres: ["scifi"], books: [
    ["The Atlantis Gene", "The Origin Mystery", 1], ["The Atlantis Plague", "The Origin Mystery", 2],
    ["The Atlantis World", "The Origin Mystery", 3],
  ]},
  { author: "Nicholas Sansbury Smith", genres: ["scifi"], books: [
    ["Hell Divers", "Hell Divers", 1], "The Trackers Series Box Set",
  ]},
  { author: "Blake Crouch", genres: ["scifi"], books: ["Recursion", "Dark Matter"] },
  { author: "John le Carré", genres: ["espionage"], books: [
    "Tinker, Tailor, Soldier, Spy", "The Night Manager",
  ]},
  { author: "Vince Flynn", genres: ["espionage", "military-thriller"], books: [
    ["Code Red", "Mitch Rapp", 22], ["Oath of Loyalty", "Mitch Rapp", 21],
    ["Pursuit of Honor", "Mitch Rapp", 12], ["Memorial Day", "Mitch Rapp", 7],
    ["Capture or Kill", "Mitch Rapp", 23],
  ]},
  { author: "Pierce Brown", genres: ["scifi"], books: [
    ["Golden Son", "Red Rising", 2], ["Morning Star", "Red Rising", 3],
    ["Iron Gold", "Red Rising", 4], ["Dark Age", "Red Rising", 5], ["Light Bringer", "Red Rising", 6],
  ]},
  { author: "Brandon Sanderson", genres: ["fantasy"], books: [
    ["The Way of Kings", "The Stormlight Archive", 1], ["Words of Radiance", "The Stormlight Archive", 2],
    ["Oathbringer", "The Stormlight Archive", 3], ["Wind and Truth", "The Stormlight Archive", 5],
  ]},
  { author: "Robert Jordan", genres: ["fantasy"], books: [
    ["The Dragon Reborn", "The Wheel of Time", 3], ["The Fires of Heaven", "The Wheel of Time", 5],
  ]},
  { author: "Joe Abercrombie", genres: ["fantasy"], books: [
    ["The Blade Itself", "The First Law", 1], ["Before They Are Hanged", "The First Law", 2],
    ["Last Argument of Kings", "The First Law", 3],
  ]},
  { author: "Brad Thor", genres: ["thriller", "military-thriller"], books: [
    ["The Lions of Lucerne", "Scot Harvath", 1],
  ]},
  { author: "Craig Alanson", genres: ["scifi", "military-thriller"], books: [
    ["Columbus Day", "Expeditionary Force", 1], ["SpecOps", "Expeditionary Force", 2],
    ["Paradise", "Expeditionary Force", 3], ["Black Ops", "Expeditionary Force", 4],
    ["Zero Hour", "Expeditionary Force", 5], ["Mavericks", "Expeditionary Force", 6],
    ["Renegades", "Expeditionary Force", 7], ["Breakaway", "Expeditionary Force", 12],
  ]},
  { author: "Bradley Wright", genres: ["thriller"], books: [
    ["The Secret Weapon", "Alexander King", 1],
  ]},
  { author: "James S.A. Corey", genres: ["scifi"], books: [
    ["Caliban's War", "The Expanse", 2], ["Abaddon's Gate", "The Expanse", 3],
    ["Cibola Burn", "The Expanse", 4], ["The Mercy of Gods", "The Captive's War", 1],
  ]},
  { author: "Barack Obama", genres: ["nonfiction"], books: ["A Promised Land"] },
  { author: "Matt Haig", genres: ["literary"], books: ["The Midnight Library", "The Life Impossible"] },
  { author: "Mark Helprin", genres: ["literary"], books: ["Winter's Tale"] },
  { author: "Ian Fleming", genres: ["espionage"], books: [
    ["Moonraker", "James Bond", 3],
  ]},
  { author: "Bernard Cornwell", genres: ["historical-fiction"], books: [
    ["The Winter King", "The Warlord Chronicles", 1],
  ]},
  { author: "Ernest Hemingway", genres: ["classic"], books: ["For Whom the Bell Tolls"] },
  { author: "Gabriel García Márquez", genres: ["literary", "classic"], books: ["One Hundred Years of Solitude"] },
  { author: "Herman Wouk", genres: ["historical-fiction"], books: [
    ["The Winds of War", "The Henry Family", 1], ["War and Remembrance", "The Henry Family", 2],
  ]},
  { author: "Flavius Josephus", genres: ["nonfiction"], books: ["The Jewish War"] },
  { author: "Mary Beard", genres: ["nonfiction"], books: ["Emperor of Rome: Ruling the Ancient Roman World"] },
  { author: "Robert Graves", genres: ["historical-fiction", "classic"], books: [
    ["I, Claudius", "Claudius", 1],
  ]},
  { author: "Rebecca Yarros", genres: ["fantasy"], books: [
    ["Fourth Wing", "The Empyrean", 1],
  ]},
  { author: "Percival Everett", genres: ["literary"], books: ["James"] },
  { author: "Ayn Rand", genres: ["classic"], books: ["The Fountainhead"] },
  { author: "Edward Rutherfurd", genres: ["historical-fiction"], books: ["Paris: The Novel"] },
];

function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const library = [];
for (const entry of SEED) {
  for (const b of entry.books) {
    const [title, series, num] = Array.isArray(b) ? b : [b, null, null];
    library.push({
      id: `${slug(entry.author)}__${slug(title)}`,
      title,
      author: entry.author,
      series: series ?? null,
      seriesNumber: num ?? null,
      genres: entry.genres,
      status: "owned", // owned | finished | reading | unfinished
      source: "audible-export-2026-05",
      addedAt: "2026-05-29",
    });
  }
}

mkdirSync(DATA_DIR, { recursive: true });
const out = { updatedAt: new Date().toISOString().slice(0, 10), books: library };
writeFileSync(join(DATA_DIR, "library.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`Wrote ${library.length} books to data/library.json`);
