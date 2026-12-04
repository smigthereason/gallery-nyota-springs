import manifest from "@/data/delivery-media.json";
import hdManifest from "@/data/photo-delivery-hd.json";

// Never serve the low-resolution curation-cache JPEGs as gallery photographs.
// Until native-resolution copies are prepared, MediaImage uses the WordPress original.
const hdPhotos: Record<string, { path: string; width: number; height: number }> = hdManifest.photos;
const videos: Record<string, string> = manifest.videos;

export function gridPhoto(src: string, width: number, height: number): string | undefined {
  const image = hdPhotos[src];
  if (!image || image.width !== width || image.height !== height ||
      !/^\/media-delivery\/photos-hd\/[a-f0-9]{24}-[a-f0-9]{16}\.(webp|jpg|png)$/.test(image.path)) return undefined;
  return image.path;
}

export function filmPreview(src: string): string {
  return videos[src] || src;
}
