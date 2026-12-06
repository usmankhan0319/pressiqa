"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import type { Video } from "@/lib/content";
import { Img, cx } from "./ui";

// Only privacy-enhanced YouTube embeds are rendered as iframes (the CSP frame-src allows just this origin).
const YOUTUBE_EMBED = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]+(?:\?.*)?$/;
const isYouTube = (v: Video) => YOUTUBE_EMBED.test(v.video);
// Restored YouTube rows carry a placeholder author; never show it as if it were a real name.
const PLACEHOLDER_NAME = "Shehriqa client";
const hasName = (v: Video) => Boolean(v.name) && v.name !== PLACEHOLDER_NAME;
const embedSrc = (url: string) => `${url}${url.includes("?") ? "&" : "?"}autoplay=1&rel=0&playsinline=1`;

/**
 * Genuine client video testimonials. Click plays inline (one at a time); nothing autoplays on load.
 * YouTube embeds are click-to-load facades (no third-party request until play) and are only shown when
 * `youtube` is set; otherwise just the self-hosted mp4s render.
 */
export function VideoTestimonials({ videos, layout = "scroll", youtube = false }: { videos: Video[]; layout?: "scroll" | "grid"; youtube?: boolean }) {
  const [playing, setPlaying] = useState<string | null>(null);
  // Swapping poster <-> video unmounts the focused element; remember where focus should land so it
  // never drops to <body>: the video on play, the (replay) poster button when playback ends.
  const focusNext = useRef<{ id: string; target: "video" | "poster" } | null>(null);
  const focusIfPending = (id: string, target: "video" | "poster") => (el: HTMLElement | null) => {
    if (el && focusNext.current?.id === id && focusNext.current.target === target) {
      focusNext.current = null;
      el.focus();
    }
  };
  const files = videos.filter((v) => !isYouTube(v));
  const embeds = youtube ? videos.filter(isYouTube) : [];
  if (!files.length && !embeds.length) return null;

  const poster = (v: Video, imgSizes: string) => {
    const named = hasName(v);
    const role = v.position || (named ? "Shehriqa client" : "");
    return (
      <motion.button
        key="poster"
        type="button"
        ref={focusIfPending(v.id, "poster")}
        onClick={() => {
          focusNext.current = { id: v.id, target: "video" };
          setPlaying(v.id);
        }}
        className="absolute inset-0 text-left"
        aria-label={named ? `Play video testimonial from ${v.name}` : "Play client video testimonial"}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      >
        {v.poster && <Img src={v.poster} alt="" sizes={imgSizes} className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-quint)] group-hover:scale-[1.05]" />}
        <span className="absolute inset-0 bg-gradient-to-t from-night via-night/30 to-night/0" />
        <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-gold/70 bg-night/40 text-gold backdrop-blur-sm transition-all duration-500 group-hover:scale-110 group-hover:bg-gold group-hover:text-night">
          <svg viewBox="0 0 24 24" className="ml-0.5 size-5" aria-hidden><path d="M7 4.5v15l12-7.5-12-7.5Z" fill="currentColor" /></svg>
        </span>
        {(v.logo || named || role) && (
          <span className="absolute inset-x-0 bottom-0 p-5">
            {v.logo && (
              <span className="relative mb-4 block h-6 w-24">
                <Img src={v.logo} alt="" sizes="96px" className="object-contain object-left opacity-80 brightness-0 invert" />
              </span>
            )}
            {named && <span className="block font-display text-[22px] leading-tight text-fg">{v.name}</span>}
            {role && <span className="mt-0.5 block text-[12.5px] text-fg-2/70">{role}</span>}
          </span>
        )}
      </motion.button>
    );
  };

  return (
    <>
      {files.length > 0 && (
        <ul
          className={cx(
            layout === "scroll"
              ? "-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10"
              : "grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-4",
          )}
        >
          {files.map((v) => {
            const on = playing === v.id;
            return (
              <li
                key={v.id}
                className={cx(
                  "group relative aspect-[9/14] shrink-0 snap-start overflow-hidden rounded-[8px] border border-line bg-surface",
                  layout === "scroll" && "w-[248px] sm:w-[280px]",
                )}
              >
                <AnimatePresence initial={false} mode="wait">
                  {on ? (
                    <motion.div key="video" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                      <video
                        src={v.video}
                        poster={v.poster ?? undefined}
                        controls
                        autoPlay
                        playsInline
                        preload="metadata"
                        aria-label={hasName(v) ? `Video testimonial from ${v.name}` : "Client video testimonial"}
                        className="absolute inset-0 h-full w-full bg-night object-cover"
                        ref={focusIfPending(v.id, "video")}
                        onEnded={() => {
                          focusNext.current = { id: v.id, target: "poster" };
                          setPlaying(null);
                        }}
                      />
                    </motion.div>
                  ) : (
                    poster(v, "280px")
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
      {embeds.length > 0 && (
        <ul className={cx("grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3", files.length > 0 && "mt-10")}>
          {embeds.map((v) => {
            const on = playing === v.id;
            return (
              <li key={v.id} className="group relative aspect-video overflow-hidden rounded-[8px] border border-line bg-surface">
                <AnimatePresence initial={false} mode="wait">
                  {on ? (
                    <motion.div key="video" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
                      <iframe
                        src={embedSrc(v.video)}
                        title={hasName(v) ? `Video testimonial from ${v.name}` : "Client video testimonial"}
                        allow="autoplay; encrypted-media; picture-in-picture"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        className="absolute inset-0 h-full w-full border-0 bg-night"
                        ref={focusIfPending(v.id, "video")}
                      />
                    </motion.div>
                  ) : (
                    poster(v, "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
