"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { discardProductPhotos, saveProduct } from "@/app/actions/products";
import TextField from "@/components/TextField";
import { useToast } from "@/contexts/ToastContext";
import { GRADIENTS } from "@/lib/gradients";
import { chartToDraft, draftToChart, ONE_SIZE, sortSizeLabels } from "@/lib/productForm";
import NumberField from "./NumberField";
import PhotoManager from "./PhotoManager";
import SizeChartEditor from "./SizeChartEditor";
import { FormActions } from "./ui";

export type Product = {
  id: number;
  name: string;
  slug: string;
  categoryId: number | null;
  categoryName: string | null;
  description: string;
  price: number;
  /** All sizes together. */
  stock: number;
  weight: number | null;
  gradient: string;
  /** Main photo first. */
  photos: string[];
  sizeChart: unknown;
  isBestseller: boolean;
  isNew: boolean;
  sizes: { label: string; stock: number }[];
};

export type Category = { id: number; name: string };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <legend className="float-left mb-4 w-full text-base font-medium">{title}</legend>
      <div className="clear-both space-y-4">{children}</div>
    </fieldset>
  );
}

export default function ProductForm({
  editing,
  categories,
  allSizes,
  onClose,
}: {
  editing: Product | null;
  categories: Category[];
  allSizes: string[];
  onClose: () => void;
}) {
  const router = useRouter();
  const { show } = useToast();
  const [form, setForm] = useState({
    name: editing?.name ?? "",
    categoryId: editing?.categoryId ? String(editing.categoryId) : "",
    description: editing?.description ?? "",
    price: editing ? String(editing.price) : "",
    stock: editing && editing.sizes.length === 0 ? String(editing.stock) : "",
    weight: editing?.weight ? String(editing.weight) : "",
    gradient: editing?.gradient ?? Object.keys(GRADIENTS)[0],
    isBestseller: editing?.isBestseller ?? false,
    isNew: editing?.isNew ?? false,
  });
  const [photos, setPhotos] = useState<string[]>(editing?.photos ?? []);
  const [uploading, setUploading] = useState(0);
  const [sizeOptions, setSizeOptions] = useState(allSizes);
  const [sizes, setSizes] = useState<string[]>(editing?.sizes.map((size) => size.label) ?? []);
  const [sizeStock, setSizeStock] = useState<Record<string, string>>(() =>
    Object.fromEntries(editing?.sizes.map((size) => [size.label, String(size.stock)]) ?? []),
  );
  const [newSize, setNewSize] = useState("");
  const [chart, setChart] = useState(() => chartToDraft(editing?.sizeChart));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Photos are stored as soon as they are chosen. Whatever is not saved with the product is removed on close.
  const uploaded = useRef<string[]>([]);
  const saved = useRef<string[]>([]);
  useEffect(
    () => () => {
      const unused = uploaded.current.filter((url) => !saved.current.includes(url));
      if (unused.length > 0) discardProductPhotos(unused).catch(() => {});
      uploaded.current = [];
    },
    [],
  );

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const chartSizes = sizes.length > 0 ? sortSizeLabels(sizes) : [ONE_SIZE];

  const addSize = () => {
    const label = newSize.trim();
    if (!label) return;
    const existing = sizeOptions.find((size) => size.toLowerCase() === label.toLowerCase());
    const size = existing ?? label;
    if (!existing) setSizeOptions((list) => sortSizeLabels([...list, size]));
    setSizes((list) => (list.includes(size) ? list : [...list, size]));
    setNewSize("");
  };

  /** Null = not changed here, so the server keeps the number it has after the latest orders. */
  const changedStock = (value: string, before: number | undefined) => (value === "" || value === String(before) ? null : Number(value));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (uploading > 0) {
      setError("Please wait until all photos are uploaded.");
      return;
    }
    const built = draftToChart(chart, chartSizes);
    if ("error" in built) {
      setError(built.error);
      return;
    }
    setPending(true);
    setError(null);
    try {
      const result = await saveProduct({
        id: editing?.id ?? null,
        name: form.name,
        description: form.description,
        gradient: form.gradient,
        isBestseller: form.isBestseller,
        isNew: form.isNew,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
        price: Number(form.price),
        stock: changedStock(form.stock, editing?.sizes.length === 0 ? editing.stock : undefined),
        weight: form.weight ? Number(form.weight) : null,
        photos,
        sizes: sizes.map((label) => ({
          label,
          stock: changedStock(sizeStock[label] ?? "", editing?.sizes.find((size) => size.label === label)?.stock),
        })),
        sizeChart: built.chart,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      saved.current = photos;
      show(editing ? "Product saved" : "Product added to your store");
      onClose();
      router.refresh();
    } catch {
      setError("Couldn't save. Please check your internet connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-7">
      <Section title="Photos">
        <PhotoManager
          photos={photos}
          onChange={setPhotos}
          onUploaded={(url) => uploaded.current.push(url)}
          uploading={uploading}
          onUploadingChange={setUploading}
        />
        {photos.length === 0 && uploading === 0 && (
          <div>
            <label htmlFor="product-gradient" className="label">
              Background colour until you add a photo
            </label>
            <select id="product-gradient" value={form.gradient} onChange={(e) => set({ gradient: e.target.value })} className="input">
              {Object.entries(GRADIENTS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </Section>

      <Section title="About the product">
        <TextField label="Product name" required value={form.name} onChange={(e) => set({ name: e.target.value })} />
        <div>
          <label htmlFor="product-description" className="label">
            Description
          </label>
          <textarea
            id="product-description"
            required
            rows={4}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
            className="input"
          />
        </div>
        <div>
          <label htmlFor="product-category" className="label">
            Category
          </label>
          <select id="product-category" value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })} className="input">
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </Section>

      <Section title="Price and weight">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="product-price" className="label">
              Price
            </label>
            <NumberField id="product-price" required prefix="Rp" value={form.price} onValueChange={(price) => set({ price })} />
          </div>
          <div>
            <label htmlFor="product-weight" className="label">
              Weight when packed
            </label>
            <NumberField
              id="product-weight"
              suffix="gram"
              maxDigits={5}
              placeholder="Standard weight"
              value={form.weight}
              onValueChange={(weight) => set({ weight })}
            />
            <p className="field-hint">Used for the shipping cost. Empty = the standard weight on the Shipping page.</p>
          </div>
        </div>
      </Section>

      <Section title="Sizes and stock">
        <div className="flex flex-wrap gap-2">
          {sizeOptions.map((size) => (
            <label
              key={size}
              className="cursor-pointer border border-line-strong bg-surface px-4 py-2.5 text-sm select-none hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={sizes.includes(size)}
                onChange={(e) => setSizes((list) => (e.target.checked ? [...list, size] : list.filter((s) => s !== size)))}
              />
              {size}
            </label>
          ))}
        </div>
        <div className="flex max-w-xs gap-2">
          <input
            type="text"
            aria-label="Add another size"
            placeholder="Another size, like XL"
            maxLength={20}
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              addSize();
            }}
            className="input"
          />
          <button type="button" onClick={addSize} disabled={!newSize.trim()} className="btn btn-secondary h-11 px-5">
            Add
          </button>
        </div>
        <p className="field-hint">Choose nothing if the product comes in one size.</p>
        <div>
          <p className="label">How many do you have?</p>
          {sizes.length === 0 ? (
            <div className="max-w-xs">
              <NumberField
                id="product-stock"
                aria-label="How many do you have?"
                required
                suffix="pcs"
                maxDigits={6}
                value={form.stock}
                onValueChange={(stock) => set({ stock })}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {chartSizes.map((size) => (
                <div key={size}>
                  <label htmlFor={`stock-${size}`} className="mb-1 block text-[13px] text-muted">
                    Size {size}
                  </label>
                  <NumberField
                    id={`stock-${size}`}
                    required
                    suffix="pcs"
                    maxDigits={6}
                    value={sizeStock[size] ?? ""}
                    onValueChange={(value) => setSizeStock((all) => ({ ...all, [size]: value }))}
                  />
                </div>
              ))}
            </div>
          )}
          <p className="field-hint">Goes down with each order, and back up if the order is cancelled. Enter 0 if it&apos;s sold out.</p>
        </div>
      </Section>

      <Section title="Size chart (optional)">
        <SizeChartEditor draft={chart} sizes={chartSizes} onChange={setChart} />
      </Section>

      <Section title="Labels on the photo">
        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={form.isNew} onChange={(e) => set({ isNew: e.target.checked })} className="h-4 w-4 accent-ink" />
            Show the &ldquo;New&rdquo; label
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={form.isBestseller}
              onChange={(e) => set({ isBestseller: e.target.checked })}
              className="h-4 w-4 accent-ink"
            />
            Show the &ldquo;Bestseller&rdquo; label
          </label>
        </div>
      </Section>

      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      <FormActions pending={pending} onCancel={onClose} saveLabel={editing ? "Save changes" : "Add product"} />
    </form>
  );
}
