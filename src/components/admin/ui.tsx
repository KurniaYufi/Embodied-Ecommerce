"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/Icons";
import Modal from "@/components/Modal";
import { adminStatus } from "@/lib/adminOrders";

export function PageHeader({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      {children}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const { label, badge } = adminStatus(status);
  return <AdminBadge tone={badge}>{label}</AdminBadge>;
}

/** Easier to read than the storefront badge: normal case and a little larger. */
export function AdminBadge({ tone, children }: { tone: string; children: React.ReactNode }) {
  return <span className={`badge ${tone} text-xs! tracking-normal! normal-case!`}>{children}</span>;
}

/** Search field that keeps its text in the URL and waits for a pause in typing. */
export function SearchBox({ label, initial }: { label: string; initial: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (next: string) => {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (next.trim()) params.set("search", next.trim());
      else params.delete("search");
      params.delete("page");
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    }, 300);
  };

  return (
    <div className="relative w-full sm:max-w-sm">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        className="input pl-10!"
      />
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <span className="text-subtle">{icon}</span>
      <p className="mt-3 font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`h-7 w-12 shrink-0 rounded-full p-1 transition-colors disabled:opacity-50 ${checked ? "bg-success" : "bg-line-strong"}`}
    >
      <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

export function FormActions({ pending, onCancel, saveLabel }: { pending: boolean; onCancel: () => void; saveLabel: string }) {
  return (
    <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 flex justify-end gap-3 border-t border-line bg-paper px-6 py-4 sm:-bottom-7 sm:-mx-7 sm:-mb-7 sm:px-7">
      <button type="button" onClick={onCancel} className="btn btn-quiet btn-sm">
        Cancel
      </button>
      <button type="submit" disabled={pending} className="btn btn-primary btn-sm">
        {pending ? "Saving…" : saveLabel}
      </button>
    </div>
  );
}

export function DeleteDialog({
  open,
  title,
  children,
  onClose,
  onDelete,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  /** Resolves to an error message, or null when it worked. */
  onDelete: () => Promise<string | null>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    if (pending) return;
    setError(null);
    onClose();
  };

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      setError(await onDelete());
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal open={open} onClose={close} title={title}>
      <div className="text-sm text-ink-soft">{children}</div>
      {error && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={close} disabled={pending} data-autofocus className="btn btn-quiet btn-sm">
          Keep it
        </button>
        <button type="button" onClick={confirm} disabled={pending} className="btn btn-danger btn-sm">
          {pending ? "Deleting…" : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
