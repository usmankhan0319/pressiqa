/**
 * Feature toggles (Admin → Configuration → Features) mapped onto the public site. Pure helpers with no
 * server imports, so pages, the site chrome, API routes and tests share one definition of "which
 * public paths and blocks belong to which toggle". All toggles default to on: with nothing stored the
 * public site is unchanged.
 */
import { site } from "./site";

const SITE_HOST = new URL(site.url).hostname.replace(/^www\./, "");

export type FeatureToggles = { newsletter: boolean; getFeatured: boolean; blog: boolean; testimonials: boolean; caseStudies: boolean };
export type FeatureKey = keyof FeatureToggles;

export const FEATURE_KEYS: FeatureKey[] = ["newsletter", "getFeatured", "blog", "testimonials", "caseStudies"];
export const DEFAULT_FEATURES: FeatureToggles = { newsletter: true, getFeatured: true, blog: true, testimonials: true, caseStudies: true };

/** Public route prefixes owned by each toggle (the route and everything below it). */
export const FEATURE_PATHS: Record<FeatureKey, readonly string[]> = {
  newsletter: [],
  getFeatured: ["/get-featured"],
  blog: ["/blog"],
  testimonials: ["/client-testimonials"],
  caseStudies: ["/case-studies"],
};

/** Page-builder block types that only make sense while their toggle is on. */
export const FEATURE_BLOCKS: Record<string, FeatureKey> = {
  testimonials: "testimonials",
  caseStudies: "caseStudies",
  blogShowcase: "blog",
};

/** Stored value (any shape) → complete toggles; anything that is not `false` stays on. */
export function normalizeFeatures(raw: unknown): FeatureToggles {
  const o = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return Object.fromEntries(FEATURE_KEYS.map((k) => [k, o[k] !== false])) as FeatureToggles;
}

/** Same-site path of an href ("/blog/x/?a=1#b" → "/blog/x/"); null for external, mailto:, tel:, etc. */
function sitePath(href: string): string | null {
  let h = href.trim();
  if (/^https?:\/\//i.test(h)) {
    try {
      const u = new URL(h);
      if (u.hostname.replace(/^www\./, "").toLowerCase() !== SITE_HOST) return null;
      h = u.pathname;
    } catch {
      return null;
    }
  }
  if (!h.startsWith("/") || h.startsWith("//")) return null;
  return h.split(/[?#]/)[0] || "/";
}

/** The toggle that owns a public path or href, or null. */
export function featureForPath(href: string | null | undefined): FeatureKey | null {
  if (!href) return null;
  const path = sitePath(href);
  if (!path) return null;
  const p = path.toLowerCase();
  for (const k of FEATURE_KEYS) {
    if (FEATURE_PATHS[k].some((prefix) => p === prefix || p.startsWith(`${prefix}/`))) return k;
  }
  return null;
}

/** False when the href points at a route whose toggle is off. */
export function isHrefEnabled(href: string | null | undefined, features: FeatureToggles): boolean {
  const k = featureForPath(href);
  return !k || features[k];
}

export function isBlockEnabled(type: string, features: FeatureToggles): boolean {
  const k = FEATURE_BLOCKS[type];
  return !k || features[k];
}

/** Drop nav items (and their subtrees) that link to a disabled feature; groups left empty are dropped too. */
export function filterNavByFeatures<T extends { href: string; children: T[] }>(items: T[], features: FeatureToggles): T[] {
  const out: T[] = [];
  for (const item of items) {
    if (!isHrefEnabled(item.href, features)) continue;
    const children = filterNavByFeatures(item.children, features);
    if (item.children.length && !children.length && !item.href) continue;
    out.push(children.length === item.children.length ? item : { ...item, children });
  }
  return out;
}
