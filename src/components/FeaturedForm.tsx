"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { collectAttribution } from "@/lib/attribution";
import { useMemo, useState } from "react";
import { Field, FormStatusMessage, Honeypot, SubmitButton, SuccessPanel, errProps, fieldCls, formJson, useLeadSubmit } from "./form-kit";
import { cx } from "./ui";

const budgets = ["Under $5k", "$5k – $15k", "$15k – $50k", "$50k+", "Prefer to discuss"];
const timelines = ["As soon as possible", "Within 1 month", "1–3 months", "3+ months", "Flexible"];

/**
 * Get Featured application → POST /api/v1/leads/featured.
 * `publications` are the published outlets from the CMS; `featured` (verified showcase names) are listed first.
 */
export function FeaturedForm({ publications, featured, email }: { publications: string[]; featured: string[]; email: string }) {
  const pathname = usePathname();
  const { status, errors, message, fallback, submit, reset, formRef } = useLeadSubmit("/api/v1/leads/featured/");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [capNote, setCapNote] = useState("");
  const sending = status === "sending";

  const options = useMemo(() => {
    const rest = publications.filter((p) => !featured.includes(p));
    return [...featured, ...rest];
  }, [publications, featured]);
  const query = q.trim().toLowerCase();
  const shown = query ? options.filter((o) => o.toLowerCase().includes(query)) : options.slice(0, 18);
  const MAX = 10;
  const toggle = (name: string) => {
    if (picked.includes(name)) {
      setPicked(picked.filter((x) => x !== name));
      setCapNote("");
    } else if (picked.length >= MAX) {
      // Say why nothing happened instead of silently ignoring the click (announced via aria-live).
      setCapNote(`You can pick up to ${MAX} publications. Remove one to add ${name}.`);
    } else {
      setPicked([...picked, name]);
      setCapNote("");
    }
  };

  if (status === "done") {
    return (
      <SuccessPanel
        title="Application received."
        text="Thank you. A senior strategist will review your story and reply by email within one business day with the outlets we'd target and next steps."
        onReset={() => {
          setPicked([]);
          setCapNote("");
          reset();
        }}
        resetLabel="Submit another application"
      />
    );
  }

  return (
    <form
      ref={formRef}
      aria-label="Get featured application"
      onSubmit={(e) => {
        e.preventDefault();
        const body = formJson(e.currentTarget, ["targetPublications"]);
        submit({ ...body, targetPublications: picked, page: pathname, attribution: collectAttribution(pathname) });
      }}
      className="relative min-w-0 rounded-[8px] border border-line-strong bg-surface p-5 sm:p-8 md:p-10"
    >
      <fieldset disabled={sending} className="grid min-w-0 gap-x-5 gap-y-6 sm:grid-cols-2">
        <legend className="mb-6 font-display text-[28px] leading-none text-fg sm:col-span-2">
          <span className="mr-3 align-middle font-sans text-[12px] font-medium tracking-[0.2em] text-gold">01</span>About you
        </legend>
        <Field id="fullName" label="Full name" error={errors.fullName}>
          <input id="fullName" name="fullName" required maxLength={160} autoComplete="name" className={fieldCls} {...errProps("fullName", errors)} />
        </Field>
        <Field id="f-email" label="Email" error={errors.email}>
          <input id="f-email" name="email" type="email" required maxLength={254} autoComplete="email" inputMode="email" className={fieldCls} {...errProps("email", errors, false, "f-email")} />
        </Field>
        <Field id="f-phone" label="Phone" optional error={errors.phone}>
          <input id="f-phone" name="phone" type="tel" maxLength={40} autoComplete="tel" className={fieldCls} {...errProps("phone", errors, false, "f-phone")} />
        </Field>
        <Field id="jobTitle" label="Job title" optional error={errors.jobTitle}>
          <input id="jobTitle" name="jobTitle" maxLength={160} autoComplete="organization-title" className={fieldCls} {...errProps("jobTitle", errors)} />
        </Field>
        <Field id="f-company" label="Company" optional error={errors.company}>
          <input id="f-company" name="company" maxLength={160} autoComplete="organization" className={fieldCls} {...errProps("company", errors, false, "f-company")} />
        </Field>
        <Field id="website" label="Website or LinkedIn" optional error={errors.website}>
          <input id="website" name="website" type="url" maxLength={300} autoComplete="url" inputMode="url" placeholder="https://" className={fieldCls} {...errProps("website", errors)} />
        </Field>
      </fieldset>

      <fieldset disabled={sending} className="mt-10 min-w-0 border-t border-line pt-10">
        <legend className="sr-only">Target publications</legend>
        <div aria-hidden className="mb-2 font-display text-[28px] leading-none text-fg">
          <span className="mr-3 align-middle font-sans text-[12px] font-medium tracking-[0.2em] text-gold">02</span>Where you want to appear
        </div>
        <p id="pubs-hint" className="mb-5 text-[14px] text-muted">
          Pick up to 10 outlets. Not sure? Leave it empty and we&apos;ll recommend the right mix for your goal.
        </p>
        <label htmlFor="pub-search" className="sr-only">Search publications</label>
        <input
          id="pub-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          // Enter in the filter must not submit the whole application.
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          aria-invalid={errors.targetPublications ? true : undefined}
          aria-describedby={errors.targetPublications ? "pubs-error" : "pubs-hint"}
          placeholder={`Search ${options.length} publications`}
          className={cx(fieldCls, "mb-4 sm:max-w-sm")}
          autoComplete="off"
        />
        <div role="group" aria-label="Publications" aria-describedby={errors.targetPublications ? "pubs-hint pubs-error" : "pubs-hint"} className="flex flex-wrap gap-2">
          {shown.map((name) => {
            const on = picked.includes(name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(name)}
                className={cx(
                  "rounded-[4px] border px-3.5 py-2 text-[13.5px] transition-colors",
                  on ? "border-accent bg-accent/15 text-fg" : "border-line-strong text-fg-2 hover:border-white/30 hover:text-fg",
                )}
              >
                {on && <span aria-hidden className="mr-1.5 text-accent-2">✓</span>}
                {name}
              </button>
            );
          })}
          {shown.length === 0 && <p className="text-[14px] text-muted">No publication matches “{q}”.</p>}
        </div>
        <div aria-live="polite">
          {picked.length > 0 && (
            <p className="mt-4 text-[13px] text-muted">
              Selected ({picked.length}/{MAX}): <span className="text-fg-2">{picked.join(", ")}</span>
            </p>
          )}
          {capNote && <p className="mt-2 text-[13px] text-gold-2">{capNote}</p>}
        </div>
        {errors.targetPublications && <p id="pubs-error" className="mt-2 text-[13px] text-[#ff9d8f]">{errors.targetPublications}</p>}
      </fieldset>

      <fieldset disabled={sending} className="mt-10 grid min-w-0 gap-x-5 gap-y-6 border-t border-line pt-10 sm:grid-cols-2">
        <legend className="sr-only">Your story</legend>
        <div aria-hidden className="font-display text-[28px] leading-none text-fg sm:col-span-2">
          <span className="mr-3 align-middle font-sans text-[12px] font-medium tracking-[0.2em] text-gold">03</span>Your story
        </div>
        <Field id="story" label="What should the world know about you?" error={errors.story} hint="Your milestones, expertise, and what you want the coverage to achieve." className="sm:col-span-2">
          <textarea id="story" name="story" required minLength={20} maxLength={5000} rows={6} className={cx(fieldCls, "resize-y")} {...errProps("story", errors, true)} />
        </Field>
        <Field id="f-budget" label="Budget" optional error={errors.budget}>
          <select id="f-budget" name="budget" defaultValue="" className={fieldCls} {...errProps("budget", errors, false, "f-budget")}>
            <option value="">Choose a range</option>
            {budgets.map((b) => <option key={b}>{b}</option>)}
          </select>
        </Field>
        <Field id="timeline" label="Timeline" optional error={errors.timeline}>
          <select id="timeline" name="timeline" defaultValue="" className={fieldCls} {...errProps("timeline", errors)}>
            <option value="">Choose a timeline</option>
            {timelines.map((b) => <option key={b}>{b}</option>)}
          </select>
        </Field>
      </fieldset>
      <Honeypot />

      <div className="mt-8">
        <FormStatusMessage status={status} message={message} fallback={fallback} email={email} />
      </div>
      <div className="mt-6 flex flex-col gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-[12.5px] leading-relaxed text-muted">
          You approve every word before anything is published. By applying you agree to our{" "}
          <Link href="/privacy-policy/" className="text-fg-2 underline underline-offset-4 hover:text-fg">privacy policy</Link>.
        </p>
        <SubmitButton status={status} sendingLabel="Submitting…">Submit application</SubmitButton>
      </div>
    </form>
  );
}
