# Superbonk guide

Static Elden Ring guide for deployment with GitHub Pages or Cloudflare Pages.

## Deploy with GitHub Pages

1. Create a GitHub repository and push this directory.
2. In **Settings → Pages**, choose **Deploy from a branch**.
3. Select `main` and `/ (root)`.
4. Open the published URL. `index.html` is the site entry point.

A custom domain can be attached in the Pages settings. Cloudflare may remain the DNS provider.

## Deploy with Cloudflare Pages

Create a Pages project from the GitHub repository with no build command and `/` as the output directory. Attach the domain in the project settings.

## Repository layout

- `index.html` — page structure and content
- `styles.css` — guide styling
- `app.js` — progress, map and interaction logic
- `guide-data.js` — checklist data
- `assets/maps/` — runtime map assets
- `docs/` — diagnostics and generation instructions
- `source-assets/` — source-only large assets, not required at runtime
