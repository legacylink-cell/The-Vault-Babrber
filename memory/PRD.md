# The Vault Barber Co. — Landing Page + Shop Portal (PRD)

## Original problem statement
Cinematic, award-worthy site for a men's barber shop in Argyle and Lantana, Texas. Locals-first, must outrank and outclass every competing salon, cinematic with 3D/scroll motion, excellent SEO and Core Web Vitals, booking linked out to their existing booking pages, no CMS, no chatbot. Footer credits "Designed by Mo Studio" (https://mozeid.com/). No Emergent badge. Production domain: https://www.vault.mozeid.com

## Client facts (pulled from thevaultbarberco.com + Google)
- The Vault Barber Co. 4.9 stars, 403+ Google reviews
- Argyle: 600 US-377, Argyle, TX 76226 · (940) 407-2288
- Lantana/Bartonville: 2648 FM 407, Suite 120, Bartonville, TX 76226 · (682) 305-4874
- Hours: every day 8AM to 7PM · walk-ins welcome · complimentary drink
- Booking: Argyle `/appointmentbooking-5117-8083`, Lantana `/appointmentbooking-5117-8083-757011`
- Socials: Facebook, Instagram @thevaultbarbercoargyletx (Argyle) and @thevaultbarbercompanydfw (Lantana), TikTok
- Notable clients: Josh Jung, Kevin Pillar, Cody Allen, Brandon Workman, Marty B
- Pricing: Men's cut $45, beard trim $30 ($20 with a cut), hot towel shave, eyebrow trim $10, kid's cut $40, shampoo & style $45+, women's cut case by case

## Architecture
- Frontend: CRA + React Router (`/`, `/argyle`, `/lantana`, `/admin`, `/admin/leads`), Tailwind, framer-motion (interactive UI only), Lenis (dynamic import), recharts (lazy admin chunk only)
- Backend: FastAPI + MongoDB. JWT admin auth (bcrypt, single seeded admin, brute-force lockout), public lead capture, first-party analytics collector
- Content is static in `src/data/site.js` (no CMS by request)

## Performance model (hard-won, do not regress)
- Content must NEVER be hidden waiting on JS. Reveals are CSS-driven: elements carry `data-rv`, the hidden start state only applies once an inline script in `index.html` adds `.rv` to `<html>`, an inline IntersectionObserver adds `.rv-in`, and a 3.5s `.rv-fallback` timer force-shows everything
- Hero/location headlines animate via CSS `@keyframes` so they paint from the stylesheet
- A static pre-hydration shell inside `#root` paints the header and hero (verified renderable with the JS bundle fully blocked); React's first commit replaces it, measured handoff shift is 8px
- Parallax and the 3D photo slab run on desktop only (`useDesktop()`); no per-frame transform work on phones
- Hero images pre-generated at 640/960/1280 in WebP + JPEG with srcset; phone downloads ~25 KB
- Fonts and logo are self-hosted with inline `@font-face`; zero requests to Google Fonts
- `100svh` always has a `100vh` fallback behind `@supports`
- Production bundle ~127 KB gzipped, location + admin pages code-split

## Implemented
- 2026-06: Landing page (kinetic hero, proof/celebrity section, manifesto chapters, price ledger, uniform 8-card gallery + lightbox, review carousel, dual-location block, marquees, mobile sticky book bar, 15% off offer flyer)
- 2026-06: SEO (two HairSalon entities + FAQPage + breadcrumbs, OG/Twitter, robots, sitemap, favicon set, custom share image)
- 2026-06: `/argyle` and `/lantana` pages with unique copy, NAP, landmarks, neighborhoods, FAQs and per-shop schema
- 2026-06: Admin JWT auth + Lead Inbox for the 15% off offer
- 2026-06: Performance overhaul (see model above) after the client reported slow mobile loads
- 2026-06: Dual Instagram handles, hours moved to 8AM-7PM, five-name celebrity roster
- 2026-06: First-party analytics + Shop Portal (Dashboard + Leads tabs, CSV export)
- 2026-06: Legal pages (`/terms`, `/privacy`, `/cookies`) + global ScrollToTop so every route opens at the top
- 2026-06: Lead delete in the Shop Portal — `DELETE /api/admin/offer-leads/{id}` (admin JWT required, 404 if gone) with a two-tap trash/confirm control per row, so PROD test leads can be cleared from the inbox
- 2026-06: Emergent traffic fully excluded from KPIs (client-side iframe/referrer guard, collection-time referrer+utm check, read-time session drop) + `purge_internal_events.py` which removes only internal sessions
- 2026-06: **In-house booking engine as Plan B** (`/book`, lazy route). Real slot picker: America/Chicago, 8AM-7PM, 30-min grid, per-service duration, 60-min lead time, 30-day book-ahead, 3 chairs per shop so a slot closes only when all chairs overlap, per-shop isolation, duplicate guard on (location, start, phone). Endpoints: `GET /api/booking/availability`, `POST /api/booking`, `GET/PATCH/DELETE /api/admin/bookings`. Admin gets a third **Bookings** tab (confirm / cancel / delete; cancelling frees the slot). Every Book button still goes to GoHighLevel — the only route in is a discreet "Booking page not loading? Reserve here instead" link in the booking dialog. Offer code intentionally NOT auto-applied. Verified in iteration 19 (100% backend + frontend, zero bugs).

