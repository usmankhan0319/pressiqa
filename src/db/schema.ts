/**
 * Pressiqa database schema (PostgreSQL, Drizzle ORM).
 * This file is the single source of truth for tables; migrations in /drizzle are generated from it
 * with `npm run db:generate`. See DATABASE.md for the entity overview.
 */
import { relations, sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  index,
  inet,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/* ───────────────────────── shared types ───────────────────────── */

/** Structured content block, same shape the public templates render (see src/components/Sections.tsx). */
export type ContentItem = {
  title: string;
  level: string;
  text: string[];
  image: string | null;
  href: string | null;
  stat: string | null;
};
export type ContentSection = {
  heading: string;
  intro: string[];
  items: ContentItem[];
  images: string[];
  cta: { label: string; href: string } | null;
  stats: { value: string; label: string }[];
  cls: string;
};
export type StatValue = { value: string; label: string };

export const contentStatus = pgEnum("content_status", ["draft", "scheduled", "published", "archived"]);
export const pageKind = pgEnum("page_kind", ["page", "industry", "location"]);
export const leadStatus = pgEnum("lead_status", ["new", "contacted", "qualified", "in_progress", "converted", "closed"]);
export const leadType = pgEnum("lead_type", ["contact", "featured", "newsletter"]);
export const subscriberStatus = pgEnum("subscriber_status", ["subscribed", "unsubscribed"]);
export const navMenu = pgEnum("nav_menu", ["header", "footer"]);
export const revisionState = pgEnum("revision_state", ["draft", "scheduled", "published", "superseded"]);
export const themeMode = pgEnum("theme_mode", ["dark", "light"]);
export const formPurpose = pgEnum("form_purpose", ["contact", "featured", "custom"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
const softDelete = { deletedAt: timestamp("deleted_at", { withTimezone: true }) };

/**
 * Columns shared by every routable, CMS-managed document (pages, services, publications,
 * case studies, blog posts): slug, hero copy, structured sections, SEO and publishing state.
 */
const documentColumns = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 200 }).notNull(),
  title: varchar("title", { length: 300 }).notNull(),
  eyebrow: varchar("eyebrow", { length: 120 }),
  subtitle: text("subtitle"),
  heroImage: text("hero_image"),
  heroStats: jsonb("hero_stats").$type<StatValue[]>().notNull().default([]),
  sections: jsonb("sections").$type<ContentSection[]>().notNull().default([]),
  seoTitle: varchar("seo_title", { length: 300 }),
  seoDescription: varchar("seo_description", { length: 500 }),
  ogImage: text("og_image"),
  status: contentStatus("status").notNull().default("draft"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdBy: uuid("created_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  ...timestamps,
  ...softDelete,
});

/* ───────────────────────── auth & access ───────────────────────── */

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 80 }).notNull(),
  description: text("description"),
  /** Seeded from src/server/permissions.ts; system roles can't be deleted. */
  isSystem: boolean("is_system").notNull().default(false),
  /** Locked roles (super_admin) always hold every permission and can't be edited. */
  isLocked: boolean("is_locked").notNull().default(false),
  /** Set when an admin edits the permission matrix; sync-roles then keeps the edited grants. */
  permissionsCustomizedAt: timestamp("permissions_customized_at", { withTimezone: true }),
  ...timestamps,
});

