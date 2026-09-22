import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Phone } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BookingDialog } from "@/components/BookingDialog";
import { Reveal, MaskLine } from "@/components/Reveal";
import { useSeo } from "@/hooks/useSeo";
import { BRAND, LOCATIONS } from "@/data/site";
import { LEGAL_PAGES, LEGAL_UPDATED } from "@/data/legal";

export default function LegalPage({ slug }) {
  const [booking, setBooking] = useState(false);
  const page = LEGAL_PAGES[slug];

  useSeo({
    title: `${page.title} | ${BRAND.name} · Argyle & Lantana, TX`,
    description: `${page.title} for The Vault Barber Co., the men's barber shop serving Argyle, Lantana and Bartonville, Texas. ${page.intro}`.slice(
      0,
      300,
    ),
    canonical: `https://www.vault.mozeid.com/${page.slug}`,
    schema: {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: page.title,
      url: `https://www.vault.mozeid.com/${page.slug}`,
      dateModified: "2026-06-01",
      isPartOf: {
        "@type": "WebSite",
        name: BRAND.name,
        url: "https://www.vault.mozeid.com/",
      },
      publisher: {
        "@type": "HairSalon",
        name: BRAND.name,
        telephone: LOCATIONS[0].tel,
      },
    },
  });

  return (
    <div className="grain relative" data-testid={`legal-page-${slug}`}>
      <Header onBook={() => setBooking(true)} />

      <main className="mx-auto max-w-[900px] px-5 pb-24 pt-32 lg:px-10 lg:pt-44">
        <Link
          to="/"
          data-testid="legal-back-home"
          className="label inline-flex items-center gap-2 transition-colors hover:text-[#d8b46b]"
        >
          <ArrowLeft size={13} /> Back to the shop
        </Link>

        <h1 className="mt-7 font-cond text-4xl font-extrabold uppercase leading-[0.9] tracking-tight text-[#f4efe4] sm:text-5xl lg:text-6xl">
          <MaskLine>{page.title}</MaskLine>
        </h1>

        <p className="mt-4 font-cond text-[11px] uppercase tracking-[0.26em] text-[#c5a059]">
          Last updated {LEGAL_UPDATED}
        </p>

        <Reveal delay={0.06}>
          <p className="mt-8 max-w-2xl text-base leading-relaxed text-slate-300">
            {page.intro}
          </p>
        </Reveal>

        <div className="mt-14 space-y-10">
          {page.sections.map((s, i) => (
            <Reveal key={s.h} delay={Math.min(i * 0.03, 0.2)}>
              <section data-testid={`legal-section-${i}`}>
                <h2 className="flex items-baseline gap-4 font-cond text-lg font-bold uppercase tracking-[0.08em] text-[#e9e2d3] md:text-lg">
                  <span className="font-mono text-[11px] text-[#c5a059]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {s.h}
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">
                  {s.p}
                </p>
              </section>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1}>
          <div className="steel-panel mt-16 p-7">
            <p className="label">Questions about this page?</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Call the shop and a barber will pick up. We are open every day
              8AM to 7PM.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {LOCATIONS.map((l) => (
                <a
                  key={l.id}
                  href={`tel:${l.tel}`}
                  data-testid={`legal-call-${l.id}`}
                  className="flex min-h-[52px] items-center gap-2 border border-white/15 px-5 font-cond text-[12px] font-bold uppercase tracking-[0.18em] text-slate-100 transition-colors hover:border-[#c5a059] hover:text-[#d8b46b]"
                >
                  <Phone size={14} className="text-[#c5a059]" />
                  {l.label} · {l.phone}
                </a>
              ))}
            </div>
          </div>
        </Reveal>

        <nav className="mt-12 flex flex-wrap gap-x-6 gap-y-3">
          {Object.values(LEGAL_PAGES)
            .filter((p) => p.slug !== slug)
            .map((p) => (
              <Link
                key={p.slug}
                to={`/${p.slug}`}
                data-testid={`legal-link-${p.slug}`}
                className="font-cond text-[11px] uppercase tracking-[0.2em] text-slate-400 underline decoration-[#c5a059]/40 underline-offset-4 transition-colors hover:text-[#d8b46b]"
              >
                {p.label}
              </Link>
            ))}
        </nav>
      </main>

      <Footer onBook={() => setBooking(true)} />
      <BookingDialog open={booking} onClose={() => setBooking(false)} />
    </div>
  );
}
