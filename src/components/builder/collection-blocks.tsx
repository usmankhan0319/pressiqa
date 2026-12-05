/**
 * Builder blocks that render CMS collections: servicesGrid, testimonials, publications,
 * caseStudies, faq, blogShowcase, contactForm. Every list comes from the cached public loaders in
 * src/lib/content.ts, so only published/approved/verified entities can appear, whatever ids an
 * editor stored in the block.
 */
import Link from "next/link";
import type { CaseCard, PostCard, PubRef, Review } from "@/lib/content";
import { getFaqs, getFaqsByIds, getPublicForm, getShowcasePublications, getTestimonials, listCaseStudies, listPosts, listPublications, listServices } from "@/lib/content";
import type { Block } from "@/lib/cms/page-builder";
import { ContactForm } from "../ContactForm";
import { CaseStudyCard, LinkCard, PostCardView, PublicationMarquee } from "../blocks";
import { ServicesList, type HomeService } from "../home/ServicesList";
import { Button, Eyebrow, Img, SectionHead, cx, formatStat, iconFor } from "../ui";
import { VideoTestimonials } from "../VideoTestimonials";
import { BuilderForm } from "./BuilderForm";
import type { BlockCtx } from "./content-blocks";
import { BlockContainer, BlockSection, isLight } from "./style";

type B<T extends Block["type"]> = Extract<Block, { type: T }>;

/** Entities in the order the editor picked them; unknown or unpublished ids are dropped. */
function inOrder<T extends { id?: string }>(all: T[], ids: string[]): T[] {
  const byId = new Map(all.map((x) => [x.id, x]));
  return ids.map((id) => byId.get(id)).filter((x): x is T => !!x);
}

function Head({ title, intro, style, action }: { title: string | null | undefined; intro?: string | null; style: Block["style"]; action?: React.ReactNode }) {
  if (!title) return null;
  return <SectionHead title={title} intro={intro ?? undefined} center={style.align === "center"} light={isLight(style)} action={action} />;
}

/* ───────── services ───────── */

