# Pressiqa platform architecture

One Next.js 16 application serves the public website, the REST API and the admin dashboard.
PostgreSQL is the source of truth for all CMS content, leads, media metadata, users and audit logs.

```
Browser ──► Next.js (App Router, Node runtime)
              ├─ src/app/(site)/**        public website (server components, ISR + cache tags)
              ├─ src/app/admin/**         admin dashboard (client UI over the REST API)
              ├─ src/app/api/v1/**        REST API (route handlers)
              ├─ src/app/media/[...key]   uploaded files
              └─ src/server/**            auth, RBAC, validation, services, audit, cache
                     │
                     ▼
              PostgreSQL (Drizzle ORM, SQL migrations in /drizzle)
              Local disk or mounted volume for uploads (UPLOAD_DIR)
```

## Why this stack

- **Keep the existing framework.** The project is already Next.js; route handlers give us a typed REST API in
  the same deploy, with no second service to run, secure or keep in sync.
- **PostgreSQL + Drizzle.** Relational data (roles ↔ permissions, case studies ↔ publications, posts ↔ tags),
  real constraints and indexes, and plain SQL migrations that can be reviewed. Drizzle adds no runtime engine.
- **No Redis.** Rate limits live in a Postgres table, sessions in Postgres, page caching in Next's data cache.
  Add Redis only if traffic needs it.
- **Sessions, not JWTs.** An opaque random token in an `HttpOnly`, `SameSite=Lax` cookie (`__Host-` prefixed in
  production). The database stores only its SHA-256, so a leaked DB dump can't be replayed. Sessions can be
  revoked instantly (logout, password change, deactivation).

## Folders

