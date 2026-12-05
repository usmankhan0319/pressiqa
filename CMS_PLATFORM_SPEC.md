# Pressiqa advanced CMS: implementation spec

This is the contract for the second phase of the admin platform: page builder, theme studio, animation
controls, header/footer builder, form builder, revisions with preview/publish, advanced media, configuration,
granular RBAC and CRM workflows. It extends ARCHITECTURE.md; where they disagree, this file wins.

Stack stays the same: one Next.js 16 app (modular monolith), PostgreSQL + Drizzle, REST under `/api/v1`.
No FastAPI service: the existing backend is TypeScript in the same app, and splitting it adds risk with no gain.

Rules that apply to everything below:
- Every control in the admin maps to a persisted, validated field that the public site reads. No setting
  without an effect, no fake preview, no client-only state pretending to be saved.
- No admin-supplied JavaScript, CSS text, or unsanitized HTML ever reaches the public site. Colors, sizes,
  fonts, animation presets and section props are validated against strict schemas (enums, ranges, hex colors).
- Drafts never leak: anonymous visitors only ever see published state.
- Every mutation is permission-checked on the server and audit-logged.

## 1. Revisions, drafts, preview, publish, schedule

### Data
`content_revisions`: `id uuid, entity_type, entity_id, version int, state (draft|scheduled|published|superseded),
data jsonb (full editable snapshot), note, scheduled_for timestamptz, created_by, created_at, published_by,
published_at`. Unique `(entity_type, entity_id, version)`; index `(entity_type, entity_id, state)`.

Versioned entity types: `page`, `service`, `publication`, `case_study`, `blog_post`, `theme`, `site_chrome`
(header + footer + nav snapshot), `form`.

### Workflow (same for every versioned entity)
- **Save draft** (`content.<module>.edit`): writes/updates the single open draft revision for that entity
  (one open draft per entity; saving again updates it). The live row is untouched. This is how editors work on
  live content without publishing it.
- **Preview** (`<module>.view` + session): `POST /api/v1/admin/preview` with `{entityType, entityId}` enables
  Next.js Draft Mode for that browser (cookie, httpOnly) and redirects to the public URL. Public loaders check
  `draftMode().isEnabled` AND a valid admin session with view permission; only then they read the open draft
  instead of the live row, and the page shows a fixed "Preview — not published" bar with an Exit button
  (`/api/v1/admin/preview/exit`). Anonymous visitors can't enable draft mode (the route requires a session),
  and draft-mode rendering is never cached for others (Next renders draft mode dynamically).
- **Publish** (`<module>.publish`): applies the draft snapshot to the live row in one transaction, marks the
  revision `published`, previous published revision `superseded`, invalidates cache tags and paths.
- **Schedule** (`<module>.publish`): sets the draft to `scheduled` with `scheduled_for`. A scheduler publishes due
  revisions: `src/instrumentation.ts` starts a 60s interval in the Node runtime (disable with
  `SCHEDULER_DISABLED=true`), and `POST /api/v1/cron/publish` (header `Authorization: Bearer $CRON_SECRET`) does the
  same for serverless hosts. Both are idempotent (row lock + state check).
- **Unpublish** (`<module>.publish`): sets live status to `draft`/`archived` (existing status field).
- **Version history**: `GET /api/v1/admin/revisions?entityType=&entityId=` lists versions with author/date/note;
  `GET /api/v1/admin/revisions/:id` returns the snapshot; a diff view in the admin compares two versions.
- **Restore** (`<module>.edit`): copies an old snapshot into the open draft (then publish as usual).
- The legacy direct `PATCH` on live rows stays for publishers (it creates a published revision automatically so
  history is complete). Editors without publish rights get 403 on live rows and are pointed to "Save draft".

## 2. Page builder

