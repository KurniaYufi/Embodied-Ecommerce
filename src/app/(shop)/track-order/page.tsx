import type { Metadata } from "next";
import Link from "next/link";
import TrackOrderForm from "@/components/TrackOrderForm";

export const metadata: Metadata = { title: "Track Order" };

export default function TrackOrderPage() {
  return (
    <div className="container-page max-w-lg py-14 lg:py-20">
      <h1 className="text-center font-serif text-3xl font-medium tracking-[0.16em] uppercase sm:text-4xl">Track Order</h1>
      <p className="mx-auto mt-4 mb-10 max-w-md text-center text-[15px] leading-relaxed text-ink-soft">
        Enter your order number and phone number to see your order. No account needed.
      </p>
      <TrackOrderForm />
      <p className="mt-8 text-center text-sm text-muted">
        Can&apos;t find your order number?{" "}
        <Link href="/contact" className="link text-ink">
          Contact us
        </Link>
      </p>
    </div>
  );
}
