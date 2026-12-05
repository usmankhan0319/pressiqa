import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { BookingButton, CtaBand, FaqSection, HeroBackdrop, PublicationMarquee } from "@/components/blocks";
import { PostCardView } from "@/components/cards";
import { ContactForm } from "@/components/ContactForm";
import { HeroStack, type StackCard } from "@/components/home/HeroStack";
import { ServicesList, type HomeService } from "@/components/home/ServicesList";
import { Timeline } from "@/components/home/Timeline";
import { CountUp, Stagger, StaggerItem } from "@/components/motion";
import { processSteps } from "@/components/process";
import { GradientText } from "@/components/reactbits/GradientText";
import { ShinyText } from "@/components/reactbits/ShinyText";
import { SpotlightLayer } from "@/components/reactbits/SpotlightLayer";
import { JsonLd, faqLd, pageMetadata } from "@/components/seo";
import { ArrowIcon, Button, Container, Eyebrow, Headline, Img, Section, SectionHead, cx, formatStat, iconFor } from "@/components/ui";
import { VideoTestimonials } from "@/components/VideoTestimonials";
import type { CaseCard, Page } from "@/lib/content";
import { BlockRenderer } from "@/components/builder/BlockRenderer";
import { getFeatureToggles, getSettings, getTestimonials, listCaseStudies, listPages, listPosts, listServices, loadBuilderPage } from "@/lib/content";
import { site } from "@/lib/site";

export const revalidate = 60;

const HERO_TITLE = ["Your Story Deserves", "the World's Attention."];
const HERO_TEXT =
  "We help ambitious brands, founders, and industry leaders build authority through strategic media placements and powerful public relations.";

/** The curated home-page services, each mapped to its existing service page (looked up in the CMS). */
const HOME_SERVICES: { label: string; slug: string; extra?: string[] }[] = [
  { label: "Media Placements", slug: "media-placements" },
  { label: "Digital PR", slug: "digital-pr" },
  { label: "Personal Branding", slug: "personal-branding-agency" },
  { label: "Thought Leadership", slug: "thought-leadership" },
  { label: "Reputation Management", slug: "reputation-management" },
  { label: "Podcast & TV Features", slug: "podcast-interviews", extra: ["podcast-interviews", "tv-appearances"] },
  { label: "SEO & Brand Visibility", slug: "seo-services" },
];

/** The "/" page row (in preview: with its open draft merged). */
async function homePage(): Promise<Page | null> {
  return (await loadBuilderPage("/")).page;
}

export async function generateMetadata(): Promise<Metadata> {
  const [page, settings] = await Promise.all([homePage(), getSettings()]);
  if (!page) return { title: { absolute: settings.seo.defaultTitle }, description: settings.seo.defaultDescription, alternates: { canonical: "/" } };
  return pageMetadata(page, { title: page.seoTitle || settings.seo.defaultTitle });
}

/** "Why Pressiqa" reasons are stored on the home page row as alternating title/text lines. */
function reasonsFrom(page: Page | null) {
  const s = page?.sections.find((x) => x.cls.includes("wc-sec"));
  const lines = s?.intro ?? [];
  const out: { title: string; text: string }[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) out.push({ title: lines[i], text: lines[i + 1] });
  return { heading: s?.heading ?? "", reasons: out };
}

function stackCard(c: CaseCard): StackCard {
  return {
    href: c.href,
    name: c.name,
    role: c.role,
    portrait: c.portrait,
    stat: c.stats[0] ?? null,
    outlets: c.publications,
    category: c.category,
  };
}

