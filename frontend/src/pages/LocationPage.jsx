import { useState } from "react";
import { Link } from "react-router-dom";

import {
  MapPin,
  Phone,
  Clock,
  Star,
  ArrowUpRight,
  ArrowLeft,
  Check,
  Instagram,
} from "lucide-react";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Header } from "@/components/Header";
import { Marquee } from "@/components/Marquee";
import { Reviews } from "@/components/Reviews";
import { Footer } from "@/components/Footer";
import { MobileBookBar } from "@/components/MobileBookBar";
import { BookingDialog } from "@/components/BookingDialog";
import { OfferFlyer } from "@/components/OfferFlyer";
import { Reveal, MaskLine, SectionLabel } from "@/components/Reveal";
import { useSeo } from "@/hooks/useSeo";
import {
  BRAND,
  GALLERY,
  HERO_IMG,
  HERO_OG,
  HERO_SRCSET_JPG,
  HERO_SRCSET_WEBP,
  LOCATIONS,
  LOCATION_PAGES,
  SOCIALS,
  SERVICE_OFFERS,
  SERVICES,
} from "@/data/site";

export default function LocationPage({ slug }) {
  const [booking, setBooking] = useState(false);
  const page = LOCATION_PAGES[slug];
  const loc = LOCATIONS.find((l) => l.id === page.locationId);
  const other = LOCATION_PAGES[slug === "argyle" ? "lantana" : "argyle"];

  useSeo({
    title: page.seoTitle,
    description: page.seoDescription,
    canonical: `https://www.vault.mozeid.com/${page.slug}`,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "HairSalon",
          additionalType: "https://schema.org/BarberShop",
          "@id": `https://www.vault.mozeid.com/${page.slug}#shop`,
          name: `The Vault Barber Co. · ${loc.city}`,
          url: `https://www.vault.mozeid.com/${page.slug}`,
          image: HERO_OG,
          telephone: loc.tel,
          priceRange: "$$",
          sameAs: [SOCIALS.facebook, loc.instagram, SOCIALS.tiktok],
          address: {
            "@type": "PostalAddress",
            streetAddress: loc.street,
            addressLocality: loc.locality,
            addressRegion: "TX",
            postalCode: loc.postalCode,
            addressCountry: "US",
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: loc.lat,
            longitude: loc.lng,
          },
          hasMap: loc.maps,
          paymentAccepted: "Cash, Credit Card, Debit Card, Apple Pay",
          currenciesAccepted: "USD",
          publicAccess: true,
          smokingAllowed: false,
          knowsAbout: [
            "Men's haircuts",
            "Skin fades",
            "Beard trims",
            "Hot towel straight razor shaves",
            "Kids haircuts",
          ],
          amenityFeature: [
            { "@type": "LocationFeatureSpecification", name: "Walk-ins welcome", value: true },
            { "@type": "LocationFeatureSpecification", name: "Good for kids", value: true },
            { "@type": "LocationFeatureSpecification", name: "Complimentary beverages", value: true },
            { "@type": "LocationFeatureSpecification", name: "Free parking", value: true },
            { "@type": "LocationFeatureSpecification", name: "Online appointments", value: true },
          ],
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Barber services",
            itemListElement: SERVICE_OFFERS,
          },
          areaServed: page.neighborhoods.map((n) => ({
            "@type": "Place",
            name: n,
          })),
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ],
              opens: "08:00",
              closes: "19:00",
            },
          ],
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: BRAND.rating,
            reviewCount: BRAND.reviewCount.replace("+", ""),
            bestRating: "5",
          },
          potentialAction: {
            "@type": "ReserveAction",
            target: {
              "@type": "EntryPoint",
              urlTemplate: loc.booking,
            },
          },
        },
        {
          "@type": "FAQPage",
          mainEntity: page.faqs.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            {
              "@type": "ListItem",
              position: 1,
              name: "Home",
              item: "https://www.vault.mozeid.com/",
            },
            {
              "@type": "ListItem",
              position: 2,
              name: loc.city,
              item: `https://www.vault.mozeid.com/${page.slug}`,
            },
          ],
        },
      ],
    },
  });

  return (
    <div className="min-h-screen bg-[#0a0d12]" data-testid={`location-page-${slug}`}>
      <SmoothScroll />
      <Header onBook={() => setBooking(true)} />

      {/* ── hero ── */}
      <section className="relative overflow-hidden pb-16 pt-28 lg:pb-24 lg:pt-40">
        <div className="absolute inset-0">
          <picture>
            <source type="image/webp" srcSet={HERO_SRCSET_WEBP} sizes="100vw" />
            <img
              src={HERO_IMG}
              srcSet={HERO_SRCSET_JPG}
              sizes="100vw"
              width="1280"
              height="859"
              alt={`The Vault Barber Co. barber shop serving ${loc.city}, Texas`}
              className="h-full w-full object-cover"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>
        <div className="absolute inset-0 bg-[#0a0d12]/86" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d12] via-[#0a0d12]/50 to-[#0a0d12]/80" />
        <div className="grain absolute inset-0" />

        <div className="relative mx-auto max-w-[1400px] px-5 lg:px-10">
          <Link
            to="/"
            data-testid="back-to-home"
            className="inline-flex items-center gap-2 font-cond text-[11px] uppercase tracking-[0.24em] text-slate-400 transition-colors hover:text-[#d8b46b]"
          >
            <ArrowLeft size={13} /> The Vault Barber Co.
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <span className="flex items-center gap-2 border border-[#c5a059]/35 bg-[#c5a059]/10 px-3 py-1.5">
              <Star size={12} className="fill-[#c5a059] text-[#c5a059]" />
              <span className="font-cond text-[11px] font-bold tracking-[0.2em] text-[#e2cf9e]">
                {BRAND.rating} ★ · {BRAND.reviewCount} GOOGLE REVIEWS
              </span>
            </span>
            <span className="label">{loc.note}</span>
          </div>

          <h1 className="mt-5 font-cond text-[13vw] font-extrabold uppercase leading-[0.86] tracking-[-0.02em] sm:text-[9vw] lg:text-[6.6vw]">
            {page.h1.map((line, i) => (
              <span key={line} className="block overflow-hidden">
                <span
                  className={`hero-line block ${
                    i === 1 ? "brass-text" : "text-[#f4efe4]"
                  }`}
                  style={{ animationDelay: `${0.08 + i * 0.08}s` }}
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>

          <div className="mt-9 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {page.intro}
            </p>

            <div className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <a
                  href={loc.booking}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`page-book-${slug}`}
                  className="sheen flex min-h-[58px] items-center justify-center gap-1.5 whitespace-nowrap bg-[#c5a059] px-6 font-cond text-[13px] font-bold uppercase tracking-[0.16em] text-[#0a0d12] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#d8b46b]"
                >
                  <span className="sheen-bar" />
                  Book {loc.label} <ArrowUpRight size={13} />
                </a>
                <a
                  href={`tel:${loc.tel}`}
                  data-testid={`page-call-${slug}`}
                  className="flex min-h-[58px] items-center justify-center whitespace-nowrap border border-white/20 px-6 font-cond text-[13px] font-bold uppercase tracking-[0.16em] text-slate-100 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
                >
                  Call now
                </a>
              </div>
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-slate-400">
                <Clock size={13} className="text-[#c5a059]" />
                {BRAND.hours} · Walk-ins welcome
              </div>
            </div>
          </div>
        </div>
      </section>

      <Marquee testId={`marquee-${slug}`} />

      {/* ── NAP + landmarks ── */}
      <section className="bg-[#0a0d12] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-5 lg:px-10">
          <SectionLabel testId={`nap-label-${slug}`}>
            Find the shop
          </SectionLabel>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            <Reveal>
              <div
                data-testid={`nap-card-${slug}`}
                className="steel-panel grain h-full p-7"
              >
                <h2 className="font-cond text-2xl font-bold uppercase text-[#f2ece0]">
                  {loc.city}
                </h2>
                <div className="mt-6 space-y-3 text-sm text-slate-400">
                  <p className="flex items-start gap-3">
                    <MapPin size={15} className="mt-0.5 shrink-0 text-[#c5a059]" />
                    {loc.address}
                  </p>
                  <a
                    href={`tel:${loc.tel}`}
                    className="flex items-center gap-3 hover:text-[#d8b46b]"
                  >
                    <Phone size={15} className="shrink-0 text-[#c5a059]" />
                    {loc.phone}
                  </a>
                  <p className="flex items-center gap-3">
                    <Clock size={15} className="shrink-0 text-[#c5a059]" />
                    {BRAND.hours}
                  </p>
                  <a
                    href={loc.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid={`page-ig-${slug}`}
                    className="flex items-center gap-3 hover:text-[#d8b46b]"
                  >
                    <Instagram size={15} className="shrink-0 text-[#c5a059]" />
                    {loc.instagramHandle}
                  </a>
                </div>
                <a
                  href={loc.maps}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`page-directions-${slug}`}
                  className="mt-7 flex min-h-[50px] items-center justify-center border border-white/15 font-cond text-[12px] font-bold uppercase tracking-[0.18em] text-slate-200 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
                >
                  Get directions
                </a>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="steel-panel grain h-full p-7">
                <h3 className="font-cond text-xl font-bold uppercase text-[#f2ece0]">
                  Easy to find
                </h3>
                <ul className="mt-5 space-y-3">
                  {page.landmarks.map((l) => (
                    <li
                      key={l}
                      className="flex items-start gap-3 text-sm text-slate-400"
                    >
                      <Check size={14} className="mt-0.5 shrink-0 text-[#c5a059]" />
                      {l}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <div className="steel-panel grain h-full p-7">
                <h3 className="font-cond text-xl font-bold uppercase text-[#f2ece0]">
                  Who we cut
                </h3>
                <p className="mt-3 text-xs uppercase tracking-[0.16em] text-slate-500">
                  Guests drive in from
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {page.neighborhoods.map((n) => (
                    <span
                      key={n}
                      className="border border-white/10 px-3 py-1.5 font-cond text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300"
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── services ── */}
      <section className="bg-[#0d1219] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-5 lg:px-10">
          <SectionLabel testId={`services-label-${slug}`}>
            Prices in {loc.label}
          </SectionLabel>
          <h2 className="mt-7 max-w-3xl font-cond text-3xl font-extrabold uppercase leading-[0.94] sm:text-4xl lg:text-5xl">
            <MaskLine>Full service.</MaskLine>
            <MaskLine delay={0.1} className="brass-text">
              Fair price. No games.
            </MaskLine>
          </h2>

          <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map((s, i) => (
              <Reveal key={s.no} delay={Math.min(i * 0.06, 0.3)}>
                <a
                  href={loc.booking}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`page-service-${slug}-${s.no}`}
                  className="group flex h-full flex-col justify-between border border-white/[0.08] bg-white/[0.02] p-6 transition-colors duration-500 hover:border-[#c5a059]/45"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-cond text-xl font-bold uppercase tracking-wide text-[#f0e9dc]">
                        {s.name}
                      </h3>
                      <span className="font-cond text-2xl font-extrabold text-[#c5a059]">
                        {s.price}
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-500">
                      {s.desc}
                    </p>
                  </div>
                  <p className="mt-5 font-cond text-[10px] uppercase tracking-[0.22em] text-slate-400">
                    {s.time}
                    {s.addon ? ` · ${s.addon}` : ""}
                  </p>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── work strip ── */}
      <section className="bg-[#0a0d12] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-5 lg:px-10">
          <SectionLabel testId={`work-label-${slug}`}>
            Cuts out of this chair
          </SectionLabel>
          <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {GALLERY.slice(0, 4).map((g, i) => (
              <Reveal key={g.url} delay={i * 0.07}>
                <figure className="group relative overflow-hidden border border-white/[0.07]">
                  <img
                    src={g.url}
                    alt={`${g.title} · ${g.tag} at The Vault Barber Co. ${loc.city}`}
                    loading="lazy"
                    decoding="async"
                    width="400"
                    height="500"
                    className="aspect-[4/5] w-full object-cover object-center grayscale-[0.35] transition-all duration-[900ms] group-hover:scale-[1.06] group-hover:grayscale-0"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0a0d12] via-[#0a0d12]/70 to-transparent p-3 pt-10">
                    <span className="label text-[9px]">{g.tag}</span>
                    <p className="mt-1 font-cond text-sm font-bold uppercase leading-tight text-[#f2ece0]">
                      {g.title}
                    </p>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Reviews />

      {/* ── FAQ ── */}
      <section className="bg-[#0d1219] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-5 lg:px-10">
          <SectionLabel testId={`faq-label-${slug}`}>
            {loc.label} questions
          </SectionLabel>
          <h2 className="mt-7 max-w-3xl font-cond text-3xl font-extrabold uppercase leading-[0.94] sm:text-4xl lg:text-5xl">
            <MaskLine>Straight answers.</MaskLine>
          </h2>

          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            {page.faqs.map((f, i) => (
              <Reveal key={f.q} delay={i * 0.07}>
                <div
                  data-testid={`faq-${slug}-${i}`}
                  className="border-t border-white/[0.1] pt-6"
                >
                  <h3 className="font-cond text-lg font-bold uppercase leading-tight text-[#f0e9dc]">
                    {f.q}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {f.a}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.12}>
            <div className="mt-14 flex flex-col items-start justify-between gap-5 border border-[#c5a059]/25 bg-[#c5a059]/[0.07] p-7 sm:flex-row sm:items-center">
              <p className="max-w-xl text-sm leading-relaxed text-[#e6dcc6]">
                <span className="label mr-2">Other shop</span>
                Closer to {other.slug === "argyle" ? "Argyle" : "Lantana"}? We
                have a second chair waiting over there too.
              </p>
              <Link
                to={`/${other.slug}`}
                data-testid={`link-other-location-${other.slug}`}
                className="flex min-h-[50px] shrink-0 items-center justify-center border border-[#c5a059]/50 px-6 font-cond text-[12px] font-bold uppercase tracking-[0.18em] text-[#e2cf9e] transition-colors hover:bg-[#c5a059] hover:text-[#0a0d12]"
              >
                See the {other.slug} shop
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <Footer onBook={() => setBooking(true)} />
      <MobileBookBar />
      <OfferFlyer />
      <BookingDialog open={booking} onClose={() => setBooking(false)} />
    </div>
  );
}
