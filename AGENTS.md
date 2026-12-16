# Agent instructions

This repository is a data-driven static guide. Follow these rules for every change:

- Read `PROJECT-NOTES.md` before modifying the project.
- Treat `data/elden-ring-superbonk-ng-01.json` as the canonical guide content and research queue.
- Blank objective descriptions are unresolved research tasks. Write reviewed descriptions and acquisition details directly into that JSON.
- Do not add a second review document or move researched content into an untracked sidecar file.
- Keep wiki retrieval build-time only. The browser must load generated JSON and must not scrape third-party pages.
- Run the relevant generation and validation commands after data or pipeline changes.
- Update **all relevant documentation after every change**. At minimum, check `PROJECT-NOTES.md`, `docs/generation.md`, `README.md`, and the JSON `_instructions` field where the workflow or commands have changed.
- Keep documentation accurate to the actual implementation; do not document intended behaviour that does not exist.
- Preserve stable objective IDs, map coordinates, source links and guide-scoped progress keys.
- Do not overwrite researched non-empty objective fields during generation.
- Report unresolved descriptions, source failures and validation warnings rather than hiding them.

Typical verification commands:

```text
node scripts/generate.mjs elden-ring-superbonk-ng-01
node scripts/validate.mjs elden-ring-superbonk-ng-01
```
