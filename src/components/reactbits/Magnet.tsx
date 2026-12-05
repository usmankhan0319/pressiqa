"use client";

/**
 * Magnet, adapted from React Bits (reactbits.dev/animations/magnet, TS + Tailwind) for primary CTAs.
 * The wrapped control drifts a few pixels toward a nearby mouse pointer. Kept deliberately small:
 *   - max 6px offset, so the click target always stays under the pointer;
 *   - only the inner wrapper is transformed, so the link keeps its own focus outline (the outline
 *     moves with it) and keyboard use is untouched (no handlers on focus or keys);
 *   - fine hovering pointers only (no touch), off under reduced motion and when the CMS animation or
 *     hover setting is off;
 *   - the window pointer listener is attached only while the control is on screen; a CSS
 *     transition does the easing instead of the original's per-frame spring loop.
 */
import { useEffect, useRef, type ReactNode } from "react";
import { useAnimationsEnabled } from "./useAnimationsEnabled";

export function Magnet({ children, padding = 60, strength = 4, maxOffset = 6, className }: {
  children: ReactNode;
  /** Distance in px outside the element where the pull starts. */
  padding?: number;
  /** Higher is weaker: offset = distance from center / strength. */
  strength?: number;
  maxOffset?: number;
  className?: string;
}) {
  const wrap = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const enabled = useAnimationsEnabled("hover", { finePointer: true });

  useEffect(() => {
    const w = wrap.current;
    const el = inner.current;
    if (!w || !el || !enabled) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    let engaged = false;

    const frame = () => {
      raf = 0;
      const r = w.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2);
      const dy = py - (r.top + r.height / 2);
      const near = Math.abs(dx) < r.width / 2 + padding && Math.abs(dy) < r.height / 2 + padding;
      if (!near) {
        if (engaged) el.style.transform = "";
        engaged = false;
        return;
      }
      engaged = true;
      let x = dx / strength;
      let y = dy / strength;
      const len = Math.hypot(x, y);
      if (len > maxOffset) {
        x *= maxOffset / len;
        y *= maxOffset / len;
      }
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const reset = () => {
      engaged = false;
      el.style.transform = "";
    };

    let listening = false;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !listening) {
        window.addEventListener("pointermove", onMove, { passive: true });
        listening = true;
      } else if (!e.isIntersecting && listening) {
        window.removeEventListener("pointermove", onMove);
        listening = false;
        reset();
      }
    });
    io.observe(w);
    document.documentElement.addEventListener("pointerleave", reset);
    window.addEventListener("blur", reset);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", reset);
      window.removeEventListener("blur", reset);
      el.style.transform = "";
    };
  }, [enabled, padding, strength, maxOffset]);

  return (
    <span ref={wrap} className={className ? `relative inline-flex ${className}` : "relative inline-flex"}>
      <span
        ref={inner}
        className="inline-flex"
        style={enabled ? { transition: "transform 0.45s var(--ease-out-quint)", willChange: "transform" } : undefined}
      >
        {children}
      </span>
    </span>
  );
}
