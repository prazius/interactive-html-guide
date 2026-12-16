# Elden Ring guide

A static, data-driven Elden Ring checklist with maps, quest branches, progress tracking and reference links. It runs in a browser and needs no server or database.

## Use it

Open `index.html` through a static host, then use the guide URL:

`/?guide=elden-ring-superbonk-ng-01`

Tick objectives as you complete them. Progress is saved in the browser. Click a checklist item or map pin to move between the list and map; use the reference link for detailed external information.

## Generate and validate

Guide input is converted into canonical data and a small browser-facing runtime file:

```text
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```

Or run both through:

```text
node scripts/build.mjs
```

The browser loads only `data/runtime/<guide-id>.json`. Do not edit generated runtime files manually.

## Deploy

The repository can be deployed as-is from its root to GitHub Pages, Cloudflare Pages or any other static host. No build command is required for deployment.

## Main files

- `index.html`, `app.js`, `styles.css` — browser application
- `guide-data.js` — guide input used by generation
- `data/<guide-id>.json` — generated canonical guide data
- `data/runtime/<guide-id>.json` — generated browser data
- `assets/maps/` — map images
- `scripts/` — generation, validation and build commands
- `docs/` — additional technical notes
