"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

// Serve prepared native-resolution copies directly; use the original WordPress
// file if a copy is missing. Do not block on the runtime image optimizer.
type MediaImageProps = Omit<ImageProps, "src"> & { src: string; previewSrc?: string; showLoading?: boolean };

export default function MediaImage({ src, ...props }: MediaImageProps) {
  return <ImageAttempt key={src} src={src} {...props} />;
}

function ImageAttempt({ src, previewSrc, showLoading = false, onError, onLoad, ...props }: MediaImageProps) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  if (attempt >= (previewSrc ? 2 : 1)) {
    return (
      <span role="img" aria-label={`${props.alt} — temporarily unavailable`}
        className="absolute inset-0 grid place-items-center bg-black/10 px-3 text-center text-xs">
        Photograph temporarily unavailable
      </span>
    );
  }
  return (
    <>
    {showLoading && !loaded && (
      <span aria-hidden={props.loading !== "eager" ? true : undefined}
        role={props.loading === "eager" ? "status" : undefined}
        className="pointer-events-none absolute inset-0 z-[1] grid place-items-center px-2 text-center text-xs text-[#665f53]">
        <span className="rounded-full bg-[#f5f2e9]/95 px-3 py-1.5">Loading photograph…</span>
      </span>
    )}
    <Image {...props} key={attempt} src={attempt === 0 && previewSrc ? previewSrc : src} unoptimized
      onLoad={(event) => { setLoaded(true); onLoad?.(event); }}
      onError={(event) => {
        setLoaded(false);
        setAttempt((previous) => Math.min(2, previous + 1));
        onError?.(event);
      }} />
    </>
  );
}
