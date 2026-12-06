import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CasePage, Page, PublicationPage } from "@/lib/content";
import {
  collectionSlugs,
  getCaseStudy,
  getCollectionPage,
  getPublication,
  getService,
  getSettings,
  getTestimonials,
  shortName,
  slugsFor,
} from "@/lib/content";
import { site } from "@/lib/site";
import { BookingButton, CtaBand, FaqSection, HeroBackdrop, PageHero, PublicationMarquee } from "./blocks";
import { ReviewQuote, Sections } from "./Sections";
import { JsonLd, breadcrumbLd, faqLd, pageMetadata } from "./seo";
import { Button, Container, Crumbs, Eyebrow, Headline, Img, Section, SectionHead, formatStat } from "./ui";
import { VideoTestimonials } from "./VideoTestimonials";

type Params = { params: Promise<{ slug: string }> };
export type DetailKind = "services" | "industries" | "magazines" | "locations" | "case-studies";

const config: Record<DetailKind, { label: string; base: string; get: (slug: string) => Promise<Page | null>; slugs: () => Promise<{ slug: string }[]> }> = {
  services: { label: "Services", base: "/services/", get: getService, slugs: () => slugsFor("services") },
  industries: { label: "Industries", base: "/industries/", get: (s) => getCollectionPage("industry", s), slugs: () => collectionSlugs("industry") },
  magazines: { label: "Publications", base: "/magazines/", get: getPublication, slugs: () => slugsFor("magazines") },
  locations: { label: "Locations", base: "/locations/", get: (s) => getCollectionPage("location", s), slugs: () => collectionSlugs("location") },
  "case-studies": { label: "Case Studies", base: "/case-studies/", get: getCaseStudy, slugs: () => slugsFor("case-studies") },
};

/** Static params, metadata and page component for a CMS-backed detail route. */
export function detailRoute(kind: DetailKind) {
  const c = config[kind];
  return {
    generateStaticParams: c.slugs,
    generateMetadata: async ({ params }: Params): Promise<Metadata> => {
      const p = await c.get(decodeURIComponent((await params).slug));
      return p ? pageMetadata(p) : { title: "Not found", robots: { index: false } };
    },
    Page: async function DetailRoutePage({ params }: Params) {
      const p = await c.get(decodeURIComponent((await params).slug));
      if (!p) notFound();
      const crumbs = [
        { label: c.label, href: c.base },
        { label: kind === "case-studies" ? (p as CasePage).clientName : shortName(p as Page & { name?: string }), href: p.path },
      ];
      return kind === "case-studies" ? <CaseStudyPage page={p as CasePage} crumbs={crumbs} /> : <DetailPage page={p} crumbs={crumbs} label={c.label} />;
    },
  };
}

export async function DetailPage({ page, crumbs, label }: { page: Page; crumbs: { label: string; href: string }[]; label: string }) {
  const [{ videos }, { contact }] = await Promise.all([getTestimonials(), getSettings()]);
  const pubName = page.kind === "magazines" ? (page as PublicationPage).name : null;
  const serviceLd =
    page.kind === "services" || page.kind === "industries" || page.kind === "locations"
      ? {
          "@context": "https://schema.org",
          "@type": "Service",
          name: page.title,
          description: page.description,
          serviceType: page.kind === "services" ? (page as Page & { name?: string }).name ?? page.title : "Public relations",
          provider: { "@id": `${site.url}/#organization` },
          url: site.url + page.path,
          areaServed: page.kind === "locations" ? shortName(page) : "Worldwide",
        }
      : null;
  const faq = faqLd(page.faqs);
  // Per-page closing copy from the CMS: the last "cta-sec" section feeds CtaBand, "faq-aside" the FAQ panel.
  const ctaSec = page.sections.filter((s) => /cta-sec/.test(s.cls) && (s.heading || s.intro.length)).at(-1);
  const faqAside = page.sections.find((s) => /faq-aside/.test(s.cls));
  return (
    <>
      <PageHero
        eyebrow={page.eyebrow && page.eyebrow !== "Magazines" ? page.eyebrow : label}
        title={page.title}
        subtitle={page.subtitle}
        image={page.image}
        imageAlt=""
        stats={page.heroStats}
        crumbs={crumbs}
      >
        <div className="mt-10 flex flex-wrap gap-3">
          <Button href="/get-featured/">Get Featured</Button>
          <BookingButton href={contact.bookingUrl} />
        </div>
        {pubName && (
          <p className="mt-8 max-w-md text-[12.5px] leading-relaxed text-muted">
            Shehriqa is an independent PR agency and is not affiliated with {pubName}.
          </p>
        )}
      </PageHero>
      <PublicationMarquee />
      <Sections sections={page.sections} />
      {videos.length > 0 && (
        <Section className="overflow-hidden">
          <Container>
            <SectionHead
              eyebrow="Testimonials"
              title="Don't take our word for it"
              intro="Founders, authors, and executives on what press coverage changed for them."
              action={<Button href="/client-testimonials/" variant="ghost">All testimonials</Button>}
            />
            <VideoTestimonials videos={videos} />
          </Container>
        </Section>
      )}
      <FaqSection faqs={page.faqs} aside={faqAside ? { title: faqAside.heading, text: faqAside.intro[0] } : null} />
      <CtaBand title={ctaSec?.heading || undefined} text={ctaSec?.intro.filter(Boolean).join(" ") || undefined} />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : []), ...(serviceLd ? [serviceLd] : [])]} />
    </>
  );
}

