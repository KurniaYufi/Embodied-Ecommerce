import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { getSiteContent } from "@/lib/getSiteContent";

export const metadata: Metadata = { title: "Shipping Information" };

export default async function ShippingInformationPage() {
  const { shippingInfo } = await getSiteContent();
  return <PolicyPage title="Shipping Information" content={shippingInfo} />;
}
