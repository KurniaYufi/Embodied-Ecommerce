"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

const SCROLL_THRESHOLD = 8;
/** Pages that open with a dark, full-width photo behind the header. */
const PHOTO_HEADER_PATHS = ["/", "/about"];

function subscribe(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}
const getScrolled = () => window.scrollY > SCROLL_THRESHOLD;
const getServerScrolled = () => false;

/**
 * Sticky header that stays transparent at the top of the page and gains its background once the
 * page is scrolled. On pages that open with a photo it sits over that photo, so it switches to light
 * text (`data-tone="light"`) until the background appears.
 */
export default function HeaderShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribe, getScrolled, getServerScrolled);
  const overHero = PHOTO_HEADER_PATHS.includes(pathname) && !scrolled;

  return (
    <header
      data-tone={overHero ? "light" : "default"}
      data-scrolled={scrolled || undefined}
      className={`group/header sticky top-0 z-40 border-b transition-[background-color,border-color,color] duration-300 ${
        scrolled
          ? "border-line bg-paper text-ink"
          : `border-transparent bg-transparent ${overHero ? "text-white" : "text-ink"}`
      }`}
    >
      {children}
    </header>
  );
}
