/**
 * Page-builder blocks: a strict discriminated union over 15 section types. Every prop is plain text
 * (tags stripped), a safe URL (http(s) or site-relative), an enum, a bounded number or an entity id.
 * The only HTML is richText.html, sanitized with the rich-text allow-list. No CSS, no scripts, no
 * arbitrary attributes: the renderer maps `style` values to fixed class names.
 *
 * Website copy of the backend's src/server/modules/page-builder/schema.ts (render side only: the
 * admin-only catalog and request schemas are left out). Keep the block schemas in sync by hand.
 */
import { z } from "zod";
import { sanitizeRichText } from "./sanitize";
import { SLUG_RE, optText, optUrl, text, url, uuid } from "./validators";

const ptext = (max: number) => optText(max).transform((v) => v ?? null);
const reqText = (max: number) => text(max);

export const ctaSchema = z.strictObject({ label: text(80), href: url }).nullable().default(null);
export const imageSchema = z.strictObject({ src: url, alt: z.string().max(300).default("").transform((v) => v.replace(/<[^>]*>/g, "").trim()) }).nullable().default(null);

const PADDING = ["none", "sm", "md", "lg", "xl"] as const;

const baseStyle = {
  background: z.enum(["none", "surface", "raised", "ivory", "accent-glow", "image"]).default("none"),
  backgroundImage: optUrl.transform((v) => v ?? null),
  paddingTop: z.enum(PADDING).default("lg"),
  paddingBottom: z.enum(PADDING).default("lg"),
  width: z.enum(["narrow", "default", "wide", "full"]).default("default"),
  align: z.enum(["left", "center"]).default("left"),
  anchor: z.string().trim().max(60).regex(SLUG_RE, "Use lowercase letters, numbers and hyphens.").nullable().optional().transform((v) => v || null),
};

/** Per-type layout enums (style.layout). */
export const BLOCK_LAYOUTS = {
  hero: ["split", "stacked"],
  textImage: ["split", "stacked"],
  gallery: ["grid", "masonry"],
  servicesGrid: [],
  testimonials: ["carousel", "grid"],
  publications: [],
  stats: ["row", "grid"],
  caseStudies: [],
  faq: ["accordion", "two-column"],
  timeline: ["vertical", "horizontal"],
  cta: ["band", "card"],
  blogShowcase: ["grid", "list"],
  contactForm: ["split", "stacked"],
  logoShowcase: ["marquee", "grid"],
  richText: ["prose", "wide"],
} as const;

function styleFor<T extends keyof typeof BLOCK_LAYOUTS>(type: T) {
  const layouts = BLOCK_LAYOUTS[type] as readonly string[];
  const layout = layouts.length
    ? z.enum(layouts as [string, ...string[]]).default(layouts[0])
    : z.undefined().optional();
  return z
    .strictObject({ ...baseStyle, layout })
    .refine((s) => s.background !== "image" || !!s.backgroundImage, { message: "Choose a background image.", path: ["backgroundImage"] })
    .default(() => ({}) as never);
}

const ids = (max: number) => z.array(uuid).max(max).default([]);
const idsOr = <L extends string>(literal: L, max: number) => z.union([z.literal(literal), z.array(uuid).max(max)]);

const blockBase = <T extends keyof typeof BLOCK_LAYOUTS, P extends z.ZodType>(type: T, props: P) =>
  z.strictObject({
    id: z.string().regex(/^[A-Za-z0-9_-]{6,40}$/, "Invalid block id."),
    type: z.literal(type),
    enabled: z.boolean().default(true),
    name: ptext(80).optional(),
    style: styleFor(type),
    props,
  });

export const heroProps = z.strictObject({
  eyebrow: ptext(120),
  heading: reqText(300),
  accentWords: z.array(reqText(60)).max(10).default([]),
  text: ptext(1000),
  primaryCta: ctaSchema,
  secondaryCta: ctaSchema,
  visual: z.enum(["case-cards", "image", "none"]).default("none"),
  image: imageSchema,
  caseStudyIds: ids(6),
});

export const textImageProps = z.strictObject({
  eyebrow: ptext(120),
  heading: reqText(300),
  paragraphs: z.array(reqText(3000)).max(20).default([]),
  image: imageSchema,
  imageSide: z.enum(["left", "right"]).default("right"),
  cta: ctaSchema,
});

export const galleryProps = z.strictObject({
  images: z.array(z.strictObject({ src: url, alt: z.string().max(300).default("").transform((v) => v.replace(/<[^>]*>/g, "").trim()), caption: ptext(300) })).min(1).max(24),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(3),
});

export const servicesGridProps = z.strictObject({
  heading: ptext(300),
  intro: ptext(1000),
  serviceIds: idsOr("all", 50).default("all"),
  layout: z.enum(["list", "grid"]).default("list"),
});

