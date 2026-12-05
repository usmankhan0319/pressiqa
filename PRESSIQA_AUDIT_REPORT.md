# Pressiqa Redesign: Consolidated Audit Report

Date: 2026-12-05
Target: `/Users/macuser/Desktop/Work/pressiqa-redesign`, dev server `http://localhost:3100` (Next 16, Turbopack dev), dev DB `pressiqa`. Original site: `https://pressiqa.com` (read-only) and its snapshot.

This report merges six independent audit reports. Nothing here was re-tested during consolidation.

| Ref | Source report | Scope |
|---|---|---|
| A1 | `1-original-vs-new.md` | Original site vs redesign: content, URLs, features |
| A2 | `2-frontend-visual.md` | Frontend and visual QA, forms, interactions |
| A3 | `3-backend-api.md` | Backend/API, validation, CRUD, tests, migrations |
| A4 | `4-admin.md` | Admin modules, roles, publish gates, cache invalidation |
| A5 | `5-db-security.md` | Database integrity and security |
| A6 | `6-perf-a11y.md` | Performance and accessibility |

Source reports live in `/private/tmp/claude-501/s/968732949494/scratchpad/audit/`.

Status labels used: **PASS, PARTIAL, FAIL, MISSING, UNVERIFIED, BLOCKED.** Where a source used another label (for example "Changed", "New addition", "Improved"), it was mapped to the closest label without raising it, and the original wording is kept in the evidence column. When two agents reported the same problem, it appears once, both sources are cited, and the higher of the two priorities is used.

---

## A. Executive summary

### A.1 Overall state

The redesign is a real, working CMS rather than a mock-up. Every API route uses a real PostgreSQL/Drizzle service layer, and `npm test` passes 57/57 with substantive tests (A3). Authorization, CSRF, SQL injection, stored XSS and upload handling held up under live probes (A5). Admin CRUD, publish gates and public sync work for most content modules (A3, A4). Content migration is strong:
- URL coverage is complete.
- All 48 blog bodies match word for word.
- Privacy and terms text is fully preserved.
- H1s and FAQs match across services, industries, locations, case studies and magazines (A1).

The site still has problems that block a production cutover:
- **Lost features from the original:** the Calendly booking flow, 42 YouTube testimonials, blog author bios, and per-page CTA copy.
- **Hot-linked media:** all media is loaded from the old WordPress origin and breaks at domain cutover.
- **Front-end defects:**
  - Duplicate site chrome on 404s inside site routes.
  - Form confirmations appear off-screen.
  - Hero copy and CTAs are invisible until JavaScript runs.
  - Keyboard focus is lost in the mobile drawer and the video player.
- **Security weaknesses:** rate-limit identity can be spoofed, forgot-password timing reveals which emails have accounts, there is a bcrypt CPU DoS, the CSP allows `unsafe-inline`, and newsletter signup has no opt-in confirmation.
- **Process gap:** almost all code and every migration is uncommitted to git.

No agent rated any finding P0. No Critical or High security finding was confirmed (A5).

### A.2 Issue counts (after deduplication)

| Priority | Count |
|---|---|
| P0 | 0 |
| P1 | 12 |
| P2 | 26 |
| P3 | 39 |
| **Total** | **77** |

After the audit, the lead engineer made seven fixes. They touch six issues (P1-02, P1-03, P1-11 partly, P1-12, P2-01, P3-23) and are fixed in code, pending retest. See the final section, "Remediation status (in progress)". The counts above are the audit findings as found. Until a retest passes, no issue is closed.

### A.3 Deployment readiness verdict

**NOT READY.** The evidence does not support a production deployment:
- 12 open P1 issues.
- Migrations and application code are not committed.
- Hot-linked media will break at cutover.
- No production build or production performance measurement exists.
- The logged-in admin UI was never exercised in a browser.
- Email delivery (SMTP) was never verified.

### A.4 Audit limitations (apply to the whole report)

1. **Host heavily overloaded.** Six agents shared one dev server. Load average was 24–150. Single requests took 4–137 s, some timed out (408 or curl `000`), and the server stopped responding several times. Several agents were asked to stop early. Every timing number in this report is a dev-under-contention number, not a performance result. (A1–A6)
2. **Logged-in admin UI never exercised in a browser.** All admin checks were done over HTTP, SQL and source reading. Rendering of logged-in pages, client-side validation and button visibility are UNVERIFIED. (A4, A6)
3. **Production build blocked.** A `next build` / `next start` / Lighthouse run could not be done: the disk was nearly full (about 2 GB free) and builds were out of scope. Bundle numbers come from an existing `.next` build (BUILD_ID 2026-12-05 20:29) that may be stale relative to the working tree. No production Core Web Vitals exist. (A6)
4. Dev server only (Turbopack, HMR, unminified bundles of ~4.7–4.9 MB). Fast Refresh rebuilt constantly because files were being edited during the audit. (A2, A6)
5. Content changed mid-audit: one sitemap URL (Kenneth Lee case study) changed status, and the header navigation markup changed. (A2)
6. `prefers-reduced-motion` could not be emulated, so reduced-motion results come from reading the code only. (A2, A6)
7. No screen-reader (VoiceOver/NVDA) run. Accessible names were checked through the accessibility tree and the DOM only. (A6)
8. The browser pane throttles background tabs. Early "stuck" observations were re-checked with the tab in front. (A2, A6)
9. Live-site comparison covered 8 key pages only. Visual layout of the original vs new was not compared with screenshots. (A1)
10. A2, A3 and A4 created test data and hard-deleted all of it, confirmed by SELECT. A5 created no content rows; its login attempts left only app-written `rate_limits`/`audit_logs` rows. Audit-log rows for agent actions remain (append-only). (A2–A5)

### A.5 UNVERIFIED register (every UNVERIFIED item from the sources)

| # | Item | Why not verified | Source |
|---|---|---|---|
| U1 | HTTP status of 62 magazine detail pages | Dev server stalled; they are in the sitemap and `published` in the DB | A1 |
| U2 | Locations index/detail beyond the pages fetched in part 2 | Server overload | A1 |
| U3 | Visual layout vs original (e.g. "$2" vs "Million in Investments Secured" order on the Wesley card) | No screenshots taken | A1 |
| U4 | Form email delivery (SMTP); leads are DB-only locally | `.env.local` has no `SMTP_URL`; A1 did not submit forms | A1 |
| U5 | Horizontal overflow on pages other than home at all 7 widths | Not completed | A2 |
| U6 | Timeline scroll fill (visual) | Code only | A2 |
| U7 | Reduced-motion runtime behaviour | No media emulation | A2, A6 |
| U8 | Industries/magazines/locations index filters in the browser | Not exercised | A2 |
| U9 | Blog TOC anchors, related posts, share, copy-link | Navigation timed out | A2 |
| U10 | Visual review of about, industries, magazines, locations, privacy, terms detail pages; contrast and hover states (A2 scope) | Not completed | A2 |
| U11 | Whether the 404 double chrome also happens on non-blog routes | Curl probe timed out | A2 |
| U12 | Live CSRF probes (A3) | Server timeout. **Note:** A5 did complete live CSRF probes (see F) | A3 |
| U13 | Navigation, blog-categories, blog-tags CRUD (A3) | Job stopped. A4 ran parts of these as CM/ED | A3 |
| U14 | Users lifecycle (create, deactivate, delete) live | Job stopped; unit tests cover it | A3, A4 |
| U15 | Settings reversible PUT/restore and public sync | Job stopped; no setting changed | A3, A4 |
| U16 | Leads bad-date filter probe | Job stopped | A3 |
| U17 | Login brute-force lockout live | Shared-account rate limits; unit tests cover it | A3 |
| U18 | All logged-in admin UI rendering, client validation, button visibility | No browser login | A4, A6 |
| U19 | Editor page guard on `/admin/users/` live | Curl timed out; code only | A4 |
| U20 | Forgot-password flow live | Out of time. A5 measured its timing in-process | A4 |
| U21 | Contact lead item admin actions (status, assign, notes, delete) by A4 | Public submit hit 429. **Note:** A3 did test list/get/patch/notes/export/delete live | A4 |
| U22 | Featured lead admin item CRUD | Public submit hit 429 | A4 |
| U23 | Settings-only invalidation leaving other pages stale once | Inferred from code | A4 |
| U24 | Scheduled content appearing up to 1 h late | Code only | A4 |
| U25 | Unauthenticated sweep of the remaining 20 of 42 admin route files | Sweep stopped; static check covers them | A5 |
| U26 | Headers on a served media file from the dev DB | Dev DB had 0 media rows | A5 |
| U27 | Production LCP/FCP/TTFB/INP/TBT | Production build blocked; dev saturated | A6 |
| U28 | INP / event timing | No qualifying interactions recorded | A6 |
| U29 | Mobile metrics for service, case-study, blog, blog-post, get-featured, contact | Loads took 45–150 s; tool timeout 45 s | A6 |
| U30 | Per-route client JS for current source | Only the possibly stale build | A6 |
| U31 | Image transfer sizes in the browser | Resource timing reported 0/300 B; curl used instead | A6 |
| U32 | Screen-reader output | Not run | A6 |
| U33 | Form error UX after a real 422/429 (A6) | A6 did not submit. **Note:** A2 did test 422 live | A6 |
| U34 | Production image cache TTL | Dev returns `max-age=0` | A6 |
| U35 | Video stays `paused:true` after click with unmuted autoplay | May be a dev/network artifact | A6 |
| U36 | Admin component behaviour when authenticated | Static review only | A6 |

---

## B. Original vs new comparison

