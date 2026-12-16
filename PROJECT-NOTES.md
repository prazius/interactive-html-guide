# Project notes

This is a static, data-driven Elden Ring guide. The browser UI is shared; guide content lives in JSON.

## What the browser uses

`index.html` loads `app.js` and `styles.css`. `app.js` reads the guide ID from the URL:

```text
/?guide=elden-ring-superbonk-ng-01
```

It then fetches only the compact generated runtime file:

```text
data/runtime/elden-ring-superbonk-ng-01.json
```

The browser renders chapters, checklist items and map markers from that file. Research descriptions, acquisition metadata and source notes are not shipped to the browser. It does not read `guide-data.js` and it does not scrape wiki pages.

## The canonical guide file

The current published guide is:

```text
data/elden-ring-superbonk-ng-01.json
```

This is the canonical checklist and map data. It contains no objective descriptions or acquisition prose. Reference URLs are retained for users who need external detail.

The top-level `_instructions` field in the JSON repeats this workflow for future agents.

## Current generation pipeline

```text
guide-data.js                         legacy/import source
        |
        |
        v
scripts/generate.mjs                 creates canonical and compact runtime JSON
        |
        +--> data/<guide-id>.json           canonical research data
        |
        +--> data/runtime/<guide-id>.json   browser-facing checklist data
        |
        v
scripts/validate.mjs                 structural, runtime and research warnings
```

Generation is deliberately non-researching. It copies checklist, map, branch and reference-link data from the guide input and emits the compact runtime file.

## Commands

For the current guide:

```text
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```

Source retrieval is not part of guide generation.

`generate.mjs` rebuilds the canonical checklist JSON from the guide input, then emits the compact runtime file. The browser must use the runtime file, not canonical JSON.

`validate.mjs` does not fill content. It reports structural errors, unmapped objectives and branch/source problems, and verifies that runtime data excludes research-only fields.

`build.mjs` currently runs generation followed by validation. It does not fetch sources:

```text
node scripts/build.mjs
```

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
data/<guide-id>.json               canonical guide data and research queue
data/runtime/<guide-id>.json       compact browser-facing guide data
scripts/generate.mjs               JSON generation
scripts/validate.mjs               validation and warning report
scripts/build.mjs                  generation plus validation
guide-data.js                      legacy input used by generation
assets/maps/                       runtime map images
docs/generation.md                 generation details
docs/spec.md                      project specification
```
