import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";

export const metadata: Metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <div className="container-page max-w-3xl py-14 lg:py-20">
      <h1 className="text-center font-serif text-3xl font-medium tracking-[0.16em] uppercase sm:text-4xl">Contact Us</h1>
      <p className="mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed text-ink-soft">
        Questions about sizing, an order or a return? Send us a message. If it&apos;s about an order, please include your order number.
      </p>
      <div className="relative mt-10">
        <ContactForm />
      </div>
    </div>
  );
}
