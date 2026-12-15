"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { deletePaymentMethod, savePaymentMethod, togglePaymentMethodActive } from "@/app/actions/payment-methods";
import { AlertIcon, CardIcon, PencilIcon, PlusIcon, TrashIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import PaymentLogo from "@/components/PaymentLogo";
import TextField from "@/components/TextField";
import { useToast } from "@/contexts/ToastContext";
import { MAX_UPLOAD_BYTES, shrinkImage } from "@/lib/shrinkImage";
import { DeleteDialog, EmptyState, FormActions, PageHeader, Switch } from "./ui";

type PaymentMethod = {
  id: number;
  type: "bank" | "qris";
  name: string;
  accountName: string | null;
  accountNumber: string | null;
  imagePath: string | null;
  isActive: boolean;
};

const TYPES = [
  { value: "bank", label: "Bank transfer", hint: "Customers transfer to your account" },
  { value: "qris", label: "QRIS", hint: "Customers scan your QR code" },
] as const;

function MethodForm({ editing, onClose }: { editing: PaymentMethod | null; onClose: () => void }) {
  const router = useRouter();
  const { show } = useToast();
  const [type, setType] = useState(editing?.type ?? "bank");
  const [name, setName] = useState(editing?.name ?? "");
  const [accountName, setAccountName] = useState(editing?.accountName ?? "");
  const [accountNumber, setAccountNumber] = useState(editing?.accountNumber ?? "");
  const [isActive, setIsActive] = useState(editing?.isActive ?? true);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const qr = photo?.url ?? editing?.imagePath ?? null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);

    const data = new FormData();
    if (editing) data.set("id", String(editing.id));
    data.set("type", type);
    data.set("name", name);
    data.set("accountName", accountName);
    data.set("accountNumber", accountNumber);
    data.set("isActive", isActive ? "1" : "0");

    try {
      if (photo) {
        const image = await shrinkImage(photo.file);
        if (image.size > MAX_UPLOAD_BYTES) {
          setError("This image is too large. Please choose a smaller JPG or PNG.");
          return;
        }
        data.set("photo", image);
      }
      const result = await savePaymentMethod(data);
      if (!result.success) {
        setError(result.error);
        return;
      }
      show(editing ? "Payment method saved" : "Payment method added");
      onClose();
      router.refresh();
    } catch {
      setError("Couldn't save. Please check your internet connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <fieldset>
        <legend className="label">How do customers pay?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {TYPES.map((option) => (
            <label
              key={option.value}
              className="cursor-pointer border border-line-strong bg-surface p-3.5 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
            >
              <input type="radio" name="type" className="sr-only" checked={type === option.value} onChange={() => setType(option.value)} />
              <span className="block text-sm font-medium">{option.label}</span>
              <span className="block text-[13px] text-muted">{option.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <TextField
        label={type === "bank" ? "Bank name" : "Name shown to customers"}
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        hint={type === "bank" ? "For example: Bank Central Asia (BCA)" : "For example: QRIS"}
      />

      {type === "bank" ? (
        <>
          <TextField
            label="Account number"
            required
            inputMode="numeric"
            autoComplete="off"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            hint="Check this twice. Customers send their money to this number."
          />
          <TextField label="Account holder name" required autoComplete="off" value={accountName} onChange={(e) => setAccountName(e.target.value)} />
        </>
      ) : (
        <div>
          <p className="label">QR code image</p>
          <div className="flex items-center gap-4">
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element -- upload or local preview
              <img src={qr} alt="Your QR code" className="h-32 w-32 border border-line bg-white object-contain" />
            )}
            <label className="btn btn-quiet btn-sm cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink">
              {qr ? "Change image" : "Choose image"}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setPhoto({ file, url: URL.createObjectURL(file) });
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 border border-line bg-surface p-4">
        <div>
          <p className="text-sm font-medium">Show at checkout</p>
          <p className="text-[13px] text-muted">Turn off to hide it without deleting it.</p>
        </div>
        <Switch checked={isActive} onChange={setIsActive} label="Show at checkout" />
      </div>

      {error && (
        <p role="alert" className="alert alert-danger">
          {error}
        </p>
      )}
      <FormActions pending={pending} onCancel={onClose} saveLabel={editing ? "Save changes" : "Add method"} />
    </form>
  );
}

export default function PaymentMethodsManager({ paymentMethods }: { paymentMethods: PaymentMethod[] }) {
  const router = useRouter();
  const { show } = useToast();
  const [form, setForm] = useState<{ editing: PaymentMethod | null } | null>(null);
  const [deleting, setDeleting] = useState<PaymentMethod | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const toggle = async (method: PaymentMethod) => {
    setToggling(method.id);
    try {
      const result = await togglePaymentMethodActive(method.id);
      if (result.success) show(method.isActive ? `${method.name} is now hidden` : `${method.name} is now shown at checkout`);
      else show(result.error, { tone: "error" });
      router.refresh();
    } catch {
      show("Something went wrong. Please try again.", { tone: "error" });
    } finally {
      setToggling(null);
    }
  };

  return (
    <div>
      <PageHeader title="Payment methods" description="How customers can pay you at checkout.">
        <button type="button" onClick={() => setForm({ editing: null })} className="btn btn-primary btn-sm">
          <PlusIcon className="h-4 w-4" /> Add method
        </button>
      </PageHeader>

      <div className="mt-6">
        {paymentMethods.length === 0 ? (
          <EmptyState icon={<CardIcon className="h-8 w-8" />} title="No payment methods yet">
            Customers can&apos;t pay until you add one.
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {paymentMethods.map((method) => (
              <li key={method.id} className="card flex flex-wrap items-center gap-x-5 gap-y-4 p-5">
                <PaymentLogo type={method.type} name={method.name} />
                <div className="min-w-0 flex-1 basis-48">
                  <p className="text-sm font-medium">{method.name}</p>
                  {method.type === "bank" ? (
                    <p className="text-sm text-muted">
                      <span className="tabular-nums">{method.accountNumber}</span>, {method.accountName}
                    </p>
                  ) : method.imagePath ? (
                    <p className="text-sm text-muted">QR code added</p>
                  ) : (
                    <p className="flex items-center gap-1.5 text-sm text-warning">
                      <AlertIcon className="h-4 w-4 shrink-0" /> No QR code yet, so customers can&apos;t scan it
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted">{method.isActive ? "Shown" : "Hidden"}</span>
                  <Switch
                    checked={method.isActive}
                    disabled={toggling === method.id}
                    onChange={() => toggle(method)}
                    label={`Show ${method.name} at checkout`}
                  />
                  <button type="button" onClick={() => setForm({ editing: method })} aria-label={`Edit ${method.name}`} title="Edit" className="icon-btn ml-2">
                    <PencilIcon />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleting(method)}
                    aria-label={`Delete ${method.name}`}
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

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.editing ? "Edit payment method" : "Add payment method"} maxWidth="max-w-lg">
        {form && <MethodForm editing={form.editing} onClose={() => setForm(null)} />}
      </Modal>

      <DeleteDialog
        open={!!deleting}
        title={`Delete ${deleting?.name ?? ""}?`}
        onClose={() => setDeleting(null)}
        onDelete={async () => {
          const result = await deletePaymentMethod(deleting!.id);
          if (!result.success) return result.error;
          show("Payment method deleted");
          setDeleting(null);
          router.refresh();
          return null;
        }}
      >
        Customers can no longer choose it. To stop using it for a while, switch it off instead.
      </DeleteDialog>
    </div>
  );
}
