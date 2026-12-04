"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { DEFAULT_HERO_VIDEO, resolveHeroVideo, filmPoster } from "@/lib/media-policy";
import { useMediaViewport } from "@/lib/use-media-viewport";

interface HeroMediaProps {
  src?: string;
  cover?: string;
}

export default function HeroMedia({ src, cover }: HeroMediaProps) {
  const root = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const initial = resolveHeroVideo(src ?? process.env.NEXT_PUBLIC_HERO_VIDEO_URL);
  const [source, setSource] = useState(initial);
  const [playing, setPlaying] = useState(false);
  const [manual, setManual] = useState(false);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const { visible, reducedMotion } = useMediaViewport(root);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!visible || (reducedMotion && !manual)) {
      video.pause();
      return;
    }
    let cancelled = false;
    video.muted = true;
    video.play().catch(() => {
      if (!cancelled && !video.error) setNeedsPlay(true);
    });
    return () => { cancelled = true; };
  }, [source, visible, reducedMotion, manual]);

  useEffect(() => {
    if (!visible || playing || reducedMotion) return;
    const timer = window.setTimeout(() => setNeedsPlay(true), 10000);
    return () => window.clearTimeout(timer);
  }, [source, visible, playing, reducedMotion]);

  // If the custom WordPress film was removed, try the existing default once.
  const handleError = () => {
    setPlaying(false);
    if (source !== DEFAULT_HERO_VIDEO) {
      setSource(DEFAULT_HERO_VIDEO);
      setNeedsPlay(false);
    } else {
      setNeedsPlay(true);
    }
  };

  const play = () => {
    const video = videoRef.current;
    if (!video) return;
    setManual(true);
    setNeedsPlay(false);
    if (video.error) video.load();
    video.muted = true;
    video.play().catch(() => setNeedsPlay(true));
  };

  return (
    <div ref={root} className="absolute inset-0 overflow-hidden bg-[#101a14]">
      {/* Small local approved photo is available even if WordPress is unavailable. */}
      <Image src={filmPoster("main-area")} alt="" fill unoptimized priority sizes="100vw"
        className="object-cover object-center" />
      {cover && !coverFailed && (
        <Image src={cover} alt="" fill sizes="100vw" quality={75} loading="eager"
          fetchPriority="low" onError={() => setCoverFailed(true)}
          className="object-cover object-center" />
      )}
      <video
        key={source}
        ref={videoRef}
        src={source}
        loop
        muted
        playsInline
        preload="auto"
        poster={filmPoster("main-area")}
        disablePictureInPicture
        onPlaying={() => { setPlaying(true); setNeedsPlay(false); }}
        onError={handleError}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${playing ? "opacity-100" : "opacity-0"}`}
      />
      {(needsPlay || (reducedMotion && !manual)) && (
        <button type="button" onClick={play}
          className="absolute right-5 top-24 z-20 inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/55 px-4 py-2 text-xs text-white sm:right-12">
          <Play size={16} /> Play background film
        </button>
      )}
    </div>
  );
}