export function CaseStudyPage({ page, crumbs }: { page: CasePage; crumbs: { label: string; href: string }[] }) {
  const role = (page.clientRole ?? "").split("|").map((s) => s.trim()).filter(Boolean);
  const faq = faqLd(page.faqs);
  return (
    <>
      <article>
        <header className="grain relative isolate overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
          <HeroBackdrop />
          <Container className="relative">
            <Crumbs items={crumbs} className="mb-10" />
            <div className="grid items-end gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
              <div className="animate-rise">
                <Eyebrow>Case study · {page.category}</Eyebrow>
                <Headline as="h1" text={page.title} accentWords={3} className="mt-7 text-[clamp(2.3rem,5vw,4.3rem)] leading-[1.02] text-fg" />
                {page.subtitle && <p className="mt-7 max-w-2xl text-[17.5px] leading-relaxed text-fg-2/85">{page.subtitle}</p>}
                <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-line pt-7 text-[14px]">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Client</p>
                    <p className="mt-1 text-fg">{page.clientName}</p>
                  </div>
                  {role.length > 0 && (
                    <div className="max-w-sm">
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Role</p>
                      <p className="mt-1 text-fg-2">{role.join(" · ")}</p>
                    </div>
                  )}
                  {page.publications.length > 0 && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Featured in</p>
                      <p className="mt-1 flex flex-wrap gap-x-3">
                        {page.publications.map((p) => (
                          <Link key={p.href} href={p.href} className="font-display text-[19px] leading-tight text-gold link-draw hover:text-gold-2">
                            {p.name}
                          </Link>
                        ))}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              {page.image && (
                <figure className="relative animate-rise [animation-delay:140ms]">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-[8px] border border-line-strong bg-surface">
                    <Img src={page.image} alt={page.clientName} priority sizes="(min-width:1024px) 440px, 100vw" className="object-cover object-top" />
                  </div>
                  <span aria-hidden className="absolute -bottom-3 -right-3 h-16 w-16 border-b border-r border-gold/60" />
                </figure>
              )}
            </div>
            {page.results.length > 0 && (
              <dl className="hairline-grid mt-16 grid-cols-1 sm:grid-cols-3 md:mt-20">
                {page.results.slice(0, 3).map((s) => (
                  <div key={s.label} className="flex flex-col-reverse justify-end gap-3 p-7 md:p-9">
                    <dt className="text-[14px] leading-snug text-muted">{s.label}</dt>
                    <dd className="font-display text-[clamp(2.8rem,5vw,4.2rem)] leading-none text-gold">{formatStat(s.value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Container>
        </header>
        <Sections sections={page.sections.filter((s) => !s.stats.length || s.items.length)} />
        {page.review && <ReviewQuote review={page.review} />}
      </article>
      <FaqSection faqs={page.faqs} />
      <CtaBand title="Want results like these for your brand?" />
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: page.title,
            description: page.description,
            image: page.image ?? undefined,
            datePublished: page.publishedAt ?? undefined,
            dateModified: page.updatedAt,
            author: { "@id": `${site.url}/#organization` },
            publisher: { "@id": `${site.url}/#organization` },
            mainEntityOfPage: site.url + page.path,
          },
          ...(faq ? [faq] : []),
        ]}
      />
    </>
  );
}
