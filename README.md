# Nyota Springs — mobile fullscreen video correction

Apply **after** `nyota-mobile-responsive-patch.zip` and `nyota-video-mobile-fix.zip`.

The previous video fix introduced `object-contain` below 640px. This shrinks landscape video into a letterboxed strip inside a portrait 100svh section. The new patch restores `object-cover object-center` for the *background* Hero and Films carousel on all screens, so video fills the entire section without black bands. It retains existing hero height, typography, navigation, desktop layout, gallery, and lightboxes. Crop on narrow screens is unavoidable for landscape material; make a portrait crop/video if the original full horizontal framing must remain visible.

Run from your Next.js project root:

```bash
unzip -o ~/Downloads/nyota-video-fullbleed-patch.zip -d .
npm run typecheck
npm run build
npm run dev
```

Check an actual mobile Safari viewport. Make sure the previously applied video/mobile patches were extracted before this patch. VideoLightbox remains unchanged: `object-contain` is correct for a lightbox, where users should see the entire video.
