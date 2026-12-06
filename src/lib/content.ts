/**
 * Public read layer. Every function queries PostgreSQL through Drizzle and is wrapped in
 * `unstable_cache` with the tags from ./cache-tags.ts, so admin mutations (the backend calls this
 * site's POST /api/revalidate/ with the tags it touched) show up on the next request.
 * Read-only: the backend owns every write. `revalidate: 60` is a backstop.
 *
 * Rules applied to every query:
 *  - documents: status = 'published', publishedAt <= now(), deletedAt is null
 *  - testimonials: isApproved, not deleted
 *  - showcase publications: isVerified AND showInShowcase
 *  - settings: isPublic only
 *
 * Results are plain JSON (Dates become ISO strings) because unstable_cache serializes them.
 * Server-only: client components may `import type` from here, never import values.
 */
import { and, asc, desc, eq, getTableColumns, inArray, isNull, lte, sql, type AnyColumn } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { CMS_TAGS, TAGS } from "./cache-tags";
import { parseBlocksSafe, type Block } from "./cms/page-builder";
import { normalizeFeatures, type FeatureKey, type FeatureToggles } from "./features";
import { site } from "./site";

/** Backstop only: admin edits invalidate tags immediately; 60 s bounds how late scheduled content goes live. */
const REVALIDATE = 60;

/** Slugs are lowercase kebab-case; anything else (NUL bytes, unicode, huge input) never reaches Postgres. */
const validSlug = (slug: string) => slug.length <= 200 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
/** Paths: no control characters, bounded length. */
const validPath = (path: string) => path.length <= 300 && !/[\u0000-\u001f\u007f]/.test(path);

/* ───────────────────────── types used by the templates ───────────────────────── */

export type Stat = { value: string; label: string };
export type Item = {
  title: string;
  level: string;
  text: string[];
  image: string | null;
  href: string | null;
  stat: string | null;
};
export type Section = {
  heading: string;
  intro: string[];
  items: Item[];
  images: string[];
  cta: { label: string; href: string } | null;
  stats: Stat[];
  cls: string;
};
export type Faq = { q: string; a: string };
export type Kind = "page" | "services" | "industries" | "magazines" | "locations" | "case-studies" | "blog";

export type Page = {
  id: string;
  kind: Kind;
  path: string;
  slug: string;
  /** Visible H1 */
  title: string;
  /** <title> */
  seoTitle: string;
  description: string;
  ogImage: string | null;
  eyebrow: string | null;
  subtitle: string | null;
  image: string | null;
  heroStats: Stat[];
  sections: Section[];
  faqs: Faq[];
  updatedAt: string;
  publishedAt: string | null;
  bodyHtml?: string | null;
  /** Page-builder blocks (pages table only). Empty = legacy `sections` renderer. */
  blocks?: Block[];
};

export type ServicePage = Page & { name: string; summary: string | null; icon: string | null; cardImage: string | null };
export type PublicationPage = Page & { name: string; websiteUrl: string | null };
export type PubRef = { id?: string; name: string; href: string };
export type Review = {
  id?: string;
  quote: string;
  name: string;
  position: string;
  image: string | null;
  category: string;
  href: string | null;
};
export type Video = { id: string; video: string; name: string; position: string; poster: string | null; logo: string | null; category: string };
export type CasePage = Page & {
  clientName: string;
  clientRole: string | null;
  category: string;
  results: Stat[];
  publications: PubRef[];
  review: Review | null;
};
export type PostPage = Page & {
  html: string;
  excerpt: string;
  category: string;
  categorySlug: string | null;
  author: string;
  authorImage: string | null;
  date: string | null;
  dateLabel: string;
  readTime: string;
};

export type CardItem = { id?: string; href: string; title: string; text: string; image: string | null; name: string };
export type ServiceCard = CardItem & { id: string; slug: string; icon: string | null; summary: string };
export type CaseCard = {
  id: string;
  href: string;
  name: string;
  role: string;
  title: string;
  excerpt: string;
  category: string;
  image: string | null;
  portrait: string | null;
  stats: Stat[];
  publications: string[];
  featured: boolean;
};
export type PostCard = {
  id: string;
  categoryId: number | null;
  href: string;
  title: string;
  excerpt: string;
  category: string;
  image: string | null;
  author: string;
  authorImage: string | null;
  date: string | null;
  dateLabel: string;
  readTime: string;
};

export type NavNode = {
  id: string;
  label: string;
  href: string;
  description: string | null;
  groupLabel: string | null;
  isCta: boolean;
  children: NavNode[];
};

export type Team = { dept: string; name: string; role: string; email: string };
export type Office = { city: string; country: string; address: string };
export type ContactStep = { title: string; text: string };
/** Contact page copy used when Settings → Contact leaves a field unset (the admin shows the same defaults). */
export const CONTACT_PAGE_DEFAULTS = {
  steps: [
    { title: "Tell us your goal", text: "A few lines about you and what you want coverage to achieve." },
    { title: "Get a media plan", text: "We reply within one business day with outlets, angles, and next steps." },
    { title: "Approve and go live", text: "You review and approve every piece of content before it is published." },
  ] as ContactStep[],
  emailPrompt: "Prefer email?",
  teamEyebrow: "Our team",
  teamTitle: "Talk to the right person directly",
  officesEyebrow: "Offices",
  officesTitle: "An international PR network with global reach",
};
export type SiteSettings = {
  /** contact.bookingUrl: the primary "Talk to a PR expert" booking link (http(s) only), null when unset. */
  /** Only well-formed IDs survive, so a bad value in Settings can never inject markup into the page. */
  analytics: { ga4Id: string | null; clarityId: string | null };
  brand: { name: string; tagline: string; description: string; logoUrl: string | null };
  contact: {
    email: string;
    phone: string | null;
    bookingUrl: string | null;
    team: Team[];
    offices: Office[];
    steps: ContactStep[];
    emailPrompt: string;
    teamEyebrow: string;
    teamTitle: string;
    officesEyebrow: string;
    officesTitle: string;
  };
  social: { label: string; href: string }[];
  stats: Stat[];
  cta: { label: string; href: string; finalTitle: string | null; finalButton: string | null };
  footer: { text: string; copyright: string };
  seo: { defaultTitle: string; titleTemplate: string; defaultDescription: string; ogImage: string | null };
};

