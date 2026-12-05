/**
 * Builder blocks with editor-written content: hero, textImage, gallery, stats, timeline, cta,
 * logoShowcase, richText. Server components built from the existing design-system pieces so a
 * builder page looks like the hand-built pages. All text is rendered escaped by React; the only
 * HTML is richText.html, sanitized on write and again by parseBlocksSafe on read.
 */
import Link from "next/link";
import type { CaseCard, SiteSettings } from "@/lib/content";
import { listCaseStudies } from "@/lib/content";
import type { Block } from "@/lib/cms/page-builder";
import { StatsRow } from "../blocks";
import { HeroStack, type StackCard } from "../home/HeroStack";
import { Timeline } from "../home/Timeline";
import { CountUp, Stagger, StaggerItem } from "../motion";
import { Button, Eyebrow, Img, SectionHead, cx, formatStat } from "../ui";
import { AccentText, BlockContainer, BlockSection, isLight } from "./style";

type B<T extends Block["type"]> = Extract<Block, { type: T }>;
export type BlockCtx = { pageId: string | null; settings: SiteSettings; headingLevel: "h1" | "h2"; first: boolean };

function Ctas({ primary, secondary, className, light }: { primary: B<"hero">["props"]["primaryCta"]; secondary: B<"hero">["props"]["secondaryCta"]; className?: string; light?: boolean }) {
  if (!primary && !secondary) return null;
  return (
    <div className={cx("flex flex-wrap gap-3", className)}>
      {primary && <Button href={primary.href} variant={light ? "dark" : "primary"}>{primary.label}</Button>}
      {secondary && <Button href={secondary.href} variant="outline">{secondary.label}</Button>}
    </div>
  );
}

const stackCard = (c: CaseCard): StackCard => ({
  href: c.href,
  name: c.name,
  role: c.role,
  portrait: c.portrait,
  stat: c.stats[0] ?? null,
  outlets: c.publications,
  category: c.category,
});

/* ───────── hero ───────── */