## Hiring / careers (2026-11)
`/careers` (lazy route, in `routes.js` so it pre-renders and sits in the sitemap at priority 0.8). Copy lives in `src/data/careers.js` — **no pay numbers by explicit client instruction**, written as "top-of-market pay, discussed on day one". Homepage teaser `src/components/Hiring.jsx` sits between Locations and Enquiry, plus a footer "Careers · We're Hiring" link. Page carries `JobPosting` JSON-LD (both shop addresses, FULL_TIME/PART_TIME, directApply) for Google for Jobs.
Application form collects name, phone, email, Instagram (stored with `@` stripped), shop (argyle | lantana | either), years behind the chair, license status, availability and a note → `POST /api/applications` → `GET`/`DELETE /api/admin/applications` → portal tab 5 "Barbers" (`ApplicationsTable.jsx`, card layout with tap-to-call, mailto and Instagram link). **No email is sent — client said "why do we need email? just have that form submitted in the admin".** `application_submit` added to `CONVERSION_EVENTS`.
`/api/admin/analytics` now also returns `last24` {visitors, pageviews, conversions, bookings, enquiries, leads, applications}, rendered as the gold "Last 24 hours" strip above the KPI cards.
`src/lib/apiError.js` (`readError`) converts FastAPI 422 `detail` arrays and non-JSON gateway errors into one human sentence; used by the careers and enquiry forms. **Never `new Error(data.detail)` directly — Pydantic sends an array and it renders as "[object Object]".**
Verified iteration 23: backend 12/12 new + 59/59 suites, frontend all flows working.

## Pre-rendering & SEO build pipeline (2026-10)
`yarn build` = `craco build && node scripts/prerender.js && node scripts/seo-shell.mjs && node scripts/gen-sitemap.js`.
- `scripts/routes.js` — the ONE explicit route list (7 routes) consumed by the pre-renderer, the shell generator and the sitemap, so they cannot drift. Add new routes here only.
- `scripts/prerender.js` — best-fidelity path: static-serves `build/`, drives real headless Chrome via `puppeteer-core` (`/usr/bin/google-chrome` or `PUPPETEER_EXECUTABLE_PATH`), waits for painted text, adds `html.prerender`, removes `html.rv`, marks `[data-rv]` as `.rv-in`, writes `build/<route>/index.html`. **Never fails the build** — warns and defers to seo-shell if Chrome is absent or a route is thin.
- `scripts/seo-shell.mjs` — **the guarantor, and the one that actually runs on the deploy builder (no Chrome there).** Browser-free: imports `src/data/site.js` + `src/data/legal.js` (the same data the app renders, so no duplicated copy) and writes route-specific title/description/canonical/OG plus a real readable content block inside `#root`, which React replaces on hydration exactly like the original paint shell. Ends with a hard `seo-check` gate that **exits non-zero if any route ships under 300 words**.
- `scripts/gen-sitemap.js` — writes `sitemap.xml` + `robots.txt` into `public/` and `build/`.
- `scripts/check-build.js` — hydration smoke test (asserts `html.prerender` is dropped on boot, reveals resume, form interactive, zero console errors).
- Word counts, Chrome path: `/` 1460, `/argyle` 1128, `/lantana` 1126, `/book` 460, legal 453-706. No-Chrome path: `/` 924, `/argyle` 783, `/lantana` 656, `/book` 663, legal 347-597. Both verified.
- **Why this exists:** the first deploy shipped with prerender silently skipped (deploy builder has no Chrome binary), so the live site still served 111 words and the client's audit flagged it again. Never assume Chrome exists in the build image.
- **Flash-of-unstyled-text bug (fixed 2026-10):** the first version of `seo-shell.mjs` injected the payload INSIDE `#root`, so visitors saw 1-2s of raw unstyled copy before React mounted. It now emits `<noscript id="seo-shell">` before `</body>` — stays in raw HTML for crawlers/link previews and the word gate (which strips script/style but not noscript), never painted by browsers, branded `#root` paint shell untouched. Proven with `scripts/check-flash.mjs` (throttled boot-frame sampler: `seoShellPainted=false`, first visible line "THE VAULT"). Verified in iteration 22, 100%. **Never put the crawler payload back inside `#root`.**
- `src/index.css` has the `html.prerender` guard; the inline bootstrap in `public/index.html` calls `classList.remove("prerender")`.
- Meta descriptions all under 160: `/` 154, `/argyle` 143, `/lantana` 138, `/book` 127, legal 121-123.
- **Pre-rendering only exists in production builds — never verify it on the preview dev server.**
- **Open risk to confirm after each deploy:** the platform must serve `build/<route>/index.html` for `/argyle` etc. rather than blanket SPA-falling-back to `index.html`. Verify per-route word counts on the live domain after deploying; if routes all return the home HTML, that is a static-routing issue for the deployer agent, not a build issue.

