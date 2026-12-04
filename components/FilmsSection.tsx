
"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Pause,
  Play,
} from "lucide-react";
import { videos } from "@/data/videos";
import { filmPreview } from "@/lib/delivery-media";
import { filmPoster } from "@/lib/media-policy";
import { useMediaViewport } from "@/lib/use-media-viewport";

const PLAY_SECONDS = 30;

export default function FilmsSection({
  onOpen,
  suspended = false,
}: {
  onOpen?: (id: string) => void;
  suspended?: boolean;
}) {
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [slow, setSlow] = useState(false);
  const [manual, setManual] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const { near, visible, reducedMotion } = useMediaViewport(sectionRef);

  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStart = useRef<number | null>(null);

  const current = videos[active];
  const preview = filmPreview(current.src);

  const goTo = (index: number) => {
    const target = (index + videos.length) % videos.length;
    if (target === active) return;
    setActive(target);
    setProgress(0);
    setError(false);
    setPaused(false);
    setHasFrame(false);
    setBuffering(false);
    setSlow(false);
  };

  const next = () => goTo(active + 1);
  const previous = () => goTo(active - 1);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !near) return;
    if (!visible || suspended || paused || (reducedMotion && !manual)) {
      video.pause();
      return;
    }
    let cancelled = false;
    video.muted = muted;
    video.play().catch(() => {
      if (!cancelled && !video.error) setPaused(true);
    });
    return () => { cancelled = true; };
  }, [active, near, visible, suspended, paused, reducedMotion, manual, muted]);

  useEffect(() => {
    if (!near || !visible || suspended || (hasFrame && !buffering) || error || paused || (reducedMotion && !manual)) return;
    const timer = window.setTimeout(() => setSlow(true), 10000);
    return () => window.clearTimeout(timer);
  }, [active, near, visible, suspended, hasFrame, buffering, error, paused, reducedMotion, manual]);

  const togglePause = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || error) {
      setManual(true);
      setPaused(false);
      setSlow(false);
      if (error || video.error) {
        setError(false);
        setHasFrame(false);
        setProgress(0);
        video.load();
      }
      video.muted = muted;
      video.play().catch(() => { if (videoRef.current === video) setPaused(true); });
    } else {
      video.pause();
      setPaused(true);
    }
  };

  const updateProgress = () => {
    const video = videoRef.current;
    if (!video) return;

    const elapsed = video.currentTime;
    setProgress(
      Math.min((elapsed / PLAY_SECONDS) * 100, 100)
    );

    if (elapsed >= PLAY_SECONDS) {
      next();
    }
  };

  if (!videos.length) {
    return (
      <section
        id="films"
        className="flex min-h-[60svh] items-center justify-center bg-[#20352c] px-6 text-center text-white"
      >
        <div>
          <p className="mb-4 text-xs uppercase tracking-[0.25em]">
            Nyota Springs Films
          </p>
          <h2 className="font-display text-4xl font-normal">
            Moments in motion. Coming soon.
          </h2>
        </div>
      </section>
    );
  }

  return (
    <section
      id="films"
      ref={sectionRef}
      aria-label="Nyota Springs film collection"
      className="relative isolate h-[100svh] min-h-[520px] overflow-hidden sm:min-h-[480px] bg-[#14231c] text-white"
    >
      {/* The approved representative photo stays visible during buffering/failure. */}
      <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url("${filmPoster(current.id)}")` }} />
      {/* Prepare metadata after startup or near the viewport; only play on-screen. */}
      <video
        key={current.id}
        ref={videoRef}
        src={near ? preview : undefined}
        poster={filmPoster(current.id)}
        muted={muted}
        aria-label={current.title}
        playsInline
        preload={visible ? "auto" : "metadata"}
        disablePictureInPicture
        onTimeUpdate={updateProgress}
        onEnded={next}
        onPlaying={() => { setHasFrame(true); setBuffering(false); setSlow(false); setError(false); }}
        onWaiting={() => setBuffering(true)}
        onError={() => { setError(true); setHasFrame(false); setBuffering(false); setSlow(false); setPaused(true); }}
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${hasFrame ? "opacity-100" : "opacity-0"}`}
      />

      {/* Subtle overlay: leave central watermark visible */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/30" />

      {/* Swipe support */}
      <div
        className="absolute inset-0 z-10"
        onTouchStart={(event) => {
          touchStart.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;

          const delta =
            event.changedTouches[0].clientX -
            touchStart.current;

          if (Math.abs(delta) > 60) {
            if (delta < 0) next();
            else previous();
          }

          touchStart.current = null;
        }}
      />

      {/* Top heading */}
      <div className="reveal-section pointer-events-none absolute left-4 right-4 top-6 z-20 sm:left-10 sm:top-8 sm:right-10 lg:left-20">
        <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-white/75 sm:text-xs">
          Movement & Memory
        </p>
        <h2 className="font-display text-[clamp(1.7rem,7vw,3rem)] font-normal leading-tight sm:text-5xl">
          Beyond <em>the frame.</em>
        </h2>
      </div>

      {/* Bottom content */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-20 px-4 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-10 sm:pb-10 lg:px-20 lg:pb-12">
        <div className="mb-5 flex flex-col items-start gap-4 min-[430px]:flex-row min-[430px]:items-end min-[430px]:justify-between sm:mb-7">
          <div className="min-w-0 max-w-full min-[430px]:max-w-[75%]">
            <p className="mb-3 text-[10px] uppercase tracking-[0.25em] text-white/70">
              Nyota Springs · Maasai Mara
            </p>

            <h3 className="font-display text-[clamp(1.7rem,7vw,3rem)] font-normal leading-tight sm:text-5xl lg:text-6xl">
              {current.title}
            </h3>

            <p className="mt-3 text-xs text-white/70 sm:text-sm">
              {String(active + 1).padStart(2, "0")} /{" "}
              {String(videos.length).padStart(2, "0")}
              {" · "}
              30-second preview
            </p>
            {onOpen && (
              <button type="button" onClick={() => onOpen(current.id)}
                className="pointer-events-auto mt-3 text-xs underline underline-offset-4 text-white/90">
                Watch full film
              </button>
            )}
          </div>

          {/* Video controls */}
          <div className="pointer-events-auto flex items-center gap-2 self-end min-[430px]:self-auto">
            <button
              type="button"
              onClick={togglePause}
              aria-label={error ? "Retry film" : paused || (reducedMotion && !manual) ? "Play video" : "Pause video"}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-black/25 backdrop-blur-md transition hover:bg-white/20 sm:h-12 sm:w-12"
            >
              {paused || error || (reducedMotion && !manual) ? <Play size={18} /> : <Pause size={18} />}
            </button>

            <button
              type="button"
              onClick={() => setMuted(!muted)}
              aria-label={muted ? "Unmute video" : "Mute video"}
              className="grid h-10 w-10 place-items-center rounded-full border border-white/40 bg-black/25 backdrop-blur-md transition hover:bg-white/20 sm:h-12 sm:w-12"
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>

        {/* Previous / next */}
        <div className="pointer-events-auto mb-5 flex items-center justify-between sm:mb-7">
          <button
            type="button"
            onClick={previous}
            aria-label="Previous film"
            className="flex items-center gap-2 text-xs tracking-wider text-white/85 transition hover:text-white"
          >
            <ArrowLeft size={20} />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <button
            type="button"
            onClick={next}
            aria-label="Next film"
            className="flex items-center gap-2 text-xs tracking-wider text-white/85 transition hover:text-white"
          >
            <span className="hidden sm:inline">Next film</span>
            <ArrowRight size={20} />
          </button>
        </div>

        {/* Progress segments */}
        <div className="pointer-events-auto flex gap-1.5">
          {videos.map((film, index) => (
            <button
              key={film.id}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Play ${film.title}`}
              aria-current={index === active ? "true" : undefined}
              className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/30 sm:h-1"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-white transition-[width] duration-150"
                style={{
                  width:
                    index < active
                      ? "100%"
                      : index === active
                        ? `${progress}%`
                        : "0%",
                }}
              />
            </button>
          ))}
        </div>

        {error ? (
          <p role="alert" className="mt-4 text-sm text-amber-200">
            This film could not be loaded. Press Play to retry or select another film.
          </p>
        ) : (!hasFrame || buffering) && visible && !suspended && !paused && (!reducedMotion || manual) ? (
          <p role="status" className="mt-4 flex items-center gap-2 text-xs text-white/85">
            <span aria-hidden="true" className="nyota-loading-dot" />
            {slow ? "The film is taking longer to load. You can select another film." : hasFrame ? "Buffering film…" : "Loading film…"}
          </p>
        ) : null}
      </div>
    </section>
  );
}
