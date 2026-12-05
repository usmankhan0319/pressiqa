import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { BlurText } from "./reactbits/BlurText";
import { Magnet } from "./reactbits/Magnet";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10", className)}>{children}</div>;
}

export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden className={cx("size-4", className)}>
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type BtnProps = {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline" | "ghost" | "dark";
  className?: string;
  size?: "md" | "sm";
  /** Primary CTAs only: a small magnetic pull toward the mouse (React Bits Magnet; off for touch,
   *  reduced motion and when the CMS disables animation/hover). */
  magnetic?: boolean;
};

/** Buttons are squared-off with a 4px radius: editorial, not app-like. */
export function Button({ href, children, variant = "primary", className, size = "md", magnetic }: BtnProps) {
  const styles = {
    primary: "bg-fg text-night hover:bg-gold",
    outline: "border border-line-strong text-fg hover:border-fg/60 hover:bg-white/[0.03]",
    ghost: "text-fg hover:text-gold px-0!",
    dark: "bg-night text-fg hover:bg-ink",
  }[variant];
  const external = href.startsWith("http");
  const link = (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noopener" } : {})}
      className={cx(
        "group relative inline-flex items-center justify-center gap-3 overflow-hidden rounded-[4px] font-medium tracking-[-0.005em] transition-colors duration-300",
        size === "md" ? "h-12 px-6 text-[15px]" : "h-10 px-4 text-[14px]",
        styles,
        className,
      )}
    >
      <span className="relative">{children}</span>
      <ArrowIcon className="relative transition-transform duration-300 ease-out group-hover:translate-x-1" />
    </Link>
  );
  return magnetic ? <Magnet>{link}</Magnet> : link;
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx("eyebrow", className)}>{children}</span>;
}

/** Headline whose last few words get the serif-italic gold accent. */
export function Headline({ text, as: Tag = "h2", className, accentWords = 2, reveal }: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  accentWords?: number;
  /** Word-by-word blur-in when the heading scrolls into view (React Bits BlurText). Server HTML is
   *  the finished heading; only headings below the fold at hydration animate. */
  reveal?: boolean;
}) {
  // Never render an empty heading (CMS sections may have no heading).
  if (!text.trim()) return null;
  if (reveal) return <BlurText text={text} as={Tag} className={className} accentWords={accentWords} />;
  const words = text.trim().split(/\s+/);
  const n = words.length > 4 ? accentWords : 0;
  const head = words.slice(0, words.length - n).join(" ");
  const tail = words.slice(words.length - n).join(" ");
  return (
    <Tag className={cx("font-display text-balance", className)}>
      {head}
      {n > 0 && (
        <>
          {" "}
          <span className="accent">{tail}</span>
        </>
      )}
    </Tag>
  );
}

