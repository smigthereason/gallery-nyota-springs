// Workstation-only, read-only against WordPress. Never resize or use curation JPEGs.
import { readFile, writeFile, mkdir, rename, stat, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'data/photo-delivery-hd.json');
const cache = path.resolve(process.argv.find(a => a.startsWith('--cache-dir='))?.slice('--cache-dir='.length) || path.join(homedir(), 'Downloads', 'nyota-original-photos'));
const verify = process.argv.includes('--verify');
const refresh = process.argv.includes('--refresh');
const quality = 95;
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const digest = value => createHash('sha256').update(value).digest('hex');
const exists = async file => !!(await stat(file).catch(error => { if (error.code === 'ENOENT') return null; throw error; }))?.isFile();
const disk = url => path.join(root, 'public', url.slice(1));
const formatExt = { jpeg: 'jpg', png: 'png', webp: 'webp' };
let sharp;
try { sharp = require('sharp'); } catch (error) {
  throw new Error('sharp is required for workstation photo preparation. Run npm install --include=optional (or install sharp as a dev dependency if absent).', { cause: error });
}
const photos = await readJson(path.join(root, 'data/approved-photos.json'));
const previous = await readJson(manifestPath);
if (!Array.isArray(photos) || photos.length === 0 || new Set(photos.map(p => p.src)).size !== photos.length) throw new Error('Invalid or duplicate approved-photo list');
if (verify && refresh) throw new Error('--verify and --refresh are incompatible');

function validatePhoto(photo) {
  const url = new URL(photo.src);
  if (url.origin !== 'https://nyotasprings.com' || url.username || url.password || !url.pathname.startsWith('/wp-content/uploads/') || !/\.(jpe?g|png|webp)$/i.test(url.pathname) || !Number.isInteger(photo.width) || !Number.isInteger(photo.height) || photo.width <= 0 || photo.height <= 0) throw new Error(`Invalid approved photo: ${photo.src}`);
}
function displaySize(metadata) {
  const swap = [5, 6, 7, 8].includes(metadata.orientation);
  return { width: swap ? metadata.height : metadata.width, height: swap ? metadata.width : metadata.height };
}
async function inspect(file, photo) {
  const metadata = await sharp(file, { failOn: 'warning' }).metadata();
  const { width, height } = displaySize(metadata);
  if (!formatExt[metadata.format] || (metadata.pages || 1) !== 1 || width !== photo.width || height !== photo.height) {
    throw new Error(`Resolution/format mismatch for ${photo.src}: got ${width}x${height} ${metadata.format}, expected ${photo.width}x${photo.height}. Verify the WordPress original; no upscaling performed.`);
  }
  return metadata;
}
async function verifyEntry(photo, entry) {
  const key = digest(photo.src).slice(0, 24);
  if (!entry || entry.width !== photo.width || entry.height !== photo.height || typeof entry.path !== 'string' || !new RegExp(`^/media-delivery/photos-hd/${key}-[a-f0-9]{16}\\.(webp|jpg|png)$`).test(entry.path)) throw new Error(`Missing/invalid native-resolution mapping: ${photo.src}`);
  const file = disk(entry.path);
  const metadata = await inspect(file, photo);
  const bytes = await readFile(file);
  const sha256 = digest(bytes);
  if (entry.bytes !== bytes.length || entry.sha256 !== sha256 || !entry.path.endsWith(`-${sha256.slice(0, 16)}.${formatExt[metadata.format]}`)) throw new Error(`Checksum or format mismatch: ${entry.path}`);
  return entry;
}
async function prepare(photo) {
  validatePhoto(photo);
  if (verify) return verifyEntry(photo, previous.photos[photo.src]);
  if (!refresh && previous.photos[photo.src]) {
    try { return await verifyEntry(photo, previous.photos[photo.src]); } catch (error) { console.warn(`Rebuilding ${photo.filename}: ${error.message}`); }
  }
  const key = digest(photo.src).slice(0, 24);
  const original = path.join(cache, `${key}-original`);
  if (refresh || !(await exists(original))) {
    const temporary = `${original}.part`;
    await rm(temporary, { force: true });
    await run('curl', ['--http1.1', '--fail', '--location', '--proto', '=https', '--proto-redir', '=https', '--silent', '--show-error', '--retry', '4', '--retry-all-errors', '--connect-timeout', '15', '--max-time', '180', '--speed-limit', '1024', '--speed-time', '40', '--output', temporary, photo.src]);
    await inspect(temporary, photo);
    await rename(temporary, original);
  }
  const metadata = await inspect(original, photo);
  const originalBytes = await readFile(original);
  // auto-orient + preserve the native display dimensions. No resize, crop,
  // sharpening or upscaling. Convert to standard sRGB for browser consistency.
  const encoded = await sharp(original, { failOn: 'warning' }).rotate().toColourspace('srgb')
    .webp({ quality, alphaQuality: 100, smartSubsample: true, effort: 5 }).toBuffer();
  // Keep original bytes when the WebP would not save space.
  const useWebp = encoded.length < originalBytes.length;
  const bytes = useWebp ? encoded : originalBytes;
  const sha256 = digest(bytes);
  const extension = useWebp ? 'webp' : formatExt[metadata.format];
  const url = `/media-delivery/photos-hd/${key}-${sha256.slice(0, 16)}.${extension}`;
  const file = disk(url);
  if (!(await exists(file)) || digest(await readFile(file)) !== sha256) {
    await writeFile(`${file}.tmp`, bytes);
    await inspect(`${file}.tmp`, photo);
    await rename(`${file}.tmp`, file);
  }
  const entry = { path: url, width: photo.width, height: photo.height, bytes: bytes.length, sha256 };
  return verifyEntry(photo, entry);
}

if (!verify) {
  await mkdir(cache, { recursive: true });
  await mkdir(disk('/media-delivery/photos-hd/'), { recursive: true });
}
for (const photo of photos) validatePhoto(photo);
if (verify && Object.keys(previous.photos).length !== photos.length) throw new Error('HD manifest does not cover exactly the approved photographs');
const results = new Array(photos.length);
const failures = [];
let cursor = 0, completed = 0;
// Three concurrent jobs, bounded memory/network pressure. Each original is cached
// outside Git; after interruption rerun to reuse completed downloads.
await Promise.all(Array.from({ length: Math.min(3, photos.length) }, async () => {
  while (cursor < photos.length) {
    const index = cursor++;
    const photo = photos[index];
    try {
      results[index] = await prepare(photo);
      completed++;
      if (completed % 25 === 0 || completed === photos.length) console.log(`Native-resolution photos: ${completed}/${photos.length}`);
    } catch (error) {
      failures.push(`${photo.src}: ${error.message}`);
      console.error(failures[failures.length - 1]);
    }
  }
}));
if (failures.length) throw new Error(`${failures.length} photograph(s) failed. Existing HD manifest has not been changed. Rerun to reuse cached originals; for a corrupt cached original use --refresh or remove only that file.`);
if (!verify) {
  const manifest = { photos: Object.fromEntries(photos.map((photo, i) => [photo.src, results[i]])) };
  await writeFile(`${manifestPath}.tmp`, JSON.stringify(manifest, null, 2) + '\n');
  await rename(`${manifestPath}.tmp`, manifestPath);
}
const total = results.reduce((sum, entry) => sum + entry.bytes, 0);
console.log(`Photos: ${completed}/${photos.length}, ${(total / 1e6).toFixed(2)} MB; all original display dimensions verified`);
