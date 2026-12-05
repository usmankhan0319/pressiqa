import type { ReactNode } from "react";
import Link from "next/link";
import type { CaseCard, Faq, Stat } from "@/lib/content";
import { getFeatureToggles, getSettings, getShowcasePublications } from "@/lib/content";
import { CaseStudyCard } from "./cards";
import { Marquee } from "./Marquee";
import { CountUp } from "./motion";
import { AuroraBackdrop } from "./reactbits/AuroraBackdrop";
import { ShinyText } from "./reactbits/ShinyText";
import { ArrowIcon, Button, Container, Crumbs, Eyebrow, Headline, Img, Section, SectionHead, cx, formatStat } from "./ui";
export { CaseStudyCard, LinkCard, PostCardView } from "./cards";

/** Background layers shared by heroes: column guides, grain, one restrained navy/blue glow. */
export function HeroBackdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cx("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="columns-bg absolute inset-0" />
      <div className="hero-glow absolute -top-[30%] left-1/2 h-[80%] w-[110%] -translate-x-1/2" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-line" />
    </div>
  );
}

export function PageHero({ eyebrow, title, subtitle, image, imageAlt, stats, crumbs, children, accentWords = 3 }: {
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  image?: string | null;
  imageAlt?: string;
  stats?: Stat[];
  crumbs?: { label: string; href: string }[];
  children?: ReactNode;
  accentWords?: number;
}) {
  return (
    <section className="grain relative isolate overflow-hidden pb-16 pt-32 md:pb-24 md:pt-40">
      <HeroBackdrop />
      <Container className="relative">
        {crumbs && <Crumbs items={crumbs} className="mb-10" />}
        <div className={cx("grid items-center gap-12 lg:gap-16", image && "lg:grid-cols-[1.15fr_0.85fr]")}>
          <div className="animate-rise">
            {eyebrow && <Eyebrow className="mb-7">{eyebrow}</Eyebrow>}
            <Headline as="h1" text={title} accentWords={accentWords} className="text-[clamp(2.5rem,5.6vw,4.75rem)] leading-[1.0] text-fg" />
            {subtitle && <p className="mt-7 max-w-2xl text-[17.5px] leading-relaxed text-fg-2/85 text-pretty md:text-[18.5px]">{subtitle}</p>}
            {children ?? (
              <div className="mt-10 flex flex-wrap gap-3">
                <Button href="/get-featured/">Get Featured</Button>
                {/* On the case-studies index itself, jump to the list instead of linking to the same page. */}
                {crumbs?.at(-1)?.href === "/case-studies/" ? (
                  <Button href="#list" variant="outline">Browse case studies</Button>
                ) : (
                  <Button href="/case-studies/" variant="outline">Explore Our Work</Button>
                )}
              </div>
            )}
          </div>
          {image && (
            <figure className="relative animate-rise [animation-delay:140ms]">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[8px] border border-line-strong bg-surface sm:aspect-[5/4] lg:aspect-[4/5]">
                <Img src={image} alt={imageAlt ?? ""} priority sizes="(min-width:1024px) 460px, 100vw" className="object-cover" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/50 via-transparent to-transparent" />
              </div>
              <span aria-hidden className="absolute -left-3 -top-3 h-16 w-16 border-l border-t border-gold/60" />
              <span aria-hidden className="absolute -bottom-3 -right-3 h-16 w-16 border-b border-r border-gold/60" />
            </figure>
          )}
        </div>
        {stats && stats.length > 0 && <StatsRow stats={stats} className="mt-16 md:mt-20" />}
      </Container>
    </section>
  );
}

