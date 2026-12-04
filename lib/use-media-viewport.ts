"use client";

import { useEffect, useState, type RefObject } from "react";

// Prepare shortly before the section is reached, but play only while on-screen.
export function useMediaViewport(ref: RefObject<HTMLElement | null>) {
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motion.matches);
    const syncPage = () => setPageVisible(!document.hidden);
    syncMotion();
    syncPage();
    motion.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncPage);
    let nearby: IntersectionObserver | undefined;
    let viewport: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      nearby = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) setNear(true);
      }, { rootMargin: "800px 0px" });
      viewport = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= 0.15),
        { threshold: 0.15 });
      nearby.observe(node);
      viewport.observe(node);
    } else {
      setNear(true);
      setVisible(true);
    }
    return () => {
      nearby?.disconnect();
      viewport?.disconnect();
      motion.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncPage);
    };
  }, [ref]);
  return { near, visible: visible && pageVisible, reducedMotion };
}
