"use client";

import { useState } from "react";
import Link from "next/link";
import { claimOrder } from "@/app/actions/orders";

/** Offered on guest orders: keep this order in an account, or ignore it. */
export default function SaveOrderCard({ token, isLoggedIn }: { token: string; isLoggedIn: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const redirect = encodeURIComponent(`/orders/${token}`);

  const save = async () => {
    setPending(true);
    setError(null);
    try {
      const result = await claimOrder(token);
      if (!result.success) setError(result.error);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <section aria-labelledby="save-order-heading" className="card p-6">
      <h2 id="save-order-heading" className="display text-2xl">
        Save this order
      </h2>
      <p className="mt-2 text-sm text-muted">
        {isLoggedIn ? "Add this order to your account to find it in My Orders." : "Create an account to keep all your orders in one place. This is optional."}
      </p>
      {error && (
        <p role="alert" className="alert alert-danger mt-4">
          {error}
        </p>
      )}
      {isLoggedIn ? (
        <button type="button" onClick={save} disabled={pending} className="btn btn-secondary mt-5 w-full">
          {pending ? "Saving…" : "Save to my account"}
        </button>
      ) : (
        <>
          <Link href={`/register?redirect=${redirect}`} className="btn btn-secondary mt-5 w-full">
            Create an account
          </Link>
          <p className="mt-3 text-center text-sm text-muted">
            Already have one?{" "}
            <Link href={`/login?redirect=${redirect}`} className="link text-ink">
              Log in
            </Link>
          </p>
        </>
      )}
    </section>
  );
}
