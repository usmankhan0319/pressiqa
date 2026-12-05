import type { ReactNode } from "react";
import type { CaseCard, Item, PostCard, Review, Section as SectionData } from "@/lib/content";
import { listCaseStudies, listPosts } from "@/lib/content";
import { StatsRow } from "./blocks";
import { CaseStudyCard, LinkCard, PostCardView } from "./cards";
import { Button, Container, Eyebrow, Headline, Img, Section, SectionHead, cx } from "./ui";

const statLead = /^([$]?\d[\d.,]*\s?(%|x|X|M|K|k|\+)?)\s+(.*)$/;

/** Section icons from the CMS are dark SVGs drawn for light pages; render them as light silhouettes. */
function Icon({ src }: { src: string | null }) {
  return (
    <span className="relative mb-7 grid size-11 place-items-center rounded-[6px] border border-line-strong">
      {src && src.toLowerCase().endsWith(".svg") ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-5 opacity-80 brightness-0 invert" loading="lazy" />
      ) : (
        <span className="size-1.5 rounded-full bg-gold" />
      )}
    </span>
  );
}

function Paragraphs({ items, className }: { items: string[]; className?: string }) {
  return (
    <div className={cx("space-y-4 text-[16px] leading-relaxed text-muted", className)}>
      {items.map((t, i) =>
        // Short lines without end punctuation are sub-headings that the source marked up as bold text.
        t.length < 48 && !/[.!?:,]$/.test(t) && items.length > 2 ? (
          <p key={i} className="!mt-6 font-medium text-fg">{t}</p>
        ) : (
          <p key={i}>{t}</p>
        ),
      )}
    </div>
  );
}

function SplitText({ s, flip }: { s: SectionData; flip?: boolean }) {
  const img = s.images[0];
  return (
    <Container className={cx("grid items-center gap-12 lg:gap-20", img && "lg:grid-cols-2", img && flip && "lg:[&>*:first-child]:order-2")}>
      {img && (
        <div data-reveal className="relative aspect-[5/4] overflow-hidden rounded-[8px] border border-line bg-surface">
          <Img src={img} alt="" sizes="(min-width:1024px) 600px, 100vw" className="object-cover" data-parallax />
        </div>
      )}
      <div data-reveal className={cx(!img && "mx-auto max-w-3xl text-center")}>
        {s.heading && <Headline text={s.heading} className="text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.05] text-fg" />}
        <Paragraphs items={s.intro} className={cx("mt-7", !img && "mx-auto max-w-2xl")} />
        {s.cta && <Button href={s.cta.href} variant="outline" className="mt-9">{s.cta.label}</Button>}
      </div>
    </Container>
  );
}

function IconGrid({ s }: { s: SectionData }) {
  const cols = s.items.length === 4 ? "lg:grid-cols-4" : s.items.length === 2 ? "lg:grid-cols-2" : "lg:grid-cols-3";
  return (
    <Container>
      <SectionHead title={s.heading} intro={s.intro[0]} />
      <div data-reveal className={cx("hairline-grid sm:grid-cols-2", cols)}>
        {s.items.map((it, i) => (
          <div key={i} className="p-7 transition-colors duration-500 hover:bg-surface md:p-9">
            <Icon src={it.image} />
            <h3 className="text-[19px] font-medium leading-snug text-fg">{it.title}</h3>
            <Paragraphs items={it.text} className="mt-3 text-[15px]" />
          </div>
        ))}
      </div>
    </Container>
  );
}

function Steps({ s }: { s: SectionData }) {
  return (
    <Container>
      <SectionHead eyebrow="How it works" title={s.heading} intro={s.intro[0]} />
      <ol data-reveal className="grid gap-px border-t border-line md:grid-cols-2 lg:grid-cols-4">
        {s.items.map((it, i) => (
          <li key={i} className="relative border-b border-line pb-10 pt-8 md:pr-8 lg:border-b-0">
            <span aria-hidden className="absolute -top-px left-0 h-px w-12 bg-gold" />
            <span className="font-display text-[54px] leading-none text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-8 text-[19px] font-medium text-fg">{it.title}</h3>
            <Paragraphs items={it.text} className="mt-3 text-[15px]" />
          </li>
        ))}
      </ol>
    </Container>
  );
}

