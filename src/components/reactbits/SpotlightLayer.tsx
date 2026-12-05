"use client";

/**
 * SpotlightCard, adapted from React Bits (reactbits.dev/components/spotlight-card, TS + Tailwind)
 * as a drop-in layer: put <SpotlightLayer /> as a direct child of an existing card that is
 * `relative isolate overflow-hidden`. The card markup, link and focus outline are untouched.
 *   - A soft champagne/blue glow follows the mouse; a gold rim lights the nearest border.
 *   - Keyboard: when the card (or a link inside it) gets :focus-visible, the light centers on it.
 *   - The glow sits behind the card content (z -1 in the card's stacking context), so text contrast
 *     is unchanged; both layers are aria-hidden and pointer-events: none.
 *   - Event driven (no animation loop), fine pointers only, hidden under reduced motion, forced
 *     colors, and when the CMS animation or hover setting is off.
 */
import { useEffect, useRef } from "react";
import { useAnimationsEnabled } from "./useAnimationsEnabled";
import "./reactbits.css";

export function SpotlightLayer({ size = 380 }: { size?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const enabled = useAnimationsEnabled("hover");

  useEffect(() => {
    const card = ref.current?.parentElement;
    if (!card || !enabled) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let raf = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      raf = 0;
      card.style.setProperty("--rb-x", `${x}px`);
      card.style.setProperty("--rb-y", `${y}px`);
    };
    const at = (cx: number, cy: number) => {
      const r = card.getBoundingClientRect();
      x = cx - r.left;
      y = cy - r.top;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch" || !fine.matches) return;
      at(e.clientX, e.clientY);
      card.setAttribute("data-rb-spot", "on");
    };
    const onLeave = () => {
      // Keep the light on while keyboard focus is still inside the card.
      if (!card.matches(":focus-visible, :has(:focus-visible)")) card.removeAttribute("data-rb-spot");
    };
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof Element) || !t.matches(":focus-visible")) return;
      const b = t.getBoundingClientRect();
      at(b.left + b.width / 2, b.top + b.height / 2);
      card.setAttribute("data-rb-spot", "on");
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!card.contains(e.relatedTarget as Node | null)) card.removeAttribute("data-rb-spot");
    };
    card.style.setProperty("--rb-size", `${size}px`);
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    card.addEventListener("focusin", onFocusIn);
    card.addEventListener("focusout", onFocusOut);
    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("focusin", onFocusIn);
      card.removeEventListener("focusout", onFocusOut);
      card.removeAttribute("data-rb-spot");
    };
  }, [enabled, size]);

  return (
    <>
      <span ref={ref} aria-hidden="true" className="rb-spot" />
      <span aria-hidden="true" className="rb-spot-rim" />
    </>
  );
}
