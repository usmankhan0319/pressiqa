import type { Metadata } from "next";
import Link from "next/link";
import { FaqSection, HeroBackdrop, PublicationMarquee } from "@/components/blocks";
import { ContactForm } from "@/components/ContactForm";
import { JsonLd, breadcrumbLd, faqLd, pageMetadata } from "@/components/seo";
import { ArrowIcon, Container, Crumbs, Eyebrow, Headline, Section, SectionHead } from "@/components/ui";
import { getFeatureToggles, getSettings, listServices, requirePage } from "@/lib/content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata(await requirePage("/contact-us/"));
}

const steps = [
  ["Tell us your goal", "A few lines about you and what you want coverage to achieve."],
  ["Get a media plan", "We reply within one business day with outlets, angles, and next steps."],
  ["Approve and go live", "You review and approve every piece of content before it is published."],
];

export default async function Contact() {
  const [page, settings, services, { getFeatured }] = await Promise.all([requirePage("/contact-us/"), getSettings(), listServices(), getFeatureToggles()]);
  const { team, offices, email, phone } = settings.contact;
  const crumbs = [{ label: "Contact", href: "/contact-us/" }];
  const faq = faqLd(page.faqs);
  return (
    <>
      <section className="grain relative isolate overflow-hidden pb-20 pt-32 md:pb-28 md:pt-40">
        <HeroBackdrop />
        <Container className="relative">
          <Crumbs items={crumbs} className="mb-10" />
          <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
            <div className="animate-rise">
              <Eyebrow>{page.eyebrow ?? "Contact us"}</Eyebrow>
              <Headline as="h1" text={page.title} accentWords={2} className="mt-7 text-[clamp(2.5rem,5vw,4.3rem)] leading-[1.02] text-fg" />
              {page.subtitle && <p className="mt-7 max-w-md text-[17px] leading-relaxed text-fg-2/85">{page.subtitle}</p>}
              <ol className="mt-12 border-t border-line">
                {steps.map(([t, d], i) => (
                  <li key={t} className="flex gap-5 border-b border-line py-5">
                    <span className="font-display text-[26px] leading-none text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block font-medium text-fg">{t}</span>
                      <span className="mt-1 block text-[14.5px] leading-relaxed text-muted">{d}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <div className="mt-10 space-y-2 text-[15px]">
                <p className="text-muted">Prefer email? <a href={`mailto:${email}`} className="link-draw text-fg hover:text-gold">{email}</a></p>
                {phone && <p className="text-muted">Phone: <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="link-draw text-fg hover:text-gold">{phone}</a></p>}
                {getFeatured && (
                <p className="text-muted">
                  Want press in a specific outlet?{" "}
                  <Link href="/get-featured/" className="inline-flex items-center gap-1 text-gold hover:text-gold-2">Apply to get featured <ArrowIcon className="size-3.5" /></Link>
                </p>
                )}
              </div>
            </div>
            <div id="book" className="animate-rise scroll-mt-28 [animation-delay:140ms]">
              <ContactForm services={services.map((s) => s.name)} email={email} />
            </div>
          </div>
        </Container>
      </section>

      <PublicationMarquee />

      {team.length > 0 && (
        <Section>
          <Container>
            <SectionHead eyebrow="Our team" title="Talk to the right person directly" />
            <ul className="hairline-grid sm:grid-cols-2 lg:grid-cols-4">
              {team.map((m) => (
                <li key={m.email}>
                  <a href={`mailto:${m.email}`} className="group flex h-full flex-col p-7 transition-colors duration-500 hover:bg-surface">
                    <p className="eyebrow">{m.dept}</p>
                    <p className="mt-8 font-display text-[26px] leading-tight text-fg">{m.name}</p>
                    <p className="mt-1 text-[14px] text-muted">{m.role}</p>
                    <p className="mt-auto pt-8 text-[14.5px] text-fg-2 transition-colors group-hover:text-accent-2">{m.email}</p>
                  </a>
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      )}

      {offices.length > 0 && (
        <Section tone="surface">
          <Container>
            <SectionHead eyebrow="Offices" title="An international PR network with global reach" />
            <div className="hairline-grid md:grid-cols-3 [&>*]:bg-surface">
              {offices.map((o) => (
                <address key={o.city} className="p-8 not-italic md:p-10">
                  <p className="font-display text-[34px] leading-none text-fg">{o.city}</p>
                  <p className="mt-2 text-[12px] font-medium uppercase tracking-[0.18em] text-gold">{o.country}</p>
                  <p className="mt-8 text-[15px] leading-relaxed text-fg-2">{o.address}</p>
                </address>
              ))}
            </div>
          </Container>
        </Section>
      )}
      <FaqSection faqs={page.faqs} />
      <JsonLd data={[breadcrumbLd(crumbs), ...(faq ? [faq] : [])]} />
    </>
  );
}