/* ───────────────────────── helpers ───────────────────────── */

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

/** http(s) URL or site-relative path; anything else (javascript:, data:, //host) becomes null. */
export function safeHref(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (/^\/(?!\/)/.test(s)) return s;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/** Fixes seed-data casing quirks for display only ("AmyUpchurch", "JOSH FELBER"). */
export function displayName(n: string) {
  let s = n.trim();
  if (!s.includes(" ")) s = s.replace(/([a-z])([A-Z])/g, "$1 $2");
  if (s === s.toUpperCase() && /[A-Z]{3}/.test(s)) {
    s = s.toLowerCase().replace(/(^|[\s.'-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
  }
  return s;
}

function stripTags(s: string) {
  return s.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/\s+/g, " ").trim();
}

function clip(s: string, n = 180) {
  return s.length > n ? s.slice(0, n - 3).replace(/\s+\S*$/, "") + "…" : s;
}

/**
 * Publish dates are stored as midnight Pakistan time (the editors' zone). Format them in that zone, not
 * the server's: Vercel runs in UTC, which showed every post one day early ("Nov 26" for Nov 27).
 */
const CONTENT_TIME_ZONE = "Asia/Karachi";

function formatDate(isoDate: string | null) {
  if (!isoDate) return "";
  return new Date(isoDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: CONTENT_TIME_ZONE });
}

function titleCase(s: string) {
  return s.replace(/\b\w/g, (m) => m.toUpperCase());
}

/** Short label for a collection page, e.g. "Forbes" for get-featured-in-forbes, "Austin" for a location. */
export function shortName(p: { kind: Kind; slug: string; title: string; name?: string }): string {
  if (p.name) return p.name;
  const slug = p.slug;
  if (p.kind === "industries") {
    return titleCase(slug.replace(/-public-relations/, "").replace(/-pr-agency$/, "").replace(/-pr$/, "").replace(/-/g, " "))
      .replace(/^Ai$/, "AI").replace(/^B2b$/, "B2B").replace(/^Fmcg$/, "FMCG").replace(/^Iot$/, "IoT").replace(/^Saas$/, "SaaS");
  }
  if (p.kind === "locations") {
    return titleCase(
      slug
        .replace(/^(pr-agency|pr-agencies|pr-firms-in|public-relation-agency)-/, "")
        .replace(/-(pr-firms?|pr-agency|public-relations-(firms|agency))$/, "")
        .replace(/-/g, " "),
    ).replace(/^Nyc$/, "NYC");
  }
  return p.title;
}

type DocRow = {
  id: string;
  slug: string;
  title: string;
  eyebrow: string | null;
  subtitle: string | null;
  heroImage: string | null;
  heroStats: Stat[];
  sections: Section[];
  seoTitle: string | null;
  seoDescription: string | null;
  ogImage: string | null;
  updatedAt: Date;
  publishedAt: Date | null;
};

function toPage(r: DocRow, kind: Kind, path: string, faqs: Faq[] = []): Page {
  return {
    id: r.id,
    kind,
    path,
    slug: r.slug,
    title: r.title,
    seoTitle: r.seoTitle || r.title,
    description: r.seoDescription || r.subtitle || "",
    ogImage: r.ogImage || r.heroImage,
    eyebrow: r.eyebrow,
    subtitle: r.subtitle,
    image: r.heroImage,
    heroStats: (r.heroStats ?? []).filter((s) => s && s.label && s.value),
    sections: r.sections ?? [],
    faqs,
    updatedAt: r.updatedAt.toISOString(),
    publishedAt: iso(r.publishedAt),
  };
}

/** Published-and-visible filter for any document table. */
function live(t: { status: AnyColumn; publishedAt: AnyColumn; deletedAt: AnyColumn }) {
  return and(inArray(t.status, ["published", "scheduled"]), lte(t.publishedAt, sql`now()`), isNull(t.deletedAt));
}

/* ───────────────────────── settings & navigation ───────────────────────── */

const textOr = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);

export const getSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const rows = await db
      .select({ key: schema.websiteSettings.key, value: schema.websiteSettings.value })
      .from(schema.websiteSettings)
      .where(eq(schema.websiteSettings.isPublic, true));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const v: Record<string, any> = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const brand = v.brand ?? {};
    const contact = v.contact ?? {};
    const cta = v.cta ?? {};
    const footer = v.footer ?? {};
    const seo = v.seo ?? {};
    const analytics = v.analytics ?? {};
    return {
      analytics: {
        ga4Id: typeof analytics.ga4Id === "string" && /^G-[A-Z0-9]{4,20}$/.test(analytics.ga4Id.trim()) ? analytics.ga4Id.trim() : null,
        clarityId: typeof analytics.clarityId === "string" && /^[a-z0-9]{6,20}$/i.test(analytics.clarityId.trim()) ? analytics.clarityId.trim() : null,
      },
      brand: {
        name: brand.name || site.name,
        tagline: brand.tagline || site.tagline,
        description: brand.description || site.description,
        logoUrl: brand.logoUrl || null,
      },
      contact: {
        email: contact.email || site.email,
        phone: contact.phone || null,
        bookingUrl: safeHref(contact.bookingUrl),
        team: Array.isArray(contact.team) ? contact.team : [],
        offices: Array.isArray(contact.offices) ? contact.offices : [],
        // Unset (never saved) → default steps; an empty list saved in the admin hides them.
        steps: Array.isArray(contact.steps)
          ? contact.steps.filter((x: Partial<ContactStep>) => typeof x?.title === "string" && x.title && typeof x.text === "string")
          : CONTACT_PAGE_DEFAULTS.steps,
        emailPrompt: textOr(contact.emailPrompt, CONTACT_PAGE_DEFAULTS.emailPrompt),
        teamEyebrow: textOr(contact.teamEyebrow, CONTACT_PAGE_DEFAULTS.teamEyebrow),
        teamTitle: textOr(contact.teamTitle, CONTACT_PAGE_DEFAULTS.teamTitle),
        officesEyebrow: textOr(contact.officesEyebrow, CONTACT_PAGE_DEFAULTS.officesEyebrow),
        officesTitle: textOr(contact.officesTitle, CONTACT_PAGE_DEFAULTS.officesTitle),
      },
      social: Array.isArray(v.social) ? v.social.filter((s: { href?: string }) => s?.href) : [],
      stats: Array.isArray(v.stats) ? v.stats.filter((s: Stat) => s?.value && s?.label) : [],
      cta: {
        label: cta.label || "Get Featured",
        href: cta.href || "/get-featured/",
        finalTitle: cta.finalTitle || null,
        finalButton: cta.finalButton || null,
      },
      footer: { text: footer.text || brand.description || site.description, copyright: footer.copyright || `${site.name}. All rights reserved.` },
      seo: {
        defaultTitle: seo.defaultTitle || "Leading PR Agency for Founders & Top Brands | Pressiqa",
        titleTemplate: seo.titleTemplate || "%s | Pressiqa",
        defaultDescription: seo.defaultDescription || site.description,
        ogImage: seo.ogImage || null,
      },
    };
  },
  ["public:settings"],
  { tags: [TAGS.settings], revalidate: REVALIDATE },
);

