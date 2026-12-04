export const WORDPRESS_ORIGIN = "https://nyotasprings.com";
export const DEFAULT_HERO_VIDEO = `${WORDPRESS_ORIGIN}/wp-content/uploads/2026/10/Main-Area-Fixed.mp4`;
export const GRID_SIZES = "(max-width: 519px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, (max-width: 1600px) 25vw, 363px";
export const GRID_QUALITY = 75;

// A placeholder or unsupported environment value must never replace a real film.
export function resolveHeroVideo(value?: string): string {
  const candidate = value?.trim();
  if (!candidate) return DEFAULT_HERO_VIDEO;
  try {
    const url = new URL(candidate);
    if (url.origin === WORDPRESS_ORIGIN &&
        !url.username && !url.password &&
        url.pathname.startsWith("/wp-content/uploads/") &&
        /\.mp4$/i.test(url.pathname)) return url.href;
  } catch {
    // Missing/invalid URL: use the existing WordPress film.
  }
  return DEFAULT_HERO_VIDEO;
}

const filmCategories: Record<string, string> = {
  bridge: "main-area",
  "bush-breakfast": "bush-breakfast",
  "double-room": "double-room",
  "executive-tent": "executive-room",
  "family-tent-1": "family-tent-one",
  "family-tent-2": "family-tent-two",
  "main-area": "main-area",
  "outside-tent": "outside-lunch",
  "safari-walk": "bush-breakfast",
  "triple-room": "triple-room",
  "twin-room": "twin-room",
};

export function filmPoster(id: string): string {
  return `/media-posters/${filmCategories[id] || "main-area"}.webp`;
}
