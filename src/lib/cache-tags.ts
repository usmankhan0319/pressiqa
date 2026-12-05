/**
 * Cache tags used by the public data layer (src/lib/content.ts wraps its queries in unstable_cache
 * with these tags). The backend owns every write: after a CMS mutation it calls this site's
 * POST /api/revalidate/ with the tags it touched (see src/app/api/revalidate/route.ts).
 * Values must match the backend's src/server/cache.ts (TAGS) and src/server/modules/cms/cache.ts (CMS_TAGS).
 */
export const TAGS = {
  settings: "settings",
  navigation: "navigation",
  pages: "pages",
  services: "services",
  publications: "publications",
  caseStudies: "case-studies",
  testimonials: "testimonials",
  blog: "blog",
  faqs: "faqs",
} as const;

export const CMS_TAGS = {
  theme: "theme",
  forms: "forms",
  chrome: "chrome",
  config: "config",
  blocks: "blocks",
  pages: "pages",
  settings: "settings",
  navigation: "navigation",
  media: "media",
} as const;