export const getNavigation = unstable_cache(
  async (menu: "header" | "footer"): Promise<NavNode[]> => {
    const t = schema.navigationItems;
    const rows = await db
      .select()
      .from(t)
      .where(and(eq(t.menu, menu), eq(t.isVisible, true)))
      .orderBy(asc(t.sortOrder));
    const nodes = new Map<string, NavNode & { parentId: string | null }>();
    for (const r of rows) {
      nodes.set(r.id, {
        id: r.id,
        label: r.label,
        href: r.href,
        description: r.description,
        groupLabel: r.groupLabel,
        isCta: r.isCta,
        parentId: r.parentId,
        children: [],
      });
    }
    const roots: NavNode[] = [];
    for (const n of nodes.values()) {
      if (n.parentId && nodes.has(n.parentId)) nodes.get(n.parentId)!.children.push(n);
      else if (!n.parentId) roots.push(n);
    }
    const strip = (n: NavNode & { parentId?: string | null }): NavNode => ({
      id: n.id,
      label: n.label,
      href: n.href,
      description: n.description,
      groupLabel: n.groupLabel,
      isCta: n.isCta,
      children: n.children.map(strip),
    });
    return roots.map(strip);
  },
  ["public:navigation"],
  { tags: [TAGS.navigation], revalidate: REVALIDATE },
);

/* ───────────────────────── FAQs ───────────────────────── */

export const getFaqs = unstable_cache(
  async (ownerType: string, ownerId: string | null): Promise<Faq[]> => {
    const t = schema.faqs;
    const rows = await db
      .select({ q: t.question, a: t.answer })
      .from(t)
      .where(and(eq(t.ownerType, ownerType), ownerId ? eq(t.ownerId, ownerId) : isNull(t.ownerId), eq(t.isVisible, true)))
      .orderBy(asc(t.sortOrder));
    return rows;
  },
  ["public:faqs"],
  { tags: [TAGS.faqs], revalidate: REVALIDATE },
);

/* ───────────────────────── pages (static pages, industries, locations) ───────────────────────── */

const kindOfPage = (k: "page" | "industry" | "location"): Kind => (k === "industry" ? "industries" : k === "location" ? "locations" : "page");

/** Every pages column except `blocks`, which is read separately so a database without the blocks
 * migration still renders every page (legacy `sections`). */
function pageColumns() {
  const { blocks: _blocks, ...cols } = getTableColumns(schema.pages);
  void _blocks;
  return cols;
}

async function readBlocks(pageId: string): Promise<Block[]> {
  return safely(async () => {
    const t = schema.pages;
    const [r] = await db.select({ blocks: t.blocks }).from(t).where(eq(t.id, pageId)).limit(1);
    return parseBlocksSafe(r?.blocks);
  }, [] as Block[]);
}

export const getPageByPath = unstable_cache(
  async (path: string): Promise<Page | null> => {
    if (!validPath(path)) return null;
    const t = schema.pages;
    const [r] = await db.select(pageColumns()).from(t).where(and(eq(t.path, path), live(t))).limit(1);
    if (!r) return null;
    const [faqs, blocks] = await Promise.all([path === "/" ? getFaqs("global", null) : getFaqs("page", r.id), readBlocks(r.id)]);
    return { ...toPage(r, kindOfPage(r.kind), r.path, faqs), bodyHtml: r.bodyHtml, blocks };
  },
  ["public:page-by-path"],
  { tags: [TAGS.pages, TAGS.faqs], revalidate: REVALIDATE },
);

/** Published page row for a static route, or a 404 when it is missing or unpublished. */
export async function requirePage(path: string): Promise<Page> {
  const p = await getPageByPath(path);
  if (!p) notFound();
  return p;
}

export const listPages = unstable_cache(
  async (kind: "industry" | "location"): Promise<CardItem[]> => {
    const t = schema.pages;
    const rows = await db
      .select({ slug: t.slug, path: t.path, title: t.title, subtitle: t.subtitle, heroImage: t.heroImage })
      .from(t)
      .where(and(eq(t.kind, kind), live(t)))
      .orderBy(asc(t.sortOrder), asc(t.title));
    const k = kindOfPage(kind);
    return rows.map((r) => ({
      href: r.path,
      title: r.title,
      text: r.subtitle ?? "",
      image: r.heroImage,
      name: shortName({ kind: k, slug: r.slug, title: r.title }),
    }));
  },
  ["public:list-pages"],
  { tags: [TAGS.pages], revalidate: REVALIDATE },
);

