import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const requested = process.argv[2] || 'all';
const catalogue = JSON.parse(fs.readFileSync(path.join(root, 'data', 'guides.json'), 'utf8'));
const guides = requested === 'all' ? catalogue : catalogue.filter(x => x.guideId === requested);
if (!guides.length) throw new Error(`Unknown guide: ${requested}`);
const categories = new Set(['Weapon','Quest','Talisman','Golden Seed','Crafting','Spirit','Armour','Ash','Boss','Progression','Shield','Upgrade','Tear','Sacred Tear','Fragment']);
for (const meta of guides) {
  const guide = JSON.parse(fs.readFileSync(path.join(root, meta.path), 'utf8'));
  const runtimePath = meta.runtimePath || `data/runtime/${meta.guideId}.json`;
  const runtime = JSON.parse(fs.readFileSync(path.join(root, runtimePath), 'utf8'));
  const fail = (message) => { throw new Error(`${meta.guideId}: ${message}`); };
  if (runtime.schemaVersion !== 1 || runtime.guideId !== meta.guideId) fail('invalid runtime schema or guide ID');
  if (!Array.isArray(runtime.objectives) || runtime.objectives.length !== guide.objectives.length) fail('runtime objective count does not match canonical data');
  if (runtime.objectives.some(x => 'description' in x || 'acquisition' in x || 'manualOverride' in x)) fail('runtime data contains research-only fields');
  if (guide.schemaVersion !== 1 || guide.guideId !== meta.guideId) fail('invalid schema or guide ID');
  const ids = new Set(), sourceIds = new Set(guide.sources.map(x => x.id));
  const mapIds = new Set(guide.maps.map(x => x.id));
  const panelIds = new Set((runtime.mapPanels || []).map(x => x.id));
  const branchNames = new Set(Object.keys(guide.branches || {}));
  const counts = {}, warnings = [];
  for (const x of guide.objectives) {
    if (!x.id || ids.has(x.id)) fail(`duplicate or missing objective ID: ${x.id}`); ids.add(x.id);
    if (!x.title || !Number.isInteger(x.quantity) || x.quantity < 1) fail(`invalid objective: ${x.id}`);
    if (!categories.has(x.category)) fail(`invalid category on ${x.id}: ${x.category}`);
    if (!['base','dlc','shared'].includes(x.scope)) fail(`invalid scope on ${x.id}`);
    if (x.branch && (!branchNames.has(x.branch[0]) || !guide.branches[x.branch[0]].includes(x.branch[1]))) fail(`broken branch on ${x.id}`);
    if (!Array.isArray(x.sources) || x.sources.some(id => !sourceIds.has(id))) fail(`missing source on ${x.id}`);
    for (const source of x.sources.map(id => guide.sources.find(s => s.id === id))) if (!/^https?:\/\//.test(source.url)) fail(`malformed URL on ${x.id}`);
    if (x.map) {
      if (!mapIds.has(x.map.mapId)) fail(`unregistered map on ${x.id}`);
      if (![x.map.x, x.map.y].every(Number.isFinite) || !x.map.precision) fail(`invalid map reference on ${x.id}`);
      if (!x.map.panelId || !panelIds.has(x.map.panelId)) fail(`unregistered map panel on ${x.id}`);
    } else warnings.push(`unmapped: ${x.id}`);
    if ('description' in x || 'acquisition' in x || 'manualOverride' in x) fail(`research-only fields must not be generated: ${x.id}`);
    counts[x.category] = (counts[x.category] || 0) + 1;
  }
  console.log(JSON.stringify({ guide: meta.guideId, objectives: guide.objectives.length, sources: guide.sources.length, unmapped: warnings.filter(x => x.startsWith('unmapped')).length, optional: guide.objectives.filter(x => x.optional).length, branches: guide.objectives.filter(x => x.branch).length, categories: counts, warnings }, null, 2));
}