| Feature/Page | Original | New | Status | Evidence |
|---|---|---|---|---|
| URL inventory vs new sitemap | 311 files (310 real + 1 empty) | 311 `<loc>` | PASS | `comm` of snapshot paths vs sitemap: only-original = Kenneth Lee (empty/404 on original); only-new = `/get-featured/` (A1). A2 counted 312 locs before the Kenneth Lee case study changed to draft mid-audit |
| HTTP 200 of original paths | n/a | 248/248 fetched = 200 | PARTIAL | `status_part1/2/3.txt`; 62 magazine details not fetched (A1). A2 separately got 311×200 + 1×404 (draft) over all sitemap URLs |
| 62 magazine detail pages | present | in sitemap and `published` in the DB | UNVERIFIED | Not fetched by A1 (U1); covered by A2's full sitemap curl as 200 |
| Kenneth Lee case study | live 404, snapshot 0 bytes | draft, 404 | PASS | curl live 404; DB `status=draft` (A1, A2) |
| Live site == snapshot | n/a | n/a | PASS | 8 pages, `diff` gives 0 lines each (A1) |
| Home H1/hero | "The PR Agency That Turns Press into Profit"; slides Wesley Fowler, Jommel Macabagdal, Samantha Kris; counters 45 / 2.5K / 3500 | "Your Story Deserves the World's Attention."; slides Amy Upchurch, Wesley Fowler, Felicia Pham; 2,500+ / 45+ / 3,500+ | PARTIAL | A1 "Changed"; design decision needing owner sign-off (P3-36) |
| Home publication logos | BuzzFeed, Forbes, Entrepreneur, Fortune, Inc. | Entrepreneur, Forbes, Fortune, Reuters, USA Today, Wired, Business Insider | PARTIAL | A1 "Changed" |
| Home services | 12 cards | 7 cards + "All 12 services" link | PARTIAL | A1 "Changed"; A2 notes hardcoded "Seven ways" |
| Home "Why Pressiqa" 6 points | yes | identical + stats strip | PASS | text compare (A1) |
| Home case studies | 8 | 3 (Amy, Wesley, Felicia) | PARTIAL | A1 "Changed" |
| Home magazine-cover carousel | yes | absent | MISSING | A1 (P3) |
| Home "Let's Position Your Brand…" CTA + "Get a Quote" modal | yes | replaced by inline contact form | PARTIAL | A1 "Changed" |
| Home "How it works" (4 steps) | no | new ("editor relationships built since 2018") | PARTIAL | A1 "New addition"; copy not in the original, needs owner approval |
| Home video testimonial names (8) | yes | same 8 | PASS | A1 |
| Home written testimonials | quotes on case-study pages | shown | PARTIAL | A1 PASS except wrong attribution for Jinathnichaa (P2-21) |
| Home industries (8 cards) | yes | identical | PASS | A1 |
| Home blog (3 posts) | JPM, CES, CEO Visibility | same | PASS | A1 |
| Home FAQ | 6 Q/A | 6 Q/A identical | PASS | `cmp.json` (A1) |
| Home final CTA | "Ready to Own Your Spotlight?…" | "Ready to Make Your Brand Impossible to Ignore?" | PARTIAL | A1 "Changed" |
| Home "Featured in Entrepreneur" (Felicia Pham) | not claimed | claimed on `/`, `/about-us/`, `/get-featured/` | FAIL | A1 P1-3 (remediation pending retest) |
| About | H1, 3 pillars, 4 philosophy items; stats 45 / 2500 / 95% / 4.8; offices block + 3 addresses | pillars/philosophy identical; stats 2,500+ / 45+ / 3,500+ / 7,500+; offices block removed; testimonials + 6 case studies added | PARTIAL | `data-count` 95 and 4.8 absent from the new page (A1) |
| Services index | H1, intro, 12 cards, segments, "Other Agencies Cannot Match", industries | all present except the "PR & Marketing Services That Deliver Measurable Growth" section, which renders as an empty `<h2>` | PARTIAL | `grep -c "count press releases"` = 0; DB has the section (A1) |
| 12 service pages | H1 + FAQs | H1 12/12, FAQ 12/12 equal | PASS | `cmp.json`; ~65–74% sentence overlap is template/CTA blocks (A1) |
| Magazines (8 rendered of 70 + index) | H1, stats, tiers, FAQs, per-page CTA, "Explore Magazines", case-study block | H1, stats, tiers, FAQs equal; per-page CTA, related list and case-study block missing | PARTIAL | `dbcov2_magazines.json`: 169 page-specific fragments missing (A1) |
| Case studies index | 43 linked | same 43 | PASS | `comm` empty (A1) |
| 43 case-study details | H1, sections, results, testimonial, FAQ | 43/43 H1 equal; content present; typo "Technnology" fixed | PASS | `cmp.json`, grep (A1) |
| Case study "Featured in" links | n/a (derived) | 11 of 15 Entrepreneur links false | FAIL | `pubchk.py`; `scripts/seed.mts:209-217` (A1). Remediation pending retest |
| Blog index | 8 per page (paginated) | 48 listed | PASS | A1 ("Improved") |
| 48 blog posts | body, meta, share, Related, FAQ, author bio, "Resources for you" | body 100% words, meta 48/48, FAQ equal; author bio missing 48/48; "Resources for you" missing | PARTIAL | `blogwc.txt`; "Written by" 48 vs 0 (A1) |
| Industries (60 + index) | H1, FAQ, per-page CTA | H1 60/60, FAQs equal; per-page CTA copy missing | PARTIAL | A1 rated PASS with a P2 CTA gap; mapped to PARTIAL because the CTA copy is missing (`dbcov2_industries.json`: 333 fragments) |
| Locations (65 + index) | H1, FAQ, "Have Questions About Our PR Agency in X" | H1 equal, FAQ equal; per-page CTA missing | PARTIAL | A1 (193 fragments); part 2 pages only (U2) |
| Client testimonials | 42 YouTube videos | 8 mp4 + 43 written + 6 case studies; 0 YouTube | FAIL | 42 unique `youtube.com/vi/` IDs vs 0 (A1) |
| Contact page | H1, Fluent Form, 4 team contacts, 65-city list (dead links), 3 offices | H1 + "a"; richer form; same contacts, emails, offices; city list removed | PASS | A1 "PASS / Changed"; CF emails decoded |
| Booking link (Calendly) | `calendly.com/ushna-r/strategy-call` on 310 pages | absent; `bookingUrl=/contact-us/#book` (form anchor) | MISSING | `grep -rni calendly src` empty (A1); `TODO(owner)` in `src/lib/site.ts` (A2, A3) |
| Quote form / lead capture | "Get A Quote" modal on every page (Fluent Forms + Turnstile) | `/get-featured/` + contact form (honeypot, rate limit, DB rows) | UNVERIFIED | A1 "Changed / UNVERIFIED delivery" (U4). Persistence verified live by A2/A3; email delivery not verified |
| Get Featured page | none (301 to a magazine page) | new `/get-featured/` | PARTIAL | A1 "New addition"; A2 found functional defects (P1-07, P2-19, P2-20) |
| FAQs page | live 404 | 404 | PASS | A1 |
| Privacy policy | 1694 words | text 100% in DB; 5× `[email protected]` with dead `/cdn-cgi/` links | FAIL | rendered dump (A1). Remediation pending retest |
| Terms | 859 words | text 100%; `[email protected]` with dead links | FAIL | A1. Remediation pending retest |
| Header nav | About, Services(6), Industry(6), Get Featured(6), Locations(6 incl. Seattle), etc. | mega-menus: 12 services, 8 industries, 8 locations (adds NY/Miami/LA, drops Seattle), 10 publications | PASS | A1 "PASS / Improved"; Seattle drop noted (P3-38) |
| Footer | blurb, links, 3 addresses, 4 socials, Privacy/Terms | restructured; same addresses, same socials; newsletter added | PASS | social URLs identical (A1) |
| New claims vs snapshot | n/a | all numbers found in snapshot except budget bands; "one business day" in 0 pages | PARTIAL | `grepsnap.py` (A1) |
| Asset hosting | WordPress | hot-links `pressiqa.com/wp-content/…` (home 60, about 32, case-studies 88 URLs; 43 blog bodies; 8 mp4s) | FAIL | grep counts (A1); A2, A6 |

---

## C. Frontend components

| Component | Expected | Actual | Status | Evidence |
|---|---|---|---|---|
| Sitemap URLs (312 at start) | All 200 | 311×200; 1×404 (draft, since removed from sitemap) | PASS | curl over every `<loc>`; psql `status=draft` (A2) |
| 404 at unknown root path | 404, branded, noindex | correct, single chrome | PASS | curl + browser (A2) |
| 404 inside a `(site)` route | One set of chrome | 2 headers, 2 footers, 2 `<main id="main">`, 2 `#mobile-nav`, 2 newsletter forms, 2 JSON-LD | FAIL | DOM counts + screenshot on `/blog/<bad-slug>/` (A2) |
| 404 double chrome on other route types | n/a | not probed | UNVERIFIED | U11 (A2) |
| Fonts | Instrument Serif h1, Inter body | correct, both `loaded` | PASS | `document.fonts` (A2, A6) |
| Font preloads | Used | 3 preloaded woff2 reported unused | PARTIAL | console (A2) |
| Layout shift | CLS ≈ 0 | 0 on every page measured | PASS | PerformanceObserver (A2, A6) |
| Horizontal overflow (home) | None | none at 1920–375 and at 320 | PASS | JS (A2, A6) |
| Horizontal overflow (other pages) | None | Media Placements at 390 and get-featured at 320 fine; rest not checked | PARTIAL | A2 (U5), A6 |
| Broken images | None | 0 on home (39) and service page (37) | PASS | `naturalWidth` (A2) |
| Image `alt` | All present | 0 missing on audited pages | PASS | A6 |
| Empty links | None | 0 | PASS | A2 |
| Desktop dropdowns (hover) | Open with correct columns | yes | PASS | screenshots (A2) |
| Desktop dropdowns (keyboard) | Enter opens, Escape closes and restores focus | yes | PASS | key events (A2, A6) |
| Dropdown Escape while hovering | Closes | stays open under `group-hover` | PARTIAL | A2 P3 |
| Nav active state | Current section marked | correct | PASS | A2 |
| Mobile drawer open/close, scroll lock, `inert` | Works | works | PASS | A2, A6 |
| Mobile drawer focus | Moved in, trapped, returned | not moved, not trapped; Tab reaches hidden `<main>`; Escape drops focus to `<body>` | FAIL | A2 rated PARTIAL; A6 reproduced focus escaping into hidden content (P1) |
| Header CTA on mobile | Hidden below `sm` | shown with the menu button; wraps at 320 px | FAIL | screenshot (A6 P3-3) |
| Hero reveal (home, get-featured) | Visible without JS | SSR `opacity:0.001` on hero copy, CTAs, stats, HeroStack cards; hidden ~40 s under load | PARTIAL | 7 `opacity:0.001` matches in SSR HTML (A2, A6) |
| Stat counters | Count up | 0+ → 2,500+ over ~1.8 s | PASS | A2 |
| Marquee | Scrolls; pausable | scrolls; hover-only pause, no keyboard/touch control | PARTIAL | A2 PASS (scroll), A6 P2-7 (WCAG 2.2.2) |
| Scroll reveals | Nothing stuck invisible | none below 0.5 opacity | PASS | A2 |
| Service hover preview | Switches | yes | PASS | A2 |
| Timeline | Fills with scroll; static under reduced motion | code uses `useScroll` + spring, not gated by reduced motion | UNVERIFIED | code only (A2, A6) |
| Reduced motion (global) | Animations off | CSS and `MotionConfig` correct in code | UNVERIFIED | code only (A2, A6) |
| FAQ accordions | Keyboard operable | native `<details>` | PASS | A2, A6 |
| Video testimonials playback | Plays inline | plays (`readyState` 4) | PASS | A2 |
| Video testimonials focus | Focus moves to video and back | focus lost to `<body>` | FAIL | A6 P1-3 |
| Case studies filter/search | Works, empty state, clear | works | PASS | A2 |
| Case studies taxonomy | Clean | overlapping categories | PARTIAL | A2 |
| Blog filter/search | Works | works | PASS | A2 |
| Filter result count (a11y) | Announced | no `aria-live` count; tags capped at 10 | PARTIAL | `Filterable.tsx` (A2) |
| Industries/magazines/locations filters | Work | not exercised | UNVERIFIED | U8 (A2) |
| Blog TOC, related, share, copy-link | Work | not reached | UNVERIFIED | U9 (A2) |
| Contact form: client validation | Blocks submit | native validation, focus to First name | PASS | `fetch` spy (A2) |
| Contact form: server 422 | Inline errors | inline, `aria-invalid`, summary; no focus to first invalid field | PARTIAL | A2 PASS for errors; focus gap A2 P3-4 / A6 P2-6 |
| Contact form: loading, network, 500, 429 | Clear states | all present; 429 copy says "a minute", window is 10 min | PASS | `fetch` overrides (A2) |
| Contact form: success | Visible confirmation | panel at top −221 / bottom 81 px under fixed header; focus to body | FAIL | rect + screenshot (A2) |
| Get Featured: chips and search | Filter; cap 10 | 11th pick silently ignored; selected chip hidden after search clear | PARTIAL | A2 |
| Get Featured: Enter in search | No submit | implicit form submit | FAIL | key event (A2) |
| Get Featured: server 422 | Errors associated | `aria-describedby="email-error"` vs id `f-email-error` (also phone, company, budget) | PARTIAL | DOM (A2) |
| Get Featured: success | Visible confirmation | panel at top −1010 / bottom −617 px | FAIL | rect + screenshot (A2) |
| Newsletter form | 422 + success | both correct | PASS | real requests (A2) |
| Form contrast | ≥3:1 boundaries, ≥4.5:1 placeholder | borders 1.61:1; placeholder 4.25–4.44:1 | FAIL | computed styles (A6 P2-2) |
| Form labels / IDs | All labelled, unique | yes | PASS | A6 |
| Heading accessible names | Correct spacing | "Deservesthe", "thepublications youraudience" | FAIL | a11y tree (A6 P2-3) |
| Heading order (case studies) | No skips | H1 → H3 on Felicia Pham page | PARTIAL | A6 P3-1 |
| Landmarks, skip link, `lang`, one h1 | Present | present and working | PASS | A6 |
| Footer links and socials | Correct; `noopener` | correct | PASS | A2 |
| "Explore Our Work" CTA | Useful target | self-link on `/case-studies/` | PARTIAL | A2 |
| Placeholder / TODO content | None | none rendered; `TODO(owner)` for booking URL and phone in `site.ts` | PARTIAL | grep (A2, A3) |
| Console | No errors | no errors; one 504 from image optimizer under load (A6) | PASS | A2, A6 |
| Network | No failures | beacon ERR_ABORTED is benign keepalive; images hot-linked | PASS | A2, A6 (dependency risk tracked in P1-05) |
| Title template | "| Pressiqa" suffix | missing on `/services/digital-pr/` | PARTIAL | A6 P3-7 |
| Admin auth pages | `<main>`, autofocus, enabled submit | no `<main>`; autofocus lost; submit disabled until both fields filled | PARTIAL | A6 P3-4 (static + unauthenticated page) |
| Admin dialogs / fields / toasts | Accessible | focus trap, Escape, restore, labels, live region | PASS | static review only (A6 P3-5); authenticated behaviour UNVERIFIED (U36) |
| About, legal, detail page visuals; hover states | Visual review | not completed | UNVERIFIED | U10 (A2) |

---

## D. Backend API

