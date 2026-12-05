"use client";

import { useId } from "react";
import { FormStatusMessage, Honeypot, formJson, useLeadSubmit } from "./form-kit";
import { cx } from "./ui";

/** Newsletter signup → POST /api/v1/newsletter {email, source, website_url}. */
export function NewsletterForm({ source, email, className, label = "Email address" }: { source: string; email: string; className?: string; label?: string }) {
  const id = useId();
  const inputId = `${id}-email`;
  const { status, errors, message, fallback, submit, formRef } = useLeadSubmit("/api/v1/newsletter/");
  const sending = status === "sending";

  if (status === "done") {
    return (
      <p role="status" aria-live="polite" className={cx("flex items-center gap-3 text-[14.5px] text-fg", className)}>
        <span aria-hidden className="grid size-7 place-items-center rounded-full border border-gold/50 text-[12px] text-gold">✓</span>
        You&apos;re subscribed. Watch your inbox for the next issue.
      </p>
    );
  }

  return (
    <form
      ref={formRef}
      aria-label="Newsletter signup"
      className={cx("relative", className)}
      onSubmit={(e) => {
        e.preventDefault();
        submit({ ...formJson(e.currentTarget), source });
      }}
    >
      <label htmlFor={inputId} className="sr-only">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={inputId}
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
          disabled={sending}
          className="h-12 min-w-0 flex-1 rounded-[4px] border border-white/40 bg-night/60 px-4 text-[15px] text-fg outline-none transition-colors placeholder:text-muted focus:border-accent aria-[invalid=true]:border-[#ff8a7a]"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? `${inputId}-error` : undefined}
        />
        <button
          type="submit"
          disabled={sending}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-[4px] border border-line-strong px-5 text-[14.5px] font-medium text-fg transition-colors hover:border-gold hover:text-gold disabled:cursor-wait disabled:opacity-60"
        >
          {sending && <span aria-hidden className="size-3.5 animate-spin rounded-full border-2 border-fg/30 border-t-fg" />}
          {sending ? "Subscribing…" : "Subscribe"}
        </button>
      </div>
      {errors.email && <p id={`${inputId}-error`} className="mt-2 text-[13px] text-[#ff9d8f]">{errors.email}</p>}
      <Honeypot />
      <div className="mt-2">
        <FormStatusMessage status={status} message={message} fallback={fallback} email={email} />
      </div>
    </form>
  );
}
