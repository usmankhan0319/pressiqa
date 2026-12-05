import type { MetadataRoute } from "next";
import { getFeatureToggles, getSitemapEntries } from "@/lib/content";
import { isHrefEnabled } from "@/lib/features";
import { site } from "@/lib/site";

export const revalidate = 3600;

/** Published documents only (pages, services, publications, case studies, posts), lastModified = updatedAt. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [entries, features] = await Promise.all([getSitemapEntries(), getFeatureToggles()]);
  const seen = new Set<string>();
  const out: MetadataRoute.Sitemap = [];
  for (const e of entries) {
    // Sections switched off in Admin → Configuration → Features are left out (their routes 404).
    if (seen.has(e.path) || !isHrefEnabled(e.path, features)) continue;
    seen.add(e.path);
    out.push({ url: site.url + e.path, lastModified: new Date(e.updatedAt), priority: e.path === "/" ? 1 : undefined });
  }
  if (features.getFeatured && !seen.has("/get-featured/")) out.push({ url: `${site.url}/get-featured/` });
  return out;
}
