# Hosted data-driven game guide

## Status

Draft specification. This replaces the original single-file/offline delivery model.

The application is served from GitHub Pages. Guide content is generated locally, committed to the repository, and loaded by one shared browser UI.

## Goals

- Keep guide content separate from presentation and application logic.
- Keep the browser checklist compact, with map coordinates and reference links instead of embedded prose.
- Support multiple guides without copying the UI or renderer.
- Preserve map navigation, filtering, branching, progress tracking and source links.
- Make local generation repeatable, validated and auditable.
- Keep the published site static: no server, database, API key or runtime scraping.

## Deliberate changes from the research prompt

The existing prompt remains the content and research baseline, especially its requirements for:

- scope questionnaires and explicit player requirements;
- exhaustive versus curated categories;
- dependency-aware chronological routes;
- stable objective IDs;
- source links and uncertainty reporting;
- map calibration, marker provenance and attribution;
- branch handling and completion audits.

The following original delivery requirements are replaced:

- A single downloadable self-contained HTML file is no longer required.
- `file://` and fully offline operation are no longer requirements.
- Required data need not be embedded in the HTML.
- Browser-side fetching of guide data is allowed, but browser-side scraping of reference pages is not.
- Local generation may use a build script and external tools available on this machine.

## Published architecture

```text
index.html                 Shared application shell
app.js                     UI, rendering, maps and progress behaviour
styles.css                 Shared presentation
assets/maps/               Shared or guide-specific map assets
data/guides.json           Guide catalogue and metadata
data/<guide-id>.json      Canonical published guide data
scripts/                   Local generation and validation tools
docs/spec.md               This specification
docs/                       Research and generation documentation
```

The application selects a guide using a query parameter, for example:

```text
/?guide=elden-ring-ng01
```

The application should open directly into the default guide. A guide may still be selected with a query parameter for future expansion, for example `/?guide=elden-ring-ng01`, but no guide-switching UI is required in this phase. Unknown guide IDs must produce a clear error rather than silently loading another guide.

Only the selected guide's compact runtime JSON should be loaded. Canonical research JSON is build-time input and must not be sent to the browser. The page should show a loading state until that JSON has loaded and passed validation; guide controls must remain disabled before then. The shared shell and assets should be cacheable. A guide may reference map assets shared by other guides; the manifest must make those paths explicit.

## Why one UI is preferred

Seven generated pages would work, but would duplicate the shell, markup conventions and application code. Every UI change would need to be regenerated into seven documents, and the current HTML already duplicates data in both markup and `guide-data.js`.

One shell plus one JSON file per guide gives the same static-hosting simplicity while allowing:

- independent guide updates;
- browser caching of the UI;
- smaller initial downloads when only one guide is selected;
- one renderer and one persistence implementation;
- future guide selection without redesigning the application.

The first release has one default guide and no guide-selection control. The architecture should not make adding a second guide difficult, but it should not build UI for a requirement that does not yet exist.

The renderer will create a compact checklist and map overlays from validated runtime data. It must not assume that cards exist before the selected guide has loaded.

## Canonical data model

The JSON file is the source of published guide content. Generated HTML is no longer the content store.

A guide contains at least:

```json
{
  "schemaVersion": 1,
  "guideId": "elden-ring-ng01",
  "contentRevision": 1,
  "game": "Elden Ring",
  "edition": "base and Shadow of the Erdtree",
  "title": "Superbonk",
  "defaultScope": "base", 
  "description": "...",
  "sources": [],
  "maps": [],
  "chapters": [],
  "objectives": []
}
```

Each objective should contain:

```json
{
  "id": "mg-165627",
  "code": "01.01",
  "chapter": 1,
  "scope": "base",
  "category": "Weapon",
  "title": "Large Club",
  "quantity": 1,
  "optional": false,
  "branch": null,
  "checkpoint": "Agheel Lake South",
  "map": {
    "mapId": "base",
    "x": 0.3871505,
    "y": 0.8585005,
    "precision": "exact",
    "markerId": 165627
  },
  "sources": ["elden-ring-wiki-large-club"]
}
```

Stable objective IDs are the only progress keys. Display codes may change without transferring completion to a different objective. Unknown objective IDs must remain visible in import diagnostics and backups.

## Reference links

The published data retains source IDs and URLs only. Users can open the linked external page when they need detailed acquisition information. No source retrieval, prose extraction or research review is performed by generation.

## Local generation pipeline

The generator is implemented in Node and emits both canonical and compact runtime data:

```text
node scripts/generate.mjs <guide-id>
node scripts/validate.mjs <guide-id>
node scripts/build.mjs
```

