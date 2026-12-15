import Link from "next/link";
import BrandMark from "@/components/BrandMark";
import CartTrigger from "@/components/CartTrigger";
import { ArrowRightIcon } from "@/components/Icons";

/** Checkout has no menu or footer, so nothing pulls the customer away from placing the order. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-[80] bg-ink px-4 py-2 text-sm text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="border-b border-line">
        <div className="container-wide grid h-16 grid-cols-[1fr_auto_1fr] items-center lg:h-18">
          <Link
            href="/collection"
            aria-label="Continue shopping"
            className="inline-flex items-center gap-2 justify-self-start py-2 text-[13px] text-muted hover:text-ink"
          >
            <ArrowRightIcon className="h-4 w-4 rotate-180" />
            <span className="hidden sm:inline">Continue shopping</span>
          </Link>
          <Link href="/" aria-label="Embodied home">
            <BrandMark />
          </Link>
          <div className="justify-self-end">
            <CartTrigger />
          </div>
        </div>
      </header>
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}
