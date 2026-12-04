"use client";

import { useEffect } from "react";
import { gridPhoto } from "@/lib/delivery-media";
import { filmPoster } from "@/lib/media-policy";
import { videos } from "@/data/videos";
import type { Photo } from "@/lib/photos";
import { PHOTO_BATCH_SIZE } from "@/lib/photo-batches";

// Warm only small, prepared thumbnails after the hero has a head start.
// Never trigger a cold remote image transformation from speculative loading.
// Never flood the connection with 536 originals or eleven simultaneous videos.
export default function MediaWarmup({ photos }: { photos: Photo[] }) {
  useEffect(() => {
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (connection?.saveData || /^(slow-2g|2g|3g)$/.test(connection?.effectiveType || "")) return;
    let cancelled = false;
    let index = 0;
    const thumbnails = (items: Photo[]) => items.map(photo => gridPhoto(photo.src))
      .filter((src): src is string => Boolean(src));
    const queue = Array.from(new Set([
      ...Array.from(new Set(videos.map(film => filmPoster(film.id)))),
      ...thumbnails(photos.slice(0, PHOTO_BATCH_SIZE)),
    ]));
    const nextBatch = thumbnails(photos.slice(PHOTO_BATCH_SIZE, 2 * PHOTO_BATCH_SIZE));
    let nextQueued = false;
    const pending = new Set<HTMLImageElement>();
    const advance = () => {
      if (cancelled || document.hidden) return;
      // Leave bandwidth to the active film when the user reaches that section.
      const films = document.getElementById("films")?.getBoundingClientRect();
      if (films && films.top < window.innerHeight && films.bottom > 0) return;
      // Only speculate on the next group once the visitor approaches the collection.
      // The normal lazy-loading path handles all later groups.
      const collection = document.getElementById("collection")?.getBoundingClientRect();
      if (!nextQueued && collection && collection.top < window.innerHeight + 800 && collection.bottom > 0) {
        nextQueued = true;
        for (const src of nextBatch) if (!queue.includes(src)) queue.push(src);
      }
      while (pending.size < 2 && index < queue.length) {
        const src = queue[index++];
        const image = new window.Image();
        pending.add(image);
        const done = () => { pending.delete(image); advance(); };
        image.onload = done;
        image.onerror = done;
        image.decoding = "async";
        image.setAttribute("fetchpriority", "low");
        image.src = src;
      }
    };
    let started = false;
    const resume = () => { if (started) advance(); };
    const timer = window.setTimeout(() => { started = true; advance(); }, 5000);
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
