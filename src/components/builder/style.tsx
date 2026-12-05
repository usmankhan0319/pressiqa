import { Fragment, type ReactNode } from "react";
import type { Block } from "@/lib/cms/page-builder";
import { HeroBackdrop } from "../blocks";
import { Img, cx } from "../ui";

/**
 * Block `style` → fixed class names. Nothing from the block is ever written as CSS: every value is an
 * enum looked up in these maps (unknown values fall back to the default), and background images are
 * rendered as <img> elements, not CSS url() strings.
 */
type Style = Block["style"];

const PAD_TOP: Record<string, string> = {
  none: "pt-0",
  sm: "pt-[calc(3rem*var(--section-y,1))] md:pt-[calc(4rem*var(--section-y,1))]",
  md: "pt-[calc(4rem*var(--section-y,1))] md:pt-[calc(6rem*var(--section-y,1))]",
  lg: "pt-[calc(6rem*var(--section-y,1))] md:pt-[calc(8rem*var(--section-y,1))]",
  xl: "pt-[calc(8rem*var(--section-y,1))] md:pt-[calc(11rem*var(--section-y,1))]",
};
const PAD_BOTTOM: Record<string, string> = {
  none: "pb-0",
  sm: "pb-[calc(3rem*var(--section-y,1))] md:pb-[calc(4rem*var(--section-y,1))]",
  md: "pb-[calc(4rem*var(--section-y,1))] md:pb-[calc(6rem*var(--section-y,1))]",
  lg: "pb-[calc(6rem*var(--section-y,1))] md:pb-[calc(8rem*var(--section-y,1))]",
  xl: "pb-[calc(8rem*var(--section-y,1))] md:pb-[calc(11rem*var(--section-y,1))]",
};
const BG: Record<string, string> = {
  none: "",
  surface: "border-y border-line bg-surface",
  raised: "border-y border-line bg-raised",
  ivory: "on-light bg-ivory text-night",
  "accent-glow": "grain isolate overflow-hidden",
  image: "isolate overflow-hidden",
};
const WIDTH: Record<string, string> = {
  narrow: "max-w-3xl",
  default: "max-w-[1280px]",
  wide: "max-w-[1440px]",
  full: "max-w-none",
};

export const isLight = (s: Style) => s.background === "ivory";

/** Section shell for one block: background, padding, anchor id and alignment. */
export function BlockSection({ style, children, className, label }: { style: Style; children: ReactNode; className?: string; label?: string }) {
  return (
    <section
      id={style.anchor ?? undefined}
      aria-label={label}
      className={cx(
        "relative scroll-mt-24",
        BG[style.background] ?? "",
        PAD_TOP[style.paddingTop] ?? PAD_TOP.lg,
        PAD_BOTTOM[style.paddingBottom] ?? PAD_BOTTOM.lg,
        style.align === "center" && "text-center",
        className,
      )}
    >
      {style.background === "accent-glow" && <HeroBackdrop />}
      {style.background === "image" && style.backgroundImage && (
        <div aria-hidden className="absolute inset-0 -z-10">
          <Img src={style.backgroundImage} alt="" sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-night/75" />
        </div>
      )}
      {children}
    </section>
  );
}

/** Container honouring style.width (default = the site container, which the theme can resize). */
export function BlockContainer({ style, children, className }: { style: Style; children: ReactNode; className?: string }) {
  return <div className={cx("relative mx-auto w-full px-5 sm:px-8 lg:px-10", WIDTH[style.width] ?? WIDTH.default, className)}>{children}</div>;
}

/** Heading text with the editor's accent phrases set in the serif-italic accent style. */
export function AccentText({ text, accent }: { text: string; accent: string[] }) {
  const phrases = accent.filter((a) => a && text.includes(a));
  if (!phrases.length) return <>{text}</>;
  const re = new RegExp(`(${phrases.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "g");
  return (
    <>
      {text.split(re).map((part, i) =>
        phrases.includes(part) ? (
          <span key={i} className="accent">{part}</span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