export function StatsRow({ stats, className, max = 4 }: { stats: Stat[]; className?: string; max?: number }) {
  const list = stats.slice(0, max);
  return (
    <dl
      className={cx(
        "hairline-grid grid-cols-2",
        list.length > 4 ? "md:grid-cols-3 xl:grid-cols-6" : list.length === 4 ? "md:grid-cols-4" : list.length === 3 ? "md:grid-cols-3" : "",
        className,
      )}
    >
      {list.map((s) => (
        <div key={s.label + s.value} className="flex flex-col-reverse justify-end gap-3 p-6 md:p-8">
          <dt className="text-[13px] leading-snug text-muted">{s.label}</dt>
          <dd className="font-display text-[clamp(2.2rem,4vw,3.4rem)] leading-none text-gold tabular-nums">
            <CountUp value={formatStat(s.value)} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * "Featured in" strip: verified showcase outlets only, as uniform wide-tracked sans wordmarks (no logo files).
 * Worded as client coverage, never as a partnership.
 */
export async function PublicationMarquee({ caption = "Publications where our clients have been featured", className }: { caption?: string; className?: string }) {
  const pubs = await getShowcasePublications();
  if (!pubs.length) return null;
  // Repeat the list so one half of the track always fills wide screens.
  const reps = Math.max(2, Math.ceil(12 / pubs.length));
  const track = Array.from({ length: reps }, () => pubs).flat();
  return (
    <section aria-label="Featured in" className={cx("border-y border-line bg-night-2 py-10 md:py-12", className)}>
      <Container>
        <p className="mb-8 text-center text-[11.5px] font-medium uppercase tracking-[0.24em] text-muted">{caption}</p>
      </Container>
      <ul className="sr-only">
        {pubs.map((p) => <li key={p.href}>{p.name}</li>)}
      </ul>
      <Marquee>
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center">
              {track.map((p, i) => (
                <span key={`${p.href}-${i}-${k}`} className="flex items-center">
                  <Link
                    href={p.href}
                    tabIndex={-1}
                    className="wordmark whitespace-nowrap px-8 font-sans text-[clamp(1.05rem,1.6vw,1.4rem)] font-semibold uppercase leading-none tracking-[0.22em] text-fg/45 transition-colors duration-500 hover:text-gold md:px-12"
                  >
                    {p.name}
                  </Link>
                  <span className="size-1 rounded-full bg-line-strong" />
                </span>
              ))}
            </div>
          ))}
      </Marquee>
    </section>
  );
}

/** `aside`: optional per-page copy (the CMS "faq-aside" section) for the "Still have a question?" panel. */
export function FaqSection({ faqs, title = "Frequently asked questions", eyebrow = "FAQ", aside }: { faqs: Faq[]; title?: string; eyebrow?: string; aside?: { title?: string; text?: string } | null }) {
  if (!faqs.length) return null;
  return (
    <Section id="faq">
      <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start" data-reveal>
          <Eyebrow>{eyebrow}</Eyebrow>
          <Headline text={title} reveal className="mt-6 text-[clamp(2.1rem,4vw,3.3rem)] leading-[1.04] text-fg" />
          <div className="mt-10 border-t border-line pt-8">
            <p className="font-display text-[26px] leading-tight text-fg">{aside?.title || "Still have a question?"}</p>
            <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">{aside?.text || "Send it to our team. We reply by email within one business day."}</p>
            <Button href="/contact-us/" variant="outline" size="sm" className="mt-6">Ask our team</Button>
          </div>
        </div>
        <div className="border-t border-line">
          {faqs.map((f, i) => (
            <details key={f.q} className="acc group border-b border-line" open={i === 0}>
              <summary className="flex items-start justify-between gap-6 py-6 text-[17px] font-medium leading-snug text-fg transition-colors hover:text-gold-2 md:text-[18px]">
                <span className="flex gap-5">
                  <span aria-hidden className="mt-[3px] font-display text-[15px] text-gold/80 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {f.q}
                </span>
                <span aria-hidden className="acc-icon grid size-8 shrink-0 place-items-center rounded-full border border-line-strong text-[18px] leading-none text-fg-2 transition-all duration-300">+</span>
              </summary>
              <p className="pb-7 pl-10 pr-12 text-[15.5px] leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </Section>
  );
}

/**
 * "Talk to PR Expert": the settings.contact.bookingUrl scheduling link (Calendly), opened in a new tab.
 * Falls back to /contact-us/ when no booking URL is set. Styled like <Button variant="outline">.
 */
export function BookingButton({ href, className }: { href?: string | null; className?: string }) {
  const url = href?.trim() || "/contact-us/";
  const external = /^https?:\/\//i.test(url);
  const cls = cx(
    "group relative inline-flex h-12 items-center justify-center gap-3 overflow-hidden rounded-[4px] border border-line-strong px-6 text-[15px] font-medium tracking-[-0.005em] text-fg transition-colors duration-300 hover:border-fg/60 hover:bg-white/[0.03]",
    className,
  );
  const inner = (
    <>
      <span className="relative">
        Talk to PR Expert
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </span>
      <ArrowIcon className="relative transition-transform duration-300 ease-out group-hover:translate-x-1" />
    </>
  );
  return external ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
  ) : (
    <Link href={url} className={cls}>{inner}</Link>
  );
}

/** Final call to action. Copy comes from settings.cta (finalTitle / finalButton). */
export async function CtaBand({ title, text }: { title?: string; text?: string }) {
  const [{ cta, stats, contact }, features] = await Promise.all([getSettings(), getFeatureToggles()]);
  // With Get Featured switched off the button leads to the contact page instead of a 404.
  const ctaHref = features.getFeatured ? "/get-featured/" : "/contact-us/";
  const heading = title ?? cta.finalTitle ?? "Ready to Make Your Brand Impossible to Ignore?";
  const clients = stats.find((s) => /client/i.test(s.label));
  return (
    <section className="grain relative isolate overflow-hidden border-t border-line py-28 md:py-40">
      <HeroBackdrop />
      <AuroraBackdrop />
      <Container className="relative text-center">
        <div data-reveal className="mx-auto max-w-4xl">
          <Eyebrow className="justify-center"><ShinyText>Start today</ShinyText></Eyebrow>
          <Headline text={heading} accentWords={3} reveal className="mt-8 text-[clamp(2.6rem,6.4vw,5.6rem)] leading-[0.98] text-fg" />
          <p className="mx-auto mt-8 max-w-xl text-[17px] leading-relaxed text-fg-2/80">
            {text ??
              `${clients ? `${clients.value} founders and brands` : "Founders and brands"} have turned their story into coverage that brings leads, partners, and investors. Tell us your goal and we'll map the outlets.`}
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-3">
            <Button href={ctaHref} magnetic>{cta.finalButton ?? "Start Your PR Journey"}</Button>
            <BookingButton href={contact.bookingUrl} />
          </div>
        </div>
      </Container>
    </section>
  );
}

export async function CaseGrid({ cases, title = "Results that speak for themselves", intro, eyebrow = "Case studies" }: { cases: CaseCard[]; title?: string; intro?: string; eyebrow?: string }) {
  if (!cases.length || !(await getFeatureToggles()).caseStudies) return null;
  return (
    <Section>
      <Container>
        <SectionHead
          eyebrow={eyebrow}
          title={title}
          intro={intro ?? "The clients we have worked with, the features they earned, and the growth that followed."}
          action={<Button href="/case-studies/" variant="ghost">All case studies</Button>}
        />
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {cases.slice(0, 6).map((c) => <CaseStudyCard key={c.href} c={c} />)}
        </div>
      </Container>
    </Section>
  );
}
