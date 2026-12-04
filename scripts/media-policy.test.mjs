import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import ts from 'typescript';
const js = ts.transpileModule(readFileSync(new URL('../lib/media-policy.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 }
}).outputText;
const { resolveHeroVideo, DEFAULT_HERO_VIDEO, filmPoster } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
const filmsSource = readFileSync(new URL('../data/videos.ts', import.meta.url), 'utf8');
const photos = JSON.parse(readFileSync(new URL('../data/approved-photos.json', import.meta.url), 'utf8'));
const posters = JSON.parse(readFileSync(new URL('../data/poster-sources.json', import.meta.url), 'utf8'));

test('unset, invalid, placeholder and non-WordPress hero sources fall back to a listed film', () => {
  for (const value of [undefined, '', '  ', '/videos/hero.mp4', 'not a URL', 'https://your-video-host.com/hero.mp4', 'http://nyotasprings.com/wp-content/uploads/a.mp4', 'https://nyotasprings.com.evil.test/wp-content/uploads/a.mp4', 'https://nyotasprings.com/wp-content/uploads/a.jpg']) {
    assert.equal(resolveHeroVideo(value), DEFAULT_HERO_VIDEO);
  }
  assert.match(filmsSource, /Main-Area-Fixed\.mp4/);
});
test('valid WordPress MP4 override is retained', () => {
  const url = 'https://nyotasprings.com/wp-content/uploads/2026/10/Bridge-Fixed.mp4';
  assert.equal(resolveHeroVideo(` ${url} `), url);
});
test('every film has a local approved-photo poster', () => {
  const ids = [...filmsSource.matchAll(/id:\s*"([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, 11);
  for (const id of ids) assert.ok(existsSync(new URL(`../public${filmPoster(id)}`, import.meta.url)), id);
  for (const [category, url] of Object.entries(posters)) {
    assert.ok(photos.some(p => p.category === category && p.src === url), category);
    assert.ok(existsSync(new URL(`../public/media-posters/${category}.webp`, import.meta.url)), category);
  }
});

const batchJs = ts.transpileModule(readFileSync(new URL('../lib/photo-batches.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 }
}).outputText;
const { PHOTO_BATCH_SIZE, photoBatches } = await import(`data:text/javascript;base64,${Buffer.from(batchJs).toString('base64')}`);

test('expanding the collection preserves the initial masonry group and every photo index', () => {
  const initial = photoBatches(photos.slice(0, PHOTO_BATCH_SIZE));
  const expanded = photoBatches(photos);
  assert.deepEqual(initial[0], expanded[0]);
  assert.deepEqual(expanded.flat(), photos);
  assert.equal(expanded.length, Math.ceil(photos.length / PHOTO_BATCH_SIZE));
  for (const [batchIndex, batch] of expanded.entries()) {
    assert.ok(batch.length <= PHOTO_BATCH_SIZE);
    for (const [i, photo] of batch.entries()) {
      assert.equal(photo, photos[batchIndex * PHOTO_BATCH_SIZE + i]);
    }
  }
});

test('collection batches support empty, small and partial category results', () => {
  assert.deepEqual(photoBatches([]), []);
  for (const count of [1, 47, 48, 49, 96, 97]) {
    const categoryPhotos = photos.slice(0, count);
    assert.deepEqual(photoBatches(categoryPhotos).flat(), categoryPhotos);
    assert.equal(photoBatches(categoryPhotos).length, Math.ceil(count / PHOTO_BATCH_SIZE));
  }
});

test('gallery expansion has no card-wide stagger and keeps a stable warmup input', () => {
  const gallery = readFileSync(new URL('../components/Gallery.tsx', import.meta.url), 'utf8');
  const collection = readFileSync(new URL('../components/CollectionSection.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(gallery, /["']\.photo-card["']/);
  assert.match(gallery, /<MediaWarmup photos=\{filtered\}/);
  assert.match(collection, /View all photographs/);
  assert.match(collection, /loading="lazy"/);
  assert.doesNotMatch(collection, /fetchPriority="low"/);
});

const scrollJs = ts.transpileModule(readFileSync(new URL('../lib/scroll-progress.ts', import.meta.url), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 }
}).outputText;
const { pageScrollState } = await import(`data:text/javascript;base64,${Buffer.from(scrollJs).toString('base64')}`);

test('scroll feedback clamps elastic overscroll and recognizes the bottom of a long page', () => {
  assert.deepEqual(pageScrollState(-40, 2000, 1000), { progress: 0, atEnd: false });
  assert.deepEqual(pageScrollState(500, 2000, 1000), { progress: 0.5, atEnd: false });
  assert.deepEqual(pageScrollState(1005, 2000, 1000), { progress: 1, atEnd: true });
  assert.equal(pageScrollState(998.5, 2000, 1000).atEnd, true);
  assert.equal(pageScrollState(997, 2000, 1000).atEnd, false);
  assert.deepEqual(pageScrollState(0, 800, 1000), { progress: 0, atEnd: false });
});

test('expansion, image and film feedback follow actual state without artificial waits', () => {
  const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  const gallery = read('components/Gallery.tsx');
  const collection = read('components/CollectionSection.tsx');
  const image = read('components/MediaImage.tsx');
  assert.match(gallery, /startExpansion\(\(\) => setShowAll\(true\)\)/);
  assert.match(collection, /aria-busy=\{expanding\}/);
  assert.match(collection, /visible.length === filtered.length/);
  assert.match(collection, /End of the collection/);
  assert.doesNotMatch(collection, /setTimeout/);
  assert.match(image, /showLoading && !loaded/);
  assert.match(image, /onLoad=\{\(event\) => \{ setLoaded\(true\)/);
  assert.match(image, /setLoaded\(false\)/);
  for (const name of ['HeroMedia', 'FilmsSection']) {
    const video = read(`components/${name}.tsx`);
    assert.match(video, /onWaiting=\{\(\) => setBuffering\(true\)\}/);
    assert.match(video, /onPlaying=.*setBuffering\(false\)/);
  }
});

test('spring feedback honors reduced motion and does not animate every gallery photo', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  const gallery = readFileSync(new URL('../components/Gallery.tsx', import.meta.url), 'utf8');
  assert.match(css, /:active\s*\{\s*scale: \.96/);
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*scale: none;\s*transition: none/);
  assert.match(gallery, /prefers-reduced-motion: no-preference/);
  assert.doesNotMatch(gallery, /["']\.photo-card["']/);
});

// Exercise the actual selection policy with both missing and prepared manifests.
const deliverySource = readFileSync(new URL('../lib/delivery-media.ts', import.meta.url), 'utf8');
async function deliveryPolicy(hdPhotos) {
  const source = deliverySource
    .replace('import manifest from "@/data/delivery-media.json";', 'const manifest = {photos: {"original": "/media-delivery/photos/thumb.jpg"}, videos: {"film": "/preview.mp4"}};')
    .replace('import hdManifest from "@/data/photo-delivery-hd.json";', `const hdManifest = ${JSON.stringify({ photos: hdPhotos })};`);
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
}
test('gallery ignores legacy thumbnails and retains optimized video mappings', async () => {
  const { gridPhoto, filmPreview } = await deliveryPolicy({});
  assert.equal(gridPhoto('original', 1920, 1280), undefined);
  assert.equal(filmPreview('film'), '/preview.mp4');
  assert.equal(filmPreview('other'), 'other');
});
test('gallery only accepts native-dimension, versioned prepared photo paths', async () => {
  const path = '/media-delivery/photos-hd/0123456789abcdef01234567-0123456789abcdef.webp';
  const { gridPhoto } = await deliveryPolicy({ original: { path, width: 1920, height: 1280 }, small: { path, width: 480, height: 320 }, old: { path: '/media-delivery/photos/thumb.jpg', width: 1920, height: 1280 } });
  assert.equal(gridPhoto('original', 1920, 1280), path);
  assert.equal(gridPhoto('small', 1920, 1280), undefined);
  assert.equal(gridPhoto('old', 1920, 1280), undefined);
  assert.equal(gridPhoto('original', 1707, 2560), undefined);
});
test('full photographs remain lazy, original fallback remains direct, speculative loading stays bounded', () => {
  const collection = readFileSync(new URL('../components/CollectionSection.tsx', import.meta.url), 'utf8');
  const image = readFileSync(new URL('../components/MediaImage.tsx', import.meta.url), 'utf8');
  const warmup = readFileSync(new URL('../components/MediaWarmup.tsx', import.meta.url), 'utf8');
  const lightbox = readFileSync(new URL('../components/PhotoLightbox.tsx', import.meta.url), 'utf8');
  assert.match(collection, /gridPhoto\(photo.src, photo.width, photo.height\)/);
  assert.match(collection, /loading="lazy"/);
  assert.match(image, /src=\{attempt === 0 && previewSrc \? previewSrc : src\} unoptimized/);
  assert.match(warmup, /photos.slice\(0, 6\)/);
  assert.match(warmup, /pending.size < 2/);
  assert.match(lightbox, /src=\{photos\[active\].src\}/);
});
