"use client";

import { useState } from "react";
import { sendContactMessage } from "@/app/actions/contact";

const EMPTY = { name: "", email: "", phone: "", message: "", website: "" };
type Field = keyof typeof EMPTY;

const LINE_INPUT =
  "w-full border-0 border-b border-line-strong bg-transparent px-0 py-3 text-[15px] text-ink placeholder:text-muted focus:border-ink focus:outline-none aria-invalid:border-danger";

export default function ContactForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setErrors({});
    setFormError(null);
    try {
      const result = await sendContactMessage(values);
      if (result.success) {
        setSent(true);
        setValues(EMPTY);
      } else {
        setErrors(result.fieldErrors ?? {});
        setFormError(result.error);
      }
    } catch {
      setFormError("We couldn't send your message. Please check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="py-10 text-center">
        <p className="display text-3xl">Thank you</p>
        <p className="mt-3 text-[15px] text-ink-soft">Your message has been sent. We&apos;ll get back to you by email.</p>
        <button type="button" onClick={() => setSent(false)} className="btn btn-secondary mt-8">
          Send another message
        </button>
      </div>
    );
  }

  const fieldProps = (field: Field) => ({
    id: `contact-${field}`,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues((v) => ({ ...v, [field]: e.target.value })),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `contact-${field}-error` : undefined,
  });
  const fieldError = (field: Field) =>
    errors[field] && (
      <p id={`contact-${field}-error`} className="field-error">
        {errors[field]}
      </p>
    );

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="contact-name" className="sr-only">
          Your name
        </label>
        <input {...fieldProps("name")} type="text" autoComplete="name" placeholder="Your name" required className={LINE_INPUT} />
        {fieldError("name")}
      </div>
      <div>
        <label htmlFor="contact-email" className="sr-only">
          Your email
        </label>
        <input
          {...fieldProps("email")}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Your email"
          required
          className={LINE_INPUT}
        />
        {fieldError("email")}
      </div>
      <div>
        <label htmlFor="contact-phone" className="sr-only">
          Your phone (optional)
        </label>
        <input
          {...fieldProps("phone")}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Your phone (optional)"
          className={LINE_INPUT}
        />
        {fieldError("phone")}
      </div>
      <div className="pt-3">
        <label htmlFor="contact-message" className="sr-only">
          Your message
        </label>
        <textarea
          {...fieldProps("message")}
          rows={7}
          maxLength={3000}
          placeholder="Your message"
          required
          className="w-full border border-line bg-surface p-4 text-[15px] text-ink placeholder:text-muted focus:border-ink focus:outline-none aria-invalid:border-danger"
        />
        {fieldError("message")}
      </div>
      <div aria-hidden className="absolute -left-[9999px]">
        <label htmlFor="contact-website">Website</label>
        <input {...fieldProps("website")} type="text" tabIndex={-1} autoComplete="off" />
      </div>
      {formError && (
        <p role="alert" className="alert alert-danger">
          {formError}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Sending…" : "Send Message"}
      </button>
    </form>
  );
}
