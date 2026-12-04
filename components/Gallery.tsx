"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import SiteHeader from "@/components/SiteHeader";
import HeroSection from "@/components/HeroSection";
import CollectionSection from "@/components/CollectionSection";
import FilmsSection from "@/components/FilmsSection";
import SiteFooter from "@/components/SiteFooter";
import PhotoLightbox from "@/components/PhotoLightbox";
import VideoLightbox from "@/components/VideoLightbox";
import ScrollFeedback from "@/components/ScrollFeedback";
import MediaWarmup from "@/components/MediaWarmup";
import type { Photo } from "@/lib/photos";
import { PHOTO_BATCH_SIZE } from "@/lib/photo-batches";
gsap.registerPlugin(useGSAP, ScrollTrigger);
export default function Gallery({ photos }: { photos: Photo[] }) {
  const [selected, setSelected] = useState("all");
  const [active, setActive] = useState<number | null>(null);
  const [video, setVideo] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [expanding, startExpansion] = useTransition();
  const root = useRef<HTMLElement>(null);
  const filtered = useMemo(
    () =>
      selected === "all"
        ? photos
        : photos.filter((p) => p.category === selected),
    [photos, selected],
  );
  const visible = useMemo(() => showAll ? filtered : filtered.slice(0, PHOTO_BATCH_SIZE), [filtered, showAll]);
  const cover = photos.find((p) => p.category === "main-area" && p.width / p.height > 1.3)
    || photos.find((p) => p.category === "main-area") || photos[0];
  useGSAP(
    () => {
      const motion = gsap.matchMedia(root);
      motion.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".hero-reveal", {
          y: 24,
          duration: 0.75,
          stagger: 0.08,
          ease: "back.out(1.25)",
        });
        gsap.utils.toArray<HTMLElement>(".reveal-section").forEach((el) =>
          gsap.fromTo(el, { y: 18 }, {
            y: 0,
            duration: 0.65,
            ease: "back.out(1.35)",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
          }),
        );
      });
      return () => motion.revert();
    },
    { scope: root },
  );
  // The film/footer triggers move when more photos are added.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(frame);
  }, [selected, showAll]);
  useEffect(() => {
    if (active === null && !video) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActive(null);
        setVideo(null);
      }
      if (active !== null && e.key === "ArrowRight")
        setActive((active + 1) % filtered.length);
      if (active !== null && e.key === "ArrowLeft")
        setActive((active - 1 + filtered.length) % filtered.length);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [active, video, filtered]);
  const changeCategory = (id: string) => {
    if (id !== selected) {
      setShowAll(false);
      setActive(null);
      setSelected(id);
    }
    document
      .getElementById("collection")
      ?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <main ref={root} className="nyota-gallery">
      <ScrollFeedback suspended={active !== null || video !== null} />
      <SiteHeader />
      <HeroSection cover={cover} />
      <MediaWarmup photos={filtered} />
      <CollectionSection selected={selected} filtered={filtered} visible={visible} showAll={showAll} expanding={expanding} onSelect={changeCategory} onShowAll={() => startExpansion(() => setShowAll(true))} onOpen={setActive} />
      <FilmsSection onOpen={setVideo} suspended={video !== null || active !== null} />
      <SiteFooter />
      <PhotoLightbox active={active} photos={filtered} onClose={() => setActive(null)} onChange={setActive} />
      <VideoLightbox video={video} onClose={() => setVideo(null)} />
    </main>
  );
}
