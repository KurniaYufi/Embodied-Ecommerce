import type { Metadata } from "next";
import Link from "next/link";
import PageHero from "@/components/PageHero";
import { getSiteContent } from "@/lib/getSiteContent";
import { normalizePhone } from "@/lib/phone";

export const metadata: Metadata = { title: "Find Us" };

export default async function FindUsPage() {
  const { findUs } = await getSiteContent();

  // Only what the shop filled in is shown.
  const channels = [
    findUs.address && { label: "Visit us", text: findUs.address, href: findUs.mapsUrl || null },
    findUs.instagram && { label: "Instagram", text: `@${findUs.instagram}`, href: `https://www.instagram.com/${findUs.instagram}` },
    findUs.tiktok && { label: "TikTok", text: `@${findUs.tiktok}`, href: `https://www.tiktok.com/@${findUs.tiktok}` },
    findUs.whatsapp && { label: "WhatsApp", text: findUs.whatsapp, href: `https://wa.me/62${normalizePhone(findUs.whatsapp)}` },
    findUs.email && { label: "Email", text: findUs.email, href: `mailto:${findUs.email}` },
  ].filter((channel) => !!channel);

  return (
    <>
      <PageHero title="Find Us" desktop={findUs.headerDesktop} mobile={findUs.headerMobile} />
      <div className="container-page max-w-2xl pt-10 text-center lg:pt-12">
        <p className="font-serif text-xl leading-snug sm:text-2xl text-balance">{findUs.intro}</p>
        {channels.length > 0 && (
          <dl className="mt-8 divide-y divide-line border-y border-line">
            {channels.map((channel) => (
              <div key={channel.label} className="py-4">
                <dt className="eyebrow">{channel.label}</dt>
                <dd className="mt-1 text-[17px] break-words whitespace-pre-line">
                  {channel.href ? (
                    <a
                      href={channel.href}
                      {...(channel.href.startsWith("https") && { target: "_blank", rel: "noreferrer" })}
                      className="link"
                    >
                      {channel.text}
                    </a>
                  ) : (
                    channel.text
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/collection" className="btn btn-primary">
            Shop the Collection
          </Link>
          <Link href="/contact" className="btn btn-secondary">
            Contact us
          </Link>
        </div>
      </div>
    </>
  );
}
