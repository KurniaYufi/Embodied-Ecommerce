import type { Metadata } from "next";
import ProductsManager from "@/components/admin/ProductsManager";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Products" };

export default async function SellerProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; show?: string }>;
}) {
  const { search = "", show } = await searchParams;

  const [products, categories, sizes, outCount] = await Promise.all([
    prisma.product.findMany({
      where: {
        ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
        ...(show === "out" ? { stock: { lte: 0 } } : {}),
      },
      include: { category: true, sizes: { include: { size: true }, orderBy: { size: { sortOrder: "asc" } } } },
      orderBy: { id: "desc" },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.size.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.product.count({ where: { stock: { lte: 0 } } }),
  ]);

  return (
    <ProductsManager
      products={products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        categoryId: p.categoryId,
        categoryName: p.category?.name ?? null,
        description: p.description,
        price: p.price,
        stock: p.stock,
        weight: p.weight,
        gradient: p.gradient,
        photos: [p.image, ...p.images].filter((url): url is string => Boolean(url)),
        sizeChart: p.sizeChart,
        isBestseller: p.isBestseller,
        isNew: p.isNew,
        sizes: p.sizes.map((s) => ({ label: s.size.label, stock: s.stock })),
      }))}
      categories={categories}
      sizes={sizes.map((s) => s.label)}
      search={search}
      show={show === "out" ? "out" : "all"}
      outCount={outCount}
    />
  );
}
