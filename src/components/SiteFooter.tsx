import Link from "next/link";
import FooterLinks from "./FooterLinks";
import BrandMark from "./BrandMark";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer id="about" className="mt-24 border-t border-line bg-surface text-ink">
      <div className="container-page grid grid-cols-2 gap-x-8 gap-y-12 py-16 md:grid-cols-4 lg:grid-cols-12 lg:py-20">
        <div className="col-span-2 md:col-span-4 lg:col-span-3">
          <Link href="/" aria-label="Embodied home" className="inline-block">
            <BrandMark className="h-6" />
          </Link>
          <p className="mt-4 font-serif text-xl text-ink-soft italic">Feel like yourself.</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-ink-soft">
            Modern, feminine womenswear designed to move with you, from day to night, for the woman who feels
            like herself.
          </p>
        </div>

        <div className="lg:col-span-2 lg:col-start-5">
          <FooterLinks
            title="Shop"
            links={[
              { label: "All Products", href: "/collection" },
              { label: "New Arrivals", href: "/collection?category=new" },
              { label: "Bestsellers", href: "/collection?category=bestseller" },
              { label: "Wishlist", href: "/wishlist" },
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <FooterLinks
            title="Studio"
            links={[
              { label: "About Us", href: "/about" },
              { label: "Lookbook", href: "/#lookbook" },
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <FooterLinks
            title="Help"
            links={[
              { label: "Track Order", href: "/track-order" },
              { label: "Sizing Guide", href: "/help#sizing" },
              { label: "Shipping", href: "/help#shipping" },
              { label: "Returns", href: "/help#returns" },
              { label: "Contact", href: "/contact" },
            ]}
          />
        </div>

        <div className="lg:col-span-2">
          <FooterLinks
            title="Account"
            links={[
              { label: "My Orders", href: "/account/orders" },
              { label: "Settings", href: "/settings/profile" },
              { label: "Log in", href: "/login" },
              { label: "Create account", href: "/register" },
            ]}
          />
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page py-6 text-center text-[11px] tracking-[0.16em] text-ink-soft uppercase">
          <p>&copy; {year} Embodied Studio, Indonesia</p>
        </div>
      </div>
    </footer>
  );
}
