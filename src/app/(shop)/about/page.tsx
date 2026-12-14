import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About Us",
  description: "Modern, feminine, and quietly elegant, that's who we are.",
};

const PHOTOS = [
  { src: "/images/about/left.jpg", alt: "Woman wearing The Eden Set beside a brass wall lamp" },
  { src: "/images/about/center.jpg", alt: "Two women by a bed, one in The Eden Set and one in the Fleur Lace Top" },
  { src: "/images/about/right.jpg", alt: "Close-up of the lace shoulder on the Fleur Lace Top" },
];

export default function AboutPage() {
  return (
    <>
      {/* Pulled up so the photo sits behind the transparent header, like the homepage hero. */}
      <section className="relative isolate -mt-[calc(4rem+1px)] flex aspect-[9/10] w-full items-center justify-center overflow-hidden bg-neutral-950 text-white sm:aspect-[15/8] lg:-mt-[calc(4.5rem+1px)]">
        {/* Both crops stay lazy so the browser only downloads the one that is displayed. */}
        <Image
          src="/images/about/header-mobile.jpg"
          alt=""
          fill
          sizes="100vw"
          fetchPriority="high"
          className="-z-20 object-cover sm:hidden"
        />
        <Image
          src="/images/about/header-desktop.jpg"
          alt=""
          fill
          sizes="100vw"
          fetchPriority="high"
          className="-z-20 hidden object-cover sm:block"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-black/35" />
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/40 to-transparent" />
        <h1 className="px-5 text-center font-serif text-4xl font-medium tracking-[0.18em] uppercase sm:text-5xl lg:text-6xl">About Us</h1>
      </section>

      <div className="container-page max-w-3xl py-16 text-center lg:py-24">
        <p className="font-serif text-2xl leading-snug sm:text-3xl">
          Modern, feminine, and <span className="italic">quietly elegant</span>, that&apos;s who we are.
        </p>
        <p className="mt-6 text-[15px] leading-relaxed text-ink-soft">
          Every piece is designed to move with you, from day to night.
          <br />
          We make womenswear for the woman who feels like herself.
        </p>
      </div>

      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-3" aria-label="Embodied photos">
        {PHOTOS.map((photo) => (
          <li key={photo.src} className="relative aspect-[2/3] overflow-hidden bg-sunken">
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 640px) 34vw, 100vw" className="object-cover" />
          </li>
        ))}
      </ul>
    </>
  );
}
