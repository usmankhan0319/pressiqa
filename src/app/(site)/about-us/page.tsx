import type { Metadata } from "next";
import { CaseGrid, CtaBand, PageHero, PublicationMarquee } from "@/components/blocks";
import { Sections } from "@/components/Sections";
import { JsonLd, breadcrumbLd, pageMetadata } from "@/components/seo";
import { Button, Container, Section, SectionHead } from "@/components/ui";
import { VideoTestimonials } from "@/components/VideoTestimonials";
import { getFeatureToggles, getSettings, getTestimonials, listCaseStudies, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/about-us/"));
}

export default async function About() {
  const [page, settings, { videos }, cases, features] = await Promise.all([requirePage("/about-us/"), getSettings(), getTestimonials(), listCaseStudies(), getFeatureToggles()]);
  // The counter block repeats some of settings.stats (the hero shows the first four). Render it as a stats
  // row with only the figures the hero does not already show (e.g. "95% Satisfaction", "4.8 Client Rating").
  const norm = (v: string) => v.replace(/[^\d.%+]/g, "");
  const heroValues = new Set(settings.stats.slice(0, 4).map((s) => norm(s.value)));
  const sections = page.sections.flatMap((s) => {
    if (!/about-counter/.test(s.cls)) return [s];
    const stats = s.items
      .filter((i) => i.stat && i.title && !heroValues.has(norm(i.stat)))
      .map((i) => ({ value: i.stat as string, label: i.title }));
    return stats.length ? [{ ...s, items: [], stats }] : [];
  });
  const crumbs = [{ label: "About", href: "/about-us/" }];
  const featuredFirst = [...cases.filter((c) => c.featured), ...cases.filter((c) => !c.featured)];
  return (
    <>
      <PageHero eyebrow={page.eyebrow ?? "About Shehriqa"} title={page.title} subtitle={page.subtitle} image={page.image} imageAlt="The Shehriqa team" stats={settings.stats} crumbs={crumbs} />
      <PublicationMarquee />
      <Sections sections={sections} />
      {features.testimonials && videos.length > 0 && (
        <Section tone="surface" className="overflow-hidden">
          <Container>
            <SectionHead eyebrow="Testimonials" title="In our clients' own words" action={<Button href="/client-testimonials/" variant="ghost">All testimonials</Button>} />
            <VideoTestimonials videos={videos} />
          </Container>
        </Section>
      )}
      <CaseGrid cases={featuredFirst} />
      <CtaBand title="Want the Shehriqa team to put you in the spotlight?" />
      <JsonLd data={breadcrumbLd(crumbs)} />
    </>
  );
}
