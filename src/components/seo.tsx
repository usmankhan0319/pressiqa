import type { Metadata } from "next";
import type { Faq, Page, SiteSettings } from "@/lib/content";
import { site } from "@/lib/site";

export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      // JSON.stringify output is safe here once "<" is escaped.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Metadata for a CMS document: seoTitle/seoDescription/ogImage, canonical URL, Open Graph and Twitter card. */
export function pageMetadata(p: Pick<Page, "seoTitle" | "title" | "description" | "path" | "ogImage" | "kind"> & { publishedAt?: string | null; updatedAt?: string }, opts: { title?: string; description?: string } = {}): Metadata {
  let title = opts.title || p.seoTitle || p.title || site.name;
  if (!/pressiqa/i.test(title) && title.length <= 50) title = `${title} | Pressiqa`;
  const description = opts.description || p.description || site.description;
  const images = p.ogImage ? [{ url: p.ogImage }] : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: p.path },
    openGraph: {
      title,
      description,
      url: p.path,
      siteName: site.name,
      locale: "en_US",
      type: p.kind === "blog" ? "article" : "website",
      ...(p.kind === "blog" && p.publishedAt ? { publishedTime: p.publishedAt, modifiedTime: p.updatedAt } : {}),
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: p.ogImage ? [p.ogImage] : undefined },
  };
}

/** Fallback metadata for a route whose page row is missing (keeps the route rendering). */
export function staticMetadata(path: string, title: string, description: string): Metadata {
  return pageMetadata({ path, title, seoTitle: title, description, ogImage: null, kind: "page" });
}

export function breadcrumbLd(items: { label: string; href: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ label: "Home", href: "/" }, ...items].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      item: site.url + c.href,
    })),
  };
}

export function faqLd(faqs: Faq[]) {
  if (!faqs.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function organizationLd(s: SiteSettings) {
  const hq = s.contact.offices[0];
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${site.url}/#organization`,
    name: s.brand.name,
    url: site.url,
    email: s.contact.email,
    description: s.brand.description,
    ...(s.brand.logoUrl ? { logo: s.brand.logoUrl.startsWith("/") ? site.url + s.brand.logoUrl : s.brand.logoUrl } : {}),
    sameAs: s.social.map((x) => x.href),
    ...(hq ? { address: { "@type": "PostalAddress", streetAddress: hq.address, addressCountry: hq.country } } : {}),
  };
}