export async function getCollectionPage(kind: "industry" | "location", slug: string) {
  if (!validSlug(slug)) return null;
  return getPageByPath(`/${kind === "industry" ? "industries" : "locations"}/${slug}/`);
}

export async function collectionSlugs(kind: "industry" | "location") {
  return (await listPages(kind)).map((p) => ({ slug: p.href.split("/").filter(Boolean).pop()! }));
}

/* ───────────────────────── services ───────────────────────── */

export const listServices = unstable_cache(
  async (): Promise<ServiceCard[]> => {
    const t = schema.services;
    const rows = await db.select().from(t).where(live(t)).orderBy(asc(t.sortOrder), asc(t.name));
    return rows.map((r) => ({
      id: r.id,
      href: `/services/${r.slug}/`,
      slug: r.slug,
      name: r.name,
      title: r.title,
      text: r.summary || r.subtitle || "",
      summary: r.summary || r.subtitle || "",
      image: r.cardImage || r.heroImage,
      icon: r.icon,
    }));
  },
  ["public:services"],
  { tags: [TAGS.services], revalidate: REVALIDATE },
);

export const getService = unstable_cache(
  async (slug: string): Promise<ServicePage | null> => {
    if (!validSlug(slug)) return null;
    const t = schema.services;
    const [r] = await db.select().from(t).where(and(eq(t.slug, slug), live(t))).limit(1);
    if (!r) return null;
    const faqs = await getFaqs("service", r.id);
    return { ...toPage(r, "services", `/services/${r.slug}/`, faqs), name: r.name, summary: r.summary, icon: r.icon, cardImage: r.cardImage };
  },
  ["public:service"],
  { tags: [TAGS.services, TAGS.faqs], revalidate: REVALIDATE },
);

/* ───────────────────────── publications ───────────────────────── */

export const listPublications = unstable_cache(
  async (): Promise<CardItem[]> => {
    const t = schema.publications;
    const rows = await db
      .select({ id: t.id, slug: t.slug, name: t.name, title: t.title, subtitle: t.subtitle, description: t.description, heroImage: t.heroImage })
      .from(t)
      .where(live(t))
      .orderBy(asc(t.name));
    return rows.map((r) => ({
      id: r.id,
      href: `/magazines/${r.slug}/`,
      title: r.title,
      name: r.name,
      text: r.description || r.subtitle || "",
      image: r.heroImage,
    }));
  },
  ["public:publications"],
  { tags: [TAGS.publications], revalidate: REVALIDATE },
);

/** Only verified outlets that the admin marked for the "featured in" showcase. */
export const getShowcasePublications = unstable_cache(
  async (): Promise<PubRef[]> => {
    const t = schema.publications;
    const rows = await db
      .select({ id: t.id, slug: t.slug, name: t.name })
      .from(t)
      .where(and(live(t), eq(t.isVerified, true), eq(t.showInShowcase, true)))
      .orderBy(asc(t.sortOrder), asc(t.name));
    return rows.map((r) => ({ id: r.id, name: r.name, href: `/magazines/${r.slug}/` }));
  },
  ["public:showcase"],
  { tags: [TAGS.publications], revalidate: REVALIDATE },
);

export const getPublication = unstable_cache(
  async (slug: string): Promise<PublicationPage | null> => {
    if (!validSlug(slug)) return null;
    const t = schema.publications;
    const [r] = await db.select().from(t).where(and(eq(t.slug, slug), live(t))).limit(1);
    if (!r) return null;
    const faqs = await getFaqs("publication", r.id);
    return { ...toPage(r, "magazines", `/magazines/${r.slug}/`, faqs), name: r.name, websiteUrl: r.websiteUrl };
  },
  ["public:publication"],
  { tags: [TAGS.publications, TAGS.faqs], revalidate: REVALIDATE },
);

/* ───────────────────────── case studies ───────────────────────── */

async function casePublications(ids: string[]) {
  if (!ids.length) return new Map<string, PubRef[]>();
  const p = schema.publications;
  const cp = schema.caseStudyPublications;
  const rows = await db
    .select({ caseStudyId: cp.caseStudyId, name: p.name, slug: p.slug })
    .from(cp)
    .innerJoin(p, eq(p.id, cp.publicationId))
    .where(and(inArray(cp.caseStudyId, ids), live(p)))
    .orderBy(asc(p.name));
  const map = new Map<string, PubRef[]>();
  for (const r of rows) {
    const list = map.get(r.caseStudyId) ?? [];
    list.push({ name: r.name, href: `/magazines/${r.slug}/` });
    map.set(r.caseStudyId, list);
  }
  return map;
}

async function caseReviews(ids: string[]) {
  if (!ids.length) return new Map<string, typeof schema.testimonials.$inferSelect>();
  const t = schema.testimonials;
  const rows = await db
    .select()
    .from(t)
    .where(and(inArray(t.caseStudyId, ids), eq(t.isApproved, true), isNull(t.deletedAt)))
    .orderBy(asc(t.sortOrder));
  const map = new Map<string, typeof schema.testimonials.$inferSelect>();
  for (const r of rows) if (r.caseStudyId && !map.has(r.caseStudyId)) map.set(r.caseStudyId, r);
  return map;
}

