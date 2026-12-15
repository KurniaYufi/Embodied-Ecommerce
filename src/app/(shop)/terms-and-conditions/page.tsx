import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { getSiteContent } from "@/lib/getSiteContent";

export const metadata: Metadata = { title: "Terms and Conditions" };

export default async function TermsAndConditionsPage() {
  const { terms } = await getSiteContent();
  return <PolicyPage title="Terms and Conditions" content={terms} />;
}
