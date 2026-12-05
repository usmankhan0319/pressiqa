import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CtaBand, FaqSection, HeroBackdrop } from "@/components/blocks";
import { PostCardView } from "@/components/cards";
import { CopyLink } from "@/components/CopyLink";
import { JsonLd, breadcrumbLd, faqLd, pageMetadata } from "@/components/seo";
import { Container, Crumbs, Img, Section } from "@/components/ui";
import { getPost, listPosts, requireFeature, slugsFor } from "@/lib/content";
import { site } from "@/lib/site";

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = true;
export const revalidate = 60;

export function generateStaticParams() {
  return slugsFor("blog");
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getPost(decodeURIComponent((await params).slug));
  return p ? pageMetadata(p) : { title: "Not found", robots: { index: false } };
}

function slugify(s: string) {
  return s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z#0-9]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Adds ids to <h2> so the table of contents can link to them. */
function withAnchors(html: string) {
  const toc: { id: string; text: string }[] = [];
  const used = new Set<string>();
  const out = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_m, attrs: string, inner: string) => {
    const text = inner.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").trim();
    let id = slugify(text) || `section-${toc.length + 1}`;
    while (used.has(id)) id += "-2";
    used.add(id);
    toc.push({ id, text });
    return `<h2${attrs.replace(/\sid="[^"]*"/, "")} id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

export default async function BlogPost({ params }: Params) {
  await requireFeature("blog");
  const post = await getPost(decodeURIComponent((await params).slug));
  if (!post) notFound();
  const all = await listPosts();
  const { html, toc } = withAnchors(post.html);
  const others = all.filter((p) => p.href !== post.path);
  const related = others.filter((p) => p.category && p.category === post.category);
  const more = [...related, ...others.filter((p) => !related.includes(p))].slice(0, 3);
  const crumbs = [{ label: "Insights", href: "/blog/" }, { label: post.title, href: post.path }];
  const url = `${site.url}${post.path}`;
  const faq = faqLd(post.faqs);
  // Restored from the original site: an author bio ("Written by") and a "Resources for you" list.
  const bio = post.sections.find((s) => s.cls.split(/\s+/).includes("author-bio"))?.items.find((i) => i.title);
  const bioLink = bio?.href && /^https:\/\//i.test(bio.href) ? bio.href : null;
  const resourcesSection = post.sections.find((s) => s.cls.split(/\s+/).includes("blog-resources"));
  // Only link resources that resolve to a live post (never a 404), and never the post being read.
  const resources = (resourcesSection?.items ?? [])
    .flatMap((item) => {
      const card = all.find((p) => p.href === item.href && p.href !== post.path);
      return card ? [{ item, card }] : [];
    })
    .slice(0, 4);
  const share = [
    { l: "LinkedIn", h: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { l: "X", h: `https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}` },
    { l: "Facebook", h: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { l: "Email", h: `mailto:?subject=${encodeURIComponent(post.title)}&body=${encodeURIComponent(url)}` },
  ];

  return (
    <>
      <article>
        <header className="grain relative isolate overflow-hidden pb-14 pt-32 md:pt-40">
          <HeroBackdrop />
          <Container className="relative max-w-4xl">
            <Crumbs items={crumbs} className="mb-10" />
            <div className="animate-rise">
              {post.category && <p className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-gold">{post.category}</p>}
              <h1 className="font-display mt-6 text-[clamp(2.4rem,5.4vw,4.4rem)] leading-[1.02] text-fg text-balance">{post.title}</h1>
              {post.excerpt && <p className="mt-6 max-w-2xl text-[18px] leading-relaxed text-fg-2/80">{post.excerpt}</p>}
              <div className="mt-9 flex flex-wrap items-center gap-4 border-t border-line pt-7 text-[14px] text-muted">
                {post.authorImage && (
                  <span className="relative size-11 overflow-hidden rounded-full border border-line-strong bg-surface">
                    <Img src={post.authorImage} alt="" sizes="44px" className="object-cover" />
                  </span>
                )}
                <span>
                  <span className="block font-medium text-fg">{post.author}</span>
                  {post.dateLabel && <time dateTime={post.date ?? undefined}>{post.dateLabel}</time>}
                  {post.dateLabel && " · "}
                  {post.readTime}
                </span>
              </div>
            </div>
          </Container>
        </header>

        {post.image && (
          <Container className="max-w-6xl">
            <div className="relative aspect-[16/8] overflow-hidden rounded-[8px] border border-line bg-surface">
              <Img src={post.image} alt="" priority sizes="(min-width:1200px) 1180px, 100vw" className="object-cover" />
            </div>
          </Container>
        )}

        <Container className="grid max-w-6xl gap-12 py-16 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-16 lg:py-24">
          <aside className="lg:order-none">
            <div className="lg:sticky lg:top-28">
              {toc.length > 1 && (
                <details className="acc group rounded-[6px] border border-line lg:border-0" open>
                  <summary className="flex items-center justify-between px-5 py-4 text-[11.5px] font-semibold uppercase tracking-[0.2em] text-muted lg:pointer-events-none lg:px-0 lg:py-0">
                    On this page
                    <span aria-hidden className="acc-icon grid size-6 place-items-center rounded-full border border-line-strong text-[14px] lg:hidden">+</span>
                  </summary>
                  <nav aria-label="Table of contents" className="px-5 pb-5 lg:px-0 lg:pb-0">
                    <ol className="mt-1 space-y-1 border-l border-line lg:mt-5">
                      {toc.map((t) => (
                        <li key={t.id}>
                          <a href={`#${t.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-[13.5px] leading-snug text-muted transition-colors hover:border-gold hover:text-fg">
                            {t.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                </details>
              )}
              <div className="mt-8 hidden border-t border-line pt-8 lg:block">
                <p className="font-display text-[22px] leading-tight text-fg">Want this done for you?</p>
                <Link href="/get-featured/" className="mt-3 inline-flex items-center gap-2 text-[13.5px] font-medium text-gold hover:text-gold-2">
                  Get featured →
                </Link>
              </div>
            </div>
          </aside>
          <div className="min-w-0 max-w-[720px]">
            <div className="prose-press" dangerouslySetInnerHTML={{ __html: html }} />
            <div className="mt-16 flex flex-wrap items-center gap-2 border-t border-line pt-8 text-[13.5px]">
              <span className="mr-2 font-medium text-fg">Share</span>
              {share.map((s) => (
                <a key={s.l} href={s.h} target="_blank" rel="noopener noreferrer" className="rounded-[4px] border border-line-strong px-3.5 py-1.5 text-fg-2 transition-colors hover:border-fg/50 hover:text-fg">
                  {s.l}
                </a>
              ))}
              <CopyLink url={url} />
            </div>
            {bio && (
              <section aria-labelledby="author-bio-heading" className="mt-12 flex flex-col gap-6 rounded-[8px] border border-line bg-surface p-7 sm:flex-row sm:items-start">
                {bio.image && (
                  <span className="relative size-20 shrink-0 overflow-hidden rounded-full border border-line-strong bg-night">
                    <Img src={bio.image} alt="" sizes="80px" className="object-cover object-top" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.22em] text-gold">Written by</p>
                  <h2 id="author-bio-heading" className="font-display mt-2 text-[26px] leading-tight text-fg">{bio.title}</h2>
                  {bio.text.filter(Boolean).map((t, i) => (
                    <p key={i} className="mt-3 text-[15px] leading-relaxed text-fg-2/80">{t}</p>
                  ))}
                  {bioLink && (
                    <a href={bioLink} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-[13.5px] font-medium text-gold hover:text-gold-2">
                      {bio.title} on LinkedIn<span className="sr-only"> (opens in a new tab)</span> <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
              </section>
            )}
            {resources.length > 0 && (
              <nav aria-labelledby="blog-resources-heading" className="mt-12 border-t border-line pt-10">
                <h2 id="blog-resources-heading" className="font-display text-[28px] leading-tight text-fg">{resourcesSection?.heading || "Resources for you"}</h2>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                  {resources.map(({ item, card }) => {
                    const image = item.image || card.image;
                    return (
                      <li key={card.href}>
                        <Link href={card.href} className="group flex items-center gap-4 rounded-[6px] border border-line p-3 transition-colors hover:border-fg/40 hover:bg-white/[0.02]">
                          {image && (
                            <span className="relative aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-[4px] bg-surface">
                              <Img src={image} alt="" sizes="96px" className="object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
                            </span>
                          )}
                          <span className="text-[14.5px] font-medium leading-snug text-fg-2 transition-colors group-hover:text-fg">{item.title || card.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>
            )}
          </div>
        </Container>
      </article>

      {more.length > 0 && (
        <Section tone="surface">
          <Container>
            <div className="mb-12 flex items-end justify-between gap-6">
              <h2 className="font-display text-[clamp(2.1rem,4vw,3.2rem)] leading-none text-fg">Keep <span className="accent">reading</span></h2>
              <Link href="/blog/" className="text-[14px] font-medium text-fg-2 hover:text-gold">All articles →</Link>
            </div>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-3">{more.map((p) => <PostCardView key={p.href} p={p} />)}</div>
          </Container>
        </Section>
      )}
      <FaqSection faqs={post.faqs} />
      <CtaBand />
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            description: post.description,
            image: post.image ?? undefined,
            datePublished: post.date ?? undefined,
            dateModified: post.updatedAt,
            author: { "@type": "Person", name: post.author },
            publisher: { "@id": `${site.url}/#organization` },
            mainEntityOfPage: url,
            ...(post.category ? { articleSection: post.category } : {}),
          },
          ...(faq ? [faq] : []),
        ]}
      />
    </>
  );
}
