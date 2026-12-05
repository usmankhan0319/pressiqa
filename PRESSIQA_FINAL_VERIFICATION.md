# Pressiqa — Final verification

Date: 2026-12-05 · Scope: the local development project only (`localhost:3100`, local PostgreSQL `pressiqa`).
The live pressiqa.com site and any production database were **not** modified. No forms were submitted on the live site.

Companion documents: [PRESSIQA_AUDIT_REPORT.md](PRESSIQA_AUDIT_REPORT.md) (the independent audit, 77 issues) ·
[CMS_PLATFORM_SPEC.md](CMS_PLATFORM_SPEC.md) · [CMS_API_CONTRACT.md](CMS_API_CONTRACT.md) · [ADMIN_GUIDE.md](ADMIN_GUIDE.md).

Status labels: PASS, PARTIAL, FAIL, MISSING, UNVERIFIED, BLOCKED.

---

## 1. Verdict

**Not production-ready yet.** The code builds, type-checks, lints and passes 130/130 tests, and every audit P1 is fixed
in code. But the items in §6 (media still on WordPress, email untested, the admin UI never exercised while logged in, nothing
committed to git) must be closed before a launch.

## 2. Tests executed (all run by the lead engineer at the end, on the final code)

| Check | Command / method | Result |
|---|---|---|
| Type check | `npx tsc --noEmit -p .` | **PASS** — 0 errors |
| Lint | `npx eslint .` | **PASS** — 0 errors, 0 warnings (3 errors found and fixed during verification) |
| Test suite | `npm test` (vitest, real handlers against `pressiqa_test`) | **PASS** — 13 files, **130/130** tests |
| Production build | `npm run build` | **PASS** — 422 pages generated, standalone output; 1 tracing warning found and fixed (it was copying the whole project, incl. src/tests/docs, into the deploy bundle) |
| Fresh database | migrate → seed → seed-cms on a new empty DB (CMS backend agent) | **PASS** (per agent report; DB dropped afterwards) |
| Dev DB migration | `npm run db:migrate` + `seed-cms` on `pressiqa` | **PASS** — 0001 + 0002 applied, 138 pages kept, nothing deleted |
| HTTP status, 22 routes | curl against dev server | **PASS** — all public pages 200; `/blog/does-not-exist/`, `/blog/a%00b/`, `/no-such-page/` → 404 (two of these were 500 before); `/admin/` → 307 to login; unknown `/api/*` → JSON 404; `?page=1e309` → 200 (was 500) |
| Hero visible without JS | server HTML of `/` | **PASS** — h1 text present, no `opacity:0.001` anywhere (was hidden until hydration) |
| 404 chrome | browser, `/blog/does-not-exist/` | **PASS** — exactly 1 header, 1 main, 1 footer; `noindex` |
| Mobile 375 px | browser | **PASS** — no horizontal overflow; header CTA hidden below 640 px |
| Mobile drawer keyboard | browser, real Tab/Escape | **PASS** — focus stays inside drawer after 11 Tabs; Escape returns focus to the menu button |
| Contact form round trip | browser submit (test address) → DB | **PASS** — row saved, CRM `created` activity written by DB trigger, success panel focused (`role=status`) and fully on screen below the fixed header. Test row and activity deleted afterwards |
| Legal / contact emails | server HTML | **PASS** — 0 obscured `[email protected]` / `cdn-cgi` links; real `mailto:` links |
| False "Featured in Entrepreneur" | DB + home HTML | **PASS** — 11 false links removed (4 genuine remain); seed rule fixed and checked against all case studies (only those 11 change) |
| YouTube testimonials | browser `/client-testimonials/` | **PASS** — 42 cards; click loads a `youtube-nocookie.com` iframe and moves focus to it; CSP allows it |
| About stats / offices, per-page CTA copy, services empty heading | server HTML | **PASS** — "95%", "4.8", offices present; Boise FAQ aside copy present; 0 empty `<h2>` on `/services/` |
| Booking link | browser | **PASS** — "Talk to PR Expert" → Calendly, opens in a new tab with `noopener noreferrer` |
| Console on fresh load | browser `/` | **PASS** — no errors, no hydration warnings |

### 2.1 User-side sweep (second pass, after owner feedback)

