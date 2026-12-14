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
              Each piece comes in two sizes, S-M and M-L. Measurements below are taken with the garment laid flat. If you&apos;re
              between sizes, we recommend sizing up — or message us and we&apos;ll help you choose.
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
              <p>Every piece is made in small batches — please allow 3–5 business days for your order to be prepared before it ships.</p>
              <p>
                We ship nationwide across Indonesia via JNE and J&amp;T. Estimated delivery is 2–5 business days for Java and 4–8 business days
                for other islands, depending on your location.
              </p>
              <p>You&apos;ll receive your order tracking details once your payment has been confirmed and your package has shipped.</p>
            </div>
          </section>

          <section id="returns" aria-labelledby="returns-heading">
            <h2 id="returns-heading" className="display text-4xl">
              Returns &amp; Exchanges
            </h2>
            <div className="mt-4 space-y-4 text-[15px] leading-relaxed text-ink-soft">
              <p>
                We accept returns and exchanges within 7 days of delivery, provided the item is unworn, unwashed, and still has its original tags
                attached.
              </p>
              <p>To start a return, reach out to us via the contact details below with your order number and the reason for return.</p>
              <p>Sale items and accessories are final sale and cannot be returned or exchanged.</p>
            </div>
          </section>

          <section id="contact" aria-labelledby="contact-heading" className="card p-6 sm:p-8">
            <h2 id="contact-heading" className="display text-4xl">
              Contact
            </h2>
            <dl className="mt-5 grid grid-cols-1 gap-5 text-sm sm:grid-cols-3">
              <div>
                <dt className="eyebrow">Email</dt>
                <dd className="mt-1.5 text-ink">
                  hello@embodied.studio{" "}
                  <a href="mailto:hello@embodied.studio" className="link ml-1 text-muted">
                    (write)
                  </a>
                </dd>
              </div>
              <div>
                <dt className="eyebrow">Studio hours</dt>
                <dd className="mt-1.5 text-ink">Monday–Friday, 09.00–17.00 WIB</dd>
              </div>
              <div>
                <dt className="eyebrow">Studio</dt>
                <dd className="mt-1.5 text-ink">Embodied Studio, Jakarta, Indonesia</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
