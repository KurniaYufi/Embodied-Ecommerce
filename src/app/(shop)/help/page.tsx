import type { Metadata } from "next";
import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseSizeChart } from "@/lib/sizeChart";
import SizeChartTable from "@/components/SizeChartTable";

export const metadata: Metadata = { title: "Help" };

const SECTIONS = [
  { id: "sizing", label: "Sizing Guide" },
  { id: "shipping", label: "Shipping" },
  { id: "returns", label: "Returns" },
  { id: "contact", label: "Contact" },
];

export default async function HelpPage() {
  const products = await prisma.product.findMany({
    where: { sizeChart: { not: Prisma.DbNull } },
    orderBy: { name: "asc" },
    select: { slug: true, name: true, sizeChart: true },
  });
  const charts = products
    .map((p) => ({ slug: p.slug, name: p.name, rows: parseSizeChart(p.sizeChart) }))
    .filter((p) => p.rows.length > 0);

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
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
              Each piece comes in two sizes, S-M and M-L. Measurements below are taken with the garment laid flat.
            </p>
            {charts.map((p) => (
              <div key={p.slug} className="mt-8">
                <h3 className="text-[13px] font-medium tracking-[0.14em] text-ink uppercase">
                  <Link href={`/product/${p.slug}`} className="hover:underline">
                    {p.name}
                  </Link>
                </h3>
                <div className="mt-3">
                  <SizeChartTable rows={p.rows} caption={`${p.name} measurements in centimetres`} />
                </div>
              </div>
            ))}
          </section>

          <section id="shipping" aria-labelledby="shipping-heading">
            <h2 id="shipping-heading" className="display text-4xl">
              Shipping
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-soft">
              <p>We ship across Indonesia. Your order is prepared and handed to the courier once your payment has been confirmed.</p>
              <p>
                Delivery times depend on your location and the courier. You can follow the progress of your order from your order page at any
                time.
              </p>
              <p>Please make sure your address and phone number are complete and correct at checkout.</p>
            </div>
          </section>

          <section id="returns" aria-labelledby="returns-heading">
            <h2 id="returns-heading" className="display text-4xl">
              Returns &amp; Exchanges
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-soft">
              <p>
                We hope you love your order. If something isn&apos;t quite right, please contact us as soon as you receive it and include your
                order number.
              </p>
              <p>Items should be unworn, unwashed and in their original condition, with all tags still attached.</p>
              <p>We&apos;ll review your request and let you know the next steps.</p>
            </div>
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
