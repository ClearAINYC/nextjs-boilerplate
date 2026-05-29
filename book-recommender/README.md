# Book Recommender

A personal book recommendation engine built from your Audible library. It keeps a
JSON database of every book you own and recommends what to download next based on
your actual taste. No build step, no dependencies — plain Node ESM.

## Quick start

### Web UI (visualize recommendations)

From the repo root:

```bash
npm install
npm run dev
```

Then open **http://localhost:3000/recommendations**. The page reads your library
live and renders the ranked picks grouped by tier, with your active preferences
shown at the top.

### CLI

```bash
cd book-recommender

node cli.mjs profile             # your taste profile
node cli.mjs recommend           # ranked "download now" list
node cli.mjs list                # library summary
```

## Maintaining the database

`data/library.json` is the source of truth. Add a book any time you start a new
one (it feeds future recommendations):

```bash
node cli.mjs add --title "Wool" --author "Hugh Howey" --series "Silo" --num 1 --genre scifi
node cli.mjs add --title "The Gray Man" --author "Mark Greaney" --genre military-thriller --status finished
```

- `--title` and `--author` are required; everything else is optional.
- `--series` / `--num` let series gap-fill work.
- `--genre` accepts a comma list (e.g. `scifi,thriller`); drives genre weighting.
- `--status` one of `owned | reading | finished | unfinished` (default `owned`).
- Duplicate titles are detected and skipped.

## How it works (the 5-step system)

1. **Database / source** — `data/library.json` (seeded from the Audible export,
   extended via `add`). `data/catalog.json` is the knowledge base of series
   volumes, author bibliographies, and lookalike authors.
2. **Taste profile** (`lib/profile.mjs`) — aggregates the library into author
   affinity, normalized genre weights, and the series you collect.
3. **Candidate generation** (`lib/candidates.mjs`) — three lanes:
   - `gap` — the next unread volumes of series you already own (capped per series),
   - `author` — notable works by authors you read,
   - `related` — new authors that fit a genre you read.
   Everything you already own is filtered out.
4. **Scoring & ranking** (`lib/score.mjs`) — each candidate scored on lane intent
   (gap > author > related), series/author affinity, and genre fit.
5. **Refresh loop** (`cli.mjs recommend`) — re-run any time; as the library grows,
   gaps close and fresh recommendations surface.

## Preferences

`data/preferences.json` controls filtering and weighting:

- `excludeFemaleAuthors` (`true`) — drops any recommendation whose author is in
  `femaleAuthors`. Extend that list as needed; it never affects books you own,
  only what gets recommended.
- `genreBoosts` — points added to a candidate's score per matching genre.
  Currently `historical-fiction: 70`, which pushes historical fiction to the top.

Both the web UI and `node cli.mjs recommend` honor these.

## Email me when my authors release a new book

`scripts/check-new-releases.mjs` queries Google Books for the newest titles by
each author in your library (honoring `excludeFemaleAuthors`), flags recent
releases you don't already own, and writes an email body. The scheduled workflow
`.github/workflows/new-release-email.yml` runs it **weekly** and emails you.

Run it manually any time from the repo's **Actions tab → "New book release email"
→ Run workflow**, or locally:

```bash
node book-recommender/scripts/check-new-releases.mjs --days 200
```

**One-time setup** — add these repository secrets (Settings → Secrets and
variables → Actions):

| Secret | What it is |
| --- | --- |
| `MAIL_USERNAME` | the Gmail address that sends the email |
| `MAIL_PASSWORD` | a Gmail **App Password** (not your normal password) |
| `MAIL_TO` | where to send it (e.g. `dmanopla91@gmail.com`) |
| `GOOGLE_BOOKS_API_KEY` | *optional* — raises the Google Books rate limit |

Until those secrets exist the workflow runs the check but the send step is
skipped. A `data/seen-releases.json` cache prevents repeat notifications and is
committed back after each run.

## Extending the catalog

Add series, author works, or lookalike authors to `data/catalog.json`. The engine
ignores anything you already own, so it's safe to over-include. Re-running
`scripts/seed-from-audible.mjs` **resets** the library to the original Audible
export — don't run it once you've started adding books manually.
