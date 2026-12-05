/**
 * Client-side lead source attribution (first touch per browser session), shared by every public form:
 * the form builder (BuilderForm) and the legacy contact / Get Featured forms. The shape matches the
 * backend's `attributionSchema` (src/server/modules/crm/schema.ts in pressiqa-backend): utm_*, referrer, landingPage, page,
 * each at most 300 characters. Browser-only; safe to import from client components.
 */

const ATTR_KEY = "pq_attribution";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const MAX = 300;

export type ClientAttribution = Partial<Record<(typeof UTM)[number] | "referrer" | "landingPage" | "page", string>>;

const clip = (s: string | null | undefined) => (s ? s.slice(0, MAX) : undefined);

/** Store the first-touch values (UTM params, referrer, landing path) once per session, then reuse them. */
function firstTouch(): Record<string, string | undefined> {
  try {
    const stored = sessionStorage.getItem(ATTR_KEY);
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, string | undefined>;
    }
    const first: Record<string, string | undefined> = {};
    const q = new URLSearchParams(location.search);
    for (const k of UTM) first[k] = clip(q.get(k));
    first.referrer = clip(document.referrer || undefined);
    first.landingPage = clip(location.pathname);
    sessionStorage.setItem(ATTR_KEY, JSON.stringify(first));
    return first;
  } catch {
    // Storage disabled: nothing to remember across pages.
    return {};
  }
}

/** Record first touch now (call on page load so the landing page is the real entry page). */
export function captureFirstTouch() {
  if (typeof window !== "undefined") firstTouch();
}

/** Attribution to send with a submission: first touch plus the page the form was submitted from. */
export function collectAttribution(page: string): ClientAttribution {
  const out: Record<string, string> = {};
  const first = typeof window !== "undefined" ? firstTouch() : {};
  for (const [k, v] of Object.entries({ ...first, page: clip(page) })) if (typeof v === "string" && v) out[k] = v.slice(0, MAX);
  return out as ClientAttribution;
}
