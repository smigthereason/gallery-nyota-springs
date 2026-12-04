# Phase 2: prepared gallery delivery

The original 11 WordPress videos total 948.9 MB. HTTP 206 proves byte-range availability, not smooth playback. The original files remain untouched and available through **Watch full film**. The hero and film carousel use generated, H.264/AAC, 720p-or-smaller, maximum-30-second fast-start previews instead. The maximum individual preview size is 6.5 MB; the actual total is reported after encoding. All 536 approved grid photos use the existing curated 480×360-or-smaller JPEGs, and full photographs still load directly from WordPress in the lightbox. No remote image optimizer is required by the grid, hero or lightbox. The grid thumbnails may be less sharp than the full photographs on large/high-DPI screens.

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

The generator downloads originals only to `~/Downloads/nyota-original-media` (outside Git). Existing valid previews are reused; remove the applicable generated preview and cached original to refresh it after an original changes. The original downloads may be about 949 MB; keep at least 2 GB available. Do not commit the original cache. The photo step requires `curation-review/second-pass/cache` from the original archive. If necessary, restore that folder from the archive; the script never adds unapproved photos.

The script generates `public/media-delivery/photos`, `public/media-delivery/videos` and `data/delivery-media.json`. The empty manifest in the patch intentionally permits Phase 1 fallback until the generator runs. **Do not deploy an empty or incomplete manifest**; `npm run check:delivery` must pass first. You may use `--photos-only` or `--videos-only` to resume parts separately. Use `--cache-dir=/absolute/path` to change the local originals cache. The encoding retains the first 30 seconds (or all of a shorter film), preserving audio where present; check composition and visual quality before release. A custom hero override not matching one of the eleven originals is still honored and will not have an optimized preview. Set it to the existing Main Area URL or remove it to use the prepared default.

## Hosting choice

Default: deploy the prepared delivery copies as static assets on the existing Vercel Pro project. WordPress remains the master for all originals. This avoids cold image-optimization requests and does not require a new subscription; Vercel data-transfer usage still applies. No originals are copied into the app.

Optional: use the existing WordPress account for the optimized videos as well. Upload all eleven `*-preview-v1.mp4` files from `public/media-delivery/videos` through WordPress. Confirm they retain exactly those names and share the same uploads directory. Use the actual directory from WordPress (example only):

```sh
npm run prepare:media -- --wordpress-base=https://nyotasprings.com/wp-content/uploads/2026/12
npm run check:delivery
```

The script validates the remote HTTP 206 response, MIME type and matching byte count before writing the remote video manifest. It does not upload or overwrite WordPress files. If any file was renamed or a different directory is used, correct the upload before running the command. Once mapped and verified, local preview MP4 copies may be removed before committing to keep repository size down; keep the generated photo directory. The default local option avoids WordPress network latency for previews.

## Release gate

- Confirm `check:delivery` reports 536/536 photos and 11/11 videos.
- Test an uncached production build in Chrome/Safari, desktop and mobile, including a throttled connection; check time to first frame, stalls, image loading, next/previous films and full-screen original playback.
- DevTools Network: no gallery `/_next/image` requests; hero/carousel request `*-preview-v1.mp4` rather than `*-Fixed.mp4` (full viewer uses the original).
- Confirm the generated manifest and delivery assets are staged, but not original videos or credentials. Review any other working-tree changes before committing.
- Push to the existing performance branch and verify the Vercel preview URL before merging.

The generator was tested with the supplied 536 approved curation thumbnails and synthetic videos; real video encoding and end-to-end production/browser playback must be verified on your Mac. File sizes and playback latency depend on actual footage, connection and hosting.
