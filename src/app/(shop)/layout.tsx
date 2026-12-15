import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { after } from "next/server";
import { cancelExpiredOrders } from "@/lib/orders";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  // Unpaid orders hold stock, so visits to the shop also clear the ones that ran out of time.
  after(() => cancelExpiredOrders().catch((error) => console.error("Could not cancel expired orders", error)));

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-[80] bg-ink px-4 py-2 text-sm text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
