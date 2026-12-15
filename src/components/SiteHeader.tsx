import Link from "next/link";
import { auth } from "@/auth";
import { getSiteContent } from "@/lib/getSiteContent";
import { prisma } from "@/lib/prisma";
import MobileNav from "./MobileNav";
import HeaderSearch from "./HeaderSearch";
import AccountMenu from "./AccountMenu";
import WishlistLink from "./WishlistLink";
import CartTrigger from "./CartTrigger";
import NavLinks from "./NavLinks";
import HeaderShell from "./HeaderShell";
import AnnouncementBar from "./AnnouncementBar";
import BrandMark from "./BrandMark";

export type NavItem = { label: string; href: string };

export default async function SiteHeader() {
  const [session, content, categories] = await Promise.all([
    auth(),
    getSiteContent(),
    prisma.category.findMany({
      // Everything in the store is womenswear, so "Women" would only repeat Shop All.
      where: { products: { some: {} }, slug: { not: "women" } },
      orderBy: { name: "asc" },
      select: { name: true, slug: true },
    }),
  ]);

  const { announcement, hero } = content;

  const navLinks: NavItem[] = [
    { label: "Shop All", href: "/collection" },
    ...categories.map((c) => ({ label: c.name, href: `/collection?category=${c.slug}` })),
    { label: "New In", href: "/collection?category=new" },
    { label: "Lookbook", href: "/#lookbook" },
    { label: "About Us", href: "/about" },
  ];

  const user = session?.user
    ? { name: session.user.name ?? "", email: session.user.email ?? "", role: session.user.role }
    : null;

  return (
    <>
      {announcement.enabled && (
        <AnnouncementBar>
          <span className="sm:hidden">{announcement.shortText}</span>
          <span className="hidden sm:inline">{announcement.text}</span>{" "}
          {announcement.linkLabel && (
            <Link href="/collection" className="underline underline-offset-2 hover:opacity-80">
              {announcement.linkLabel}
            </Link>
          )}
        </AnnouncementBar>
      )}
      <HeaderShell homeTone={hero.slides[0].tone}>
        <div className="container-wide relative flex h-16 items-center justify-between gap-4 lg:h-18">
          <div className="flex items-center gap-1 lg:hidden">
            <MobileNav links={navLinks} user={user} />
            <HeaderSearch />
          </div>

          <Link
            href="/"
            aria-label="Embodied home"
            className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0"
          >
            <BrandMark />
          </Link>

          <NavLinks links={navLinks} />

          <div className="flex items-center gap-0.5 sm:gap-1">
            <span className="hidden lg:inline-flex">
              <HeaderSearch />
            </span>
            <span className="hidden sm:inline-flex">
              <AccountMenu user={user} />
            </span>
            <WishlistLink />
            <CartTrigger />
          </div>
        </div>
      </HeaderShell>
    </>
  );
}
