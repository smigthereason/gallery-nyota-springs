// Read-only diagnostic: bounded Range GETs, never download the full media library.
// Usage: npm run check:media (all approved photographs and films)
//        npm run check:media -- --videos-only
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const photos = JSON.parse(await readFile(path.join(root, 'data/approved-photos.json'), 'utf8'));
const source = await readFile(path.join(root, 'data/videos.ts'), 'utf8');
const base = source.match(/const mediaBase\s*=\s*"([^"]+)"/)?.[1];
if (!base) throw new Error('Could not read film mediaBase');
const films = [...source.matchAll(/src:\s*`\$\{mediaBase\}\/([^`]+)`/g)].map(m => ({ url: `${base}/${m[1]}`, type: 'video' }));
if (!films.length) throw new Error('No films found');
const queue = [...films, ...(process.argv.includes('--videos-only') ? [] : photos.map(p => ({ url: p.src, type: 'image' })))];
let index = 0, failed = 0, warnings = 0;
async function worker() {
  while (index < queue.length) {
    const item = queue[index++];
    const started = Date.now();
    try {
      const response = await fetch(item.url, { headers: { Range: 'bytes=0-1' }, signal: AbortSignal.timeout(20000) });
      const type = response.headers.get('content-type') || '';
      const range = response.headers.get('content-range') || '';
      const length = range.split('/')[1] || response.headers.get('content-length') || '?';
      await response.body?.cancel();
      if (!response.ok || !type.startsWith(`${item.type}/`)) {
        failed++; console.error(`FAIL ${response.status} ${type} ${item.url}`);
      } else if (item.type === 'video' && (response.status !== 206 || !/^bytes 0-1\/\d+$/.test(range))) {
        warnings++; console.warn(`WARN ${response.status} range=${range || 'missing'} ${item.url}`);
      } else if (item.type === 'video') {
        console.log(`OK ${response.status} ${type} ${length} bytes ${Date.now()-started}ms ${item.url}`);
      }
    } catch (error) {
      failed++; console.error(`FAIL ${item.url}: ${error.message}`);
    }
  }
}
await Promise.all(Array.from({length: 4}, worker));
console.log(`Checked ${queue.length}: ${queue.length-failed-warnings} OK, ${warnings} range warnings, ${failed} failed.`);
if (failed || warnings) process.exitCode = 1;
