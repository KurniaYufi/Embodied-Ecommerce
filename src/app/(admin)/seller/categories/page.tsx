import type { Metadata } from "next";
import CategoriesManager from "@/components/admin/CategoriesManager";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Categories" };

export default async function SellerCategoriesPage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });

  return <CategoriesManager categories={categories.map((c) => ({ id: c.id, name: c.name, productsCount: c._count.products }))} />;
}