| Check | Result |
|---|---|
| Crawl of all 311 sitemap URLs | **PASS** — all 200. 210 internal links checked: 1 broken (`/magazine/`, linked from 2 imported blog posts) → fixed with a permanent redirect to `/magazines/` |
| 16 page types × 3 widths (375 / 768 / 1280) in the browser | **PASS** — 48 checks: no horizontal overflow, no broken images, no empty links, exactly one h1 each |
| Desktop nav dropdown | **PASS** — opens (15 links); real Escape closes it and returns focus |
| FAQ accordion, case-study search + empty state | **PASS** |
| Get Featured: Enter in publication search; error ↔ field links | **PASS** |
| Owner-reported: publication strip Pause → Play didn't restart | **FIXED** — the button kept focus after a click and a "pause on focus" rule held it; verified with real clicks |
| Owner-reported: visible scrollbar under the video carousel | **FIXED** — hidden (still swipe/trackpad/keyboard scrollable) |
| Owner-reported: giant "Pressiqa" name at the bottom of the footer | **REMOVED** (default off; still a toggle in Header & Footer settings) |
| Owner-reported: publication strip font | **CHANGED** — condensed serif → Inter semibold, uppercase, wide tracking |
| Header button showed "Book a call" → contact form (CMS seed default had overridden it) | **FIXED** — back to "Get Featured" → `/get-featured/`; seed default and test updated |
| One optimizer timeout (504) for a `pressiqa.com/wp-content` image | **External** — goes away once media is imported (§6.1) |
| 190 pages' SEO titles lack "\| Pressiqa" | **Kept as on the original site** (titles are already ~60 chars); editable per page in the CMS |

## 3. Issues discovered and fixed

All 12 audit P1s are fixed in code. P2/P3 items were fixed where practical. Each fix below is covered by a test or one of the checks in §2.

**Security**
- Forgot-password timing enumeration → all account-dependent work runs after the response.
- X-Forwarded-For spoofing → `TRUSTED_PROXY_HOPS=0` ignores forwarding headers; docker publishes on 127.0.0.1 only; CSRF no longer trusts `X-Forwarded-Host`.
- Body-size bypass with chunked requests → limit enforced while streaming; uploads require Content-Length.
- Login: global per-IP limit before any bcrypt work; bounded 15-min lockout that an attacker can't renew forever.
- Sessions: 30-day absolute lifetime, cookie renewed with the DB row.
- Unsubscribe no longer happens on GET.
- PII removed from logs (DB error params, reset URLs).
- Sanitizer allows `id` only on headings (prefixed).
- Analytics only stores clean paths.
- Viewers can't read notification emails.
- EXIF/GPS stripped from uploaded images.
- Last super admin can't be removed (DB trigger, 409 message).

**Permissions**
- Editors can't reorder live content.
- Editors can't delete or rename in-use taxonomy terms.
- Media files used by published content can't be deleted (server-side 409 with usage list).

**Correctness**
- Admin changes appear on the very next request (`revalidateTag(tag, { expire: 0 })`).
- Scheduled content goes live within 60 s.
- 500s on hostile input fixed.
- Friendly "Required." validation messages.
- Dashboard dates are ISO and its numbers use one 30-day window.
- Public sort validated.
- Unknown API paths return JSON 404.

**Frontend and accessibility**
- 404 page no longer shows the header and footer twice.
- Hero visible without JS.
- Drawer focus trap.
- Video focus.
- Success panel scroll and focus.
- First invalid field focused.
- Error messages linked to their fields.
- Enter in the publication search no longer submits the form.
- Input contrast raised.
- h1 word spacing fixed.
- LCP image `fetchPriority="high"`.
- Marquee pause button.
- Timeline still under reduced motion.
- Heading levels fixed.
- Accurate 429 message.
- No empty headings.

**Content parity with the original site**
- Calendly booking link restored.
- Legal and contact emails decoded.
- False Entrepreneur claims removed.
- 42 YouTube testimonials.
- Blog author bios and "Resources for you".
- About stats and offices.
- Wrong client label (Jinathnichaa) corrected.
- Per-page CTA copy restored.

