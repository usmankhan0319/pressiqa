"use client";

/**
 * ShinyText, adapted from React Bits (reactbits.dev/text-animations/shiny-text, TS + Tailwind).
 * The original drives the sweep from requestAnimationFrame; this version is a CSS keyframe so the
 * server HTML already has the final styling (no hydration wait, no layout shift) and the text stays
 * real, selectable text. Gold base with an ivory highlight (contrast > 9:1 on the night background
 * at every point of the sweep). Pauses off screen; static under reduced motion, with the CMS
 * animation switch off, or (with `hero`) when the CMS hero-reveal switch is off.
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { observePause } from "./useAnimationsEnabled";
import "./reactbits.css";

export function ShinyText({ children, className, hero, base, shine }: {
  children: ReactNode;
  className?: string;
  /** Mark hero copy so the CMS `heroReveal` switch also stops it. */
  hero?: boolean;
  base?: string;
  shine?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => (ref.current ? observePause(ref.current) : undefined), []);
  const style = { ...(base ? { "--rb-base": base } : {}), ...(shine ? { "--rb-shine": shine } : {}) } as CSSProperties;
  return (
    <span ref={ref} className={className ? `rb-shiny ${className}` : "rb-shiny"} data-rb-hero={hero ? "" : undefined} style={style}>
      {children}
    </span>
  );
}
