// Run on a trusted workstation, never inside a Vercel build. Read-only against WordPress.
import { readFile, writeFile, mkdir, copyFile, rename, stat, rm } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const photosOnly = args.includes('--photos-only');
const videosOnly = args.includes('--videos-only');
const verify = args.includes('--verify');
const publishBase = args.find(a => a.startsWith('--wordpress-base='))?.slice('--wordpress-base='.length);
const cache = path.resolve(args.find(a => a.startsWith('--cache-dir='))?.slice('--cache-dir='.length) || path.join(homedir(), 'Downloads', 'nyota-original-media'));
const manifestPath = path.join(root, 'data/delivery-media.json');
const maxBytes = 6_500_000;
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const exists = async file => !!(await stat(file).catch(() => null))?.isFile();
const source = await readFile(path.join(root, 'data/videos.ts'), 'utf8');
const base = source.match(/const mediaBase\s*=\s*"([^"]+)"/)?.[1];
const films = [...source.matchAll(/id:\s*"([^"]+)"[\s\S]*?src:\s*`\$\{mediaBase\}\/([^`]+)`/g)].map(m => ({id: m[1], src: `${base}/${m[2]}`}));
const photos = await readJson(path.join(root, 'data/approved-photos.json'));
const manifest = await readJson(manifestPath);
const hash = src => createHash('sha256').update(src).digest('hex').slice(0, 24);
const photoPath = photo => `/media-delivery/photos/${hash(photo.src)}.jpg`;
const videoPath = film => `/media-delivery/videos/${film.id}-preview-v1.mp4`;
const disk = publicPath => path.join(root, 'public', publicPath.slice(1));
function run(command, parameters, capture = false) {
  const result = spawnSync(command, parameters, {encoding: 'utf8', stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'});
  if (result.error || result.status !== 0) throw new Error(`${command} failed: ${result.error?.message || result.stderr || result.status}`);
  return result.stdout;
}
// Resume into the same partial file on each attempt. A new curl process avoids
// relying on curl's internal retry behaviour for cancelled HTTP/2 streams.
async function downloadOriginal(url, partial) {
  const maxAttempts = 6;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const offset = (await stat(partial).catch(error => {
      if (error.code === 'ENOENT') return null;
      throw error;
    }))?.size || 0;
    console.log(`Download attempt ${attempt}/${maxAttempts} (resume at ${offset} bytes)`);
    try {
      run('curl', ['--http1.1','--fail','--location','--connect-timeout','15',
        '--max-time','1200','--speed-limit','1024','--speed-time','60',
        '--continue-at','-','--output',partial,url]);
      return;
    } catch (error) {
      if (attempt === maxAttempts) {
        throw new Error(`Download failed after ${maxAttempts} attempts. Partial file retained: ${partial}. Rerun prepare:media to resume.`, {cause:error});
      }
      const wait = Math.min(2 ** attempt, 30);
      console.warn(`${error.message}; retrying in ${wait}s without deleting partial data.`);
      await delay(wait * 1000);
    }
  }
}
function inspectVideo(file) {
  return JSON.parse(run('ffprobe', ['-v','error','-show_streams','-show_format','-of','json',file], true));
}
async function validateVideo(file) {
  const data = inspectVideo(file);
  const stream = data.streams.find(s => s.codec_type === 'video');
  const duration = Number(data.format.duration);
  const bytes = (await stat(file)).size;
  // FFmpeg output is bounded to 30 seconds, including shorter original films.
  if (!stream || stream.codec_name !== 'h264' || stream.pix_fmt !== 'yuv420p' || stream.width > 1280 || stream.height > 720 || !Number.isFinite(duration) || duration <= 0 || duration > 30.5 || bytes > maxBytes) throw new Error(`Preview validation failed: ${file} (${bytes} bytes, ${duration}s)`);
  const buffer = await readFile(file);
  // Walk top-level MP4 boxes; fast-start requires moov before the first mdat.
  let offset = 0, moov = -1, mdat = -1;
  while (offset + 8 <= buffer.length) {
    let size = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    let header = 8;
    if (size === 1) { if (offset + 16 > buffer.length) break; size = Number(buffer.readBigUInt64BE(offset+8)); header = 16; }
    if (size === 0) size = buffer.length - offset;
    if (size < header || offset + size > buffer.length) break;
    if (type === 'moov' && moov < 0) moov = offset;
    if (type === 'mdat' && mdat < 0) mdat = offset;
    offset += size;
  }
  if (moov < 0 || mdat < 0 || moov > mdat) throw new Error(`MP4 fast start validation failed: ${file}`);
  return bytes;
}
async function saveManifest() {
  await writeFile(`${manifestPath}.tmp`, JSON.stringify(manifest, null, 2) + '\n');
  await rename(`${manifestPath}.tmp`, manifestPath);
}
async function checkRemote(url, expectedBytes) {
  const response = await fetch(url, {headers: {Range:'bytes=0-1'}, signal: AbortSignal.timeout(30000), redirect: 'error'});
  const range = response.headers.get('content-range') || '';
  const type = response.headers.get('content-type') || '';
  await response.body?.cancel();
  const bytes = Number(range.split('/')[1]);
  if (response.status !== 206 || !type.startsWith('video/mp4') || !/^bytes 0-1\/\d+$/.test(range) || bytes <= 0 || bytes > maxBytes || (expectedBytes && bytes !== expectedBytes)) throw new Error(`Unexpected WordPress preview response: ${response.status}, ${range}, ${url}`);
  return bytes;
}
if (!base || films.length !== 11 || photos.length === 0 || (photosOnly && videosOnly) || (publishBase && (photosOnly || verify))) throw new Error('Unexpected gallery manifest or incompatible options');
if (publishBase) {
  const u = new URL(publishBase);
  if (u.origin !== 'https://nyotasprings.com' || u.username || u.password || u.search || u.hash || !u.pathname.startsWith('/wp-content/uploads/')) throw new Error('WordPress base must be an HTTPS uploads directory on nyotasprings.com');
}
if (!videosOnly && !publishBase) {
  let total = 0;
  for (const photo of photos) {
    const dest = disk(photoPath(photo));
    if (!verify) {
      const thumbnail = path.join(root, 'curation-review/second-pass/cache', `thumb-${hash(photo.src)}.jpg`);
      if (!(await exists(thumbnail))) throw new Error(`Approved curation thumbnail missing: ${thumbnail}. Restore the curation cache from the original project archive.`);
      await mkdir(path.dirname(dest), {recursive:true});
      await copyFile(thumbnail, dest);
      manifest.photos[photo.src] = photoPath(photo);
    }
    if (manifest.photos[photo.src] !== photoPath(photo)) throw new Error(`Missing photo manifest entry: ${photo.src}`);
    const bytes = await readFile(dest);
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[bytes.length-2] !== 0xff || bytes[bytes.length-1] !== 0xd9) throw new Error(`Invalid JPEG: ${dest}`);
    total += bytes.length;
  }
  if (!verify) await saveManifest();
  console.log(`Photos: ${photos.length}/${photos.length}, ${(total/1e6).toFixed(2)} MB`);
}
if (!photosOnly) {
  let total = 0;
  if (!verify && !publishBase) {
    run('ffmpeg', ['-version'], true); run('ffprobe', ['-version'], true); run('curl', ['--version'], true);
    await mkdir(cache, {recursive:true});
  }
  for (const film of films) {
    const relative = videoPath(film);
    const dest = disk(relative);
    if (publishBase) {
      const bytes = await validateVideo(dest);
      const url = `${publishBase.replace(/\/$/, '')}/${path.basename(dest)}`;
      total += await checkRemote(url, bytes);
      manifest.videos[film.src] = url;
    } else if (verify) {
      const url = manifest.videos[film.src];
      if (!url) throw new Error(`Missing preview: ${film.id}. Run npm run prepare:media first.`);
      if (url === relative) total += await validateVideo(dest);
      else if (url.startsWith('https://nyotasprings.com/wp-content/uploads/') && url.endsWith(`/${path.basename(dest)}`)) total += await checkRemote(url);
      else throw new Error(`Invalid preview mapping for ${film.id}: ${url}`);
    } else {
      await mkdir(path.dirname(dest), {recursive:true});
      let valid = false;
      if (await exists(dest)) { try { await validateVideo(dest); valid = true; } catch {} }
      if (!valid) {
        const original = path.join(cache, `${film.id}-original.mp4`);
        if (!(await exists(original))) {
          console.log(`Downloading WordPress original: ${film.id}`);
          await downloadOriginal(film.src, `${original}.part`);
          inspectVideo(`${original}.part`);
          await rename(`${original}.part`, original);
        }
        console.log(`Encoding ${film.id} (maximum 30 seconds, 720p H.264)`);
        const temp = `${dest}.tmp.mp4`;
        await rm(temp, {force:true});
        run('ffmpeg', ['-hide_banner','-loglevel','warning','-stats','-y','-i',original,'-t','30','-map','0:v:0','-map','0:a:0?','-vf',"scale=w='min(1280,iw)':h='min(720,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps=30",'-c:v','libx264','-preset','medium','-crf','23','-maxrate','1400k','-bufsize','2800k','-pix_fmt','yuv420p','-profile:v','main','-level:v','3.1','-threads','2','-c:a','aac','-b:a','96k','-movflags','+faststart',temp]);
        await validateVideo(temp);
        await rename(temp, dest);
      }
      total += await validateVideo(dest);
      manifest.videos[film.src] = relative;
    }
    console.log(`OK ${film.id}`);
  }
  if (!verify) await saveManifest();
  console.log(`Videos: ${films.length}/${films.length}, ${(total/1e6).toFixed(2)} MB`);
}
