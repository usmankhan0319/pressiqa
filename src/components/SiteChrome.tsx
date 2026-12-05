import { ViewTransition, type ReactNode } from "react";
import { getAppearance, getFeatureToggles, getNavigation, getSettings } from "@/lib/content";
import { filterNavByFeatures, isHrefEnabled } from "@/lib/features";
import { PageviewBeacon, ThirdPartyAnalytics } from "./Analytics";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { MotionRoot } from "./motion";
import { JsonLd, organizationLd } from "./seo";
import { SiteTheme } from "./theme/SiteTheme";

/**
 * Public site frame: skip link, header, main, footer, Organization JSON-LD and the page-view beacon.
 * Navigation and settings come from the CMS (tags: navigation, settings), so admin edits show up
 * without code changes. Used by the (site) layout and by the root not-found page. SiteTheme adds the
 * active theme + animation settings (server-rendered CSS, no flash) and the preview bar.
 */
export async function SiteChrome({ children }: { children: ReactNode }) {
  const [headerNav, footerNav, settings, appearance, features] = await Promise.all([
    getNavigation("header"),
    getNavigation("footer"),
    getSettings(),
    getAppearance(),
    getFeatureToggles(),
  ]);
  // Feature toggles (Admin → Configuration): links to disabled sections disappear, the newsletter
  // sign-up hides with its toggle, and a header CTA pointing at a disabled page is not shown.
  const header = filterNavByFeatures(headerNav, features);
  const footer = filterNavByFeatures(footerNav, features);
  // Same precedence as Header: appearance CTA, then a nav item marked as CTA, then the settings CTA.
  const h = appearance.header;
  const ctaHref = h.ctaLabel && h.ctaHref ? h.ctaHref : (header.find((i) => i.isCta)?.href ?? settings.cta.href);
  const headerConfig = isHrefEnabled(ctaHref, features) ? appearance.header : { ...appearance.header, showCta: false };
  const footerConfig = {
    ...appearance.footer,
    show: { ...appearance.footer.show, newsletter: appearance.footer.show.newsletter && features.newsletter },
    legalLinks: appearance.footer.legalLinks.filter((l) => isHrefEnabled(l.href, features)),
  };
  return (
    <MotionRoot>
    <SiteTheme>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[4px] focus:bg-fg focus:px-4 focus:py-2 focus:text-night"
      >
        Skip to content
      </a>
      <Header items={header} brandName={settings.brand.name} email={settings.contact.email} cta={{ label: settings.cta.label, href: settings.cta.href }} config={headerConfig} />
      <ViewTransition>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
      </ViewTransition>
      <Footer items={footer} settings={settings} config={footerConfig} />
      <JsonLd data={organizationLd(settings)} />
      <PageviewBeacon />
      <ThirdPartyAnalytics ga4Id={settings.analytics.ga4Id} clarityId={settings.analytics.clarityId} />
    </SiteTheme>
    </MotionRoot>
  );
}
