import type { ReactNode } from "react";
import { getAppearance, getTheme, isPreview } from "@/lib/content";
import { AnimationProvider } from "./AnimationContext";
import { animationAttrs, animationCss, normalizeAnimation, themeCss } from "./css";
import { FONT_FAMILIES, fontFamily } from "./fonts";
import { PreviewBar } from "./PreviewBar";
import { ThemePreviewListener } from "./ThemePreviewListener";

/** Admin app origin (it frames this site for the theme studio and sends live tokens), or null. */
function adminOrigin(): string | null {
  try {
    return process.env.ADMIN_URL ? new URL(process.env.ADMIN_URL).origin : null;
  } catch {
    return null;
  }
}

/** Small stable hash so React's hoisted <style href> changes when the CSS changes. */
function hash(s: string) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * Server-rendered theme + animation layer for the public site. The active theme tokens and the
 * `animation` setting become one <style> that React hoists into <head> (so the first paint already
 * has the right colors: no flash), plus data attributes on a `display: contents` wrapper that
 * scopes the overrides to the public site. In preview it also shows the preview bar and accepts
 * live theme tokens from the admin theme studio.
 */
export async function SiteTheme({ children }: { children: ReactNode }) {
  const [theme, appearance, preview] = await Promise.all([getTheme(), getAppearance(), isPreview()]);
  const anim = normalizeAnimation(appearance.animation);
  const { css, mode } = themeCss(theme, fontFamily);
  const text = `${css}\n${animationCss(anim)}`;
  return (
    <div data-site-theme={mode} className="contents" {...animationAttrs(anim)}>
      <style href={`pq-theme-${hash(text)}`} precedence="high">
        {text}
      </style>
      <AnimationProvider settings={anim}>{children}</AnimationProvider>
      {preview && (
        <>
          <PreviewBar />
          <ThemePreviewListener fonts={FONT_FAMILIES} adminOrigin={adminOrigin()} />
        </>
      )}
    </div>
  );
}
