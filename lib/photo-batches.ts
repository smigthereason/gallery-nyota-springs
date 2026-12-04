// Keep the first masonry group unchanged when the full collection is opened.
// Every subsequent group has the same size and retains the original photo order.
export const PHOTO_BATCH_SIZE = 48;

export function photoBatches<T>(photos: readonly T[]): T[][] {
  const groups: T[][] = [];
  for (let start = 0; start < photos.length; start += PHOTO_BATCH_SIZE) {
    groups.push(photos.slice(start, start + PHOTO_BATCH_SIZE));
  }
  return groups;
}
