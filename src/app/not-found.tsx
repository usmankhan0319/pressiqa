import type { Metadata } from "next";
import { NotFoundContent } from "@/components/NotFoundContent";
import { SiteChrome } from "@/components/SiteChrome";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/**
 * Unmatched URLs render here, in the root layout (outside the (site) group), so it brings its own
 * header and footer. notFound() thrown inside a (site) route renders app/(site)/not-found.tsx
 * instead, which already sits inside the site chrome.
 */
export default function NotFound() {
  return (
    <SiteChrome>
      <NotFoundContent />
    </SiteChrome>
  );
}
