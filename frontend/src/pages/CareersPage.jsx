import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Scissors, Phone } from "lucide-react";
import { BRAND, LOCATIONS, siteUrl } from "@/data/site";
import { CAREERS } from "@/data/careers";
import { useSeo } from "@/hooks/useSeo";
import { trackEvent } from "@/lib/analytics";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const EXPERIENCE = ["Under 1 year", "1-3 years", "3-7 years", "7+ years"];
const LICENSE = ["Licensed barber", "Licensed cosmetologist", "In school", "Not yet"];
const AVAILABILITY = ["Full-time", "Part-time", "Weekends", "Flexible"];
const SHOPS = [
  ...LOCATIONS.map((l) => ({ id: l.id, label: l.label })),
  { id: "either", label: "Either shop" },
];

const Chips = ({ name, options, value, onChange }) => (
  <div className="mt-2 flex flex-wrap gap-2">
    {options.map((o) => (
      <button
        key={o.id || o}
        type="button"
        aria-pressed={value === (o.id || o)}
        onClick={() => onChange(o.id || o)}
        data-testid={`apply-${name}-${String(o.id || o)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`}
        className={`min-h-[42px] border px-4 font-cond text-[12px] font-bold uppercase tracking-[0.12em] transition-colors ${
          value === (o.id || o)
            ? "border-[#c5a059] bg-[#c5a059]/[0.1] text-[#f3ece0]"
            : "border-white/[0.1] text-slate-400 hover:border-[#c5a059]/50 hover:text-slate-200"
        }`}
      >
        {o.label || o}
      </button>
    ))}
  </div>
);

