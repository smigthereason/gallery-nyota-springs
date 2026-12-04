"use client";

import { getImageProps } from "next/image";
import { useEffect } from "react";
import { GRID_QUALITY, GRID_SIZES, filmPoster } from "@/lib/media-policy";
import { videos } from "@/data/videos";
import type { Photo } from "@/lib/photos";

// Warm the initial collection after the hero has a head start. Match the grid's
// srcset/sizes/quality so the browser can reuse the same cached image on scroll.
// Never flood the connection with 536 originals or eleven simultaneous videos.
export default function MediaWarmup({ photos }: { photos: Photo[] }) {
  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (connection?.saveData || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType || "")) return;
    let cancelled = false;
    let index = 0;
    const queue = [
      ...Array.from(new Set(videos.map(film => filmPoster(film.id)))).map(src => ({ src, poster: true })),
      ...photos.slice(0, 48).map(photo => ({ src: photo.src, poster: false })),
    ];
    const pending = new Set<HTMLImageElement>();
    const advance = () => {
      if (cancelled || document.hidden) return;
      // Leave bandwidth to the active film when the user reaches that section.
      const films = document.getElementById("films")?.getBoundingClientRect();
      if (films && films.top < window.innerHeight && films.bottom > 0) return;
      while (pending.size < 2 && index < queue.length) {
        const item = queue[index++];
        const props = item.poster ? { src: item.src, sizes: undefined, srcSet: undefined } :
          getImageProps({ src: item.src, alt: "", fill: true, sizes: GRID_SIZES, quality: GRID_QUALITY }).props;
        const image = new window.Image();
        pending.add(image);
        const done = () => { pending.delete(image); advance(); };
        image.onload = done;
        image.onerror = done;
        image.decoding = "async";
        image.setAttribute("fetchpriority", "low");
        image.sizes = props.sizes || GRID_SIZES;
        if (props.srcSet) image.srcset = props.srcSet;
        image.src = props.src;
      }
    };
    let started = false;
    const resume = () => { if (started) advance(); };
    const timer = window.setTimeout(() => { started = true; advance(); }, 3500);
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("scroll", resume, { passive: true });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("scroll", resume);
      for (const image of pending) { image.onload = null; image.onerror = null; }
      pending.clear();
    };
  }, [photos]);
  return null;
}