export async function HeroBlock({ block, ctx }: { block: B<"hero">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const H = ctx.headingLevel;
  const split = style.layout !== "stacked" && p.visual !== "none";
  const center = style.align === "center" || style.layout === "stacked";
  let cards: StackCard[] = [];
  if (p.visual === "case-cards") {
    const all = await listCaseStudies();
    const picked = p.caseStudyIds.length
      ? p.caseStudyIds.map((id) => all.find((c) => c.id === id)).filter((c): c is CaseCard => !!c)
      : [...all.filter((c) => c.featured), ...all.filter((c) => !c.featured)];
    cards = picked.slice(0, 3).map(stackCard);
  }
  return (
    <BlockSection
      style={{ ...style, background: style.background === "none" ? "accent-glow" : style.background }}
      className={cx(ctx.first && "pt-28! md:pt-36!", "lg:min-h-[80svh]")}
    >
      <BlockContainer style={style} className={cx("grid items-center gap-10", split && "lg:grid-cols-[1.15fr_0.85fr] lg:gap-6")}>
        <div className={cx("pt-6 lg:pt-10", center && !split && "mx-auto max-w-4xl text-center")}>
          {p.eyebrow && (
            <Stagger>
              <StaggerItem>
                <Eyebrow className={cx(center && !split && "justify-center")}>{p.eyebrow}</Eyebrow>
              </StaggerItem>
            </Stagger>
          )}
          <H className={cx("font-display mt-8 text-[clamp(2.9rem,6.2vw,5.6rem)] leading-[0.96] text-balance", isLight(style) ? "text-night" : "text-fg")}>
            <span className="line-in">
              <span style={{ animationDelay: "120ms" }}>
                <AccentText text={p.heading} accent={p.accentWords} />
              </span>
            </span>
          </H>
          <Stagger delay={0.45}>
            {p.text && (
              <StaggerItem>
                <p className={cx("mt-8 max-w-xl text-[18px] leading-relaxed md:text-[19px]", center && !split && "mx-auto", isLight(style) ? "text-ink/70" : "text-fg-2/85")}>{p.text}</p>
              </StaggerItem>
            )}
            {(p.primaryCta || p.secondaryCta) && (
              <StaggerItem>
                <Ctas primary={p.primaryCta} secondary={p.secondaryCta} className={cx("mt-10", center && !split && "justify-center")} light={isLight(style)} />
              </StaggerItem>
            )}
          </Stagger>
        </div>
        {p.visual === "case-cards" && cards.length > 0 && <HeroStack cards={cards} />}
        {p.visual === "image" && p.image && (
          <figure className={cx("relative animate-rise [animation-delay:140ms]", !split && "mx-auto mt-12 w-full max-w-4xl")}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[8px] border border-line-strong bg-surface sm:aspect-[5/4] lg:aspect-[4/5]">
              <Img src={p.image.src} alt={p.image.alt} priority={ctx.first} sizes="(min-width:1024px) 460px, 100vw" className="object-cover" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/50 via-transparent to-transparent" />
            </div>
            <span aria-hidden className="absolute -left-3 -top-3 h-16 w-16 border-l border-t border-gold/60" />
            <span aria-hidden className="absolute -bottom-3 -right-3 h-16 w-16 border-b border-r border-gold/60" />
          </figure>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── text + image ───────── */

export function TextImageBlock({ block }: { block: B<"textImage">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const img = p.image;
  const split = style.layout !== "stacked" && !!img;
  const light = isLight(style);
  return (
    <BlockSection style={style}>
      <BlockContainer style={style} className={cx("grid items-center gap-12 lg:gap-20", split && "lg:grid-cols-2", split && p.imageSide === "left" && "lg:[&>*:first-child]:order-2")}>
        <div data-reveal className={cx(!split && "mx-auto max-w-3xl", !split && style.align === "center" && "text-center")}>
          {p.eyebrow && <Eyebrow className="mb-6">{p.eyebrow}</Eyebrow>}
          <h2 className={cx("font-display text-balance text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.05]", light ? "text-night" : "text-fg")}>{p.heading}</h2>
          {p.paragraphs.length > 0 && (
            <div className={cx("mt-7 space-y-4 text-[16px] leading-relaxed", light ? "text-ink/70" : "text-muted")}>
              {p.paragraphs.map((t, i) => <p key={i}>{t}</p>)}
            </div>
          )}
          {p.cta && <Button href={p.cta.href} variant="outline" className="mt-9">{p.cta.label}</Button>}
        </div>
        {img && (
          <div data-reveal className={cx("relative aspect-[5/4] overflow-hidden rounded-[8px] border border-line bg-surface", !split && "mx-auto w-full max-w-4xl")}>
            <Img src={img.src} alt={img.alt} sizes="(min-width:1024px) 600px, 100vw" className="object-cover" data-parallax />
          </div>
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── gallery ───────── */

const COLS: Record<number, string> = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" };
const MASONRY: Record<number, string> = { 2: "sm:columns-2", 3: "sm:columns-2 lg:columns-3", 4: "sm:columns-2 lg:columns-4" };

export function GalleryBlock({ block }: { block: B<"gallery">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const masonry = style.layout === "masonry";
  return (
    <BlockSection style={style} label={block.name ?? "Gallery"}>
      <BlockContainer style={style}>
        <ul className={masonry ? cx("gap-6 [&>li]:mb-6", MASONRY[p.columns]) : cx("grid gap-6", COLS[p.columns])}>
          {p.images.map((im, i) => (
            <li key={`${im.src}-${i}`} data-reveal className="break-inside-avoid">
              <figure>
                <div className={cx("relative overflow-hidden rounded-[6px] border border-line bg-surface", !masonry && "aspect-[var(--image-ratio,4/3)]")}>
                  {masonry ? (
                    <Img src={im.src} alt={im.alt} fill={false} width={800} height={600} sizes="(min-width:1024px) 400px, 100vw" className="h-auto w-full" />
                  ) : (
                    <Img src={im.src} alt={im.alt} sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="object-cover" />
                  )}
                </div>
                {im.caption && <figcaption className="mt-3 text-[13px] text-muted">{im.caption}</figcaption>}
              </figure>
            </li>
          ))}
        </ul>
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── stats ───────── */

export function StatsBlock({ block, ctx }: { block: B<"stats">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const items = p.source === "custom" ? p.items : ctx.settings.stats;
  if (!items.length) return null;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style}>
        {p.heading && <SectionHead title={p.heading} center={style.align === "center"} light={isLight(style)} />}
        {style.layout === "grid" ? (
          <dl data-reveal className="hairline-grid grid-cols-2 md:grid-cols-3 [&>*]:bg-surface">
            {items.map((s) => (
              <div key={s.label + s.value} className="flex flex-col-reverse justify-end gap-4 p-7 md:p-10">
                <dt className="text-[14px] text-muted">{s.label}</dt>
                <dd className="font-display text-[clamp(3rem,6.4vw,5.6rem)] leading-[0.9] text-gold tabular-nums">
                  <CountUp value={formatStat(s.value)} />
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <StatsRow stats={items} max={12} />
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── timeline ───────── */

export function TimelineBlock({ block }: { block: B<"timeline">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style}>
        {p.heading && <SectionHead title={p.heading} center={style.align === "center"} light={isLight(style)} />}
        {style.layout === "vertical" ? (
          <ol className="relative mx-auto max-w-3xl border-l border-line-strong pl-10 text-left">
            {p.steps.map((s, i) => (
              <li key={i} data-reveal className="relative pb-12 last:pb-0">
                <span aria-hidden className="absolute -left-[45px] top-1 size-[9px] rounded-full border border-gold bg-night" />
                <span className="font-display text-[15px] text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-[27px] leading-[1.1] text-fg">{s.title}</h3>
                {s.text && <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.text}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <Timeline steps={p.steps.map((s) => ({ title: s.title, text: s.text ?? "" }))} />
        )}
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── call to action ───────── */

export function CtaBlock({ block, ctx }: { block: B<"cta">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const primary = p.primaryCta;
  // A secondary button pointing at the contact page goes to the booking link when one is set.
  const booking = ctx.settings.contact.bookingUrl;
  const secondary = p.secondaryCta && booking && /^\/contact-us\/?$/.test(p.secondaryCta.href) ? { ...p.secondaryCta, href: booking } : p.secondaryCta;
  if (style.layout === "card") {
    return (
      <BlockSection style={style}>
        <BlockContainer style={style}>
          <div data-reveal className="pq-card grain relative isolate overflow-hidden rounded-[8px] border border-line-strong bg-surface p-8 md:p-14">
            <div className={cx("max-w-3xl", style.align === "center" && "mx-auto text-center")}>
              <h2 className="font-display text-balance text-[clamp(2.2rem,4.4vw,3.6rem)] leading-[1.03] text-fg">{p.heading}</h2>
              {p.text && <p className={cx("mt-6 max-w-xl text-[16.5px] leading-relaxed text-muted", style.align === "center" && "mx-auto")}>{p.text}</p>}
              <Ctas primary={primary} secondary={secondary} className={cx("mt-10", style.align === "center" && "justify-center")} />
            </div>
          </div>
        </BlockContainer>
      </BlockSection>
    );
  }
  return (
    <BlockSection style={{ ...style, background: style.background === "none" ? "accent-glow" : style.background }} className="border-t border-line">
      <BlockContainer style={style} className={cx(style.align !== "left" && "text-center")}>
        <div data-reveal className={cx("max-w-4xl", style.align !== "left" && "mx-auto")}>
          <Eyebrow className={cx(style.align !== "left" && "justify-center")}>Start today</Eyebrow>
          <h2 className={cx("font-display mt-8 text-balance text-[clamp(2.6rem,6.4vw,5.6rem)] leading-[0.98]", isLight(style) ? "text-night" : "text-fg")}>{p.heading}</h2>
          {p.text && <p className={cx("mt-8 max-w-xl text-[17px] leading-relaxed text-fg-2/80", style.align !== "left" && "mx-auto")}>{p.text}</p>}
          <Ctas primary={primary} secondary={secondary} className={cx("mt-12", style.align !== "left" && "justify-center")} light={isLight(style)} />
        </div>
      </BlockContainer>
    </BlockSection>
  );
}

/* ───────── logos ───────── */

function Logo({ l }: { l: B<"logoShowcase">["props"]["logos"][number] }) {
  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={l.src} alt={l.alt} loading="lazy" decoding="async" className="h-10 w-auto max-w-[160px] object-contain opacity-70 transition-opacity duration-500 hover:opacity-100" />
  );
  if (!l.href) return img;
  const external = l.href.startsWith("http");
  return (
    <Link href={l.href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="inline-flex">
      {img}
    </Link>
  );
}

export function LogoShowcaseBlock({ block }: { block: B<"logoShowcase">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  const heading = p.heading && <p className="mb-8 text-center text-[11.5px] font-medium uppercase tracking-[0.24em] text-muted">{p.heading}</p>;
  if (style.layout === "grid") {
    return (
      <BlockSection style={style} label={p.heading ?? "Logos"}>
        <BlockContainer style={style}>
          {heading}
          <ul className="hairline-grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {p.logos.map((l, i) => (
              <li key={`${l.src}-${i}`} className="grid min-h-[120px] place-items-center p-6">
                <Logo l={l} />
              </li>
            ))}
          </ul>
        </BlockContainer>
      </BlockSection>
    );
  }
  const reps = Math.max(2, Math.ceil(10 / p.logos.length));
  const track = Array.from({ length: reps }, () => p.logos).flat();
  return (
    <BlockSection style={style} label={p.heading ?? "Logos"} className="border-y border-line bg-night-2">
      <BlockContainer style={style}>{heading}</BlockContainer>
      <ul className="sr-only">
        {p.logos.map((l, i) => <li key={i}>{l.alt}</li>)}
      </ul>
      <div aria-hidden className="marquee-mask group/mq overflow-hidden">
        <div className="flex w-max animate-marquee items-center [animation-duration:60s] group-hover/mq:[animation-play-state:paused]">
          {[0, 1].map((k) => (
            <div key={k} className="flex items-center">
              {track.map((l, i) => (
                <span key={`${k}-${i}`} className="px-8 md:px-12 [&_a]:pointer-events-none" tabIndex={-1}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.src} alt="" loading="lazy" decoding="async" className="h-10 w-auto max-w-[160px] object-contain opacity-60" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </BlockSection>
  );
}

/* ───────── rich text ───────── */

export function RichTextBlock({ block }: { block: B<"richText">; ctx: BlockCtx }) {
  const { props: p, style } = block;
  return (
    <BlockSection style={style}>
      <BlockContainer style={style.layout === "wide" ? style : { ...style, width: "narrow" }}>
        {/* Sanitized with the rich-text allow-list on write and again when the blocks are parsed. */}
        <div className="prose-press text-left" dangerouslySetInnerHTML={{ __html: p.html }} />
      </BlockContainer>
    </BlockSection>
  );
}
