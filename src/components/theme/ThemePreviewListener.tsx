"use client";

import { useEffect } from "react";
import { themeCss, type FontKey } from "./css";

/**
 * Live theme preview for the admin theme studio iframe. Rendered only in Draft Mode. Accepts
 * `{ type: "pressiqa:theme-preview", mode, tokens }` (THEME_PREVIEW_MESSAGE in the admin app's
 * theme-studio.tsx) only from this origin or the admin app's origin (ADMIN_URL), and turns
 * it into CSS with the same validator the server uses (hex colors, clamped numbers, enums), so a
 * message can never inject arbitrary CSS.
 */
export function ThemePreviewListener({ fonts, adminOrigin }: { fonts: Record<FontKey, string>; adminOrigin: string | null }) {
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin && e.origin !== adminOrigin) return;
      const d = e.data as { type?: unknown; mode?: unknown; tokens?: unknown } | null;
      if (!d || d.type !== "pressiqa:theme-preview") return;
      const { css, mode } = themeCss({ mode: d.mode, tokens: d.tokens }, (f) => fonts[f] ?? null);
      let el = document.getElementById("pq-theme-live") as HTMLStyleElement | null;
      if (!el) {
        el = document.createElement("style");
        el.id = "pq-theme-live";
        document.head.appendChild(el);
      }
      el.textContent = css;
      document.querySelectorAll<HTMLElement>("[data-site-theme]").forEach((n) => (n.dataset.siteTheme = mode));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [fonts, adminOrigin]);
  return null;
}
