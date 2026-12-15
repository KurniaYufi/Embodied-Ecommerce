"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trackOrder } from "@/app/actions/orders";
import TextField from "./TextField";

export default function TrackOrderForm() {
  const router = useRouter();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setErrors({});
    setFormError(null);
    try {
      const result = await trackOrder({ number, phone });
      if (result.success) {
        router.push(`/orders/${result.accessToken}`);
        return;
      }
      setErrors(result.fieldErrors ?? {});
      setFormError(result.error);
    } catch {
      setFormError("Something went wrong. Please try again.");
    }
    setPending(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {formError && (
        <p role="alert" className="alert alert-danger">
          {formError}
        </p>
      )}
      <TextField
        label="Order number"
        placeholder="e.g. ORD-20261215-AB2C3D"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        value={number}
        onChange={(e) => setNumber(e.target.value)}
        error={errors.number}
      />
      <TextField
        label="Phone number"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="e.g. 0812 3456 7890"
        required
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        error={errors.phone}
        hint="The number you entered at checkout."
      />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Searching…" : "Track order"}
      </button>
    </form>
  );
}
