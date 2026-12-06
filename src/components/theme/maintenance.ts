/**
 * Maintenance mode (settings key `config_maintenance`, saved by Admin → Configuration; the older key
 * `maintenance` is still read as a fallback: { enabled, title, message, retryAfterMinutes }).
 * Called from src/proxy.ts for public page requests, before any cached page is served, so it works
 * for ISR/static pages too: visitors get a self-contained 503 page with Retry-After; requests carrying
 * the Next Draft Mode cookie (admins arrive with it through the signed preview flow) see the site as usual. The flag is cached in memory for 15 s per instance.
 */
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";

type Maintenance = { enabled: boolean; title: string; message: string; retryAfterMinutes: number; brand: string };

const TTL_MS = 15_000;
const g = globalThis as unknown as { __pqMaintenance?: { at: number; value: Maintenance } };

async function readMaintenance(): Promise<Maintenance> {
  const hit = g.__pqMaintenance;
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  let value: Maintenance = { enabled: false, title: "", message: "", retryAfterMinutes: 30, brand: "Shehriqa" };
  try {
    const t = schema.websiteSettings;
    const rows = await db.select({ key: t.key, value: t.value }).from(t).where(inArray(t.key, ["config_maintenance", "maintenance", "brand"]));
    const v = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, Record<string, unknown> | undefined>;
    const m = v.config_maintenance ?? v.maintenance ?? {};
    const s = (x: unknown, d: string, max: number) => (typeof x === "string" && x.trim() ? x.trim().slice(0, max) : d);
    const mins = typeof m.retryAfterMinutes === "number" && Number.isFinite(m.retryAfterMinutes) ? Math.min(1440, Math.max(1, Math.round(m.retryAfterMinutes))) : 30;
    value = {
      enabled: m.enabled === true,
      title: s(m.title, "We'll be right back", 200),
      message: s(m.message, "The site is undergoing scheduled maintenance. Please check back shortly.", 2000),
      retryAfterMinutes: mins,
      brand: s(v.brand?.name, "Shehriqa", 80),
    };
  } catch {
    // Database unreachable or table missing: never lock visitors out because of it.
  }
  g.__pqMaintenance = { at: Date.now(), value };
  return value;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function page(m: Maintenance) {
  return `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(m.title)} | ${esc(m.brand)}</title>
<style>html,body{margin:0;height:100%;background:#070a12;color:#f2eee6;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}main{min-height:100%;display:grid;place-items:center;padding:2rem;box-sizing:border-box}div{max-width:36rem;text-align:center}p.b{font:400 28px/1 Georgia,ui-serif,serif;margin:0 0 3rem}p.b span{display:inline-block;width:6px;height:6px;border-radius:50%;background:#d4bc8a;margin-left:3px}h1{font:400 clamp(2.2rem,6vw,3.6rem)/1.05 Georgia,ui-serif,serif;margin:0;letter-spacing:-.02em}p.m{margin:1.5rem 0 0;color:#c9c6bf;font-size:17px;line-height:1.7;white-space:pre-line}@media (prefers-color-scheme:light){html,body{background:#f2eee6;color:#0b0f19}p.m{color:#3b4150}}</style>
</head><body><main><div><p class="b">${esc(m.brand)}<span></span></p><h1>${esc(m.title)}</h1><p class="m">${esc(m.message)}</p></div></main></body></html>`;
}

/** 503 response while maintenance is on (null otherwise, or when `bypass` is set: Draft Mode request). */
export async function maintenanceResponse(bypass: boolean): Promise<Response | null> {
  if (bypass) return null;
  const m = await readMaintenance();
  if (!m.enabled) return null;
  return new Response(page(m), {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": String(m.retryAfterMinutes * 60),
      "Cache-Control": "no-store, max-age=0",
      "X-Robots-Tag": "noindex",
    },
  });
}
