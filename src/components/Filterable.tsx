"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { CaseCard, PostCard } from "@/lib/content";
import { CaseStudyCard, PostCardView } from "./cards";
import { ArrowIcon, cx } from "./ui";

export type SimpleItem = { href: string; title: string; text?: string; tag?: string };

const PAGE = 24;

function Toolbar({ tags, tag, setTag, q, setQ, placeholder, count }: {
  tags: string[];
  tag: string;
  setTag: (t: string) => void;
  q: string;
  setQ: (q: string) => void;
  placeholder: string;
  count: number;
}) {
  return (
    <div className="mb-12 flex flex-col gap-5 border-b border-line pb-8 md:flex-row md:items-center md:justify-between">
      {tags.length > 1 ? (
        <div role="group" aria-label="Filter by category" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {["All", ...tags].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTag(t)}
              aria-pressed={tag === t}
              className={cx(
                "shrink-0 rounded-[4px] border px-3.5 py-2 text-[13px] font-medium transition-colors",
                tag === t ? "border-accent bg-accent/15 text-fg" : "border-line-strong text-fg-2 hover:border-white/30 hover:text-fg",
              )}
            >
              {t}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[14px] text-muted" aria-live="polite">{count} {count === 1 ? "result" : "results"}</p>
      )}
      <label className="relative block shrink-0 md:w-80">
        <span className="sr-only">Search</span>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden>
          <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="m14 14 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-[4px] border border-line-strong bg-night/60 pl-11 pr-4 text-[15px] text-fg outline-none transition-colors placeholder:text-muted focus:border-accent"
        />
      </label>
    </div>
  );
}

function useFilter<T>(items: T[], getText: (t: T) => string, getTag: (t: T) => string | undefined) {
  const [q, setQ] = useState("");
  const [tag, setTag] = useState("All");
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of items) {
      const t = getTag(i);
      if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 10);
  }, [items, getTag]);
  const shown = items.filter(
    (i) => (tag === "All" || getTag(i) === tag) && getText(i).toLowerCase().includes(q.trim().toLowerCase()),
  );
  return { q, setQ, tag, setTag, tags, shown };
}

function Empty({ onReset }: { onReset: () => void }) {
  return (
    <div className="rounded-[8px] border border-dashed border-line-strong p-12 text-center">
      <p className="font-display text-[26px] text-fg">Nothing matches that search.</p>
      <button type="button" onClick={onReset} className="mt-4 text-[14px] font-medium text-accent-2 underline underline-offset-4">Clear filters</button>
    </div>
  );
}

export function SimpleGrid({ items, placeholder = "Search…" }: { items: SimpleItem[]; placeholder?: string }) {
  const f = useFilter(items, (i) => `${i.title} ${i.text ?? ""}`, () => undefined);
  const [limit, setLimit] = useState(PAGE);
  const shown = f.q ? f.shown : f.shown.slice(0, limit);
  return (
    <>
      <Toolbar {...f} placeholder={placeholder} count={f.shown.length} />
      {f.shown.length === 0 ? (
        <Empty onReset={() => f.setQ("")} />
      ) : (
        <>
          <ul className="hairline-grid sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((i) => (
              <li key={i.href}>
                <Link href={i.href} className="group flex h-full flex-col p-6 transition-colors duration-500 hover:bg-surface md:p-7">
                  <span className="flex items-start justify-between gap-4">
                    <span className="font-display text-[23px] leading-[1.15] text-fg">{i.title}</span>
                    <ArrowIcon className="mt-1.5 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent-2" />
                  </span>
                  {i.text && <span className="mt-2.5 line-clamp-2 text-[14px] leading-relaxed text-muted">{i.text}</span>}
                </Link>
              </li>
            ))}
          </ul>
          {!f.q && f.shown.length > limit && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE * 2)}
                className="inline-flex h-12 items-center rounded-[4px] border border-line-strong px-6 text-[14.5px] font-medium text-fg transition-colors hover:border-fg/60"
              >
                Show more ({f.shown.length - limit} left)
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function CaseFilter({ cases }: { cases: CaseCard[] }) {
  const f = useFilter(cases, (c) => `${c.title} ${c.name} ${c.excerpt} ${c.publications.join(" ")}`, (c) => c.category);
  return (
    <>
      <Toolbar {...f} placeholder="Search case studies" count={f.shown.length} />
      {f.shown.length === 0 ? (
        <Empty onReset={() => { f.setQ(""); f.setTag("All"); }} />
      ) : (
        <div className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {f.shown.map((c, i) => <CaseStudyCard key={c.href} c={c} priority={i < 3} />)}
        </div>
      )}
    </>
  );
}

export function PostFilter({ posts }: { posts: PostCard[] }) {
  const f = useFilter(posts, (p) => `${p.title} ${p.excerpt}`, (p) => p.category);
  const filtering = f.q || f.tag !== "All";
  const [first, ...rest] = f.shown;
  return (
    <>
      <Toolbar {...f} placeholder="Search articles" count={f.shown.length} />
      {f.shown.length === 0 ? (
        <Empty onReset={() => { f.setQ(""); f.setTag("All"); }} />
      ) : (
        <div className="grid gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
          {!filtering && first && <div className="border-b border-line pb-16 md:col-span-2 lg:col-span-3"><PostCardView p={first} large priority /></div>}
          {(filtering ? f.shown : rest).map((p) => <PostCardView key={p.href} p={p} />)}
        </div>
      )}
    </>
  );
}
