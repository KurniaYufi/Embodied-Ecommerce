"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { lineIssue, useCart } from "@/contexts/CartContext";
import { useCartSync } from "@/contexts/useCartSync";
import { useHydrated } from "@/lib/localStore";
import { formatRupiah } from "@/lib/format";
import { submitCheckout } from "@/app/actions/checkout";
import { PROVINCES, isPostalCode, parseArea, sameDistrict, type ShippingArea, type ShippingMode } from "@/lib/shippingOptions";
import CheckoutSteps from "./CheckoutSteps";
import CheckoutSummary from "./CheckoutSummary";
import PaymentLogo from "./PaymentLogo";
import ShippingPicker from "./ShippingPicker";
import { useShipping } from "./useShipping";
import { AlertIcon, BagIcon } from "./Icons";

type Fields = {
  customerEmail: string;
  customerPhone: string;
  customerName: string;
  street: string;
  postalCode: string;
  district: string;
  city: string;
  province: string;
  notes: string;
};
type PaymentMethodSummary = { id: number; name: string; type: string };

const DRAFT_KEY = "embodied-checkout-draft";

function readDraft(): Partial<Fields> {
  try {
    return JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Checked in the order of the form, because the first error gets the focus. */
function validate(f: Fields): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!/^\S+@\S+\.\S+$/.test(f.customerEmail.trim())) errors.customerEmail = "Enter a valid email address.";
  if (!f.customerPhone.trim()) errors.customerPhone = "Phone number is required.";
  else if (!/^\+?[0-9\s-]{8,20}$/.test(f.customerPhone.trim())) errors.customerPhone = "Enter a valid phone number (8–20 digits).";
  if (!f.customerName.trim()) errors.customerName = "Full name is required.";
  if (f.street.trim().length < 5) errors.street = "Enter your street and house number.";
  if (!isPostalCode(f.postalCode)) errors.postalCode = "Enter a 5-digit postal code.";
  if (!f.district.trim()) errors.district = "District is required.";
  if (!f.city.trim()) errors.city = "City is required.";
  if (!f.province) errors.province = "Choose your province.";
  if (f.notes.length > 500) errors.notes = "Notes must be 500 characters or fewer.";
  return errors;
}

