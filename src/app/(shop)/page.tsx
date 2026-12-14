import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { toProductCard } from "@/lib/products";
import { formatRupiah } from "@/lib/format";
import Marquee from "@/components/Marquee";
import ProductImage from "@/components/ProductImage";
import ShopProductCard from "@/components/ShopProductCard";
import SectionHeading from "@/components/SectionHeading";
import { ArrowRightIcon } from "@/components/Icons";

const LOOKBOOK = [
  { image: "/images/lookbook-1.jpg", caption: "Slow mornings · The Eden Set" },
  { image: "/images/lookbook-2.jpg", caption: "Day to night · Fleur Lace Top" },
];

export default async function HomePage() {
  const [featuredRaw, latestRaw] = await Promise.all([
    prisma.product.findFirst({ where: { isBestseller: true, stock: { gt: 0 } }, orderBy: { id: "asc" } }),
    prisma.product.findMany({ orderBy: { createdAt: "desc" }, take: 4, include: { reviews: { select: { rating: true } } } }),
  ]);

  const featured = featuredRaw ?? (await prisma.product.findFirst({ orderBy: { id: "asc" } }));
  const latest = latestRaw.map(toProductCard);
  // Tiles show each piece's last gallery shot so they don't repeat the cover photos in the grid below.
  const tiles = latestRaw.map((p) => ({ slug: p.slug, name: p.name, gradient: p.gradient, image: p.images.at(-1) ?? p.image }));
  const details = latestRaw
    .filter((p) => p.images.length > 0)
    .slice(0, 2)
    .map((p) => ({ slug: p.slug, name: p.name, gradient: p.gradient, image: p.images[0] }));

  return (
    <>
      {/* Hero */}
      <section className="relative isolate -mt-[calc(4rem+1px)] overflow-hidden bg-neutral-950 text-white lg:-mt-[calc(4.5rem+1px)]">
        <Image
          src="/images/hero-mobile.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 object-cover object-center lg:hidden"
        />
        <Image
          src="/images/hero-desktop.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="-z-20 hidden object-cover object-center lg:block"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/45 to-black/10 lg:bg-gradient-to-r lg:from-black/85 lg:via-black/45 lg:to-transparent"
        />
        {/* Keeps the transparent header legible over the top of the photo. */}
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-black/55 to-transparent" />
        <div className="container-wide flex min-h-[min(92svh,56rem)] flex-col justify-end pt-48 pb-14 lg:justify-center lg:pt-36 lg:pb-24">
          <div className="animate-fade-up max-w-xl">
            <h1 className="font-serif text-[clamp(3.25rem,9vw,7.5rem)] leading-[0.92] font-medium tracking-tight">
              Feel like
              <br />
              <span className="italic">yourself.</span>
            </h1>
            <p className="mt-7 max-w-md text-[15px] leading-relaxed text-white/75">
              Modern, feminine, and quietly elegant — pieces designed to move with you, from day to night.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href="/collection" className="btn btn-on-dark">
                Shop the Collection
              </Link>
              <Link href="/collection?category=new" className="btn btn-outline-on-dark">
                New Arrivals
              </Link>
            </div>
          </div>
        </div>

        {featured && (
          <Link
            href={`/product/${featured.slug}`}
            className="group absolute right-16 bottom-10 hidden items-center gap-4 bg-black/45 p-3 pr-5 backdrop-blur-md transition-colors hover:bg-black/60 lg:flex xl:right-20"
          >
            <span className="h-20 w-16 shrink-0 overflow-hidden bg-white">
              <ProductImage image={featured.image} gradient={featured.gradient} alt="" decorative />
            </span>
            <span className="text-sm">
              <span className="block text-[10px] tracking-[0.24em] text-white/60 uppercase">
                {featured.isBestseller ? "Bestseller" : "Featured"}
              </span>
              <span className="mt-1 block">{featured.name}</span>
              <span className="block text-white/70 tabular-nums">{formatRupiah(featured.price)}</span>
            </span>
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        )}
      </section>

      <Marquee
        items={["modern · feminine · quietly elegant", "made to move with you", "day to night", "feels like yourself", "new arrival"]}
      />

      {/* Shop the pieces — full-bleed tiles */}
      {tiles.length > 0 && (
        <section aria-label="Shop the collection" className="pt-2">
          <ul className={`grid gap-1 ${tiles.length === 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-2"} ${tiles.length >= 4 ? "lg:grid-cols-4" : ""}`}>
            {tiles.map((t) => (
              <li key={t.slug}>
                <Link href={`/product/${t.slug}`} className="group relative block aspect-[3/4] overflow-hidden bg-sunken">
                  <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                    <ProductImage image={t.image} gradient={t.gradient} alt="" decorative />
                  </div>
                  <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/45 to-transparent" />
                  <div className="absolute bottom-4 left-4 text-white sm:bottom-6 sm:left-6">
                    <p className="font-serif text-lg font-medium tracking-[0.12em] uppercase sm:text-2xl">{t.name}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] tracking-[0.18em] uppercase opacity-90">
                      Shop now <ArrowRightIcon className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* New arrivals */}
      <section id="collection" aria-labelledby="latest-heading" className="container-page pt-20 lg:pt-28">
        <SectionHeading id="latest-heading" title="New Arrivals" centered />
        {latest.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted">New pieces are on their way.</p>
        ) : (
          <>
            <div className={`mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-4 ${latest.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              {latest.map((p) => (
                <ShopProductCard key={p.id} product={p} />
              ))}
            </div>
            <div className="mt-12 text-center">
              <Link href="/collection" className="group inline-flex items-center gap-2 text-[12px] font-medium tracking-[0.18em] text-ink uppercase">
                <span className="link">View all products</span>
                <ArrowRightIcon className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* Detail band — two half-width close-ups */}
      {details.length === 2 && (
        <section aria-label="Details" className="pt-20 lg:pt-28">
          <div className="grid grid-cols-2">
            {details.map((d) => (
              <Link key={d.slug} href={`/product/${d.slug}`} aria-label={d.name} className="group relative block aspect-[4/5] overflow-hidden bg-sunken lg:aspect-[5/4]">
                <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                  <ProductImage image={d.image} gradient={d.gradient} alt="" decorative />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* About us */}
      <section id="studio" aria-labelledby="studio-heading" className="container-page scroll-mt-24 pt-20 lg:pt-28">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <div className="aspect-[4/5] max-w-md overflow-hidden bg-sunken">
              <ProductImage image="/images/about.jpg" alt="" decorative />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <p className="eyebrow">About Us</p>
            <h2 id="studio-heading" className="display mt-4 text-4xl leading-tight sm:text-5xl">
              Modern, feminine, and <span className="italic">quietly elegant</span> — that&apos;s who we are.
            </h2>
            <p className="mt-6 max-w-lg text-[15px] leading-relaxed text-ink-soft">
              Every piece is designed to move with you, from day to night.
            </p>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-soft">
              We make womenswear for the woman who feels like herself. Slow production, limited quantities,
              thoughtful design. Nothing more.
            </p>
            <Link href="/collection" className="btn btn-secondary mt-8">
              Discover the Collection
            </Link>
          </div>
        </div>
      </section>

      {/* Lookbook — editorial images with captions */}
      <section id="lookbook" aria-labelledby="lookbook-heading" className="container-page scroll-mt-24 pt-20 lg:pt-28">
        <SectionHeading id="lookbook-heading" title="The Lookbook" centered />
        <div className="mx-auto mt-10 grid max-w-4xl grid-cols-1 gap-12 sm:grid-cols-2 sm:gap-6">
          {LOOKBOOK.map((look) => (
            <figure key={look.image}>
              <Link href="/collection" className="group block aspect-[4/5] overflow-hidden bg-sunken">
                <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                  <ProductImage image={look.image} alt={look.caption} />
                </div>
              </Link>
              <figcaption className="mt-4 text-center text-[13px] tracking-[0.08em] text-ink-soft">{look.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>
    </>
  );
}