| API/Module | Expected | Actual | Status | Evidence |
|---|---|---|---|---|
| Real implementation (no mocks) | Real DB layer | 64 handler files on real Postgres/Drizzle; only test-only sinks | PASS | A3 |
| DB connect without `DATABASE_URL` | Clear failure | throws / exit 1 | PASS | A3 |
| Migrations vs schema | No drift | `drizzle-kit check` fine; regenerate → no changes; dev DB = migration (`pg_dump -s` diff) | PASS | A3, A5 |
| Fresh migrate + seed, idempotent | Works | correct counts; re-run identical | PASS | `pressiqa_audit_tmp` (A3) |
| Migrations under version control | Committed | `?? drizzle/`; only the create-next-app commit | FAIL | `git ls-files drizzle` empty (A3, A5) |
| Response envelope | Consistent | JSON routes consistent; 405 empty body; unknown `/api/*` → HTML 404 | PARTIAL | A3 |
| Malformed / wrong-type / unknown-field / empty | 400/422 | correct | PASS | A3 |
| Oversize body | 413 | 413 with Content-Length; **chunked 2 MB body read fully → 422** | FAIL | A3, A5 (remediation pending retest) |
| Pagination | Clamp/validate | clamped; `page=abc` defaults; **`page=1e309` → 500** | PARTIAL | A3 PASS; A5 found the 500 |
| Slug handling | 404 on bad slug | **`/blog/a%00b/` → 500** | PARTIAL | A5 |
| Sort/filter (admin) | Whitelist, 422 | correct; LIKE escaped | PASS | A3, A5 |
| Sort (public) | Same as admin | `sort=zzz` silently ignored (200) | PARTIAL | A3 |
| Method handling | 405 | correct | PASS | A3 |
| Item GET for navigation / categories / tags | Present | 405 | PARTIAL | A3 |
| Non-UUID / missing id | 404 | 404 JSON | PASS | A3 |
| Auth 401/403 | Correct | no cookie 401; viewer 403 where expected | PASS | A3, A5 |
| CSRF | Missing/foreign Origin blocked | A5 live: evil Origin, cross-site, `null`, missing Origin → 403. A3 live probe UNVERIFIED | PASS | A5 live probes; unit test (A3). `X-Forwarded-Host` trust → P3-23 |
| SQL injection | None | none found | PASS | A5 |
| Services CRUD + public sync | Full lifecycle | full pass | PASS | A3, A4 |
| Publications CRUD | Same | pass | PASS | A3, A4 |
| Case studies CRUD | Same | pass | PASS | A3, A4 |
| Blog posts CRUD + sanitizing | Same | pass; `<script>`/`onerror` stripped | PASS | A3, A4 |
| Pages CRUD | Same | lifecycle pass for industry pages; `kind:"page"` rows never render | PARTIAL | A3 PASS; A4 P2-3 |
| Testimonials CRUD | Approval gate | pass | PASS | A3, A4 |
| FAQs CRUD | Visibility gate | pass (hard delete) | PASS | A3, A4 |
| Navigation CRUD | Full lifecycle | A4: create, cycle/`javascript:` rejected, hide, delete, public sync; stale first reload; root footer items invisible. A3 not run | PARTIAL | A4 |
| Blog categories / tags CRUD | Full lifecycle, correct perms | A4: C, duplicate 409, U, D work; editor can delete (perm too weak). A3 not run | PARTIAL | A4 P2-2 |
| Settings reversible PUT | Change then restore | not run; unknown key 404 | UNVERIFIED | A3 (U15) |
| Media | Upload/get/serve/patch/delete; reject bad types | full pass; SVG and disguised files 415 | PASS | A3, A4, A5 |
| Users | Create/deactivate/delete | not run live (unit tests cover it); negative 403s pass | UNVERIFIED | A3, A4 (U14) |
| Contact lead | Persist, honeypot, validation, rate limit | all correct; **rotated XFF bypasses rate limit** | PARTIAL | A3, A5 |
| Legacy `/api/contact/` | Old shape | 201 `{ok:true}` | PASS | A3 |
| Featured lead | Persist, normalize | pass | PASS | A3 |
| Newsletter | Idempotent sub/unsub | pass; no double opt-in | PARTIAL | A3 PASS; A5 F6 |
| Pageview beacon | 204, path + referrer origin | pass; arbitrary paths accepted | PARTIAL | A3 PASS; A3 P3-7, A5 F13 |
| Admin leads (contact) | List, get, patch, notes, export, delete | pass (A3 live); CSV formula injection neutralized | PASS | A3, A4, A5 |
| Admin leads (featured) item actions | Same | not tested | UNVERIFIED | A4 (U22) |
| Dashboard | Matches SQL | counts match; dates not ISO; page-view windows differ | PARTIAL | A4 |
| Roles & permissions | DB = code | identical for all 4 roles | PASS | A4 |
| Audit logs | Read gated | CM 200, ED 403 | PASS | A4 |
| Logging | Structured, no secrets | JSON lines; DB errors may log SQL params; dev reset URL logged when not production | PARTIAL | A3, A5 |
| Fakes/TODOs | None | only `TODO(owner)` in `site.ts` | PASS | A3 |
| `npm test` | Passes, meaningful | 6 files, 57/57, real DB | PASS | A3 |
| Production dependencies | No advisories | `npm audit --omit=dev` = 0 | PASS | A5 |

---

## E. Admin modules

UI column: the route exists in source and has a server guard. **No logged-in admin page was rendered in a browser (U18)**, so every UI column means "present in source, UNVERIFIED in browser". CRUD Tested is live HTTP as content_manager (CM), editor (ED), admin and viewer.

