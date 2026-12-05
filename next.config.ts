import type { NextConfig } from "next";

const dev = process.env.NODE_ENV !== "production";

/** Origin of an env URL, or null when unset/invalid ("https://x.com/admin/" → "https://x.com"). */
function origin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/** The backend (owns /api/v1/** and /media/**). Required in production. */
const backend = origin(process.env.BACKEND_URL) ?? "http://localhost:4000";
/**
 * The admin app embeds this site in iframes (page-builder preview, Theme Studio). Draft Mode works in that
 * cross-site iframe because Next sets `__prerender_bypass` with SameSite=None; Secure outside development.
 */
const admin = origin(process.env.ADMIN_URL);

// Third-party origins the site may load. GA4/Clarity are only used when their IDs are set in Settings.
const analytics = "https://www.googletagmanager.com https://www.google-analytics.com https://*.clarity.ms";
// Uploaded media lives in Vercel Blob in production (the backend's /media/<key> 307-redirects there).
const blob = "https://*.public.blob.vercel-storage.com";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} ${analytics}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://pressiqa.com ${blob} https://img.youtube.com https://www.google-analytics.com https://*.clarity.ms`,
  `media-src 'self' https://pressiqa.com ${blob}`,
  "font-src 'self'",
  "frame-src 'self' https://www.youtube-nocookie.com",
  `connect-src 'self' ${analytics}${dev ? " ws:" : ""}`,
  `frame-ancestors 'self'${admin ? ` ${admin}` : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // No X-Frame-Options: it cannot name another origin, and CSP frame-ancestors (above) supersedes it.
  // The admin app frames the site (page-builder preview, Theme Studio).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  trailingSlash: true,
  poweredByHeader: false,
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  images: {
    // Local sources ("/media/<key>" via the rewrite below, "/..." static files) are allowed by default.
    // In production /media/<key> answers 307 to Blob; the optimizer follows it if the host is listed here.
    remotePatterns: [new URL("https://pressiqa.com/wp-content/**"), { protocol: "https", hostname: "*.public.blob.vercel-storage.com", pathname: "/**" }],
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    // Old WordPress URL still linked from imported blog content; the magazines index lives at /magazines/.
    return [{ source: "/magazine/", destination: "/magazines/", permanent: true }];
  },
  async rewrites() {
    // The browser only talks to this origin; Next proxies the API and media to the backend.
    // These are `afterFiles` rewrites (the array form): this app's own files and routes
    // (/api/revalidate/, /api/preview/) still win, but they run before dynamic routes, so the
    // (site)/[...slug] catch-all cannot swallow /api/v1/... or /media/... (a `fallback` rewrite would
    // never be reached because the catch-all matches first).
    // trailingSlash is on here and on the backend: API URLs end in "/" (the site's own trailing-slash
    // redirect runs first), media files do not ("/media/a.jpg"). Keep the slash in the destination,
    // or the backend would answer 308 back to this origin.
    return [
      { source: "/api/v1/:path*/", destination: `${backend}/api/v1/:path*/` },
      { source: "/api/v1/:path*", destination: `${backend}/api/v1/:path*` },
      { source: "/media/:path*/", destination: `${backend}/media/:path*/` },
      { source: "/media/:path*", destination: `${backend}/media/:path*` },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