export const listCaseStudies = unstable_cache(
  async (): Promise<CaseCard[]> => {
    const t = schema.caseStudies;
    const rows = await db.select().from(t).where(live(t)).orderBy(asc(t.sortOrder), desc(t.publishedAt));
    const ids = rows.map((r) => r.id);
    const [pubs, reviews] = await Promise.all([casePublications(ids), caseReviews(ids)]);
    return rows.map((r) => ({
      id: r.id,
      href: `/case-studies/${r.slug}/`,
      name: displayName(r.clientName),
      role: (r.clientRole ?? "").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 2).join(" · "),
      title: r.title,
      excerpt: r.subtitle || r.seoDescription || "",
      category: r.category || "Success Story",
      image: r.heroImage,
      portrait: reviews.get(r.id)?.avatarUrl || r.heroImage,
      stats: (r.results ?? []).filter((s) => s?.value && s?.label),
      publications: (pubs.get(r.id) ?? []).map((p) => p.name),
      featured: r.isFeatured,
    }));
  },
  ["public:case-studies"],
  { tags: [TAGS.caseStudies, TAGS.publications, TAGS.testimonials], revalidate: REVALIDATE },
);

export const getCaseStudy = unstable_cache(
  async (slug: string): Promise<CasePage | null> => {
    if (!validSlug(slug)) return null;
    const t = schema.caseStudies;
    const [r] = await db.select().from(t).where(and(eq(t.slug, slug), live(t))).limit(1);
    if (!r) return null;
    const [faqs, pubs, reviews] = await Promise.all([getFaqs("case_study", r.id), casePublications([r.id]), caseReviews([r.id])]);
    const rev = reviews.get(r.id);
    return {
      ...toPage(r, "case-studies", `/case-studies/${r.slug}/`, faqs),
      clientName: displayName(r.clientName),
      clientRole: r.clientRole,
      category: r.category || "Success Story",
      results: (r.results ?? []).filter((s) => s?.value && s?.label),
      publications: pubs.get(r.id) ?? [],
      review: rev?.quote
        ? {
            quote: rev.quote,
            name: displayName(rev.authorName),
            position: rev.authorTitle ?? "",
            image: rev.avatarUrl,
            category: rev.category ?? "",
            href: null,
          }
        : null,
    };
  },
  ["public:case-study"],
  { tags: [TAGS.caseStudies, TAGS.publications, TAGS.testimonials, TAGS.faqs], revalidate: REVALIDATE },
);

/* ───────────────────────── testimonials ───────────────────────── */

export const getTestimonials = unstable_cache(
  async (): Promise<{ videos: Video[]; quotes: Review[] }> => {
    const t = schema.testimonials;
    const c = schema.caseStudies;
    const rows = await db
      .select({ r: t, caseSlug: c.slug, caseStatus: c.status, caseDeleted: c.deletedAt, casePublished: c.publishedAt })
      .from(t)
      .leftJoin(c, eq(c.id, t.caseStudyId))
      .where(and(eq(t.isApproved, true), isNull(t.deletedAt)))
      .orderBy(asc(t.sortOrder));
    const now = Date.now();
    const videos: Video[] = [];
    const quotes: Review[] = [];
    for (const { r, caseSlug, caseStatus, caseDeleted, casePublished } of rows) {
      const caseLive = caseSlug && (caseStatus === "published" || caseStatus === "scheduled") && !caseDeleted && casePublished && casePublished.getTime() <= now;
      if (r.videoUrl) {
        videos.push({ id: r.id, video: r.videoUrl, name: displayName(r.authorName), position: r.authorTitle ?? "", poster: r.posterUrl, logo: r.logoUrl, category: r.category ?? "" });
      } else if (r.quote) {
        quotes.push({
          id: r.id,
          quote: r.quote.trim().replace(/^["“]|["”]$/g, ""),
          name: displayName(r.authorName),
          position: (r.authorTitle ?? "").split("|").map((s) => s.trim()).filter(Boolean).join(" · "),
          image: r.avatarUrl,
          category: r.category ?? "",
          href: caseLive ? `/case-studies/${caseSlug}/` : null,
        });
      }
    }
    return { videos, quotes };
  },
  ["public:testimonials"],
  { tags: [TAGS.testimonials, TAGS.caseStudies], revalidate: REVALIDATE },
);

/* ───────────────────────── blog ───────────────────────── */

function readTime(minutes: number | null, html: string) {
  const n = minutes ?? Math.max(1, Math.round(stripTags(html).split(" ").length / 230));
  return `${n} min read`;
}

export const listPosts = unstable_cache(
  async (): Promise<PostCard[]> => {
    const t = schema.blogPosts;
    const c = schema.blogCategories;
    const rows = await db
      .select({
        id: t.id,
        categoryId: t.categoryId,
        slug: t.slug,
        title: t.title,
        excerpt: t.excerpt,
        subtitle: t.subtitle,
        html: sql<string>`left(${t.contentHtml}, 2000)`,
        heroImage: t.heroImage,
        author: t.authorName,
        authorImage: t.authorImage,
        readMinutes: t.readMinutes,
        publishedAt: t.publishedAt,
        category: c.name,
      })
      .from(t)
      .leftJoin(c, eq(c.id, t.categoryId))
      .where(live(t))
      .orderBy(desc(t.publishedAt));
    return rows.map((r) => {
      const date = iso(r.publishedAt);
      const firstP = r.html.match(/<p[^>]*>(.*?)<\/p>/s)?.[1];
      return {
        id: r.id,
        categoryId: r.categoryId,
        href: `/blog/${r.slug}/`,
        title: r.title,
        excerpt: clip(r.excerpt || r.subtitle || (firstP ? stripTags(firstP) : "")),
        category: r.category ?? "",
        image: r.heroImage,
        author: r.author ?? "Pressiqa",
        authorImage: r.authorImage,
        date,
        dateLabel: formatDate(date),
        readTime: readTime(r.readMinutes, ""),
      };
    });
  },
  ["public:posts"],
  { tags: [TAGS.blog], revalidate: REVALIDATE },
);