**New CMS platform** (spec requirements)
- Visual page builder (15 block types) with draft, preview, publish, schedule and revisions/restore.
- Theme Studio with live preview.
- Animation panel.
- Header/footer builder.
- Form builder (10 field types, spam protection, secure files, server CSV export).
- Media versions, thumbnails, usage and replace.
- Config, feature toggles and maintenance mode. Secrets are never CMS fields; only set/unset is shown.
- 7-role granular RBAC with an editable matrix.
- CRM activity timeline, assignment, source tracking and notification rules.
- React Bits animations (6 components) that follow reduced motion and the CMS animation setting.

## 4. Tests not executed / unverified

| Item | Status | Why |
|---|---|---|
| Every admin screen while logged in | **PARTIAL** | Owner-created local super admin. All 24 admin screens load with no 4xx/5xx; page builder add block → autosaved draft → live page unchanged → discard verified; Theme Studio shows the active heading font. One React duplicate-key error (Marketing Manager listed `forms.view` twice) fixed. Forms builder, CRM and roles editing not clicked through end to end. |
| Customization round trip in the UI (change → save → reload → public reflects → restore) | **UNVERIFIED in UI** | Covered at API level by tests (revisions publish/restore, cache invalidation); not clicked through. |
| Email delivery (password reset, lead notifications, rule emails) | **UNVERIFIED** | No `SMTP_URL` configured locally. |
| Scheduler in production | **UNVERIFIED** | In-process scheduler + cron endpoint tested in vitest; not observed in a deployed environment. |
| Safari video Range playback | **UNVERIFIED** | Range parser unit-checked; not tested in Safari. |
| Contrast ratios of new colours | **UNVERIFIED** | Calculated, not measured with a tool. |
| Aurora background / React Bits visuals on a real desktop GPU | **UNVERIFIED** | Code paths checked; only a mobile and partial desktop view were seen. |
| Lighthouse / performance numbers | **NOT EXECUTED** | The machine was heavily loaded for most of the session; numbers would be meaningless. |

## 5. External dependencies

PostgreSQL 14+; SMTP server (`SMTP_URL`, `MAIL_FROM`); secrets `IP_HASH_SALT`, `CRON_SECRET`; a reverse proxy
with `TRUSTED_PROXY_HOPS=1`; YouTube (nocookie embeds); Calendly; optional GA4 / Clarity IDs; `sharp` (bundled with Next) for EXIF stripping and thumbnails.

## 6. Remaining issues and risks (must be decided or done before launch)

1. **Images and videos are still hot-linked from `pressiqa.com/wp-content`.** They break at domain cutover.
   `scripts/import-media.mts` is ready (dry run: 926 files, 108.6 MB, every URL reachable). Running `--apply` needs the owner's go-ahead.
2. **Nothing is committed to git.** The repository still has only the initial commit.
3. **Owner sign-off on content:**
   - Is the Calendly link (`ushna-r/strategy-call`) still current?
   - Jinathnichaa's new role wording.
   - Unsourced claims: "within one business day" and the budget bands.
   - 41 YouTube videos have no names in the original either; their captions are hidden.
4. **Feature toggles** are stored and editable but not yet applied to navigation or routes.
5. **Builder blocks** render on custom pages and the home page only. Hand-built routes (About, etc.) still use their fixed layout, and no home blocks are seeded (`scripts/convert-home.mts` not written).
6. **Lead source tracking** is captured for form-builder submissions; the legacy Contact and Get Featured forms don't send it yet.
7. **Mobile drawer "Book a call"** still points to `/contact-us/` instead of the booking link.
8. **405 responses** have an empty body (low priority; touches ~60 route files).
9. **Webhooks:** DNS-rebinding window remains (DNS is checked before sending, redirects are not followed).
10. **CSP** still allows `'unsafe-inline'` (audit F5, P2).
11. **Newsletter** has no double opt-in (audit F6, P2).

## 7. Cleanup done

- Audit cookie jars deleted.
- Open sessions of the four audit test accounts revoked.
- All `qa-audit*` and `qa-final-verify` rows deleted.
- Temporary databases (`pressiqa_test_cms`, `pressiqa_test_forms`, `pressiqa_cms_check`, `pressiqa_audit_tmp`) dropped by the agents that created them.
- Pre-restore DB backup kept in the session scratchpad.
