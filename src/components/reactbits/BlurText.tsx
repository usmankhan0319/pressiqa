"use client";

/**
 * BlurText, adapted from React Bits (reactbits.dev/text-animations/blur-text, TS + Tailwind) for
 * editorial headings. Differences from the original (which renders words hidden and animates them
 * with motion on mount):
 *   - The server HTML is the finished heading: every word visible, real spaces between words.
 *   - Only a heading that is still below the fold when the page hydrates is "armed" (hidden), and it
 *     blurs in word by word when it scrolls into view. Headings already on screen never flash.
 *   - The heading's accessible name is the full sentence (aria-label); the split word spans are
 *     aria-hidden, so screen readers never read it word by word.
 *   - CSS transitions only (opacity / filter / transform: no layout shift), scaled by the CMS
 *     duration multiplier (--anim-scale). Static under reduced motion or when the CMS turns
 *     animation, entrance, or scroll reveal off.
 * The last `accentWords` words keep the gold serif-italic accent, matching <Headline>.
 */
import { Fragment, useEffect, useRef } from "react";
import { useAnimationsEnabled } from "./useAnimationsEnabled";
import "./reactbits.css";

export function BlurText({ text, as: Tag = "h2", className, accentWords = 2 }: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
  accentWords?: number;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const entrance = useAnimationsEnabled("entrance");
  const reveal = useAnimationsEnabled("scrollReveal");
  const enabled = entrance && reveal;

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    // Never hide something the visitor can already see.
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.setAttribute("data-rb-blur", "armed");
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.setAttribute("data-rb-blur", "in");
        io.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.removeAttribute("data-rb-blur");
    };
  }, [enabled]);

  const words = text.trim().split(/\s+/);
  const n = words.length > 4 ? accentWords : 0;
  const split = words.length - n;
  const word = (w: string, i: number) => (
    <span className="rb-blur-word" style={{ ["--rb-i" as string]: i }}>
      {w}
    </span>
  );

  return (
    <Tag ref={ref} aria-label={text.trim()} className={className ? `font-display text-balance ${className}` : "font-display text-balance"}>
      <span aria-hidden="true">
        {words.slice(0, split).map((w, i) => (
          <Fragment key={i}>
            {i > 0 && " "}
            {word(w, i)}
          </Fragment>
        ))}
        {n > 0 && (
          <>
            {" "}
            <span className="accent">
              {words.slice(split).map((w, i) => (
                <Fragment key={i}>
                  {i > 0 && " "}
                  {word(w, split + i)}
                </Fragment>
              ))}
            </span>
          </>
        )}
      </span>
    </Tag>
  );
}
