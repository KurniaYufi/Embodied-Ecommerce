/** Whether the photo behind the transparent header is dark (white text) or light paper (dark text). */
export type HeroTone = "dark" | "light";

let current: HeroTone | null = null;
const listeners = new Set<() => void>();

/** Set by the hero for the slide on screen; null once the hero is gone. */
export function setHeroTone(tone: HeroTone | null) {
  if (tone === current) return;
  current = tone;
  listeners.forEach((listener) => listener());
}
export function subscribeHeroTone(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const getHeroTone = () => current;
export const getServerHeroTone = () => null;
