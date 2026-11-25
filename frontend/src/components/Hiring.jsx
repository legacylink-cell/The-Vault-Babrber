import { Link } from "react-router-dom";
import { ArrowUpRight, Scissors } from "lucide-react";
import { Reveal, MaskLine, SectionLabel } from "./Reveal";

export const Hiring = () => (
  <section
    id="hiring"
    data-testid="hiring-teaser"
    className="relative overflow-hidden border-t border-[#c5a059]/20 bg-[#c5a059]/[0.04] px-6 py-24 sm:py-28 lg:px-12"
  >
    <div className="mx-auto max-w-5xl">
      <SectionLabel testId="hiring-label">Now hiring · Both shops</SectionLabel>

      <div className="mt-7 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <h2 className="font-cond text-4xl font-black uppercase leading-[0.88] tracking-tight text-[#f3ece0] sm:text-5xl lg:text-6xl">
          <MaskLine>We have the clients.</MaskLine>
          <MaskLine delay={0.08}>
            <span className="text-[#c5a059]">We need the barbers.</span>
          </MaskLine>
        </h2>

        <Reveal delay={0.14}>
          <p className="text-base leading-relaxed text-slate-300">
            Both shops are turning away walk-ins. Top-of-market pay, a book that
            fills itself, and a chair waiting in Argyle or Lantana.
          </p>
          <Link
            to="/careers"
            data-testid="hiring-cta"
            className="mt-6 inline-flex min-h-[56px] items-center gap-2 bg-[#c5a059] px-8 font-cond text-base font-bold uppercase tracking-[0.14em] text-[#0a0d12] transition-colors hover:bg-[#d8b46b]"
          >
            <Scissors size={16} /> See the chair
            <ArrowUpRight size={15} />
          </Link>
        </Reveal>
      </div>
    </div>
  </section>
);