## Enquiry form / call-backs (2026-10)
Three fields (name, phone, shop) in `src/components/Enquiry.jsx` at the foot of the home page, with a "Rather not call? Leave your number" prompt in the hero anchored to `#enquiry`. `POST /api/enquiries` (public, validates shop + 2-char name) → `GET`/`DELETE /api/admin/enquiries` (admin JWT) → portal tab 4 "Call backs" (`EnquiriesTable.jsx`) with confirm-then-delete. **No email is sent — client explicitly chose Shop Portal only for now; Resend/SendGrid was offered and declined.** `enquiry_submit` added to `CONVERSION_EVENTS`, and `Analytics.jsx` now tags `booking_click`, `call_click`, `directions_click` and `enquiry_submit` with the shop (derived from tel digits / href / testid); internal `/book?shop=` links now also count as booking clicks. Verified in iteration 21 (100% backend + frontend).

## Domain switch — LIVE on https://thevaultbarber.co (2026-10)
**Verified 2026-10 from outside the network:** apex + www both 200 with valid certs, `/argyle` `/lantana` `/book` `/privacy` all 200, `/api/booking/mode` 200 with live JSON, `http://` → `https://` 301, `www` → apex 308. Origin is back to `https://thevaultbarber.co` in `.env`, `index.html`, `sitemap.xml` (incl. `/book`) and `robots.txt`; preview confirms the canonical. Production still needs a REDEPLOY to ship these canonicals.
**Hard-won lesson (do not repeat):** the client saw the old Squarespace parking page for hours after the first correct link-up. That was stale recursive DNS cache (old record TTL 14400s), not a platform fault — the edge provisioned instantly and the cert issued within minutes. A previously-live domain is NOT instant like a fresh one. Chasing the ghost, the client unlinked/relinked domains, which genuinely broke things (DNS pointing at the Cloudflare edge with no custom hostname = TLS handshake failure, curl code 000). Always verify externally (cert + status + content + `/api`) before reacting to the client's browser, and have them test on cellular, never two devices on one WiFi. Do NOT edit the Squarespace A/CNAME records or the Entri preset — they are correct.
Outstanding for the client: disconnect the domain from the Squarespace *website* so the parking page can never be served again, decide what `thevaultbarbersco.com` should do (recommend redirect to the real domain), and add the new property + sitemap in Search Console.
Public origin is a single source of truth: `REACT_APP_SITE_URL` in `frontend/.env`, exposed as `SITE_URL` / `siteUrl(path)` from `src/data/site.js` and used by every canonical, `og:url`, schema `url`/`@id`, breadcrumb and the OG image. Static files (`public/index.html`, `sitemap.xml`, `robots.txt`) are rewritten by `node frontend/scripts/set-domain.js <url>` (`--show` prints the current origin). The script skips any URL containing `/appointmentbooking`, so the GoHighLevel booking links always stay on `thevaultbarberco.com` — correct, because the target site domain (`thevaultbarber.co`) is DIFFERENT from the GHL domain, so GHL keeps its own domain and booking never breaks.

**Timeline / what happened:**
- Flipped to `https://thevaultbarber.co`. Deployer confirmed the edge was fully provisioned (apex + www verified, SSL active, custom hostname IDs present) and I independently confirmed 200 + valid cert + correct canonical + working `/api`.
- The client, however, kept seeing the old Squarespace "under construction" page on their own devices — stale recursive DNS cache (observed TTL 14400s). Both "different devices" were on the same WiFi, sharing the router/ISP cache.
- Believing it was broken, the client linked other domains (`thevaultbarbersco.com`, then back), which **unlinked `thevaultbarber.co` from the deployment**. It now fails TLS handshake (curl code 000) because DNS still points at the Cloudflare edge but no custom hostname/cert exists for it. `thevaultbarbersco.com` behaves the same.
- Origin therefore reverted to `https://www.vault.mozeid.com` (the live domain) so canonicals never point at a dead host.

