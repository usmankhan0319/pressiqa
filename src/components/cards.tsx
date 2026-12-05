import Link from "next/link";
import type { CaseCard, PostCard } from "@/lib/content";
import { SpotlightLayer } from "./reactbits/SpotlightLayer";
import { ArrowIcon, Img, cx, formatStat } from "./ui";

export { formatStat };

/** Editorial case-study card: portrait, category, headline, real results and linked outlets. */
export function CaseStudyCard({ c, priority, headingLevel = "h3" }: { c: CaseCard; priority?: boolean; headingLevel?: "h2" | "h3" }) {
  const H = headingLevel;
  return (
    <Link href={c.href} className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] overflow-hidden rounded-[6px] border border-line bg-surface">
        {c.image && (
          <Img
            src={c.image}
            alt={c.name}
            priority={priority}
            sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw"
            className="object-cover object-top transition-transform duration-[1.2s] ease-[var(--ease-out-quint)] group-hover:scale-[1.04]"
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/70 via-night/0 to-transparent" />
        <span className="absolute left-4 top-4 rounded-[3px] border border-white/15 bg-night/70 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-fg-2">
          {c.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col pt-6">
        <p className="text-[13px] text-muted">
          <span className="text-fg-2">{c.name}</span>
          {c.role && <> · {c.role}</>}
        </p>
        <H className="mt-2.5 font-display text-[24px] leading-[1.15] text-fg transition-colors group-hover:text-gold-2">{c.title}</H>
        {c.stats.length > 0 && (
          <dl className="mt-auto grid grid-cols-2 gap-px border-y border-line pt-0">
            {c.stats.slice(0, 2).map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-1.5 py-4 pr-3">
                <dt className="text-[12px] leading-snug text-muted">{s.label}</dt>
                <dd className="font-display text-[30px] leading-none text-gold">{formatStat(s.value)}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className={cx("flex items-center justify-between gap-4 pt-4 text-[12.5px]", !c.stats.length && "mt-auto")}>
          <span className="truncate text-muted">{c.publications.length > 0 ? <>Featured in <span className="text-fg-2">{c.publications.slice(0, 3).join(", ")}</span></> : "Read the story"}</span>
          <ArrowIcon className="shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent-2" />
        </div>
      </div>
    </Link>
  );
}

export function PostCardView({ p, large, priority }: { p: PostCard; large?: boolean; priority?: boolean }) {
  return (
    <Link href={p.href} className={cx("group flex flex-col", large && "md:grid md:grid-cols-[1.2fr_1fr] md:items-center md:gap-12")}>
      <div className={cx("relative overflow-hidden rounded-[6px] border border-line bg-surface", large ? "aspect-[16/10]" : "aspect-[16/10]")}>
        {p.image && (
          <Img
            src={p.image}
            alt=""
            priority={priority}
            sizes={large ? "(min-width:1024px) 700px, 100vw" : "(min-width:1024px) 400px, (min-width:768px) 50vw, 100vw"}
            className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-quint)] group-hover:scale-[1.04]"
          />
        )}
      </div>
      <div className={cx("pt-6", large && "md:pt-0")}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
          {p.category && <span className="font-semibold uppercase tracking-[0.16em] text-gold">{p.category}</span>}
          {p.dateLabel && <time dateTime={p.date ?? undefined}>{p.dateLabel}</time>}
          <span aria-hidden>·</span>
          <span>{p.readTime}</span>
        </div>
        <h3 className={cx("mt-3 font-display leading-[1.12] text-fg transition-colors group-hover:text-gold-2", large ? "text-[clamp(1.9rem,3.4vw,2.9rem)]" : "text-[24px]")}>{p.title}</h3>
        <p className={cx("mt-3 text-[15px] leading-relaxed text-muted", large ? "line-clamp-4" : "line-clamp-3")}>{p.excerpt}</p>
        <div className="mt-5 flex items-center gap-2.5 text-[13px] text-fg-2">
          {p.authorImage && (
            <span className="relative size-7 overflow-hidden rounded-full border border-line bg-surface">
              <Img src={p.authorImage} alt="" sizes="28px" className="object-cover" />
            </span>
          )}
          {p.author}
        </div>
      </div>
    </Link>
  );
}

export function LinkCard({ href, title, text, image, index, cta = "Learn more" }: { href: string; title: string; text?: string; image?: string | null; index?: number; cta?: string }) {
  const photo = image && !image.toLowerCase().endsWith(".svg") ? image : null;
  return (
    <Link href={href} className="group relative isolate flex h-full flex-col bg-night p-7 transition-colors duration-500 hover:bg-surface md:p-8">
      <SpotlightLayer />
      {photo ? (
        <div className="relative -mx-7 -mt-7 mb-7 aspect-[16/10] overflow-hidden md:-mx-8 md:-mt-8">
          <Img src={photo} alt="" sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="object-cover opacity-90 transition-[transform,opacity] duration-[1.2s] ease-[var(--ease-out-quint)] group-hover:scale-[1.04] group-hover:opacity-100" />
        </div>
      ) : (
        <span className="mb-10 font-display text-[15px] text-gold tabular-nums">{String((index ?? 0) + 1).padStart(2, "0")}</span>
      )}
      <h3 className="font-display text-[25px] leading-[1.12] text-fg">{title}</h3>
      {text && <p className="mt-3 line-clamp-3 text-[14.5px] leading-relaxed text-muted">{text}</p>}
      <span className="mt-auto inline-flex items-center gap-2 pt-7 text-[13.5px] font-medium text-fg-2 transition-colors group-hover:text-accent-2">
        {cta} <ArrowIcon className="transition-transform group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
