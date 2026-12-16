# Guide data generation

The browser never scrapes wiki pages. Source lookup is a build-time operation that produces the JSON consumed by `index.html`.

## Pipeline

```text
guide-data.js
  -> scripts/refresh-sources.mjs
  -> source-cache/<guide-id>/{source-id}.json (wiki.gg API) or {source-id}.html (other sources)
  -> scripts/generate.mjs
  -> data/<guide-id>.json
  -> scripts/validate.mjs
  -> static browser UI
```

Refresh sources with:

```text
node scripts/refresh-sources.mjs elden-ring-superbonk-ng-01
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```

`refresh-sources.mjs` is deliberately separate from generation. For wiki.gg it uses the MediaWiki API rather than fetching full HTML pages. It caches successful responses, records failures in `source-cache/<guide-id>/manifest.json`, honours `Retry-After`, retries transient 429/5xx/network failures with exponential backoff, records 404s as permanent failures, identifies itself, and waits between requests. Never run parallel source refreshes or bypass the cache. Set `SOURCE_LIMIT=10` for a small test run; use `SOURCE_DELAY_MS` only to increase the delay, not to reduce it. Do not commit cached source data until the source's redistribution terms have been checked.

The generated guide JSON is also the review document. The generator preserves any existing non-empty `description` and `acquisition` fields for matching objective IDs, then uses legacy notes or cached extraction only for blank fields. An agent can therefore fill a blank directly in `data/<guide-id>.json`; later generation will preserve that work. For wiki.gg API responses, extraction reads the Acquisition section from cached wikitext. Extraction is intentionally conservative; it is a candidate generator, not an assertion that arbitrary wiki prose is trustworthy.

Example override:

```json
{
  "mg-165627": {
    "description": "Found on a corpse south of Forlorn Hound Evergaol.",
    "acquisition": {
      "method": "pickup",
      "location": "South of Forlorn Hound Evergaol",
      "requirements": ["Reach the cliff south of the evergaol"],
      "warnings": []
    }
  }
}
```

A future agent improving extraction should add site-specific selectors and tests rather than making the regular expression more heroic. Blank descriptions are the review queue. The generated JSON remains the only runtime content source.
