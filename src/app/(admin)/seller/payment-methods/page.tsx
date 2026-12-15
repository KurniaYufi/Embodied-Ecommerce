import type { Metadata } from "next";
import PaymentMethodsManager from "@/components/admin/PaymentMethodsManager";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Payment methods" };

export default async function SellerPaymentMethodsPage() {
  const paymentMethods = await prisma.paymentMethod.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });

  return <PaymentMethodsManager paymentMethods={paymentMethods} />;
}