| Module | UI | API | Database | CRUD Tested | Status |
|---|---|---|---|---|---|
| Dashboard | `admin/(panel)/page.tsx` + `dashboard.tsx` (source) | GET admin/dashboard | aggregates | Read; numbers equal SQL (A4) | PASS (API); P3 date/window issues |
| Pages | pages/, new, [id] (source) | pages, [id], order | pages | Industry page C, ED publish 403, CM publish → 200, delete → 404; plain page published → 404 (A3, A4) | PARTIAL |
| Services | services/… (source) | services, [id], order | services | Full lifecycle + public sync (A3, A4) | PASS (reorder perm issue P2-03) |
| Publications | publications/… (source) | publications… | publications | C, publish, public, delete (A3, A4) | PASS |
| Case Studies | case-studies/… (source) | case-studies… | case_studies | C, publish, public, delete (A3, A4) | PASS |
| Testimonials | testimonials/… (source) | testimonials… | testimonials | C (ED), approve (CM), public, delete (A3, A4) | PASS |
| Blog | blog/, new, [id] (source) | blog-posts… | blog_posts, blog_post_tags | C with tags, publish, public, delete, XSS sanitized (A3, A4) | PASS |
| Categories | blog/taxonomy (source) | blog-categories… | blog_categories | C, duplicate 409, U, D as ED (A4) | PARTIAL |
| Tags | blog/taxonomy (source) | blog-tags… | blog_tags | C, D as ED; auto-create by name (A4) | PARTIAL |
| FAQs | faqs/… (source) | faqs… | faqs | C (ED, forced hidden), show (CM), public, delete (A3, A4) | PASS |
| Leads – contact | leads/ tabs (source) | leads/contact… | contact_submissions | A3: list, get, patch, notes, CSV, delete. A4: list, filter, CSV, ED 403; item actions blocked by 429 | PARTIAL |
| Leads – featured | leads/ (source) | leads/featured… | featured_applications | Public submit persists (A3); admin list only (A4) | UNVERIFIED |
| Newsletter | leads/ tab (source) | newsletter, leads/newsletter… | newsletter_subscribers | Subscribe, list, unsubscribe, CSV (A3, A4) | PASS (no double opt-in, P2-11) |
| Media Library | media/ (source) | media, [id]; `/media/[...key]` | media_assets + storage | Upload, bad types rejected, alt edit, ED delete 403, CM delete, file 404 (A3, A4) | PASS |
| Website Settings | settings/ (source) | settings, settings/[key] | website_settings | CM GET 200; CM/ED/viewer PUT 403. Admin write + restore not run | PARTIAL |
| Navigation | navigation/ (source) | navigation, [id], order | navigation_items | C, cycle/invalid href rejected, hide, delete, public sync (A4) | PARTIAL |
| Users | users/ (source) | users, [id] | users, sessions | Negative tests only (CM/ED/viewer 403); lifecycle in unit tests | PARTIAL |
| Roles & Permissions | inside users/ (source) | GET roles (read-only) | roles, permissions, role_permissions | DB map = `permissions.ts` (A4) | PASS (read-only by design) |
| Audit Logs | audit/ (source) | audit-logs | audit_logs | CM read 200, ED 403; rows observed (A4) | PASS |
| Auth (login, logout, reset) | admin/(auth) (source; unauthenticated page rendered by A6) | auth/* | users, sessions, password_reset_tokens | Login live; logout + cookie reuse → 401 live; unauthenticated `/admin/` → 307. Forgot-password flow not run live | PARTIAL |

---

## F. Security findings

### F.1 Findings

| ID | Finding | Severity (A5) | Priority | Status | Source |
|---|---|---|---|---|---|
| P1-11 | Rate-limit identity spoofable via `X-Forwarded-For` / `X-Real-IP`; missing IP collapses into a shared `noip` bucket; compose published on all interfaces | Medium | P1 | FAIL (remediation pending retest) | A3 P2-2, A5 F1 |
| P1-12 | Forgot-password timing reveals which emails are accounts (unknown ~10× slower) | Medium | P1 | FAIL (remediation pending retest) | A5 F2 |
| P2-01 | Body-size limits bypassed with chunked bodies (JSON and multipart) | Medium/Low | P2 | FAIL (remediation pending retest) | A3 P2-1, A5 F11 |
| P2-08 | Unauthenticated CPU exhaustion through bcryptjs on login | Medium | P2 | FAIL | A5 F3 |
| P2-09 | Anyone can lock any admin out for 15 min, repeatably | Low–Medium | P2 | FAIL | A5 F4 |
| P2-10 | Production CSP allows `script-src 'unsafe-inline'` | Medium | P2 | FAIL | A5 F5 |
| P2-11 | Newsletter: no double opt-in; re-subscribes people who opted out | Medium (privacy) | P2 | FAIL | A5 F6 |
| P2-12 | DB errors log Drizzle "Failed query … params" (hashes, PII) | Low | P2 | FAIL | A3 P3-1, A5 F7 |
| P2-02 | Migrations and code uncommitted; `.env.example` git-ignored | Info | P2 | FAIL | A3 P2-3, A5 F15 |
| P2-03 | Editor can reorder live content (publish-gate bypass) | n/a | P2 | FAIL | A4 P2-1, A5 info |
| P2-04 | Editor can delete/rename blog categories and tags used by live posts | n/a | P2 | FAIL | A4 P2-2 |
| P3-01 | Password reset URL logged whenever `NODE_ENV` ≠ production and SMTP unset | Low | P3 | FAIL | A3 P3-2 |
| P3-15 | Sessions renew forever; 7-day idle TTL | Low | P3 | FAIL | A5 F8 |
| P3-16 | No CHECK constraints or triggers; integrity is enforced only in app code | Low | P3 | FAIL | A5 F9 |
| P3-18 | Sanitizer allows `id` everywhere; no sanitize at render | Low | P3 | FAIL | A5 F12 |
| P3-06 | Analytics beacon accepts arbitrary paths; `rate_limits` pollution | Low | P3 | FAIL | A3 P3-7, A5 F13 |
| P3-20 | EXIF not stripped; media "soft delete" removes the file irreversibly | Info | P3 | FAIL | A5 F16 |
| P3-21 | Dev-only npm advisories (vitest/tinypool critical, esbuild moderate) | Info | P3 | FAIL | A5 F17 |
| P3-22 | `page=1e309` and NUL-byte slug cause 500s | Low | P3 | FAIL | A5 |
| P3-23 | CSRF check trusts `X-Forwarded-Host` | Low (hardening) | P3 | FAIL (remediation pending retest) | A5 |
| P3-24 | `settings.read` (viewer) exposes private `notifications` row | Info | P3 | FAIL | A5 |
| P3-25 | Public POSTs skip the Origin check (cross-origin lead spam) | Info | P3 | PARTIAL (A5: acceptable, consider) | A5 |
| P3-07 | Audit log stores raw IP (privacy policy/retention) | Info | P3 | PARTIAL | A3 P3-8 |

### F.2 Verified OK (A5 unless noted)

| Area | Result | Status |
|---|---|---|
| Authorization | Live sweep: 107 requests on 22 of 42 admin route files → 40×401, 67×405, 0 others. The remaining 20 files were checked statically: all use `requireApiUser` or the shared route builders. Viewer 403s match the role matrix | PASS (20 files static only, U25) |
| Admin page guards | `requirePageUser(<perm>)` on layout and each page; unauthenticated → 307 to login; `next` is not an open redirect | PASS (code + unauthenticated live; editor live UNVERIFIED, U19) |
| IDOR | No per-owner data; UUIDs; whitelisted `[type]`; self role change, deactivation and deletion blocked | PASS |
| CSRF | Evil Origin, cross-site, `Origin: null`, missing Origin, form-encoded → 403; admin DELETE/PATCH cross-site → 403 | PASS |
| CORS | No `Access-Control-Allow-*` anywhere | PASS |
| SQL injection | Parameterized; only `sql.raw` uses constant table names; probes treated as text | PASS |
| Stored XSS | 3 `dangerouslySetInnerHTML` sinks, all sanitized or escaped; `isSafeUrl` on URL fields; CSV injection neutralized | PASS |
| Uploads | Magic-byte + MIME + extension; SVG refused; server-generated keys; traversal probes 404/400; served with `nosniff`, sandbox CSP, attachment for non-images | PASS (served headers on a real file UNVERIFIED, U26) |
| Passwords and sessions | bcrypt cost 12; policy 12–128; tokens 32 bytes, sha256 stored; rotation and revocation; `__Host-` + `Secure` in production path | PASS |
| Reset tokens | Hashed, 1 h, single use, older links invalidated, sessions revoked | PASS (code; flow not run live, U20) |
| Login messages | Identical for unknown/wrong/locked/inactive; login timing comparable | PASS |
| Secrets | `.env.local` untracked; no secrets in client chunks; public settings excludes `notifications` | PASS |
| Security headers | HSTS, nosniff, XFO, Referrer-Policy, Permissions-Policy; admin login extra headers; no `X-Powered-By` | PASS (CSP see P2-10) |
| DB constraints | 28 FKs with sensible ON DELETE; partial unique indexes; enums enforced; soft delete filtered everywhere | PASS |
| Production dependencies | `npm audit --omit=dev` = 0 | PASS |

Housekeeping: A5 left a live viewer session cookie (`jar5-viewer`, expires 2026-12-12) in the scratchpad. Delete it or revoke the session.

---

## G. Performance and accessibility findings

**Measurement caveat:** every timing below comes from a saturated dev server (TTFB 10–137 s, one optimizer 504). These numbers show which element was the LCP candidate, not real speed. The production build was blocked (A.4 #3), so **production Core Web Vitals are UNVERIFIED (U27)**.

### G.1 Measurements (dev, under contention; A6)

| Page | Viewport | TTFB / FCP / LCP | LCP element | CLS |
|---|---|---|---|---|
| / | 1366×768 | 10.3 / 23.1 / 25.3 s | HeroStack card image (under `opacity:0.001`) | 0 |
| / | 375×812 | 14.5 / 18.5 / 18.5 s | hero `<p>` inside `StaggerItem` | 0 |
| /services/digital-pr/ | 1366×768 | 19.7 / 31.5 / 32.8 s | hero image | 0 |
| /case-studies/…felicia-pham… | 1366×768 | 71.6 / 78.1 s / n/a | header logo (page still loading) | n/a |
| /blog/ | 1366×768 | 70.9 / 87.0 / 130.8 s | H1 | 0 |
| /blog/73-of-marketers… | 1366×768 | 24.9 / 33.9 / 40.2 s | H1; hero picks w=3840 at DPR 2 | n/a |
| /get-featured/ | 552 px pane | 137 / 146.4 / 146.4 s | `<p>` inside `StaggerItem` | n/a |
| /contact-us/ | 552 px | 47.2 / 48.6 s / n/a | n/a | 0 |

Possibly stale production build (BUILD_ID 2026-12-05 20:29): client JS is 716–747 KB raw / 230–242 KB gzip on every public page. Motion code is ~51 KB gzip of that. TipTap (138 KB gzip) is admin-only. CSS is 95 KB raw / 16.9 KB gzip. Images are served as AVIF (640w hero 9.8 KB vs 88 KB original) and lazy-loaded below the fold. Fonts are self-hosted with `swap`.

### G.2 Findings

| ID | Finding | Priority | Status | Source |
|---|---|---|---|---|
| P1-08 | Hero copy, CTAs, stats and HeroStack cards are SSR at `opacity:0.001`; invisible without JS; the hidden paragraph is the mobile LCP | P1 | FAIL | A2 P2-3, A6 P1-1 |
| P1-09 | Mobile drawer `aria-modal` without focus trap; Escape loses focus | P1 | FAIL | A2 P3-1, A6 P1-2 |
| P1-10 | Video testimonial play/end loses focus | P1 | FAIL | A6 P1-3 |
| P1-05 | All media hot-linked from `pressiqa.com/wp-content` (slow cold optimizer fetches, 504) | P1 | FAIL | A1 P1-5, A2 P3-10, A6 P2-5 |
| P2-13 | motion in every public bundle via global `MotionRoot` (~51 KB gzip) | P2 | FAIL | A6 P2-1 |
| P2-14 | Form input borders 1.61:1, placeholder 4.25–4.44:1 | P2 | FAIL | A6 P2-2 |
| P2-15 | h1 accessible names join words | P2 | FAIL | A6 P2-3 |
| P2-16 | LCP images lack `fetchpriority="high"`; 3 case-study cards preloaded | P2 | FAIL | A6 P2-4 |
| P2-17 | No focus on first invalid field after 422 | P2 | FAIL | A2 P3-4, A6 P2-6 |
| P2-18 | Marquee has no keyboard/touch pause (WCAG 2.2.2) | P2 | FAIL | A6 P2-7 |
| P2-20 | Get Featured `aria-describedby` points to missing ids | P2 | FAIL | A2 P2-2 |
| P3-26 | Heading level skip on case-study pages | P3 | FAIL | A6 P3-1 |
| P3-27 | Timeline ignores reduced motion | P3 | UNVERIFIED (code only) | A2 P3-11, A6 P3-2 |
| P3-28 | Header CTA not hidden on mobile; wraps at 320 px | P3 | FAIL | A6 P3-3 |
| P3-29 | Admin auth pages: no `<main>`, autofocus lost, disabled submit | P3 | FAIL | A6 P3-4 |
| P3-30 | Latent light-theme contrast (`#8a6d35` 4.20:1, muted on ivory 2.67:1) | P3 | PARTIAL (not used publicly) | A6 P3-6 |
| P3-31 | Title template missing on `/services/digital-pr/` | P3 | FAIL | A6 P3-7 |
| P3-32 | 3 font preloads reported unused | P3 | PARTIAL | A2 P3-9 |
| P3-33 | Filter: no `aria-live` result count; tags capped at 10 | P3 | FAIL | A2 P3-6 |
| P3-34 | Dropdown stays visible on Escape while hovered | P3 | FAIL | A2 P3-2 |

Verified OK (A6): skip link, desktop dropdown keyboard support, FAQ accordions, landmarks, one h1 per page, `lang`, alt text, labels, no duplicate IDs, 320 px reflow, body text contrast tokens (fg-2 11.6:1, muted 5.52–6.41:1, error 9.18:1, focus ring 6.26:1), admin dialogs (static), third-party scripts only when configured.

---

## H. Missing features

| Feature | Original | New | Status | Issue | Source |
|---|---|---|---|---|---|
| Calendly booking ("Talk to PR Expert") | on 310 pages | none; `bookingUrl` is a form anchor | MISSING | P1-01 | A1, A2, A3 |
| 42 YouTube video testimonials | testimonials page | 0 | MISSING | P1-04 | A1 |
| Blog author bios ("Written by…") | 48/48 posts | 0/48 | MISSING | P2-22 | A1 |
| Blog "Resources for you" block | yes | none | MISSING | P2-22 | A1 |
| About stats (95% satisfaction, 4.8 rating) and offices block | yes | removed | MISSING | P2-23 | A1 |
| Services index "PR & Marketing Services That Deliver Measurable Growth" section | yes | in DB, renders as empty `<h2>` | MISSING | P2-24 | A1 |
| Per-page CTA headings/intros (magazines, locations, industries, services) | 743 page-specific fragments | generic CTA | MISSING | P2-26 | A1 |
| Magazine pages: "Explore Magazines" related list and case-study block | yes | missing | MISSING | P2-26 | A1 |
| Home magazine-cover carousel | yes | none | MISSING | P3-36 | A1 |
| Seattle in header locations | yes | dropped | MISSING | P3-38 | A1 |
| Contact 65-city "network" list | yes (dead links) | removed | MISSING | P3-37 | A1 |
| Public route for `kind:"page"` CMS pages | n/a | no catch-all route | MISSING | P2-05 | A4 |
| Newsletter double opt-in | n/a | none | MISSING | P2-11 | A5 |
| Item GET for navigation / categories / tags | n/a | 405 | MISSING | P3-02 | A3 |
| JSON 404/405 under `/api` | n/a | HTML 404 / empty 405 | MISSING | P3-04 | A3 |
| Owned media storage (assets migrated off WordPress) | n/a | hot-linked | MISSING | P1-05 | A1, A2, A6 |
| Email delivery for leads (SMTP) | Fluent Forms | not configured locally | UNVERIFIED | U4 | A1 |
| Original Cloudflare Turnstile on forms | yes | replaced by honeypot + rate limit (intentional) | PARTIAL | n/a | A1 |

---

## I. Broken functionality

| Item | Status | Issue | Source |
|---|---|---|---|
| 404 inside `(site)` routes renders double header/footer/main | FAIL | P1-06 | A2 |
| Form success confirmation off-screen (contact, Get Featured) | FAIL | P1-07 | A2 |
| Hero content invisible until hydration | FAIL | P1-08 | A2, A6 |
| Mobile drawer focus escapes and is lost | FAIL | P1-09 | A2, A6 |
| Video testimonial focus lost | FAIL | P1-10 | A6 |
| Privacy/Terms show `[email protected]` with dead links | FAIL (remediation pending retest) | P1-02 | A1 |
| False "Featured in Entrepreneur" on 11 case studies and home/about/get-featured | FAIL (remediation pending retest) | P1-03 | A1 |
| Rate limits bypassable / collapsible | FAIL (remediation pending retest) | P1-11 | A3, A5 |
| Chunked body bypasses size limit | FAIL (remediation pending retest) | P2-01 | A3, A5 |
| Editor reorder bypasses publish gate | FAIL | P2-03 | A4, A5 |
| Editor can delete live taxonomy | FAIL | P2-04 | A4 |
| `kind:"page"` pages accepted but 404 | FAIL | P2-05 | A4 |
| Root-level footer nav items never shown | FAIL | P2-06 | A4 |
| Navigation delete stale on first reload | FAIL | P2-07 | A4 |
| Enter in publication search submits Get Featured form | FAIL | P2-19 | A2 |
| Get Featured error associations broken | FAIL | P2-20 | A2 |
| Services index empty `<h2>` | FAIL | P2-24 | A1 |
| Published industry page missing from `/industries/` | FAIL | P3-12 | A4 |
| `page=1e309` / NUL slug → 500 | FAIL | P3-22 | A5 |
| Header CTA visible on mobile and wrapping | FAIL | P3-28 | A6 |
| Dashboard dates not ISO (Safari `new Date()` fails) | FAIL | P3-09 | A4 |
| 429 message says "a minute" (window 10 min) | FAIL | P3-35 | A2 |
| Self-linking "Explore Our Work" CTA | FAIL | P3-35 | A2 |

---

## J. Deployment readiness checklist

| # | Check | Status | Evidence / blocker |
|---|---|---|---|
| J1 | All code and `drizzle/` migrations committed | FAIL | Only the create-next-app commit; `?? drizzle/` (A3, A5) |
| J2 | `.env.example` tracked | FAIL | Ignored by `.env*` in `.gitignore` (A5) |
| J3 | Production build succeeds | BLOCKED | Not run: disk nearly full, out of scope (A6) |
| J4 | Production Core Web Vitals / Lighthouse | BLOCKED | Depends on J3 (A6) |
| J5 | `npm test` green | PASS | 57/57 (A3) |
| J6 | Migrations match schema; fresh migrate + seed idempotent | PASS | A3, A5 |
| J7 | Media migrated off `pressiqa.com/wp-content` | FAIL | P1-05 |
| J8 | No P0/P1 open | FAIL | 12 P1 open; 4 of them (P1-11 only partly) fixed in code, pending retest |
| J9 | Original key conversion paths preserved (booking, testimonials) | FAIL | P1-01, P1-04 |
| J10 | Content accuracy (no false claims, no Cloudflare leftovers) | FAIL | P1-02, P1-03 fixed in code, pending retest; P2-21, P2-25 open |
| J11 | Lead email delivery (SMTP) verified | UNVERIFIED | U4 |
| J12 | Reverse proxy in front; app not publicly exposed; XFF trusted only from proxy | FAIL | P1-11, fixed in code, pending retest; DEPLOYMENT setup not verified |
| J13 | Body size limits enforced (app and proxy) | FAIL | P2-01, fixed in code, pending retest |
| J14 | CSP without `unsafe-inline` | FAIL | P2-10 |
| J15 | `IP_HASH_SALT`, `APP_URL`, SMTP set in production env | UNVERIFIED | `hashIp()` refuses to run without salt (A5); not checked against a production env |
| J16 | Authorization / CSRF / SQLi / XSS / uploads | PASS | A5 live + static |
| J17 | Admin UI exercised end-to-end in a browser | UNVERIFIED | U18 |
| J18 | Admin-only flows live (users, settings write, forgot-password) | UNVERIFIED | U14, U15, U20 |
| J19 | Accessibility blockers (focus management, contrast, no-JS hero) | FAIL | P1-08, P1-09, P1-10, P2-14 |
| J20 | 404 handling correct across routes | FAIL | P1-06; non-blog routes UNVERIFIED (U11) |
| J21 | Owner sign-off on content changes (home redesign, new promises, removed stats) | UNVERIFIED | P2-23, P2-25, P3-36 |
| J22 | Audit artefacts cleaned (viewer session cookie `jar5-viewer`) | PARTIAL | A5 housekeeping; test rows already deleted (A2–A5) |

---

## Prioritized issue list

Format: ID, title, description, reproduction, affected files, expected vs actual, suggested fix, source. "Remediation" appears only on items covered by the final section.

### P0

None. No agent rated any finding P0, and A5 confirmed no Critical or High security finding.

### P1 (12)

#### P1-01 Calendly booking flow removed
- **Description:** The original primary CTA "Talk to PR Expert" links to `https://calendly.com/ushna-r/strategy-call` on 310 pages. The new site has no booking link. FAQ copy ("Simply book a free discovery call") has no destination.
- **Repro:** `grep -rni calendly src` → no results. `grep -c calendly.com/ushna-r` over the snapshot → 310 pages.
- **Files:** `src/lib/site.ts:8` (`bookingUrl: "/contact-us/#book"`, `TODO(owner)`), CTA components, DB `website_settings.contact.bookingUrl`.
- **Expected:** a booking path equivalent to the original. **Actual:** only forms.
- **Fix:** after the owner confirms the URL is current, set `bookingUrl` to the Calendly URL and render a secondary CTA in the header, hero and final CTA.
- **Source:** A1 P1-1; A2 P3-8; A3 (TODO).

#### P1-02 Privacy and Terms show "[email protected]" with dead links
- **Description:** The seeder imported Cloudflare-obfuscated HTML into `pages.body_html` for `/privacy-policy/` and `/terms-of-service/` (and contact sections). The decoded address is hey@pressiqa.com.
- **Repro:** `curl -s localhost:3100/privacy-policy/ | grep -c 'cdn-cgi/l/email-protection'` → 5; terms similar. Visible text reads "[email protected]".
- **Files:** `scripts/seed.mts` (import), DB `pages.body_html`.
- **Expected:** `mailto:hey@pressiqa.com`. **Actual:** dead `/cdn-cgi/l/email-protection` links.
- **Fix:** decode `data-cfemail` in the seeder, rewrite stored rows, and add a check that no `cdn-cgi` remains.
- **Source:** A1 P1-2.
- **Remediation:** fixed in code, pending retest (see final section).

#### P1-03 False "Featured in Entrepreneur" claims
- **Description:** 11 of 15 `case_study_publications` Entrepreneur links are false: the seed regex matched words like "serial entrepreneur" and "Entrepreneur Tribune". Affected: Felicia Pham, Kadi Dulude, Dee Armstrong, Stephen Childs, Eric Rawlin, Marsha Lipton, Vincent Su, Aayushman Dalmia, Jennifer Bassett, Elizabeth Maruyama, Heleen Groenenberg. Felicia Pham's false claim shows on `/`, `/about-us/` and `/get-featured/`.
- **Repro:** `python3 -I audit/work/pubchk.py`, then the strict regex check (Entrepreneur US / ", Entrepreneur,").
- **Files:** `scripts/seed.mts:209-217`; DB `case_study_publications`.
- **Expected:** only real placements (4 valid: Sanjiv Lal, Josh Felber, Jason Butcher, Enrique Velázquez). **Actual:** 15 links.
- **Fix:** delete the 11 rows; exclude hero.h1 and review.position from matching; require placement context or curate by hand.
- **Source:** A1 P1-3.
- **Remediation:** fixed in code, pending retest.

#### P1-04 42 YouTube video testimonials missing
- **Description:** The original `/client-testimonials/` has 42 unique YouTube testimonials. The new page has 8 mp4s and 0 YouTube. `testimonials` holds no YouTube URLs.
- **Repro:** `grep -oE 'youtube.com/vi/[^/]+' all/client-testimonials.html | sort -u | wc -l` → 42; `grep -c youtube newpages/client-testimonials.html` → 0.
- **Files:** DB `testimonials.video_url`, seed script, testimonials page renderer.
- **Expected:** 42 video testimonials. **Actual:** 0.
- **Fix:** import the 42 IDs with names and render them.
- **Source:** A1 P1-4.

#### P1-05 Media hot-linked to the old WordPress origin
- **Description:** Images, SVG icons and testimonial MP4s load from `https://pressiqa.com/wp-content/uploads/…`: home 60 URLs, about 32, case-studies index 88, 43 blog bodies, all 8 mp4s, and 9+ SVGs loaded directly. Cold optimizer fetches were slow (8.2 s), and one returned a 504.
- **Repro:** grep rendered pages for `pressiqa.com/wp-content`; see `next.config.ts` `remotePatterns`.
- **Files:** `next.config.ts`, DB content HTML and image fields, `src/components/VideoTestimonials.tsx`.
- **Expected:** assets in storage the app controls. **Actual:** all media breaks when the new site replaces WordPress on pressiqa.com.
- **Fix:** migrate assets to local storage or a CDN, rewrite URLs, and set `images.minimumCacheTTL`.
- **Source:** A1 P1-5; A2 P3-10; A6 P2-5.

#### P1-06 Duplicate site chrome on 404s inside `(site)` routes
- **Description:** The root `not-found.tsx` wraps itself in `<SiteChrome>` and renders inside the `(site)` layout, which already has it. The result: nested `<main>`, duplicate ids, 2 newsletter forms, 2 JSON-LD blocks, and a visible second footer.
- **Repro:** open `http://localhost:3100/blog/how-much-do-pr-agencies-charge/` (bad slug). In the console, `document.querySelectorAll('header').length` → 2 (same for `footer`, `#main`, `#mobile-nav`).
- **Files:** `src/app/not-found.tsx`, `src/components/SiteChrome.tsx`, `src/app/(site)/layout.tsx`.
- **Expected:** one header, footer and main. **Actual:** two of each.
- **Fix:** add `src/app/(site)/not-found.tsx` that renders only the 404 body.
- **Source:** A2 P1-1. Non-blog routes UNVERIFIED (U11).

#### P1-07 Success confirmation off-screen after form submit
- **Description:** After a successful submit, the confirmation panel replaces the taller form and ends up out of view. On Get Featured it sits at top −1010 / bottom −617 px; on contact it is at −221 / 81 px, under the fixed header. Focus goes to `<body>`.
- **Repro:** `/get-featured/` → fill required fields → scroll down → "Submit application" → the user sees the FAQ and footer. Same on `/contact-us/`.
- **Files:** `src/components/form-kit.tsx` (`SuccessPanel`, `useLeadSubmit`), `FeaturedForm.tsx`, `ContactForm.tsx`.
- **Expected:** confirmation in view and focused. **Actual:** not visible.
- **Fix:** on mount, `scrollIntoView({block:'center'})` + `focus()` (`tabIndex={-1}`), or scroll to the form top when status becomes `done`.
- **Source:** A2 P1-2 (rated P1/P2).

#### P1-08 Hero content invisible until JavaScript hydrates
- **Description:** `Stagger`/`StaggerItem` use `initial="hidden"`, so the hero paragraph, CTAs and stats on home and get-featured are SSR with `opacity:0.001`. HeroStack cards are also invisible, and one of them is the desktop LCP image. The mobile LCP is the hidden hero `<p>`. Without JS, the primary CTA never appears. Under load it stayed hidden ~40 s.
- **Repro:** `curl -s localhost:3100/ | grep -o 'style="[^"]*opacity:0.001[^"]*"'` → 7 matches.
- **Files:** `src/components/motion.tsx`, `src/components/home/HeroStack.tsx`, `src/app/(site)/page.tsx:129-149`, `src/app/(site)/get-featured/page.tsx:45-58`.
- **Expected:** LCP text, image and CTAs visible in first paint. **Actual:** gated on JS.
- **Fix:** CSS entrance animation (as `animate-rise` / `.line-in` already do), or `initial={false}` for above-the-fold items. Animate only transform on HeroStack.
- **Source:** A2 P2-3; A6 P1-1.

#### P1-09 Mobile drawer: no focus trap, Escape loses focus
- **Description:** `#mobile-nav` is `role="dialog" aria-modal="true"`, but focus is not moved in or trapped, and Tab reaches content hidden behind the drawer. After Escape, `activeElement` is `<body>`.
- **Repro:** 375×812 home → focus "Open menu" → Enter → Tab ×12 → focus lands on a case-study link in `<main>`. Reopen, Tab to "Services", Escape → `document.activeElement` is BODY.
- **Files:** `src/components/Header.tsx`.
- **Expected:** focus contained in the drawer and returned to the toggle on close. **Actual:** escapes and is lost.
- **Fix:** while open, set `inert` on `<main>` and footer (or trap Tab); on close, `toggleRef.current.focus()`; optionally focus the first item on open.
- **Source:** A6 P1-2; A2 P3-1.

#### P1-10 Video testimonial play loses keyboard focus
- **Description:** `AnimatePresence mode="wait"` unmounts the play button and mounts `<video>` without focusing it. The same happens on `onEnded`.
- **Repro:** home → focus "Play video testimonial from Jeremy Blain" → Enter → after 1.2 s, `document.activeElement` is BODY.
- **Files:** `src/components/VideoTestimonials.tsx`.
- **Expected:** focus moves to `<video>` and returns to the button on end. **Actual:** lost.
- **Fix:** ref + `.focus()` on `<video>` after mount; focus the re-mounted button on end. Whether the video staying paused after click is real is UNVERIFIED (U35).
- **Source:** A6 P1-3.

#### P1-11 Rate-limit identity is spoofable or collapses into one bucket
- **Description:** `clientIp()` takes `X-Forwarded-For[len-hops]` and falls back to `X-Real-IP`. Without an appending proxy, the client chooses the bucket. With no header at all, everyone shares `noip`, so 5 contact posts per 10 min block the form for everyone. `docker-compose.yml` published `3000` on all interfaces, which bypasses the recommended proxy. This affects login, forgot/reset, leads, newsletter, unsubscribe and pageview.
- **Repro:** 7× `POST /api/v1/auth/login/` with `X-Forwarded-For: 203.0.113.$i` → never 429. With a fixed XFF, the 6th returns 429. Contact: 5 leads from 203.0.113.11 → next 429; from 203.0.113.12 → 201.
- **Files:** `src/server/http.ts` `clientIp()`, all `rateLimit()` callers, `docker-compose.yml`, `.env.example` (`TRUSTED_PROXY_HOPS=1`).
- **Expected:** identity from a trusted source only. **Actual:** client-controlled or shared.
- **Fix:** bind to `127.0.0.1`; proxy overwrites XFF; trust XFF only from a known proxy (use the socket address when hops=0); fail closed or log loudly on missing IP in production; add per-email lead limits.
- **Source:** A5 F1 (P1); A3 P2-2 (P2).
- **Remediation:** fixed in code, pending retest (`TRUSTED_PROXY_HOPS=0` ignores forwarding headers; compose publishes on 127.0.0.1 only). The shared `noip` bucket handling and per-email lead limits are not listed as fixed: fix in progress.

#### P1-12 Account enumeration through forgot-password timing
- **Description:** An unknown email runs a bcrypt "burn" (cost 12); a known email does a transaction + audit insert with no bcrypt. Measured in-process: known 30–401 ms vs unknown 1191–2534 ms.
- **Repro:** on an idle server, from fresh IPs, `POST /api/v1/auth/password/forgot/` with a known email vs `qa-audit-nobody@example.com`, using `-w '%{time_total}'`.
- **Files:** `src/server/modules/auth/service.ts` `requestPasswordReset()`.
- **Expected:** constant-time response. **Actual:** ~10× gap.
- **Fix:** drop the burn on the unknown branch and move all account-dependent work into `afterResponse`.
- **Source:** A5 F2.
- **Remediation:** fixed in code, pending retest.

### P2 (26)

#### P2-01 Body size limits bypassed with chunked encoding
- **Description:** `parseJson` checks only the Content-Length header, then `req.json()` reads an unbounded body. `readJsonBody` buffers fully before checking. Media `req.formData()` is the same. Public endpoints (leads, newsletter, pageview) are unauthenticated.
- **Repro:** POST a 2 MB JSON body to `/api/v1/auth/login/` with `Transfer-Encoding: chunked` → 422 (not 413). With Content-Length → 413.
- **Files:** `src/server/http.ts` `parseJson`, `src/server/modules/common/body.ts` `readJsonBody`, media POST route.
- **Expected:** 413 regardless of encoding. **Actual:** body fully read (memory/CPU DoS).
- **Fix:** streaming byte counter that aborts past `maxBytes`; proxy `client_max_body_size`.
- **Source:** A3 P2-1 (P2); A5 F11 (P3).
- **Remediation:** fixed in code, pending retest (size enforced while streaming; uploads require Content-Length).

#### P2-02 Migrations and application code not committed; `.env.example` ignored
- **Description:** Only the create-next-app commit exists. `drizzle/` and almost all source are untracked or modified. `.gitignore` `.env*` also ignores `.env.example`.
- **Repro:** `git ls-files drizzle` → empty; `git log --all --oneline` → 1 commit; `git check-ignore -v .env.example` → `.gitignore:34:.env*`.
- **Files:** `drizzle/`, `src/`, `.gitignore`.
- **Expected:** versioned code and migrations. **Actual:** a deploy from git would have no migrations.
- **Fix:** commit `drizzle/` (with meta) and the source; add `!.env.example` to `.gitignore`.
- **Source:** A3 P2-3; A5 F15.

#### P2-03 Editor can reorder live content (publish-gate bypass)
- **Description:** Order routes require only `content.write`, and `reorder()` has no live-row check. This affects services, pages, publications, case studies, testimonials, FAQs and blog.
- **Repro:** as editor, `PUT /api/v1/admin/services/order/ {"ids":["<published id>"]}` → 200; public order changes.
- **Files:** `src/server/modules/common/routes.ts` (`orderRoutes`), `src/server/modules/common/resource.ts` `reorder()`, `src/components/admin/resource-list.tsx:95`.
- **Expected:** 403 when any id is live and the actor lacks `content.publish`. **Actual:** 200.
- **Fix:** `assertCan(actor,"content.publish")` when `found.some(isLiveRow)`, or require publish on order routes.
- **Source:** A4 P2-1; A5 (info).

#### P2-04 Editor can delete or rename blog categories and tags used by live posts
- **Description:** DELETE/PATCH need only `content.write`. Deleting nulls `category_id` on live posts, and renaming a slug changes public pages. The permission map says editors "cannot publish, delete".
- **Repro:** as editor, `DELETE /api/v1/admin/blog-categories/<id>/` → 200; `DELETE /api/v1/admin/blog-tags/<id>/` → 200.
- **Files:** `src/app/api/v1/admin/blog-categories/[id]/route.ts`, `src/app/api/v1/admin/blog-tags/[id]/route.ts`.
- **Expected:** `content.delete` for DELETE; publish permission for edits to live taxonomy. **Actual:** `content.write`.
- **Fix:** as expected; gate updates when live posts use the term.
- **Source:** A4 P2-2.

#### P2-05 `kind:"page"` CMS pages can never render
- **Description:** No catch-all public route exists. The API/UI accept any matching path, which then 404s publicly.
- **Repro:** as CM, `POST pages {kind:"page",path:"/qa-audit-a4-page/",status:"published"}` → 201; `GET /qa-audit-a4-page/` → 404.
- **Files:** `src/app/(site)/` routes, pages module schema.
- **Expected:** published page renders, or creation is refused. **Actual:** silent 404.
- **Fix:** restrict new `kind=page` paths to known static routes, or add a `[...path]` route using `getPageByPath`.
- **Source:** A4 P2-3.

#### P2-06 Root-level footer navigation items are never shown
- **Description:** The footer renders only root items that have children (as columns). The admin accepts childless root items without a warning.
- **Repro:** as CM, `POST navigation {"menu":"footer","label":"qa-audit-a4 Link","href":"/contact-us/"}` → 201; never on `/about-us/`.
- **Files:** `src/components/Footer.tsx:8`, navigation admin.
- **Expected:** shown, or a warning in the admin. **Actual:** silently hidden.
- **Fix:** validate or warn in the admin, or render childless root links.
- **Source:** A4 P2-4.

#### P2-07 Navigation changes stale on first reload
- **Description:** Navigation invalidates the tag only, and `revalidateTag(t,"max")` is stale-while-revalidate in Next 16. Settings revalidates only `/`, so other pages probably show stale settings once (UNVERIFIED, U23).
- **Repro:** delete a footer child → the first GET of `/about-us/` ~4 s later still shows it; later GETs do not.
- **Files:** `src/server/modules/navigation/service.ts:55`, `src/server/cache.ts`, `src/server/modules/settings/service.ts:51`.
- **Expected:** removed immediately. **Actual:** one stale response per page/ISR entry (risky for legal or safety removals).
- **Fix:** `updateTag` / `revalidateTag(tag,{expire:0})` for admin mutations, or `revalidatePath("/","layout")`.
- **Source:** A4 P2-5.

#### P2-08 Unauthenticated CPU DoS via bcryptjs on login
- **Description:** Every login attempt runs a full pure-JS bcrypt compare (~250 ms idle, 927 ms measured) on the single event loop. The limit key is per email+IP, so new emails (or spoofed IPs) get fresh allowances.
- **Repro:** send a few login requests per second with random emails → server saturation (code analysis + measured compare cost).
- **Files:** `src/server/auth/password.ts`, `login()`.
- **Expected:** bounded hashing work per IP. **Actual:** unbounded.
- **Fix:** per-IP limit across emails (e.g. 20/15 min); native `bcrypt`/`argon2`; global hashing concurrency cap.
- **Source:** A5 F3.

#### P2-09 Targeted admin lockout
- **Description:** 10 wrong passwords from any IP lock an account for 15 minutes, even against the correct password. Repeatable indefinitely, and nobody is notified.
- **Repro:** 10 bad logins for a known admin email → the correct password returns 401 for 15 min.
- **Files:** `login()` (`LOCKOUT = {failures:10, minutes:15}`).
- **Expected:** the owner is not lockable by third parties. **Actual:** lockable.
- **Fix:** progressive per-IP delays, or a lock bypass for known devices; notify admins on lock.
- **Source:** A5 F4.

#### P2-10 CSP allows `script-src 'unsafe-inline'` in production
- **Description:** `'unsafe-eval'` is dev-only, but `'unsafe-inline'` is unconditional, so the CSP is no XSS backstop.
- **Repro:** `curl -sD- http://localhost:3100/api/v1/public/settings/` → `script-src 'self' 'unsafe-inline' …`.
- **Files:** `next.config.ts`.
- **Expected:** nonce- or hash-based CSP. **Actual:** `unsafe-inline`.
- **Fix:** nonce CSP via `src/proxy.ts` (or hashes for JSON-LD); add `upgrade-insecure-requests`; keep HSTS `preload` only once all subdomains are HTTPS.
- **Source:** A5 F5.

#### P2-11 Newsletter subscribe without confirmation
- **Description:** The upsert sets `status='subscribed', unsubscribed_at=null, consent_at=now()` for any email, including people who unsubscribed. No verification email.
- **Repro:** POST the subscribe endpoint with any third-party address, or one that previously unsubscribed → subscribed.
- **Files:** `src/server/modules/newsletter/service.ts` `subscribe()`.
- **Expected:** double opt-in. **Actual:** consent recorded without being given (GDPR/CAN-SPAM exposure).
- **Fix:** pending status + confirmation token; never flip unsubscribed → subscribed without confirmation.
- **Source:** A5 F6.

#### P2-12 Unhandled DB errors log SQL parameters
- **Description:** `toResponse()` / `unhandled_api_error` logs `err.message` + stack. Drizzle query errors include "Failed query … params: …", which can contain bcrypt hashes or lead PII. Production logs `error` level.
- **Repro:** trigger a failing insert (e.g. a DB hiccup in `createUser`) → the log line contains params (code analysis).
- **Files:** `src/server/http.ts:61` (`toResponse`).
- **Expected:** no sensitive values in logs. **Actual:** possible.
- **Fix:** log `err.cause?.code` and constraint name only, or redact params.
- **Source:** A3 P3-1 (P3); A5 F7 (P2).

#### P2-13 motion ships to every public page
- **Description:** `SiteChrome` wraps everything in `<MotionRoot>`, adding ~51 KB gzip of motion code to every page, including contact, legal and blog posts (stale build).
- **Repro:** inspect chunks referenced by prerendered `/contact-us/` HTML for motion symbols.
- **Files:** `src/components/SiteChrome.tsx`, `src/components/motion.tsx`.
- **Expected:** motion only where used. **Actual:** global.
- **Fix:** drop the global `MotionConfig`; use `useReducedMotion()` locally; CSS/IntersectionObserver for Stagger/CountUp; `LazyMotion` + `m`. Re-measure with a fresh build.
- **Source:** A6 P2-1.

#### P2-14 Form input boundaries and placeholders below WCAG AA
- **Description:** Input border `border-line-strong` on `bg-night/60` is 1.61:1 (needs 3:1). The placeholder `text-muted/80` is 4.25–4.44:1 (needs 4.5:1).
- **Repro:** `getComputedStyle` on `/contact-us/ #message` and `::placeholder`, background rgb(10,13,23).
- **Files:** `src/components/form-kit.tsx` (`fieldCls`), NewsletterForm.
- **Expected:** ≥3:1 / ≥4.5:1. **Actual:** below.
- **Fix:** border ≥ white/35; placeholder `text-muted` at full opacity (5.96–6.41:1).
- **Source:** A6 P2-2.

#### P2-15 h1 accessible names concatenate words
- **Description:** Line spans have no whitespace between them, giving "Your Story Deservesthe World's Attention." and "Get featured in thepublications youraudience trusts.".
- **Repro:** accessibility tree / `textContent` of the h1 on `/` and `/get-featured/`.
- **Files:** `src/app/(site)/page.tsx:114-120`, `src/app/(site)/get-featured/page.tsx:40-43`.
- **Expected:** spaced words. **Actual:** joined.
- **Fix:** add `{" "}` between spans.
- **Source:** A6 P2-3.

#### P2-16 LCP images lack `fetchpriority`; too many preloads
- **Description:** `priority` (deprecated in Next 16) emits a preload but no `fetchpriority` on the `<img>`. `Filterable.tsx:138` preloads 3 case-study cards.
- **Repro:** inspect the LCP `<img>` on home, a service page and a blog post → no `fetchpriority`.
- **Files:** `src/components/ui.tsx:126-155`, `Filterable.tsx:138`.
- **Expected:** one high-priority LCP image per page. **Actual:** none marked high; 3 preloads on case studies.
- **Fix:** `preload` or `loading="eager" fetchPriority="high"` for the single LCP image.
- **Source:** A6 P2-4.

#### P2-17 No focus on first invalid field after server 422
- **Description:** Fields get `aria-invalid` and a polite summary, but focus stays put. Colour is the only highlight besides the message.
- **Repro:** submit contact with an invalid email that passes native validation → 422 → focus not moved (A2 live).
- **Files:** `src/components/form-kit.tsx` (`useLeadSubmit`), `ContactForm.tsx`, `FeaturedForm.tsx`.
- **Expected:** focus on the first invalid control. **Actual:** none.
- **Fix:** focus it after `setErrors`.
- **Source:** A2 P3-4; A6 P2-6.

#### P2-18 Marquee has no keyboard or touch pause
- **Description:** The infinite 70 s marquee pauses only on hover (WCAG 2.2.2). It is stopped under reduced motion and is `aria-hidden`.
- **Repro:** on home, try to pause the publication marquee by keyboard or touch → not possible.
- **Files:** `src/components/blocks.tsx:106-120`.
- **Expected:** a pause control. **Actual:** hover only.
- **Fix:** pause/play button, or pause on `:focus-within` and stop after one cycle.
- **Source:** A6 P2-7.

#### P2-19 Enter in the publication search submits the Get Featured form
- **Description:** Enter in `#pub-search` triggers implicit form submission. If fields are filled, the application is sent mid-selection.
- **Repro:** `/get-featured/` → type "time" in "Search 70 publications" → Enter → validation fires / submits.
- **Files:** `src/components/FeaturedForm.tsx`.
- **Expected:** no submit. **Actual:** submit.
- **Fix:** `onKeyDown` preventDefault on Enter, or move search outside the `<form>`.
- **Source:** A2 P2-1.

#### P2-20 Broken error associations on the Get Featured form
- **Description:** `errProps("email", errors)` produces `aria-describedby="email-error"`, but the error element id is `f-email-error`. The same applies to phone, company and budget.
- **Repro:** trigger a 422 on `/get-featured/` and inspect the DOM.
- **Files:** `src/components/FeaturedForm.tsx`, `src/components/form-kit.tsx` (`errProps`, `Field`).
- **Expected:** describedby resolves. **Actual:** dangling id.
- **Fix:** pass the element id to `errProps` or add an `errKey` parameter.
- **Source:** A2 P2-2.

#### P2-21 Wrong client role for Jinathnichaa Soontornvinate
- **Description:** `case_studies.client_role` = "Co-Founders | Oasis Energy Drink | Beverage Entrepreneurs", but she is a "Top 100 Interior Designer". It shows on about, home and testimonials cards. The original had the same copy-paste error, but never surfaced it on cards.
- **Repro:** view the home/about testimonial card for Jinathnichaa.
- **Files:** DB `case_studies.client_role`.
- **Expected:** correct role. **Actual:** wrong company.
- **Fix:** correct it (e.g. "Founder · Wolfe Interior Design"; confirm with the owner).
- **Source:** A1 P2-6.

#### P2-22 Blog author bios and "Resources for you" dropped
- **Description:** All 48 original posts have a "Written by…" bio. None of the new ones do. "Resources for you" is also gone.
- **Repro:** `grep -l "Written by" all/blog__*.html | wc -l` → 48; on the new pages → 0.
- **Files:** blog post page `src/app/(site)/blog/[slug]/page.tsx`, author data.
- **Expected:** bios rendered. **Actual:** missing.
- **Fix:** import bios per author and render under the article.
- **Source:** A1 P2-7.

#### P2-23 About page lost proof points and offices block
- **Description:** The "95% Satisfaction" and "4.8 Client Rating" counters are gone, as is "Borders Are Not Barriers…" with 3 office addresses.
- **Repro:** `data-count` 95 / 4.8 in snapshot `about-us.html` vs the new about page.
- **Files:** about page, DB `pages` sections.
- **Expected:** restored or signed off. **Actual:** removed.
- **Fix:** restore, or get owner sign-off.
- **Source:** A1 P2-8.

#### P2-24 Services index section missing / empty heading
- **Description:** "PR & Marketing Services That Deliver Measurable Growth" (with 7500+ intro and counters) is in the DB but not rendered. An empty `<h2>` appears in its place.
- **Repro:** `grep -c "count press releases" newpages/services.html` → 0; inspect the empty `<h2 class="font-display …">`.
- **Files:** `src/app/(site)/services/page.tsx`, section renderer.
- **Expected:** section rendered. **Actual:** empty heading.
- **Fix:** render heading + intro, or remove the empty h2.
- **Source:** A1 P2-9.

#### P2-25 New unsourced business promises
- **Description:** "We reply within one business day", budget bands (Under $5k … $50k+) and "No endless discovery calls" are not on the original.
- **Repro:** `grepsnap.py`: "one business day" found in 0 snapshot pages.
- **Files:** contact, get-featured, home FAQ aside; `ContactForm.tsx`, `FeaturedForm.tsx` option lists.
- **Expected:** owner-approved copy. **Actual:** unapproved promises.
- **Fix:** owner approval or removal.
- **Source:** A1 P2-10.

#### P2-26 Page-specific CTA copy replaced by a global CTA
- **Description:** Per-page CTA headings and FAQ intros are not stored or rendered (e.g. "Your Forbes Feature Is Waiting. Let's Lock It In"). Missing fragments: 169 for magazines, 193 for locations, 333 for industries, 48 for services. Magazine pages also lack the "Explore Magazines" list and case-study block.
- **Repro:** DB fragment coverage scripts `dbcov2_*.json`.
- **Files:** final CTA component, page renderers, DB `sections`.
- **Expected:** per-page copy. **Actual:** generic.
- **Fix:** store per-page CTA title/subtitle in `sections` and render them.
- **Source:** A1 P2-08.

**P2 count: 26.**

### P3 (39)

#### P3-01 Password reset URL logged in non-production
- **Description:** `mail_dev_not_sent` logs `resetUrl` (a live token) whenever `NODE_ENV` ≠ production and SMTP is unset. A staging box with `NODE_ENV=development` would leak tokens.
- **Repro:** request a reset without `SMTP_URL` in dev → the log contains `resetUrl`.
- **Files:** `src/server/mail.ts:47`.
- **Expected:** no tokens in logs unless explicitly enabled. **Actual:** logged.
- **Fix:** gate on `MAIL_DEV_LOG=1`.
- **Source:** A3 P3-2. (A5 found no reset URL in the current dev log file.)

#### P3-02 Missing item GET for navigation, blog-categories, blog-tags
- **Description:** `[id]` routes offer only PATCH/DELETE.
- **Repro:** `GET /api/v1/admin/navigation/{uuid}/` → 405.
- **Files:** corresponding `src/app/api/v1/admin/*/[id]/route.ts`.
- **Expected:** 200. **Actual:** 405.
- **Fix:** add GET handlers.
- **Source:** A3 P3-3.

#### P3-03 Inconsistent query validation on public lists
- **Description:** On public lists, an unknown sort is ignored (200), while an unknown param returns 422; admin returns 422 for both.
- **Repro:** `GET /api/v1/public/services/?sort=zzz` → 200; unknown param on `/public/blog/` → 422.
- **Files:** public list handlers.
- **Expected:** one behaviour. **Actual:** mixed.
- **Fix:** pick one.
- **Source:** A3 P3-4.

#### P3-04 Non-JSON responses under `/api`
- **Description:** Unknown `/api/*` paths return the HTML 404 page; 405s have an empty body.
- **Repro:** `GET /api/v1/nope/`.
- **Files:** `src/app/api/`.
- **Expected:** JSON envelope. **Actual:** HTML / empty.
- **Fix:** `src/app/api/[...404]/route.ts` returning JSON; JSON 405s.
- **Source:** A3 P3-5.

#### P3-05 Trailing-slash 308 on API paths
- **Description:** `trailingSlash: true` makes `POST /api/v1/auth/login` (no slash) return 308. Some clients and webhooks will not re-POST.
- **Repro:** POST without the trailing slash → 308.
- **Files:** `next.config.ts`.
- **Expected:** documented or excluded. **Actual:** 308.
- **Fix:** document it, or exclude `/api` from the redirect.
- **Source:** A3 P3-6.

#### P3-06 Analytics beacon pollution
- **Description:** Any `/…` path up to 300 chars is stored. Each spoofed IP adds a `rate_limits` row (swept after 1 day). Dashboard top paths can be filled with junk (escaped, so not XSS).
- **Repro:** POST pageview with arbitrary paths and rotating XFF.
- **Files:** analytics module `recordPageview`.
- **Expected:** known routes only. **Actual:** any path.
- **Fix:** validate against known routes or cap distinct paths.
- **Source:** A3 P3-7; A5 F13.

#### P3-07 Audit log stores raw IP
- **Description:** `audit_logs.ip` is raw, while leads store a salted hash. Acceptable for security audit, but it needs privacy-policy and retention coverage.
- **Repro:** `SELECT ip FROM audit_logs LIMIT 1`.
- **Files:** audit module, privacy policy.
- **Expected:** documented retention. **Actual:** undocumented.
- **Fix:** document it and set retention.
- **Source:** A3 P3-8.

#### P3-08 Raw Zod messages for missing required fields
- **Description:** `POST {}` returns "Invalid input: expected string, received undefined" for slug/title/name; other validators say "Required.".
- **Repro:** as editor, `POST /api/v1/admin/services/ {}`.
- **Files:** base text/slug schemas.
- **Expected:** "Required.". **Actual:** raw message.
- **Fix:** `{ error: "Required." }` on base schemas.
- **Source:** A4 P3-1.

#### P3-09 Dashboard date fields not ISO
- **Description:** `recentContent.updatedAt` / `recentActivity.createdAt` come back as "2026-12-05 20:13:33.137+05". `iso()` only converts Date objects. Safari's `new Date()` rejects this format.
- **Repro:** `GET /api/v1/admin/dashboard/` as CM.
- **Files:** `src/server/modules/dashboard/service.ts`.
- **Expected:** ISO 8601. **Actual:** Postgres text.
- **Fix:** `to_char(... at time zone 'utc', …)` or `new Date(x).toISOString()`.
- **Source:** A4 P3-2.

#### P3-10 Dashboard page-view windows differ
- **Description:** `total`/`topPaths` use rolling `now()-30 days`; `perDay` uses 30 UTC calendar days. They can disagree near day boundaries (they matched in the run: 66 = 66).
- **Repro:** compare `total` vs the sum of `perDay` near midnight UTC.
- **Files:** `src/server/modules/dashboard/service.ts`.
- **Expected:** same window. **Actual:** different.
- **Fix:** use one window definition.
- **Source:** A4 P3-3.

#### P3-11 Scheduled content can appear up to 1 h late
- **Description:** Content goes live only when the `unstable_cache` entry expires (`revalidate: 3600`). No job invalidates at `publishedAt`, though the dashboard counts it as live immediately. Not tested live (U24).
- **Repro:** schedule an item a few minutes ahead, then check the public page after `publishedAt`.
- **Files:** `src/lib/content.ts`.
- **Expected:** live at `publishedAt`. **Actual:** up to 1 h late.
- **Fix:** a scheduled invalidation job, or a shorter TTL keyed to the next scheduled item.
- **Source:** A4 P3-4.

#### P3-12 Published industry page missing from the `/industries/` listing
- **Description:** The detail page is 200 on the first request, but the listing did not show it on two reads a minute apart. Cause not investigated.
- **Repro:** publish `kind:"industry"` at `/industries/qa-audit-a4-ind/` → check `/industries/`.
- **Files:** industries listing source; pages module revalidation (`[path, "/industries/"]`).
- **Expected:** listed. **Actual:** not listed.
- **Fix:** investigate the listing source and invalidation.
- **Source:** A4 P3-5.

#### P3-13 Featured-lead admin item actions untested
- **Description:** This is a coverage gap, recorded as an issue so it is retested. Status, assign, notes and delete on featured leads were not exercised (public submit 429).
- **Repro:** n/a (coverage gap).
- **Files:** `src/app/api/v1/admin/leads/[type]/…`.
- **Expected:** verified. **Actual:** UNVERIFIED.
- **Fix:** run the lifecycle against a featured lead.
- **Source:** A4.

#### P3-14 Overlapping case-study categories
- **Description:** "Lifestyle" vs "Lifestyle & Entertainment"; "Business" vs "Business & Investors".
- **Repro:** `/case-studies/` category chips.
- **Files:** DB case-study categories.
- **Expected:** a clean taxonomy. **Actual:** duplicates.
- **Fix:** merge the categories.
- **Source:** A2.

#### P3-15 Sessions renew forever; 7-day idle TTL
- **Description:** `validateSessionToken` extends by 7 days when <24 h remain. There is no absolute cap.
- **Repro:** keep a session active; `expiresAt` keeps moving (code).
- **Files:** `src/server/auth/session.ts`.
- **Expected:** an absolute lifetime and a shorter admin idle TTL. **Actual:** unbounded.
- **Fix:** refuse sessions older than N days (e.g. 30) based on `created_at`; 8–12 h idle TTL.
- **Source:** A5 F8.

#### P3-16 DB integrity rules only in app code
- **Description:** 0 CHECK constraints and 0 triggers. On a throwaway DB, all of these were accepted:
  - non-array `sections`
  - `scheduled` without a date
  - negative `size_bytes`
  - navigation cycles
  - orphan polymorphic FAQs
  - `/Q/` and `/q/` as separate paths
  - raw-SQL updates that leave `updated_at` stale
  
  Soft-deleted documents leave FAQs, lead notes and nav items behind. FAQs remain reachable by UUID.
- **Repro:** the inserts listed in A5 F9 against `drizzle/0000_init.sql`.
- **Files:** `src/db/schema.ts`, `drizzle/`.
- **Expected:** DB-level constraints. **Actual:** none.
- **Fix:** CHECK constraints, a `BEFORE UPDATE` trigger for `updated_at`, `lower(path)` unique, and child cleanup or a liveness filter for FAQs.
- **Source:** A5 F9.

#### P3-17 Unindexed FK columns
- **Description:** No index on `testimonials.case_study_id`, `blog_post_tags.tag_id`, `case_study_publications.publication_id`, `assigned_to`, `lead_notes.author_id`, `media_assets.uploaded_by`, or `created_by`/`updated_by`.
- **Repro:** query `pg_indexes`.
- **Files:** `src/db/schema.ts`.
- **Expected:** indexed. **Actual:** full scans (negligible at the current size).
- **Fix:** add the indexes.
- **Source:** A5 F10.

#### P3-18 Sanitizer allows `id` on every tag; no render-time sanitize
- **Description:** `"*": ["id"]` permits DOM clobbering and anchor hijack (e.g. `id="__next"`). HTML is sanitized on write only, and seed or direct-SQL content is trusted.
- **Repro:** save blog HTML with `<p id="__next">` → stored and rendered.
- **Files:** `src/server/sanitize.ts`, `blog/[slug]/page.tsx:130`, `LegalPage.tsx:26`.
- **Expected:** ids dropped or prefixed; sanitize at render. **Actual:** neither.
- **Fix:** drop or prefix `id` (`user-content-`) and sanitize at render.
- **Source:** A5 F12.

#### P3-19 Business data hard-coded in the frontend
- **Description:** `site.ts` stats, offices, team, socials and `nav` are dead duplicates. The root meta description uses `site.description`, not the CMS value. `HERO_TITLE`, `HOME_SERVICES` ("Seven ways", 7 of 13), contact `steps`, and budget/timeline option lists cannot be managed in the CMS.
- **Repro:** change the brand description in the CMS → root meta description unchanged.
- **Files:** `src/lib/site.ts`, `src/app/layout.tsx:13`, `src/app/(site)/page.tsx:20,25`, `src/app/(site)/contact-us/page.tsx:15`, `ContactForm.tsx`, `FeaturedForm.tsx`.
- **Expected:** CMS-driven. **Actual:** hard-coded.
- **Fix:** read from settings; delete dead data.
- **Source:** A5 F14; A2 P3-8.

#### P3-20 Upload metadata and irreversible media soft delete
- **Description:** EXIF/GPS is not stripped. `deleteMedia` sets `deleted_at`, then deletes the file, so restore is impossible and referencing content breaks.
- **Repro:** upload a JPEG with GPS EXIF → served bytes unchanged; delete → file gone.
- **Files:** media module, storage.
- **Expected:** stripped metadata; a restorable soft delete. **Actual:** neither.
- **Fix:** re-encode via sharp; delay file removal.
- **Source:** A5 F16.

#### P3-21 Dev-only npm advisories
- **Description:** 7 advisories (2 critical tinypool via vitest, esbuild moderate), all dev-only. Production audit = 0.
- **Repro:** `npm audit`.
- **Files:** `package.json`.
- **Expected:** 0. **Actual:** 7 dev.
- **Fix:** upgrade vitest.
- **Source:** A5 F17.

#### P3-22 500s on extreme `page` and NUL-byte slugs
- **Description:** `page=1e309` passes as Infinity into the offset; a NUL byte reaches Postgres. Both write error logs.
- **Repro:** `GET /api/v1/public/blog/?page=1e309` → 500; `GET /blog/a%00b/` → 500.
- **Files:** `pagination()`, slug handling.
- **Expected:** 422/404. **Actual:** 500.
- **Fix:** bounded integer for `page`; validate slugs with `SLUG_RE` before querying.
- **Source:** A5.

#### P3-23 CSRF check trusts `X-Forwarded-Host`
- **Description:** `assertSameOrigin` adds `https://${X-Forwarded-Host}` to allowed origins. Not exploitable from browsers today, but it becomes a no-op if a proxy forwards client input.
- **Repro:** login with `Origin: https://evil.example` + `X-Forwarded-Host: evil.example` → passes CSRF (reaches auth, 401).
- **Files:** `src/server/http.ts` `assertSameOrigin`.
- **Expected:** trust `APP_URL` only. **Actual:** trusts the header.
- **Fix:** remove the header trust.
- **Source:** A5 (hardening note).
- **Remediation:** fixed in code, pending retest.

#### P3-24 Viewer role can read private notification settings
- **Description:** `settings.read` returns the `notifications` row with internal lead-notification emails.
- **Repro:** as viewer, `GET /api/v1/admin/settings/` → includes `notifications`.
- **Files:** settings module.
- **Expected:** `PRIVATE_ONLY` keys hidden without `settings.write`. **Actual:** visible.
- **Fix:** filter by permission.
- **Source:** A5 (info).

#### P3-25 Public POSTs skip the Origin check
- **Description:** Leads, newsletter, pageview and `/api/contact` accept cross-origin `text/plain` JSON, so any site can submit leads via visitors' browsers. A5 judged this acceptable for public forms.
- **Repro:** cross-origin POST from another origin → accepted.
- **Files:** public routes.
- **Expected:** consider an Origin check. **Actual:** none.
- **Fix:** optional Origin check.
- **Source:** A5.

#### P3-26 Heading level skip on case-study pages
- **Description:** `Story` renders `<h3>` items directly under the h1 when the section has no heading (H1 → H3 on Felicia Pham).
- **Repro:** heading outline on a case-study page.
- **Files:** `src/components/Sections.tsx:166-185`.
- **Expected:** no skip. **Actual:** H1 → H3.
- **Fix:** h2 when `s.heading` is absent, or a visually hidden h2.
- **Source:** A6 P3-1.

#### P3-27 Timeline ignores reduced motion
- **Description:** The comment says static, but `useScroll` + `useSpring` still drive `scaleX/scaleY`. Code only (U6, U7).
- **Repro:** emulate `prefers-reduced-motion: reduce` and scroll the home timeline (not possible in the audit tools).
- **Files:** `src/components/home/Timeline.tsx`.
- **Expected:** static. **Actual (code):** animated.
- **Fix:** `useReducedMotion()` → render the full line without motion values.
- **Source:** A2 P3-11; A6 P3-2.

#### P3-28 Header CTA not hidden on mobile
- **Description:** `Button` always adds `inline-flex`, and `cx` doesn't merge conflicts, so `hidden sm:inline-flex` fails. At 320 px the label wraps inside the `h-10` button.
- **Repro:** home at 375/320 px → header shows "Get Featured" + menu.
- **Files:** `src/components/ui.tsx:30-53`.
- **Expected:** hidden below `sm`. **Actual:** shown.
- **Fix:** tailwind-merge, or a wrapper `hidden sm:block`.
- **Source:** A6 P3-3.

#### P3-29 Admin auth pages: no `<main>`, autofocus lost, disabled submit
- **Description:** No `<main>` landmark; `activeElement` is BODY after load; the submit is disabled until both fields are filled, which breaks some password-manager autofills.
- **Repro:** load `/admin/login/`.
- **Files:** `src/app/admin/(auth)/layout.tsx`, `src/components/admin/auth-forms.tsx`.
- **Expected:** landmark, focus, enabled submit. **Actual:** none of these.
- **Fix:** wrap in `<main>`; keep the button enabled and validate on submit.
- **Source:** A6 P3-4.

#### P3-30 Latent low-contrast light-theme tokens
- **Description:** `.on-light .eyebrow` `#8a6d35` on ivory is 4.20:1, and `text-muted` on ivory is 2.67:1. `tone="ivory"` is not used publicly yet.
- **Repro:** compute contrast of the tokens.
- **Files:** `globals.css`, tokens.
- **Expected:** ≥4.5:1 for small text. **Actual:** below if used.
- **Fix:** adjust before using the ivory tone.
- **Source:** A6 P3-6.

#### P3-31 Title template missing on some pages
- **Description:** `/services/digital-pr/` title lacks "| Pressiqa" (probably an absolute CMS SEO title).
- **Repro:** check `<title>` on that page.
- **Files:** CMS SEO title / metadata.
- **Expected:** consistent suffix. **Actual:** missing.
- **Fix:** apply the template or review CMS titles.
- **Source:** A6 P3-7.

#### P3-32 Font preload warnings
- **Description:** The console warns that 3 preloaded woff2 files went unused within a few seconds.
- **Repro:** load any page, then read the console.
- **Files:** `src/app/layout.tsx` (`next/font` subsets).
- **Expected:** no warnings. **Actual:** 3 warnings.
- **Fix:** review subsets and preload flags.
- **Source:** A2 P3-9.

#### P3-33 Filter result count not announced; tags capped at 10
- **Description:** No `aria-live` count when category chips exist. `slice(0,10)` hides further categories from filtering.
- **Repro:** filter on `/case-studies/` with a screen reader / inspect the DOM.
- **Files:** `Filterable.tsx`.
- **Expected:** announced count; all categories filterable. **Actual:** neither.
- **Fix:** add a live region; lift the cap or add "more".
- **Source:** A2 P3-6.

#### P3-34 Dropdown stays open on Escape while hovered
- **Description:** CSS `group-hover` overrides the closed state.
- **Repro:** hover "Services", press Escape → stays visible.
- **Files:** `src/components/Header.tsx`.
- **Expected:** closes. **Actual:** stays open.
- **Fix:** state-driven visibility that wins over hover after Escape.
- **Source:** A2 P3-2.

#### P3-35 Minor form and CTA polish
- **Description:**
  - The 429 message says "wait a minute", but the window is 10 min and `retryAfter` is ignored.
  - The Get Featured 10-publication cap is silent, and a selected chip is hidden after the search is cleared.
  - The default PageHero "Explore Our Work" self-links on `/case-studies/`.
- **Repro:**
  - Force a 429 on contact.
  - Select 11 publications.
  - Open `/case-studies/` and check the hero CTA.
- **Files:** `src/components/form-kit.tsx`, `FeaturedForm.tsx`, `blocks.tsx` (PageHero).
- **Expected:** accurate copy, visible cap, useful link. **Actual:** as described.
- **Fix:** use `retryAfter`; show cap feedback and the selected list; change the CTA per page.
- **Source:** A2 P3-3, P3-5, P3-7.

#### P3-36 Home page layout changes vs original
- **Description:** New hero/H1, 3 instead of 8 case studies, magazine-cover carousel removed, logos changed (BuzzFeed and Inc. dropped), new "How it works" copy.
- **Repro:** compare snapshot `home.html` with the new home.
- **Files:** `src/app/(site)/page.tsx`.
- **Expected:** owner-approved. **Actual:** not yet confirmed.
- **Fix:** owner decision.
- **Source:** A1 P3-12.

#### P3-37 Contact page changes
- **Description:** The 65-city "network" list was removed (it had dead links on the original), and the H1 gained "a".
- **Repro:** compare snapshot and new `/contact-us/`.
- **Files:** contact page.
- **Expected:** owner-approved. **Actual:** changed.
- **Fix:** owner decision.
- **Source:** A1 P3-13.

#### P3-38 Header and footer copy changes
- **Description:** The header dropped Seattle, the footer magazines column changed, and "leading international PR agency" became "an international PR agency".
- **Repro:** compare header/footer link dumps.
- **Files:** navigation data, footer copy.
- **Expected:** owner-approved. **Actual:** changed.
- **Fix:** owner decision.
- **Source:** A1 P3-14.

#### P3-39 Original Turnstile replaced; lead email delivery unverified
- **Description:** The original forms used Cloudflare Turnstile; the new ones use a honeypot + rate limit (whose IP identity is P1-11). SMTP is not configured locally, so lead emails are not sent and leads are DB-only. Delivery is UNVERIFIED (U4).
- **Repro:** check `.env.local` for `SMTP_URL` → empty.
- **Files:** `.env.local`, `src/server/mail.ts`.
- **Expected:** verified delivery and adequate spam protection. **Actual:** unverified.
- **Fix:** configure SMTP in staging, send a test lead, and decide on a CAPTCHA.
- **Source:** A1 UNVERIFIED-15.

**P3 count: 39.**

---

## Remediation status (in progress)

After the audit, the lead engineer fixed the items below. Each is **fixed in code, pending retest**. None is closed until a retest passes, and the audit statuses above stay as found.

| Item | Change made | Related issue(s) | State |
|---|---|---|---|
| Forgot-password timing | All account-dependent work moved after the response | P1-12 | Fixed in code, pending retest |
| `X-Forwarded-For` trust | `TRUSTED_PROXY_HOPS=0` now ignores forwarding headers; docker-compose publishes on `127.0.0.1` only | P1-11 (partly: the shared `noip` bucket and per-email lead limits are not listed as fixed) | Fixed in code, pending retest |
| CSRF `X-Forwarded-Host` | CSRF no longer trusts `X-Forwarded-Host` | P3-23 | Fixed in code, pending retest |
| Chunked body bypass | Request body size enforced while streaming | P2-01 | Fixed in code, pending retest |
| Upload size pre-check | Uploads require Content-Length | P2-01 (multipart part) | Fixed in code, pending retest |
| False "Featured in Entrepreneur" | 11 false links removed; seed matching rule fixed; dev DB updated | P1-03 | Fixed in code, pending retest |
| Cloudflare-obscured emails | Decoded to real `mailto:` links on privacy, terms and contact (seed + dev DB) | P1-02 | Fixed in code, pending retest |

**Everything else: fix in progress.** That covers every other P1, P2 and P3 issue above, including P1-01, P1-04 to P1-10, the remaining parts of P1-11, all other P2s and all other P3s. None of them is claimed fixed.

Retest plan for the fixed items:
- Repeat the A5 F2 timing comparison on an idle server.
- Repeat the A5 F1 rotating-XFF login loop with hops=0 and confirm the compose port binding.
- Repeat the A5 `X-Forwarded-Host` CSRF probe.
- Repeat the A3 chunked 2 MB POST (expect 413) and a multipart upload without Content-Length (expect rejection).
- Rerun `pubchk.py` with the strict regex (expect only 4 Entrepreneur links), and check the home, about and get-featured cards.
- `grep -c cdn-cgi` on `/privacy-policy/`, `/terms-of-service/` and `/contact-us/` (expect 0).
- Confirm the seed changes on a fresh migrate + seed.