**Correct sequence when retrying:** link ONLY `thevaultbarber.co` → wait for SSL active → verify externally (cert, 200, canonical, `/api/booking/mode`) → have client test on cellular (never same-WiFi devices) and expect up to ~4h of ISP cache → then `node frontend/scripts/set-domain.js https://thevaultbarber.co`, restart frontend, redeploy, Search Console. Do NOT edit the Squarespace A/CNAME records (already correct) or touch the Entri preset; DO disconnect the domain from the Squarespace *website* so the parking page can never be served again.
Favicons/app icons are the gold V-mark set in `public/` and are domain independent.

## Booking safety net (2026-06)
`GET /api/booking/mode` → `{mode, ghl_ok, effective, checked_at}`. `mode` is stored in `db.settings` key `booking_mode` and is one of `auto` (default) / `ghl` / `direct`; `auto` probes `GHL_BOOKING_URLS` with httpx (5-min in-process cache) and falls back to `direct` when unreachable. `PUT /api/admin/booking-mode` is the manual kill switch (admin JWT), surfaced in the portal Bookings tab via `BookingModeSwitch.jsx`. Frontend `useBookingMode()` supplies `bookProps(loc)` to all 7 components that render a Book button, so one flip moves the whole site; it caches `effective` in sessionStorage `vault_booking_mode`. In direct mode the booking dialog shows a "Booking direct with the shop" transparency note instead of the fallback link. `/book` accepts `?shop=` and `?barber=` deep links (invalid values fall back to Argyle + first available). Verified in iteration 20 (100%).

## Booking engine knobs (backend/server.py)
`SHOP_TZ`, `OPEN_HOUR`, `CLOSE_HOUR`, `SLOT_MINUTES`, `LEAD_MINUTES`, `BOOK_AHEAD_DAYS`, `CHAIRS` (per-shop chair count), `SERVICE_MINUTES` (must stay in sync with `SERVICES` names in `src/data/site.js`), `BARBERS` (per-shop roster, must stay in sync with `BARBERS` in `src/data/site.js`).

## Barber roster (2026-06, supplied by client from their GHL staff list)
Argyle: Joe (A1 bald fade master), AJ (top 5 female barber in the nation), Ashley Parker, Claire Huggins, Trae (taper legend), Lee "The Fade & Taper King", Jason (Andis instructor 20+ yrs).
Lantana/Bartonville: Lee, Jason, Joseline (award winning best female barber), Lexi "Styles".
Lee and Jason work BOTH shops, so per-barber availability is checked across locations — booking Lee at Argyle also blocks Lee at Lantana for that overlap. Selecting "First available" falls back to the 3-chair capacity rule. No barber photos yet (client has them in GHL).
- 2026-06: Cody Allen photo added; old bank storefront restored (strong Argyle local-SEO asset) as the Chapter 02 parallax photo and as gallery card 9. Gallery grid is now 3-up on desktop (perfect 3x3); on mobile the odd last card spans full width at 16/11. Old bank served locally as `/old-bank-400.webp` + `/old-bank-800.webp` with srcset

## Analytics rules (client requirement: nothing internal or test may be reported)
Excluded from all stats: bot/automation/headless user agents, empty user agents, `localhost`/`127.0.0.1`, any `*.emergentagent.com` preview host, **any visit whose referrer or utm_source contains `emergent` / `e1.app` (e.g. `app.emergent.sh`), any view rendered inside an iframe (the Emergent editor preview)**, `/admin*` paths, visitors holding an admin token, and anyone who has visited with `?nt=1`. Exclusion runs client-side (`analytics.js` `optedOut`), at collection (`is_countable`) and again at read time in `/admin/analytics` (whole session dropped if any of its events look internal). `python /app/backend/purge_test_data.py` wipes QA leads and every collected event; `python /app/backend/purge_internal_events.py` removes only internal sessions and keeps real customer traffic.

### Reporting labels (2026-06)
`SOURCE_ALIASES` + `normalize_source()` merge channel names so one channel is never split across rows — `ig` / `insta` / `instagram` / `linkinbio` all report as **Instagram**, `tt`/`tiktok` as TikTok, `fb`/`meta` as Facebook, `gmb`/`gbp` as Google Business Profile, etc. Normalization is applied both at collection and at read time, so historical rows merge retroactively. `PAGE_LABELS` + `page_label()` give Top Pages human names (`/` → "Home page", `/argyle` → "Argyle shop page", …) while `top_pages` also returns the raw `path` so the exact URL stays visible next to the name; query strings and trailing slashes are stripped so `/argyle/` and `/argyle?utm=x` no longer split rows. Unknown paths fall back to the raw path.

## Backlog
- P1: Email/SMS alert to the shop when an offer is claimed
- P1: Per-barber roster with direct booking links; photos beside each pro athlete
- P2: Instagram feed embed per location; before/after fade slider; gift cards
