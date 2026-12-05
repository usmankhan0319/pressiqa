"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./ui";

export type FormStatus = "idle" | "sending" | "done" | "error";

/**
 * Field styling. Contrast against the field and the panel behind it: border white/40 is about 3.6:1
 * (WCAG 1.4.11 needs 3:1), placeholder in full `muted` is about 6:1 (1.4.3 needs 4.5:1).
 */
export const fieldCls =
  "w-full rounded-[6px] border border-white/40 bg-night/60 px-4 py-3.5 text-[15px] text-fg outline-none transition-colors placeholder:text-muted hover:border-white/60 focus:border-accent focus:bg-night aria-[invalid=true]:border-[#ff8a7a] disabled:opacity-60";

/** Moves focus to the first invalid control in `form` (aria-invalid set from server errors). */
export function focusFirstInvalid(form: HTMLElement | null) {
  const el = form?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!el) return false;
  el.focus();
  return true;
}

/** "Wait N minutes" wording from a Retry-After value in seconds. */
function retryText(seconds: number | null) {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "Please wait a few minutes and try again.";
  if (seconds < 60) return `Please wait ${Math.ceil(seconds)} seconds and try again.`;
  const m = Math.ceil(seconds / 60);
  return `Please wait ${m} minute${m === 1 ? "" : "s"} and try again.`;
}

/**
 * Posts JSON to a public lead endpoint and maps the API contract to UI state:
 * 201 → done; 422 validation_error → per-field messages; 429 → retry later; anything else → error
 * with a mailto fallback rendered by the form.
 */
export function useLeadSubmit(endpoint: string) {
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState(false);
  /** Attach to the <form>: after server validation errors focus moves to the first invalid field. */
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (Object.keys(errors).length) focusFirstInvalid(formRef.current);
  }, [errors]);

  async function submit(body: Record<string, unknown>) {
    setStatus("sending");
    setErrors({});
    setMessage("");
    setFallback(false);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setStatus("done");
        return true;
      }
      const json = await res.json().catch(() => null);
      if (res.status === 422 && json?.error?.details && typeof json.error.details === "object") {
        setErrors(json.error.details as Record<string, string>);
        setMessage("Please check the highlighted fields.");
      } else if (res.status === 429) {
        const fromBody = Number(json?.error?.details?.retryAfter);
        const fromHeader = Number(res.headers.get("retry-after"));
        const wait = fromBody > 0 ? fromBody : fromHeader > 0 ? fromHeader : null;
        setMessage(`You've sent a few requests in a row. ${retryText(wait)}`);
      } else if (res.status === 400 || res.status === 422) {
        setMessage(json?.error?.message || "Please check your details and try again.");
      } else {
        setMessage("We couldn't send this right now.");
        setFallback(true);
      }
    } catch {
      setMessage("We couldn't reach our server. Check your connection and try again.");
      setFallback(true);
    }
    setStatus("error");
    return false;
  }

  return { status, errors, message, fallback, submit, formRef, reset: () => setStatus("idle") };
}

/** Collects named fields; repeated names (checkbox groups) become arrays. Empty strings are dropped. */
export function formJson(form: HTMLFormElement, arrays: string[] = []) {
  const fd = new FormData(form);
  const out: Record<string, unknown> = {};
  for (const name of new Set(fd.keys())) {
    if (arrays.includes(name)) {
      out[name] = fd.getAll(name).map(String);
      continue;
    }
    const v = String(fd.get(name) ?? "").trim();
    if (v || name === "website_url") out[name] = v;
  }
  for (const a of arrays) if (!(a in out)) out[a] = [];
  return out;
}

export function Field({ id, label, optional, error, hint, className, children }: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 flex items-baseline justify-between gap-3 text-[13px] font-medium text-fg-2">
        <span>{label}</span>
        {optional && <span className="text-[12px] font-normal text-muted">Optional</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-muted">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-[#ff9d8f]">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * a11y attributes for an input whose error may be shown under it. `key` is the API field name;
 * `domId` is the input id (and its <Field id>) when it differs, so aria-describedby always points
 * at the message <Field> renders (`${domId}-error` / `${domId}-hint`).
 */
export function errProps(key: string, errors: Record<string, string>, hint?: boolean, domId: string = key) {
  const e = errors[key];
  const describedBy = e ? `${domId}-error` : hint ? `${domId}-hint` : undefined;
  return { "aria-invalid": e ? true : undefined, "aria-describedby": describedBy } as const;
}

/** Off-screen honeypot. Real visitors never see or fill it; the API rejects submissions that do. */
export function Honeypot() {
  return (
    <div aria-hidden className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
      <label>
        Leave this field empty
        <input type="text" name="website_url" tabIndex={-1} autoComplete="off" defaultValue="" />
      </label>
    </div>
  );
}

export function SubmitButton({ status, children, sendingLabel = "Sending…", className }: {
  status: FormStatus;
  children: ReactNode;
  sendingLabel?: string;
  className?: string;
}) {
  const sending = status === "sending";
  return (
    <button
      type="submit"
      disabled={sending}
      aria-disabled={sending}
      className={cx(
        "group inline-flex h-12 shrink-0 items-center justify-center gap-3 rounded-[4px] bg-fg px-6 text-[15px] font-medium text-night transition-colors duration-300 hover:bg-gold disabled:cursor-wait disabled:opacity-70",
        className,
      )}
    >
      {sending && <span aria-hidden className="size-4 animate-spin rounded-full border-2 border-night/30 border-t-night" />}
      <span>{sending ? sendingLabel : children}</span>
    </button>
  );
}

export function FormStatusMessage({ status, message, fallback, email }: { status: FormStatus; message: string; fallback: boolean; email: string }) {
  return (
    <div role="status" aria-live="polite" className="min-h-0 text-[14px]">
      {status === "error" && message && (
        <p className="rounded-[6px] border border-[#ff9d8f]/30 bg-[#ff9d8f]/[0.06] px-4 py-3 text-[#ffc2b8]">
          {message}
          {fallback && (
            <>
              {" "}You can also email us at{" "}
              <a href={`mailto:${email}`} className="font-medium text-fg underline underline-offset-4">{email}</a>.
            </>
          )}
        </p>
      )}
    </div>
  );
}

/**
 * Replaces the form after a successful submit. The panel is much shorter than the form, so it would
 * otherwise sit above the viewport: on mount it scrolls into view (scroll-margin clears the fixed
 * header) and takes focus so keyboard and screen-reader users land on the confirmation.
 */
export function SuccessPanel({ title, text, onReset, resetLabel = "Send another" }: { title: string; text: string; onReset?: () => void; resetLabel?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 88 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "start" });
    el.focus({ preventScroll: true });
  }, []);
  return (
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      tabIndex={-1}
      className="flex scroll-mt-28 flex-col items-start rounded-[8px] border border-line-strong bg-surface p-8 outline-none md:p-10"
    >
      <span aria-hidden className="grid size-12 place-items-center rounded-full border border-gold/50 text-gold">
        <svg viewBox="0 0 20 20" className="size-5" fill="none"><path d="m4.5 10.5 3.5 3.5 7.5-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <p className="font-display mt-6 text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.1] text-fg">{title}</p>
      <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{text}</p>
      {onReset && (
        <button type="button" onClick={onReset} className="mt-6 text-[14px] font-medium text-accent-2 underline-offset-4 hover:underline">
          {resetLabel}
        </button>
      )}
    </div>
  );
}
