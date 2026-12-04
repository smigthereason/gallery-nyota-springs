# Phase 2: prepared gallery delivery

The original 11 WordPress videos total 948.9 MB. HTTP 206 proves byte-range availability, not smooth playback. The original files remain untouched and available through **Watch full film**. The hero and film carousel use generated, H.264/AAC, 720p-or-smaller, maximum-30-second fast-start previews instead. The maximum individual preview size is 6.5 MB; the actual total is reported after encoding. The resolution-restoration patch supersedes the low-resolution curation thumbnails. The grid uses original WordPress photographs until native-dimension copies are prepared; the lightbox still loads the original. No remote image optimizer is required. See the photo restoration section below.

## Prepare on your Mac

From the project root, with the Phase 1 patch already applied:

```sh
brew install ffmpeg # if ffmpeg/ffprobe are not installed
npm run prepare:media
npm run check:delivery
npm run test:media
npm run typecheck
npm run build
npm run start
```

The generator downloads originals only to `~/Downloads/nyota-original-media` (outside Git). Existing valid previews are reused; remove the applicable generated preview and cached original to refresh it after an original changes. The original downloads may be about 949 MB; keep at least 2 GB available. Do not commit the original cache. The photo step downloads the 536 approved WordPress originals into a separate cache, `~/Downloads/nyota-original-photos`. It does not use the curation cache.

The script generates `public/media-delivery/photos-hd`, `data/photo-delivery-hd.json`, `public/media-delivery/videos` and the video mappings in `data/delivery-media.json`. An empty HD manifest deliberately falls back to WordPress originals, not the old thumbnails. For the optimized release, `npm run check:delivery` must pass first. You may use `--photos-only` or `--videos-only` to resume parts separately. Use `--cache-dir=/absolute/path` to change the local originals cache. The encoding retains the first 30 seconds (or all of a shorter film), preserving audio where present; check composition and visual quality before release. A custom hero override not matching one of the eleven originals is still honored and will not have an optimized preview. Set it to the existing Main Area URL or remove it to use the prepared default.

## Hosting choice

Default: deploy the prepared delivery copies as static assets on the existing Vercel Pro project. WordPress remains the master for all originals. This avoids cold image-optimization requests and does not require a new subscription; Vercel data-transfer usage still applies. No originals are copied into the app.

Optional: use the existing WordPress account for the optimized videos as well. Upload all eleven `*-preview-v1.mp4` files from `public/media-delivery/videos` through WordPress. Confirm they retain exactly those names and share the same uploads directory. Use the actual directory from WordPress (example only):

```sh
npm run prepare:media -- --wordpress-base=https://nyotasprings.com/wp-content/uploads/2026/12
npm run check:delivery
```

The script validates the remote HTTP 206 response, MIME type and matching byte count before writing the remote video manifest. It does not upload or overwrite WordPress files. If any file was renamed or a different directory is used, correct the upload before running the command. Once mapped and verified, local preview MP4 copies may be removed before committing to keep repository size down; keep the generated HD photo directory. The default local option avoids WordPress network latency for previews.

## Release gate

- Confirm `check:delivery` reports 536/536 photos and 11/11 videos.
- Test an uncached production build in Chrome/Safari, desktop and mobile, including a throttled connection; check time to first frame, stalls, image loading, next/previous films and full-screen original playback.
- DevTools Network: no gallery `/_next/image` requests; hero/carousel request `*-preview-v1.mp4` rather than `*-Fixed.mp4` (full viewer uses the original).
- Confirm the generated manifest and delivery assets are staged, but not original videos or credentials. Review any other working-tree changes before committing.
- Push to the existing performance branch and verify the Vercel preview URL before merging.

The legacy thumbnail preparation is no longer used for delivery. File sizes and playback latency depend on actual media, connection and hosting.


## Native-resolution photograph restoration

This is an image-only correction. All existing preview MP4s, video mappings, interaction effects, approved photo URLs and ordering remain unchanged. The old `public/media-delivery/photos` files and `delivery-media.json` photo mappings may remain for rollback; they are no longer used for display.

For immediate resolution restoration, build and deploy this patch: the original WordPress image is used directly wherever no native-resolution static copy exists. This may increase transfer size and WordPress latency, so the preferred performance release includes prepared HD copies.

```sh
node -e "console.log(require('sharp').versions.sharp)" # Next's installed optional image dependency
npm run prepare:photos:hd
npm run check:delivery
npm run test:media
npm run typecheck
npm run build
npm run start
```

If sharp is missing, run `npm install --include=optional`; if still missing, `npm install --save-dev sharp` and include any resulting lockfile change. No new production dependency is required for the static delivery code. The preparation script downloads only approved original photos. It preserves their native oriented dimensions, uses quality-95 WebP (sRGB) when smaller, otherwise preserves the original bytes, and never enlarges a low-resolution file. It verifies dimensions and content hashes, uses three concurrent jobs, and publishes a complete manifest atomically. Rerun after an interruption to reuse cached originals and previously verified copies. `npm run prepare:photos:hd -- --refresh` refetches originals if they have changed; use `--cache-dir=/absolute/path` to choose a different local cache. Keep that cache outside the repository.

Inspect the reported total size before staging; these HD copies will be larger than the old 13.79 MB thumbnails. Compare several portrait and landscape photographs at 100% zoom on desktop/Retina and mobile; verify their native dimensions and appearance against WordPress, plus colour and contrast. WebP quality 95 is lossy, so it is not guaranteed pixel-identical; lightbox uses the original source. If exact pixel preservation is required for every grid image, leave the HD manifest empty and use the original WordPress assets directly. Verify cold-cache loading and Vercel preview before merging. Stage the new HD manifest and matching assets together; never stage the external originals cache. There is no need to regenerate or re-upload any videos.
