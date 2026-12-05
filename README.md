# Pressiqa website

The public Pressiqa website: Next.js 16 (App Router, React 19, Tailwind CSS 4), rendering published CMS
content straight from PostgreSQL (read-only, through Drizzle). One of three apps; see
`../SPLIT_CONTRACT.md` for the full contract.

| App | Owns | Dev port |
|---|---|---|
| **pressiqa** (this repo) | public pages `src/app/(site)/**`, `sitemap.ts`, `robots.ts`, `not-found.tsx`, public components, `src/lib/**`, `src/proxy.ts` (maintenance), `/api/revalidate/`, `/api/preview/` | 3200 |
| pressiqa-backend | `/api/v1/**`, `/media/**`, schema + migrations, seed/admin scripts, cron | 4000 |
| pressiqa-admin | `/admin/**` | 3300 |

## What this app does and does not do

- **Reads** the database directly in `src/lib/content.ts` (wrapped in `unstable_cache` with tags) and in
  `src/components/theme/maintenance.ts`. It never writes.
- **Proxies** `/api/v1/:path*` and `/media/:path*` to `BACKEND_URL` with Next `rewrites` (`next.config.ts`),
  so forms (contact, get featured, newsletter, form-builder forms) and the analytics beacon keep posting
  same-origin to `/api/v1/...`, and CMS media URLs (`/media/<key>`) keep working with `next/image`.
  The rewrites are `afterFiles` rather than `fallback`: the `(site)/[...slug]` catch-all would otherwise
  match `/api/v1/...` and `/media/...` first. This app's own `/api/revalidate/` and `/api/preview/` still win.
- **`POST /api/revalidate/`**: the backend calls it after every CMS mutation with
  `Authorization: Bearer $REVALIDATE_SECRET` and `{ tags, paths, immediate }`. Timing-safe secret check,
  then `revalidateTag(tag, immediate ? { expire: 0 } : "max")` and `revalidatePath(path)`.
- **`GET /api/preview/?token=…&redirect=…`**: the backend's admin preview endpoint checks the admin's
  permission and redirects here with a 5-minute token
  `base64url(JSON {exp, path, uid}) + "." + base64url(HMAC-SHA256(PREVIEW_SECRET, payload))`.
  A valid token (signature, expiry, `redirect === path`) enables Draft Mode and redirects to the page.
  `GET /api/preview/exit/?redirect=…` (the preview bar's "Exit preview" link) disables it.
- **Draft preview data**: in Draft Mode, `content.ts` merges the open draft revision (`content_revisions`)
  over the live row. The Draft Mode cookie is the proof of access (only a backend-signed token sets it);
  there is no session lookup on the website. Next 16 sets that cookie with `SameSite=None; Secure` outside
  `next dev`, so preview also works inside the admin's cross-site iframe.
- **Maintenance** (`src/proxy.ts`): reads `config_maintenance` from the DB (cached 15 s) and answers 503 to
  visitors. Requests carrying the Draft Mode cookie (`__prerender_bypass`) pass through.

## Shared code (keep in sync by hand)

- `src/db/schema.ts`: identical copy of the backend's schema (the backend owns migrations).
- `src/lib/cms/page-builder.ts`, `src/lib/cms/validators.ts`, `src/lib/cms/sanitize.ts`: render-side copies
  of the backend's page-builder block schemas, validators and sanitizer (blocks are re-validated and
  rich text re-sanitized on read).
- `src/lib/cache-tags.ts`: tag names must match the backend's `TAGS` / `CMS_TAGS`.

## Local development

Requirements: Node.js 20.9+, the shared PostgreSQL database already migrated and seeded by
pressiqa-backend, and the backend running on port 4000 (for forms and media).

```bash
npm install
cp .env.example .env.local   # DATABASE_URL, BACKEND_URL, SITE_URL, ADMIN_URL, REVALIDATE_SECRET, PREVIEW_SECRET
npm run dev                  # http://localhost:3200
```

| Command | |
|---|---|
| `npm run dev` | Development server on port 3200 |
| `npm run build` / `npm start` | Production build (pre-renders pages from the database) / server on 3200 |
| `npm test` | Unit tests (vitest): revalidate and preview routes; no database needed |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |

## Environment variables

| Var | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | yes (build + runtime) | Postgres; Neon **pooled** URL on Vercel. Read-only use. |
| `DATABASE_POOL_MAX`, `DATABASE_PREPARE` | no | Pool size (default 10); `false` behind a transaction-mode pooler. |
| `BACKEND_URL` | yes | Backend origin for the `/api/v1` and `/media` rewrites. Compiled in at build time. |
| `SITE_URL` | yes | This site's public origin. |
| `ADMIN_URL` | yes | Admin origin: added to CSP `frame-ancestors` (the admin frames the site for page-builder preview and Theme Studio; no `X-Frame-Options` is sent) and allowed to post live theme-preview messages. |
| `REVALIDATE_SECRET` | yes | ≥ 32 chars, same value as the backend. |
| `PREVIEW_SECRET` | yes | ≥ 32 chars, same value as the backend. |

## Vercel

- New project from this repo, framework preset **Next.js**, root directory `/`, build command `npm run build`,
  install command `npm install`, Node.js 20+.
- Set every variable above for Production and Preview. `DATABASE_URL` must be available at **build time**
  (pages are pre-rendered from the database) and `BACKEND_URL` / `ADMIN_URL` too (rewrites and headers are
  computed when `next.config.ts` is loaded). Redeploy after changing them.
- Images: CMS media is `/media/<key>`; the backend answers 307 to Vercel Blob
  (`*.public.blob.vercel-storage.com`), which is in `images.remotePatterns` and the CSP `img-src`/`media-src`.
- No cron and no Blob token here: both belong to the backend.
- `output: "standalone"` is harmless on Vercel and keeps the `Dockerfile` working for self-hosting.

The other `*.md` files in this folder (`ARCHITECTURE.md`, `CMS_PLATFORM_SPEC.md`, `PRESSIQA_*`) describe the
single app before the split and are kept for history.
