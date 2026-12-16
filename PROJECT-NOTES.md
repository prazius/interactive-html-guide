# Project notes

This is a static, data-driven Elden Ring guide. The browser UI is shared; guide content lives in JSON.

## What the browser uses

`index.html` loads `app.js` and `styles.css`. `app.js` reads the guide ID from the URL:

```text
/?guide=elden-ring-superbonk-ng-01
```

It then fetches only:

```text
data/elden-ring-superbonk-ng-01.json
```

The browser renders chapters, objective cards and map markers from that JSON. It does not read `guide-data.js` and it does not scrape wiki pages.

## The canonical guide file

The current published guide is:

```text
data/elden-ring-superbonk-ng-01.json
```

This is also the research work queue. A blank objective `description` means it still needs research. When research is completed, write the reviewed `description` and, where useful, the `acquisition` fields directly into this JSON. Do not create a second review document.

The top-level `_instructions` field in the JSON repeats this workflow for future agents.

## Current generation pipeline

```text
guide-data.js                         legacy/import source
        |
        | optional source retrieval
        v
scripts/refresh-sources.mjs           caches wiki HTML
        |
        v
source-cache/<guide-id>/              local, build-time cache
        |
        v
scripts/generate.mjs                 creates/updates canonical JSON
        |
        v
data/<guide-id>.json           browser-facing guide data
        |
        v
scripts/validate.mjs                 structural and research warnings
```

The generator preserves existing non-empty objective descriptions and acquisition fields. This is what allows an agent to research an objective directly in the JSON without losing the work on the next generation. Blank fields may be filled from legacy notes or cached extraction, but extraction is only a fallback and is not trusted as final research.

## Commands

For the current guide:

```text
node scripts/refresh-sources.mjs elden-ring-superbonk-ng-01
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```

`refresh-sources.mjs` retrieves sources at build time. For wiki.gg, it must use the MediaWiki API rather than full-page HTML requests. It caches responses, waits between requests, honours `Retry-After`, retries transient 429/5xx/network failures with exponential backoff, and records 404s as permanent failures. Do not run parallel refreshes, reduce the delay, or bypass the cache. It does not replace review: an agent must interpret cached material and write the result into the guide JSON.

`generate.mjs` rebuilds the JSON from the legacy input while preserving existing researched objective fields.

`validate.mjs` does not fill content. It reports structural errors and warnings such as blank descriptions, unmapped objectives and branch/source problems.

`build.mjs` currently runs generation followed by validation. It does not fetch sources:

```text
node scripts/build.mjs
```

## Research workflow

1. Run the source refresh if the relevant page is not cached.
2. Open the objective in `data/elden-ring-superbonk-ng-01.json`.
3. Follow its source URL from the objective's `sources` entry.
4. Verify the actual acquisition method and location.
5. Write a concise, factual description directly into the objective.
6. Fill `acquisition.method`, `location`, `requirements` and `warnings` when the source supports them.
7. Run validation.
8. Continue with the next blank objective.

Do not invent certainty. If a page is blocked, ambiguous or incomplete, leave the description blank or record the uncertainty in `acquisition.warnings`.

## Progress saving

Completion progress is not stored in the guide JSON or committed to the repository. The browser saves it automatically in `localStorage` using a guide-specific key:

```text
game-guide:elden-ring:<guide-id>:progress
```

The Backup / recovery section exports this progress as a JSON file and can import it later. Export before clearing browser data or changing browsers.

Progress is keyed by stable objective IDs. Changing the visible code or description does not normally lose completion. The current implementation uses `localStorage`; the older IndexedDB reconciliation design is not currently active.

## Important files

```text
index.html                         shared HTML shell
app.js                             loader, renderer, maps and progress
styles.css                         presentation
data/guides.json                   guide catalogue
data/<guide-id>.json               canonical guide data
scripts/generate.mjs               JSON generation
scripts/refresh-sources.mjs        source retrieval/cache
scripts/validate.mjs               validation and warning report
scripts/build.mjs                  generation plus validation
guide-data.js                      legacy input used by generation
assets/maps/                       runtime map images
docs/generation.md                 generation details
docs/spec.md                      project specification
```
