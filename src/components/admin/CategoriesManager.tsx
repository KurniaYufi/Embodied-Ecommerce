"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { deleteCategory, saveCategory } from "@/app/actions/categories";
import { PencilIcon, PlusIcon, TagIcon, TrashIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import TextField from "@/components/TextField";
import { useToast } from "@/contexts/ToastContext";
import { DeleteDialog, EmptyState, FormActions, PageHeader } from "./ui";

type Category = { id: number; name: string; productsCount: number };

const countText = (count: number) => (count === 1 ? "1 product" : `${count} products`);

function CategoryForm({ editing, onClose }: { editing: Category | null; onClose: () => void }) {
  const router = useRouter();
  const { show } = useToast();
  const [name, setName] = useState(editing?.name ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const result = await saveCategory({ id: editing?.id ?? null, name: name.trim() });
      if (!result.success) {
        setError(result.error);
        return;
      }
      show(editing ? "Category saved" : "Category added");
      onClose();
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-7">
      <TextField label="Category name" required data-autofocus value={name} onChange={(e) => setName(e.target.value)} error={error} hint="For example: Tops or Dresses" />
      <FormActions pending={pending} onCancel={onClose} saveLabel={editing ? "Save changes" : "Add category"} />
    </form>
  );
}

export default function CategoriesManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const { show } = useToast();
  const [form, setForm] = useState<{ editing: Category | null } | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  return (
    <div>
      <PageHeader title="Categories" description="Groups that help customers find your products.">
        <button type="button" onClick={() => setForm({ editing: null })} className="btn btn-primary btn-sm">
          <PlusIcon className="h-4 w-4" /> Add category
        </button>
      </PageHeader>

      <div className="mt-6">
        {categories.length === 0 ? (
          <EmptyState icon={<TagIcon className="h-8 w-8" />} title="No categories yet">
            Click &ldquo;Add category&rdquo; to add your first one.
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-line">
            {categories.map((category) => (
              <li key={category.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{category.name}</p>
                  <p className="text-[13px] text-muted">{countText(category.productsCount)}</p>
                </div>
                <button type="button" onClick={() => setForm({ editing: category })} aria-label={`Edit ${category.name}`} title="Edit" className="icon-btn">
                  <PencilIcon />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(category)}
                  aria-label={`Delete ${category.name}`}
                  title="Delete"
                  className="icon-btn text-danger"
                >
                  <TrashIcon />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.editing ? "Edit category" : "Add category"}>
        {form && <CategoryForm editing={form.editing} onClose={() => setForm(null)} />}
      </Modal>

      <DeleteDialog
        open={!!deleting}
        title={`Delete ${deleting?.name ?? ""}?`}
        onClose={() => setDeleting(null)}
        onDelete={async () => {
          const result = await deleteCategory(deleting!.id);
          if (!result.success) return result.error;
          show("Category deleted");
          setDeleting(null);
          router.refresh();
          return null;
        }}
      >
        {deleting && deleting.productsCount > 0
          ? `Its ${countText(deleting.productsCount)} will stay in your store, but without a category.`
          : "No products use this category."}
      </DeleteDialog>
    </div>
  );
}
