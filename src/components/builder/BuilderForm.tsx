"use client";

/**
 * Public renderer for a form-builder form. Posts to POST /api/v1/forms/:key/submit (JSON, or
 * multipart when the form has file fields) with the honeypot `website_url` and first-touch
 * attribution. Errors are announced (role=alert summary + per-field messages linked with
 * aria-describedby) and focus moves to the first invalid field, both for client-side checks and
 * for the server's 422 `details`.
 */
import { usePathname } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { collectAttribution } from "@/lib/attribution";
import type { PublicForm } from "@/lib/content";
import { Field, FormStatusMessage, Honeypot, SubmitButton, SuccessPanel, fieldCls, type FormStatus } from "../form-kit";
import { cx } from "../ui";

type FormField = PublicForm["fields"][number];

const ACCEPT: Record<string, string> = {
  images: "image/jpeg,image/png,image/webp,image/gif",
  documents: ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pdf: ".pdf,application/pdf",
};

const PATTERNS: Record<string, { re: RegExp; message: string }> = {
  url: { re: /^https?:\/\/[^\s/$.?#].[^\s]*$/i, message: "Enter a full web address starting with https://" },
  phone: { re: /^[+()\d\s.-]{6,30}$/, message: "Enter a valid phone number." },
  postal: { re: /^[A-Za-z0-9][A-Za-z0-9\s-]{1,10}$/, message: "Enter a valid postal code." },
};

const domId = (formKey: string, key: string) => `f-${formKey}-${key}`;

function validate(f: FormField, el: HTMLFormElement): string | null {
  const v = f.validation ?? {};
  if (f.type === "checkbox" && f.options.length) {
    const n = el.querySelectorAll<HTMLInputElement>(`input[name="${CSS.escape(f.key)}"]:checked`).length;
    return f.required && n === 0 ? "Choose at least one option." : null;
  }
  if (f.type === "checkbox") {
    const c = el.querySelector<HTMLInputElement>(`input[name="${CSS.escape(f.key)}"]`);
    return f.required && !c?.checked ? "This box must be ticked." : null;
  }
  if (f.type === "radio") {
    const c = el.querySelector<HTMLInputElement>(`input[name="${CSS.escape(f.key)}"]:checked`);
    return f.required && !c ? "Choose an option." : null;
  }
  if (f.type === "file") {
    const input = el.querySelector<HTMLInputElement>(`input[name="${CSS.escape(f.key)}"]`);
    const file = input?.files?.[0];
    if (!file) return f.required ? "Attach a file." : null;
    const max = Math.min(10, v.maxSizeMb ?? 10);
    if (file.size > max * 1024 * 1024) return `The file must be ${max} MB or smaller.`;
    return null;
  }
  const input = el.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[name="${CSS.escape(f.key)}"]`);
  const s = (input?.value ?? "").trim();
  if (!s) return f.required ? `${f.label} is required.` : null;
  if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "Enter a valid email address.";
  if (f.type === "number") {
    const n = Number(s);
    if (!Number.isFinite(n)) return "Enter a number.";
    if (v.min != null && n < v.min) return `Enter ${v.min} or more.`;
    if (v.max != null && n > v.max) return `Enter ${v.max} or less.`;
  }
  if (v.minLength != null && s.length < v.minLength) return `Use at least ${v.minLength} characters.`;
  if (v.maxLength != null && s.length > v.maxLength) return `Use at most ${v.maxLength} characters.`;
  const p = v.pattern ? PATTERNS[v.pattern] : f.type === "phone" ? PATTERNS.phone : null;
  if (p && !p.re.test(s)) return p.message;
  return null;
}

export function BuilderForm({ form, email, className }: { form: PublicForm; email: string; className?: string }) {
  const pathname = usePathname();
  const ref = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<FormStatus>("idle");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState(false);
  const [done, setDone] = useState<{ title: string; text: string } | null>(null);
  const hasFiles = form.fields.some((f) => f.type === "file");
  const sending = status === "sending";

  const focusFirst = (errs: Record<string, string>) => {
    const first = form.fields.find((f) => errs[f.key]);
    if (!first) return;
    // Wait for React to render aria-invalid/messages before moving focus.
    requestAnimationFrame(() => {
      const el = ref.current?.querySelector<HTMLElement>(`[name="${CSS.escape(first.key)}"]`);
      el?.focus();
    });
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const errs: Record<string, string> = {};
    for (const f of form.fields) {
      const m = validate(f, el);
      if (m) errs[f.key] = m;
    }
    setErrors(errs);
    if (Object.keys(errs).length) {
      setStatus("error");
      setFallback(false);
      setMessage(`Please fix ${Object.keys(errs).length === 1 ? "the highlighted field" : `the ${Object.keys(errs).length} highlighted fields`}.`);
      focusFirst(errs);
      return;
    }

    const fd = new FormData(el);
    const values: Record<string, unknown> = {};
    for (const f of form.fields) {
      if (f.type === "file") continue;
      if (f.type === "checkbox" && f.options.length) values[f.key] = fd.getAll(f.key).map(String);
      else if (f.type === "checkbox") values[f.key] = fd.get(f.key) != null;
      else if (f.type === "number") {
        const s = String(fd.get(f.key) ?? "").trim();
        if (s) values[f.key] = Number(s);
      } else {
        const s = String(fd.get(f.key) ?? "").trim();
        if (s) values[f.key] = s;
      }
    }
    const honeypot = String(fd.get("website_url") ?? "");
    const attr = collectAttribution(pathname);

    let body: BodyInit;
    const headers: Record<string, string> = { accept: "application/json" };
    if (hasFiles) {
      const m = new FormData();
      for (const [k, v] of Object.entries(values)) {
        if (Array.isArray(v)) for (const x of v) m.append(k, String(x));
        else m.append(k, String(v));
      }
      for (const f of form.fields) {
        if (f.type !== "file") continue;
        const file = (el.querySelector<HTMLInputElement>(`input[name="${CSS.escape(f.key)}"]`)?.files ?? [])[0];
        if (file) m.append(f.key, file);
      }
      m.append("website_url", honeypot);
      m.append("attribution", JSON.stringify(attr));
      body = m;
    } else {
      headers["content-type"] = "application/json";
      body = JSON.stringify({ ...values, website_url: honeypot, attribution: attr });
    }

    setStatus("sending");
    setMessage("");
    setFallback(false);
    try {
      const res = await fetch(`/api/v1/forms/${encodeURIComponent(form.key)}/submit/`, { method: "POST", headers, body });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setDone({
          title: json?.data?.successTitle || form.settings.successTitle,
          text: json?.data?.successMessage || form.settings.successMessage,
        });
        setStatus("done");
        return;
      }
      if (res.status === 422 && json?.error?.details && typeof json.error.details === "object") {
        // details keys are field paths ("email", "data.email", "fields.email"): match on the last segment.
        const server: Record<string, string> = {};
        for (const [path, msg] of Object.entries(json.error.details as Record<string, string>)) {
          const key = path.split(".").pop() ?? path;
          if (form.fields.some((f) => f.key === key)) server[key] = String(msg);
        }
        setErrors(server);
        setMessage(Object.keys(server).length ? "Please check the highlighted fields." : json.error.message || "Please check your details and try again.");
        focusFirst(server);
      } else if (res.status === 429) {
        setMessage("You've sent a few requests in a row. Please wait a few minutes and try again.");
      } else if (res.status === 400 || res.status === 413 || res.status === 422) {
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
  }

  if (status === "done" && done) {
    return (
      <SuccessPanel
        title={done.title}
        text={done.text}
        onReset={() => {
          setDone(null);
          setErrors({});
          setStatus("idle");
        }}
      />
    );
  }

  const errCount = Object.keys(errors).length;

  return (
    <form
      ref={ref}
      noValidate
      aria-label={form.name}
      encType={hasFiles ? "multipart/form-data" : undefined}
      onSubmit={onSubmit}
      className={cx("relative grid gap-5 rounded-[8px] border border-line-strong bg-surface p-6 sm:grid-cols-2 sm:p-8", className)}
    >
      {errCount > 0 && (
        <p role="alert" className="rounded-[6px] border border-[#ff9d8f]/30 bg-[#ff9d8f]/[0.06] px-4 py-3 text-[14px] text-[#ffc2b8] sm:col-span-2">
          {message}
        </p>
      )}
      <fieldset disabled={sending} className="contents">
        {form.fields.map((f) => (
          <FieldControl key={f.id || f.key} f={f} formKey={form.key} error={errors[f.key]} />
        ))}
      </fieldset>
      <Honeypot />
      <div className="flex flex-col gap-4 sm:col-span-2">
        {errCount === 0 && <FormStatusMessage status={status} message={message} fallback={fallback} email={email} />}
        <SubmitButton status={status} className="w-full sm:w-auto sm:self-start">
          {form.settings.submitLabel}
        </SubmitButton>
      </div>
    </form>
  );
}

function FieldControl({ f, formKey, error }: { f: FormField; formKey: string; error?: string }) {
  const id = domId(formKey, f.key);
  const hint = f.help || undefined;
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const aria = { "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, "aria-required": f.required || undefined } as const;
  const span = f.width === "half" ? "" : "sm:col-span-2";
  const v = f.validation ?? {};
  const common = { id, name: f.key, placeholder: f.placeholder ?? undefined, className: fieldCls, ...aria };

  if (f.type === "radio" || (f.type === "checkbox" && f.options.length)) {
    const multi = f.type === "checkbox";
    return (
      <fieldset className={span} aria-describedby={describedBy} aria-invalid={error ? true : undefined}>
        <legend className="mb-2 flex w-full items-baseline justify-between gap-3 text-[13px] font-medium text-fg-2">
          <span>{f.label}</span>
          {!f.required && <span className="text-[12px] font-normal text-muted">Optional</span>}
        </legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {f.options.map((o, i) => (
            <label key={o.value} className="flex cursor-pointer items-center gap-3 rounded-[6px] border border-line-strong px-4 py-3 text-[14.5px] text-fg-2 has-[:checked]:border-accent has-[:checked]:text-fg">
              <input
                type={multi ? "checkbox" : "radio"}
                name={f.key}
                value={o.value}
                id={i === 0 ? id : undefined}
                aria-invalid={error ? true : undefined}
                className="size-4 accent-[var(--color-accent)]"
              />
              {o.label}
            </label>
          ))}
        </div>
        {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-muted">{hint}</p>}
        {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] text-[#ff9d8f]">{error}</p>}
      </fieldset>
    );
  }

  if (f.type === "checkbox") {
    return (
      <div className={span}>
        <label htmlFor={id} className="flex cursor-pointer items-start gap-3 text-[14.5px] text-fg-2">
          <input type="checkbox" id={id} name={f.key} value="true" {...aria} className="mt-0.5 size-4 accent-[var(--color-accent)]" />
          <span>{f.label}</span>
        </label>
        {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-[12.5px] text-muted">{hint}</p>}
        {error && <p id={`${id}-error`} className="mt-1.5 text-[13px] text-[#ff9d8f]">{error}</p>}
      </div>
    );
  }

  let control;
  switch (f.type) {
    case "textarea":
      control = <textarea {...common} rows={5} maxLength={v.maxLength ?? undefined} className={cx(fieldCls, "resize-y")} />;
      break;
    case "select":
      control = (
        <select {...common} defaultValue="">
          <option value="" disabled={f.required}>{f.placeholder || "Choose…"}</option>
          {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
      break;
    case "file":
      control = (
        <input
          {...common}
          type="file"
          accept={v.accept ? ACCEPT[v.accept] : undefined}
          className={cx(fieldCls, "file:mr-4 file:rounded-[4px] file:border-0 file:bg-raised file:px-3 file:py-1.5 file:text-fg")}
        />
      );
      break;
    default:
      control = (
        <input
          {...common}
          type={f.type === "phone" ? "tel" : f.type === "email" ? "email" : f.type === "number" ? "number" : f.type === "date" ? "date" : v.pattern === "url" ? "url" : "text"}
          inputMode={f.type === "phone" ? "tel" : undefined}
          autoComplete={f.type === "email" ? "email" : f.type === "phone" ? "tel" : undefined}
          maxLength={v.maxLength ?? undefined}
          min={v.min ?? undefined}
          max={v.max ?? undefined}
        />
      );
  }
  return (
    <Field id={id} label={f.label} optional={!f.required} error={error} hint={hint} className={span}>
      {control}
    </Field>
  );
}