### Data
`pages.blocks jsonb` (array, default `[]`). A page with blocks renders them; a page without blocks falls back to
the legacy `sections` renderer (so the 137 imported pages keep working). The home page is converted to blocks by
the seed/migration script (`scripts/convert-home.mts`), reproducing the current home layout exactly, so the home
page becomes fully builder-managed.

Block shape (validated with zod, discriminated union on `type`):
```
{ id: string (nanoid), type: BlockType, enabled: boolean, name?: string,
  style: { background: "none"|"surface"|"raised"|"ivory"|"accent-glow"|"image", backgroundImage?: url,
           paddingTop: "none"|"sm"|"md"|"lg"|"xl", paddingBottom: same, width: "narrow"|"default"|"wide"|"full",
           align: "left"|"center", layout?: per-type enum, anchor?: slug },
  props: per-type object }
```
Block types and their props (all text plain, URLs http(s) or site-relative, images from the media library or URL):
`hero` (eyebrow, heading, accentWords, text, primaryCta, secondaryCta, visual: "case-cards"|"image"|"none",
image, caseStudyIds[]) · `textImage` (eyebrow, heading, paragraphs[], image, imageSide, cta) · `gallery`
(images[{src,alt,caption}], columns 2–4) · `servicesGrid` (heading, intro, serviceIds[] or "all",
layout "list"|"grid") · `testimonials` (heading, mode "videos"|"quotes"|"both", testimonialIds[] or auto, limit) ·
`publications` (heading/caption, source "showcase"|"selected", publicationIds[], layout "marquee"|"grid") ·
`stats` (heading, items[{value,label}] or source "settings") · `caseStudies` (heading, intro, caseStudyIds[] or
"featured", layout "editorial"|"grid", limit) · `faq` (heading, source "global"|"page"|"selected", faqIds[]) ·
`timeline` (heading, steps[{title,text}]) · `cta` (heading, text, primaryCta, secondaryCta) · `blogShowcase`
(heading, source "latest"|"category"|"selected", categoryId, postIds[], limit) · `contactForm` (heading, text,
formId) · `logoShowcase` (heading, logos[{src,alt,href}]) · `richText` (sanitized HTML from the TipTap editor).

### Public rendering
`src/components/blocks/` has one server component per type, built from the existing components (HeroStack,
ServicesList, Timeline, cards, FaqSection, CtaBand, forms) so the design stays identical. `BlockRenderer` maps
`style` to classes (fixed maps, never raw CSS) and skips disabled blocks.

### Admin
`/admin/pages/[id]/builder`: block list with drag-and-drop reorder, add-block picker (with descriptions), per-block
enable toggle, duplicate, delete, a properties panel generated from each block's schema (with media picker,
entity pickers for services/case studies/etc.), a style panel, and a live preview iframe (draft mode) that reloads
after each autosaved draft. Page actions: Save draft, Preview, Publish, Schedule, Version history, Duplicate page,
change slug/path (with uniqueness validation).

## 3. Theme studio

### Data
`theme_presets`: `id uuid, name, mode (dark|light), tokens jsonb, is_active boolean (exactly one active: partial
unique index), is_system boolean, created_by, timestamps, deleted_at`. Versioned via revisions (`theme`).

Tokens (zod-validated):
- colors: `background, background2, surface, raised, text, text2, muted, accent, accent2, highlight, highlight2,
  border, borderStrong, buttonBg, buttonText, buttonHoverBg, ivory, ink` (hex `#rrggbb` or `#rrggbbaa`).
- gradients: `heroGlow: {enabled, color, intensity 0–1}`.
- typography: `headingFont` and `bodyFont` from an allow-list of fonts loaded by next/font (Instrument Serif,
  Playfair Display, Fraunces, Inter, Manrope, DM Sans; non-default faces are not preloaded), `baseSize 14–20px`,
  `scale 1.1–1.5`, `headingWeight 300–700`, `bodyWeight 300–600`, `lineHeight 1.3–2`, `headingLetterSpacing
  -0.05–0.05em`, `bodyLetterSpacing`.