The pipeline reads the guide input, validates map and reference identifiers, writes `data/<guide-id>.json`, writes `data/runtime/<guide-id>.json`, and updates `data/guides.json`. The browser loads only the runtime file. Runtime data must not contain descriptions, acquisition metadata or research notes.

The published browser does not depend on any third-party site being online and does not scrape third-party pages. Structural errors fail validation; unmapped objectives and branch/source issues are reported as warnings.

## UI requirements

The shared UI must provide:

- a stable default guide loaded directly on entry;
- query-parameter guide selection for future use, without a guide-switching UI in this phase;
- a loading state until selected JSON has loaded and passed validation;
- table of contents and chapter navigation;
- map panels with verified layers and markers;
- objective cards and map markers rendered dynamically from JSON;
- a `hide completed` control;
- default hiding of objectives whose scope is `dlc` when the active guide scope is `base`;
- chapter and overall progress;
- reference links, without exposing extraction metadata in normal cards;
- branch choices and locked-route explanations;
- end-of-guide collection audits;
- loading, validation and error states;
- accessible labels, keyboard operation and sensible mobile behaviour.

The existing visual layout is the design baseline. No new filtering system, guide dashboard or configurable layout is required. Scope must be explicit in the data as `base`, `dlc` or `shared`; it must not be inferred from chapter numbers or titles.

The map implementation must retain the prompt's requirements for correct coordinate calibration, independent map zoom/pan, marker-to-card navigation, return-to-marker behaviour and explicit handling of unmapped or approximate locations.

## Progress and persistence

Progress remains local to the browser. The existing hardened local-first model is retained, with these rules:

- Namespace progress by game and stable `guideId`.
- Preserve schema version and content revision.
- Merge per-objective version stamps, including unchecked values.
- Keep unknown objective IDs during import and migration.
- Reconcile localStorage and IndexedDB independently.
- Export/import JSON backups.
- Never reset progress merely because a guide JSON changed.
- Provide an explicit migration map when objective IDs are intentionally replaced.

Because the application is hosted, JSON loading must not overwrite progress from another guide. Progress is scoped per guide even though only one guide is exposed in the initial UI. Loading a guide must complete validation before enabling its controls.

## Validation requirements

Build validation must fail for:

- duplicate objective IDs or guide IDs;
- missing required fields;
- invalid category names;
- broken branch references;
- map references without a registered map;
- mapped objectives without coordinate precision/source information;
- source IDs that do not exist;
- malformed URLs;
- duplicate or conflicting reward records;
- invalid quantities or completion semantics.

It should warn, rather than fail, for:

- generic fallback descriptions;
- missing optional map coordinates;
- source pages not recently checked;
- approximate waypoints;
- unresolved or manually excluded candidates.

A report should include objective totals, source coverage, generic-description count, unmapped count, optional count, branch count and category totals.

## Migration from the current repository

The current `guide-data.js` becomes an input/import source for the first canonical JSON conversion. Existing stable IDs, coordinates, marker IDs, references, branches and progress namespace must be preserved.

The current static card markup in `index.html` should be removed from the long-term source of truth. The first implementation may retain a generated fallback while the renderer is migrated, but generated markup must not be edited manually.

The current `app.js` must be changed from:

```text
window.GUIDE_DATA -> query existing DOM -> attach behaviour
```

to:

```text
select guide -> fetch JSON -> validate -> render DOM -> attach behaviour
```

## Suggested implementation order

1. Define the JSON schema, including explicit `base`, `dlc` and `shared` scope values.
2. Convert the existing guide data without changing visible behaviour.
3. Add the Node loader, validation commands and generated-data checks.
4. Add the default-guide JSON loader with query-parameter support and loading/error states.
5. Refactor rendering so cards, chapters and map markers are generated dynamically.
6. Preserve and test guide-scoped progress persistence.
7. Generate compact runtime JSON without research-only fields.
8. Remove obsolete static card markup and unused compatibility code.
10. Add additional guides only when there is an actual requirement for them.

## Acceptance criteria

The initial implementation is complete when:

- the default guide loads directly through the shared GitHub Pages UI;
- a query-parameter guide ID is accepted for future guides;
- only the selected guide's compact runtime data is requested;
- the page waits for successful JSON validation before enabling controls;
- all current guide objectives render dynamically from validated JSON;
- map pins and cards retain bidirectional navigation;
- the `hide completed` control works;
- base/shared scope is shown by default and DLC objectives are hidden unless the active scope enables them;
- existing progress survives the migration;
- reference links remain visible without embedding external descriptions;
- the Node build regenerates canonical and runtime output from unchanged inputs;
- validation catches broken IDs, sources, branches and map references;
- no runtime scraping or server-side feature is required.
