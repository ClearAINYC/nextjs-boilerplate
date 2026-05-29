# Book Recommender

A personal book recommendation engine built from your Audible library. It keeps a
JSON database of every book you own and recommends what to download next based on
your actual taste. No build step, no dependencies — plain Node ESM.

## Quick start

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

## Extending the catalog

Add series, author works, or lookalike authors to `data/catalog.json`. The engine
ignores anything you already own, so it's safe to over-include. Re-running
`scripts/seed-from-audible.mjs` **resets** the library to the original Audible
export — don't run it once you've started adding books manually.
