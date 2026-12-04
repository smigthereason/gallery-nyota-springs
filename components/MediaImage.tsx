"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// Serve prepared grid thumbnails directly; use the original WordPress file
// if a thumbnail is missing. Do not block on the runtime image optimizer.
type MediaImageProps = Omit<ImageProps, "src"> & { src: string; previewSrc?: string };

export default function MediaImage({ src, ...props }: MediaImageProps) {
  return <ImageAttempt key={src} src={src} {...props} />;
}

function ImageAttempt({ src, previewSrc, onError, ...props }: MediaImageProps) {
  const [attempt, setAttempt] = useState(0);
  if (attempt >= (previewSrc ? 2 : 1)) {
    return (
      <span role="img" aria-label={`${props.alt} — temporarily unavailable`}
        className="absolute inset-0 grid place-items-center bg-black/10 px-3 text-center text-xs">
        Photograph temporarily unavailable
      </span>
    );
  }
  return (
    <Image {...props} key={attempt} src={attempt === 0 && previewSrc ? previewSrc : src} unoptimized
      onError={(event) => {
        setAttempt((previous) => Math.min(2, previous + 1));
        onError?.(event);
      }} />
  );
}
