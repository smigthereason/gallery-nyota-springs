"use client";
import { X } from "lucide-react";
import { filmPoster } from "@/lib/media-policy";
import { videos } from "@/data/videos";
export default function VideoLightbox({
  video,
  onClose,
}: {
  video: string | null;
  onClose: () => void;
}) {
  const item = videos.find((v) => v.id === video);
  if (!item) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Video viewer"
      className="fixed inset-0 z-[100] flex h-[100dvh] w-screen flex-col overflow-hidden bg-[#0d1711] text-white"
    >
      <div className="relative z-10 flex w-full shrink-0 items-center justify-between px-4 py-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-10 sm:py-5">
        <span className="text-xs tracking-widest uppercase">
          Nyota Springs films
        </span>
        <button
          onClick={onClose}
          aria-label="Close video"
          className="grid h-11 w-11 place-items-center rounded-full border border-white/30"
        >
          <X />
        </button>
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden px-2 pb-[max(12px,env(safe-area-inset-bottom))] sm:px-6">
      <video
        key={item.id}
        src={item.src}
        poster={filmPoster(item.id)}
        controls
        autoPlay
        playsInline
        preload="none"
        className="block max-h-full h-auto w-auto max-w-full max-w-6xl object-contain"
      />
      </div>
    </div>
  );
}