- layout: `containerWidth 1040–1600px`, `sectionSpacing 0.5–2 (multiplier)`, `radius 0–24px`,
  `buttonShape square|rounded|pill`, `shadow none|soft|medium`, `cardStyle bordered|filled|plain`,
  `imageRatio 4:3|16:10|1:1|3:4`.

### Application
`src/lib/theme.ts` turns active tokens into CSS custom properties that override the Tailwind theme variables
(`--color-night`, `--color-fg`, `--font-display`, `--radius-*`, etc.) and a few new variables
(`--container-max`, `--section-y`, `--btn-radius`). The (site) layout renders them in a `<style>` tag generated
only from validated values. Components that hard-code radii/containers are updated to use the variables.

### Admin
`/admin/theme`: preset list (create, duplicate, rename, delete non-system, activate), editor with color pickers
(with contrast warnings), font selects with samples, sliders, live preview iframe that receives unsaved tokens via
`postMessage` (only honoured in draft mode by an admin session), Save draft / Publish (= activate) / version history
/ restore. Seeded presets: "Midnight Editorial" (current, active) and "Ivory Editorial" (light).

## 4. Animation control panel

Setting key `animation` (versioned with `site_chrome`): `enabled, durationScale 0.5–2, easing
(quint|cubic|linear|spring-soft), entrance (fade-up|fade|scale|blur|none), hover (lift|glow|underline|none),
scrollReveal, pageTransitions, parallax, heroReveal, counters, marquee, disableOnMobile: {parallax, scrollReveal,
counters}`. Applied as `data-*` attributes on `<body>` plus CSS variables; globals.css and the motion components
read them. `prefers-reduced-motion` always wins. Admin `/admin/appearance/animation` with a preview iframe.

## 5. Header and footer builder

Setting keys `header` and `footer` (versioned together with navigation as `site_chrome`):
- header: `logoUrl, logoAlt, logoWidth, logoHeight, showWordmark, background (transparent|solid|blur),
  height 56–96, sticky (always|on-scroll-up|never), ctaLabel, ctaHref, showCta, mobileMenu (fullscreen|drawer)`.
- footer: `logoUrl, description, columns 2–5, show: {newsletter, offices, contacts, social, legal, wordmark},
  background (night|surface|ivory), copyright, legalLinks[{label,href}]`.
Admin `/admin/appearance/header-footer` with the existing navigation tree editor embedded.

## 6. Form builder

### Data
`forms`: `id, key (unique slug), name, purpose (contact|featured|custom), fields jsonb, settings jsonb, status,
timestamps, deleted_at`. `form_submissions` for custom forms: `id, form_id, data jsonb, files jsonb (private
storage keys), status (lead statuses), assigned_to, source jsonb, ip_hash, user_agent, timestamps, deleted_at`.
Field: `{id, key (snake_case), type (text|email|phone|textarea|number|select|radio|checkbox|date|file), label,
placeholder, help, required, width (full|half), options[{label,value}], validation {minLength, maxLength, min, max,
pattern from a preset list (url|phone|postal), accept (for file: images|documents|pdf), maxSizeMb ≤10}}`.
Settings: `successTitle, successMessage, submitLabel, notifyEmails[], notifyWebhook (https only, private IPs
blocked), storeIn (auto)`.

The existing Contact and Get Featured forms become forms with `purpose` contact/featured: the builder can change
labels, placeholders, help, order, required (except locked core fields: email always required; contact: firstName,
message; featured: fullName, story), options and messages. Their submissions keep going to `contact_submissions` /
`featured_applications` (extra custom fields go into a new `extra jsonb` column) so the CRM keeps working.

Public: `POST /api/v1/forms/:key/submit` (multipart when files) validates against the stored field schema, honeypot,
per-IP rate limit, file checks (same magic-byte validation as media, private storage outside the public `/media`
route; admins download via `GET /api/v1/admin/forms/submissions/:id/files/:fileId`).

