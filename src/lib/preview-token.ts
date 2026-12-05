/**
 * Draft-preview tokens (SPLIT_CONTRACT.md item 6). The backend signs them after checking the admin's
 * session and permission; the website only verifies them.
 *
 *   token = base64url(JSON {exp, path, uid}) + "." + base64url(HMAC-SHA256(PREVIEW_SECRET, payload))
 *
 * `payload` is the first (base64url) segment, as in a JWT. `exp` is a Unix time (seconds; a value in milliseconds is also understood).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type PreviewClaims = { exp: number; path: string; uid: string };
export type VerifyResult = { ok: true; claims: PreviewClaims } | { ok: false; reason: "config" | "malformed" | "signature" | "expired" | "path" };

/** Site-relative path: starts with "/", not "//", no whitespace, backslashes or control characters. */
export const isSafePath = (p: string) => p.length <= 2000 && /^\/(?!\/)[^\s\\\u0000-\u001f\u007f]*$/.test(p);

const b64url = (b: Buffer) => b.toString("base64url");

function sameBytes(a: Buffer, b: Buffer) {
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Signs a token (used by tests; the backend has its own signer with the same format). */
export function signPreviewToken(claims: PreviewClaims, secret: string): string {
  const payload = b64url(Buffer.from(JSON.stringify(claims)));
  return `${payload}.${b64url(createHmac("sha256", secret).update(payload).digest())}`;
}

export function verifyPreviewToken(token: string, redirect: string, secret: string | undefined, now = Date.now()): VerifyResult {
  if (!secret || secret.length < 32) return { ok: false, reason: "config" };
  if (token.length > 4096) return { ok: false, reason: "malformed" };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1] || !/^[A-Za-z0-9_-]+$/.test(parts[0] + parts[1])) return { ok: false, reason: "malformed" };
  const [payload, sig] = parts;
  // Compare the exact encoded signature: decoding first would ignore the spare bits of the last
  // base64url character, so a slightly altered signature could still match.
  const expected = Buffer.from(b64url(createHmac("sha256", secret).update(payload).digest()));
  if (!sameBytes(Buffer.from(sig), expected)) return { ok: false, reason: "signature" };
  const json = Buffer.from(payload, "base64url");

  let claims: unknown;
  try {
    claims = JSON.parse(json.toString("utf8"));
  } catch {
    return { ok: false, reason: "malformed" };
  }
  const c = claims as Partial<PreviewClaims> | null;
  if (!c || typeof c !== "object" || typeof c.exp !== "number" || !Number.isFinite(c.exp) || typeof c.path !== "string") {
    return { ok: false, reason: "malformed" };
  }
  const expMs = c.exp > 1e12 ? c.exp : c.exp * 1000;
  if (expMs <= now) return { ok: false, reason: "expired" };
  if (!isSafePath(c.path) || redirect !== c.path) return { ok: false, reason: "path" };
  return { ok: true, claims: { exp: c.exp, path: c.path, uid: String(c.uid ?? "") } };
}
