import type { Metadata } from "next";
import Link from "next/link";
import { FaqSection, HeroBackdrop, PublicationMarquee, StatsRow } from "@/components/blocks";
import { FeaturedForm } from "@/components/FeaturedForm";
import { Timeline } from "@/components/home/Timeline";
import { Stagger, StaggerItem } from "@/components/motion";
import { processSteps } from "@/components/process";
import { JsonLd, breadcrumbLd, faqLd, staticMetadata } from "@/components/seo";
import { Container, Crumbs, Eyebrow, Img, Section, SectionHead, formatStat } from "@/components/ui";
import { getFaqs, getSettings, getShowcasePublications, listCaseStudies, listPublications, requireFeature } from "@/lib/content";

export const revalidate = 60;

const DESCRIPTION =
  "Apply to get featured with Pressiqa. Tell us your story and the outlets you want, and a PR strategist will map the angles, publications, and timeline that fit your goal.";

export const metadata: Metadata = staticMetadata("/get-featured/", "Get Featured in Top Publications | Pressiqa", DESCRIPTION);

export default async function GetFeatured() {
  await requireFeature("getFeatured");
  const [settings, pubs, showcase, cases, faqs] = await Promise.all([
    getSettings(),
    listPublications(),
    getShowcasePublications(),
    listCaseStudies(),
    getFaqs("global", null),
  ]);
  const proof = cases.filter((c) => c.featured && c.publications.length).slice(0, 3);
  const crumbs = [{ label: "Get Featured", href: "/get-featured/" }];
  const faq = faqLd(faqs);

  return (
    <>
      <section className="grain relative isolate overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
        <HeroBackdrop />
        <Container className="relative">
          <Crumbs items={crumbs} className="mb-10" />
          <div className="grid items-end gap-14 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <Eyebrow>Get featured</Eyebrow>
              <h1 className="font-display mt-7 text-[clamp(2.7rem,6.4vw,5.6rem)] leading-[0.97] text-fg">
                <span className="line-in"><span style={{ animationDelay: "80ms" }}>Get featured in the</span></span>{" "}
                <span className="line-in"><span style={{ animationDelay: "200ms" }}>publications your</span></span>{" "}
                <span className="line-in"><span style={{ animationDelay: "320ms" }}><span className="accent">audience trusts.</span></span></span>
              </h1>
              <Stagger delay={0.45}>
                <StaggerItem>
                  <p className="mt-8 max-w-xl text-[18px] leading-relaxed text-fg-2/85">
                    Tell us your story and where you want to be seen. A PR strategist reviews every application and replies within one business day with the outlets, angles, and timeline that fit your goal.
                  </p>
                </StaggerItem>
                <StaggerItem className="mt-10 flex flex-wrap items-center gap-6">
                  <a href="#apply" className="group inline-flex h-12 items-center gap-3 rounded-[4px] bg-fg px-6 text-[15px] font-medium text-night transition-colors hover:bg-gold">
                    Start your application
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden className="size-4 rotate-90 transition-transform group-hover:translate-y-0.5"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </a>
                  <Link href="/case-studies/" className="link-draw text-[15px] text-fg-2 hover:text-fg">See client results</Link>
                </StaggerItem>
              </Stagger>
            </div>
            {showcase.length > 0 && (
              <div className="animate-rise border-l border-line pl-8 [animation-delay:300ms]">
                <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-muted">Our clients have been featured in</p>
                <ul className="mt-6 space-y-2">
                  {showcase.map((p) => (
                    <li key={p.href}>
                      <Link href={p.href} className="font-display text-[clamp(1.6rem,2.6vw,2.2rem)] leading-tight text-fg/55 transition-colors hover:text-gold">
                        {p.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 text-[12px] leading-relaxed text-muted">Pressiqa is an independent PR agency, not affiliated with these publications.</p>
              </div>
            )}
          </div>
          {settings.stats.length > 0 && <StatsRow stats={settings.stats} className="mt-16 md:mt-24" />}
        </Container>
      </section>

      <PublicationMarquee />

      <Section tone="surface">
        <Container>
          <SectionHead eyebrow="How it works" title="What happens after you apply" intro="One short application, a plan, and your approval at every step." />
          <Timeline steps={processSteps} />
        </Container>
      </Section>

      <Section id="apply" className="scroll-mt-16">
        <Container className="grid grid-cols-1 gap-14 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16 [&>*]:min-w-0">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow>Application</Eyebrow>
            <h2 className="font-display mt-6 text-[clamp(2.2rem,4vw,3.4rem)] leading-[1.03] text-fg">
              Tell us your <span className="accent">story.</span>
            </h2>
            <p className="mt-6 max-w-sm text-[16px] leading-relaxed text-muted">
              The more we know about your milestones and goals, the sharper the plan we send back. You approve every word before anything is published.
            </p>
            {proof.length > 0 && (
              <ul className="mt-10 space-y-4 border-t border-line pt-8">
                {proof.map((c) => (
                  <li key={c.href}>
                    <Link href={c.href} className="group flex items-center gap-4">
                      {c.portrait && (
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-full border border-line-strong bg-surface">
                          <Img src={c.portrait} alt="" sizes="48px" className="object-cover object-top" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block text-[14px] text-fg group-hover:text-gold-2">
                          {c.name}
                          {c.stats[0] && <span className="text-gold"> · {formatStat(c.stats[0].value)}</span>}
                        </span>
                        <span className="block truncate text-[12.5px] text-muted">
                          {c.stats[0]?.label}
                          {c.publications.length > 0 && <> · {c.publications.join(", ")}</>}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <FeaturedForm publications={pubs.map((p) => p.name)} featured={showcase.map((p) => p.name)} email={settings.contact.email} />
        </Container>
      </Section>

      <FaqSection faqs={faqs} title="Questions before you apply" />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : [])]} />
    </>
  );
}