export async function ServicesGridBlock({ block }: { block: B<"servicesGrid">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const all = await listServices();
  const list = p.serviceIds === "all" ? all : inOrder(all, p.serviceIds);
  if (!list.length) return null;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style}>
        <Head title={p.heading} intro={p.intro} style={style} action={p.serviceIds === "all" ? undefined : <Button href="/services/" variant="outline" size="sm">All {all.length} services</Button>} />
        {p.layout === "list" ? (
          <ServicesList items={list.map<HomeService>((s) => ({ label: s.name, href: s.href, text: s.summary, image: s.image, icon: s.icon || iconFor(s.href) }))} />
        ) : (
          <div data-reveal className="hairline-grid sm:grid-cols-2 lg:grid-cols-3">
            {list.map((s, i) => (
              <LinkCard key={s.href} href={s.href} title={s.name} text={s.summary} image={s.image} index={i} />
            ))}
          </div>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── testimonials ───────── */

function Quotes({ quotes, carousel }: { quotes: Review[]; carousel: boolean }) {
  return (
    <div
      className={cx(
        carousel ? "-mx-5 flex snap-x snap-mandatory gap-px overflow-x-auto border-y border-line bg-line px-5 sm:mx-0 sm:px-0 [&>*]:w-[85%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[45%] lg:[&>*]:w-[32%]" : "grid gap-px border border-line bg-line md:grid-cols-3",
        "mt-16 first:mt-0",
      )}
      {...(carousel ? { tabIndex: 0, role: "region", "aria-label": "Client quotes" } : {})}
    >
      {quotes.map((q) => (
        <figure key={q.id ?? q.name + q.quote.slice(0, 20)} data-reveal className="flex flex-col bg-night p-7 md:p-9">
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
  );
}

export async function TestimonialsBlock({ block }: { block: B<"testimonials">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const { videos, quotes } = await getTestimonials();
  const auto = p.testimonialIds === "auto";
  const v = p.mode === "quotes" ? [] : (auto ? videos : inOrder(videos, p.testimonialIds as string[])).slice(0, p.limit);
  const q =
    p.mode === "videos"
      ? []
      : (auto ? quotes.filter((x) => x.quote.length >= 90 && x.quote.length <= 330) : inOrder(quotes, p.testimonialIds as string[])).slice(0, auto && p.mode === "both" ? Math.min(3, p.limit) : p.limit);
  if (!v.length && !q.length) return null;
  const carousel = style.layout !== "grid";
  return (
    <BlockSection style={style} className="overflow-hidden">
      <BlockContainer style={style}>
        <Head title={p.heading} style={style} action={<Button href="/client-testimonials/" variant="outline" size="sm">All testimonials</Button>} />
        {v.length > 0 && <VideoTestimonials videos={v} layout={carousel ? "scroll" : "grid"} />}
        {q.length > 0 && <Quotes quotes={q} carousel={carousel && q.length > 3} />}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── publications ───────── */

function Wordmarks({ pubs, caption }: { pubs: PubRef[]; caption: string }) {
  const reps = Math.max(2, Math.ceil(12 / pubs.length));
  const track = Array.from({ length: reps }, () => pubs).flat();
  return (
    <>
      <p className="mb-8 text-center text-[11.5px] font-medium uppercase tracking-[0.24em] text-muted">{caption}</p>
      <ul className="sr-only">
        {pubs.map((p) => <li key={p.href}><Link href={p.href}>{p.name}</Link></li>)}
      </ul>
      <div aria-hidden className="marquee-mask group/mq -mx-5 overflow-hidden sm:-mx-8 lg:-mx-10">
        <div className="flex w-max animate-marquee items-center [animation-duration:70s] group-hover/mq:[animation-play-state:paused]">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center">
              {track.map((p, i) => (
                <span key={`${p.href}-${i}-${k}`} className="flex items-center">
                  <span className="wordmark whitespace-nowrap px-8 font-display text-[clamp(1.6rem,2.6vw,2.25rem)] leading-none text-fg/40 md:px-12">{p.name}</span>
                  <span className="size-1 rounded-full bg-line-strong" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export async function PublicationsBlock({ block }: { block: B<"publications">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const caption = p.caption || p.heading || "Publications where our clients have been featured";
  // Default showcase marquee: the exact component the hand-built pages use.
  if (p.source === "showcase" && p.layout === "marquee" && style.background === "none") return <PublicationMarquee caption={caption} />;
  const pubs: PubRef[] =
    p.source === "showcase"
      ? await getShowcasePublications()
      : inOrder(
          (await listPublications()).map((x) => ({ id: x.id, name: x.name, href: x.href })),
          p.publicationIds,
        );
  if (!pubs.length) return null;
  return (
    <BlockSection style={style} label="Featured in" className={cx(style.background === "none" && "border-y border-line bg-night-2")}>
      <BlockContainer style={style}>
        {p.layout === "marquee" ? (
          <Wordmarks pubs={pubs} caption={caption} />
        ) : (
          <>
            <p className="mb-8 text-center text-[11.5px] font-medium uppercase tracking-[0.24em] text-muted">{caption}</p>
            <ul className="hairline-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {pubs.map((x) => (
                <li key={x.href}>
                  <Link href={x.href} className="grid min-h-[110px] place-items-center p-6 text-center font-display text-[clamp(1.3rem,2vw,1.8rem)] leading-none text-fg/60 transition-colors duration-500 hover:text-gold">
                    {x.name}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── case studies ───────── */

function Editorial({ cases }: { cases: CaseCard[] }) {
  const [lead, ...rest] = cases;
  return (
    <div className="grid gap-8 text-left lg:grid-cols-[1.35fr_1fr] lg:gap-10">
      <Link href={lead.href} data-reveal className="pq-hover group relative flex flex-col overflow-hidden rounded-[8px] border border-line-strong bg-surface">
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
          {lead.publications.length > 0 && <p className="mt-8 text-[13px] text-muted">Featured in <span className="text-fg-2">{lead.publications.join(", ")}</span></p>}
        </div>
      </Link>
      {rest.length > 0 && (
        <div className="grid gap-8">
          {rest.map((c) => (
            <Link key={c.href} href={c.href} data-reveal className="pq-hover group grid grid-cols-[0.8fr_1fr] overflow-hidden rounded-[8px] border border-line bg-night transition-colors duration-500 hover:border-line-strong hover:bg-surface sm:grid-cols-[0.7fr_1fr]">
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
      )}
    </div>
  );
}

export async function CaseStudiesBlock({ block }: { block: B<"caseStudies">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const all = await listCaseStudies();
  const featured = all.filter((c) => c.featured);
  const picked = p.caseStudyIds === "featured" ? (featured.length >= 3 ? featured : [...featured, ...all.filter((c) => !c.featured)]) : inOrder(all, p.caseStudyIds);
  const editorial = p.layout === "editorial";
  const list = picked.slice(0, editorial ? Math.min(3, p.limit) : p.limit);
  if (!list.length) return null;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style}>
        <Head title={p.heading} intro={p.intro} style={style} action={<Button href="/case-studies/" variant="outline" size="sm">All case studies</Button>} />
        {editorial ? (
          <Editorial cases={list} />
        ) : (
          <div className="grid gap-x-6 gap-y-12 text-left sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => <CaseStudyCard key={c.href} c={c} />)}
          </div>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── FAQ ───────── */

export async function FaqBlock({ block, ctx }: { block: B<"faq">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const faqs =
    p.source === "selected" ? await getFaqsByIds(p.faqIds) : p.source === "global" ? await getFaqs("global", null) : ctx.pageId ? await getFaqs("page", ctx.pageId) : [];
  if (!faqs.length) return null;
  const title = p.heading || "Frequently asked questions";
  const items = (
    <div className="border-t border-line text-left">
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
  );
  if (style.layout === "accordion") {
    return (
      <BlockSection style={style}>
        <BlockContainer style={style.width === "default" ? { ...style, width: "narrow" } : style}>
          <SectionHead eyebrow="FAQ" title={title} center={style.align === "center"} light={isLight(style)} />
          {items}
        </BlockContainer>
      </BlockSection>
    );
  }
  return (
    <BlockSection style={style}>
      <BlockContainer style={style} className="grid gap-12 text-left lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start" data-reveal>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="font-display mt-6 text-balance text-[clamp(2.1rem,4vw,3.3rem)] leading-[1.04] text-fg">{title}</h2>
          <div className="mt-10 border-t border-line pt-8">
            <p className="font-display text-[26px] leading-tight text-fg">Still have a question?</p>
            <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-muted">Send it to our team. We reply by email within one business day.</p>
            <Button href="/contact-us/" variant="outline" size="sm" className="mt-6">Ask our team</Button>
          </div>
        </div>
        {items}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── blog ───────── */

export async function BlogShowcaseBlock({ block }: { block: B<"blogShowcase">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const all = await listPosts();
  const posts: PostCard[] = (
    p.source === "selected" ? inOrder(all, p.postIds) : p.source === "category" ? all.filter((x) => x.categoryId === p.categoryId) : all
  ).slice(0, p.limit);
  if (!posts.length) return null;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style}>
        <Head title={p.heading} style={style} action={<Button href="/blog/" variant="outline" size="sm">All articles</Button>} />
        {style.layout === "list" ? (
          <ul className="divide-y divide-line border-y border-line text-left">
            {posts.map((x) => (
              <li key={x.href}>
                <Link href={x.href} className="group grid gap-2 py-7 md:grid-cols-[180px_1fr_auto] md:items-baseline md:gap-8">
                  <span className="text-[12px] text-muted">
                    {x.category && <span className="mr-3 font-semibold uppercase tracking-[0.16em] text-gold">{x.category}</span>}
                    {x.dateLabel}
                  </span>
                  <span className="font-display text-[clamp(1.4rem,2.4vw,1.9rem)] leading-[1.15] text-fg transition-colors group-hover:text-gold-2">{x.title}</span>
                  <span className="text-[13px] text-muted">{x.readTime}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid gap-x-8 gap-y-14 text-left md:grid-cols-3">
            {posts.map((x) => <PostCardView key={x.href} p={x} />)}
          </div>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── form ───────── */

export async function ContactFormBlock({ block, ctx }: { block: B<"contactForm">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const [form, services] = await Promise.all([getPublicForm(p.formId), listServices()]);
  const email = ctx.settings.contact.email;
  // No published builder form yet (or the id points at a draft): fall back to the legacy contact form.
  const formEl = form ? (
    <BuilderForm form={form} email={email} className="bg-night text-left" />
  ) : p.formId ? null : (
    <ContactForm compact services={services.map((s) => s.name)} email={email} className="bg-night text-left" />
  );
  if (!formEl) return null;
  const split = style.layout !== "stacked";
  return (
    <BlockSection style={{ ...style, background: style.background === "none" ? "surface" : style.background }} label={p.heading ?? form?.name ?? "Contact"}>
      <BlockContainer style={style} className={cx(split ? "grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20" : "mx-auto max-w-3xl")}>
        {(p.heading || p.text) && (
          <div data-reveal className={cx(!split && "mb-12", !split && style.align === "center" && "text-center")}>
            <Eyebrow>Contact</Eyebrow>
            {p.heading && <h2 className={cx("font-display mt-6 text-balance text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.03]", isLight(style) ? "text-night" : "text-fg")}>{p.heading}</h2>}
            {p.text && <p className="mt-6 max-w-md text-[16.5px] leading-relaxed text-muted">{p.text}</p>}
            {ctx.settings.contact.bookingUrl && (
              <Button href={ctx.settings.contact.bookingUrl} variant="outline" className="mt-8">Talk to a PR expert</Button>
            )}
          </div>
        )}
        {formEl}
      </BlockContainer>
    </BlockSection>
  );
}
