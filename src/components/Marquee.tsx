"use client";

import { useState, type ReactNode } from "react";
import { cx } from "./ui";

/**
 * Decorative scrolling track with a visible pause/play control (WCAG 2.2.2). It also pauses while the
 * pointer is over the track (not on focus: the button keeps focus after a click, which would stop Play from working); under prefers-reduced-motion it does not move and the control is hidden.
 */
export function Marquee({ children, label = "publications ticker" }: { children: ReactNode; label?: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative">
      <div aria-hidden className="group/mq marquee-mask overflow-hidden">
        <div
          className={cx(
            "flex w-max animate-marquee items-center [animation-duration:70s] group-hover/mq:[animation-play-state:paused] motion-reduce:animate-none",
            paused && "[animation-play-state:paused]",
          )}
        >
          {children}
        </div>
      </div>
      <div className="mt-6 flex justify-center motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? `Play ${label}` : `Pause ${label}`}
          className="inline-flex h-8 items-center gap-2 rounded-[4px] border border-line-strong px-3 text-[12px] text-fg-2 transition-colors hover:border-fg/60 hover:text-fg"
        >
          {paused ? (
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden><path d="M3 2v8l7-4-7-4Z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 12 12" className="size-3" aria-hidden><path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" /></svg>
          )}
          {paused ? "Play" : "Pause"}
        </button>
      </div>
    </div>
  );
}
