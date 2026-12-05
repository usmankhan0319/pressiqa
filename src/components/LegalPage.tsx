import type { Metadata } from "next";
import { HeroBackdrop } from "./blocks";
import { JsonLd, breadcrumbLd, pageMetadata } from "./seo";
import { Container, Crumbs, Eyebrow } from "./ui";
import { requirePage } from "@/lib/content";

export async function legalMetadata(path: string): Promise<Metadata> {
  return pageMetadata(await requirePage(path));
}

/** Legal documents: pages.bodyHtml (sanitized on write by the CMS) rendered in .prose-press. */
export async function LegalPage({ path }: { path: string }) {
  const page = await requirePage(path);
  const crumbs = [{ label: page.title, href: page.path }];
  return (
    <>
      <section className="grain relative isolate overflow-hidden pb-14 pt-32 md:pb-20 md:pt-40">
        <HeroBackdrop />
        <Container className="relative max-w-3xl">
          <Crumbs items={crumbs} className="mb-10" />
          <Eyebrow>Legal</Eyebrow>
          <h1 className="font-display mt-6 text-[clamp(2.6rem,6vw,4.6rem)] leading-none text-fg">{page.title}</h1>
        </Container>
      </section>
      <Container className="max-w-3xl pb-28 pt-14">
        <div className="prose-press" dangerouslySetInnerHTML={{ __html: page.bodyHtml ?? "" }} />
      </Container>
      <JsonLd data={breadcrumbLd(crumbs)} />
    </>
  );
}
