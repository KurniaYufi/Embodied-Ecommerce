"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getImageProps } from "next/image";
import { setHeroTone, type HeroTone } from "@/lib/heroTone";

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

/** `tone` describes the photo: text on a "light" one turns dark. Without a `mobile` photo, phones show the desktop one. */
export type HeroSlide = { desktop: string; mobile: string; tone: HeroTone };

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

  const tone = slides[state.index]?.tone ?? "dark";
  useEffect(() => setHeroTone(tone), [tone]);
  useEffect(() => () => setHeroTone(null), []);

  return (
    <section
      data-tone={tone === "light" ? "on-paper" : "light"}
      aria-label="Campaign photos"
      className="group/hero relative isolate -mt-[calc(4rem+1px)] overflow-hidden bg-neutral-950 text-white lg:-mt-[calc(4.5rem+1px)]"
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
        // The browser picks one crop, so only the displayed one is downloaded. The first slide loads right away.
        const loading = i === 0 ? ({ loading: "eager", fetchPriority: "high" } as const) : ({ loading: "lazy" } as const);
        const common = { alt: "", fill: true, sizes: "100vw", ...loading };
        const desktop = getImageProps({ ...common, src: slide.desktop }).props;
        const mobile = getImageProps({ ...common, src: slide.mobile || slide.desktop }).props;
        return (
          <div key={i} aria-hidden className={`absolute inset-0 -z-20 ${slide.tone === "light" ? "bg-sunken" : ""} ${motion} ${active || leaving ? "" : "invisible"}`}>
            <picture>
              <source media="(min-width: 64rem)" srcSet={desktop.srcSet} sizes="100vw" />
              <img {...mobile} alt="" className="object-cover object-center" />
            </picture>
          </div>
        );
      })}
      {/* Keep the transparent header and the buttons legible over the photos. */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/55 to-transparent transition-opacity duration-700 group-data-[tone=on-paper]/hero:opacity-0" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-64 bg-gradient-to-t from-black/55 to-transparent transition-opacity duration-700 group-data-[tone=on-paper]/hero:opacity-0" />

      {children}

      {count > 1 && (
        <div className="absolute inset-x-0 bottom-1.5 flex justify-center">
          {slides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(() => i, i > state.index ? "next" : "prev")}
              aria-label={`Show photo ${i + 1} of ${count}`}
              aria-current={i === state.index || undefined}
              className="group/dash px-1 py-3"
            >
              <span
                className={`block h-0.5 w-9 bg-current transition-opacity duration-500 ${
                  i === state.index ? "opacity-100" : "opacity-40 group-hover/dash:opacity-70"
                } group-data-[tone=on-paper]/hero:text-ink`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
