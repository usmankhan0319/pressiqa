"use client";

/**
 * The one gate every React Bits component goes through. It is false during SSR and the first
 * client render (so the server HTML and hydration are always the static version), then true only
 * when all of these hold:
 *   - the visitor does not prefer reduced motion,
 *   - the CMS animation setting allows it (contract §5: `enabled`, plus the optional feature flag,
 *     via useSiteAnimation() from the theme layer; outside the provider the defaults apply),
 *   - for pointer effects, the device has a fine hovering pointer.
 */
import { useSyncExternalStore } from "react";
import { useSiteAnimation, type AnimFeature } from "../theme/AnimationContext";

const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

export const FINE_POINTER = "(hover: hover) and (pointer: fine)";

export function useAnimationsEnabled(feature?: AnimFeature, { finePointer = false }: { finePointer?: boolean } = {}): boolean {
  const mounted = useMounted();
  const { allow, reduce, settings } = useSiteAnimation();
  const fine = useMediaQuery(FINE_POINTER);
  const reduceQuery = useMediaQuery("(prefers-reduced-motion: reduce)");
  if (!mounted || reduce || reduceQuery || !settings.enabled) return false;
  if (feature && !allow(feature)) return false;
  if (finePointer && !fine) return false;
  return true;
}

/** Sets data-rb-paused on the element while it is off screen, so CSS loops stop painting. */
export function observePause(el: Element): () => void {
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) el.removeAttribute("data-rb-paused");
    else el.setAttribute("data-rb-paused", "");
  });
  io.observe(el);
  return () => io.disconnect();
}
