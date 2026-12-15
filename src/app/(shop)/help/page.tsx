import type { Metadata } from "next";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSiteContent } from "@/lib/getSiteContent";
import { toParagraphs } from "@/lib/siteContent";
import { parseSizeChart } from "@/lib/sizeChart";
import SizeChartTable from "@/components/SizeChartTable";

export const metadata: Metadata = { title: "Help" };

const SECTIONS = [
  { id: "sizing", label: "Sizing Guide" },
  { id: "shipping", label: "Shipping" },
  { id: "returns", label: "Returns" },
  { id: "contact", label: "Contact" },
];

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-soft">
      {toParagraphs(text).map((paragraph, i) => (
        <p key={i}>{paragraph}</p>
      ))}
    </div>
  );
}

export default async function HelpPage() {
  const { help } = await getSiteContent();
  const products = await prisma.product.findMany({
    where: { sizeChart: { not: Prisma.DbNull } },
    orderBy: { name: "asc" },
    select: { slug: true, name: true, sizeChart: true },
  });
  const charts = products
    .map((p) => ({ slug: p.slug, name: p.name, chart: parseSizeChart(p.sizeChart) }))
    .filter((p) => p.chart !== null);

  return (
    <div className="container-page py-10 lg:py-14">
      <p className="eyebrow">Customer care</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">How can we help?</h1>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        <nav aria-label="Help topics" className="lg:col-span-3">
          <ul className="flex flex-wrap gap-2 lg:sticky lg:top-28 lg:flex-col lg:gap-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className="inline-block border border-line-strong px-3 py-2 text-sm text-ink-soft transition-colors hover:border-ink hover:text-ink lg:border-0 lg:border-l lg:border-line lg:px-4 lg:hover:border-ink"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-16 lg:col-span-8 lg:col-start-5">
          <section id="sizing" aria-labelledby="sizing-heading">
            <h2 id="sizing-heading" className="display text-4xl">
              Sizing Guide
            </h2>
            <Paragraphs text={help.sizing} />
            {charts.map((p) => (
              <div key={p.slug} className="mt-8">
                <h3 className="text-[13px] font-medium tracking-[0.14em] text-ink uppercase">
                  <Link href={`/product/${p.slug}`} className="hover:underline">
                    {p.name}
                  </Link>
                </h3>
                <div className="mt-3">
                  <SizeChartTable chart={p.chart!} name={p.name} />
                </div>
              </div>
            ))}
          </section>

          <section id="shipping" aria-labelledby="shipping-heading">
            <h2 id="shipping-heading" className="display text-4xl">
              Shipping
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
              Read how we process and ship your order, and how shipping fees are calculated.{" "}
              <Link href="/shipping-information" className="link text-ink">
                Read more
              </Link>
            </p>
          </section>

          <section id="returns" aria-labelledby="returns-heading">
            <h2 id="returns-heading" className="display text-4xl">
              Returns &amp; Exchanges
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
              Read what to do when an item arrives damaged or incorrect.{" "}
              <Link href="/returns-and-exchanges" className="link text-ink">
                Read more
              </Link>
            </p>
          </section>

          <section id="contact" aria-labelledby="contact-heading" className="card p-6 sm:p-8">
            <h2 id="contact-heading" className="display text-4xl">
              Contact
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">Questions about sizing, an order or a return? Send us a message.</p>
            <Link href="/contact" className="btn btn-primary mt-6">
              Contact us
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
