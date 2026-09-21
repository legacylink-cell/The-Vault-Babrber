# The Vault Barber Co. — Landing Page (PRD)

## Original problem statement
Cinematic, award-worthy site for a men's barber shop in Argyle & Lantana, TX.
Goals: rank #1 locally, cinematic art direction with scroll-driven parallax, excellent
Core Web Vitals + SEO, booking linked out to their existing booking pages, no CMS,
no chatbot, footer credit "Designed by Mo Studio" (https://mozeid.com/), no Emergent badge.
Production domain: https://www.vault.mozeid.com

## Architecture
- React (CRA + Tailwind) + FastAPI + MongoDB.
- Routes: `/` landing, `/argyle`, `/lantana`, `/admin/leads`.
- `src/data/site.js` — single source of truth (business data, booking URLs, gallery, per-location page copy).
- Motion: framer-motion (masked line reveals, scroll parallax) + lenis smooth scroll.
- SEO: static meta + JSON-LD in `public/index.html`; per-page title/description/canonical/JSON-LD via `hooks/useSeo.js`. sitemap.xml, robots.txt (disallows /admin), favicon set, og-share.jpg.
- Auth: bcrypt + PyJWT, single admin seeded on startup from `.env`, Bearer token or httpOnly cookie, email-keyed brute force lockout (5 fails = 15 min).

## User personas
- Local Argyle / Lantana / Bartonville man booking a fade or beard trim (mostly on phone).
- Parent booking a kid's cut.
- Searcher looking for "best barber shop Argyle TX" / "barber near Lantana".
- Shop owner checking who claimed the 15% off offer.

## Core requirements (static)
- Two locations, distinct phone + booking URL, 9AM–9PM daily, walk-ins.
- 4.9★ / 403+ Google reviews prominence, celebrity clientele proof.
- Full price menu. Mo Studio footer credit. Zero Emergent branding.

## Implemented (June 2026)
- Kinetic hero: masked line reveal, custom western-Texas barbershop backplate, scroll parallax, dual booking CTAs.
- Proof chapter, numbered manifesto with sticky parallax slab, 7-row price ledger, uniform 8-card 4:5 gallery + lightbox, editorial marquees.
- Reviews as a continuous right-to-left carousel with edge fades + hover pause.
- Dual-location cards, Gracie Barra perk banner, booking dialog, mobile sticky book bar (call + both shops), mobile menu with direct booking links.
- 15% off first-visit OfferFlyer — non-intrusive animated tab, 3-field form, `POST /api/offer-leads`, returns a VAULT15 code, dismissal persisted.
- Dedicated `/argyle` and `/lantana` pages: unique H1/title/description/canonical, HairSalon + FAQPage + BreadcrumbList schema, NAP, landmarks, neighborhoods served, priced services, FAQs, cross-links.
- `/admin/leads` Lead Inbox with JWT login and leads table.
- Branding: favicon.ico + PNG set, apple-touch-icon, webmanifest, social share image, all URLs on www.vault.mozeid.com.

## Backlog
- P1: Barber roster with per-barber booking links; Instagram feed embed.
- P1: CSV export + email/SMS notification when a new lead comes in.
- P2: Before/after fade slider; gift cards; automated Google review pull.
