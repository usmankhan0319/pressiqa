"use client";

import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        } catch {
          /* clipboard blocked: nothing to do */
        }
      }}
      className="rounded-[4px] border border-line-strong px-3.5 py-1.5 text-fg-2 transition-colors hover:border-fg/50 hover:text-fg"
    >
      <span aria-live="polite">{done ? "Link copied" : "Copy link"}</span>
    </button>
  );
}
