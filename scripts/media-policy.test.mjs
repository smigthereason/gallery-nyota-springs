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