export const testimonialsProps = z.strictObject({
  heading: ptext(300),
  mode: z.enum(["videos", "quotes", "both"]).default("both"),
  testimonialIds: idsOr("auto", 50).default("auto"),
  limit: z.number().int().min(1).max(24).default(8),
});

export const publicationsProps = z.strictObject({
  heading: ptext(300),
  caption: ptext(300),
  source: z.enum(["showcase", "selected"]).default("showcase"),
  publicationIds: ids(100),
  layout: z.enum(["marquee", "grid"]).default("marquee"),
});

export const statsProps = z.strictObject({
  heading: ptext(300),
  source: z.enum(["settings", "custom"]).default("settings"),
  items: z.array(z.strictObject({ value: reqText(40), label: reqText(120) })).max(12).default([]),
});

export const caseStudiesProps = z.strictObject({
  heading: ptext(300),
  intro: ptext(1000),
  caseStudyIds: idsOr("featured", 50).default("featured"),
  layout: z.enum(["editorial", "grid"]).default("editorial"),
  limit: z.number().int().min(1).max(24).default(6),
});

export const faqProps = z.strictObject({
  heading: ptext(300),
  source: z.enum(["global", "page", "selected"]).default("page"),
  faqIds: ids(100),
});

export const timelineProps = z.strictObject({
  heading: ptext(300),
  steps: z.array(z.strictObject({ title: reqText(200), text: ptext(2000) })).min(1).max(12),
});

export const ctaProps = z.strictObject({
  heading: reqText(300),
  text: ptext(1000),
  primaryCta: ctaSchema,
  secondaryCta: ctaSchema,
});

export const blogShowcaseProps = z.strictObject({
  heading: ptext(300),
  source: z.enum(["latest", "category", "selected"]).default("latest"),
  categoryId: z.number().int().positive().nullable().default(null),
  postIds: ids(24),
  limit: z.number().int().min(1).max(12).default(3),
});

export const contactFormProps = z.strictObject({
  heading: ptext(300),
  text: ptext(1000),
  formId: uuid.nullable().default(null),
});

export const logoShowcaseProps = z.strictObject({
  heading: ptext(300),
  logos: z.array(z.strictObject({ src: url, alt: z.string().max(200).default("").transform((v) => v.replace(/<[^>]*>/g, "").trim()), href: optUrl.transform((v) => v ?? null) })).min(1).max(40),
});

export const richTextProps = z.strictObject({
  html: z.string().max(200_000, "The text is too long.").transform(sanitizeRichText),
});

const withSourceRules = <S extends z.ZodType>(s: S) => s;

export const blockSchema = z.discriminatedUnion("type", [
  blockBase("hero", heroProps),
  blockBase("textImage", textImageProps),
  blockBase("gallery", galleryProps),
  blockBase("servicesGrid", servicesGridProps),
  blockBase("testimonials", testimonialsProps),
  blockBase("publications", withSourceRules(publicationsProps.refine((p) => p.source !== "selected" || p.publicationIds.length > 0, { message: "Pick at least one publication.", path: ["publicationIds"] }))),
  blockBase("stats", statsProps.refine((p) => p.source !== "custom" || p.items.length > 0, { message: "Add at least one stat.", path: ["items"] })),
  blockBase("caseStudies", caseStudiesProps),
  blockBase("faq", faqProps.refine((p) => p.source !== "selected" || p.faqIds.length > 0, { message: "Pick at least one FAQ.", path: ["faqIds"] })),
  blockBase("timeline", timelineProps),
  blockBase("cta", ctaProps),
  blockBase("blogShowcase", blogShowcaseProps.refine((p) => p.source !== "category" || p.categoryId != null, { message: "Choose a category.", path: ["categoryId"] }).refine((p) => p.source !== "selected" || p.postIds.length > 0, { message: "Pick at least one post.", path: ["postIds"] })),
  blockBase("contactForm", contactFormProps),
  blockBase("logoShowcase", logoShowcaseProps),
  blockBase("richText", richTextProps),
]);

export const MAX_BLOCKS = 60;

export const blocksSchema = z
  .array(blockSchema)
  .max(MAX_BLOCKS, `A page can have at most ${MAX_BLOCKS} blocks.`)
  .superRefine((blocks, ctx) => {
    const seen = new Set<string>();
    blocks.forEach((b, i) => {
      if (seen.has(b.id)) ctx.addIssue({ code: "custom", message: "Duplicate block id.", path: [i, "id"] });
      seen.add(b.id);
    });
  });

export type Block = z.infer<typeof blockSchema>;
export type BlockType = Block["type"];
export type BlockStyle = Block["style"];
export const BLOCK_TYPES = Object.keys(BLOCK_LAYOUTS) as BlockType[];

/** For rendering: keep valid blocks, drop anything that no longer validates (never throws). */
export function parseBlocksSafe(value: unknown): Block[] {
  if (!Array.isArray(value)) return [];
  const out: Block[] = [];
  for (const b of value) {
    const r = blockSchema.safeParse(b);
    if (r.success) out.push(r.data);
  }
  return out;
}
