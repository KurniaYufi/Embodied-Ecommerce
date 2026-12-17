import type { Metadata } from "next";
import Image from "next/image";
import PageHero from "@/components/PageHero";
import { getSiteContent } from "@/lib/getSiteContent";
import { toParagraphs } from "@/lib/siteContent";

export async function generateMetadata(): Promise<Metadata> {
  return { title: "About Us", description: (await getSiteContent()).about.intro };
}

export default async function AboutPage() {
  const { about } = await getSiteContent();

  return (
    <>
      <PageHero title="About Us" desktop={about.headerDesktop} mobile={about.headerMobile} />

      <div className="container-page max-w-3xl py-16 text-center lg:py-24">
        <div className="space-y-6 text-[15px] leading-relaxed text-ink-soft sm:text-base sm:leading-relaxed">
          <p>{about.intro}</p>
          {toParagraphs(about.story).map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-3" aria-label="Embodied photos">
        {about.photos.map((photo, i) => (
          <li key={i} className="relative aspect-[2/3] overflow-hidden bg-sunken">
            <Image src={photo.image} alt={photo.alt} fill sizes="(min-width: 640px) 34vw, 100vw" className="object-cover" />
          </li>
        ))}
      </ul>
    </>
  );
}
