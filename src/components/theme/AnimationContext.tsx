"use client";

/**
 * CMS animation settings for client components (contract §5, setting key `animation`).
 *
 *   const { allow, settings } = useSiteAnimation();
 *   if (!allow("counters")) renderStatic();
 *
 * `allow(feature)` is false when animation is globally off, when that feature is off, when the
 * visitor prefers reduced motion (always wins), or when the feature is disabled on mobile and the
 * viewport is < 768px. Outside the provider (admin pages) it falls back to the defaults, still
 * honouring reduced motion.
 *
 * The same values are also on the site wrapper element as data attributes for CSS/DOM code:
 *   [data-site-theme] [data-anim="on|off"] [data-anim-reveal|parallax|counters|marquee|hero|transitions="on|off|desktop"]
 *   [data-anim-entrance="fade-up|fade|scale|blur|none"] [data-anim-hover="lift|glow|underline|none"]
 * and as CSS variables on :root: --anim-scale (duration multiplier) and --ease-out-quint (easing).
 */
import { MotionConfig, useReducedMotion } from "motion/react";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { DEFAULT_ANIMATION, type AnimationSettings } from "./css";

export type AnimFeature = "scrollReveal" | "parallax" | "counters" | "marquee" | "heroReveal" | "pageTransitions" | "hover" | "entrance";

const Ctx = createContext<AnimationSettings>(DEFAULT_ANIMATION);

const MOBILE_QUERY = "(max-width: 767px)";
function subscribeMobile(cb: () => void) {
  const m = window.matchMedia(MOBILE_QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
}
const useIsMobile = () => useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE_QUERY).matches, () => false);

export function AnimationProvider({ settings, children }: { settings: AnimationSettings; children: ReactNode }) {
  return (
    <Ctx.Provider value={settings}>
      {/* "always" disables motion transforms site-wide when the admin turns animation off; otherwise
          the OS reduced-motion preference decides (MotionRoot's "user" setting). */}
      <MotionConfig reducedMotion={settings.enabled ? "user" : "always"}>{children}</MotionConfig>
    </Ctx.Provider>
  );
}

export function useSiteAnimation() {
  const settings = useContext(Ctx);
  const reduce = useReducedMotion();
  const mobile = useIsMobile();
  const allow = (f: AnimFeature) => {
    if (reduce || !settings.enabled) return false;
    switch (f) {
      case "scrollReveal":
        return settings.scrollReveal && !(mobile && settings.disableOnMobile.scrollReveal);
      case "parallax":
        return settings.parallax && !(mobile && settings.disableOnMobile.parallax);
      case "counters":
        return settings.counters && !(mobile && settings.disableOnMobile.counters);
      case "marquee":
        return settings.marquee;
      case "heroReveal":
        return settings.heroReveal;
      case "pageTransitions":
        return settings.pageTransitions;
      case "hover":
        return settings.hover !== "none";
      case "entrance":
        return settings.entrance !== "none";
    }
  };
  /** Seconds scaled by the admin's duration multiplier. */
  const duration = (seconds: number) => seconds * settings.durationScale;
  return { settings, reduce: !!reduce, allow, duration };
}
