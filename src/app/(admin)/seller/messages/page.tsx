import { prisma } from "@/lib/prisma";

export default async function SellerMessagesPage() {
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 200 });

  return (
    <div>
      <p className="text-[11px] tracking-[0.3em] text-neutral-500 uppercase">Customer care</p>
      <h1 className="mt-1 font-serif text-3xl">Messages</h1>

      {messages.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-500">No messages yet. Messages from the contact page will appear here.</p>
      ) : (
        <ul className="mt-8 divide-y divide-neutral-200 border border-neutral-200 bg-white">
          {messages.map((m) => (
            <li key={m.id} className="p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="font-medium">{m.name}</p>
                <p className="text-xs text-neutral-500">
                  {m.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB
                </p>
              </div>
              <p className="mt-1 text-sm text-neutral-500">
                <a href={`mailto:${m.email}`} className="underline underline-offset-2">
                  {m.email}
                </a>
                {m.phone && <> · {m.phone}</>}
              </p>
              <p className="mt-3 text-sm break-words whitespace-pre-line">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
