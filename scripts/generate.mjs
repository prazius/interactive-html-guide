import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const guideId = process.argv[2] || 'elden-ring-superbonk-ng-01';
if (guideId !== 'elden-ring-superbonk-ng-01') throw new Error(`Unknown guide: ${guideId}`);
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'guide-data.js'), 'utf8'), context);
const source = context.window.GUIDE_DATA;
const calibratedCoordinates = new Map();
for (const mapId of ['base', 'under', 'dlc']) {
  const file = path.join(root, 'assets', 'maps', 'coordinates', `${mapId}.json`);
  const coordinateData = readJson(file, { coordinates: [] });
  for (const coordinate of coordinateData.coordinates || []) calibratedCoordinates.set(coordinate.id, { mapId, x: coordinate.x, y: coordinate.y });
}
const sourceIds = new Map();
const sources = [];
const cacheDir = path.join(root, 'source-cache', guideId);
const manifest = readJson(path.join(cacheDir, 'manifest.json'), {});
const existingGuide = readJson(path.join(root, 'data', `${guideId}.json`), {});
const existingObjectives = new Map((existingGuide.objectives || []).map(x => [x.id, x]));
const defaultInstructions = 'Canonical guide data and research queue. Research blank or generic descriptions from cached build-time sources, writing reviewed descriptions and acquisition fields directly into this JSON. For wiki.gg, use node scripts/refresh-sources.mjs, which uses the MediaWiki API with caching, delays, Retry-After handling and exponential backoff; never scrape wiki HTML, run parallel requests or bypass the cache. Then run node scripts/generate.mjs elden-ring-superbonk-ng-01 and node scripts/validate.mjs elden-ring-superbonk-ng-01. Generation preserves existing non-empty objective fields.';
const objectives = source.map((item) => {
  const sourceId = `source-${item.id}`;
  if (!sourceIds.has(item.wiki)) {
    sourceIds.set(item.wiki, sourceId);
    sources.push({ id: sourceId, url: item.wiki, kind: 'item-reference', checkedAt: manifest[sourceId]?.checkedAt || null, revision: manifest[sourceId]?.sha256 || null, notes: manifest[sourceId]?.status === 'failed' ? `Refresh failed: ${manifest[sourceId].error}` : 'Imported from the original guide data; review description when refreshing sources.' });
  }
  const scope = item.map === 'dlc' ? 'dlc' : 'base';
  const existing = existingObjectives.get(item.id) || {};
  const extracted = readCandidate(`source-${item.id}`);
  const description = (existing.description && !isGenericDescription(existing.description)) ? existing.description : (isGenericDescription(item.note) ? '' : item.note) || extracted || '';
  const acquisition = existing.acquisition || { method: 'pickup', location: item.grace || '', requirements: [], warnings: description ? [] : ['Description requires source review.'] };
  return {
    id: item.id, code: item.code, chapter: item.chapter, scope,
    category: item.category, title: item.title, quantity: item.qty ?? 1,
    optional: !!item.optional, branch: item.branch ?? null,
    checkpoint: item.grace || '',
    description,
    acquisition,
    manualOverride: existing.manualOverride || undefined,
    map: calibratedCoordinates.has(item.id)
      ? { ...calibratedCoordinates.get(item.id), precision: item.waypoint ? 'approximate' : 'exact', markerId: item.marker ?? null }
      : item.xy ? { mapId: item.map, x: item.xy[0], y: item.xy[1], precision: item.waypoint ? 'approximate' : 'exact', markerId: item.marker ?? null } : null,
    sources: [sourceIds.get(item.wiki)],
    order: item.order ?? 0,
    colour: item.sub || '_'
  };
});
const guide = {
  _instructions: existingGuide._instructions || defaultInstructions,
  ...(existingGuide.researchPolicy ? { researchPolicy: existingGuide.researchPolicy } : {}),
  schemaVersion: 1, guideId, contentRevision: 1, game: 'Elden Ring', edition: 'base and Shadow of the Erdtree',
  title: 'Superbonk', defaultScope: 'base',
  description: 'A heavy strike weapon run. No compulsory incantations, no small melee weapons.',
  sources, maps: [
    { id: 'base', path: 'assets/maps/base.webp', attribution: 'Map asset supplied with this guide' },
    { id: 'under', path: 'assets/maps/under.webp', attribution: 'Map asset supplied with this guide' },
    { id: 'dlc', path: 'assets/maps/dlc.webp', attribution: 'Map asset supplied with this guide' }
  ],
  chapters: Array.from(new Set(objectives.map(x => x.chapter))).sort((a,b)=>a-b).map(chapter => ({ id: String(chapter), number: chapter, title: chapter === 0 ? 'Limgrave and early route' : chapter < 21 ? `Chapter ${chapter + 1}` : 'Shadow of the Erdtree finale', description: '' })),
  branches: { alexander: ['early', 'duel'], millicent: ['assist', 'challenge'], hornsent: ['leda', 'assist', 'neither'], ansbach: ['leda', 'assist', 'neither'] },
  objectives
};
fs.mkdirSync(path.join(root, 'data'), { recursive: true });
fs.writeFileSync(path.join(root, 'data', `${guideId}.json`), JSON.stringify(guide, null, 2) + '\n');
fs.writeFileSync(path.join(root, 'data', 'guides.json'), JSON.stringify([{ guideId, title: guide.title, game: guide.game, edition: guide.edition, defaultScope: guide.defaultScope, path: `data/${guideId}.json` }], null, 2) + '\n');
console.log(`Generated ${objectives.length} objectives and ${sources.length} sources for ${guideId}`);

function readJson(file, fallback) { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } }
function isGenericDescription(note = '') {
  return /Locations Inventory Game Versions Nightreign Characters Locations Bosses wiki\.?/i.test(note)
    || /^\s*Use only on compatible infusable weapons; check class restrictions\.?\s*$/i.test(note)
    || /^\s*Defeat this boss\.?\s*$/i.test(note)
    || /^\s*Defeat this boss\.\s*$/i.test(note)
    || /^\s*Collect all pieces of the named set where applicable; if an enemy drop, farm until complete\.\s*$/i.test(note)
    || /^Check actual Divine Beast Helm and Divine Beast Warrior armor drops in Enir-Ilim; see final chapter\\.?$/i.test(note)
    || /^Complete the relevant follower quest and final encounter; collect after Promised Consort Radahn\. Earlier locations shown in source data are quest waypoints\.?$/i.test(note);
}
function readCandidate(sourceId) {
  const apiFile = path.join(cacheDir, `${sourceId}.json`);
  if (fs.existsSync(apiFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(apiFile, 'utf8'));
      const wikitext = data.parse?.wikitext?.['*'] || '';
      const acquisition = wikitext.match(/==+\s*Acquisition\s*==+([\s\S]*?)(?=\n==|$)/i)?.[1] || '';
      const bullet = acquisition.match(/\*+\s*(.+)/)?.[1] || '';
      return bullet.replace(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, '$1').replace(/'{2,}/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    } catch { return ''; }
  }
  const file = path.join(cacheDir, `${sourceId}.html`);
  if (!fs.existsSync(file)) return '';
  const html = fs.readFileSync(file, 'utf8');
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  const match = text.match(/(?:acquisition|location|obtained|where to find)[^.!?]{20,280}[.!?]/i);
  return match ? match[0].trim() : '';
}