## 7. Media

Add to `media_assets`: `version int, thumbnail_key, tags text[], usage_count (cached), checksum`.
- Thumbnails (400px WebP) generated with sharp on upload/replace; images wider than 2560px are downscaled.
- Replace: `PUT /api/v1/admin/media/:id/file` keeps the id and URL (`/media/<key>?v=<version>` in new references),
  bumps `version`; served with `Cache-Control: public, max-age=3600, must-revalidate` + ETag instead of immutable.
- Usage: `GET /api/v1/admin/media/:id/usage` scans text/jsonb columns of content tables, settings and themes for the
  asset URL; delete returns 409 with the usage list when the asset is referenced by published content.
- Folders (existing `folder`) + tags + type filters + search.

## 8. Configuration

Settings keys added: `site` (title, description, phone, address), `features` (newsletter, getFeatured, blog,
testimonials, caseStudies toggles hide nav items/sections/routes return 404 when off), `maintenance` (enabled,
title, message; admins with a session still see the site; visitors get a 503 page with `Retry-After`).
Secrets (SMTP, DB, salts, CRON_SECRET, webhooks signing keys) stay in environment variables only and are never
stored in settings; the settings validator rejects unknown keys.

## 9. Granular RBAC

Permissions become `module.action`:
modules `dashboard, pages, services, publications, case_studies, testimonials, blog, faqs, forms, media,
navigation, theme, settings, leads, users, roles, audit`; actions `view, create, edit, publish, delete` (content),
`view, edit, assign, export, delete` (leads), `manage` (navigation, theme, settings, users, roles), `view` (audit,
dashboard). Roles (system, seeded): `super_admin` (all, locked), `admin`, `content_manager`, `editor`,
`marketing_manager` (theme, navigation, forms, leads view/export, settings view), `support_agent` (leads view/edit/
assign, read content), `viewer`. Role permissions are editable in `/admin/roles` (permission matrix) except
super_admin; seeding never overwrites edited role permissions (only adds missing system roles). Only users with
`roles.manage` can edit roles; nobody can grant permissions they don't hold; the last super_admin can't be demoted.

## 10. CRM

- `lead_activities`: `id, lead_type (contact|featured|newsletter|form), lead_id, actor_id, kind (created|status|
  assigned|note|email|export), data jsonb, created_at` — written by every lead change; shown as a timeline.
- `source jsonb` on all lead tables: `utm_source, utm_medium, utm_campaign, utm_term, utm_content, referrer,
  landingPage, page` captured by the public forms (first-touch stored in sessionStorage).
- Assignment to users with `leads.edit`; filters by assignee, source, status, date range; CSV export includes
  source and assignee.
- `notification_rules`: `id, name, enabled, trigger (lead.created|lead.status_changed), filter jsonb (leadType,
  formKey, status), actions jsonb ([{type: email, to[]}, {type: webhook, url}]), timestamps`. Executed after the
  response; webhook URLs must be https and resolve to public IPs; failures logged and recorded as activities.

## 11. Public synchronization and caching

Cache tags gain `theme`, `forms`, `blocks` (pages tag covers blocks). Every publish/activate/settings change calls
`invalidate()`. Draft-mode requests bypass caches. A test matrix (tests/sync.test.ts and the e2e checklist in
PRESSIQA_FINAL_VERIFICATION.md) proves each customization: change → save → reload admin → public reflects →
restore.

## Ownership for implementation agents

| Agent | Owns |
|---|---|
| Backend platform | `src/db/schema.ts` additions + migrations, `src/server/**` (revisions, preview, scheduler, theme, forms, media, rbac, crm, settings validators), `src/app/api/**`, `src/instrumentation.ts`, `tests/**`, scripts |
| Public rendering | `src/components/**` (not admin), `src/app/(site)/**`, `src/lib/**`, `src/app/globals.css` |
| Admin builder UI | `src/app/admin/**`, `src/components/admin/**` |