export default function CheckoutClient({
  defaultName,
  defaultEmail,
  isLoggedIn,
  paymentMethods,
  shippingMode,
  fallbackRates,
}: {
  defaultName: string;
  defaultEmail: string;
  isLoggedIn: boolean;
  paymentMethods: PaymentMethodSummary[];
  shippingMode: ShippingMode;
  fallbackRates: Record<string, number>;
}) {
  const { items, subtotal, clearCart } = useCart();
  const hydrated = useHydrated();
  const router = useRouter();
  useCartSync(true);
  const [fields, setFields] = useState<Fields>({
    customerName: defaultName,
    customerEmail: defaultEmail,
    customerPhone: "",
    street: "",
    postalCode: "",
    district: "",
    city: "",
    province: "",
    notes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [paymentId, setPaymentId] = useState<number | null>(paymentMethods[0]?.id ?? null);

  const clearErrors = (...keys: string[]) =>
    setErrors((prev) => (keys.some((key) => prev[key]) ? { ...prev, ...Object.fromEntries(keys.map((key) => [key, ""])) } : prev));

  /** A postal code settles the city and province, and the district when it only has one. */
  const fillFromPostalCode = (areas: ShippingArea[]) => {
    const found = areas.flatMap((area) => parseArea(area.label) ?? []);
    if (found.length === 0) return;
    const only = (values: (string | null)[]) => (new Set(values).size === 1 ? values[0] : null);
    const district = only(found.map((area) => area.district));
    const city = only(found.map((area) => area.city));
    const province = only(found.map((area) => area.province));
    setFields((f) => ({
      ...f,
      district: found.some((area) => sameDistrict(area.district, f.district)) ? f.district : (district ?? f.district),
      city: city ?? f.city,
      province: province ?? f.province,
    }));
    clearErrors("shipping", ...(district ? ["district"] : []), ...(city ? ["city"] : []), ...(province ? ["province"] : []));
  };

  const fillFromArea = (picked: ShippingArea) => {
    const area = parseArea(picked.label);
    if (!area) return;
    setFields((f) => ({
      ...f,
      district: area.district,
      city: area.city,
      province: area.province ?? f.province,
      postalCode: isPostalCode(area.postalCode) ? area.postalCode : f.postalCode,
    }));
    clearErrors("shipping", "district", "city", "province", "postalCode");
  };

  const shipping = useShipping({
    initialMode: shippingMode,
    fallbackRates,
    lines: items.flatMap((i) => (i.id === null ? [] : [{ id: i.id, qty: i.qty }])),
    address: fields,
    onAreasFound: fillFromPostalCode,
  });
  const chargesShipping = shipping.mode !== "off";
  const total = subtotal + (shipping.choice?.cost ?? 0);
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const submittingRef = useRef(false);
  const draftLoaded = useRef(false);

  // Restore an in-progress form (e.g. after going back to the shop), then keep it saved for this tab.
  useEffect(() => {
    if (draftLoaded.current) return;
    draftLoaded.current = true;
    const draft = readDraft();
    if (Object.keys(draft).length > 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from sessionStorage
      setFields((f) => ({ ...f, ...draft, customerName: draft.customerName || f.customerName, customerEmail: draft.customerEmail || f.customerEmail }));
    }
  }, []);

  useEffect(() => {
    if (!draftLoaded.current) return;
    try {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(fields));
    } catch {
      // Private mode etc. — the form still works, it just won't be restored.
    }
  }, [fields]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = key === "postalCode" ? e.target.value.replace(/\D/g, "").slice(0, 5) : e.target.value;
    setFields((f) => ({ ...f, [key]: value }));
    clearErrors(key);
  };

  const blockingIssue = items.some((i) => lineIssue(i) !== null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setFormError(null);
    setItemErrors({});

    const clientErrors = validate(fields);
    if (chargesShipping && !shipping.choice) clientErrors.shipping = "Please choose a delivery option.";
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      const first = Object.keys(clientErrors)[0];
      document.getElementById(`checkout-${first}`)?.focus();
      return;
    }
    if (items.length === 0) {
      setFormError("Your bag is empty.");
      return;
    }
    if (blockingIssue) {
      setFormError("Some items in your bag need attention before you can continue.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const result = await submitCheckout({
        customerName: fields.customerName,
        customerEmail: fields.customerEmail,
        customerPhone: fields.customerPhone,
        street: fields.street,
        district: fields.district,
        city: fields.city,
        province: fields.province,
        postalCode: fields.postalCode,
        paymentMethodId: paymentId,
        notes: fields.notes || null,
        items: items.map((i) => ({ id: i.id, size: i.size, qty: i.qty })),
        shipping: shipping.choice,
      });

      if (!result.success) {
        setFormError(result.error);
        setErrors(result.fieldErrors ?? {});
        setItemErrors(result.itemErrors ?? {});
        if (result.shippingFallback) shipping.switchToFallback();
        else if (result.fieldErrors?.shipping) shipping.refresh();
        submittingRef.current = false;
        setSubmitting(false);
        return;
      }

      try {
        window.sessionStorage.removeItem(DRAFT_KEY);
      } catch {}
      clearCart();
      // Keep the button disabled while navigating so the order can't be placed twice.
      router.replace(`/orders/${result.accessToken}?placed=1`);
    } catch {
      setFormError("We couldn't reach the server. Please check your connection and try again. You have not been charged.");
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-5 px-4 py-10 sm:px-6 lg:py-14" aria-busy="true">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton h-11" />
        ))}
      </div>
    );
  }

  if (items.length === 0 && !submitting) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sunken text-muted">
          <BagIcon className="h-6 w-6" />
        </span>
        <p className="display mt-5 text-3xl">Your bag is empty</p>
        <p className="mt-2 max-w-sm text-sm text-muted">Add a few pieces to your bag before checking out.</p>
        <Link href="/collection" className="btn btn-primary mt-8">
          Continue Shopping
        </Link>
      </div>
    );
  }

  const fieldProps = (key: keyof Fields) => ({
    id: `checkout-${key}`,
    name: key,
    value: fields[key],
    onChange: set(key),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `checkout-${key}-error` : undefined,
    className: "input",
  });

  const fieldError = (name: keyof Fields) =>
    errors[name] ? (
      <p id={`checkout-${name}-error`} className="field-error">
        {errors[name]}
      </p>
    ) : null;

  const shippingText = !chargesShipping ? null : shipping.choice ? formatRupiah(shipping.choice.cost) : "Not chosen yet";

  return (
    <div className="flex-1 lg:grid lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)]">
      <CheckoutSummary shipping={shippingText} total={total} itemErrors={itemErrors} />

      <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6 lg:order-1 lg:mr-0 lg:px-12 lg:py-14">
        <CheckoutSteps current={1} />

        <form onSubmit={handleSubmit} noValidate className="mt-10 space-y-12" aria-describedby={formError ? "checkout-form-error" : undefined}>
          {formError && (
            <div id="checkout-form-error" role="alert" className="alert alert-danger flex gap-3">
              <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <section aria-labelledby="contact-heading">
            <div className="flex items-baseline justify-between gap-4">
              <h2 id="contact-heading" className="display text-2xl">
                Contact
              </h2>
              {!isLoggedIn && (
                <p className="text-[13px] text-muted">
                  Have an account?{" "}
                  <Link href={`/login?redirect=${encodeURIComponent("/checkout")}`} className="link text-ink">
                    Log in
                  </Link>
                </p>
              )}
            </div>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-customerEmail" className="label">
                  Email
                </label>
                <input {...fieldProps("customerEmail")} type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" required />
                {fieldError("customerEmail")}
              </div>
              <div>
                <label htmlFor="checkout-customerPhone" className="label">
                  Phone number
                </label>
                <input {...fieldProps("customerPhone")} type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" required />
                {fieldError("customerPhone")}
              </div>
            </div>
          </section>

          <section aria-labelledby="address-heading">
            <h2 id="address-heading" className="display text-2xl">
              Delivery address
            </h2>
            <div className="mt-5 space-y-5">
              <div>
                <label htmlFor="checkout-customerName" className="label">
                  Full name
                </label>
                <input {...fieldProps("customerName")} type="text" autoComplete="name" required />
                {fieldError("customerName")}
              </div>
              <div>
                <label htmlFor="checkout-street" className="label">
                  Street address
                </label>
                <input {...fieldProps("street")} type="text" autoComplete="street-address" placeholder="Street name, house number, RT/RW" required />
                {fieldError("street")}
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-postalCode" className="label">
                    Postal code
                  </label>
                  <input {...fieldProps("postalCode")} type="text" inputMode="numeric" autoComplete="postal-code" placeholder="e.g. 12110" required />
                  {errors.postalCode
                    ? fieldError("postalCode")
                    : shipping.mode === "live" && <p className="field-hint">We&apos;ll fill in your city and province.</p>}
                </div>
                <div>
                  <label htmlFor="checkout-district" className="label">
                    District <span className="font-normal text-muted">(kecamatan)</span>
                  </label>
                  <input {...fieldProps("district")} type="text" autoComplete="address-level3" required />
                  {fieldError("district")}
                </div>
                <div>
                  <label htmlFor="checkout-city" className="label">
                    City
                  </label>
                  <input {...fieldProps("city")} type="text" autoComplete="address-level2" required />
                  {fieldError("city")}
                </div>
                <div>
                  <label htmlFor="checkout-province" className="label">
                    Province
                  </label>
                  <select {...fieldProps("province")} autoComplete="address-level1" required>
                    <option value="">Choose a province</option>
                    {PROVINCES.map((province) => (
                      <option key={province}>{province}</option>
                    ))}
                  </select>
                  {fieldError("province")}
                </div>
              </div>
              {showNotes || fields.notes ? (
                <div>
                  <label htmlFor="checkout-notes" className="label">
                    Order note <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <textarea {...fieldProps("notes")} rows={2} maxLength={500} placeholder="Anything we should know?" autoFocus={showNotes} />
                  {fieldError("notes")}
                </div>
              ) : (
                <button type="button" onClick={() => setShowNotes(true)} className="link text-[13px] text-ink-soft">
                  Add a note to your order
                </button>
              )}
            </div>
          </section>

          {chargesShipping && (
            <ShippingPicker
              shipping={shipping}
              postalCode={fields.postalCode}
              error={errors.shipping}
              onPickArea={fillFromArea}
              onPickOption={() => clearErrors("shipping")}
            />
          )}

          <section aria-labelledby="payment-heading">
            <h2 id="payment-heading" className="display text-2xl">
              Payment
            </h2>
            {paymentMethods.length > 0 ? (
              <fieldset className="mt-5">
                <legend className="sr-only">Payment method</legend>
                <div className="divide-y divide-line border border-line-strong bg-surface text-sm">
                  {paymentMethods.map((pm) => (
                    <label
                      key={pm.id}
                      className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-sunken/60 has-checked:bg-sunken/60"
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={pm.id === paymentId}
                        onChange={() => {
                          setPaymentId(pm.id);
                          clearErrors("payment");
                        }}
                        className="accent-ink"
                      />
                      <span className="flex-1">
                        {pm.name}
                        <span className="block text-[13px] text-muted">
                          {pm.type === "qris" ? "Scan with your banking or e-wallet app" : "Bank transfer"}
                        </span>
                      </span>
                      <PaymentLogo type={pm.type} name={pm.name} />
                    </label>
                  ))}
                </div>
                {errors.payment && <p className="field-error">{errors.payment}</p>}
                <p className="field-hint">
                  You&apos;ll see the payment details on the next page, with 10 minutes to pay and upload your proof of payment.
                </p>
              </fieldset>
            ) : (
              <p className="alert alert-warning mt-5">No payment method is available right now. Please contact us before placing an order.</p>
            )}
          </section>

          <div>
            <button type="submit" disabled={submitting || blockingIssue} className="btn btn-primary h-14 w-full">
              {submitting ? (
                <>
                  <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper" />
                  Placing order…
                </>
              ) : (
                `Place Order · ${formatRupiah(total)}`
              )}
            </button>
            <p className="mt-3 text-center text-[13px] text-muted">
              By placing your order, you agree to our{" "}
              <a href="/terms-and-conditions" target="_blank" className="link text-ink">
                Terms and Conditions
              </a>
              .
            </p>
          </div>
        </form>

        <nav aria-label="Help" className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-6 text-[13px] text-muted">
          <Link href="/shipping-information" className="hover:text-ink">
            Shipping
          </Link>
          <Link href="/returns-and-exchanges" className="hover:text-ink">
            Returns
          </Link>
          <Link href="/contact" className="hover:text-ink">
            Contact
          </Link>
        </nav>
      </div>
    </div>
  );
}
