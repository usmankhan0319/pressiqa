"use client";

/**
 * GradientText, adapted from React Bits (reactbits.dev/text-animations/gradient-text, TS + Tailwind).
 * A slow champagne-to-electric-blue drift clipped to the text. CSS only (the original animates a
 * custom property from requestAnimationFrame), so it is correct in the server HTML and safe on
 * LCP text: nothing is hidden or moved. Every stop (gold, gold-2, accent-2) is above 7:1 on the
 * night background. Pauses off screen; static under reduced motion / CMS switches (see ShinyText).
 */
import { useEffect, useRef, type ReactNode } from "react";
import { observePause } from "./useAnimationsEnabled";
import "./reactbits.css";

export function GradientText({ children, className, hero }: { children: ReactNode; className?: string; hero?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => (ref.current ? observePause(ref.current) : undefined), []);
  return (
    <span ref={ref} className={className ? `rb-gradient ${className}` : "rb-gradient"} data-rb-hero={hero ? "" : undefined}>
      {children}
    </span>
  );
}
