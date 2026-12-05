"use client";

/**
 * Small motion kit. Everything runs under <MotionConfig reducedMotion="user">, so transforms are
 * dropped for visitors who prefer reduced motion. Most section reveals are CSS ([data-reveal]);
 * motion is used only where it earns its place: counters, timeline, previews. Hero entrances are CSS
 * so above-the-fold content is never hidden while JS loads.
 */
import { MotionConfig, animate, useInView } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useSiteAnimation } from "./theme/AnimationContext";

const EASE = [0.22, 1, 0.36, 1] as const;

export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ ease: EASE }}>{children}</MotionConfig>;
}

/**
 * Entrance stagger for hero copy and CTAs. Pure CSS (see .stagger in globals.css): the server HTML
 * is fully visible, the keyframes play on first paint without waiting for hydration, and nothing
 * animates under prefers-reduced-motion. Items must be direct children of <Stagger>.
 */
export function Stagger({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <div className={className ? `stagger ${className}` : "stagger"} style={delay ? ({ "--stagger-delay": `${delay}s` } as CSSProperties) : undefined}>
      {children}
    </div>
  );
}

export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={className ? `stagger-item ${className}` : "stagger-item"}>{children}</div>;
}

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function parseStat(v: string) {
  const m = v.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
  if (!m) return null;
  const raw = m[2].replace(/,/g, "");
  // Years ("2018") read as dates, not quantities: never count them up.
  if (/^(19|20)\d\d$/.test(raw) && !m[1] && !m[3]) return null;
  const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
  return { prefix: m[1], n: Number(raw), suffix: m[3], decimals, grouped: m[2].includes(",") };
}

/**
 * Counts a stat up once when it scrolls into view. The server renders the final value (no layout
 * shift, correct without JS); the counter only resets to zero while it is still below the fold.
 */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const armed = useRef(false);
  // Static under reduced motion, or when the CMS animation settings turn counters off.
  const reduce = !useSiteAnimation().allow("counters");
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const p = parseStat(value);

  const fmt = (x: number) => {
    if (!p) return value;
    const num = p.decimals ? x.toFixed(p.decimals) : Math.round(x).toString();
    const shown = p.grouped ? Number(num).toLocaleString("en-US", { minimumFractionDigits: p.decimals, maximumFractionDigits: p.decimals }) : num;
    return `${p.prefix}${shown}${p.suffix}`;
  };

  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || !p || reduce) return;
    if (el.getBoundingClientRect().top > window.innerHeight) {
      armed.current = true;
      el.textContent = fmt(0);
    }
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !p || !inView || !armed.current) return;
    if (reduce) {
      el.textContent = value;
      return;
    }
    const controls = animate(0, p.n, { duration: 1.8, ease: EASE, onUpdate: (x) => (el.textContent = fmt(x)) });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per visibility change; value is static per mount
  }, [inView, reduce]);

  return (
    <span ref={ref} className={className}>
      {value}
    </span>
  );
}