export default function CareersPage() {
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    instagram: "",
    location: "either",
    experience: EXPERIENCE[1],
    licensed: LICENSE[0],
    availability: AVAILABILITY[0],
    note: "",
  });
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  useSeo({
    title: `Barber Jobs in Argyle & Lantana, TX | ${BRAND.name} Is Hiring`,
    description:
      "Hiring licensed barbers in Argyle & Lantana, TX. Top-of-market pay, a book that fills itself, 4.9★ shop. Apply in 60 seconds — chairs open now.",
    canonical: siteUrl("/careers"),
    schema: {
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: "Barber / Hair Stylist",
      description:
        "The Vault Barber Co. is hiring licensed barbers and cosmetologists for its Argyle and Lantana, Texas shops. Established client book, 4.9 stars from 403+ reviews, top-of-market pay, full-time, part-time and weekend chairs available.",
      datePosted: new Date().toISOString().slice(0, 10),
      employmentType: ["FULL_TIME", "PART_TIME"],
      industry: "Personal Care Services",
      occupationalCategory: "39-5011 Barbers",
      directApply: true,
      hiringOrganization: {
        "@type": "Organization",
        name: BRAND.name,
        sameAs: siteUrl("/"),
      },
      jobLocation: LOCATIONS.map((l) => ({
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          streetAddress: l.street,
          addressLocality: l.locality,
          addressRegion: "TX",
          postalCode: l.postalCode,
          addressCountry: "US",
        },
      })),
    },
  });

  const submit = async (e) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch(`${API}/applications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Something went wrong.");
      trackEvent("application_submit", `Application · ${form.location}`);
      setState("done");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  };

  return (
    <div
      data-testid="careers-page"
      className="min-h-screen bg-[#0a0d12] px-6 py-24 lg:px-12"
    >
      <div className="mx-auto max-w-4xl">
        <Link
          to="/"
          data-testid="careers-home-link"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-slate-500 transition-colors hover:text-[#d8b46b]"
        >
          <ArrowLeft size={12} /> {BRAND.name}
        </Link>

        <p className="mt-10 flex items-center gap-2 font-cond text-[11px] font-bold uppercase tracking-[0.3em] text-[#c5a059]">
          <Scissors size={13} /> {CAREERS.eyebrow}
        </p>

        <h1 className="mt-5 font-cond text-4xl font-black uppercase leading-[0.88] tracking-tight text-[#f3ece0] sm:text-5xl lg:text-6xl">
          {CAREERS.h1.map((line, i) => (
            <span key={line} className="block">
              {i === CAREERS.h1.length - 1 ? (
                <span className="text-[#c5a059]">{line}</span>
              ) : (
                line
              )}
            </span>
          ))}
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-relaxed text-slate-300">
          {CAREERS.intro}
        </p>
        <p className="mt-4 max-w-2xl border-l-2 border-[#c5a059] pl-4 font-cond text-lg font-bold uppercase tracking-wide text-[#e2cf9e]">
          {CAREERS.pay}
        </p>

        <div className="mt-16 grid gap-px bg-white/[0.07] sm:grid-cols-2">
          {CAREERS.points.map((p) => (
            <div
              key={p.no}
              data-testid={`careers-point-${p.no}`}
              className="bg-[#0a0d12] p-7"
            >
              <span className="font-cond text-[11px] font-bold tracking-[0.3em] text-[#c5a059]">
                {p.no}
              </span>
              <h2 className="mt-3 font-cond text-xl font-bold uppercase tracking-wide text-[#f3ece0]">
                {p.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                {p.body}
              </p>
            </div>
          ))}
        </div>

        <h2 className="mt-16 font-cond text-2xl font-bold uppercase tracking-wide text-[#f3ece0]">
          Who we're looking for
        </h2>
        <ul className="mt-5 space-y-2.5">
          {CAREERS.looking.map((l) => (
            <li key={l} className="flex gap-3 text-sm text-slate-300">
              <Check size={15} className="mt-0.5 shrink-0 text-[#c5a059]" />
              {l}
            </li>
          ))}
        </ul>

        <div id="apply" className="mt-20 border-t border-white/[0.08] pt-14">
          {state === "done" ? (
            <div
              data-testid="apply-confirmed"
              className="border border-[#c5a059]/30 bg-[#c5a059]/[0.06] p-8"
            >
              <Check size={26} className="text-[#c5a059]" />
              <p className="mt-4 font-cond text-2xl font-bold uppercase tracking-wide text-[#f3ece0]">
                Application in, {form.full_name.split(" ")[0]}.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                The owner reads every one of these personally and will reach out
                to set up a chat. If you'd rather talk now, call{" "}
                <a
                  href={`tel:${LOCATIONS[0].tel}`}
                  data-testid="apply-call-now"
                  className="border-b border-[#c5a059]/50 text-[#e2cf9e]"
                >
                  {LOCATIONS[0].phone}
                </a>
                .
              </p>
            </div>
          ) : (
            <form onSubmit={submit} data-testid="apply-form">
              <h2 className="font-cond text-3xl font-black uppercase tracking-tight text-[#f3ece0] sm:text-4xl">
                Claim a chair
              </h2>
              <p className="mt-3 text-sm text-slate-400">
                Sixty seconds. No résumé, no cover letter — we'd rather see your
                work and talk in person.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={form.full_name}
                  onChange={(e) =>
                    setForm({ ...form, full_name: e.target.value })
                  }
                  placeholder="Your name"
                  data-testid="apply-name-input"
                  className="h-14 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
                />
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Mobile number"
                  data-testid="apply-phone-input"
                  className="h-14 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email (optional)"
                  data-testid="apply-email-input"
                  className="h-14 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
                />
                <input
                  value={form.instagram}
                  onChange={(e) =>
                    setForm({ ...form, instagram: e.target.value })
                  }
                  placeholder="@instagram — show us your work"
                  data-testid="apply-instagram-input"
                  className="h-14 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
                />
              </div>

              <fieldset className="mt-8">
                <legend className="label">Which shop</legend>
                <Chips
                  name="shop"
                  options={SHOPS}
                  value={form.location}
                  onChange={(v) => setForm({ ...form, location: v })}
                />
              </fieldset>

              <fieldset className="mt-7">
                <legend className="label">Years behind the chair</legend>
                <Chips
                  name="experience"
                  options={EXPERIENCE}
                  value={form.experience}
                  onChange={(v) => setForm({ ...form, experience: v })}
                />
              </fieldset>

              <fieldset className="mt-7">
                <legend className="label">License</legend>
                <Chips
                  name="license"
                  options={LICENSE}
                  value={form.licensed}
                  onChange={(v) => setForm({ ...form, licensed: v })}
                />
              </fieldset>

              <fieldset className="mt-7">
                <legend className="label">Availability</legend>
                <Chips
                  name="availability"
                  options={AVAILABILITY}
                  value={form.availability}
                  onChange={(v) => setForm({ ...form, availability: v })}
                />
              </fieldset>

              <textarea
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                rows={3}
                placeholder="Anything else we should know? (optional)"
                data-testid="apply-note-input"
                className="mt-7 w-full border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
              />

              {error && (
                <p
                  data-testid="apply-error"
                  className="mt-4 border border-red-400/30 bg-red-400/[0.06] p-3 text-xs text-red-300"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={state === "sending"}
                data-testid="apply-submit"
                className="mt-7 flex min-h-[58px] w-full items-center justify-center gap-2 bg-[#c5a059] px-8 font-cond text-base font-bold uppercase tracking-[0.14em] text-[#0a0d12] transition-colors hover:bg-[#d8b46b] disabled:opacity-60 sm:w-auto"
              >
                {state === "sending" && (
                  <Loader2 size={15} className="animate-spin" />
                )}
                Send my application
              </button>

              <p className="mt-5 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                <Phone size={11} /> Or call the shop direct ·{" "}
                <a
                  href={`tel:${LOCATIONS[0].tel}`}
                  data-testid="apply-direct-call"
                  className="text-[#c5a059]"
                >
                  {LOCATIONS[0].phone}
                </a>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
