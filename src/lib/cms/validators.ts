/**
 * The zod building blocks the page-builder block schemas need (website copy of the backend's
 * src/server/modules/common/validators.ts, trimmed to what ./page-builder.ts uses). Keep in sync by hand.
 */
import { z } from "zod";
import { plainText } from "./sanitize";

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Required plain text (tags stripped). */
export const text = (max: number, min = 1) =>
  z
    .string()
    .max(max * 2, `Use at most ${max} characters.`)
    .transform((v) => plainText(v))
    .pipe(z.string().min(min, min === 1 ? "Required." : `Use at least ${min} characters.`).max(max, `Use at most ${max} characters.`));

/** Optional plain text: undefined stays undefined (not touched), "" / null become null. */
export const optText = (max: number) =>
  z
    .string()
    .max(max * 2, `Use at most ${max} characters.`)
    .nullable()
    .optional()
    .transform((v) => (v == null ? v : plainText(v) || null))
    .pipe(z.string().max(max, `Use at most ${max} characters.`).nullable().optional());

/** True when the value is an absolute http(s) URL or a site-relative path ("/..."), never javascript: etc. */
export function isSafeUrl(v: string): boolean {
  if (/[\s\\]/.test(v) || /[\u0000-\u001f]/.test(v)) return false;
  if (v.startsWith("/")) return !v.startsWith("//");
  if (!/^https?:\/\//i.test(v)) return false;
  try {
    const u = new URL(v);
    return (u.protocol === "http:" || u.protocol === "https:") && !!u.hostname;
  } catch {
    return false;
  }
}

export const url = z.string().trim().min(1, "Required.").max(2000).refine(isSafeUrl, "Use an http(s) URL or a path starting with “/”.");
export const optUrl = z
  .string()
  .trim()
  .max(2000)
  .nullable()
  .optional()
  .transform((v) => (v === "" ? null : v))
  .refine((v) => v == null || isSafeUrl(v), "Use an http(s) URL or a path starting with “/”.");

export const uuid = z.string().regex(UUID_RE, "Invalid id.");
