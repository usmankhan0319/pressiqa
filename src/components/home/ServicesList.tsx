"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { ArrowIcon, Img, ServiceIcon, cx } from "../ui";

export type HomeService = {
  label: string;
  href: string;
  text: string;
  image: string | null;
  icon: string;
  extra?: { label: string; href: string }[];
};

/** Numbered editorial service list with a hover/focus image preview on desktop; stacked on mobile. */
export function ServicesList({ items }: { items: HomeService[] }) {
  const [active, setActive] = useState(0);
  const current = items[active];
  return (
    <div className="grid gap-12 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
      <ol className="border-t border-line">
        {items.map((s, i) => {
          const on = i === active;
          return (
            <li key={s.href} className="border-b border-line" onMouseEnter={() => setActive(i)} onFocusCapture={() => setActive(i)}>
              <div className="group relative grid grid-cols-[auto_1fr_auto] items-start gap-x-5 py-7 sm:gap-x-8 md:py-8">
                <span className={cx("pt-2 font-display text-[15px] tabular-nums transition-colors duration-500", on ? "text-gold" : "text-muted")}>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-4">
                    <span className={cx("hidden size-10 shrink-0 place-items-center rounded-[6px] border transition-colors duration-500 sm:grid", on ? "border-gold/60 text-gold" : "border-line-strong text-fg-2")}>
                      <ServiceIcon name={s.icon} className="size-5" />
                    </span>
                    <Link href={s.href} className={cx("font-display text-[clamp(1.8rem,3.4vw,2.8rem)] leading-[1.02] transition-colors duration-500 after:absolute after:inset-0", on ? "text-fg" : "text-fg/75 hover:text-fg")}>
                      {s.label}
                    </Link>
                  </h3>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted sm:pl-14">{s.text}</p>
                  {s.extra && (
                    <p className="relative z-10 mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] sm:pl-14">
                      {s.extra.map((e) => (
                        <Link key={e.href} href={e.href} className="link-draw text-fg-2 hover:text-accent-2">{e.label}</Link>
                      ))}
                    </p>
                  )}
                </div>
                <span
                  aria-hidden
                  className={cx(
                    "mt-2 grid size-10 place-items-center rounded-full border transition-all duration-500",
                    on ? "border-accent bg-accent text-night" : "border-line-strong text-fg-2 group-hover:border-fg/50",
                  )}
                >
                  <ArrowIcon className={cx("transition-transform duration-500", on ? "-rotate-45" : "")} />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[8px] border border-line-strong bg-surface">
            <AnimatePresence initial={false}>
              {current?.image && (
                <motion.div
                  key={current.href}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 1.06 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Img src={current.image} alt="" sizes="420px" className="object-cover" />
                </motion.div>
              )}
            </AnimatePresence>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">{String(active + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}</p>
              <p className="mt-3 font-display text-[30px] leading-tight text-fg">{current?.label}</p>
              {current && (
                <Link href={current.href} className="mt-4 inline-flex items-center gap-2 text-[14px] font-medium text-fg-2 hover:text-gold">
                  Explore the service <ArrowIcon className="size-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
