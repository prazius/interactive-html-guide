# Superbonk guide

Static Elden Ring guide for deployment with GitHub Pages or Cloudflare Pages.

## Deploy with GitHub Pages

1. Create a GitHub repository and push this directory.
2. In **Settings → Pages**, choose **Deploy from a branch**.
3. Select `main` and `/ (root)`.
4. Open the published URL. `index.html` is the site entry point.

A custom domain can be attached in the Pages settings. Cloudflare may remain the DNS provider.

## Regenerating guide data

See [`docs/generation.md`](docs/generation.md). In short, refresh cached sources through the rate-limited build-time retriever, generate the canonical JSON, then validate it. wiki.gg retrieval uses its MediaWiki API with caching and backoff; do not bombard the site with parallel or rapid requests. The published UI only loads that generated JSON; it does not scrape third-party pages.

## Deploy with Cloudflare Pages

Create a Pages project from the GitHub repository with no build command and `/` as the output directory. Attach the domain in the project settings.

## Repository layout

- `index.html` — page structure and content
- `styles.css` — guide styling
- `app.js` — shared loader, renderer, progress and map logic
- `data/guides.json` — guide catalogue
- `data/<guide-id>.json` — canonical generated guide data
- `guide-data.js` — legacy import source for generation
- `scripts/` — Node generation, source refresh, validation and build commands
- `source-cache/` — local build-time source cache (do not publish blindly)
- `assets/maps/` — runtime map assets
- `docs/` — diagnostics and generation instructions
- `source-assets/` — source-only large assets, not required at runtime
