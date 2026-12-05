"use client";

/**
 * Decorative aurora behind a section (used by the final CTA band). Rendered as an empty absolutely
 * positioned layer on the server (no layout shift, nothing for no-JS visitors to miss). The WebGL
 * module is fetched with next/dynamic (ssr: false) only when all of these hold:
 *   - motion is allowed (reduced motion off, CMS animation on),
 *   - a large screen with a fine pointer (never on phones/tablets) and no Save-Data,
 *   - the section is within 400px of the viewport (so it never competes with the LCP).
 * Low opacity in the brand's navy / electric blue / champagne, so body copy on top keeps > 4.5:1.
 */
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useAnimationsEnabled, useMediaQuery } from "./useAnimationsEnabled";
import "./reactbits.css";

const Aurora = dynamic(() => import("./Aurora"), { ssr: false });

const STOPS = ["#2b4fb8", "#5b8cff", "#d4bc8a"];

export function AuroraBackdrop({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const motionOk = useAnimationsEnabled(undefined, { finePointer: true });
  const large = useMediaQuery("(min-width: 1024px)");
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const allowed = motionOk && large;

  useEffect(() => {
    const el = ref.current;
    if (!el || !allowed) return;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [allowed]);

  return (
    <div ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 ${className ?? ""}`}>
      {allowed && near && (
        <div className="rb-aurora absolute inset-0" data-ready={ready ? "" : undefined}>
          <Aurora colorStops={STOPS} amplitude={0.9} blend={0.6} speed={0.5} height={0.42} opacity={0.24} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
