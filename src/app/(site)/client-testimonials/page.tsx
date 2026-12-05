import type { Metadata } from "next";
import Link from "next/link";
import { CaseGrid, CtaBand, FaqSection, PageHero, PublicationMarquee } from "@/components/blocks";
import { JsonLd, breadcrumbLd, faqLd, pageMetadata } from "@/components/seo";
import { Container, Img, Section, SectionHead } from "@/components/ui";
import { VideoTestimonials } from "@/components/VideoTestimonials";
import { getSettings, getTestimonials, listCaseStudies, requireFeature, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/client-testimonials/"));
}

export default async function Testimonials() {
  await requireFeature("testimonials");
  const [page, settings, { videos, quotes }, cases] = await Promise.all([
    requirePage("/client-testimonials/"),
    getSettings(),
    getTestimonials(),
    listCaseStudies(),
  ]);
  const crumbs = [{ label: "Testimonials", href: "/client-testimonials/" }];
  const faq = faqLd(page.faqs);
  return (
    <>
      <PageHero eyebrow="Testimonials" title={page.title} subtitle={page.subtitle} image={page.image} stats={settings.stats} crumbs={crumbs} />
      <PublicationMarquee />
      {videos.length > 0 && (
        <Section className="overflow-hidden">
          <Container>
            <SectionHead eyebrow="Video reviews" title="Our results speak louder than promises" intro="Clients on camera, in their own words, about what changed after their coverage went live." />
            <VideoTestimonials videos={videos} layout="grid" youtube />
          </Container>
        </Section>
      )}
      {quotes.length > 0 && (
        <Section tone="surface">
          <Container>
            <SectionHead eyebrow="Written reviews" title="What clients say after going live" intro={`${quotes.length} approved reviews from founders, executives, authors, and speakers.`} />
            <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
              {quotes.map((r, i) => (
                <figure key={i} className="mb-6 break-inside-avoid rounded-[8px] border border-line bg-night p-7">
                  <span aria-hidden className="font-display text-[54px] leading-[0.5] text-gold/70">“</span>
                  <blockquote className="mt-3 text-[15.5px] leading-relaxed text-fg-2">{r.quote}</blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
                    {r.image && (
                      <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-line-strong bg-surface">
                        <Img src={r.image} alt="" sizes="44px" className="object-cover object-top" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block font-medium text-fg">{r.name}</span>
                      {r.position && <span className="block text-[13px] leading-snug text-muted">{r.position}</span>}
                      {r.href && (
                        <Link href={r.href} className="mt-1 inline-block text-[12.5px] font-medium text-accent-2 hover:underline">
                          Read the case study →
                        </Link>
                      )}
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Container>
        </Section>
      )}
      <CaseGrid cases={[...cases.filter((c) => c.featured), ...cases.filter((c) => !c.featured)]} />
      <FaqSection faqs={page.faqs} />
      <CtaBand />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : [])]} />
    </>
  );
}
