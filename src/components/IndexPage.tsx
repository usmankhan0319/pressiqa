import type { ReactNode } from "react";
import type { Page, Section as SectionData, Stat } from "@/lib/content";
import { CtaBand, FaqSection, PageHero, PublicationMarquee } from "./blocks";
import { Sections } from "./Sections";
import { JsonLd, breadcrumbLd, faqLd } from "./seo";
import { Container, Section, SectionHead } from "./ui";

/** Layout shared by the listing pages: hero, the list itself, then the page's own supporting sections. */
export function IndexPage({ page, label, listTitle, listIntro, stats, children, keep, heroImage = true, marquee = true }: {
  page: Page;
  label: string;
  listTitle?: string;
  listIntro?: string;
  stats?: Stat[];
  children: ReactNode;
  keep?: (s: SectionData) => boolean;
  heroImage?: boolean;
  marquee?: boolean;
}) {
  const crumbs = [{ label, href: page.path }];
  const extra = page.sections.filter(keep ?? (() => false));
  const faq = faqLd(page.faqs);
  return (
    <>
      <PageHero eyebrow={label} title={page.title} subtitle={page.subtitle} image={heroImage ? page.image : null} stats={stats} crumbs={crumbs} />
      {marquee && <PublicationMarquee />}
      <Section id="list">
        <Container>
          {listTitle && <SectionHead title={listTitle} intro={listIntro} />}
          {children}
        </Container>
      </Section>
      <Sections sections={extra} statsShown={!!stats?.length} />
      <FaqSection faqs={page.faqs} />
      <CtaBand />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : [])]} />
    </>
  );
}
