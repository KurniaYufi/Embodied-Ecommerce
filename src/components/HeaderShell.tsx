"use client";

import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { getHeroTone, getServerHeroTone, subscribeHeroTone, type HeroTone } from "@/lib/heroTone";

const SCROLL_THRESHOLD = 8;
/** Pages that open with a full-width photo behind the header (PageHero). */
const PHOTO_PAGES = ["/about", "/find-us", "/shipping-information", "/terms-and-conditions", "/returns-and-exchanges"];

function subscribe(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}
const getScrolled = () => window.scrollY > SCROLL_THRESHOLD;
const getServerScrolled = () => false;

/**
 * Sticky header that stays transparent at the top of the page and gains its background once the
 * page is scrolled. On pages that open with a photo it sits over that photo, so until the background
 * appears it uses light text on dark photos (`data-tone="light"`) and dark text on light ones
 * (`data-tone="on-paper"`, also in dark mode).
 */
export default function HeaderShell({ homeTone, children }: { homeTone: HeroTone; children: React.ReactNode }) {
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribe, getScrolled, getServerScrolled);
  const slideTone = useSyncExternalStore(subscribeHeroTone, getHeroTone, getServerHeroTone);
  const firstTone = pathname === "/" ? homeTone : PHOTO_PAGES.includes(pathname) ? "dark" : null;
  const photo = firstTone && !scrolled ? (slideTone ?? firstTone) : null;

  return (
    <header
      data-tone={photo === "dark" ? "light" : photo === "light" ? "on-paper" : "default"}
      data-scrolled={scrolled || undefined}
      className={`group/header sticky top-0 z-40 border-b transition-[background-color,border-color,color] duration-300 ${
        scrolled
          ? "border-line bg-paper text-ink"
          : `border-transparent bg-transparent ${photo === "dark" ? "text-white" : "text-ink"}`
      }`}
    >
      {children}
    </header>
  );
}
