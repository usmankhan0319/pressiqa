import { NotFoundContent } from "@/components/NotFoundContent";

/**
 * notFound() from any (site) route lands here: the (site) layout already provides header, main and
 * footer, so this renders only the body. Next.js injects <meta name="robots" content="noindex"> for
 * not-found responses (segment-level not-found files cannot export metadata; the root one does).
 */
export default function SiteNotFound() {
  return <NotFoundContent />;
}
