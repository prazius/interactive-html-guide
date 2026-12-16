import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const guideId = process.argv[2] || 'elden-ring-superbonk-ng-01';
if (!guideId) throw new Error('A guide ID is required.');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'guide-data.js'), 'utf8'), context);
const source = context.window.GUIDE_DATA;
const calibratedCoordinates = new Map();
const mapPanels = readJson(path.join(root, 'assets', 'maps', 'panels.json'), []);
for (const mapId of ['base', 'under', 'dlc']) {
  const coordinateData = readJson(path.join(root, 'assets', 'maps', 'coordinates', `${mapId}.json`), { coordinates: [] });
  for (const coordinate of coordinateData.coordinates || []) calibratedCoordinates.set(coordinate.id, { mapId, panelId: coordinate.panelId, x: coordinate.x, y: coordinate.y });
}
const sourceIds = new Map();
const sources = [];
const defaultInstructions = 'Canonical guide data for the checklist and map. The browser uses the compact generated file data/runtime/<guide-id>.json. Descriptions, acquisition prose and source retrieval are not part of this guide. Run node scripts/generate.mjs <guide-id> and node scripts/validate.mjs <guide-id> after changing the guide input.';
const objectives = source.map((item) => {
  const sourceId = `source-${item.id}`;
  if (!sourceIds.has(item.wiki)) {
    sourceIds.set(item.wiki, sourceId);
    sources.push({ id: sourceId, url: item.wiki, kind: 'item-reference' });
  }
  const scope = item.map === 'dlc' ? 'dlc' : 'base';
  return {
    id: item.id, code: item.code, chapter: item.chapter, scope,
    category: item.category, title: item.title, quantity: item.qty ?? 1,
    optional: !!item.optional, branch: item.branch ?? null,
    checkpoint: item.grace || '',
    map: calibratedCoordinates.has(item.id)
      ? { ...calibratedCoordinates.get(item.id), precision: item.waypoint ? 'approximate' : 'exact', markerId: item.marker ?? null }
      : item.xy ? { mapId: item.map, x: item.xy[0], y: item.xy[1], precision: item.waypoint ? 'approximate' : 'exact', markerId: item.marker ?? null } : null,
    sources: [sourceIds.get(item.wiki)],
    order: item.order ?? 0,
    colour: item.sub || '_'
  };
});
const guide = {
  _instructions: defaultInstructions,
  schemaVersion: 1, guideId, contentRevision: 1, game: 'Elden Ring', edition: 'base and Shadow of the Erdtree',
  title: 'Superbonk', defaultScope: 'base',
  description: 'A heavy strike weapon run. No compulsory incantations, no small melee weapons.',
  sources, maps: [
    { id: 'base', path: 'assets/maps/base.webp', attribution: 'Map asset supplied with this guide' },
    { id: 'under', path: 'assets/maps/under.webp', attribution: 'Map asset supplied with this guide' },
    { id: 'dlc', path: 'assets/maps/dlc.webp', attribution: 'Map asset supplied with this guide' }
  ],
  chapters: Array.from(new Set(objectives.map(x => x.chapter))).sort((a, b) => a - b).map(chapter => ({ id: String(chapter), number: chapter, title: chapter === 0 ? 'Limgrave and early route' : chapter < 21 ? `Chapter ${chapter + 1}` : 'Shadow of the Erdtree finale', description: '' })),
  branches: { alexander: ['early', 'duel'], millicent: ['assist', 'challenge'], hornsent: ['leda', 'assist', 'neither'], ansbach: ['leda', 'assist', 'neither'] },
  objectives
};
fs.mkdirSync(path.join(root, 'data', 'runtime'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', `${guideId}.json`), JSON.stringify(guide, null, 2) + '\n');
const runtime = {
  schemaVersion: 1, guideId, contentRevision: guide.contentRevision, game: guide.game, edition: guide.edition,
  title: guide.title, defaultScope: guide.defaultScope, description: guide.description,
  maps: guide.maps.map(({ id, path }) => ({ id, path })), mapPanels, chapters: guide.chapters, branches: guide.branches,
  sources: guide.sources.map(({ id, url }) => ({ id, url })),
  objectives: guide.objectives.map(({ id, code, chapter, scope, category, title, optional, branch, checkpoint, map, sources, order, colour }) => ({ id, code, chapter, scope, category, title, optional, branch, checkpoint, map, sources, order, colour }))
};
fs.writeFileSync(path.join(root, 'data', 'runtime', `${guideId}.json`), JSON.stringify(runtime) + '\n');
fs.writeFileSync(path.join(root, 'data', 'guides.json'), JSON.stringify([{ guideId, title: guide.title, game: guide.game, edition: guide.edition, defaultScope: guide.defaultScope, path: `data/${guideId}.json`, runtimePath: `data/runtime/${guideId}.json` }], null, 2) + '\n');
console.log(`Generated ${objectives.length} objectives, ${sources.length} sources and runtime data for ${guideId}`);

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