export function SectionHead({ eyebrow, title, intro, center, action, className, light }: {
  eyebrow?: string;
  title: string;
  intro?: string;
  center?: boolean;
  action?: ReactNode;
  className?: string;
  light?: boolean;
}) {
  return (
    <div
      data-reveal
      className={cx(
        "mb-14 flex flex-col gap-8 md:mb-20",
        center ? "items-center text-center" : "lg:flex-row lg:items-end lg:justify-between",
        className,
      )}
    >
      <div className={cx("max-w-3xl", center && "mx-auto")}>
        {eyebrow && <Eyebrow className="mb-6">{eyebrow}</Eyebrow>}
        <Headline
          text={title}
          reveal
          className={cx("text-[clamp(2.2rem,4.6vw,3.9rem)] leading-[1.02]", light ? "text-night" : "text-fg")}
        />
        {intro && (
          <p className={cx("mt-6 max-w-2xl text-[17px] leading-relaxed text-pretty", center && "mx-auto", light ? "text-ink/65" : "text-muted")}>
            {intro}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** Hosts next/image may optimize (mirrors images.remotePatterns in next.config.ts). */
const OPTIMIZABLE = /^https:\/\/pressiqa\.com\/wp-content\//;

/**
 * Image helper for CMS content: local paths ("/media/..." admin uploads, "/..." static) and
 * pressiqa.com/wp-content URLs go through next/image; SVGs and any other remote host fall back
 * to a plain lazy <img> so an admin-pasted URL can never crash a page. `priority` marks an
 * above-the-fold / LCP image: eager loading plus fetchPriority="high".
 */
export function Img({ src, alt, className, sizes = "100vw", priority, fill = true, width, height, ...rest }: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  fill?: boolean;
  width?: number;
  height?: number;
  "data-parallax"?: boolean;
}) {
  const local = src.startsWith("/") && !src.startsWith("//");
  if (src.toLowerCase().split("?")[0].endsWith(".svg") || (!local && !OPTIMIZABLE.test(src))) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        className={cx(fill && "absolute inset-0 h-full w-full", className)}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        {...rest}
      />
    );
  }
  // Next 16: `priority` on next/image is deprecated. Above-the-fold images load eagerly with a high
  // fetch priority (React also preloads eager images during SSR), which is what the docs recommend.
  const load = priority ? ({ loading: "eager", fetchPriority: "high" } as const) : {};
  if (fill) return <Image src={src} alt={alt} fill sizes={sizes} className={className} {...load} {...rest} />;
  return <Image src={src} alt={alt} width={width ?? 400} height={height ?? 300} sizes={sizes} className={className} {...load} {...rest} />;
}

/** Counter values as text: strips leading zeros and adds thousands separators ("2500+" -> "2,500+"). */
export function formatStat(v: string) {
  return v.replace(/^0+(?=\d)/, "").replace(/^(\d{4,})/, (m) => (m.length === 4 && /^(19|20)\d\d$/.test(m) ? m : Number(m).toLocaleString("en-US")));
}

export function Crumbs({ items, className }: { items: { label: string; href: string }[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cx("text-[12.5px] text-muted", className)}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <li><Link href="/" className="transition-colors hover:text-fg">Home</Link></li>
        {items.map((c, i) => (
          <li key={c.href} className="flex min-w-0 items-center gap-2">
            <span aria-hidden className="text-line-strong">/</span>
            {i === items.length - 1 ? (
              <span aria-current="page" className="max-w-[16rem] truncate text-fg-2 sm:max-w-md">{c.label}</span>
            ) : (
              <Link href={c.href} className="transition-colors hover:text-fg">{c.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Section({ children, className, id, tone = "night" }: {
  children: ReactNode;
  className?: string;
  id?: string;
  tone?: "night" | "surface" | "ivory";
}) {
  return (
    <section
      id={id}
      className={cx(
        "relative py-24 md:py-32",
        tone === "surface" && "border-y border-line bg-surface",
        tone === "ivory" && "on-light bg-ivory text-night",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Line icons for services, drawn on a 24px grid. */
export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const paths: Record<string, ReactNode> = {
    placement: <><rect x="3" y="4" width="18" height="16" rx="1" /><path d="M7 8h10M7 12h6M7 16h4" /></>,
    digital: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" /></>,
    brand: <><circle cx="12" cy="8" r="4" /><path d="M4.5 21c1.2-4 4-6 7.5-6s6.3 2 7.5 6" /></>,
    thought: <><path d="M4 5h16v11H9l-5 4V5Z" /><path d="M8 9h8M8 12h5" /></>,
    reputation: <><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>,
    broadcast: <><rect x="3" y="6" width="18" height="12" rx="1" /><path d="M8 3l4 3 4-3M10 10v4l3.5-2L10 10Z" /></>,
    seo: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m20 20-4.8-4.8M8 11.5l2 2 3.5-4" /></>,
    crisis: <><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5M12 17v.01" /></>,
    relations: <><path d="M4 7h10v8H8l-4 3V7Z" /><path d="M14 10h6v8l-3-2h-3" /></>,
    enterprise: <><rect x="4" y="3" width="10" height="18" /><path d="M14 9h6v12h-6M7 7h4M7 11h4M7 15h4" /></>,
    cover: <><rect x="5" y="3" width="14" height="18" rx="1" /><path d="M8 7h8M8 17h5" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cx("size-6", className)}>
      {paths[name] ?? paths.placement}
    </svg>
  );
}

export function iconFor(href: string) {
  if (href.includes("media-placement")) return "placement";
  if (href.includes("digital-pr")) return "digital";
  if (href.includes("personal-brand")) return "brand";
  if (href.includes("thought")) return "thought";
  if (href.includes("reputation")) return "reputation";
  if (href.includes("tv") || href.includes("podcast")) return "broadcast";
  if (href.includes("seo")) return "seo";
  if (href.includes("crisis")) return "crisis";
  if (href.includes("media-relations")) return "relations";
  if (href.includes("enterprise")) return "enterprise";
  if (href.includes("magazine")) return "cover";
  return "placement";
}
