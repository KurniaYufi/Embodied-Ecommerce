import type { Metadata } from "next";
import { auth } from "@/auth";
import AdminSidebar from "@/components/AdminSidebar";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Embodied admin" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, ordersToDo] = await Promise.all([
    auth(),
    prisma.order.count({ where: { status: { in: ["awaiting_confirmation", "paid"] } } }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      <AdminSidebar userName={session?.user?.name ?? ""} userEmail={session?.user?.email ?? ""} ordersToDo={ordersToDo} />
      <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>
    </div>
  );
}
