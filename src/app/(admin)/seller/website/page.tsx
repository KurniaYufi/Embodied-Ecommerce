import type { Metadata } from "next";
import WebsiteManager from "@/components/admin/WebsiteManager";
import { PageHeader } from "@/components/admin/ui";
import { getSiteContent } from "@/lib/getSiteContent";

export const metadata: Metadata = { title: "Website" };

export default async function SellerWebsitePage() {
  return (
    <div className="max-w-3xl">
      <PageHeader title="Website" description="Change the photos and texts on your website." />
      <WebsiteManager content={await getSiteContent()} />
    </div>
  );
}
