import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CtaBand, FaqSection, PageHero } from "@/components/blocks";
import { BlockRenderer, blocksHaveH1 } from "@/components/builder/BlockRenderer";
import { Sections } from "@/components/Sections";
import { JsonLd, breadcrumbLd, faqLd, pageMetadata } from "@/components/seo";
import { Container } from "@/components/ui";
import { getSettings, listCustomPagePaths, loadBuilderPage } from "@/lib/content";

/**
 * Custom CMS pages (pages.kind = "page") at any path that no hand-built route covers, e.g. a page an
 * editor created at /press-kit/ or /about-us/team/. Static and dynamic routes always win over this
 * catch-all, so it can never shadow /services/…, /blog/… and the rest.
 *
 * - Anonymous visitors: only the live, published row (status published/scheduled with publishedAt
 *   in the past, not deleted). Drafts, archived and future pages are 404.
 * - Preview: Draft Mode (enabled via a backend-signed preview token) → the row even if unpublished, with the open
 *   draft merged over it (rendered dynamically, never cached for others, noindex).
 * - A page with blocks renders them; without blocks it falls back to the legacy sections/bodyHtml.
 */

export const revalidate = 60;
export const dynamicParams = true;

type Params = { params: Promise<{ slug: string[] }> };

/** First segments owned by other routes or the app (never rendered here). */
const RESERVED = new Set(["admin", "api", "media", "_next", "services", "blog", "case-studies", "magazines", "industries", "locations"]);

function pathOf(segments: string[]): string | null {
  try {
    const parts = segments.map((s) => decodeURIComponent(s));
    if (!parts.length || RESERVED.has(parts[0])) return null;
    if (parts.some((p) => !p || p === "." || p === ".." || p.includes("/"))) return null;
    return `/${parts.join("/")}/`;
  } catch {
    return null; // malformed percent-encoding
  }
}

export async function generateStaticParams() {
  try {
    const paths = await listCustomPagePaths();
    return paths
      .map((p) => p.split("/").filter(Boolean))
      .filter((seg) => seg.length > 0 && !RESERVED.has(seg[0]))
      .map((slug) => ({ slug }));
  } catch {
    return []; // no database at build time: every page renders on demand
  }
}

async function load(params: Params["params"]) {
  const path = pathOf((await params).slug);
  if (!path) return null;
  const { page, preview } = await loadBuilderPage(path);
  if (!page || page.kind !== "page") return null;
  return { page, preview };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const r = await load(params);
  if (!r) return { title: "Not found", robots: { index: false } };
  const meta = pageMetadata(r.page);
  return r.preview ? { ...meta, robots: { index: false, follow: false } } : meta;
}

export default async function CustomPage({ params }: Params) {
  const r = await load(params);
  if (!r) notFound();
  const { page } = r;
  const settings = await getSettings();
  const blocks = page.blocks ?? [];
  const crumbs = [{ label: page.title, href: page.path }];
  const faq = faqLd(page.faqs);

  if (blocks.some((b) => b.enabled)) {
    return (
      <>
        {!blocksHaveH1(blocks) && <h1 className="sr-only">{page.title}</h1>}
        <BlockRenderer blocks={blocks} pageId={page.id} settings={settings} />
        <JsonLd data={[breadcrumbLd(crumbs)]} />
      </>
    );
  }

  // Legacy page (no builder blocks): hero + imported sections or long-form body, FAQ and final CTA.
  return (
    <>
      <PageHero eyebrow={page.eyebrow} title={page.title} subtitle={page.subtitle} image={page.image} stats={page.heroStats} crumbs={crumbs} />
      {page.sections.length > 0 && <Sections sections={page.sections} />}
      {page.bodyHtml && (
        <Container className="max-w-3xl pb-28 pt-14">
          {/* pages.bodyHtml is sanitized with the rich-text allow-list on write. */}
          <div className="prose-press" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
        </Container>
      )}
      <FaqSection faqs={page.faqs} />
      <CtaBand />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : [])]} />
    </>
  );
}