export const getPost = unstable_cache(
  async (slug: string): Promise<PostPage | null> => {
    if (!validSlug(slug)) return null;
    const t = schema.blogPosts;
    const c = schema.blogCategories;
    const [row] = await db
      .select({ p: t, category: c.name, categorySlug: c.slug })
      .from(t)
      .leftJoin(c, eq(c.id, t.categoryId))
      .where(and(eq(t.slug, slug), live(t)))
      .limit(1);
    if (!row) return null;
    const r = row.p;
    const faqs = await getFaqs("blog_post", r.id);
    const date = iso(r.publishedAt);
    const firstP = r.contentHtml.match(/<p[^>]*>(.*?)<\/p>/s)?.[1];
    return {
      ...toPage(r, "blog", `/blog/${r.slug}/`, faqs),
      html: r.contentHtml,
      excerpt: clip(r.excerpt || r.subtitle || (firstP ? stripTags(firstP) : "")),
      category: row.category ?? "",
      categorySlug: row.categorySlug,
      author: r.authorName ?? "Pressiqa",
      authorImage: r.authorImage,
      date,
      dateLabel: formatDate(date),
      readTime: readTime(r.readMinutes, r.contentHtml),
    };
  },
  ["public:post"],
  { tags: [TAGS.blog, TAGS.faqs], revalidate: REVALIDATE },
);

/* ───────────────────────── slugs & sitemap ───────────────────────── */

export async function slugsFor(c: "services" | "magazines" | "case-studies" | "blog") {
  const list =
    c === "services" ? await listServices() : c === "magazines" ? await listPublications() : c === "case-studies" ? await listCaseStudies() : await listPosts();
  return list.map((x) => ({ slug: x.href.split("/").filter(Boolean).pop()! }));
}

export const getSitemapEntries = unstable_cache(
  async (): Promise<{ path: string; updatedAt: string }[]> => {
    const p = schema.pages;
    const s = schema.services;
    const pub = schema.publications;
    const cs = schema.caseStudies;
    const b = schema.blogPosts;
    const [pages, services, pubs, cases, posts] = await Promise.all([
      db.select({ path: p.path, u: p.updatedAt }).from(p).where(live(p)),
      db.select({ slug: s.slug, u: s.updatedAt }).from(s).where(live(s)),
      db.select({ slug: pub.slug, u: pub.updatedAt }).from(pub).where(live(pub)),
      db.select({ slug: cs.slug, u: cs.updatedAt }).from(cs).where(live(cs)),
      db.select({ slug: b.slug, u: b.updatedAt }).from(b).where(live(b)),
    ]);
    return [
      ...pages.map((r) => ({ path: r.path, updatedAt: r.u.toISOString() })),
      ...services.map((r) => ({ path: `/services/${r.slug}/`, updatedAt: r.u.toISOString() })),
      ...pubs.map((r) => ({ path: `/magazines/${r.slug}/`, updatedAt: r.u.toISOString() })),
      ...cases.map((r) => ({ path: `/case-studies/${r.slug}/`, updatedAt: r.u.toISOString() })),
      ...posts.map((r) => ({ path: `/blog/${r.slug}/`, updatedAt: r.u.toISOString() })),
    ];
  },
  ["public:sitemap"],
  { tags: [TAGS.pages, TAGS.services, TAGS.publications, TAGS.caseStudies, TAGS.blog], revalidate: REVALIDATE },
);

/* ───────────────────────── CMS platform: FAQs by id, forms, theme, chrome, config ───────────────────────── */
/*
 * These read the CMS tables directly (theme_presets, forms, content_revisions, website_settings keys
 * site_header / site_footer / animation / maintenance / features) and normalize every value, so a
 * missing table (migration not yet applied) or a malformed row degrades to the defaults instead of
 * breaking the public site.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;
const obj = (v: unknown): Loose => (v && typeof v === "object" && !Array.isArray(v) ? (v as Loose) : {});
const str = (v: unknown, max = 300): string | null => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const int = (v: unknown, min: number, max: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v))) : d);
const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : d);

async function safely<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error("[content] CMS read failed, using defaults:", (e as Error)?.message);
    return fallback;
  }
}

export const getFaqsByIds = unstable_cache(
  async (ids: string[]): Promise<Faq[]> => {
    if (!ids.length) return [];
    const t = schema.faqs;
    const rows = await db
      .select({ id: t.id, q: t.question, a: t.answer })
      .from(t)
      .where(and(inArray(t.id, ids), eq(t.isVisible, true)));
    // Keep the order the editor picked.
    const byId = new Map(rows.map((r) => [r.id, { q: r.q, a: r.a }]));
    return ids.map((id) => byId.get(id)).filter((f): f is Faq => !!f);
  },
  ["public:faqs-by-id"],
  { tags: [TAGS.faqs], revalidate: REVALIDATE },
);

/* forms */

export type FormFieldType = "text" | "email" | "phone" | "textarea" | "number" | "select" | "radio" | "checkbox" | "date" | "file";
export type PublicFormField = {
  id: string;
  key: string;
  type: FormFieldType;
  label: string;
  placeholder: string | null;
  help: string | null;
  required: boolean;
  width: "full" | "half";
  options: { label: string; value: string }[];
  validation: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    pattern?: "url" | "phone" | "postal";
    accept?: "images" | "documents" | "pdf";
    maxSizeMb?: number;
  };
};
export type PublicForm = {
  id: string;
  key: string;
  name: string;
  purpose: "contact" | "featured" | "custom";
  fields: PublicFormField[];
  settings: { successTitle: string; successMessage: string; submitLabel: string };
};

const FIELD_TYPES: FormFieldType[] = ["text", "email", "phone", "textarea", "number", "select", "radio", "checkbox", "date", "file"];

