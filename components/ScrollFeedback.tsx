"use client";

import { useEffect, useRef, useState } from "react";
import { pageScrollState } from "@/lib/scroll-progress";

// Update a single decorative transform, not the whole gallery, on scroll.
export default function ScrollFeedback({ suspended = false }: { suspended?: boolean }) {
  const bar = useRef<HTMLDivElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    if (suspended) return;
    let frame = 0;
    let previousEnd: boolean | undefined;
    const update = () => {
      frame = 0;
      const root = document.scrollingElement || document.documentElement;
      const { progress, atEnd: end } = pageScrollState(root.scrollTop, root.scrollHeight, root.clientHeight);
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
      if (end !== previousEnd) {
        previousEnd = end;
        setAtEnd(end);
      }
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(document.body);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
    };
  }, [suspended]);
  return (
    <>
      <div hidden={suspended} aria-hidden="true" className="nyota-scroll-track pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden bg-white/15">
        <div ref={bar} className="nyota-scroll-fill h-full w-full bg-[#d9b4a0]" />
      </div>
      <span className="sr-only" role="status">{!suspended && atEnd ? "You have reached the end of the gallery." : ""}</span>
    </>
  );
}
