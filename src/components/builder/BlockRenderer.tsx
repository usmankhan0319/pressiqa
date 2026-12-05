import type { ReactNode } from "react";
import { getFeatureToggles, type SiteSettings } from "@/lib/content";
import { isBlockEnabled } from "@/lib/features";
import type { Block } from "@/lib/cms/page-builder";
import {
  BlogShowcaseBlock,
  CaseStudiesBlock,
  ContactFormBlock,
  FaqBlock,
  PublicationsBlock,
  ServicesGridBlock,
  TestimonialsBlock,
} from "./collection-blocks";
import {
  CtaBlock,
  GalleryBlock,
  HeroBlock,
  LogoShowcaseBlock,
  RichTextBlock,
  StatsBlock,
  TextImageBlock,
  TimelineBlock,
  type BlockCtx,
} from "./content-blocks";

/**
 * Renders a page's builder blocks in order. Disabled blocks are skipped; blocks are already
 * validated by parseBlocksSafe (invalid ones never reach here). The first enabled hero renders its
 * heading as the page <h1>; `hasH1` tells the caller whether it still needs to render one.
 */
export function blocksHaveH1(blocks: Block[]) {
  return blocks.some((b) => b.enabled && b.type === "hero");
}

export async function BlockRenderer({ blocks, pageId, settings }: { blocks: Block[]; pageId: string | null; settings: SiteSettings }) {
  // Testimonials / case studies / blog blocks hide while their feature toggle is off.
  const features = await getFeatureToggles();
  const enabled = blocks.filter((b) => b.enabled && isBlockEnabled(b.type, features));
  const firstHero = enabled.find((b) => b.type === "hero")?.id;
  return (
    <>
      {enabled.map((b, i) => {
        const ctx: BlockCtx = { pageId, settings, headingLevel: b.id === firstHero ? "h1" : "h2", first: i === 0 };
        return <BlockSwitch key={b.id} block={b} ctx={ctx} />;
      })}
    </>
  );
}

function BlockSwitch({ block, ctx }: { block: Block; ctx: BlockCtx }): ReactNode {
  switch (block.type) {
    case "hero":
      return <HeroBlock block={block} ctx={ctx} />;
    case "textImage":
      return <TextImageBlock block={block} ctx={ctx} />;
    case "gallery":
      return <GalleryBlock block={block} ctx={ctx} />;
    case "servicesGrid":
      return <ServicesGridBlock block={block} ctx={ctx} />;
    case "testimonials":
      return <TestimonialsBlock block={block} ctx={ctx} />;
    case "publications":
      return <PublicationsBlock block={block} ctx={ctx} />;
    case "stats":
      return <StatsBlock block={block} ctx={ctx} />;
    case "caseStudies":
      return <CaseStudiesBlock block={block} ctx={ctx} />;
    case "faq":
      return <FaqBlock block={block} ctx={ctx} />;
    case "timeline":
      return <TimelineBlock block={block} ctx={ctx} />;
    case "cta":
      return <CtaBlock block={block} ctx={ctx} />;
    case "blogShowcase":
      return <BlogShowcaseBlock block={block} ctx={ctx} />;
    case "contactForm":
      return <ContactFormBlock block={block} ctx={ctx} />;
    case "logoShowcase":
      return <LogoShowcaseBlock block={block} ctx={ctx} />;
    case "richText":
      return <RichTextBlock block={block} ctx={ctx} />;
    default:
      return null;
  }
}
