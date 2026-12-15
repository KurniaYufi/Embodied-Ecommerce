import type { Metadata } from "next";
import { ChatIcon, MailIcon } from "@/components/Icons";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/adminOrders";
import { normalizePhone } from "@/lib/phone";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Messages" };

export default async function SellerMessagesPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div>
      <PageHeader title="Messages" description="Questions customers sent from your Contact page." />

      <div className="mt-6">
        {messages.length === 0 ? (
          <EmptyState icon={<MailIcon className="h-8 w-8" />} title="No messages yet">
            New messages will appear here.
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {messages.map((m) => (
              <li key={m.id} className="card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-medium">{m.name}</p>
                  <p className="text-[13px] text-muted">{formatDateTime(m.createdAt)}</p>
                </div>
                <p className="mt-0.5 text-sm break-words text-muted">{[m.email, m.phone].filter(Boolean).join(" · ")}</p>
                <p className="mt-4 text-[15px] leading-relaxed break-words whitespace-pre-line">{m.message}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to Embodied")}`} className="btn btn-quiet btn-sm">
                    <MailIcon className="h-4 w-4" /> Reply by email
                  </a>
                  {m.phone && (
                    <a href={`https://wa.me/62${normalizePhone(m.phone)}`} target="_blank" rel="noreferrer" className="btn btn-quiet btn-sm">
                      <ChatIcon className="h-4 w-4" /> WhatsApp
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