export const permissions = pgTable("permissions", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 60 }).notNull().unique(),
  description: text("description"),
});

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: integer("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
    permissionId: integer("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.roleId, t.permissionId] })],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 254 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    passwordHash: text("password_hash").notNull(),
    roleId: integer("role_id").notNull().references(() => roles.id),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    failedLogins: integer("failed_logins").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`).where(sql`deleted_at is null`)],
);

/** Session ids are SHA-256 hashes of the cookie token; the raw token never touches the database. */
export const sessions = pgTable(
  "sessions",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ip: inet("ip"),
    userAgent: varchar("user_agent", { length: 400 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("sessions_user_idx").on(t.userId), index("sessions_expires_idx").on(t.expiresAt)],
);

export const passwordResetTokens = pgTable(
  "password_reset_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("password_reset_user_idx").on(t.userId)],
);

/** Fixed-window counters shared across app instances (login, forms, password reset). */
export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 200 }).primaryKey(),
  count: integer("count").notNull().default(0),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

/* ───────────────────────── content ───────────────────────── */

/** Static pages (home, about, contact, legal…) plus the industry and location landing pages. */
export const pages = pgTable(
  "pages",
  {
    ...documentColumns(),
    kind: pageKind("kind").notNull().default("page"),
    /** Public URL path with trailing slash, e.g. "/about-us/" or "/industries/ai-pr-agency/". */
    path: varchar("path", { length: 300 }).notNull(),
    /** Long-form HTML body (legal pages). Sanitized on write. */
    bodyHtml: text("body_html"),
    /** Page-builder blocks (validated by src/server/modules/page-builder/schema.ts). Empty = legacy `sections` renderer. */
    blocks: jsonb("blocks").$type<unknown[]>().notNull().default([]),
  },
  (t) => [
    uniqueIndex("pages_path_idx").on(t.path).where(sql`deleted_at is null`),
    index("pages_kind_status_idx").on(t.kind, t.status),
  ],
);

export const services = pgTable(
  "services",
  {
    ...documentColumns(),
    name: varchar("name", { length: 120 }).notNull(),
    summary: text("summary"),
    icon: varchar("icon", { length: 40 }),
    cardImage: text("card_image"),
    isFeatured: boolean("is_featured").notNull().default(false),
  },
  (t) => [uniqueIndex("services_slug_idx").on(t.slug).where(sql`deleted_at is null`), index("services_status_order_idx").on(t.status, t.sortOrder)],
);

/**
 * Media outlets. Each row can carry a "get featured in X" landing page (sections/SEO) and showcase data.
 * Only rows with isVerified AND showInShowcase appear in the public "featured in" strip.
 */
export const publications = pgTable(
  "publications",
  {
    ...documentColumns(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    logoUrl: text("logo_url"),
    websiteUrl: text("website_url"),
    isVerified: boolean("is_verified").notNull().default(false),
    showInShowcase: boolean("show_in_showcase").notNull().default(false),
  },
  (t) => [uniqueIndex("publications_slug_idx").on(t.slug).where(sql`deleted_at is null`), index("publications_showcase_idx").on(t.showInShowcase, t.isVerified)],
);

export const caseStudies = pgTable(
  "case_studies",
  {
    ...documentColumns(),
    clientName: varchar("client_name", { length: 160 }).notNull(),
    clientRole: varchar("client_role", { length: 200 }),
    category: varchar("category", { length: 80 }),
    industry: varchar("industry", { length: 80 }),
    results: jsonb("results").$type<StatValue[]>().notNull().default([]),
    isFeatured: boolean("is_featured").notNull().default(false),
  },
  (t) => [uniqueIndex("case_studies_slug_idx").on(t.slug).where(sql`deleted_at is null`), index("case_studies_status_idx").on(t.status, t.sortOrder)],
);

export const caseStudyPublications = pgTable(
  "case_study_publications",
  {
    caseStudyId: uuid("case_study_id").notNull().references(() => caseStudies.id, { onDelete: "cascade" }),
    publicationId: uuid("publication_id").notNull().references(() => publications.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.caseStudyId, t.publicationId] })],
);

export const testimonials = pgTable(
  "testimonials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    authorName: varchar("author_name", { length: 160 }).notNull(),
    authorTitle: varchar("author_title", { length: 200 }),
    company: varchar("company", { length: 160 }),
    quote: text("quote"),
    videoUrl: text("video_url"),
    posterUrl: text("poster_url"),
    logoUrl: text("logo_url"),
    avatarUrl: text("avatar_url"),
    category: varchar("category", { length: 80 }),
    caseStudyId: uuid("case_study_id").references(() => caseStudies.id, { onDelete: "set null" }),
    isApproved: boolean("is_approved").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    ...timestamps,
    ...softDelete,
  },
  (t) => [index("testimonials_approved_idx").on(t.isApproved, t.sortOrder)],
);

export const blogCategories = pgTable("blog_categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  description: text("description"),
  ...timestamps,
});

export const blogTags = pgTable("blog_tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 80 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blogPosts = pgTable(
  "blog_posts",
  {
    ...documentColumns(),
    excerpt: text("excerpt"),
    contentHtml: text("content_html").notNull().default(""),
    categoryId: integer("category_id").references(() => blogCategories.id, { onDelete: "set null" }),
    authorName: varchar("author_name", { length: 120 }),
    authorImage: text("author_image"),
    readMinutes: integer("read_minutes"),
  },
  (t) => [
    uniqueIndex("blog_posts_slug_idx").on(t.slug).where(sql`deleted_at is null`),
    index("blog_posts_status_published_idx").on(t.status, t.publishedAt),
    index("blog_posts_category_idx").on(t.categoryId),
  ],
);

export const blogPostTags = pgTable(
  "blog_post_tags",
  {
    postId: uuid("post_id").notNull().references(() => blogPosts.id, { onDelete: "cascade" }),
    tagId: integer("tag_id").notNull().references(() => blogTags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.tagId] })],
);

/**
 * FAQs. ownerType/ownerId attach a question to a document ("page", "service", "publication",
 * "case_study", "blog_post"); ownerType "global" with a null ownerId is the home-page FAQ.
 */
export const faqs = pgTable(
  "faqs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    question: text("question").notNull(),
    answer: text("answer").notNull(),
    ownerType: varchar("owner_type", { length: 30 }).notNull().default("global"),
    ownerId: uuid("owner_id"),
    sortOrder: integer("sort_order").notNull().default(0),
    isVisible: boolean("is_visible").notNull().default(true),
    ...timestamps,
  },
  (t) => [index("faqs_owner_idx").on(t.ownerType, t.ownerId, t.sortOrder)],
);

export const navigationItems = pgTable(
  "navigation_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    menu: navMenu("menu").notNull().default("header"),
    label: varchar("label", { length: 80 }).notNull(),
    href: varchar("href", { length: 500 }).notNull(),
    description: varchar("description", { length: 300 }),
    parentId: uuid("parent_id").references((): AnyPgColumn => navigationItems.id, { onDelete: "cascade" }),
    /** Optional grouping inside a dropdown, e.g. "Services", "Industries", "Locations". */
    groupLabel: varchar("group_label", { length: 80 }),
    sortOrder: integer("sort_order").notNull().default(0),
    isVisible: boolean("is_visible").notNull().default(true),
    isCta: boolean("is_cta").notNull().default(false),
    ...timestamps,
  },
  (t) => [index("navigation_menu_idx").on(t.menu, t.parentId, t.sortOrder)],
);

/** Key/value settings. Only rows with isPublic=true are ever sent to the public site. */
export const websiteSettings = pgTable("website_settings", {
  key: varchar("key", { length: 80 }).primaryKey(),
  value: jsonb("value").notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/* ───────────────────────── leads ───────────────────────── */

const leadColumns = () => ({
  id: uuid("id").primaryKey().defaultRandom(),
  status: leadStatus("status").notNull().default("new"),
  assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
  sourcePage: varchar("source_page", { length: 300 }),
  /** SHA-256 of the client IP with a server salt: enough for abuse checks, not reversible. */
  ipHash: varchar("ip_hash", { length: 64 }),
  userAgent: varchar("user_agent", { length: 400 }),
  /** First-touch attribution: utm_*, referrer, landingPage, page (see crm/schema.ts). */
  attribution: jsonb("attribution").$type<Record<string, string>>(),
  /** Extra answers from form-builder fields that have no dedicated column. */
  extra: jsonb("extra").$type<Record<string, unknown>>(),
  ...timestamps,
  ...softDelete,
});

export const contactSubmissions = pgTable(
  "contact_submissions",
  {
    ...leadColumns(),
    firstName: varchar("first_name", { length: 80 }).notNull(),
    lastName: varchar("last_name", { length: 80 }),
    email: varchar("email", { length: 254 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    company: varchar("company", { length: 160 }),
    service: varchar("service", { length: 120 }),
    budget: varchar("budget", { length: 80 }),
    message: text("message").notNull(),
  },
  (t) => [index("contact_status_created_idx").on(t.status, t.createdAt), index("contact_email_idx").on(t.email)],
);

export const featuredApplications = pgTable(
  "featured_applications",
  {
    ...leadColumns(),
    fullName: varchar("full_name", { length: 160 }).notNull(),
    email: varchar("email", { length: 254 }).notNull(),
    phone: varchar("phone", { length: 40 }),
    company: varchar("company", { length: 160 }),
    jobTitle: varchar("job_title", { length: 160 }),
    website: varchar("website", { length: 300 }),
    targetPublications: jsonb("target_publications").$type<string[]>().notNull().default([]),
    story: text("story").notNull(),
    budget: varchar("budget", { length: 80 }),
    timeline: varchar("timeline", { length: 80 }),
  },
  (t) => [index("featured_status_created_idx").on(t.status, t.createdAt), index("featured_email_idx").on(t.email)],
);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 254 }).notNull(),
    status: subscriberStatus("status").notNull().default("subscribed"),
    leadStatus: leadStatus("lead_status").notNull().default("new"),
    source: varchar("source", { length: 300 }),
    attribution: jsonb("attribution").$type<Record<string, string>>(),
    unsubscribeToken: varchar("unsubscribe_token", { length: 64 }).notNull(),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull().defaultNow(),
    unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("newsletter_email_lower_idx").on(sql`lower(${t.email})`),
    uniqueIndex("newsletter_token_idx").on(t.unsubscribeToken),
  ],
);

export const leadNotes = pgTable(
  "lead_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadType: leadType("lead_type").notNull(),
    leadId: uuid("lead_id").notNull(),
    authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("lead_notes_lead_idx").on(t.leadType, t.leadId, t.createdAt)],
);

/* ───────────────────────── media, analytics, audit ───────────────────────── */

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Storage key relative to the upload root, e.g. "2026/12/3f2a…-forbes-logo.webp". */
    storageKey: varchar("storage_key", { length: 400 }).notNull().unique(),
    filename: varchar("filename", { length: 255 }).notNull(),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    altText: varchar("alt_text", { length: 300 }),
    folder: varchar("folder", { length: 120 }).notNull().default("general"),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    /** Bumped on every file replace; new references use /media/<key>?v=<version>. */
    version: integer("version").notNull().default(1),
    /** 400px WebP thumbnail storage key (images only). */
    thumbnailKey: varchar("thumbnail_key", { length: 400 }),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    /** Cached result of the last usage scan. */
    usageCount: integer("usage_count").notNull().default(0),
    /** SHA-256 of the current file. */
    checksum: varchar("checksum", { length: 64 }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [index("media_folder_idx").on(t.folder, t.createdAt), index("media_tags_idx").using("gin", t.tags)],
);

/** First-party, cookie-less page view counts. No IPs or user identifiers are stored. */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    type: varchar("type", { length: 40 }).notNull().default("page_view"),
    path: varchar("path", { length: 300 }).notNull(),
    referrer: varchar("referrer", { length: 300 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("analytics_created_idx").on(t.createdAt), index("analytics_path_idx").on(t.path, t.createdAt)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    action: varchar("action", { length: 60 }).notNull(),
    entityType: varchar("entity_type", { length: 60 }).notNull(),
    entityId: varchar("entity_id", { length: 64 }),
    summary: varchar("summary", { length: 300 }),
    changes: jsonb("changes"),
    ip: inet("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt), index("audit_entity_idx").on(t.entityType, t.entityId)],
);

/* ───────────────────────── CMS platform (revisions, theme, forms, CRM) ───────────────────────── */

/**
 * Versioned snapshots of editable entities (page, service, publication, case_study, blog_post, theme,
 * site_chrome, form). At most one open (draft|scheduled) revision per entity.
 */
export const contentRevisions = pgTable(
  "content_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entityType: varchar("entity_type", { length: 40 }).notNull(),
    /** uuid of the entity, or "main" for the singleton site_chrome. */
    entityId: varchar("entity_id", { length: 64 }).notNull(),
    version: integer("version").notNull(),
    state: revisionState("state").notNull().default("draft"),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    note: varchar("note", { length: 500 }),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    publishedBy: uuid("published_by").references(() => users.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("content_revisions_version_idx").on(t.entityType, t.entityId, t.version),
    index("content_revisions_state_idx").on(t.entityType, t.entityId, t.state),
    uniqueIndex("content_revisions_open_idx").on(t.entityType, t.entityId).where(sql`state in ('draft', 'scheduled')`),
    index("content_revisions_due_idx").on(t.scheduledFor).where(sql`state = 'scheduled'`),
  ],
);

export const themePresets = pgTable(
  "theme_presets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 80 }).notNull(),
    mode: themeMode("mode").notNull().default("dark"),
    /** Validated by src/server/modules/theme/schema.ts (themeTokensSchema). */
    tokens: jsonb("tokens").$type<Record<string, unknown>>().notNull(),
    isActive: boolean("is_active").notNull().default(false),
    isSystem: boolean("is_system").notNull().default(false),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    uniqueIndex("theme_presets_active_idx").on(t.isActive).where(sql`is_active and deleted_at is null`),
    uniqueIndex("theme_presets_name_idx").on(sql`lower(${t.name})`).where(sql`deleted_at is null`),
  ],
);

/** Form-builder definitions. contact/featured forms feed the existing lead tables; custom forms feed form_submissions. */
export const forms = pgTable(
  "forms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: varchar("key", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    purpose: formPurpose("purpose").notNull().default("custom"),
    /** FormField[] (src/server/modules/forms/schema.ts). */
    fields: jsonb("fields").$type<unknown[]>().notNull().default([]),
    /** FormSettings (src/server/modules/forms/schema.ts). */
    settings: jsonb("settings").$type<Record<string, unknown>>().notNull().default({}),
    status: contentStatus("status").notNull().default("draft"),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [
    uniqueIndex("forms_key_idx").on(t.key).where(sql`deleted_at is null`),
    uniqueIndex("forms_purpose_idx").on(t.purpose).where(sql`purpose <> 'custom' and deleted_at is null`),
  ],
);

export const formSubmissions = pgTable(
  "form_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    /** [{id, field, key (private storage key), name, mimeType, size}] — never served publicly. */
    files: jsonb("files").$type<{ id: string; field: string; key: string; name: string; mimeType: string; size: number }[]>().notNull().default([]),
    status: leadStatus("status").notNull().default("new"),
    assignedTo: uuid("assigned_to").references(() => users.id, { onDelete: "set null" }),
    attribution: jsonb("attribution").$type<Record<string, string>>(),
    ipHash: varchar("ip_hash", { length: 64 }),
    userAgent: varchar("user_agent", { length: 400 }),
    ...timestamps,
    ...softDelete,
  },
  (t) => [index("form_submissions_form_idx").on(t.formId, t.createdAt), index("form_submissions_status_idx").on(t.status, t.createdAt)],
);

/**
 * CRM timeline. Rows are written by database triggers on the lead tables (created / status / assigned /
 * note) so every code path is covered; the actor comes from the transaction-local `pq.actor_id` setting.
 */
export const leadActivities = pgTable(
  "lead_activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** contact | featured | newsletter | form */
    leadType: varchar("lead_type", { length: 20 }).notNull(),
    leadId: uuid("lead_id").notNull(),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    /** created | status | assigned | note | email | export | notification */
    kind: varchar("kind", { length: 20 }).notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    /** When notification rules were evaluated for this activity (created/status only). */
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("lead_activities_lead_idx").on(t.leadType, t.leadId, t.createdAt),
    index("lead_activities_pending_idx").on(t.createdAt).where(sql`processed_at is null and kind in ('created', 'status')`),
  ],
);

export const notificationRules = pgTable("notification_rules", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  enabled: boolean("enabled").notNull().default(true),
  /** lead.created | lead.status_changed */
  trigger: varchar("trigger", { length: 40 }).notNull(),
  filter: jsonb("filter").$type<Record<string, unknown>>().notNull().default({}),
  actions: jsonb("actions").$type<unknown[]>().notNull().default([]),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  ...timestamps,
});

/* ───────────────────────── relations ───────────────────────── */

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, { fields: [users.roleId], references: [roles.id] }),
  sessions: many(sessions),
}));
export const rolesRelations = relations(roles, ({ many }) => ({ users: many(users), rolePermissions: many(rolePermissions) }));
export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
  role: one(roles, { fields: [rolePermissions.roleId], references: [roles.id] }),
  permission: one(permissions, { fields: [rolePermissions.permissionId], references: [permissions.id] }),
}));
export const sessionsRelations = relations(sessions, ({ one }) => ({ user: one(users, { fields: [sessions.userId], references: [users.id] }) }));
export const caseStudiesRelations = relations(caseStudies, ({ many }) => ({
  publications: many(caseStudyPublications),
  testimonials: many(testimonials),
}));
export const caseStudyPublicationsRelations = relations(caseStudyPublications, ({ one }) => ({
  caseStudy: one(caseStudies, { fields: [caseStudyPublications.caseStudyId], references: [caseStudies.id] }),
  publication: one(publications, { fields: [caseStudyPublications.publicationId], references: [publications.id] }),
}));
export const publicationsRelations = relations(publications, ({ many }) => ({ caseStudies: many(caseStudyPublications) }));
export const testimonialsRelations = relations(testimonials, ({ one }) => ({
  caseStudy: one(caseStudies, { fields: [testimonials.caseStudyId], references: [caseStudies.id] }),
}));
export const blogPostsRelations = relations(blogPosts, ({ one, many }) => ({
  category: one(blogCategories, { fields: [blogPosts.categoryId], references: [blogCategories.id] }),
  tags: many(blogPostTags),
}));
export const blogCategoriesRelations = relations(blogCategories, ({ many }) => ({ posts: many(blogPosts) }));
export const blogPostTagsRelations = relations(blogPostTags, ({ one }) => ({
  post: one(blogPosts, { fields: [blogPostTags.postId], references: [blogPosts.id] }),
  tag: one(blogTags, { fields: [blogPostTags.tagId], references: [blogTags.id] }),
}));
export const blogTagsRelations = relations(blogTags, ({ many }) => ({ posts: many(blogPostTags) }));
export const navigationItemsRelations = relations(navigationItems, ({ one, many }) => ({
  parent: one(navigationItems, { fields: [navigationItems.parentId], references: [navigationItems.id], relationName: "nav_children" }),
  children: many(navigationItems, { relationName: "nav_children" }),
}));
export const formSubmissionsRelations = relations(formSubmissions, ({ one }) => ({
  form: one(forms, { fields: [formSubmissions.formId], references: [forms.id] }),
}));
