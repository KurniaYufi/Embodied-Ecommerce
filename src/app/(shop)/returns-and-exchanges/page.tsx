import type { Metadata } from "next";
import PolicyPage from "@/components/PolicyPage";
import { getSiteContent } from "@/lib/getSiteContent";

export const metadata: Metadata = { title: "Returns and Exchanges" };

export default async function ReturnsAndExchangesPage() {
  const { returnsInfo } = await getSiteContent();
  return <PolicyPage title="Returns and Exchanges" content={returnsInfo} />;
}
