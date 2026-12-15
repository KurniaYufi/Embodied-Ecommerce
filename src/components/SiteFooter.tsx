import Link from "next/link";
import FooterLinks from "./FooterLinks";
import BrandMark from "./BrandMark";

const COLUMNS = [
  {
    title: "General",
    className: "lg:col-span-2 lg:col-start-6",
    links: [
      { label: "About Us", href: "/about" },
      { label: "Find Us", href: "/find-us" },
    ],
  },
  {
    title: "Info",
    className: "order-last col-span-2 sm:order-none sm:col-span-1 lg:col-span-3",
    links: [
      { label: "Returns and Exchanges", href: "/returns-and-exchanges" },
      { label: "Terms and Conditions", href: "/terms-and-conditions" },
      { label: "Shipping Information", href: "/shipping-information" },
    ],
  },
  {
    title: "Customer Care",
    className: "lg:col-span-2",
    links: [
      { label: "Order Tracking", href: "/track-order" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer id="about" className="mt-24 bg-khaki text-ink dark:bg-surface">
      <div className="container-page grid grid-cols-2 gap-x-8 gap-y-12 py-16 md:grid-cols-3 lg:grid-cols-12 lg:py-20">
        <div className="col-span-2 md:col-span-3 lg:col-span-4">
          <Link href="/" aria-label="Embodied home" className="inline-block">
            <BrandMark className="h-9 lg:h-10" />
          </Link>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title} className={column.className}>
            <FooterLinks title={column.title} links={column.links} />
          </div>
        ))}
      </div>

      <div className="border-t border-line-strong">
        <div className="container-page py-6 text-center text-[11px] tracking-[0.16em] text-ink-soft uppercase">
          <p>&copy; {year} Embodied Studio, Indonesia</p>
        </div>
      </div>
    </footer>
  );
}
