import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Loader2, Phone, MapPin } from "lucide-react";
import { BRAND, LOCATIONS, SERVICES, barbersFor } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const BOOKABLE = SERVICES.map((s) => s.name);

const dayList = () => {
  const out = [];
  const now = new Date();
  for (let i = 0; i < 21; i += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    out.push({
      value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate(),
      ).padStart(2, "0")}`,
      weekday: d.toLocaleDateString("en-US", { weekday: "short" }),
      day: d.getDate(),
      month: d.toLocaleDateString("en-US", { month: "short" }),
    });
  }
  return out;
};

const DAYS = dayList();

const params = () => new URLSearchParams(window.location.search);

export default function BookingPage() {
  const [location, setLocation] = useState(() => {
    const shop = params().get("shop");
    return LOCATIONS.some((l) => l.id === shop) ? shop : LOCATIONS[0].id;
  });
  const [service, setService] = useState(BOOKABLE[0]);
  const [barber, setBarber] = useState(() => {
    const wanted = params().get("barber") || "";
    const shop = params().get("shop") || LOCATIONS[0].id;
    return barbersFor(shop).some((b) => b.id === wanted) ? wanted : "";
  });
  const [date, setDate] = useState(DAYS[0].value);
  const [slots, setSlots] = useState([]);
  const [slot, setSlot] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    email: "",
    notes: "",
  });

  useSeo({
    title: "Reserve a Chair | The Vault Barber Co. Argyle & Lantana TX",
    description:
      "Pick your shop, service and time at The Vault Barber Co. in Argyle or Lantana, Texas. Open every day 8AM-7PM, walk-ins welcome.",
    canonical: "https://www.vault.mozeid.com/book",
  });

  const loadSlots = useCallback(async () => {
    setLoading(true);
    setSlot(null);
    try {
      const res = await fetch(
        `${API}/booking/availability?location=${location}&date=${date}&service=${encodeURIComponent(
          service,
        )}&barber=${barber}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Couldn't load times.");
      setSlots(data.slots);
      setError("");
    } catch (e) {
      setSlots([]);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [location, date, service, barber]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots]);

  const submit = async (e) => {
    e.preventDefault();
    if (!slot) {
      setError("Pick a time first.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`${API}/booking`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, location, service, barber, start: slot }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Couldn't book that time.");
      setDone(data);
    } catch (err) {
      setError(err.message);
      loadSlots();
    } finally {
      setBusy(false);
    }
  };

  const shop = LOCATIONS.find((l) => l.id === location);

  if (done) {
    const when = new Date(done.start);
    return (
      <div className="min-h-screen bg-[#0a0d12] px-5 py-20">
        <div
          data-testid="booking-confirmed"
          className="steel-panel grain mx-auto max-w-lg p-8 sm:p-10"
        >
          <span className="flex h-12 w-12 items-center justify-center bg-[#c5a059] text-[#0a0d12]">
            <Check size={22} />
          </span>
          <h1 className="mt-6 font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0]">
            Chair reserved
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            {done.full_name}, you're down for{" "}
            <span className="text-[#e2cf9e]">{done.service}</span>
            {done.barber_name ? (
              <>
                {" "}
                with <span className="text-[#e2cf9e]">{done.barber_name}</span>
              </>
            ) : (
              " with the first available barber"
            )}{" "}
            at our {shop.label} shop on{" "}
            <span className="text-[#e2cf9e]">
              {when.toLocaleString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
            . Show this code at the front desk.
          </p>
          <p
            data-testid="booking-code"
            className="mt-6 border border-[#c5a059]/40 bg-[#c5a059]/10 p-4 text-center font-cond text-2xl font-bold tracking-[0.2em] text-[#e2cf9e]"
          >
            {done.code}
          </p>
          <a
            href={`tel:${shop.tel}`}
            className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-[#d8b46b]"
          >
            <Phone size={13} className="text-[#c5a059]" /> Need to change it?
            Call {shop.phone}
          </a>
          <Link
            to="/"
            data-testid="booking-back-home"
            className="mt-8 flex items-center justify-center gap-2 font-cond text-[11px] uppercase tracking-[0.2em] text-slate-400 hover:text-[#d8b46b]"
          >
            <ArrowLeft size={12} /> Back to the shop
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0d12] pb-24" data-testid="booking-page">
      <header className="border-b border-white/[0.07] bg-[#0d1219]">
        <div className="mx-auto flex h-16 max-w-[900px] items-center justify-between px-5 lg:h-20">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={BRAND.logo}
              alt={BRAND.name}
              width="44"
              height="44"
              className="h-10 w-10 object-contain"
            />
            <span className="font-display text-[11px] tracking-[0.2em] text-[#e9e2d3]">
              RESERVE A CHAIR
              <span className="mt-1 block text-[8px] tracking-[0.34em] text-[#c5a059]">
                THE VAULT BARBER CO.
              </span>
            </span>
          </Link>
          <a
            href={`tel:${shop.tel}`}
            data-testid="booking-call"
            className="flex min-h-[40px] items-center gap-2 border border-white/12 px-4 font-cond text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300 hover:border-[#c5a059] hover:text-[#d8b46b]"
          >
            <Phone size={13} /> Call
          </a>
        </div>
      </header>

      <form
        onSubmit={submit}
        className="mx-auto max-w-[900px] px-5 py-12 lg:py-16"
      >
        <h1 className="font-cond text-4xl font-extrabold uppercase leading-[0.92] text-[#f2ece0] sm:text-5xl">
          Book direct with
          <span className="brass-text"> the shop.</span>
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400">
          Open every day 8AM to 7PM. Pick a shop, a service and an open time —
          the front desk sees it the second you hit book.
        </p>

        <fieldset className="mt-12">
          <legend className="label">01 · Which shop</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {LOCATIONS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setLocation(l.id);
                  if (!barbersFor(l.id).some((b) => b.id === barber))
                    setBarber("");
                }}
                data-testid={`booking-shop-${l.id}`}
                className={`border p-5 text-left transition-colors ${
                  location === l.id
                    ? "border-[#c5a059] bg-[#c5a059]/[0.08]"
                    : "border-white/[0.08] bg-white/[0.02] hover:border-[#c5a059]/45"
                }`}
              >
                <p className="font-cond text-xl font-bold uppercase tracking-wide text-[#f3ece0]">
                  {l.city}
                </p>
                <p className="mt-2 flex items-start gap-2 text-xs text-slate-400">
                  <MapPin size={13} className="mt-0.5 shrink-0 text-[#c5a059]" />
                  {l.address}
                </p>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-12">
          <legend className="label">02 · Service</legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {BOOKABLE.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setService(name)}
                data-testid={`booking-service-${name
                  .toLowerCase()
                  .replace(/[^a-z]+/g, "-")
                  .replace(/^-|-$/g, "")}`}
                className={`min-h-[44px] border px-4 font-cond text-[12px] font-bold uppercase tracking-[0.14em] transition-colors ${
                  service === name
                    ? "border-[#c5a059] bg-[#c5a059] text-[#0a0d12]"
                    : "border-white/12 text-slate-300 hover:border-[#c5a059] hover:text-[#d8b46b]"
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-12">
          <legend className="label">03 · Your barber</legend>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => setBarber("")}
              data-testid="booking-barber-any"
              className={`border p-4 text-left transition-colors ${
                barber === ""
                  ? "border-[#c5a059] bg-[#c5a059]/[0.08]"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-[#c5a059]/45"
              }`}
            >
              <p className="font-cond text-base font-bold uppercase tracking-wide text-[#f3ece0]">
                First available
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                Whoever's open — fastest way into a chair.
              </p>
            </button>
            {barbersFor(location).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBarber(b.id)}
                data-testid={`booking-barber-${b.id}`}
                className={`border p-4 text-left transition-colors ${
                  barber === b.id
                    ? "border-[#c5a059] bg-[#c5a059]/[0.08]"
                    : "border-white/[0.08] bg-white/[0.02] hover:border-[#c5a059]/45"
                }`}
              >
                <p className="font-cond text-base font-bold uppercase tracking-wide text-[#f3ece0]">
                  {b.name}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[#c5a059]">
                  {b.tagline}
                </p>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                  {b.bio}
                </p>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-12">
          <legend className="label">04 · Day</legend>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {DAYS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => setDate(d.value)}
                data-testid={`booking-day-${d.value}`}
                className={`shrink-0 border px-4 py-3 text-center transition-colors ${
                  date === d.value
                    ? "border-[#c5a059] bg-[#c5a059]/[0.1]"
                    : "border-white/[0.08] hover:border-[#c5a059]/45"
                }`}
              >
                <span className="block text-[10px] uppercase tracking-[0.18em] text-slate-400">
                  {d.weekday}
                </span>
                <span className="mt-1 block font-cond text-xl font-bold text-[#f2ece0]">
                  {d.day}
                </span>
                <span className="block text-[10px] uppercase tracking-[0.14em] text-[#c5a059]">
                  {d.month}
                </span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-12">
          <legend className="label">05 · Open times</legend>
          {loading ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
              <Loader2 size={15} className="animate-spin" /> Checking the books...
            </p>
          ) : slots.length === 0 ? (
            <p
              data-testid="booking-no-slots"
              className="mt-4 text-sm text-slate-400"
            >
              Nothing left on that day. Try another day, or call the shop and
              we'll squeeze you in.
            </p>
          ) : (
            <div
              data-testid="booking-slots"
              className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6"
            >
              {slots.map((s) => (
                <button
                  key={s.start}
                  type="button"
                  disabled={!s.available}
                  onClick={() => setSlot(s.start)}
                  data-testid={`booking-slot-${s.label.replace(/[^0-9APM]/g, "")}`}
                  className={`min-h-[46px] border font-cond text-[13px] font-bold tracking-wide transition-colors ${
                    slot === s.start
                      ? "border-[#c5a059] bg-[#c5a059] text-[#0a0d12]"
                      : s.available
                        ? "border-white/12 text-slate-200 hover:border-[#c5a059] hover:text-[#d8b46b]"
                        : "cursor-not-allowed border-white/[0.05] text-slate-600 line-through"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </fieldset>

        <fieldset className="mt-12">
          <legend className="label">06 · Your details</legend>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <input
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              placeholder="Full name"
              data-testid="booking-name-input"
              className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
            />
            <input
              required
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Mobile number"
              data-testid="booking-phone-input"
              className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
            />
            <input
              value={form.email}
              type="email"
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email (optional)"
              data-testid="booking-email-input"
              className="h-12 w-full border border-white/10 bg-white/[0.03] px-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059]"
            />
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Anything we should know? (optional)"
              rows={3}
              data-testid="booking-notes-input"
              className="w-full border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-[#c5a059] sm:col-span-2"
            />
          </div>
        </fieldset>

        {error && (
          <p data-testid="booking-error" className="mt-6 text-sm text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || !slot}
          data-testid="booking-submit"
          className="mt-8 flex min-h-[56px] w-full items-center justify-center gap-2 bg-[#c5a059] font-cond text-[13px] font-bold uppercase tracking-[0.2em] text-[#0a0d12] transition-colors hover:bg-[#d8b46b] disabled:opacity-50 sm:w-auto sm:px-12"
        >
          {busy && <Loader2 size={15} className="animate-spin" />}
          Book my chair
        </button>

        <Link
          to="/"
          className="mt-8 flex items-center gap-2 font-cond text-[11px] uppercase tracking-[0.2em] text-slate-400 hover:text-[#d8b46b]"
        >
          <ArrowLeft size={12} /> Back to the shop
        </Link>
      </form>
    </div>
  );
}