function toField(v: unknown): PublicFormField | null {
  const f = obj(v);
  const key = typeof f.key === "string" && /^[a-z][a-z0-9_]{0,59}$/.test(f.key) ? f.key : null;
  const label = str(f.label, 200);
  if (!key || !label) return null;
  const val = obj(f.validation);
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : undefined);
  return {
    id: str(f.id, 60) ?? key,
    key,
    type: pick(f.type, FIELD_TYPES, "text"),
    label,
    placeholder: str(f.placeholder, 200),
    help: str(f.help, 300),
    required: bool(f.required, false) || key === "email",
    width: pick(f.width, ["full", "half"] as const, "full"),
    options: (Array.isArray(f.options) ? f.options : [])
      .map((o) => ({ label: str(obj(o).label, 200) ?? "", value: str(obj(o).value, 200) ?? "" }))
      .filter((o) => o.label && o.value),
    validation: {
      minLength: n(val.minLength),
      maxLength: n(val.maxLength),
      min: n(val.min),
      max: n(val.max),
      pattern: val.pattern ? pick(val.pattern, ["url", "phone", "postal"] as const, "url") : undefined,
      accept: val.accept ? pick(val.accept, ["images", "documents", "pdf"] as const, "images") : undefined,
      maxSizeMb: n(val.maxSizeMb) !== undefined ? Math.min(10, Math.max(1, val.maxSizeMb)) : undefined,
    },
  };
}

/** A published builder form by id, or (id null) the published contact-purpose form. Never drafts. */
export const getPublicForm = unstable_cache(
  async (id: string | null): Promise<PublicForm | null> =>
    safely(async () => {
      const t = schema.forms;
      const [r] = await db
        .select()
        .from(t)
        .where(and(id ? eq(t.id, id) : eq(t.purpose, "contact"), eq(t.status, "published"), isNull(t.deletedAt)))
        .limit(1);
      if (!r) return null;
      const st = obj(r.settings);
      const fields = (Array.isArray(r.fields) ? r.fields : []).map(toField).filter((f): f is PublicFormField => !!f);
      if (!fields.length) return null;
      return {
        id: r.id,
        key: r.key,
        name: r.name,
        purpose: r.purpose as PublicForm["purpose"],
        fields,
        settings: {
          successTitle: str(st.successTitle, 200) ?? "Thank you.",
          successMessage: str(st.successMessage, 1000) ?? "We have your message and will reply within one business day.",
          submitLabel: str(st.submitLabel, 60) ?? "Send",
        },
      };
    }, null),
  ["public:form"],
  { tags: [CMS_TAGS.forms], revalidate: REVALIDATE },
);

/* theme */

export type ThemeRow = { id: string | null; mode: "dark" | "light"; tokens: Loose | null };

const getLiveTheme = unstable_cache(
  async (): Promise<ThemeRow> =>
    safely(async () => {
      const t = schema.themePresets;
      const [r] = await db
        .select({ id: t.id, mode: t.mode, tokens: t.tokens })
        .from(t)
        .where(and(eq(t.isActive, true), isNull(t.deletedAt)))
        .limit(1);
      if (!r) return { id: null, mode: "dark", tokens: null };
      return { id: r.id, mode: r.mode === "light" ? "light" : "dark", tokens: obj(r.tokens) };
    }, { id: null, mode: "dark", tokens: null } as ThemeRow),
  ["public:theme"],
  { tags: [CMS_TAGS.theme], revalidate: REVALIDATE },
);

/* header / footer / animation / maintenance / features (website_settings rows) */

export type HeaderSettings = {
  logoUrl: string | null;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  showWordmark: boolean;
  background: "transparent" | "solid" | "blur";
  height: number;
  sticky: "always" | "on-scroll-up" | "never";
  ctaLabel: string | null;
  ctaHref: string | null;
  showCta: boolean;
  mobileMenu: "fullscreen" | "drawer";
};
export type FooterSettings = {
  logoUrl: string | null;
  description: string | null;
  columns: number;
  show: { newsletter: boolean; offices: boolean; contacts: boolean; social: boolean; legal: boolean; wordmark: boolean };
  background: "night" | "surface" | "ivory";
  copyright: string | null;
  legalLinks: { label: string; href: string }[];
};
export type MaintenanceConfig = { enabled: boolean; title: string; message: string; retryAfterMinutes: number };
export type { FeatureToggles };
export type Appearance = { header: HeaderSettings; footer: FooterSettings; animation: Loose };

export function normalizeHeader(v: unknown): HeaderSettings {
  const h = obj(v);
  return {
    logoUrl: safeHref(h.logoUrl),
    logoAlt: str(h.logoAlt, 200) ?? "",
    logoWidth: int(h.logoWidth, 40, 400, 120),
    logoHeight: int(h.logoHeight, 16, 200, 32),
    showWordmark: bool(h.showWordmark, true),
    background: pick(h.background, ["transparent", "solid", "blur"] as const, "blur"),
    height: int(h.height, 56, 96, 72),
    sticky: pick(h.sticky, ["always", "on-scroll-up", "never"] as const, "always"),
    ctaLabel: str(h.ctaLabel, 80),
    ctaHref: safeHref(h.ctaHref),
    showCta: bool(h.showCta, true),
    mobileMenu: pick(h.mobileMenu, ["fullscreen", "drawer"] as const, "fullscreen"),
  };
}

export function normalizeFooter(v: unknown): FooterSettings {
  const f = obj(v);
  const show = obj(f.show);
  return {
    logoUrl: safeHref(f.logoUrl),
    description: str(f.description, 1000),
    columns: int(f.columns, 2, 5, 4),
    show: {
      newsletter: bool(show.newsletter, true),
      offices: bool(show.offices, true),
      contacts: bool(show.contacts, true),
      social: bool(show.social, true),
      legal: bool(show.legal, true),
      wordmark: bool(show.wordmark, true),
    },
    background: pick(f.background, ["night", "surface", "ivory"] as const, "night"),
    copyright: str(f.copyright, 300),
    legalLinks: (Array.isArray(f.legalLinks) ? f.legalLinks : [])
      .slice(0, 10)
      .map((l) => ({ label: str(obj(l).label, 80) ?? "", href: safeHref(obj(l).href) ?? "" }))
      .filter((l) => l.label && l.href),
  };
}

