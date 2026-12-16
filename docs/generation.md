# Guide data generation

The browser never scrapes wiki pages. Source lookup is a build-time operation that produces canonical research JSON and a separate compact runtime JSON consumed by `index.html`. The runtime file contains only checklist, map, branch and reference-link data; descriptions, acquisition metadata and source notes are deliberately excluded.

## Pipeline

```text
guide-data.js
  -> scripts/generate.mjs
  -> data/<guide-id>.json (canonical research data)
  -> data/runtime/<guide-id>.json (compact browser data)
  -> scripts/validate.mjs
  -> static browser UI
```

Generate and validate with:

```text
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```

Generation is deliberately non-researching. It emits the canonical checklist JSON and `data/runtime/<guide-id>.json`. The runtime file contains only fields required by the browser and must never be edited manually. The browser must not load canonical JSON.
