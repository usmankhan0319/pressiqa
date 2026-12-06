"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { collectAttribution } from "@/lib/attribution";
import { Field, FormStatusMessage, Honeypot, SubmitButton, SuccessPanel, errProps, fieldCls, formJson, useLeadSubmit } from "./form-kit";
import { cx } from "./ui";

const budgets = ["Under $5k", "$5k – $15k", "$15k – $50k", "$50k+", "Prefer to discuss"];

/** Contact form → POST /api/v1/leads/contact. Service options come from the published services. */
export function ContactForm({ services, email, compact, className }: { services: string[]; email: string; compact?: boolean; className?: string }) {
  const pathname = usePathname();
  const { status, errors, message, fallback, submit, reset, formRef } = useLeadSubmit("/api/v1/leads/contact/");
  const sending = status === "sending";

  if (status === "done") {
    return (
      <SuccessPanel
        title="Thank you. We have your message."
        text="A PR strategist will reply by email within one business day with next steps."
        onReset={reset}
        resetLabel="Send another message"
      />
    );
  }

  return (
    <form
      ref={formRef}
      noValidate={false}
      aria-label="Contact Shehriqa"
      onSubmit={(e) => {
        e.preventDefault();
        submit({ ...formJson(e.currentTarget), page: pathname, attribution: collectAttribution(pathname) });
      }}
      className={cx("relative grid gap-5 rounded-[8px] border border-line-strong bg-surface p-6 sm:grid-cols-2 sm:p-8", className)}
    >
      <fieldset disabled={sending} className="contents">
        <Field id="firstName" label="First name" error={errors.firstName}>
          <input id="firstName" name="firstName" required maxLength={80} autoComplete="given-name" className={fieldCls} {...errProps("firstName", errors)} />
        </Field>
        <Field id="lastName" label="Last name" optional error={errors.lastName}>
          <input id="lastName" name="lastName" maxLength={80} autoComplete="family-name" className={fieldCls} {...errProps("lastName", errors)} />
        </Field>
        <Field id="email" label="Work email" error={errors.email}>
          <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" className={fieldCls} {...errProps("email", errors)} />
        </Field>
        <Field id="phone" label="Phone" optional error={errors.phone}>
          <input id="phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className={fieldCls} {...errProps("phone", errors)} />
        </Field>
        {!compact && (
          <Field id="company" label="Company or website" optional error={errors.company} className="sm:col-span-2">
            <input id="company" name="company" maxLength={160} autoComplete="organization" className={fieldCls} {...errProps("company", errors)} />
          </Field>
        )}
        <Field id="service" label="What are you interested in?" optional error={errors.service} className={cx(compact && "sm:col-span-2")}>
          <select id="service" name="service" className={fieldCls} defaultValue="" {...errProps("service", errors)}>
            <option value="">Choose a service</option>
            {services.map((s) => <option key={s}>{s}</option>)}
            <option>Not sure yet</option>
          </select>
        </Field>
        {!compact && (
          <Field id="budget" label="Monthly budget" optional error={errors.budget}>
            <select id="budget" name="budget" className={fieldCls} defaultValue="" {...errProps("budget", errors)}>
              <option value="">Choose a range</option>
              {budgets.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
        )}
        <Field id="message" label="Your goal" error={errors.message} className="sm:col-span-2">
          <textarea
            id="message"
            name="message"
            required
            minLength={10}
            maxLength={5000}
            rows={compact ? 4 : 5}
            placeholder="e.g. I want to be featured in a business publication ahead of our Series A."
            className={cx(fieldCls, "resize-y")}
            {...errProps("message", errors)}
          />
        </Field>
      </fieldset>
      <Honeypot />
      <div className="sm:col-span-2">
        <FormStatusMessage status={status} message={message} fallback={fallback} email={email} />
      </div>
      <div className="flex flex-col gap-4 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[12.5px] leading-relaxed text-muted">
          By sending this you agree to our <Link href="/privacy-policy/" className="text-fg-2 underline underline-offset-4 hover:text-fg">privacy policy</Link>. We reply within one business day.
        </p>
        <SubmitButton status={status}>Send message</SubmitButton>
      </div>
    </form>
  );
}