export default async function Home() {
  const [page, settings, services, allCases, allTestimonials, allPosts, industries, features] = await Promise.all([
    homePage(),
    getSettings(),
    listServices(),
    listCaseStudies(),
    getTestimonials(),
    listPosts(),
    listPages("industry"),
    getFeatureToggles(),
  ]);
  // Feature toggles (Admin → Configuration): a disabled section renders as if it had no content.
  const cases = features.caseStudies ? allCases : [];
  const testimonials = features.testimonials ? allTestimonials : { ...allTestimonials, videos: [], quotes: [] };
  const posts = features.blog ? allPosts : [];

  // Builder-managed home page: only when the "/" page has enabled blocks. No home blocks are seeded,
  // so by default the hand-built composition below renders, unchanged.
  if (page?.blocks?.some((b) => b.enabled)) {
    const faqBlock = page.blocks.some((b) => b.enabled && b.type === "faq") ? faqLd(page.faqs) : null;
    return (
      <>
        <BlockRenderer blocks={page.blocks} pageId={page.id} settings={settings} />
        <JsonLd
          data={[
            { "@context": "https://schema.org", "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: settings.brand.name, publisher: { "@id": `${site.url}/#organization` } },
            ...(faqBlock ? [faqBlock] : []),
          ]}
        />
      </>
    );
  }

  const featured = cases.filter((c) => c.featured);
  const showcaseCases = (featured.length >= 3 ? featured : [...featured, ...cases.filter((c) => !c.featured)]).slice(0, 3);
  const countries = settings.stats.find((s) => /countr/i.test(s.label));

  const homeServiceText = page?.sections.find((s) => s.items.filter((i) => i.href?.startsWith("/services/")).length >= 6)?.items ?? [];
  const serviceItems: HomeService[] = HOME_SERVICES.flatMap((h) => {
    const svc = services.find((s) => s.slug === h.slug);
    if (!svc) return [];
    const curated = homeServiceText.find((i) => i.href === svc.href)?.text[0];
    const extra = h.extra
      ?.map((slug) => services.find((s) => s.slug === slug))
      .filter((s): s is NonNullable<typeof s> => !!s)
      .map((s) => ({ label: s.name, href: s.href }));
    return [{ label: h.label, href: svc.href, text: curated || svc.summary, image: svc.image, icon: iconFor(svc.href), extra }];
  });

  const { heading: whyHeading, reasons } = reasonsFrom(page);
  const industrySection = page?.sections.find((s) => s.items.filter((i) => i.href?.startsWith("/industries/")).length >= 4);
  const industryItems = industrySection?.items.filter((i) => i.href) ?? industries.slice(0, 8).map((p) => ({ title: p.name, href: p.href, text: [p.text], image: null }));
  const [lead, ...rest] = showcaseCases;
  const faqs = page?.faqs ?? [];
  // Three concise approved quotes for the home page (full set lives on /client-testimonials/).
  const homeQuotes = [...testimonials.quotes].filter((q) => q.quote.length >= 90 && q.quote.length <= 330).slice(0, 3);
  const faq = faqLd(faqs);

  return (
    <>
      {/* a. Hero */}
      <section className="grain relative isolate overflow-hidden pb-16 pt-28 md:pb-24 md:pt-36 lg:min-h-[92svh]">
        <HeroBackdrop />
        <Container className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6">
          <div className="pt-6 lg:pt-10">
            <Stagger>
              <StaggerItem>
                <Eyebrow><ShinyText hero>International PR agency{countries ? ` · ${countries.value} ${countries.label.toLowerCase()}` : ""}</ShinyText></Eyebrow>
              </StaggerItem>
            </Stagger>
            <h1 className="font-display mt-8 text-[clamp(2.9rem,6.2vw,5.6rem)] leading-[0.96] text-fg">
              {HERO_TITLE.map((line, i) => (
                <Fragment key={line}>
                  {/* Real whitespace between the block-level lines so assistive tech and text
                      extraction read "Deserves the", not "Deservesthe". */}
                  {i > 0 && " "}
                  <span className="line-in">
                    <span style={{ animationDelay: `${120 + i * 140}ms` }}>
                      {i === HERO_TITLE.length - 1 ? (
                        <>
                          the <span className="accent"><GradientText hero>World&apos;s Attention.</GradientText></span>
                        </>
                      ) : (
                        line
                      )}
                    </span>
                  </span>
                </Fragment>
              ))}
            </h1>
            <Stagger delay={0.45}>
              <StaggerItem>
                <p className="mt-8 max-w-xl text-[18px] leading-relaxed text-fg-2/85 md:text-[19px]">{HERO_TEXT}</p>
              </StaggerItem>
              <StaggerItem className="mt-10 flex flex-wrap gap-3">
                {features.getFeatured && <Button href="/get-featured/" magnetic>Get Featured</Button>}
                <BookingButton href={settings.contact.bookingUrl} />
              </StaggerItem>
              {settings.stats.length > 0 && (
                <StaggerItem>
                  <dl className="mt-14 flex flex-wrap gap-x-10 gap-y-5 border-t border-line pt-7">
                    {settings.stats.slice(0, 3).map((s) => (
                      <div key={s.label} className="flex flex-col-reverse">
                        <dt className="mt-1 text-[12.5px] text-muted">{s.label}</dt>
                        <dd className="font-display text-[30px] leading-none text-fg">{formatStat(s.value)}</dd>
                      </div>
                    ))}
                  </dl>
                </StaggerItem>
              )}
            </Stagger>
          </div>
          <HeroStack cards={showcaseCases.map(stackCard)} />
        </Container>
      </section>

      {/* b. Publications showcase */}
      <PublicationMarquee />

      {/* c. Services */}
      {serviceItems.length > 0 && (
        <Section id="services">
          <Container>
            <SectionHead
              eyebrow="Services"
              title="Public relations built around the outcome you want"
              intro="How we put your name in front of the people who matter, from tier-1 features to podcasts, TV, and search."
              action={<Button href="/services/" variant="outline" size="sm">All {services.length} services</Button>}
            />
            <ServicesList items={serviceItems} />
          </Container>
        </Section>
      )}

      {/* d. Why Pressiqa + statistics */}
      <Section tone="surface" id="why">
        <Container>
          <SectionHead eyebrow="Why Pressiqa" title={whyHeading || "Why the world's most driven founders choose Pressiqa"} intro={`Since ${settings.stats.find((s) => /found/i.test(s.label))?.value ?? "2018"}, we've measured our work by what it does for your business, not by the number of press releases sent.`} />
          {settings.stats.length > 0 && (
            <dl data-reveal className="hairline-grid grid-cols-2 md:grid-cols-3 [&>*]:bg-surface">
              {settings.stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse justify-end gap-4 p-7 md:p-10">
                  <dt className="text-[14px] text-muted">{s.label}</dt>
                  <dd className="font-display text-[clamp(3rem,6.4vw,5.6rem)] leading-[0.9] text-gold tabular-nums">
                    <CountUp value={formatStat(s.value)} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {reasons.length > 0 && (
            <ul className="mt-20 grid gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
              {reasons.map((r, i) => (
                <li key={r.title} data-reveal className="border-t border-line pt-7">
                  <span className="font-display text-[15px] text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-4 font-display text-[27px] leading-[1.1] text-fg">{r.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{r.text}</p>
                </li>
              ))}
            </ul>
          )}
        </Container>
      </Section>

      {/* e. Case studies: one large + two */}
      {lead && (
        <Section id="work">
          <Container>
            <SectionHead
              eyebrow="Case studies"
              title="Clients who witnessed exceptional results"
              intro="Real clients, the features they earned, and the measurable growth that followed."
              action={<Button href="/case-studies/" variant="outline" size="sm">All case studies</Button>}
            />
            <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:gap-10">
              <Link href={lead.href} data-reveal className="group relative isolate flex flex-col overflow-hidden rounded-[8px] border border-line-strong bg-surface">
                <SpotlightLayer size={520} />
                <div className="relative aspect-[16/11] overflow-hidden">
                  {lead.image && <Img src={lead.image} alt={lead.name} sizes="(min-width:1024px) 720px, 100vw" className="object-cover object-top transition-transform duration-[1.4s] ease-[var(--ease-out-quint)] group-hover:scale-[1.04]" />}
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
                </div>
                <div className="relative -mt-24 flex flex-1 flex-col p-7 md:p-10">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold">{lead.category}</p>
                  <h3 className="mt-4 font-display text-[clamp(1.9rem,3.2vw,2.8rem)] leading-[1.06] text-fg transition-colors group-hover:text-gold-2">{lead.title}</h3>
                  <p className="mt-3 text-[14px] text-muted">{lead.name}{lead.role && <> · {lead.role}</>}</p>
                  {lead.stats.length > 0 && (
                    <dl className="mt-8 grid grid-cols-3 gap-px border-t border-line">
                      {lead.stats.slice(0, 3).map((s) => (
                        <div key={s.label} className="flex flex-col-reverse gap-2 pr-4 pt-6">
                          <dt className="text-[12px] leading-snug text-muted">{s.label}</dt>
                          <dd className="font-display text-[clamp(1.9rem,3.4vw,2.8rem)] leading-none text-gold">{formatStat(s.value)}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {lead.publications.length > 0 && (
                    <p className="mt-8 text-[13px] text-muted">Featured in <span className="text-fg-2">{lead.publications.join(", ")}</span></p>
                  )}
                </div>
              </Link>
              <div className="grid gap-8">
                {rest.map((c) => (
                  <Link key={c.href} href={c.href} data-reveal className="group relative isolate grid grid-cols-[0.8fr_1fr] overflow-hidden rounded-[8px] border border-line bg-night transition-colors duration-500 hover:border-line-strong hover:bg-surface sm:grid-cols-[0.7fr_1fr]">
                    <SpotlightLayer />
                    <div className="relative min-h-[220px] overflow-hidden">
                      {c.portrait && <Img src={c.portrait} alt={c.name} sizes="(min-width:1024px) 220px, 40vw" className="object-cover object-top transition-transform duration-[1.4s] ease-[var(--ease-out-quint)] group-hover:scale-[1.05]" />}
                    </div>
                    <div className="flex flex-col p-5 sm:p-7">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em] text-gold">{c.category}</p>
                      <h3 className="mt-3 font-display text-[21px] leading-[1.12] text-fg transition-colors group-hover:text-gold-2 sm:text-[24px]">{c.title}</h3>
                      {c.stats[0] && (
                        <p className="mt-auto flex items-baseline gap-3 pt-5">
                          <span className="font-display text-[34px] leading-none text-gold">{formatStat(c.stats[0].value)}</span>
                          <span className="text-[12px] leading-snug text-muted">{c.stats[0].label}</span>
                        </p>
                      )}
                      {c.publications.length > 0 && <p className="mt-3 truncate text-[12px] text-muted">Featured in <span className="text-fg-2">{c.publications.join(", ")}</span></p>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </Container>
        </Section>
      )}

      {/* f. How it works */}
      <Section tone="surface" id="process">
        <Container>
          <SectionHead
            eyebrow="How it works"
            title="From first conversation to published feature"
            intro="You give us a goal. We hand back a live feature. No endless discovery calls: one short form, a plan, and your approval at every step."
            action={features.getFeatured ? <Button href="/get-featured/" size="sm">Get Featured</Button> : undefined}
          />
          <Timeline steps={processSteps} />
        </Container>
      </Section>

      {/* g. Testimonials */}
      {(testimonials.videos.length > 0 || testimonials.quotes.length > 0) && (
        <Section className="overflow-hidden" id="testimonials">
          <Container>
            <SectionHead
              eyebrow="Testimonials"
              title="Hear it from the founders we've helped"
              intro="Unscripted video reviews and written feedback from Pressiqa clients."
              action={<Button href="/client-testimonials/" variant="outline" size="sm">All testimonials</Button>}
            />
            <VideoTestimonials videos={testimonials.videos} />
            {homeQuotes.length > 0 && (
              <div className="mt-16 grid gap-px border border-line bg-line md:grid-cols-3">
                {homeQuotes.map((q) => (
                  <figure key={q.name + q.quote.slice(0, 20)} data-reveal className="flex flex-col bg-night p-7 md:p-9">
                    <span aria-hidden className="font-display text-[56px] leading-[0.5] text-gold/70">“</span>
                    <blockquote className="mt-4 text-[16px] leading-relaxed text-fg-2">{q.quote}</blockquote>
                    <figcaption className="mt-auto flex items-center gap-3 pt-7">
                      {q.image && (
                        <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-line-strong bg-surface">
                          <Img src={q.image} alt="" sizes="44px" className="object-cover object-top" />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block font-medium text-fg">{q.name}</span>
                        <span className="block truncate text-[12.5px] text-muted">{q.position}</span>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </Container>
        </Section>
      )}

      {/* h. Industry expertise */}
      {industryItems.length > 0 && (
        <Section tone="surface" id="industries">
          <Container>
            <SectionHead
              eyebrow="Industries"
              title={industrySection?.heading || "Strategic PR for every industry we cover"}
              intro={industrySection?.intro[0]}
              action={<Button href="/industries/" variant="outline" size="sm">All {industries.length} industries</Button>}
            />
            <ul data-reveal className="hairline-grid sm:grid-cols-2 lg:grid-cols-4 [&>*]:bg-surface">
              {industryItems.map((it) => (
                <li key={it.href}>
                  <Link href={it.href!} className="group relative isolate flex h-full min-h-[220px] flex-col p-7 transition-colors duration-500 hover:!bg-raised">
                    <SpotlightLayer />
                    {it.image && it.image.toLowerCase().endsWith(".svg") ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image} alt="" loading="lazy" className="size-7 opacity-70 brightness-0 invert transition-opacity group-hover:opacity-100" />
                    ) : (
                      <span aria-hidden className="size-1.5 rounded-full bg-gold" />
                    )}
                    <h3 className="mt-8 font-display text-[26px] leading-tight text-fg">{it.title}</h3>
                    {it.text[0] && <p className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-muted">{it.text[0]}</p>}
                    <ArrowIcon className="mt-auto size-5 pt-0 text-muted transition-all group-hover:translate-x-1 group-hover:text-accent-2" />
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {/* i. Insights */}
      {posts.length > 0 && (
        <Section id="insights">
          <Container>
            <SectionHead eyebrow="Insights" title="The latest on PR, press, and measurable growth" action={<Button href="/blog/" variant="outline" size="sm">All articles</Button>} />
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">
              {posts.slice(0, 3).map((p) => <PostCardView key={p.href} p={p} />)}
            </div>
          </Container>
        </Section>
      )}

      {/* j. FAQ */}
      <FaqSection faqs={faqs} />

      {/* k. Contact / lead generation */}
      <Section tone="surface" id="contact">
        <Container className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div data-reveal>
            <Eyebrow>Contact</Eyebrow>
            <Headline text="Tell us where you want to be seen" accentWords={3} reveal className="mt-6 text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.03] text-fg" />
            <p className="mt-6 max-w-md text-[16.5px] leading-relaxed text-muted">
              Share your goal and a PR strategist will reply within one business day with outlets, angles, and next steps.
            </p>
            <div className={cx("mt-10 grid gap-px border border-line bg-line", features.getFeatured && "sm:grid-cols-2")}>
              {features.getFeatured && (
                <Link href="/get-featured/" className="group bg-surface p-6 transition-colors hover:bg-raised">
                  <p className="font-display text-[22px] text-fg">Get Featured</p>
                  <p className="mt-1 text-[13.5px] text-muted">Apply with your story and target outlets.</p>
                  <ArrowIcon className="mt-5 text-gold transition-transform group-hover:translate-x-1" />
                </Link>
              )}
              <a href={`mailto:${settings.contact.email}`} className="group bg-surface p-6 transition-colors hover:bg-raised">
                <p className="font-display text-[22px] text-fg">Email us</p>
                <p className="mt-1 break-all text-[13.5px] text-muted">{settings.contact.email}</p>
                <ArrowIcon className="mt-5 text-gold transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
          <ContactForm compact services={services.map((s) => s.name)} email={settings.contact.email} className="bg-night" />
        </Container>
      </Section>

      {/* l. Final CTA */}
      <CtaBand />

      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "WebSite", "@id": `${site.url}/#website`, url: site.url, name: settings.brand.name, publisher: { "@id": `${site.url}/#organization` } },
          ...(faq ? [faq] : []),
        ]}
      />
    </>
  );
}
