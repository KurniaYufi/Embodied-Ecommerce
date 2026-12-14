"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";

const INTERVAL_MS = 5000;
/** Keep in sync with the hero-slide animation duration in globals.css. */
const SLIDE_MS = 900;
const SWIPE_THRESHOLD = 40;

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export type HeroSlide = { desktop: string; mobile: string };

type SlideState = { index: number; prev: number | null; direction: "next" | "prev" };

/** Full-bleed hero whose background photos slide automatically. `children` sit on top of the photos. */
export default function HeroSlider({ slides, children }: { slides: HeroSlide[]; children?: React.ReactNode }) {
  const count = slides.length;
  const [state, setState] = useState<SlideState>({ index: 0, prev: null, direction: "next" });
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
  const movedAt = useRef(0);
  const touchX = useRef<number | null>(null);

  const go = useCallback((resolve: (index: number) => number, direction: "next" | "prev") => {
    // Ignore input while a slide is still moving, otherwise photos would jump.
    const now = Date.now();
    if (now - movedAt.current < SLIDE_MS) return;
    movedAt.current = now;
    setState((s) => {
      const index = resolve(s.index);
      return index === s.index ? s : { index, prev: s.index, direction };
    });
  }, []);
  const next = useCallback(() => go((i) => (i + 1) % count, "next"), [go, count]);
  const previous = useCallback(() => go((i) => (i - 1 + count) % count, "prev"), [go, count]);

  // Restarts after every change, so a swipe always gets a full interval.
  const autoplay = !reducedMotion && count > 1;
  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) next();
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [autoplay, next, state.index]);

  return (
    <section
      aria-label="Campaign photos"
      className="relative isolate -mt-[calc(4rem+1px)] overflow-hidden bg-neutral-950 text-white lg:-mt-[calc(4.5rem+1px)]"
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (delta <= -SWIPE_THRESHOLD) next();
        else if (delta >= SWIPE_THRESHOLD) previous();
      }}
    >
      {slides.map((slide, i) => {
        const active = i === state.index;
        const leaving = i === state.prev;
        const motion =
          state.prev === null ? "" : active ? `hero-slide-in-${state.direction}` : leaving ? `hero-slide-out-${state.direction}` : "";
        // Both crops stay lazy so the browser only downloads the one that is displayed.
        const loading = i === 0 ? ({ fetchPriority: "high" } as const) : {};
        return (
          <div key={slide.desktop} aria-hidden className={`absolute inset-0 -z-20 ${motion} ${active || leaving ? "" : "invisible"}`}>
            <Image src={slide.mobile} alt="" fill sizes="100vw" className="object-cover object-center lg:hidden" {...loading} />
            <Image src={slide.desktop} alt="" fill sizes="100vw" className="hidden object-cover object-center lg:block" {...loading} />
          </div>
        );
      })}
      {/* Keep the transparent header and the buttons legible over the photos. */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/55 to-transparent" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-black/55 to-transparent" />

      {children}
    </section>
  );
}
