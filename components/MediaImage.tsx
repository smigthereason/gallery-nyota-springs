"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// If the Next optimizer is unavailable (or cold-origin processing fails), try
// the original WordPress URL once. Never retry indefinitely or show a broken icon.
type MediaImageProps = Omit<ImageProps, "src"> & { src: string };

export default function MediaImage({ src, ...props }: MediaImageProps) {
  return <ImageAttempt key={src} src={src} {...props} />;
}

function ImageAttempt({ src, onError, ...props }: MediaImageProps) {
  const [attempt, setAttempt] = useState(0);
  if (attempt === 2) {
    return (
      <span role="img" aria-label={`${props.alt} — temporarily unavailable`}
        className="absolute inset-0 grid place-items-center bg-black/10 px-3 text-center text-xs">
        Photograph temporarily unavailable
      </span>
    );
  }
  return (
    <Image {...props} key={attempt} src={src} unoptimized={attempt === 1 || props.unoptimized}
      onError={(event) => {
        setAttempt((previous) => Math.min(2, previous + 1));
        onError?.(event);
      }} />
  );
}
