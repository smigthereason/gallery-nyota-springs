# Nyota Springs — media reliability and startup performance

## Apply and verify

From the existing Next.js project root, with your work backed up/committed:

```sh
git apply --check ~/Downloads/nyota-media-loading-fix.patch
git apply ~/Downloads/nyota-media-loading-fix.patch
npm run test:media
npm run typecheck
npm run build
npm run check:media -- --videos-only
npm run start
```

Use `npm run check:media` to check all approved photograph URLs and all 11 film URLs. The read-only check uses four concurrent, bounded Range GETs, cancels each response body after reading the headers, and reports missing URLs, unexpected MIME types, and video byte-range issues. It does not verify video decoding, full file contents or WordPress image optimizer reachability from the deployment platform.

## Changes

- The deployed environment contained the placeholder `https://your-video-host.com/hero.mp4`. The hero now defaults to the existing Main Area WordPress video. Valid HTTPS MP4 URLs on `nyotasprings.com/wp-content/uploads/` are accepted as overrides. Invalid/placeholder/other-host overrides are ignored; a failing valid override falls back to the default once. If you want a different hero, set `NEXT_PUBLIC_HERO_VIDEO_URL` to the exact valid WordPress MP4 URL and rebuild. Remove the placeholder from the deployment environment as well.
- The hero and all eleven films have representative local WebP posters derived from **approved** WordPress photographs already present in the review cache. They are not extracted video frames. The ten small poster files are about 230 KiB combined; their provenance is in `data/poster-sources.json`. The hero also requests its full-quality WordPress cover through the optimizer. Videos fade in only on actual playback. Retry/play controls are available on failure or blocked autoplay; motion preferences are respected.
- The gallery starts with a local hero poster and its video, then warms film posters and up to 48 optimized grid images with at most two speculative image loads in flight after a 3.5-second head start. The first film can prepare metadata after six seconds or when near the viewport. Off-screen playback is paused. On data-saving/slow connections speculative startup work is skipped; normal visible media still loads. Only the selected film plays. All 536 approved photos and all eleven original videos remain available; full-resolution photos and all full-length videos are intentionally not transferred at once.
- Next.js responsive image optimization is enabled for the existing WordPress path. Grid uses responsive sizes and quality 75; lightbox uses quality 85. Optimizer failures get one direct original-URL fallback; if that fails, an explicit unavailable message replaces the broken image. Optimized images have a minimum one-day cache TTL; publish changed originals under a new filename to avoid stale caches. Next's image optimizer must be enabled on your deployment platform. If deployed on a static-only host, adapt the deployment to an image loader/CDN or use WordPress-generated responsive derivatives instead.
- A compatibility rewrite serves the existing logo for the `/logo.png` 404 found in the production audit. The current source already references `/nyota-logo-cream.png` directly.
- No WordPress uploads, deletions, CMS settings, dependencies, curated manifest changes or layout redesigns.

## Browser acceptance checks

Run against a production build (`npm run build` then `npm run start`) and again on the deployed preview. In Chrome DevTools Network, use Disable cache for a cold test. Repeat on an actual iPhone/Safari and a slow mobile connection:

1. Hard refresh. The hero should immediately show a representative image, then transition to the muted video. No request to `your-video-host.com` or `/videos/hero.mp4`.
2. Inspect the hero's MP4 request: successful 206 ranges, correct `video/mp4`, and playback advances. If the film cannot load, the poster and play control stay visible.
3. Scroll to the collection. Image requests should normally use `/_next/image?...`, appropriately sized WebP responses, and render without blank cards. Check category filters, View all, lightbox, next/previous and keyboard navigation. Block `/_next/image` to confirm original URL fallback; block that URL as well to confirm the unavailable message.
4. Scroll to Films. A poster must be visible even before playback starts. Switch through all 11 films, including Bush Breakfast; verify progress, previous/next, swipe, mute, pause/play, retry after blocked MP4, and 30-second progression. Scroll away or hide the tab and confirm playback stops. Check reduced-motion mode.
5. Rerun Lighthouse after deployment with extensions disabled. Compare actual visual media readiness and Network transfers, not only the text-based LCP. Verify warm-cache and cold-cache separately.

## If WordPress videos remain slow or fail

The frontend cannot repair a missing URL, incompatible codec, a slow WordPress origin or a non-streamable MP4. A successful Range GET is necessary but does not prove decodability. Inspect each original locally with `ffprobe`, and if needed create optimized copies (preserve originals; do not overwrite the live URLs before validating). Example for a video you have downloaded locally:

```sh
ffprobe -v error -show_streams -show_format input.mp4
ffmpeg -i input.mp4 -vf "scale='min(1280,iw)':-2" \
  -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p \
  -c:a aac -b:a 96k -movflags +faststart output-web.mp4
```

Upload the optimized copies to the existing WordPress account, test their exact public URLs/range responses and browser playback, then update `data/videos.ts` and the default hero/override if necessary. Test cache headers and byte-range support at the WordPress origin/CDN. No new hosting subscription is required by this patch, although image-optimizer usage may count against your existing deployment plan.

## Validation performed during patch creation

Three focused media-policy tests passed; changed TypeScript/TSX files passed syntax transpilation. Full project typecheck/build and live media playback could not be verified in the patch sandbox because the project dependencies were not available and external DNS failed. Run the commands above before committing or deploying.
