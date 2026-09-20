# The Vault Barber Co. — Landing Page (PRD)

## Original problem statement
Cinematic, award-worthy landing page for a men's barber shop in Argyle & Lantana, TX.
Goals: rank #1 locally, cinematic art direction with scroll-driven 3D parallax, excellent
Core Web Vitals + SEO, booking linked out to their existing booking pages, no CMS,
no chatbot, footer credit "Designed by Mo Studio" (https://mozeid.com/), no Emergent badge.

## Architecture
- Frontend-only React (CRA + Tailwind), FastAPI backend present but unused.
- `src/data/site.js` — single source of truth for business data, booking URLs, gallery.
- Motion: framer-motion (masked line reveals, scroll parallax) + lenis smooth scroll.
- SEO: static meta + OG/Twitter + JSON-LD @graph (2x HairSalon w/ ReserveAction, FAQPage) in `public/index.html`, robots.txt.

## User personas
- Local Argyle / Lantana / Bartonville man booking a fade or beard trim.
- Parent booking a kid's cut.
- Out-of-towner searching "best barber shop Argyle TX".

## Core requirements (static)
- Two locations with distinct phone + booking URL.
- 4.9★ / 403+ Google reviews prominence, celebrity clientele proof.
- Full price menu, walk-ins + 9AM–9PM messaging.
- Mo Studio footer credit, zero Emergent branding.

## Implemented (June 2026)
- Kinetic hero: masked line-by-line reveal, real photo backplate, scroll parallax, dual booking CTAs.
- Editorial marquee (x2), Proof chapter w/ stats + clipped client frames.
- Numbered manifesto chapters with sticky 3D parallax photo slab.
- 7-row service/price ledger (click → booking dialog).
- 9-image gallery with grayscale→color hover + lightbox.
- Review grid + Google rating badge, dual-location cards + Gracie Barra perk banner.
- Booking dialog (location picker), mobile sticky book bar, mobile nav.
- Full local SEO schema, robots.txt, all data-testids.

## Backlog
- P1: Real barber roster / individual booking links; Instagram feed embed.
- P1: Sitemap.xml + per-location landing routes (/argyle, /lantana) for local SEO depth.
- P2: Before/after slider; gift card CTA; review-pull automation from Google.
