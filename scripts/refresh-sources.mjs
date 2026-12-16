import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
const guideId = process.argv[2] || 'elden-ring-superbonk-ng-01';
const limit = Number(process.env.SOURCE_LIMIT || Infinity);
const start = Number(process.env.SOURCE_START || 0);
const delayMs = Number(process.env.SOURCE_DELAY_MS || 1500);
const maxAttempts = Number(process.env.SOURCE_MAX_ATTEMPTS || 5);
const sourceInput = path.join(root, 'guide-data.js');
const cacheDir = path.join(root, 'source-cache', guideId);
const context = { window: {} };
vm.runInNewContext(await fs.readFile(sourceInput, 'utf8'), context);
const urls = [...new Map(context.window.GUIDE_DATA.map(x => [x.wiki, { id: `source-${x.id}`, url: x.wiki }])).values()];
await fs.mkdir(cacheDir, { recursive: true });
const manifestPath = path.join(cacheDir, 'manifest.json');
let manifest = {};
try { manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8')); } catch {}
let fetched = 0;

const selectedUrls = urls.slice(start, start + limit);
for (let index = 0; index < selectedUrls.length; index++) {
  const source = selectedUrls[index];
  const progress = `[${start + index + 1}/${urls.length}]`;
  const wiki = isWikiGg(source.url);
  const cacheFile = path.join(cacheDir, `${source.id}.${wiki ? 'json' : 'html'}`);
  const previous = manifest[source.id];
  if (previous?.url === source.url && previous.status === 'ok' && await exists(cacheFile)) {
    console.log(`${progress} cached ${source.url}`);
    continue;
  }
  if (previous?.url === source.url && previous.status === 'permanent-failed') {
    console.log(`${progress} permanent failure recorded ${source.url}`);
    continue;
  }

  console.log(`${progress} fetching ${source.url}`);
  const result = await fetchWithBackoff(source, wiki);
  if (result.ok) {
    await fs.writeFile(cacheFile, result.body);
    manifest[source.id] = { ...source, status: 'ok', format: wiki ? 'mediawiki-api-json' : 'html', checkedAt: new Date().toISOString(), bytes: Buffer.byteLength(result.body), sha256: crypto.createHash('sha256').update(result.body).digest('hex') };
    fetched++;
    console.log(`${progress} fetched`);
  } else {
    const status = result.permanent ? 'permanent-failed' : 'failed';
    manifest[source.id] = { ...source, status, checkedAt: new Date().toISOString(), error: result.error };
    console.warn(`${progress} source refresh ${status}: ${source.url}: ${result.error}`);
  }
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  await sleep(delayMs + Math.floor(Math.random() * 500));
}
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`Source refresh complete: ${fetched} fetched, ${urls.length} total, cache ${path.relative(root, cacheDir)}`);

async function fetchWithBackoff(source, wiki) {
  const target = wiki ? apiUrl(source.url) : source.url;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(target, { headers: { 'user-agent': 'html-guide-source-refresh/1.0 (build-time; contact repository owner)', accept: wiki ? 'application/json' : 'text/html' }, signal: AbortSignal.timeout(20000) });
      if (response.ok) return { ok: true, body: await response.text() };
      const retryable = response.status === 429 || response.status >= 500;
      if (!retryable || response.status === 404) return { ok: false, permanent: response.status === 404, error: `HTTP ${response.status}` };
      const retryAfter = Number(response.headers.get('retry-after'));
      const wait = Number.isFinite(retryAfter) ? retryAfter * 1000 : Math.min(120000, 5000 * 2 ** (attempt - 1));
      console.warn(`rate/server response ${response.status} for ${source.url}; waiting ${Math.round(wait / 1000)}s before retry ${attempt}/${maxAttempts}`);
      await sleep(wait + Math.floor(Math.random() * 2000));
    } catch (error) {
      if (attempt === maxAttempts) return { ok: false, error: String(error.message || error) };
      await sleep(Math.min(120000, 5000 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 2000));
    }
  }
  return { ok: false, error: 'retry limit reached' };
}

function isWikiGg(url) { return new URL(url).hostname === 'eldenring.wiki.gg'; }
function apiUrl(url) {
  const page = decodeURIComponent(new URL(url).pathname.replace(/^\/wiki\//, ''));
  return `https://eldenring.wiki.gg/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json`;
}
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function exists(file) { try { await fs.access(file); return true; } catch { return false; } }
