"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useState } from "react";
import { Img, formatStat } from "../ui";

export type StackCard = {
  href: string;
  name: string;
  role: string;
  portrait: string | null;
  stat: { value: string; label: string } | null;
  outlets: string[];
  category: string;
};

// Resting positions, front to back. The front card sits straight; the others fan out behind it.
const SLOTS = [
  { x: "0%", y: "0%", rotate: -2, scale: 1 },
  { x: "20%", y: "-6%", rotate: 5, scale: 0.94 },
  { x: "-21%", y: "5%", rotate: -8, scale: 0.9 },
];

/**
 * Hero visual: real featured case-study clients from the CMS as stacked, magazine-style cards.
 * Hover or focus brings a card to the front; each card links to its case study.
 */
export function HeroStack({ cards }: { cards: StackCard[] }) {
  const [front, setFront] = useState(0);
  const list = cards.slice(0, 3);
  if (!list.length) return null;
  return (
    <div className="relative mx-auto grid h-[460px] w-full max-w-[460px] place-items-center sm:h-[560px]" role="list" aria-label="Featured client results">
      {list.map((c, i) => {
        const depth = (i - front + list.length) % list.length;
        const slot = SLOTS[depth] ?? SLOTS[2];
        return (
          <motion.div
            key={c.href}
            role="listitem"
            className="w-[228px] [grid-area:1/1] sm:w-[300px]"
            style={{ zIndex: 10 - depth }}
            // Server-render the resting fan (no hidden first frame); the entrance is the CSS
            // .card-in wrapper below, so the cards show without JS and the LCP image is never transparent.
            initial={false}
            animate={slot}
            transition={{ type: "spring", stiffness: 140, damping: 22, mass: 0.9 }}
            onMouseEnter={() => setFront(i)}
          >
            <div className={i === 0 ? "card-in-front" : "card-in"} style={{ animationDelay: `${200 + (list.length - 1 - i) * 120}ms` }}>
            <Link
              href={c.href}
              onFocus={() => setFront(i)}
              className="group block overflow-hidden rounded-[6px] border border-line-strong bg-raised shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85)] outline-offset-4"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-[9.5px] font-semibold uppercase tracking-[0.22em] text-muted">
                <span>Case study</span>
                <span className="text-gold">No. {String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="relative aspect-[5/4] overflow-hidden bg-surface">
                {c.portrait && (
                  <Img src={c.portrait} alt={c.name} priority={i === 0} sizes="300px" className="object-cover object-top grayscale-[35%] transition-[filter,transform] duration-700 group-hover:scale-[1.03] group-hover:grayscale-0" />
                )}
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-raised via-transparent to-transparent" />
              </div>
              <div className="px-4 pb-4 pt-1 sm:px-5 sm:pb-5">
                {c.stat && (
                  <p className="flex items-baseline gap-3">
                    <span className="font-display text-[44px] leading-none text-gold sm:text-[52px]">{formatStat(c.stat.value)}</span>
                    <span className="line-clamp-2 text-[12px] leading-snug text-fg-2">{c.stat.label}</span>
                  </p>
                )}
                <div className="mt-4 border-t border-line pt-3">
                  <p className="font-display text-[19px] leading-tight text-fg">{c.name}</p>
                  {c.role && <p className="mt-0.5 truncate text-[11.5px] text-muted">{c.role}</p>}
                </div>
                {c.outlets.length > 0 && (
                  <p className="mt-3 truncate text-[11px] text-muted">
                    Featured in <span className="text-fg-2">{c.outlets.slice(0, 2).join(" · ")}</span>
                  </p>
                )}
              </div>
            </Link>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
