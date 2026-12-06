import Link from "next/link";
import type { FooterSettings, NavNode, SiteSettings } from "@/lib/content";
import { Logo } from "./Header";
import { NewsletterForm } from "./NewsletterForm";
import { ArrowIcon, Container, cx } from "./ui";

const BG: Record<FooterSettings["background"], string> = { night: "bg-night-2", surface: "bg-surface", ivory: "on-light bg-ivory text-night" };
const DEFAULT_LEGAL = [
  { label: "Privacy Policy", href: "/privacy-policy/" },
  { label: "Terms of Service", href: "/terms-of-service/" },
];

export function Footer({ items, settings, config }: { items: NavNode[]; settings: SiteSettings; config?: FooterSettings | null }) {
  const cols = items.filter((c) => c.children.length);
  // Top-level footer items without children are links in their own right: list them in one column.
  const loose = items.filter((c) => !c.children.length);
  const { contact, social, footer, brand } = settings;
  const show = config?.show ?? { newsletter: true, offices: true, contacts: true, social: true, legal: true, wordmark: false };
  const legal = config?.legalLinks.length ? config.legalLinks : DEFAULT_LEGAL;
  const colCount = config?.columns ?? Math.max(cols.length + (loose.length ? 1 : 0), 1);
  const logoImage = config?.logoUrl ? { src: config.logoUrl, alt: brand.name, width: 140, height: 40, showWordmark: false } : null;
  return (
    <footer className={cx("grain relative overflow-hidden border-t border-line", BG[config?.background ?? "night"])}>
      <Container>
        {show.newsletter && (
        <div className="grid gap-10 border-b border-line py-14 md:grid-cols-[1.1fr_1fr] md:items-end">
          <div>
            <p className="eyebrow">The Shehriqa brief</p>
            <p className="font-display mt-4 max-w-md text-[clamp(1.8rem,3vw,2.4rem)] leading-[1.08] text-fg">
              Press and PR insights, <span className="accent">in your inbox.</span>
            </p>
          </div>
          <NewsletterForm source="footer" email={contact.email} className="md:max-w-md md:justify-self-end md:w-full" />
        </div>
        )}

        <div className="grid gap-14 pb-14 pt-16 lg:grid-cols-[1.4fr_repeat(var(--cols),1fr)] lg:gap-10" style={{ ["--cols" as string]: String(colCount) }}>
          <div>
            <Logo name={brand.name} image={logoImage} />
            <p className="mt-6 max-w-sm text-[14.5px] leading-relaxed text-muted">{config?.description || footer.text}</p>
            {show.contacts && contact.team.length > 0 && (
              <div className="mt-8 space-y-4">
                {contact.team.slice(0, 2).map((t) => (
                  <div key={t.email}>
                    <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">{t.dept}</p>
                    <a href={`mailto:${t.email}`} className="link-draw mt-1 inline-block text-[15px] text-fg hover:text-gold">
                      {t.email}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
          {cols.map((c) => (
            <nav key={c.id} aria-label={c.label}>
              <Link href={c.href} className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted hover:text-fg-2">{c.label}</Link>
              <ul className="mt-5 space-y-3">
                {c.children.map((l) => (
                  <li key={l.id}>
                    <Link href={l.href} className="text-[14px] text-fg-2 transition-colors hover:text-fg">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {loose.length > 0 && (
            <nav aria-label="More links">
              <ul className="space-y-3">
                {loose.map((l) => (
                  <li key={l.id}>
                    <Link href={l.href} className="text-[14px] text-fg-2 transition-colors hover:text-fg">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>

        {show.offices && contact.offices.length > 0 && (
          <div className="grid gap-px border-y border-line bg-line sm:grid-cols-3">
            {contact.offices.map((o) => (
              <address key={o.city} className="bg-night-2 py-7 not-italic sm:px-6 sm:first:pl-0">
                <p className="font-display text-[22px] leading-none text-fg">{o.city}</p>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">{o.address}</p>
              </address>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-6 py-8 text-[13px] text-muted md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} {config?.copyright || footer.copyright}</p>
          {show.social && social.length > 0 && (
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {social.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1 transition-colors hover:text-fg">
                    {s.label}
                    <ArrowIcon className="size-3 -rotate-45 opacity-50 transition-opacity group-hover:opacity-100" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {show.legal && (
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {legal.map((l) => (
                <Link key={l.href} href={l.href} className="hover:text-fg">{l.label}</Link>
              ))}
            </div>
          )}
        </div>
      </Container>
      {show.wordmark && (
        <p aria-hidden className="pointer-events-none select-none text-center font-display text-[clamp(5rem,21vw,19rem)] leading-[0.75] tracking-[-0.04em] text-white/[0.035]">
          {brand.name}
        </p>
      )}
    </footer>
  );
}
