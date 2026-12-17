"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/app/actions/products";
import { ExternalIcon, HangerIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import ProductImage from "@/components/ProductImage";
import { useToast } from "@/contexts/ToastContext";
import { formatRupiah } from "@/lib/format";
import ProductForm, { type Category, type Product } from "./ProductForm";
import { AdminBadge, DeleteDialog, EmptyState, PageHeader, SearchBox } from "./ui";

const LOW_STOCK = 3;

function StockBadge({ product: { stock, sizes } }: { product: Product }) {
  if (stock <= 0) return <AdminBadge tone="badge-danger">Out of stock</AdminBadge>;
  const soldOut = sizes.filter((size) => size.stock <= 0).map((size) => size.label);
  if (soldOut.length > 0) return <AdminBadge tone="badge-warning">{soldOut.join(", ")} sold out</AdminBadge>;
  if (stock <= LOW_STOCK) return <AdminBadge tone="badge-warning">Only {stock} left</AdminBadge>;
  return <AdminBadge tone="badge-success">{stock} in stock</AdminBadge>;
}

export default function ProductsManager({
  products,
  categories,
  sizes,
  search,
  show,
  outCount,
}: {
  products: Product[];
  categories: Category[];
  sizes: string[];
  search: string;
  show: "all" | "out";
  outCount: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState<{ editing: Product | null } | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);

  return (
    <div>
      <PageHeader title="Products" description="Everything you sell in your store.">
        <button type="button" onClick={() => setForm({ editing: null })} className="btn btn-primary btn-sm">
          <PlusIcon className="h-4 w-4" /> Add product
        </button>
      </PageHeader>

      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <SearchBox label="Search products" initial={search} />
        {(outCount > 0 || show === "out") && (
          <Link href={`/seller/products?${new URLSearchParams({ ...(search && { search }), ...(show === "all" && { show: "out" }) })}`} className="link text-sm">
            {show === "out" ? "Show all products" : `Show out of stock (${outCount})`}
          </Link>
        )}
      </div>

      <div className="mt-5">
        {products.length === 0 ? (
          <EmptyState
            icon={<HangerIcon className="h-8 w-8" />}
            title={show === "out" ? "Nothing is out of stock" : search ? "No products found" : "No products yet"}
          >
            {show === "out" ? null : search ? "Check the spelling or try another name." : "Click “Add product” to add your first one."}
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                <div className="h-18 w-14 shrink-0 overflow-hidden bg-sunken">
                  <ProductImage image={product.photos[0]} gradient={product.gradient} alt={product.name} decorative />
                </div>
                <div className="grid min-w-0 flex-1 gap-x-4 gap-y-1.5 md:grid-cols-[minmax(0,1fr)_8rem_8rem] md:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{product.name}</p>
                    <p className="truncate text-[13px] text-muted">
                      {[product.categoryName ?? "No category", product.sizes.map((size) => `${size.label}: ${size.stock}`).join(", "), product.isNew && "New", product.isBestseller && "Bestseller"]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <p className="text-sm tabular-nums">{formatRupiah(product.price)}</p>
                  <div>
                    <StockBadge product={product} />
                  </div>
                </div>
                <div className="flex shrink-0 flex-col sm:flex-row">
                  <a
                    href={`/product/${product.slug}`}
                    target="_blank"
                    aria-label={`View ${product.name} in the store`}
                    title="View in store"
                    className="icon-btn hidden! sm:inline-flex!"
                  >
                    <ExternalIcon />
                  </a>
                  <button type="button" onClick={() => setForm({ editing: product })} aria-label={`Edit ${product.name}`} title="Edit" className="icon-btn">
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(product)}
                    aria-label={`Delete ${product.name}`}
                    title="Delete"
                    className="icon-btn text-danger"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.editing ? "Edit product" : "Add product"} maxWidth="max-w-2xl">
        {form && <ProductForm editing={form.editing} categories={categories} allSizes={sizes} onClose={() => setForm(null)} />}
      </Modal>

      <DeleteDialog
        open={!!deleting}
        title={`Delete ${deleting?.name ?? ""}?`}
        onClose={() => setDeleting(null)}
        onDelete={async () => {
          const result = await deleteProduct(deleting!.id);
          if (!result.success) return result.error;
          toast.show("Product deleted");
          setDeleting(null);
          router.refresh();
          return null;
        }}
      >
        It disappears from your store and can&apos;t be restored. Past orders stay. Only sold out? Set the stock to 0 instead.
      </DeleteDialog>
    </div>
  );
}
