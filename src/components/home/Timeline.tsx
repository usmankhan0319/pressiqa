"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";

export type Step = { title: string; text: string };

/** "How it works" timeline whose hairline fills with scroll progress (static under reduced motion). */
export function Timeline({ steps }: { steps: Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 55%"] });
  const spring = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  // MotionConfig reducedMotion only affects animations, not scroll-linked style values: under
  // reduced motion show the filled line statically instead of tracking scroll.
  const reduce = useReducedMotion();
  const progress = reduce ? 1 : spring;
  return (
    <ol ref={ref} className="relative grid gap-12 pl-10 md:grid-cols-4 md:gap-8 md:pl-0 md:pt-14">
      {/* vertical track (mobile) */}
      <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px bg-line-strong md:hidden" />
      <motion.span aria-hidden style={{ scaleY: progress }} className="absolute bottom-2 left-[7px] top-2 w-px origin-top bg-gold md:hidden" />
      {/* horizontal track (desktop) */}
      <span aria-hidden className="absolute left-0 right-0 top-[7px] hidden h-px bg-line-strong md:block" />
      <motion.span aria-hidden style={{ scaleX: progress }} className="absolute left-0 right-0 top-[7px] hidden h-px origin-left bg-gold md:block" />
      {steps.map((s, i) => (
        <li key={s.title} className="relative">
          <span aria-hidden className="absolute -left-10 top-1 grid size-[15px] place-items-center rounded-full border border-gold bg-night md:-top-14 md:left-0">
            <span className="size-[5px] rounded-full bg-gold" />
          </span>
          <span className="font-display text-[clamp(3rem,5vw,4.4rem)] leading-none text-gold/90 tabular-nums">{i + 1}</span>
          <h3 className="mt-5 font-display text-[28px] leading-[1.08] text-fg">{s.title}</h3>
          <p className="mt-3 text-[15px] leading-relaxed text-muted">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}
