"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { HeaderSettings, NavNode } from "@/lib/content";
import { ArrowIcon, Button, cx } from "./ui";

export function Logo({ className, name = "Pressiqa", image }: {
  className?: string;
  name?: string;
  /** Logo file from the header/footer builder; the serif wordmark shows when absent or showWordmark. */
  image?: { src: string; alt: string; width: number; height: number; showWordmark: boolean } | null;
}) {
  const wordmark = !image || image.showWordmark;
  return (
    <Link href="/" aria-label={`${name} home`} className={cx("group inline-flex items-center gap-3 leading-none", className)}>
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image.src} alt={wordmark ? "" : image.alt || name} width={image.width} height={image.height} className="h-auto max-h-full w-auto object-contain" style={{ width: image.width, maxHeight: image.height }} />
      )}
      {wordmark && (
        <span className="inline-flex items-baseline gap-[3px]">
          <span className="font-display text-[27px] tracking-[-0.01em] text-fg">{name}</span>
          <span aria-hidden className="size-[6px] rounded-full bg-gold transition-transform duration-500 group-hover:scale-125" />
        </span>
      )}
    </Link>
  );
}

function Chevron({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={cx("size-3", className)} aria-hidden>
      <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

type Column = { title: string; href: string; links: NavNode[] };

/** Groups a dropdown's children by groupLabel (mega-menu columns), keeping admin sort order. */
function columnsOf(n: NavNode): Column[] {
  const cols: Column[] = [];
  for (const c of n.children) {
    const title = c.groupLabel || n.label;
    let col = cols.find((x) => x.title === title);
    if (!col) {
      const seg = c.href.split("/").filter(Boolean)[0];
      col = { title, href: seg && c.href.startsWith("/") ? `/${seg}/` : n.href, links: [] };
      cols.push(col);
    }
    col.links.push(c);
  }
  return cols;
}

function prefixesOf(n: NavNode) {
  const set = new Set<string>();
  if (n.href !== "/") set.add(n.href);
  for (const c of columnsOf(n)) if (c.href !== "/") set.add(c.href);
  return [...set];
}

const isActive = (pathname: string, prefixes: string[]) => prefixes.some((p) => p.startsWith("/") && pathname.startsWith(p));

function Dropdown({ n, pathname }: { n: NavNode; pathname: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const cols = columnsOf(n);
  const wide = cols.length > 1;
  const active = isActive(pathname, prefixesOf(n));
  const menuId = `menu-${n.id}`;
  // Close on navigation (state adjusted during render, as React recommends over an effect).
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  return (
    <div
      className="group/menu relative"
      data-open={open || undefined}
      onMouseLeave={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          btn.current?.focus();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="flex items-center">
        <Link
          href={n.href}
          className={cx("relative py-2 pl-3 pr-1 text-[14px] transition-colors", active ? "text-fg" : "text-fg-2 hover:text-fg")}
        >
          {n.label}
          {active && <span aria-hidden className="absolute inset-x-3 -bottom-[3px] h-px bg-accent" />}
        </Link>
        <button
          ref={btn}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-label={`${n.label} menu`}
          onClick={() => setOpen((v) => !v)}
          className="grid h-8 w-6 place-items-center rounded-[4px] text-fg-2 hover:text-fg"
        >
          <Chevron className="opacity-60 transition-transform duration-300 group-hover/menu:rotate-180 group-data-[open]/menu:rotate-180" />
        </button>
      </div>
      <div
        id={menuId}
        className={cx(
          "invisible absolute top-full pt-4 opacity-0 transition-[opacity,transform,visibility] duration-300 ease-out",
          "translate-y-1 group-hover/menu:visible group-hover/menu:translate-y-0 group-hover/menu:opacity-100",
          "group-data-[open]/menu:visible group-data-[open]/menu:translate-y-0 group-data-[open]/menu:opacity-100",
          wide ? "left-1/2 w-[min(880px,calc(100vw-4rem))] -translate-x-[30%]" : "left-1/2 w-[440px] -translate-x-1/2",
        )}
      >
        <div
          className={cx(
            "grid gap-8 rounded-[8px] border border-line-strong bg-surface p-7 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)]",
            wide ? "grid-cols-[repeat(var(--cols),minmax(0,1fr))_200px]" : "grid-cols-1",
          )}
          style={{ ["--cols" as string]: String(cols.length) }}
        >
          {cols.map((c) => (
            <div key={c.title}>
              <Link href={c.href} className="eyebrow mb-4 hover:text-gold-2">{c.title}</Link>
              <ul className={cx(!wide && c.links.length > 5 ? "grid grid-cols-2 gap-x-6" : "space-y-0.5")}>
                {c.links.map((l) => (
                  <li key={l.id}>
                    <Link
                      href={l.href}
                      aria-current={pathname === l.href ? "page" : undefined}
                      className={cx("block py-1.5 text-[14px] transition-colors", pathname === l.href ? "text-accent-2" : "text-fg-2 hover:text-fg")}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {wide && (
            <div className="flex flex-col justify-between border-l border-line pl-7">
              <p className="font-display text-[22px] leading-[1.15] text-fg">
                {n.description || "Strategic media placements and public relations, built around your goals."}
              </p>
              <Link href={n.href} className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-gold hover:text-gold-2">
                View all {n.label.toLowerCase()} <ArrowIcon className="size-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TopLink({ n, pathname }: { n: NavNode; pathname: string }) {
  const active = n.href !== "/" && pathname.startsWith(n.href);
  return (
    <Link
      href={n.href}
      aria-current={pathname === n.href ? "page" : undefined}
      className={cx("relative px-3 py-2 text-[14px] transition-colors", active ? "text-fg" : "text-fg-2 hover:text-fg")}
    >
      {n.label}
      {active && <span aria-hidden className="absolute inset-x-3 -bottom-[3px] h-px bg-accent" />}
    </Link>
  );
}

export function Header({ items, brandName, email, cta, config }: {
  items: NavNode[];
  brandName: string;
  email: string;
  /** Used only when the header menu has no item flagged isCta. */
  cta: { label: string; href: string };
  /** Header builder settings (setting key site_header). Absent = the default look. */
  config?: HeaderSettings | null;
}) {
  // Nav hrefs end in "/" (trailingSlash). On Vercel the server render can see the path without it,
  // which made the active link differ between server and client (React hydration error #418).
  const rawPath = usePathname() || "/";
  const pathname = rawPath.endsWith("/") ? rawPath : `${rawPath}/`;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const ctaItem = items.find((i) => i.isCta);
  const ctaLink = config?.ctaLabel && config.ctaHref ? { label: config.ctaLabel, href: config.ctaHref } : ctaItem ? { label: ctaItem.label, href: ctaItem.href } : cta;
  const showCta = config?.showCta ?? true;
  const links = items.filter((i) => !i.isCta);
  const height = config?.height ?? 72;
  const sticky = config?.sticky ?? "always";
  const background = config?.background ?? "blur";
  const drawerMenu = config?.mobileMenu === "drawer";
  const logoImage = config?.logoUrl
    ? { src: config.logoUrl, alt: config.logoAlt, width: config.logoWidth, height: Math.min(config.logoHeight, height - 16), showWordmark: config.showWordmark }
    : null;

  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      // "on-scroll-up": slide away while scrolling down, come back on any upward scroll.
      if (sticky === "on-scroll-up") setHidden(y > height && y > last);
      last = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [sticky, height]);

  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setOpen(false);
  }

  const menuBtn = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);

  // Modal drawer: lock scroll, move focus inside on open, keep Tab cycling between the menu button
  // and the drawer, and Escape closes it and returns focus to the menu button.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) return;
    const focusables = () => {
      const inDrawer = drawer.current
        ? [...drawer.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        : [];
      return [menuBtn.current, ...inDrawer].filter((el): el is HTMLElement => !!el && el.getClientRects().length > 0);
    };
    focusables()[1]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
        return;
      }
      if (e.key !== "Tab") return;
      const els = focusables();
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      const current = document.activeElement as HTMLElement | null;
      if (!current || !els.includes(current)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && current === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cx(
        "inset-x-0 top-0 z-50 transition-transform duration-500",
        sticky === "never" ? "absolute" : "fixed",
        hidden && !open && "-translate-y-full",
      )}
      style={{ ["--header-h" as string]: `${height}px` }}
    >
      {/* The blur lives on its own layer: backdrop-filter on <header> would trap the fixed mobile drawer inside it. */}
      <div
        aria-hidden
        className={cx(
          "absolute inset-0 border-b transition-all duration-500",
          background === "solid"
            ? "border-line bg-night"
            : scrolled || open
              ? background === "transparent"
                ? "border-line bg-night"
                : "border-line bg-night/85 backdrop-blur-xl"
              : "border-transparent bg-transparent",
        )}
      />
      <div className="relative mx-auto flex h-[var(--header-h,72px)] max-w-[1280px] items-center justify-between px-5 sm:px-8 lg:px-10">
        <Logo name={brandName} image={logoImage} />

        <nav aria-label="Main" className="hidden items-center lg:flex">
          {links.map((n) => (n.children.length ? <Dropdown key={n.id} n={n} pathname={pathname} /> : <TopLink key={n.id} n={n} pathname={pathname} />))}
        </nav>

        <div className="flex items-center gap-3">
          {/* Wrapper owns the breakpoint: Button's own inline-flex would override a `hidden` on it. */}
          {showCta && (
            <div className="hidden sm:block">
              <Button href={ctaLink.href} size="sm">
                {ctaLink.label}
              </Button>
            </div>
          )}
          <button
            ref={menuBtn}
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="relative grid size-11 place-items-center rounded-[4px] border border-line-strong text-fg lg:hidden"
          >
            <span className={cx("absolute h-px w-5 bg-current transition-transform duration-300", open ? "rotate-45" : "-translate-y-[4px]")} />
            <span className={cx("absolute h-px w-5 bg-current transition-transform duration-300", open ? "-rotate-45" : "translate-y-[4px]")} />
          </button>
        </div>
      </div>

      <div
        ref={drawer}
        id="mobile-nav"
        aria-label="Mobile"
        role="dialog"
        aria-modal={open || undefined}
        inert={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className={cx(
          "fixed bottom-0 top-[var(--header-h,72px)] flex flex-col overflow-y-auto bg-night px-5 pb-10 pt-4 transition-[opacity,transform,visibility] duration-500 ease-out sm:px-8 lg:hidden",
          drawerMenu ? "right-0 w-[min(380px,88vw)] border-l border-line shadow-[0_0_80px_rgb(0_0_0/0.6)]" : "inset-x-0",
          open ? "visible translate-x-0 translate-y-0 opacity-100" : drawerMenu ? "invisible translate-x-full" : "invisible -translate-y-2 opacity-0",
        )}
      >
        <ul className="divide-y divide-line border-b border-line">
          {links.map((n, i) => {
            const cols = columnsOf(n);
            const isOpen = expanded === n.id;
            return (
              <li
                key={n.id}
                className={cx("transition-[opacity,transform] duration-500", open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0")}
                style={{ transitionDelay: open ? `${80 + i * 40}ms` : "0ms" }}
              >
                {n.children.length ? (
                  <>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between py-5 text-left font-display text-[30px] leading-none text-fg"
                      aria-expanded={isOpen}
                      aria-controls={`m-${n.id}`}
                      onClick={() => setExpanded(isOpen ? null : n.id)}
                    >
                      {n.label}
                      <Chevron className={cx("size-4 text-muted transition-transform duration-300", isOpen && "rotate-180 text-gold")} />
                    </button>
                    <div id={`m-${n.id}`} hidden={!isOpen} className="space-y-6 pb-6">
                      {cols.map((c) => (
                        <div key={c.title}>
                          <Link href={c.href} className="eyebrow mb-2">{c.title}</Link>
                          <ul className="grid grid-cols-2 gap-x-4">
                            {c.links.map((l) => (
                              <li key={l.id}>
                                <Link href={l.href} className="block py-2 text-[15px] text-fg-2 hover:text-fg">{l.label}</Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <Link
                    href={n.href}
                    className={cx("block py-5 font-display text-[30px] leading-none", n.href !== "/" && pathname.startsWith(n.href) ? "text-gold" : "text-fg")}
                  >
                    {n.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
        {showCta && (
          <Button href={ctaLink.href} className="mt-8 w-full">
            {ctaLink.label}
          </Button>
        )}
        <p className="mt-auto pt-10 text-[13px] text-muted">
          <a href={`mailto:${email}`} className="text-fg-2 hover:text-fg">{email}</a>
        </p>
      </div>
    </header>
  );
}