function Benefits({ s }: { s: SectionData }) {
  return (
    <Container>
      <SectionHead eyebrow="Why it matters" title={s.heading} intro={s.intro[0]} />
      <div data-reveal className="hairline-grid sm:grid-cols-2 lg:grid-cols-3 [&>*]:bg-surface">
        {s.items.map((it, i) => (
          <div key={i} className="p-8 transition-colors duration-500 hover:!bg-raised md:p-10">
            <span className="font-display text-[15px] text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <h3 className="mt-6 font-display text-[26px] leading-[1.12] text-fg">{it.title}</h3>
            <Paragraphs items={it.text} className="mt-3 text-[15px]" />
          </div>
        ))}
      </div>
    </Container>
  );
}

function Groups({ s }: { s: SectionData }) {
  const groups: { title: string; items: Item[] }[] = [];
  for (const it of s.items) {
    if (it.level === "h3" && it.text.length === 0) groups.push({ title: it.title, items: [] });
    else if (groups.length) groups[groups.length - 1].items.push(it);
  }
  return (
    <Container>
      <SectionHead title={s.heading} intro={s.intro[0]} />
      <div data-reveal className="grid gap-6 lg:grid-cols-2">
        {groups.map((g, gi) => (
          <div key={gi} className={cx("rounded-[8px] border p-7 md:p-10", gi === 0 ? "border-line bg-night" : "border-gold/25 bg-surface")}>
            <p className="font-display text-[34px] leading-none text-fg">{g.title}</p>
            <ul className="mt-8 space-y-7">
              {g.items.map((it, i) => (
                <li key={i} className="flex gap-4">
                  <span aria-hidden className={cx("mt-2.5 h-px w-4 shrink-0", gi === 0 ? "bg-muted" : "bg-gold")} />
                  <div>
                    <h3 className="text-[17px] font-medium text-fg">{it.title}</h3>
                    <Paragraphs items={it.text} className="mt-2 text-[15px]" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Container>
  );
}

function Results({ s }: { s: SectionData }) {
  return (
    <Container>
      <SectionHead eyebrow="Results" title={s.heading} intro={s.intro[0]} />
      <div data-reveal className="hairline-grid sm:grid-cols-2">
        {s.items.map((it, i) => {
          const m = it.title.match(statLead);
          return (
            <div key={i} className="p-8 md:p-10">
              {m ? (
                <>
                  <p className="font-display text-[clamp(3.2rem,6vw,4.75rem)] leading-none text-gold">{m[1]}</p>
                  <h3 className="mt-4 text-[19px] font-medium text-fg">{m[3].replace(/:$/, "")}</h3>
                </>
              ) : (
                <h3 className="font-display text-[26px] leading-tight text-fg">{it.title.replace(/:$/, "")}</h3>
              )}
              <Paragraphs items={it.text} className="mt-3 text-[15px]" />
            </div>
          );
        })}
      </div>
    </Container>
  );
}

function ItemHeading({ level: Tag, className, children }: { level: "h2" | "h3"; className?: string; children: ReactNode }) {
  return <Tag className={className}>{children}</Tag>;
}

function Story({ s }: { s: SectionData }) {
  const img = s.images[0];
  return (
    <Container className={cx("grid gap-12 lg:gap-20", img && "lg:grid-cols-[0.85fr_1.15fr]")}>
      {img && (
        <div className="relative aspect-[4/5] overflow-hidden rounded-[8px] border border-line bg-surface lg:sticky lg:top-28 lg:self-start">
          <Img src={img} alt="" sizes="(min-width:1024px) 500px, 100vw" className="object-cover object-top" />
        </div>
      )}
      <div className="space-y-12">
        {s.heading && <Headline text={s.heading} className="text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.05] text-fg" />}
        {s.items.map((it, i) => (
          <div key={i} data-reveal className="border-t border-line pt-9">
            <p className="eyebrow">{["Background", "The goal", "The challenge", "Context"][i] ?? "Context"}</p>
            {/* Without a section heading these sit directly under the page h1: use h2, never skip a level. */}
            <ItemHeading level={s.heading ? "h3" : "h2"} className="mt-5 font-display text-[clamp(1.7rem,2.6vw,2.2rem)] leading-[1.12] text-fg">{it.title}</ItemHeading>
            <Paragraphs items={it.text} className="mt-5" />
          </div>
        ))}
      </div>
    </Container>
  );
}

function Links({ s, cases, posts }: { s: SectionData; cases: CaseCard[]; posts: PostCard[] }) {
  const hrefs = s.items.map((i) => i.href ?? "");
  if (hrefs.every((h) => h.startsWith("/case-studies/"))) {
    const cards = hrefs.map((h) => cases.find((c) => c.href === h)).filter((c): c is CaseCard => !!c);
    if (!cards.length) return null;
    return (
      <Container>
        <SectionHead eyebrow="Case studies" title={s.heading || "Results that speak for themselves"} intro={s.intro[0]} action={<Button href="/case-studies/" variant="ghost">All case studies</Button>} />
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {cards.slice(0, 6).map((c) => <CaseStudyCard key={c.href} c={c} />)}
        </div>
      </Container>
    );
  }
  if (hrefs.every((h) => h.startsWith("/blog/"))) {
    const cards = hrefs.map((h) => posts.find((p) => p.href === h)).filter((p): p is PostCard => !!p);
    if (!cards.length) return null;
    return (
      <Container>
        <SectionHead eyebrow="Insights" title={s.heading} action={<Button href="/blog/" variant="ghost">All articles</Button>} />
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">{cards.map((p) => <PostCardView key={p.href} p={p} />)}</div>
      </Container>
    );
  }
  return (
    <Container>
      <SectionHead title={s.heading} intro={s.intro[0]} action={s.cta && <Button href={s.cta.href} variant="ghost">{s.cta.label}</Button>} />
      <div data-reveal className="hairline-grid sm:grid-cols-2 lg:grid-cols-3">
        {s.items.map((it, i) => (
          <LinkCard key={i} href={it.href ?? "/"} title={it.title} text={it.text[0]} image={it.image} index={i} />
        ))}
      </div>
    </Container>
  );
}

function Rows({ s }: { s: SectionData }) {
  return (
    <Container className="space-y-20 md:space-y-28">
      {s.items.map((it, i) => (
        <div key={i} data-reveal className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
          <div className={cx(i % 2 === 1 && "md:order-2")}>
            <span className="font-display text-[15px] text-gold tabular-nums">{String(i + 1).padStart(2, "0")}</span>
            <Headline text={it.title} className="mt-4 text-[clamp(1.9rem,3.4vw,2.8rem)] leading-[1.08] text-fg" />
            <ul className="mt-7 space-y-3.5">
              {it.text.map((t, k) => (
                <li key={k} className="flex gap-4 text-[16px] leading-relaxed text-muted">
                  <span aria-hidden className="mt-3 h-px w-4 shrink-0 bg-gold" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {it.image && (
            <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-line bg-surface">
              <Img src={it.image} alt="" sizes="(min-width:768px) 560px, 100vw" className="object-cover" data-parallax />
            </div>
          )}
        </div>
      ))}
    </Container>
  );
}

function Markets({ s }: { s: SectionData }) {
  const it = s.items.find((i) => i.text.length > 8);
  if (!it) return null;
  const lead = it.text.filter((t) => t.length > 60);
  const places = [...new Set(it.text.filter((t) => t.length <= 60))];
  return (
    <Container>
      <SectionHead eyebrow="Our reach" title={s.heading || "Pressiqa reaches every market that matters"} intro={lead[0]} />
      <ul data-reveal className="flex flex-wrap gap-2">
        {places.map((p) => (
          <li key={p} className="rounded-[4px] border border-line-strong px-4 py-2 text-[14px] text-fg-2">{p}</li>
        ))}
      </ul>
    </Container>
  );
}

export function variantOf(s: SectionData) {
  // Reviews render separately; "magzines-sec" was the old magazine-covers marquee, removed on purpose.
  if (s.cls.includes("review") || s.cls.includes("magzines-sec")) return "skip";
  // Per-page CTA copy and the FAQ intro feed DetailPage's CtaBand / FaqSection instead of rendering here.
  if (/cta-sec|faq-aside/.test(s.cls)) return "skip";
  if (s.items.some((i) => i.text.length > 8 && i.text.filter((t) => t.length <= 60).length > 8)) return "markets";
  if (s.items.length && s.items.every((i) => i.level === "row")) return "rows";
  if (!s.items.length && s.stats.length) return "stats";
  if (!s.items.length && !s.heading && !s.intro.length) return "skip";
  if (!s.items.length) return "split";
  if (s.items.filter((i) => i.href).length >= Math.max(2, s.items.length - 1)) return "links";
  if (s.items.some((i) => i.level === "h3" && !i.text.length) && s.items.some((i) => i.level === "h4")) return "groups";
  if (s.items.every((i) => i.level === "acc")) return "story";
  if (s.cls.includes("philosphy")) return "steps";
  if (s.cls.includes("strategy-section")) return "dark";
  if (s.items.filter((i) => statLead.test(i.title)).length >= Math.ceil(s.items.length / 2)) return "results";
  return "icons";
}

/**
 * Renders CMS section blocks by shape. Case-study and blog links resolve against published DB rows.
 * `statsShown`: the page hero already shows the site stats, so counter sections render only their
 * heading and intro instead of repeating the same numbers.
 */
export async function Sections({ sections, statsShown = false }: { sections: SectionData[]; statsShown?: boolean }) {
  const variants = sections.map(variantOf);
  const needsCases = sections.some((s, i) => variants[i] === "links" && s.items.some((it) => it.href?.startsWith("/case-studies/")));
  const needsPosts = sections.some((s, i) => variants[i] === "links" && s.items.some((it) => it.href?.startsWith("/blog/")));
  const [cases, posts] = await Promise.all([needsCases ? listCaseStudies() : [], needsPosts ? listPosts() : []]);
  // Position among the full-width sections, used to alternate backgrounds.
  const full = (v: string, i: number) => v !== "skip" && (v !== "stats" || !!sections[i].heading);
  const order = variants.map((_, i) => variants.slice(0, i + 1).filter((x, j) => full(x, j)).length);
  return (
    <>
      {sections.map((s, idx) => {
        const v = variants[idx];
        const n = order[idx];
        if (v === "skip") return null;
        if (v === "stats") {
          // Counter sections carry a heading and lead paragraph too (the intro also repeats the stat
          // labels, which the stats row already shows). Render them; never drop a CMS heading.
          const intro = s.intro.filter((t) => !s.stats.some((st) => st.label === t));
          if (s.heading) {
            return (
              <Section key={idx} tone={n % 2 === 0 ? "surface" : "night"}>
                <Container>
                  <SectionHead title={s.heading} intro={intro[0]} className={statsShown ? "mb-0! md:mb-0!" : undefined} />
                  {!statsShown && <StatsRow stats={s.stats} />}
                </Container>
              </Section>
            );
          }
          if (statsShown) return null;
          return (
            <section key={idx} className="pb-4 pt-16">
              <Container><StatsRow stats={s.stats} /></Container>
            </section>
          );
        }
        const tone = v === "dark" || n % 2 === 0 ? "surface" : "night";
        return (
          <Section key={idx} tone={tone}>
            {v === "split" && <SplitText s={s} flip={n % 2 === 0} />}
            {v === "icons" && <IconGrid s={s} />}
            {v === "steps" && <Steps s={s} />}
            {v === "dark" && <Benefits s={s} />}
            {v === "groups" && <Groups s={s} />}
            {v === "results" && <Results s={s} />}
            {v === "story" && <Story s={s} />}
            {v === "links" && <Links s={s} cases={cases} posts={posts} />}
            {v === "rows" && <Rows s={s} />}
            {v === "markets" && <Markets s={s} />}
          </Section>
        );
      })}
    </>
  );
}

export function ReviewQuote({ review }: { review: Review }) {
  return (
    <Section tone="surface">
      <Container className="max-w-5xl">
        <figure data-reveal className="grid gap-10 md:grid-cols-[auto_1fr] md:gap-14">
          <span aria-hidden className="font-display text-[120px] leading-[0.6] text-gold/70">“</span>
          <div>
            <Eyebrow>Client review</Eyebrow>
            <blockquote className="mt-7 font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.28] text-fg text-pretty">
              {review.quote.replace(/^["“]|["”]$/g, "")}
            </blockquote>
            <figcaption className="mt-9 flex items-center gap-4">
              {review.image && (
                <span className="relative size-14 shrink-0 overflow-hidden rounded-full border border-line-strong bg-surface">
                  <Img src={review.image} alt={review.name} sizes="56px" className="object-cover object-top" />
                </span>
              )}
              <span>
                <span className="block font-medium text-fg">{review.name}</span>
                <span className="text-[14px] text-muted">{review.position.split("|").map((x) => x.trim()).filter(Boolean).join(" · ")}</span>
              </span>
            </figcaption>
          </div>
        </figure>
      </Container>
    </Section>
  );
}
