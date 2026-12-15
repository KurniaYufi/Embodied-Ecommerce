"use client";

import { useState } from "react";
import { resendVerificationCode, verifyEmail } from "@/app/actions/auth";
import { loginAction } from "@/app/actions/login";
import CodeInput from "./CodeInput";

type Props = { email: string; password: string; redirectTo?: string };

/** Asks for the emailed code, then signs the customer in with the password they just typed. */
export default function VerifyEmailForm({ email, password, redirectTo }: Props) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (code: string) => {
    if (pending) return;
    if (code.length < 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setError(null);
    setNotice(null);
    setPending(true);
    try {
      const result = await verifyEmail({ email, code });
      if (!result.success) {
        setError(result.error);
        setCode("");
        setPending(false);
        return;
      }
      const formData = new FormData();
      formData.set("email", email);
      formData.set("password", password);
      if (redirectTo) formData.set("redirect", redirectTo);
      const login = await loginAction(null, formData);
      if (login) {
        setError("Your email is verified, but we couldn't sign you in. Please go to the log in page.");
        setPending(false);
      }
    } catch (err) {
      if (err && typeof err === "object" && "digest" in err) throw err;
      setError("Something went wrong. Please try again.");
      setPending(false);
    }
  };

  const resend = async () => {
    setError(null);
    setNotice(null);
    try {
      const result = await resendVerificationCode({ email });
      if (result.success) setNotice("If your last code was sent more than a minute ago, a new one is on its way.");
      else setError(result.error);
    } catch {
      setError("We couldn't send a new code. Please try again later.");
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(code);
      }}
      className="space-y-5"
      noValidate
    >
      <p role="status" className="alert alert-success">
        We sent a 6-digit code to <strong>{email}</strong>. Enter it below to confirm your email.
      </p>
      <CodeInput
        label="Verification code"
        value={code}
        onChange={(value) => {
          setCode(value);
          setError(null);
        }}
        onComplete={submit}
        error={error}
        hint="Can't find it? Check your spam folder."
        disabled={pending}
      />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Verifying…" : "Verify email"}
      </button>
      {notice && (
        <p role="status" className="text-center text-sm text-muted">
          {notice}
        </p>
      )}
      <p className="text-center text-sm text-muted">
        Didn&apos;t get a code?{" "}
        <button type="button" onClick={resend} className="link text-ink">
          Send a new one
        </button>
      </p>
    </form>
  );
}
