import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { getSiteContent } from "@/lib/getSiteContent";

export const metadata: Metadata = { title: "Contact Us" };

export default async function ContactPage() {
  const { help } = await getSiteContent();

  return (
    <div className="container-page max-w-3xl py-14 lg:py-20">
      <h1 className="text-center font-serif text-3xl font-medium tracking-[0.16em] uppercase sm:text-4xl">Contact Us</h1>
      <p className="mx-auto mt-4 max-w-md text-center text-[15px] leading-relaxed whitespace-pre-line text-ink-soft">{help.contact}</p>
      <div className="relative mt-10">
        <ContactForm />
      </div>
    </div>
  );
}
