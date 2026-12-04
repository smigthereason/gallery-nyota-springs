import manifest from "@/data/delivery-media.json";

const photos: Record<string, string> = manifest.photos;
const videos: Record<string, string> = manifest.videos;

export function gridPhoto(src: string): string | undefined {
  return photos[src];
}

export function filmPreview(src: string): string {
  return videos[src] || src;
}
