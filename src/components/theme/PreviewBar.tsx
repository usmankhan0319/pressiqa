"use client";

import { usePathname } from "next/navigation";

/**
 * Fixed "Preview — not published" bar, rendered only for Draft Mode requests (see /api/preview/).
 * Exit is a plain link (never prefetched) to the exit route, which clears the Draft Mode cookie and
 * returns to the same public page.
 */
export function PreviewBar() {
  const pathname = usePathname() || "/";
  return (
    <div
      role="region"
      aria-label="Preview mode"
      className="fixed inset-x-0 bottom-0 z-[70] flex items-center justify-center gap-4 border-t border-gold/40 bg-ink/95 px-4 py-2.5 text-[13px] text-fg backdrop-blur"
    >
      <span className="inline-flex items-center gap-2">
        <span aria-hidden className="size-2 rounded-full bg-gold" />
        <strong className="font-semibold">Preview</strong>
        <span className="text-fg-2">— not published. Visitors don&apos;t see these changes.</span>
      </span>
      <a
        href={`/api/preview/exit/?redirect=${encodeURIComponent(pathname)}`}
        className="rounded-[4px] border border-line-strong px-3 py-1 font-medium text-fg hover:border-fg/60"
      >
        Exit preview
      </a>
    </div>
  );
}