| Path | What |
|---|---|
| `src/db/schema.ts` | Tables, enums, indexes, relations. Migrations are generated from it. |
| `src/db/index.ts` | Connection pool + Drizzle instance. |
| `src/server/http.ts` | Response envelope, `ApiError`, `route()` wrapper, zod parsing, pagination, CSRF origin check. |
| `src/server/auth/*` | Password hashing (bcrypt), sessions, `requireApiUser()` / `requirePageUser()` guards. |
| `src/server/permissions.ts` | Permission keys and the four roles. Synced to the DB by the seed and admin CLI. |
| `src/server/rate-limit.ts` | Fixed-window limits stored in Postgres. |
| `src/server/audit.ts` | Audit log writer + field diff. |
| `src/server/cache.ts` | Cache tags and `invalidate()` called after every admin mutation. |
| `src/server/sanitize.ts` | HTML allow-list for rich text; plain-text stripping. |
| `src/server/modules/<module>/` | Zod schemas (`schema.ts`) and business logic (`service.ts`) per module. |
| `src/lib/content.ts` | Public read layer: cached DB queries used by the public pages. |
| `scripts/*.mts` | migrate, seed (imports the live site's content), create-admin, backup. |

## Content model

Routable documents (`pages`, `services`, `publications`, `case_studies`, `blog_posts`) share one column set:
`slug, title, eyebrow, subtitle, heroImage, heroStats, sections, seoTitle, seoDescription, ogImage, status,
publishedAt, sortOrder` plus timestamps and soft delete. `sections` is a JSON array of blocks
(`{heading, intro[], items[], images[], cta, stats[], cls}`) that the public templates render by shape, so the
admin can edit page bodies without code changes.

`pages.kind` is `page` (home, about, contact, legal…), `industry` or `location`. `pages.path` is the public URL.

Only `status = 'published'` (and `publishedAt <= now()`) rows with `deletedAt is null` are ever shown publicly.
A `scheduled` blog post becomes visible when its `publishedAt` passes (the public query checks the date, and pages
revalidate hourly as a backstop).

## Caching and invalidation

Public queries in `src/lib/content.ts` are wrapped in `unstable_cache` with tags from `src/server/cache.ts`
(`pages`, `services`, `publications`, `case-studies`, `testimonials`, `blog`, `faqs`, `navigation`, `settings`).
Every admin mutation calls `invalidate([...tags])`, so changes appear on the next request without a rebuild.
Detail routes keep `generateStaticParams` for the build and allow new slugs at runtime (`dynamicParams = true`).

## Security

- Passwords: bcrypt (cost 12), policy in `src/server/auth/password.ts`; unknown emails still run a hash compare.
- Login: 5 attempts per email+IP per 15 minutes, account lock for 15 minutes after 10 failures, audit-logged.
- CSRF: every cookie-authenticated mutation must come from our origin (`Sec-Fetch-Site` / `Origin` check) and the
  cookie is `SameSite=Lax`.
- RBAC: every admin handler calls `requireApiUser(req, "<permission>")`. Leads (personal data) need `leads.read`.
- Input: zod on every body and query; rich text sanitized with an allow-list; plain fields stripped of tags.
- SQL: Drizzle parameterizes everything; search input escapes `LIKE` wildcards.
- Uploads: size cap, extension + MIME + magic-byte check, random storage names, SVG rejected (script risk),
  served with `X-Content-Type-Options: nosniff` and `Content-Disposition` for non-images.
- Public forms: honeypot field, per-IP rate limit, IPs stored only as salted hashes.
- Audit log: logins, failed logins, every create/update/delete/publish, role changes, exports.

## API contract (v1)

All responses: `{ data }` or `{ data, meta: { page, pageSize, total, totalPages } }`, errors
`{ error: { code, message, details? } }` with 400/401/403/404/409/413/415/422/429/500.
JSON field names are the Drizzle field names in `src/db/schema.ts` (camelCase); timestamps are ISO strings.
List endpoints accept `page`, `pageSize` (≤100), `q`, `sort`, `order=asc|desc` and the filters listed.

### Public (no session)

| Method | Path | Notes |
|---|---|---|
| POST | `/api/v1/leads/contact` | `{firstName, lastName?, email, phone?, company?, service?, budget?, message, page?, website_url (honeypot)}` → 201 |
| POST | `/api/v1/leads/featured` | `{fullName, email, phone?, company?, jobTitle?, website?, targetPublications[], story, budget?, timeline?, page?, website_url}` → 201 |
| POST | `/api/v1/newsletter` | `{email, source?, website_url}` → 201 (idempotent, re-subscribes) |
| GET/POST | `/api/v1/newsletter/unsubscribe?token=` | |
| POST | `/api/v1/analytics/pageview` | `{path, referrer?}` → 204, no cookies, no IP stored |
| GET | `/api/v1/public/services`, `/public/services/:slug`, `/public/case-studies`, `/public/case-studies/:slug`, `/public/blog`, `/public/blog/:slug`, `/public/testimonials`, `/public/publications`, `/public/faqs?ownerType=&ownerId=`, `/public/navigation`, `/public/settings` | Published content only; `/public/settings` returns `isPublic` keys only |
| POST | `/api/contact/` | Legacy alias of `/api/v1/leads/contact` (kept so old form posts keep working) |

### Auth

| Method | Path | Body |
|---|---|---|
| POST | `/api/v1/auth/login` | `{email, password}` → sets cookie, returns `{user}` |
| POST | `/api/v1/auth/logout` | clears cookie |
| GET | `/api/v1/auth/me` | `{user: {id, email, name, role:{key,name}, permissions[]}}` |
| POST | `/api/v1/auth/password/forgot` | `{email}` → always 202 |
| POST | `/api/v1/auth/password/reset` | `{token, password}` |
| POST | `/api/v1/auth/password/change` | `{currentPassword, newPassword}` (session) |

### Admin (session + permission)

| Resource | Endpoints | Permission |
|---|---|---|
| Dashboard | `GET /api/v1/admin/dashboard` → counts, recent leads, recent content, recent activity, 30-day page views | `dashboard.view` |
| Content | `pages`, `services`, `publications`, `case-studies`, `blog-posts`, `testimonials`, `faqs`: `GET /api/v1/admin/<r>` (filters: `status`, plus `kind` for pages, `categoryId`/`tag` for posts, `ownerType`/`ownerId` for faqs, `approved` for testimonials), `POST`, `GET/PATCH/DELETE /api/v1/admin/<r>/:id` | read `content.read`; create/update `content.write`; changing `status`/`publishedAt`/`isApproved`/`isVerified` also needs `content.publish`; delete `content.delete` |
| Reorder | `PUT /api/v1/admin/<r>/order` `{ids: string[]}` | `content.write` |
| Blog taxonomy | `blog-categories`, `blog-tags`: list/create/update/delete | `content.write` |
| Navigation | `GET /api/v1/admin/navigation?menu=header|footer` (tree), `POST`, `PATCH/DELETE /:id`, `PUT /order {items:[{id,parentId,sortOrder}]}` | `navigation.write` (GET: `content.read`) |
| Settings | `GET /api/v1/admin/settings`, `PUT /api/v1/admin/settings/:key {value, isPublic?}` | `settings.read` / `settings.write` |
| Leads | `GET /api/v1/admin/leads/<contact|featured|newsletter>` (filters `status`, `from`, `to`, `q`), `GET/PATCH/DELETE /:id` (`{status, assignedTo}`), `GET/POST /:id/notes`, `GET /api/v1/admin/leads/<type>/export` (CSV) | `leads.read`, `leads.write`, `leads.delete`, `leads.export` |
| Media | `GET /api/v1/admin/media` (`q`, `folder`, `type`), `POST` multipart `file`, `altText?`, `folder?`, `PATCH/DELETE /:id` | `media.read`, `media.write`, `media.delete` |
| Users | `GET/POST /api/v1/admin/users`, `PATCH/DELETE /:id`, `GET /api/v1/admin/roles` | `users.manage` |
| Audit | `GET /api/v1/admin/audit-logs` (`actorId`, `entityType`, `action`, `from`, `to`) | `audit.read` |

Full request/response detail lives in `API_DOCUMENTATION.md`.