/** `config_features` is what Admin → Configuration writes; `features` is the older key, read as a fallback. */
const CMS_KEYS = ["site_header", "site_footer", "animation", "maintenance", "features", "config_features"] as const;

const getCmsSettings = unstable_cache(
  async (): Promise<Record<string, unknown>> =>
    safely(async () => {
      const t = schema.websiteSettings;
      const rows = await db.select({ key: t.key, value: t.value }).from(t).where(inArray(t.key, [...CMS_KEYS]));
      return Object.fromEntries(rows.map((r) => [r.key, r.value]));
    }, {}),
  ["public:cms-settings"],
  { tags: [CMS_TAGS.chrome, CMS_TAGS.config, TAGS.settings], revalidate: REVALIDATE },
);

export async function getMaintenanceConfig(): Promise<MaintenanceConfig> {
  const m = obj((await getCmsSettings()).maintenance);
  return {
    enabled: bool(m.enabled, false),
    title: str(m.title, 200) ?? "We'll be right back",
    message: str(m.message, 2000) ?? "The site is undergoing scheduled maintenance. Please check back shortly.",
    retryAfterMinutes: int(m.retryAfterMinutes, 1, 1440, 30),
  };
}

/**
 * Feature toggles for the public site (cached with the config/settings tags, so a save in
 * Admin → Configuration shows on the next request). Missing or malformed values mean "on".
 */
export async function getFeatureToggles(): Promise<FeatureToggles> {
  const s = await getCmsSettings();
  return normalizeFeatures(s.config_features ?? s.features);
}

/** Public routes owned by a feature toggle call this first: a disabled feature renders the 404 page. */
export async function requireFeature(key: FeatureKey): Promise<void> {
  if (!(await getFeatureToggles())[key]) notFound();
}

/* ───────────────────────── preview (Draft Mode) ───────────────────────── */

/**
 * True when this request is a draft preview. Draft Mode is only ever enabled by GET /api/preview/,
 * which requires a short-lived token the backend signs (with PREVIEW_SECRET) after checking the
 * admin's session and permission for the previewed module, so the Draft Mode cookie itself is the
 * proof. draftMode() returns false during static generation without making the route dynamic, so
 * this costs nothing for anonymous visitors; Next renders Draft Mode requests dynamically and never
 * caches them for others. Memoized per request.
 */
const previewEnabled = cache(async () => (await draftMode()).isEnabled);

export async function isPreview(): Promise<boolean> {
  return previewEnabled();
}

/** Open draft snapshot (draft or scheduled) for an entity, in preview only. */
async function previewData(entityType: string, entityId: string): Promise<Loose | null> {
  if (!(await previewEnabled())) return null;
  return safely(async () => {
    const t = schema.contentRevisions;
    const [r] = await db
      .select({ data: t.data })
      .from(t)
      .where(and(eq(t.entityType, entityType), eq(t.entityId, entityId), inArray(t.state, ["draft", "scheduled"])))
      .orderBy(desc(t.version))
      .limit(1);
    return r ? obj(r.data) : null;
  }, null);
}

/** Active theme; in preview, the open draft of the active theme is merged over it. */
export async function getTheme(): Promise<ThemeRow> {
  const live = await getLiveTheme();
  if (!live.id || !(await isPreview())) return live;
  const draft = await previewData("theme", live.id);
  if (!draft) return live;
  return { id: live.id, mode: draft.mode === "light" ? "light" : draft.mode === "dark" ? "dark" : live.mode, tokens: draft.tokens ? obj(draft.tokens) : live.tokens };
}

/** Header, footer and animation settings; in preview, the open site_chrome draft wins. */
export async function getAppearance(): Promise<Appearance> {
  const s = await getCmsSettings();
  const draft = (await isPreview()) ? await previewData("site_chrome", "main") : null;
  return {
    header: normalizeHeader({ ...obj(s.site_header), ...obj(draft?.header) }),
    footer: normalizeFooter({ ...obj(s.site_footer), ...obj(draft?.footer) }),
    animation: { ...obj(s.animation), ...obj(draft?.animation) },
  };
}

/**
 * The page for a builder-rendered path. Anonymous visitors only ever get the live, published row.
 * In preview (Draft Mode, enabled only via a backend-signed preview token) the row is read even when unpublished and the open draft
 * snapshot is merged over it.
 */
export async function loadBuilderPage(path: string): Promise<{ page: Page | null; preview: boolean }> {
  if (!validPath(path)) return { page: null, preview: false };
  if (await isPreview()) {
    const row = await safely(async () => {
      const t = schema.pages;
      const [r] = await db.select(pageColumns()).from(t).where(and(eq(t.path, path), isNull(t.deletedAt))).limit(1);
      return r ? { ...r, blocks: await readBlocks(r.id) as unknown } : null;
    }, null);
    if (row) {
      const draft = (await previewData("page", row.id)) ?? {};
      const merged = { ...row, ...draft } as typeof row;
      const faqs = path === "/" ? await getFaqs("global", null) : await getFaqs("page", row.id);
      return {
        page: {
          ...toPage(
            { ...merged, id: row.id, heroStats: merged.heroStats ?? [], sections: merged.sections ?? [], updatedAt: row.updatedAt, publishedAt: row.publishedAt },
            kindOfPage(row.kind),
            row.path,
            faqs,
          ),
          bodyHtml: merged.bodyHtml ?? null,
          blocks: parseBlocksSafe(merged.blocks),
        },
        preview: true,
      };
    }
  }
  return { page: await getPageByPath(path), preview: false };
}

/** Live custom pages (kind "page") for the catch-all route's static params. */
export const listCustomPagePaths = unstable_cache(
  async (): Promise<string[]> => {
    const t = schema.pages;
    const rows = await db.select({ path: t.path }).from(t).where(and(eq(t.kind, "page"), live(t)));
    return rows.map((r) => r.path);
  },
  ["public:custom-page-paths"],
  { tags: [TAGS.pages], revalidate: REVALIDATE },
);
