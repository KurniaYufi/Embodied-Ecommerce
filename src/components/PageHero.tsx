// A client component because React preloads the <img> of a server component even inside <picture>,
// which made computers download the phone photo too.
"use client";

import { getImageProps } from "next/image";

type Props = {
  title: string;
  desktop: string;
  /** Empty = the desktop photo is used on phones too. */
  mobile: string;
};

/** Full-width photo with the page title. Pages that use it are listed in PHOTO_PAGES in HeaderShell. */
export default function PageHero({ title, desktop, mobile }: Props) {
  const shared = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const { props: wide } = getImageProps({ ...shared, src: desktop, width: 2400, height: 1280 });
  const { props: narrow } = getImageProps({ ...shared, src: mobile || desktop, width: 1200, height: 1333 });

  return (
    // Pulled up so the photo sits behind the transparent header, like the homepage hero.
    <section className="relative isolate -mt-[calc(4rem+1px)] flex aspect-[9/10] w-full items-center justify-center overflow-hidden bg-stone-500 text-white sm:aspect-[15/8] lg:-mt-[calc(4.5rem+1px)]">
      {/* A picture element, so the browser only downloads the crop it shows and starts on it right away. */}
      <picture>
        <source media="(min-width: 640px)" srcSet={wide.srcSet} sizes="100vw" />
        <img {...narrow} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      </picture>
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/35" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/40 to-transparent" />
      {/* Longer titles start smaller, so words like "Information" fit on a phone. */}
      <h1
        className={`px-5 text-center font-serif font-medium tracking-[0.18em] text-balance uppercase sm:text-5xl lg:text-6xl ${
          title.length > 12 ? "text-[1.75rem] leading-tight" : "text-4xl"
        }`}
      >
        {title}
      </h1>
    </section>
  );
}
