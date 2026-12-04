// Clamp elastic overscroll and account for short documents and fractional pixels.
export function pageScrollState(scrollTop: number, scrollHeight: number, viewportHeight: number) {
  const distance = Math.max(0, scrollHeight - viewportHeight);
  const top = Math.min(distance, Math.max(0, scrollTop));
  return {
    progress: distance > 0 ? top / distance : 0,
    atEnd: distance > 0 && distance - top <= 2,
  };
}
